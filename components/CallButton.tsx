"use client";

import { useEffect, useState } from "react";

interface CallButtonProps {
  phone: string;
  phoneHref: string;
}

/** Floating call-to-action that fades in once the user scrolls past the hero. */
export function CallButton({
  phone,
  phoneHref,
}: CallButtonProps): React.ReactElement {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 520);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <a
      href={phoneHref}
      aria-label={`Call ${phone}`}
      className={`fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full bg-signal px-5 py-3.5 text-sm font-bold text-onaccent shadow-[var(--shadow-float)] transition-all duration-300 hover:brightness-105 ${
        show
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      <span className="relative flex size-5 items-center justify-center">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-onaccent/30" />
        <svg viewBox="0 0 24 24" fill="none" className="relative size-5">
          <path
            d="M6.5 3.5 9 4l1 3.5L8 9.5a12 12 0 0 0 6 6l2-2 3.5 1 .5 2.5a2 2 0 0 1-2 2.3A16 16 0 0 1 4.2 5.5 2 2 0 0 1 6.5 3.5Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            fill="currentColor"
            fillOpacity="0.15"
          />
        </svg>
      </span>
      <span>Call the shop</span>
    </a>
  );
}
