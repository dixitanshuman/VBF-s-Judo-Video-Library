import type { ReactNode } from "react";
import Link from "next/link";
import { currentUser, endSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import "./globals.css";

export const metadata = { title: "VBF Judo Library" };

async function signOut() {
  "use server";
  await endSession();
  redirect("/login");
}

export default async function Layout({ children }: { children: ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        {process.env.SITE_NOTICE && <div className="notice">{process.env.SITE_NOTICE}</div>}
        <header>
          <Link href="/" className="brand">VBF Judo Library</Link>
          {user && (
            <nav>
              {user.role === "admin" && <Link href="/people">People</Link>}
              <form action={signOut}><button className="link">Sign out</button></form>
            </nav>
          )}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
