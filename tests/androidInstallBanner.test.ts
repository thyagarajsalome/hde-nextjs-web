import { describe, it, expect } from "vitest";
import {
  PLAY_STORE_URL,
  shouldShowAndroidInstallBanner,
  type AndroidBannerCheckInput,
} from "../src/utils/androidInstallBanner";

const baseAndroidInput: AndroidBannerCheckInput = {
  userAgent:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
  hostname: "www.homedesignenglish.com",
  pathname: "/gallery/kitchen-designs",
  region: "IN",
  isStandalone: false,
  referrer: "https://www.google.com/",
  dismissedUntilRaw: null,
  now: 1_700_000_000_000,
};

describe("AndroidInstallBanner eligibility", () => {
  it("points directly to the HDE Play Store listing with web_share campaign", () => {
    expect(PLAY_STORE_URL).toBe(
      "https://play.google.com/store/apps/details?id=in.toolwebsite.twa&pcampaignid=web_share"
    );
  });

  it("shows on Android mobile browser in India mode", () => {
    expect(shouldShowAndroidInstallBanner(baseAndroidInput)).toBe(true);
  });

  it("hides on desktop, iOS, standalone PWA, or inside Android TWA referrer", () => {
    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0",
      })
    ).toBe(false);

    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)",
      })
    ).toBe(false);

    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        isStandalone: true,
      })
    ).toBe(false);

    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        referrer: "android-app://in.toolwebsite.twa",
      })
    ).toBe(false);
  });

  it("hides on US/Dubai domains or non-India regions and excluded routes", () => {
    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        hostname: "us.homedesignenglish.com",
      })
    ).toBe(false);

    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        region: "US",
      })
    ).toBe(false);

    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        pathname: "/admin/gallery",
      })
    ).toBe(false);
  });

  it("respects dismissal cooldown and re-shows after expiry", () => {
    const now = 1_700_000_000_000;
    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        dismissedUntilRaw: String(now + 60_000),
        now,
      })
    ).toBe(false);

    expect(
      shouldShowAndroidInstallBanner({
        ...baseAndroidInput,
        dismissedUntilRaw: String(now - 1000),
        now,
      })
    ).toBe(true);
  });
});
