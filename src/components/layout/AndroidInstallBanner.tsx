"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useRegion } from "@/context/RegionContext";
import { trackEvent } from "@/lib/analytics";
import {
  ANDROID_BANNER_DISMISS_KEY,
  DISMISS_COOLDOWN_MS,
  PLAY_STORE_URL,
  shouldShowAndroidInstallBanner,
} from "@/utils/androidInstallBanner";

export default function AndroidInstallBanner() {
  const { region, isReady } = useRegion();
  const pathname = usePathname() || "/";
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!isReady || typeof window === "undefined") {
      setVisible(false);
      return;
    }

    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      window.matchMedia?.("(display-mode: fullscreen)")?.matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone);

    let dismissedUntilRaw: string | null = null;
    try {
      dismissedUntilRaw = window.localStorage.getItem(ANDROID_BANNER_DISMISS_KEY);
    } catch {
      dismissedUntilRaw = null;
    }

    const eligible = shouldShowAndroidInstallBanner({
      userAgent: window.navigator.userAgent || "",
      hostname: window.location.hostname || "",
      pathname,
      region,
      isStandalone,
      referrer: document.referrer || "",
      dismissedUntilRaw,
    });

    setVisible(eligible);
  }, [isReady, region, pathname]);

  if (!visible) return null;

  const persistCooldown = (ms: number) => {
    try {
      window.localStorage.setItem(ANDROID_BANNER_DISMISS_KEY, String(Date.now() + ms));
    } catch {
      // Ignore storage quota / private-mode errors
    }
    setVisible(false);
  };

  return (
    <aside
      aria-label="Install HDE Android App"
      className="fixed inset-x-3 z-40 pointer-events-none motion-reduce:transition-none print:hidden"
      style={{
        bottom: "max(0.75rem, env(safe-area-inset-bottom, 0px))",
        paddingLeft: "env(safe-area-inset-left, 0px)",
        paddingRight: "env(safe-area-inset-right, 0px)",
      }}
    >
      <div className="pointer-events-auto max-w-lg mx-auto bg-[#0f2042]/95 dark:bg-zinc-900/95 backdrop-blur-md text-white rounded-2xl border border-[#c5a059]/35 shadow-2xl px-3 py-2 flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
        <button
          type="button"
          onClick={() => {
            trackEvent("android_app_banner_dismissed", { region: region || "unknown" });
            persistCooldown(DISMISS_COOLDOWN_MS);
          }}
          aria-label="Close Android app install banner"
          className="min-h-[44px] min-w-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <i className="fas fa-times text-sm" aria-hidden="true"></i>
        </button>

        <img
          src="/icon-192x192.png"
          alt="HDE App Icon"
          width={40}
          height={40}
          className="w-10 h-10 rounded-xl bg-white p-0.5 object-contain shrink-0 shadow-xs"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <p className="text-xs sm:text-sm font-bold text-white leading-tight m-0">
              HDE Android App
            </p>
            <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400/15 text-amber-300 text-[10px] font-bold leading-none">
              <i className="fas fa-star text-[9px]" aria-hidden="true"></i>
              <span>4.8</span>
            </span>
          </div>
          <p className="text-[11px] text-slate-300 leading-snug m-0 mt-0.5">
            Fast calculators, BOQ &amp; floor plans
          </p>
        </div>

        <a
          href={PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            trackEvent("android_app_install_clicked", { source: "floating_banner", region: region || "unknown" });
            persistCooldown(DISMISS_COOLDOWN_MS);
          }}
          className="min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#c5a059] to-[#b38e47] hover:from-[#d1ad65] hover:to-[#c5a059] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-md active:scale-95 transition-all no-underline shrink-0"
        >
          <i className="fab fa-google-play text-xs" aria-hidden="true"></i>
          <span>Install</span>
        </a>
      </div>
    </aside>
  );
}
