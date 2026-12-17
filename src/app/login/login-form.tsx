'use client'
// -----------------------------------------------------------------------------
// Login form (Client Component)
// -----------------------------------------------------------------------------
// Why a Client Component? `useActionState` needs React state in the browser to
// show the error message and the "Logging in…" pending state.
// The form still works without JS too, since it posts to the Server Action.
// -----------------------------------------------------------------------------
import { useActionState } from 'react'
import { signIn, type LoginState } from './actions'

export function LoginForm() {
  // useActionState wires a Server Action to a form and gives us:
  //   state     -> whatever the action returned last time (our error)
  //   action    -> pass to <form action>
  //   isPending -> true while the request is in flight
  const [state, action, isPending] = useActionState<LoginState, FormData>(signIn, null)

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Email</span>
        <input
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          className="field"
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Password</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="field"
        />
      </label>

      {/* role="alert" makes screen readers announce the error when it appears */}
      {state?.error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={isPending} className="btn-primary mt-2">
        {isPending ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  )
}
