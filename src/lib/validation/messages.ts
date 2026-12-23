// -----------------------------------------------------------------------------
// Zod schema for the gentle messages
// -----------------------------------------------------------------------------
// The browser only says WHICH message it's about. The text is looked up on the
// server, so nobody can use the action to save a text of their own.
// -----------------------------------------------------------------------------
import { z } from 'zod'
import { MESSAGE_KEYS } from '@/lib/messages'

// strictObject = an unknown extra field is an error, instead of being ignored.
export const MessageKeySchema = z.strictObject({ key: z.enum(MESSAGE_KEYS) })
