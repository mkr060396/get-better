import { describe, expect, it } from 'vitest'
import { MOOD_OPTIONS, nearestOption } from '@/lib/scales'

describe('nearestOption', () => {
  it.each([
    ['the lowest value', 1, 'Rough'],
    ['the highest value', 5, 'Great'],
    ['an average, rounded up', 3.5, 'Good'],
    ['an average, rounded down', 3.4, 'OK'],
    ['something below the scale', 0, 'Rough'],
    ['something above the scale', 9, 'Great'],
  ])('%s', (_name, value, expected) => {
    expect(nearestOption(MOOD_OPTIONS, value).label).toBe(expected)
  })
})
