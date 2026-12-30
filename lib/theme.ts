import type { Language } from "./text";

export const MODES = ["light", "dark", "auto"] as const;
export const PALETTES = ["arena", "tatami", "sun", "belt", "sakura", "neon"] as const;
export type Prefs = { language: Language; mode: (typeof MODES)[number]; palette: (typeof PALETTES)[number] };
