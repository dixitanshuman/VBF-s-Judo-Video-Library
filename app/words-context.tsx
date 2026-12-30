"use client";
import { createContext, useContext, type ReactNode } from "react";
import type { Words } from "@/lib/words";

const Context = createContext<Words | null>(null);
/** Hands the chosen language to the parts of the page that run in the browser. */
export const WordsProvider = ({ words, children }: { words: Words; children: ReactNode }) => <Context value={words}>{children}</Context>;
export const useWords = () => useContext(Context)!;
