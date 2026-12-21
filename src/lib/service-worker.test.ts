// -----------------------------------------------------------------------------
// Tests for public/sw.js (run with `npm test`)
// -----------------------------------------------------------------------------
// The service worker is a plain script that expects a global `self`, so it can't
// be imported. Instead we read the file and run it with a fake `self` that writes
// down what happens. (It's here and not in public/, because everything in public/
// is put online.)
// -----------------------------------------------------------------------------
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'

const code = readFileSync('public/sw.js', 'utf8')

type FakeWindow = { url: string; canNavigate?: boolean }

function startWorker(windows: FakeWindow[] = []) {
  const log: string[] = []
  const handlers: Record<string, (event: object) => void> = {}

  const clients = windows.map(({ url, canNavigate = true }) => {
    const client = {
      url,
      focus: async () => {
        log.push('focus')
        return client
      },
      navigate: async (to: string) => {
        if (!canNavigate) throw new TypeError('not controlled')
        log.push(`navigate ${to}`)
      },
    }
    return client
  })

  runInNewContext(code, {
    URL,
    self: {
      addEventListener: (name: string, handler: (event: object) => void) => {
        handlers[name] = handler
      },
      registration: {
        showNotification: async (title: string, options: { body: string; tag: string }) => {
          log.push(`show ${title} | ${options.body} | ${options.tag}`)
        },
      },
      clients: {
        matchAll: async () => clients,
        openWindow: async (to: string) => {
          log.push(`open ${to}`)
        },
      },
    },
  })

  /** Fires an event and waits for everything passed to waitUntil(). */
  async function fire(name: string, event: object) {
    let work: Promise<unknown> | undefined
    handlers[name]({ ...event, waitUntil: (promise: Promise<unknown>) => (work = promise) })
    await work
  }
  return { log, fire }
}

const tap = { notification: { close: () => {} } }

describe('a push arrives', () => {
  it('shows the message from the server', async () => {
    const { log, fire } = startWorker()
    await fire('push', { data: { json: () => ({ title: 'A', body: 'B', tag: 'C' }) } })
    expect(log).toEqual(['show A | B | C'])
  })

  it('still shows something when the message cannot be read', async () => {
    const { log, fire } = startWorker()
    const broken = () => {
      throw new SyntaxError()
    }
    await fire('push', { data: { json: broken } })
    await fire('push', { data: null })
    expect(log).toHaveLength(2)
  })
})

describe('the notification is tapped', () => {
  it('opens Today when the app is closed', async () => {
    const { log, fire } = startWorker()
    await fire('notificationclick', tap)
    expect(log).toEqual(['open /'])
  })

  // Reloading a page from yesterday is the page's own job (NewDayGuard), so the
  // service worker must leave it alone.
  it('only brings the app to the front when it shows Today', async () => {
    const { log, fire } = startWorker([{ url: 'https://app.test/' }])
    await fire('notificationclick', tap)
    expect(log).toEqual(['focus'])
  })

  it('goes to Today when the app is open on another page', async () => {
    const { log, fire } = startWorker([{ url: 'https://app.test/settings' }])
    await fire('notificationclick', tap)
    expect(log).toEqual(['focus', 'navigate /'])
  })

  it('opens a new window if the open one cannot be moved', async () => {
    const { log, fire } = startWorker([{ url: 'https://app.test/meds', canNavigate: false }])
    await fire('notificationclick', tap)
    expect(log).toEqual(['focus', 'open /'])
  })
})
