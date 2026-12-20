import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { csrf } from 'hono/csrf'
import { createMiddleware } from 'hono/factory'
import postgres from 'postgres'
import { auth } from './auth'
import {
  CreatePostSchema,
  UpdatePostSchema,
  parseBody,
  slugify,
} from './schemas'
import { generateExcerpt, calculateReadingTime } from './blog-helpers'
import { subscribeRoute } from './subscribe'

// ─── Typed Hono app with session variables ─────────────────────────────────
type SessionUser = typeof auth.$Infer.Session.user
type SessionData = typeof auth.$Infer.Session.session

const app = new Hono<{
  Variables: {
    user: SessionUser | null
    session: SessionData | null
  }
}>()

const sql = postgres(process.env.DATABASE_URL || 'postgres://postgres:postgres@db:5432/postgres')

// ─── CORS — restricted to known origins ──────────────────────────────────────
const ALLOWED_ORIGINS = [
  'https://jamescq.com',
  'https://www.jamescq.com',
  'http://localhost:3000',
  'http://localhost:3001',
  ...(process.env.CORS_ORIGINS?.split(',').map((o) => o.trim()).filter(Boolean) || []),
]

app.use('/*', cors({
  origin: (origin) => {
    if (!origin) return ALLOWED_ORIGINS[0]        // same-origin / server-to-server
    if (ALLOWED_ORIGINS.includes(origin)) return origin
    return ''                                     // deny
  },
  allowHeaders: ['Content-Type', 'Authorization'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
}))

// A page on another origin can still POST without a preflight if it sends the
// body as text/plain or a form, and the browser attaches the session cookie
// when that origin is a subdomain of jamescq.com. Refuse those.
app.use('/*', csrf({ origin: ALLOWED_ORIGINS }))

// ─── Better Auth handler ────────────────────────────────────────────────────
app.on(['POST', 'GET'], '/api/auth/*', (c) => {
  return auth.handler(c.req.raw)
})

// ─── Session middleware — populates user/session on every request ────────────
app.use('*', async (c, next) => {
  // Internal service auth: mcp authenticates with X-Internal-Key
  const internalKey = c.req.header('X-Internal-Key')
  if (internalKey && process.env.INTERNAL_API_KEY) {
    if (internalKey === process.env.INTERNAL_API_KEY) {
      const adminUser = await sql`SELECT id, name, email FROM auth."user" ORDER BY "createdAt" LIMIT 1`
      if (adminUser.length > 0) {
        c.set('user', adminUser[0] as any)
        c.set('session', { id: 'internal-service' } as any)
        return next()
      }
    }
    return c.json({ error: 'Invalid internal API key' }, 401)
  }

  const session = await auth.api.getSession({
    headers: c.req.raw.headers,
  })

  if (session) {
    c.set('user', session.user)
    c.set('session', session.session)
  } else {
    c.set('user', null)
    c.set('session', null)
  }

  await next()
})

// ─── Auth guard middleware ──────────────────────────────────────────────────
const requireAuth = createMiddleware(async (c, next) => {
  const user = c.get('user')
  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401)
  }
  await next()
})

async function exec(cmd: string): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const proc = Bun.spawn(['sh', '-c', cmd], {
    stdout: 'pipe',
    stderr: 'pipe',
  })
  const stdout = await new Response(proc.stdout).text()
  const stderr = await new Response(proc.stderr).text()
  const exitCode = await proc.exited
  return { stdout: stdout.trim(), stderr: stderr.trim(), exitCode }
}

// ─── Protected: System monitoring ───────────────────────────────────────────

app.get('/api/containers', requireAuth, async (c) => {
  const { stdout } = await exec(
    `docker ps -a --format '{"id":"{{.ID}}","name":"{{.Names}}","image":"{{.Image}}","status":"{{.Status}}","state":"{{.State}}","ports":"{{.Ports}}"}'`
  )

  const containers = stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    })
    .filter(Boolean)

  return c.json({ containers })
})

app.get('/api/system', requireAuth, async (c) => {
  const procPath = process.env.PROC_PATH || '/proc'
  const [uptimeResult, memResult, loadResult, diskResult] = await Promise.all([
    exec(`cat ${procPath}/uptime`),
    exec(`cat ${procPath}/meminfo`),
    exec(`cat ${procPath}/loadavg`),
    exec("df -h / | tail -1 | awk '{print $2,$3,$4,$5}'"),
  ])

  const uptimeSeconds = parseFloat(uptimeResult.stdout.split(' ')[0])
  const days = Math.floor(uptimeSeconds / 86400)
  const hours = Math.floor((uptimeSeconds % 86400) / 3600)
  const minutes = Math.floor((uptimeSeconds % 3600) / 60)
  const uptime = `${days}d ${hours}h ${minutes}m`

  const memLines = memResult.stdout.split('\n')
  const memTotal = parseInt(memLines.find(l => l.startsWith('MemTotal'))?.split(/\s+/)[1] || '0') / 1024
  const memAvailable = parseInt(memLines.find(l => l.startsWith('MemAvailable'))?.split(/\s+/)[1] || '0') / 1024
  const memUsed = memTotal - memAvailable
  const memPercent = Math.round((memUsed / memTotal) * 100)

  const loadAvg = loadResult.stdout.split(' ').slice(0, 3).join(' ')

  const [diskTotal, diskUsed, diskAvail, diskPercent] = diskResult.stdout.split(' ')

  return c.json({
    uptime,
    memory: {
      total: `${Math.round(memTotal)} MB`,
      used: `${Math.round(memUsed)} MB`,
      percent: memPercent,
    },
    load: loadAvg,
    disk: {
      total: diskTotal,
      used: diskUsed,
      available: diskAvail,
      percent: diskPercent,
    },
  })
})

