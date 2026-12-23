import { describe, expect, test } from 'bun:test'
import { readFileSync, existsSync, readdirSync } from 'fs'
import { resolve } from 'path'
import { CreatePostSchema, UpdatePostSchema } from './schemas'
import { stripMarkdown, generateExcerpt, calculateReadingTime } from './blog-helpers'

const root = resolve(__dirname, '../..')
const apiRoot = resolve(root, 'api/src')

describe('migration completeness', () => {
  test('07-blog.sql exists', () => {
    expect(existsSync(resolve(root, 'scripts/db/init/07-blog.sql'))).toBe(true)
  })

  // No fixed count, so adding a migration does not break this test.
  test('migration files are numbered from 01 with no gaps', () => {
    const files = readdirSync(resolve(root, 'scripts/db/init'))
      .filter(f => f.endsWith('.sql'))
      .sort()
    const numbers = files.map(f => f.match(/^(\d+)/)?.[1]).filter(Boolean)
    expect(numbers).toEqual(files.map((_, i) => String(i + 1).padStart(2, '0')))
  })
})

describe('schema completeness', () => {
  test('CreatePostSchema accepts slug and excerpt', () => {
    const result = CreatePostSchema.safeParse({
      title: 'Test',
      content: 'Content',
      slug: 'test-post',
      excerpt: 'An excerpt',
    })
    expect(result.success).toBe(true)
  })

  test('UpdatePostSchema accepts slug and excerpt', () => {
    const result = UpdatePostSchema.safeParse({
      title: 'Test',
      content: 'Content',
      slug: 'test-post',
      excerpt: 'An excerpt',
    })
    expect(result.success).toBe(true)
  })
})

describe('blog helper edge cases', () => {
  test('stripMarkdown handles empty string', () => {
    expect(stripMarkdown('')).toBe('')
  })

  test('stripMarkdown handles very long content', () => {
    const long = '# Heading\n\n' + 'word '.repeat(5000)
    const result = stripMarkdown(long)
    expect(result).not.toContain('#')
    expect(result.length).toBeGreaterThan(0)
  })

  test('stripMarkdown handles content with only markdown formatting', () => {
    const result = stripMarkdown('**bold** *italic* ~~strike~~')
    expect(result).toBe('bold italic strike')
  })

  test('generateExcerpt handles empty string', () => {
    expect(generateExcerpt('')).toBe('')
  })

  test('generateExcerpt handles very long content', () => {
    const long = 'word '.repeat(1000)
    const excerpt = generateExcerpt(long)
    expect(excerpt.length).toBeLessThanOrEqual(163) // 160 + "..."
  })

  test('calculateReadingTime handles empty string', () => {
    expect(calculateReadingTime('')).toBe(1)
  })

  test('calculateReadingTime handles very long content', () => {
    const long = 'word '.repeat(10000)
    expect(calculateReadingTime(long)).toBe(50)
  })
})

describe('route ordering in index.ts', () => {
  const indexSource = readFileSync(resolve(apiRoot, 'index.ts'), 'utf-8')

  test('/api/posts/public appears before /api/posts/:id', () => {
    const publicIdx = indexSource.indexOf("'/api/posts/public'")
    const idIdx = indexSource.indexOf("'/api/posts/:id'")
    expect(publicIdx).toBeGreaterThan(-1)
    expect(idIdx).toBeGreaterThan(-1)
    expect(publicIdx).toBeLessThan(idIdx)
  })

  test('/api/posts/slug/:slug appears before /api/posts/:id', () => {
    const slugIdx = indexSource.indexOf("'/api/posts/slug/:slug'")
    const idIdx = indexSource.indexOf("'/api/posts/:id'")
    expect(slugIdx).toBeGreaterThan(-1)
    expect(slugIdx).toBeLessThan(idIdx)
  })
})

describe('no breaking changes', () => {
  const indexSource = readFileSync(resolve(apiRoot, 'index.ts'), 'utf-8')

  test('post routes are present', () => {
    expect(indexSource).toContain("'/api/posts'")
    expect(indexSource).toContain("'/api/posts/:id'")
  })

  test('existing system routes are present', () => {
    expect(indexSource).toContain("'/api/containers'")
    expect(indexSource).toContain("'/api/system'")
    expect(indexSource).toContain("'/api/health'")
  })
})
