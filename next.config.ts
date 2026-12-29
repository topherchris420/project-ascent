import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['pg', 'node:sqlite', 'unpdf'],
  // The DC public-record routes read bundled CC BY snapshots at runtime.
  outputFileTracingIncludes: {
    '/api/dc/*': ['./src/datasets/dc/**/*'],
    '/api/dc-condos/*': ['./src/datasets/dc-condos/**/*'],
    '/api/maryland/*': ['./src/datasets/maryland/**/*'],
    '/sales': ['./src/datasets/sales-search/**/*'],
    // Names the address in a shared home link's preview.
    '/preview/*/*': ['./src/datasets/dc/**/*', './src/datasets/dc-condos/**/*', './src/datasets/maryland/**/*'],
  },
  outputFileTracingExcludes: {
    '/*': ['./.data/**/*', './evidence/**/*', './tests/**/*', './test-results/**/*', './playwright-report/**/*'],
  },
  poweredByHeader: false,
  devIndicators: false,
  /**
   * The studios are static pages that read ?parcel= in the browser, so a shared home link would preview as an empty
   * search. Only an address that names a home is answered by /preview, which adds the home's address to the same
   * studio; every other visit keeps the static page.
   */
  async rewrites() {
    const named = (source: string, market: string, parcel: string) => ({
      source,
      has: [{ type: 'query' as const, key: 'parcel', value: `(?<parcel>${parcel})` }],
      destination: `/preview/${market}/:parcel`,
    });
    return {
      beforeFiles: [
        named('/dc', 'dc', '[A-Za-z0-9_]{4,32}'),
        named('/dc/condos', 'dc-condos', '[A-Za-z0-9_]{4,32}'),
        named('/maryland', 'maryland', '\\d{10,12}'),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
          {
            key: 'Content-Security-Policy',
            value: `default-src 'self'; script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`,
          },
        ],
      },
      {
        // Unversioned names, so a week in the browser and a refresh in the background rather than forever.
        source: '/fonts/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=2592000' }],
      },
      {
        source: '/account/:path*',
        headers: [
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Cache-Control', value: 'no-store' },
        ],
      },
    ];
  },
};
export default config;
