// -----------------------------------------------------------------------------
// /login
// -----------------------------------------------------------------------------
// This page reads no cookies or request data, so with Cache Components it can
// be prerendered as fully static HTML (loads instantly). The proxy already
// redirects logged-in users away from here.
//
// There's deliberately no "sign up" link: this is a single-user app and
// public sign-ups will be switched off in Supabase.
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import { LoginForm } from './login-form'

export const metadata: Metadata = { title: 'Log in' }

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-8 px-6 py-12">
      <header className="flex flex-col gap-2 text-center">
        <span aria-hidden="true" className="text-5xl">
          🌱
        </span>
        <h1 className="text-2xl font-semibold">Get Better</h1>
        <p className="text-muted">Good to see you.</p>
      </header>
      <LoginForm />
    </main>
  )
}
