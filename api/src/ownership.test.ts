import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'fs'
import { resolve } from 'path'

/**
 * Ownership enforcement tests — verify the code patterns in index.ts.
 *
 * Since we can't spin up a real DB in unit tests, we use static analysis
 * to verify that ownership patterns are correctly wired into every route.
 */

const indexPath = resolve(__dirname, './index.ts')
const indexSrc = readFileSync(indexPath, 'utf-8')

describe('Post ownership enforcement', () => {
  test('POST /api/posts sets user_id from session', () => {
    // The INSERT should include user_id column and ${userId} value
    expect(indexSrc).toContain("INSERT INTO blog.posts (title, content, is_public, user_id")
    expect(indexSrc).toMatch(/VALUES \(\$\{title\}.*\$\{userId\}/)
  })

  test('PUT /api/posts/:id checks ownership', () => {
    // The UPDATE WHERE clause should include ownership check
    expect(indexSrc).toMatch(/UPDATE blog\.posts[\s\S]*?WHERE id = \$\{id\} AND \(user_id = \$\{userId\} OR user_id IS NULL\)/)
  })

  test('DELETE /api/posts/:id checks ownership', () => {
    expect(indexSrc).toMatch(/DELETE FROM blog\.posts[\s\S]*?WHERE id = \$\{id\} AND \(user_id = \$\{userId\} OR user_id IS NULL\)/)
  })

  test('GET /api/posts filters by ownership when authenticated', () => {
    expect(indexSrc).toMatch(/FROM blog\.posts[\s\S]*?WHERE user_id = \$\{user\.id\} OR user_id IS NULL/)
  })

  test('GET /api/posts/:id checks ownership for authenticated users', () => {
    expect(indexSrc).toContain('entry.user_id && entry.user_id !== user.id')
  })
})
