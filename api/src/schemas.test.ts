import { describe, expect, test } from 'bun:test'
import {
  CreateJournalSchema,
  UpdateJournalSchema,
  parseBody,
} from './schemas'

// ─── CreateJournalSchema ─────────────────────────────────────────────────────

describe('CreateJournalSchema', () => {
  test('accepts valid input', () => {
    const result = CreateJournalSchema.safeParse({
      title: 'Hello',
      content: 'World',
    })
    expect(result.success).toBe(true)
  })

  test('accepts input with is_public', () => {
    const result = CreateJournalSchema.safeParse({
      title: 'Hello',
      content: 'World',
      is_public: true,
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.is_public).toBe(true)
  })

  test('defaults is_public to false', () => {
    const result = CreateJournalSchema.safeParse({
      title: 'Hello',
      content: 'World',
    })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.is_public).toBe(false)
  })

  test('rejects missing title', () => {
    const result = CreateJournalSchema.safeParse({ content: 'World' })
    expect(result.success).toBe(false)
  })

  test('rejects missing content', () => {
    const result = CreateJournalSchema.safeParse({ title: 'Hello' })
    expect(result.success).toBe(false)
  })

  test('rejects empty title', () => {
    const result = CreateJournalSchema.safeParse({ title: '', content: 'World' })
    expect(result.success).toBe(false)
  })

  test('rejects title over 255 chars', () => {
    const result = CreateJournalSchema.safeParse({
      title: 'a'.repeat(256),
      content: 'World',
    })
    expect(result.success).toBe(false)
  })

  test('rejects wrong type for is_public', () => {
    const result = CreateJournalSchema.safeParse({
      title: 'Hello',
      content: 'World',
      is_public: 'yes',
    })
    expect(result.success).toBe(false)
  })
})

// ─── UpdateJournalSchema ─────────────────────────────────────────────────────

describe('UpdateJournalSchema', () => {
  test('accepts valid input', () => {
    const result = UpdateJournalSchema.safeParse({
      title: 'Updated',
      content: 'New content',
    })
    expect(result.success).toBe(true)
  })

  test('accepts with is_public', () => {
    const result = UpdateJournalSchema.safeParse({
      title: 'Updated',
      content: 'New content',
      is_public: true,
    })
    expect(result.success).toBe(true)
  })

  test('rejects missing title', () => {
    const result = UpdateJournalSchema.safeParse({ content: 'New content' })
    expect(result.success).toBe(false)
  })

  test('rejects missing content', () => {
    const result = UpdateJournalSchema.safeParse({ title: 'Updated' })
    expect(result.success).toBe(false)
  })
})

// ─── parseBody helper ────────────────────────────────────────────────────────

describe('parseBody', () => {
  test('returns success with parsed data on valid input', () => {
    const result = parseBody(CreateJournalSchema, {
      title: 'Test',
      content: 'Body',
    })
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.title).toBe('Test')
      expect(result.data.is_public).toBe(false)
    }
  })

  test('returns error string on invalid input', () => {
    const result = parseBody(CreateJournalSchema, { title: '' })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(typeof result.error).toBe('string')
      expect(result.error.length).toBeGreaterThan(0)
    }
  })
})
