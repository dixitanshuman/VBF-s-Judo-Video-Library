"use client";
import type { ReactNode } from "react";

export function Filters({ children }: { children: ReactNode }) {
  return <form className="filters" onChange={(e) => (e.target as HTMLElement).tagName === "SELECT" && e.currentTarget.requestSubmit()}>{children}</form>;
}
