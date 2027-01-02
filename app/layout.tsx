import type { ReactNode } from "react";
import { Anek_Devanagari, Anek_Gujarati, M_PLUS_1, Noto_Sans_Georgian, Saira } from "next/font/google";
import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { prefs, words } from "@/lib/prefs";
import logo from "./login/vbf-logo.png";
import { KEEP_OFFER } from "./settings/keep-offer";
import { NavLink } from "./nav-link";
import { ThemeButton } from "./theme-button";
import { WordsProvider } from "./words-context";
import "./globals.css";

// "cover" lets the bottom menu sit clear of the bar that phones draw at the foot of the screen.
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };
export const generateMetadata = async () => ({ title: (await words()).site, icons: { icon: "/app/icon-192.png", apple: "/app/icon-512.png" } });
// Saira draws the Latin letters and numbers. The others each cover one more script, and a browser downloads one only when the page uses it.
const latin = Saira({ subsets: ["latin"], style: ["normal", "italic"], axes: ["wdth"], variable: "--latin", adjustFontFallback: false });
const hindi = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--hindi", preload: false, adjustFontFallback: false });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], axes: ["wdth"], variable: "--gujarati", preload: false, adjustFontFallback: false });
const georgian = Noto_Sans_Georgian({ subsets: ["georgian"], variable: "--georgian", preload: false, adjustFontFallback: false });
const japanese = M_PLUS_1({ variable: "--japanese", preload: false, adjustFontFallback: false });
const fonts = [latin, hindi, gujarati, georgian, japanese].map((f) => f.variable).join(" ");

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const w = await words();
  const { language, mode, palette } = await prefs();
  // Without data-theme the page follows the device's light or dark setting.
  return (
    <html lang={language} data-theme={mode === "auto" ? undefined : mode} data-palette={palette} className={fonts}>
      <head><script dangerouslySetInnerHTML={{ __html: KEEP_OFFER }} /></head>
      <body><WordsProvider words={w}>
        <div className="hall" aria-hidden="true"><i /></div>
        <a href="#main" className="skip">{w.skip}</a>
        <header>
          <Link href="/" className="brand"><img src={logo.src} width={40} height={40} alt="" />{w.site}</Link>
          {user && <nav>
            <NavLink href="/" paths={["/", "/athlete", "/match", "/matches"]} icon="judoka">{w.judoka}</NavLink>
            <NavLink href="/competitions" paths={["/competitions"]} icon="cup">{w.competitions}</NavLink>
            {user.role === "admin" && <NavLink href="/staff" paths={["/staff"]} icon="staff">{w.staff}</NavLink>}
            <NavLink href="/settings" paths={["/settings"]} icon="settings">{w.settings}</NavLink>
          </nav>}
          <ThemeButton />
        </header>
        <main id="main">{children}</main>
      </WordsProvider></body>
    </html>
  );
}
