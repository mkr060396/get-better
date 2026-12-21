// Tests for the reminder's two decisions (run with `npm test`).
import { describe, expect, it } from 'vitest'
import { isAuthorizedCron, needsReminder } from '@/lib/reminder'

describe('needsReminder', () => {
  it.each([
    ['nothing logged today: remind', null, true],
    // The row exists because of e.g. one coffee, but there's no check-in yet.
    ['a row without mood and energy: remind', { mood: null, energy: null }, true],
    ['mood filled in: stay quiet', { mood: 3, energy: null }, false],
    ['only energy filled in: stay quiet', { mood: null, energy: 2 }, false],
  ])('%s', (_name, entry, expected) => {
    expect(needsReminder(entry)).toBe(expected)
  })
})

describe('isAuthorizedCron', () => {
  it('lets the right secret in', () => {
    expect(isAuthorizedCron('Bearer s3cret', 's3cret')).toBe(true)
  })

  it.each([
    ['no header', null, 's3cret'],
    ['the wrong secret', 'Bearer nope', 's3cret'],
    ['the secret without "Bearer"', 's3cret', 's3cret'],
    ['everyone when the secret is not set', 'Bearer undefined', undefined],
    ['everyone when the secret is empty', 'Bearer ', ''],
  ])('says no to %s', (_name, header, secret) => {
    expect(isAuthorizedCron(header, secret)).toBe(false)
  })
})
