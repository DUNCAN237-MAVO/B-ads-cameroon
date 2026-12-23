"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import InstallAppButton from "@/components/InstallAppButton";

const links = [
  { href: "/feed", label: "Feed" },
  { href: "/create-ad", label: "Create Ad" },
  { href: "/studio", label: "Studio" },
  { href: "/templates", label: "Templates" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/pricing", label: "Pricing" },
  { href: "/login", label: "Login" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.08] bg-[#0b0b0a]/85 backdrop-blur-xl">
      <nav className="page-shell flex h-[72px] items-center justify-between" aria-label="Main navigation">
        <Link href="/" className="flex items-center gap-3" onClick={() => setMenuOpen(false)}>
          <span className="grid h-10 w-10 place-items-center rounded-full border border-[#f0d48a]/70 bg-[#d8ad4c] text-xl font-black text-[#17130a] shadow-[0_0_24px_rgba(216,173,76,0.2)]">
            B
          </span>
          <span className="text-[15px] font-bold tracking-[0.18em] text-[#f8f6f0]">B-ADS</span>
        </Link>

        <div className="hidden items-center gap-0.5 lg:flex">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className={`rounded-full px-3 py-2 text-sm transition-colors ${
                pathname === href ? "text-[#f0d48a]" : "text-[#c2c0b9] hover:text-white"
              }`}
            >
              {label}
            </Link>
          ))}
          <InstallAppButton className="outline-button ml-2 min-h-10 px-3 text-xs" />
          <Link href="/create-ad" className="gold-button ml-1 min-h-10 px-3 text-xs">Start advertising</Link>
        </div>

        <button
          type="button"
          className="grid h-10 w-10 place-items-center rounded-full border border-white/10 text-xl text-white lg:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span aria-hidden="true">{menuOpen ? "×" : "☰"}</span>
        </button>
      </nav>

      {menuOpen && (
        <div className="border-t border-white/10 bg-[#0b0b0a] px-5 py-3 lg:hidden">
          <div className="page-shell flex flex-col">
            {links.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMenuOpen(false)}
                className={`border-b border-white/[0.07] py-3 text-sm ${
                  pathname === href ? "text-[#f0d48a]" : "text-[#e7e5df]"
                }`}
              >
                {label}
              </Link>
            ))}
            <InstallAppButton className="outline-button mt-3 w-full text-sm" />
          </div>
        </div>
      )}
    </header>
  );
}
