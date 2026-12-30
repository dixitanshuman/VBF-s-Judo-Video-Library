import type { ReactNode } from "react";
import { Anek_Devanagari, Anek_Gujarati, M_PLUS_1, Noto_Sans_Georgian, Saira } from "next/font/google";
import Link from "next/link";
import { currentUser, endSession } from "@/lib/auth";
import { prefs, words } from "@/lib/prefs";
import { redirect } from "next/navigation";
import logo from "./login/vbf-logo.png";
import { NavLink } from "./nav-link";
import { ThemeButton } from "./theme-button";
import { WordsProvider } from "./words-context";
import "./globals.css";

export const generateMetadata = async () => ({ title: (await words()).site });
// Saira draws the Latin letters and numbers. The others each cover one more script, and a browser downloads one only when the page uses it.
const latin = Saira({ subsets: ["latin"], style: ["normal", "italic"], axes: ["wdth"], variable: "--latin", adjustFontFallback: false });
const hindi = Anek_Devanagari({ subsets: ["devanagari"], axes: ["wdth"], variable: "--hindi", preload: false, adjustFontFallback: false });
const gujarati = Anek_Gujarati({ subsets: ["gujarati"], axes: ["wdth"], variable: "--gujarati", preload: false, adjustFontFallback: false });
const georgian = Noto_Sans_Georgian({ subsets: ["georgian"], variable: "--georgian", preload: false, adjustFontFallback: false });
const japanese = M_PLUS_1({ variable: "--japanese", preload: false, adjustFontFallback: false });
const fonts = [latin, hindi, gujarati, georgian, japanese].map((f) => f.variable).join(" ");

async function signOut() {
  "use server";
  await endSession();
  redirect("/login");
}

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  const w = await words();
  const { language, mode, palette } = await prefs();
  // Without data-theme the page follows the device's light or dark setting.
  return (
    <html lang={language} data-theme={mode === "auto" ? undefined : mode} data-palette={palette} className={fonts}>
      <body><WordsProvider words={w}>
        <div className="hall" aria-hidden="true"><i /></div>
        <a href="#main" className="skip">{w.skip}</a>
        <header>
          <Link href="/" className="brand"><img src={logo.src} width={40} height={40} alt="" />{w.site}</Link>
          <nav>
            {user && <NavLink href="/" paths={["/", "/athlete"]}>{w.judoka}</NavLink>}
            {user && <NavLink href="/matches" paths={["/matches", "/match"]}>{w.matches}</NavLink>}
            {user?.role === "admin" && <NavLink href="/staff" paths={["/staff"]}>{w.staff}</NavLink>}
            {user && <NavLink href="/settings" paths={["/settings"]}>{w.settings}</NavLink>}
            {user && <form action={signOut}><button className="link">{w.signOut}</button></form>}
            <ThemeButton />
          </nav>
        </header>
        <main id="main">{children}</main>
      </WordsProvider></body>
    </html>
  );
}