app.get('/api/health', (c) => c.json({ status: 'ok' }))

// ─── Public: mailing list signup ────────────────────────────────────────────
app.route('/api/subscribe', subscribeRoute)

// ─── Blog posts CRUD — reads are visibility-aware, writes require auth ─────────

app.get('/api/posts', async (c) => {
  const page = Math.max(1, parseInt(c.req.query('page') || '1') || 1)
  const limit = Math.min(50, Math.max(1, parseInt(c.req.query('limit') || '20') || 20))
  const offset = (page - 1) * limit
  const user = c.get('user')

  // Authenticated: user's entries + legacy (NULL user_id). Anonymous: only public ones.
  const [entries, countResult] = user
    ? await Promise.all([
        sql`SELECT id, title, content, is_public, user_id, slug, excerpt, published_at, created_at, updated_at
            FROM blog.posts
            WHERE user_id = ${user.id} OR user_id IS NULL
            ORDER BY created_at DESC
            LIMIT ${limit} OFFSET ${offset}`,
        sql`SELECT COUNT(*)::int as total FROM blog.posts
            WHERE user_id = ${user.id} OR user_id IS NULL`
      ])
    : await Promise.all([
        sql`SELECT id, title, content, is_public, slug, excerpt, published_at, created_at, updated_at
            FROM blog.posts
            WHERE is_public = true
            ORDER BY created_at DESC
            LIMIT ${limit} OFFSET ${offset}`,
        sql`SELECT COUNT(*)::int as total FROM blog.posts WHERE is_public = true`
      ])

  return c.json({ entries, total: countResult[0].total, page, limit })
})

// ─── Public blog endpoints (must be before /api/posts/:id) ────────────────

app.get('/api/posts/public', async (c) => {
  const page = Math.max(1, parseInt(c.req.query('page') || '1') || 1)
  const limit = Math.min(50, Math.max(1, parseInt(c.req.query('limit') || '10') || 10))
  const offset = (page - 1) * limit

  const [posts, countResult] = await Promise.all([
    sql`SELECT slug, title, content, excerpt, published_at, updated_at
        FROM blog.posts
        WHERE is_public = true AND published_at IS NOT NULL
        ORDER BY published_at DESC
        LIMIT ${limit} OFFSET ${offset}`,
    sql`SELECT COUNT(*)::int as total FROM blog.posts
        WHERE is_public = true AND published_at IS NOT NULL`,
  ])

  const postsWithMeta = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt || generateExcerpt(p.content),
    published_at: p.published_at,
    updated_at: p.updated_at,
    reading_time: calculateReadingTime(p.content),
  }))

  return c.json({ posts: postsWithMeta, total: countResult[0].total, page, limit })
})

app.get('/api/posts/slug/:slug', async (c) => {
  const slug = c.req.param('slug')

  const entries = await sql`
    SELECT slug, title, content, excerpt, published_at, updated_at
    FROM blog.posts
    WHERE slug = ${slug} AND is_public = true AND published_at IS NOT NULL
  `

  if (entries.length === 0) {
    return c.json({ error: 'Post not found' }, 404)
  }

  const p = entries[0]
  return c.json({
    post: {
      slug: p.slug,
      title: p.title,
      content: p.content,
      excerpt: p.excerpt || generateExcerpt(p.content),
      published_at: p.published_at,
      updated_at: p.updated_at,
      reading_time: calculateReadingTime(p.content),
    },
  })
})

app.get('/api/posts/:id', async (c) => {
  const id = parseInt(c.req.param('id'))
  if (Number.isNaN(id)) return c.json({ error: 'Entry not found' }, 404)
  const user = c.get('user')

  const entries = await sql`
    SELECT id, title, content, is_public, user_id, slug, excerpt, published_at, created_at, updated_at
    FROM blog.posts
    WHERE id = ${id}
  `

  if (entries.length === 0) {
    return c.json({ error: 'Post not found' }, 404)
  }

  const entry = entries[0]

  if (user) {
    // Authenticated: allow if entry belongs to user or has no owner (legacy)
    if (entry.user_id && entry.user_id !== user.id) {
      return c.json({ error: 'Post not found' }, 404)
    }
  } else {
    // Anonymous: only public entries
    if (!entry.is_public) {
      return c.json({ error: 'Post not found' }, 404)
    }
  }

  return c.json({ entry })
})

