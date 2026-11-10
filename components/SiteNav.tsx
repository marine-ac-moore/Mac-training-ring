"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SettingsMenu } from "./SettingsMenu";

interface SiteNavProps {
  business: string;
  phone: string;
  phoneHref: string;
}

export function SiteNav({
  business,
  phone,
  phoneHref,
}: SiteNavProps): React.ReactElement {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const brand = business.split("—")[0].trim();

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled ? "glass-strong shadow-[var(--shadow-card)]" : "bg-transparent"
      }`}
    >
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6"
      >
        <Link href="/" className="flex items-center gap-2.5">
          <Image src="/logo-mark.png" alt="" width={32} height={32} className="size-8" priority />
          <span className="font-[family-name:var(--font-brand)] text-[13px] uppercase leading-tight tracking-wide text-ink sm:text-sm">
            {brand}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <a
            href={phoneHref}
            className="flex items-center gap-2 rounded-full bg-signal px-4 py-2 text-sm font-bold text-onaccent shadow-[0_0_24px_-6px_oklch(82%_0.15_82_/_0.7)] transition hover:brightness-105"
          >
            <PhoneIcon className="size-4" />
            <span className="hidden sm:inline">{phone}</span>
            <span className="sm:hidden">Call</span>
          </a>
          <SettingsMenu />
        </div>
      </nav>
    </header>
  );
}

function PhoneIcon({ className }: { className?: string }): React.ReactElement {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <path
        d="M6.5 3.5 9 4l1 3.5L8 9.5a12 12 0 0 0 6 6l2-2 3.5 1 .5 2.5a2 2 0 0 1-2 2.3A16 16 0 0 1 4.2 5.5 2 2 0 0 1 6.5 3.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.15"
      />
    </svg>
  );
}
