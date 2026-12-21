// Tests for what we accept as a push subscription (run with `npm test`).
import { describe, expect, it } from 'vitest'
import { PushSubscriptionSchema } from '@/lib/validation/push'

const valid = {
  endpoint: 'https://push.example.com/send/abc123',
  keys: { p256dh: 'BNc-abc_123', auth: 'tBHItJI5svbpez7KI4CCXg==' },
}

describe('PushSubscriptionSchema', () => {
  it('accepts what a browser sends, and drops what we do not use', () => {
    expect(PushSubscriptionSchema.parse({ ...valid, expirationTime: null })).toEqual(valid)
  })

  it.each([
    ['http instead of https', { ...valid, endpoint: 'http://push.example.com/abc' }],
    ['something that is not an address', { ...valid, endpoint: 'hello' }],
    ['missing keys', { endpoint: valid.endpoint }],
    ['one missing key', { ...valid, keys: { p256dh: 'abc' } }],
    ['a key with strange characters', { ...valid, keys: { p256dh: 'a b!', auth: 'abc' } }],
  ])('rejects %s', (_name, input) => {
    expect(PushSubscriptionSchema.safeParse(input).success).toBe(false)
  })
})
