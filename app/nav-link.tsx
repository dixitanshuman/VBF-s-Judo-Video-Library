"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** A header link that shows when you are in its part of the site. "paths" lists the addresses that belong to it. */
export function NavLink({ href, paths, children }: { href: string; paths: string[]; children: string }) {
  const here = usePathname();
  return <Link href={href} aria-current={paths.some((p) => here === p || here.startsWith(`${p}/`)) ? "page" : undefined}>{children}</Link>;
}
