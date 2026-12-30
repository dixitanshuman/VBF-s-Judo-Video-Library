"use client";
import { useActionState, type ReactNode } from "react";
import { useWords } from "./words-context";

export type State = { error?: string; label?: string; secret?: string } | null;

export function ActionForm({ action, button, children, className }: {
  action: (s: State, f: FormData) => Promise<State>; button: string; children?: ReactNode; className?: string;
}) {
  const w = useWords();
  const [state, run, busy] = useActionState(action, null);
  return (
    <form action={run} className={className}>
      {children}
      <button className="main" disabled={busy}>{busy ? w.wait : button}</button>
      {state?.error && <p className="error" role="alert">{state.error}</p>}
      {state?.secret && <div className="secret" role="status"><strong>{state.label}</strong><br /><code>{state.secret}</code></div>}
    </form>
  );
}
