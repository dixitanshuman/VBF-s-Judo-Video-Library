"use client";
import { useState } from "react";

// The email is controlled so that it survives the form reset after a failed attempt.
export function Fields() {
  const [email, setEmail] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <>
      <label>Email
        <input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <div className="password">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type={shown ? "text" : "password"} autoComplete="current-password"
          autoCapitalize="none" spellCheck={false} required />
        <button type="button" className="link" aria-controls="password" aria-label={shown ? "Hide password" : "Show password"}
          onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
      </div>
    </>
  );
}
