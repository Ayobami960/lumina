
"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

type TurnstileOptions = {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
};

type Turnstile = {
  render: (
    element: HTMLElement,
    options: TurnstileOptions
  ) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

export function HumanCheck({
  onToken,
}: {
  onToken: (token: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!siteKey || !ready || !box.current || !window.turnstile) {
      return;
    }

    const widgetId = window.turnstile.render(box.current, {
      sitekey: siteKey,
      theme: "auto",

      callback: (token) => {
        onToken(token);
      },

      "expired-callback": () => {
        onToken("");
      },

      "error-callback": () => {
        onToken("");
      },
    });

    return () => {
      window.turnstile?.remove(widgetId);
    };
  }, [ready, onToken]);

  if (!siteKey) {
    return null;
  }

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />

      <div
        ref={box}
        className="min-h-16.25"
      />
    </>
  );
}
