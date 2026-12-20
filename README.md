# jamescq.com

My personal website: blog, the editor I write it in, and a small server dashboard.

## Project Structure

```
jamescq.com/
├── web/              # Astro site + React app for signed-in pages
├── api/              # Hono API server
├── scripts/db/init/        # Idempotent PostgreSQL migrations
├── .github/workflows/      # CI/CD pipeline
├── docker-compose.yml      # Development compose (HMR)
└── docker-compose.prod.yml # Production compose (GHCR images)
```

## Services

| Service | Description | Dev Port | Prod Port |
|---------|-------------|----------|-----------|
| `db` | PostgreSQL 16 database | 5432 | internal |
| `web` | Astro site (Node server) | 3000 | 8081 |
| `api` | Hono API server | 3001 | 8082 |
| `migrations` | Runs SQL migrations on startup | — | — |
| `backup` | Daily pg_dump scheduler (prod) | — | — |

## Tech Stack

- **Runtime**: Bun
- **Frontend**: Astro 7 (Node adapter) + TypeScript. Public pages are server-rendered HTML; the signed-in app is React 18 + React Router 7
- **Backend**: Hono v4
- **Database**: PostgreSQL 16
- **Authentication**: Better Auth v1 (email/password, session-based)
- **Validation**: Zod v4 (all POST/PUT endpoints)
- **Rich Text**: Tiptap v3 (blog post editor)
- **Containerization**: Docker + Docker Compose
- **CI/CD**: GitHub Actions → GHCR → SSH deploy

## The fridge (home page)

The home page is a fridge door drawn with three.js, in `web/src/fridge/`. If it can't be drawn, visitors get the plain page underneath it in `web/src/pages/index.astro`.

- `main.js`: loading, scrolling, dragging, saving the arrangement
- `layout.js`: what is on the door and where it starts, for desktop and phone
- `prints.js` and `photos/`: the photos. To hang another, add the file there and a line in `prints.js`, `layout.js` and `MAGNETS`. The fridge won't load if a listed photo is missing
- `refrigerator.js`, `kitchen.js`, `surfaces.js`: the fridge, the room and their painted textures
- `light.js`: morning sun (light theme) and moonlight (dark theme)
- `crayons.js`: the box of crayons on the floor, and drawing on the fridge with them
- `air.js`: the tree outside the window, the breeze in it, and the dust
- `ps2.js`: the look: PlayStation 2 shapes, light and tricks at up to 4K. Devices that fall behind get a smaller picture
- `door.js`, `pile.js`, `stacking.js`, `sheet.js`: how things hang, stack, fall and bend

## Quick Start

### Prerequisites

- Docker and docker-compose
- (Optional) Bun for local development outside containers

### Setup

1. Clone the repository:
   ```bash
   git clone <repo-url>
   cd jamescq.com
   ```

2. Create environment file:
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. Start development environment:
   ```bash
   docker compose up
   ```

4. Access services:
   - Frontend: http://localhost:3000
   - API: http://localhost:3001

## Development

### Hot Module Reloading

- **Frontend**: Edit files in `web/src/` — changes reflect immediately
- **API**: Edit files in `api/src/` — server reloads automatically

### Running Tests

```bash
cd api && bun test
```

### Local Development Commands

#### Frontend (web/)
```bash
bun install      # Install dependencies
bun run dev      # Development server
bun run build    # Type-check and build for production
bun run start    # Run the built server with Node
```

#### API (api/)
```bash
bun install      # Install dependencies
bun run dev      # Development with hot reload
bun run deploy   # Production build + run
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `POSTGRES_USER` | Yes | Database user (for containers) |
| `POSTGRES_PASSWORD` | Yes | Database password |
| `POSTGRES_DB` | Yes | Database name |
| `BETTER_AUTH_SECRET` | Yes | Session signing secret |
| `BETTER_AUTH_URL` | Yes | Base URL for auth callbacks |
| `CORS_ORIGINS` | No | Additional allowed origins (comma-separated) |

## Production Deployment

Production uses pre-built images from GitHub Container Registry:

```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

Rollback to a specific version:
```bash
IMAGE_TAG=abc1234 docker compose -f docker-compose.prod.yml up -d
```

CI/CD is handled by GitHub Actions — pushes to `master` build images, push to GHCR, and deploy via SSH.

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `*` | `/api/auth/*` | Public | Better Auth (signup, signin, signout) |
| `GET` | `/api/health` | Public | Health check |
| `GET` | `/api/containers` | Protected | Docker container status |
| `GET` | `/api/system` | Protected | System metrics (uptime, memory, load, disk) |
| `GET` | `/api/posts` | Visibility | List posts (anon: public only) |
| `GET` | `/api/posts/:id` | Visibility | Single post |
| `POST` | `/api/posts` | Protected | Create post |
| `PUT` | `/api/posts/:id` | Protected | Update post (ownership enforced) |
| `DELETE` | `/api/posts/:id` | Protected | Delete post (ownership enforced) |

All POST/PUT endpoints validate request bodies with Zod schemas. Invalid input returns `400` with descriptive error messages.

## Database Migrations

Migrations live in `scripts/db/init/` and run automatically on every `docker compose up`. All SQL is idempotent — safe to re-run against an existing database.

| File | Description |
|------|-------------|
| `01-init.sql` | App schema, drops legacy metrics tables |
| `02-posts.sql` | Blog schema and posts table (moves the old `journal.entries` table over, once) |
| `03-projects.sql` | Projects schema, projects + steps tables (the feature was removed; the tables and their data are kept) |
| `04-soft-deletes.sql` | Adds deleted_at columns for soft deletes |
| `05-auth.sql` | Better Auth tables (user, session, account, verification) |
| `06-ownership.sql` | Adds user_id FK to blog posts and projects |
| `07-blog.sql` | Slug, excerpt and published_at for posts |
| `08-umami.sql` | Role and database for Umami analytics |
| `09-drop-journal.sql` | Removes the old `journal` schema left by the move in 02 |

## Security

- **CORS**: Locked to `jamescq.com` and `localhost` origins (configurable via `CORS_ORIGINS`)
- **Authentication**: Better Auth with session cookies
- **Ownership**: Blog posts are scoped to the creating user
- **Input validation**: All write endpoints validated with Zod schemas
- **Credentials**: Never committed — loaded from `.env` file
