'use server'
// -----------------------------------------------------------------------------
// Settings Server Actions
// -----------------------------------------------------------------------------
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function signOut() {
  const supabase = await createClient()
  // Clears the session cookies (and revokes the refresh token on Supabase).
  await supabase.auth.signOut()
  redirect('/login')
}
