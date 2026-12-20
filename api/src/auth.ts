import { betterAuth } from 'better-auth'
import { PostgresJSDialect } from 'kysely-postgres-js'
import postgres from 'postgres'

const connectionString = process.env.DATABASE_URL || 'postgres://postgres:postgres@db:5432/postgres'

// Separate connection for auth with search_path set to the auth schema
const authSql = postgres(connectionString, {
  connection: { search_path: 'auth' },
})

export const auth = betterAuth({
  database: {
    dialect: new PostgresJSDialect({ postgres: authSql }),
    type: 'postgres',
  },
  basePath: '/api/auth',
  emailAndPassword: {
    enabled: true,
    // This site has one account, made with scripts/seed-admin.ts. Without this,
    // anyone could POST /api/auth/sign-up/email and get a signed-in session,
    // and every signed-in user can publish posts and see the dashboard.
    disableSignUp: process.env.ALLOW_SIGNUP !== 'true',
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,      // refresh every 1 day
  },
  trustedOrigins: [
    process.env.BETTER_AUTH_URL || 'http://localhost:3001',
    'http://localhost:3000', // Vite dev server
  ],
})
