import type { ReactNode } from "react";
import { Archivo } from "next/font/google";
import { cookies } from "next/headers";
import Link from "next/link";
import { currentUser, endSession } from "@/lib/auth";
import { THEME_COOKIE } from "@/lib/theme";
import { redirect } from "next/navigation";
import logo from "./login/vbf-logo.png";
import { NavLink } from "./nav-link";
import { ThemeButton } from "./theme-button";
import "./globals.css";

export const metadata = { title: "VBF x Judo Video Library" };
const display = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--display" });

async function signOut() {
  "use server";
  await endSession();
  redirect("/login");
}

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  // Without a saved choice there is no attribute, and the page follows the device's setting.
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  const theme = saved === "dark" || saved === "light" ? saved : undefined;
  return (
    <html lang="en" data-theme={theme} className={display.variable} suppressHydrationWarning>
      <body>
        <div className="hall" aria-hidden="true"><i /></div>
        <a href="#main" className="skip">Skip to the page</a>
        <header>
          <Link href="/" className="brand"><img src={logo.src} width={40} height={40} alt="" />VBF x Judo Video Library</Link>
          <nav>
            {user && <NavLink href="/" paths={["/", "/athlete"]}>Judoka</NavLink>}
            {user && <NavLink href="/matches" paths={["/matches", "/match"]}>Matches</NavLink>}
            {user?.role === "admin" && <NavLink href="/staff" paths={["/staff"]}>Staff</NavLink>}
            {user && <form action={signOut}><button className="link">Sign out</button></form>}
            <ThemeButton />
          </nav>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
