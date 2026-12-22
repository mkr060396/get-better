// Tests for the pure push helpers (run with `npm test`).
import { describe, expect, it } from 'vitest'
import { isGoneStatus, REMINDER_MESSAGE, TEST_MESSAGE, urlBase64ToUint8Array } from '@/lib/push'

describe('urlBase64ToUint8Array', () => {
  it('decodes text with and without missing = padding', () => {
    expect([...urlBase64ToUint8Array('AQID')]).toEqual([1, 2, 3])
    expect([...urlBase64ToUint8Array('AQ')]).toEqual([1])
  })

  it('understands the web-safe characters - and _', () => {
    // The same two bytes are written "+/8=" in normal base64.
    expect([...urlBase64ToUint8Array('-_8')]).toEqual([251, 255])
  })
})

describe('isGoneStatus', () => {
  it.each([404, 410])('%s means the device is gone', (status) => {
    expect(isGoneStatus(status)).toBe(true)
  })

  it.each([undefined, 201, 401, 429, 500])('%s keeps the device', (status) => {
    expect(isGoneStatus(status)).toBe(false)
  })
})

describe('notification texts', () => {
  it('never sound like guilt or reveal health data', () => {
    for (const { title, body } of [REMINDER_MESSAGE, TEST_MESSAGE]) {
      expect(`${title} ${body}`).not.toMatch(/miss|forgot|streak|mood|sleep|medic|dose/i)
    }
  })
})
