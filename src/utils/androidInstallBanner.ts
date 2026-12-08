export const PLAY_STORE_URL =
  "https://play.google.com/store/apps/details?id=in.toolwebsite.twa&pcampaignid=web_share";

export const ANDROID_BANNER_DISMISS_KEY = "hde_android_banner_dismissed_until";
export const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

const EXCLUDED_PATH_PREFIXES = ["/admin", "/signin", "/signup", "/upgrade"];

export interface AndroidBannerCheckInput {
  userAgent: string;
  hostname: string;
  pathname: string;
  region: "IN" | "US" | "AE" | null;
  isStandalone: boolean;
  referrer: string;
  dismissedUntilRaw: string | null;
  now?: number;
}

/**
 * Determines whether to display the floating Android Play Store install banner.
 * Only surfaces on Android mobile web browsers in India/main mode when not already
 * running inside the installed TWA/PWA wrapper or within a dismissal cooldown.
 */
export function shouldShowAndroidInstallBanner({
  userAgent,
  hostname,
  pathname,
  region,
  isStandalone,
  referrer,
  dismissedUntilRaw,
  now = Date.now(),
}: AndroidBannerCheckInput): boolean {
  if (!userAgent || !/android/i.test(userAgent)) return false;
  if (isStandalone) return false;
  if (referrer && referrer.toLowerCase().includes("android-app://")) return false;

  const lowerHost = (hostname || "").toLowerCase();
  if (
    lowerHost.startsWith("us.") ||
    lowerHost.includes("us.localhost") ||
    lowerHost.startsWith("dubai.") ||
    lowerHost.includes("dubai.localhost")
  ) {
    return false;
  }

  if (region !== "IN") return false;

  if (EXCLUDED_PATH_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return false;
  }

  if (dismissedUntilRaw) {
    const dismissedUntil = Number(dismissedUntilRaw);
    if (Number.isFinite(dismissedUntil) && dismissedUntil > now) {
      return false;
    }
  }

  return true;
}
