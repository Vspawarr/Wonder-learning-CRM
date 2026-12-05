"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Section tabs: one scrolling row on phones, wrapping on computers. */
export function PortalNav({ items }: { items: { href: string; label: string }[] }) {
  const path = usePathname();
  return (
    <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] min-[701px]:flex-wrap" aria-label="Portal sections">
      {items.map((i) => {
        const on = i.href === "/portal" ? path === "/portal" : path.startsWith(i.href);
        return (
          <Link key={i.href} href={i.href} className={`chip shrink-0 ${on ? "on" : ""}`} aria-current={on ? "page" : undefined}>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
