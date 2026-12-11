import type { NextConfig } from "next";

// Proxy to the region in NEXT_PUBLIC_POSTHOG_HOST: us.i.posthog.com or eu.i.posthog.com
const posthogApiHost = new URL(process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com").hostname;
const posthogAssetHost = posthogApiHost.replace(".i.posthog.com", "-assets.i.posthog.com");

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'ncontvjtfhsabphxfuhb.supabase.co',
      },
      {
        protocol: 'https',
        hostname: 'pub-b20d9352722b43219ceb523a3a0c89d5.r2.dev',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/ingest/static/:path*',
        destination: `https://${posthogAssetHost}/static/:path*`,
      },
      {
        source: '/ingest/array/:path*',
        destination: `https://${posthogAssetHost}/array/:path*`,
      },
      {
        source: '/ingest/:path*',
        destination: `https://${posthogApiHost}/:path*`,
      },
    ];
  },
  // This is required to support PostHog trailing slash API requests
  skipTrailingSlashRedirect: true,
  async redirects() {
    return [
      {
        source: '/visualizer',
        destination: '/#tools',
        permanent: true,
      },
      {
        source: '/buy',
        destination: '/download#pricing',
        permanent: true,
      },
      {
        source: '/blog/virtual-wall-paint-color-visualizer-tool',
        destination: '/blog',
        permanent: true,
      },
      {
        source: '/calculators/:calc',
        destination: '/?region=US&calc=:calc#tools',
        permanent: true,
      },
      {
        source: '/winter-home-guide',
        destination: '/blog/winter-home-improvement-projects-cost-checklist',
        permanent: true,
      },
      {
        source: '/home-planning',
        destination: '/plans',
        permanent: true,
      },
      {
        source: '/home-planning-concept',
        destination: '/plans',
        permanent: true,
      },
      {
        source: '/concept',
        destination: '/plans',
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/sitemap.xml',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/robots.txt',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, s-maxage=86400' },
        ],
      },
      {
        source: '/((?!api|_next|admin|dashboard|signin|signup).*)',
        headers: [
          { key: 'Cache-Control', value: 'public, s-maxage=3600, stale-while-revalidate=86400' },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), unload=*' },
        ],
      },
    ];
  },
};

export default nextConfig;

