import posthog from 'posthog-js';

export function trackEvent(
  eventName: string,
  properties?: Record<string, string | number | boolean | null | undefined>
): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin')) return;

  try {
    posthog.capture(eventName, {
      ...properties,
      hostname: window.location.hostname,
      pathname: window.location.pathname,
    });
  } catch {
    // Analytics should never interrupt user flows
  }
}
