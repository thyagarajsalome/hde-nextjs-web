import posthog from 'posthog-js';

const POSTHOG_KEY =
  process.env.NEXT_PUBLIC_POSTHOG_KEY ||
  'phc_pKcqbJSz6ofhnkBaBecx9RL4swXoC4pQKpjsi4ynnYER';
const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com';

if (
  typeof window !== 'undefined' &&
  POSTHOG_KEY &&
  !window.location.pathname.startsWith('/admin')
) {
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    ui_host: 'https://us.posthog.com',
    defaults: 'latest',
    person_profiles: 'identified_only',
    session_recording: {
      maskAllInputs: true,
    },
  });
}
