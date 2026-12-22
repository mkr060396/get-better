// -----------------------------------------------------------------------------
// Zod schemas for push subscriptions
// -----------------------------------------------------------------------------
// A "subscription" is what the browser hands us when you allow notifications:
// - endpoint: a secret web address at the push service, unique to this device
// - keys:     used to encrypt the message, so only this device can read it
//
// Our server later sends a request to `endpoint`, so we must not accept just any
// text there. Only https addresses get through.
// -----------------------------------------------------------------------------
import { z } from 'zod'

// base64url text: letters, digits, - and _ (sometimes = at the end)
const base64url = z.string().regex(/^(?:\w|-)+=*$/).max(200)

export const PushKeysSchema = z.object({ p256dh: base64url, auth: base64url })

export const PushEndpointSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(2000),
})

// The browser also sends `expirationTime`. z.object() drops unknown keys, so
// only what we use ends up in the database.
export const PushSubscriptionSchema = PushEndpointSchema.extend({ keys: PushKeysSchema })
