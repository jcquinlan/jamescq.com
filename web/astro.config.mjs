import { defineConfig } from 'astro/config'
import node from '@astrojs/node'
import react from '@astrojs/react'

export default defineConfig({
  site: 'https://jamescq.com',
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  integrations: [react()],
  // The signed-in post pages used to be at /journal.
  redirects: {
    '/journal': '/posts',
    '/journal/[...path]': '/posts/[...path]',
  },
  session: false, // Astro sessions are unused; auth is Better Auth in the API
  server: { host: true, port: 3000 },
  vite: {
    // Dev only. In production Caddy sends /api/* to the API.
    server: { proxy: { '/api': 'http://api:3001' } },
  },
})
