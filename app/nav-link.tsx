"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS = {
  judoka: "M12 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6M5 21v-5l3-4h8l3 4v5M8 12l6 6M16 12l-2.500 2.500M8 18h8",
  cup: "M8 4h8v6a4 4 0 0 1-8 0zM8 5.500H4.500c0 3 1.500 4.500 3.700 4.500M16 5.500h3.500c0 3-1.500 4.500-3.700 4.500M12 14v4M8 20.500h8M9.500 18h5",
  staff: "M9 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 20v-2l3-4h6l3 4v2M16 4.500a3 3 0 0 1 0 5.500M18 14l3 4v2",
  settings: "M4 7h9M19 7h1M4 17h1M11 17h9M16 4.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M8 14.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5",
};

/** A menu link that shows when you are in its part of the site. "paths" lists the addresses that belong to it. The icon appears on phones. */
export function NavLink({ href, paths, icon, children }: { href: string; paths: string[]; icon: keyof typeof ICONS; children: string }) {
  const here = usePathname();
  return (
    <Link href={href} aria-current={paths.some((p) => here === p || here.startsWith(`${p}/`)) ? "page" : undefined}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={ICONS[icon]} /></svg>{children}
    </Link>
  );
}
