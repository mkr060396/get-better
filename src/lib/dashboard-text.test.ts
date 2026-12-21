// -----------------------------------------------------------------------------
// Tests for the dashboard sentences
// -----------------------------------------------------------------------------
import { describe, expect, it } from 'vitest'
import type { TrendPoint } from '@/lib/dashboard'
import {
  movementEmptyText,
  movementSummary,
  movementText,
  trendSummary,
} from '@/lib/dashboard-text'

describe('trendSummary', () => {
  const point = (value: number | null, average: number | null): TrendPoint => ({
    date: '2026-12-01',
    value,
    average,
  })

  it('shows the average of the LAST day, with one decimal', () => {
    expect(trendSummary([point(1, 1), point(4, 3.6428)], 'of 5')).toBe('7-day average: 3.6 of 5')
  })

  it('counts the logged days when the last day has no average', () => {
    expect(trendSummary([point(4, 4), point(3, 3.5), point(null, null)], 'of 5')).toBe(
      '2 days logged in the last 30',
    )
  })

  it('handles an empty list', () => {
    expect(trendSummary([], 'of 5')).toBe('0 days logged in the last 30')
  })
})

describe('movementText', () => {
  it.each([
    ['nothing', 0, null, null],
    ['once, without minutes', 1, null, 'Once'],
    ['once, with minutes', 1, 20, 'Once · 20 min'],
    ['several times', 3, 80, '3 times · 80 min'],
  ])('%s', (_name, sessions, exerciseMinutes, expected) => {
    expect(movementText({ sessions, exerciseMinutes })).toBe(expected)
  })
})

describe('movementSummary', () => {
  it('uses the right word for one and for several', () => {
    expect(movementSummary(1)).toBe('1 time in the last 30 days')
    expect(movementSummary(8)).toBe('8 times in the last 30 days')
  })
})

describe('movementEmptyText', () => {
  it('still counts the sessions when none of them have minutes', () => {
    expect(movementEmptyText(8, 8)).toContain('8 times in the last 30 days')
  })

  it('leaves it to the standard text when every session has minutes', () => {
    expect(movementEmptyText(2, 0)).toBeNull()
  })
})