app.post('/api/posts', requireAuth, async (c) => {
  let body: unknown
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON body' }, 400) }

  const parsed = parseBody(CreatePostSchema, body)
  if (!parsed.success) return c.json({ error: parsed.error }, 400)
  const { title, content, is_public, excerpt } = parsed.data
  const userId = c.get('user')!.id

  // Auto-generate slug from title if public and no slug provided
  const entrySlug = parsed.data.slug || (is_public ? slugify(title) : null)
  // Set published_at when creating a public entry
  const publishedAt = is_public ? new Date() : null

  const result = await sql`
    INSERT INTO blog.posts (title, content, is_public, user_id, slug, excerpt, published_at)
    VALUES (${title}, ${content}, ${is_public}, ${userId}, ${entrySlug}, ${excerpt ?? null}, ${publishedAt})
    RETURNING id, title, content, is_public, user_id, slug, excerpt, published_at, created_at, updated_at
  `

  return c.json({ entry: result[0] }, 201)
})

app.put('/api/posts/:id', requireAuth, async (c) => {
  const id = parseInt(c.req.param('id'))
  if (Number.isNaN(id)) return c.json({ error: 'Entry not found' }, 404)
  const userId = c.get('user')!.id

  let body: unknown
  try { body = await c.req.json() } catch { return c.json({ error: 'Invalid JSON body' }, 400) }

  const parsed = parseBody(UpdatePostSchema, body)
  if (!parsed.success) return c.json({ error: parsed.error }, 400)
  const { title, content, is_public, excerpt } = parsed.data

  // Determine slug: use provided value, or auto-generate if going public with no slug
  const hasSlug = 'slug' in (body as any)
  const slugValue = hasSlug ? (parsed.data.slug ?? null) : undefined

  // First fetch the current entry to determine published_at logic
  const current = await sql`
    SELECT is_public, published_at, slug, excerpt FROM blog.posts
    WHERE id = ${id} AND (user_id = ${userId} OR user_id IS NULL)
  `
  if (current.length === 0) {
    return c.json({ error: 'Post not found' }, 404)
  }

  // published_at logic:
  // - Going public (was false, now true) and published_at is NULL → set to NOW()
  // - Going private (was true, now false) → preserve published_at (do NOT clear)
  let publishedAt: Date | null | undefined = undefined // undefined = don't change
  const wasPublic = current[0].is_public
  const nowPublic = is_public ?? wasPublic
  if (nowPublic && !wasPublic && !current[0].published_at) {
    publishedAt = new Date()
  }

  // Auto-generate slug if going public and has no slug
  let finalSlug = slugValue
  if (finalSlug === undefined) {
    if (nowPublic && !current[0].slug) {
      finalSlug = slugify(title)
    }
  }

  const result = await sql`
    UPDATE blog.posts
    SET title = ${title},
        content = ${content},
        is_public = COALESCE(${is_public ?? null}, is_public),
        slug = COALESCE(${finalSlug !== undefined ? finalSlug : null}, slug),
        excerpt = ${excerpt !== undefined ? excerpt : current[0]?.excerpt ?? null},
        published_at = COALESCE(${publishedAt !== undefined ? publishedAt : null}, published_at)
    WHERE id = ${id} AND (user_id = ${userId} OR user_id IS NULL)
    RETURNING id, title, content, is_public, user_id, slug, excerpt, published_at, created_at, updated_at
  `

  if (result.length === 0) {
    return c.json({ error: 'Post not found' }, 404)
  }

  return c.json({ entry: result[0] })
})

app.delete('/api/posts/:id', requireAuth, async (c) => {
  const id = parseInt(c.req.param('id'))
  if (Number.isNaN(id)) return c.json({ error: 'Entry not found' }, 404)
  const userId = c.get('user')!.id

  const result = await sql`
    DELETE FROM blog.posts
    WHERE id = ${id} AND (user_id = ${userId} OR user_id IS NULL)
    RETURNING id
  `

  if (result.length === 0) {
    return c.json({ error: 'Post not found' }, 404)
  }

  return c.json({ success: true })
})

const port = process.env.PORT || 3001
console.log(`API running on port ${port}`)

// Posts used to be served under /api/journal. A web or MCP container from
// before the rename can still be running for a moment during a deploy, so the
// old paths answer as the new ones. Remove once that deploy is done.
function withOldPaths(req: Request, ...rest: unknown[]) {
  const url = new URL(req.url)
  if (url.pathname === '/api/journal' || url.pathname.startsWith('/api/journal/')) {
    url.pathname = url.pathname.replace('/api/journal', '/api/posts')
    req = new Request(url, req)
  }
  return (app.fetch as (req: Request, ...rest: unknown[]) => Response | Promise<Response>)(req, ...rest)
}

export default {
  port,
  fetch: withOldPaths,
}
