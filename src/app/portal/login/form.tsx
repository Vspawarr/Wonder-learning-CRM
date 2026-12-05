"use client";

import { useActionState, useState } from "react";
import { portalLogin } from "../actions";

export function PortalLoginForm() {
  const [error, action, pending] = useActionState(portalLogin, null);
  // Kept after a wrong password (the form clears its fields after each try).
  const [login, setLogin] = useState("");
  return (
    <form action={action}>
      <div className="fld">
        <label htmlFor="login">Login ID or mobile</label>
        <input className="in" id="login" name="login" autoComplete="username" autoCapitalize="none" required autoFocus value={login} onChange={(e) => setLogin(e.target.value)} />
      </div>
      <div className="fld">
        <label htmlFor="password">Password</label>
        <input className="in" id="password" name="password" type="password" autoComplete="current-password" required />
      </div>
      {error ? (
        <div className="note bad" role="alert">
          {error}
        </div>
      ) : null}
      <button className="btn pri mt-1 w-full justify-center" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
