"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/actions/auth";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, undefined);

  return (
    <form action={formAction} className="auth-card">
      <div>
        <p className="eyebrow">Private dashboard</p>
        <h1>Sign in to Kanban</h1>
      </div>

      <label>
        Email
        <input name="email" type="email" autoComplete="email" required placeholder="you@example.com" />
      </label>

      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>

      {state?.error ? <p className="form-error">{state.error}</p> : null}

      <button className="primary-button" type="submit" disabled={pending}>
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
