import { describe, expect, it } from 'vitest'
import { formatNumber } from '@/lib/format'

describe('formatNumber', () => {
  it.each([
    ['not logged is a dash', null, '–'],
    ['a logged 0 stays 0', 0, '0'],
    ['a whole number has no decimals', 7, '7'],
    ['at most one decimal', 6.4285, '6.4'],
    ['rounds up', 6.96, '7'],
  ])('%s', (_name, value, expected) => {
    expect(formatNumber(value)).toBe(expected)
  })
})
