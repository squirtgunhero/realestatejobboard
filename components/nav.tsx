"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Header link that marks the section you're in with the MAVERIX red rule. */
export function NavLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  const path = usePathname();
  const active = path === href || path.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`meta relative py-2 text-[11px] whitespace-nowrap transition-colors after:absolute after:inset-x-0 after:-bottom-px after:h-px after:origin-left after:bg-brand after:transition-transform after:duration-300 ${
        active ? "text-white after:scale-x-100" : "text-white/70 after:scale-x-0 hover:text-white hover:after:scale-x-100"
      } ${className}`}
    >
      {children}
    </Link>
  );
}

/** Auto-applies a filter as soon as a choice is made, so there is no extra Search click. */
export function FilterSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
