// Tests for what the message actions accept (run with `npm test`).
import { describe, expect, it } from 'vitest'
import { MESSAGE_KEYS } from '@/lib/messages'
import { MessageKeySchema } from '@/lib/validation/messages'

describe('MessageKeySchema', () => {
  it.each(MESSAGE_KEYS)('accepts %s', (key) => {
    expect(MessageKeySchema.safeParse({ key }).success).toBe(true)
  })

  it.each([
    ['an unknown key', { key: 'something_else' }],
    ['a text of its own', { key: 'moved', text: 'Hello' }],
    ['no key', {}],
    ['something that is not an object', 'moved'],
  ])('rejects %s', (_name, input) => {
    expect(MessageKeySchema.safeParse(input).success).toBe(false)
  })
})
