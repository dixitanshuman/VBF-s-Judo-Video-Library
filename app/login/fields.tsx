"use client";
import { useState } from "react";
import { useWords } from "../words-context";

// The email is controlled so that it survives the form reset after a failed attempt.
export function Fields() {
  const w = useWords();
  const [email, setEmail] = useState("");
  const [shown, setShown] = useState(false);
  return (
    <>
      <label>{w.email}
        <input name="email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <div className="password">
        <label htmlFor="password">{w.password}</label>
        <input id="password" name="password" type={shown ? "text" : "password"} autoComplete="current-password"
          autoCapitalize="none" spellCheck={false} required />
        <button type="button" className="link" aria-controls="password" aria-label={shown ? w.hidePassword : w.showPassword}
          onClick={() => setShown(!shown)}>{shown ? w.hide : w.show}</button>
      </div>
    </>
  );
}
