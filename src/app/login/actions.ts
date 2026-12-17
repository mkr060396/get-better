'use server'
// -----------------------------------------------------------------------------
// Login Server Action
// -----------------------------------------------------------------------------
// 'use server' turns every exported function in this file into a Server Action:
// the browser can call it (e.g. from a <form action={...}>), but the code only
// ever runs on the server. Passwords never touch client-side JS logic.
// -----------------------------------------------------------------------------
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

// Zod describes what valid input looks like, then checks real input against it.
// Never trust form data: it's whatever the browser sends.
const LoginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
})

// What the form gets back. `null` = nothing to show yet.
export type LoginState = { error: string } | null

export async function signIn(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) {
    return { error: 'Please enter your email and password.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword(parsed.data)

  if (error) {
    // Keep it vague on purpose: don't reveal whether the email exists.
    return { error: "That didn't work. Check your email and password and try again." }
  }

  // Success: Supabase has set the session cookies. Off to Today.
  redirect('/')
}
