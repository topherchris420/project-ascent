import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ascent · Real estate intelligence for homeowners',
    short_name: 'Ascent',
    description:
      'Look up a covered DC or Maryland home, inspect the recorded sales behind its price and keep the reasoning.',
    id: '/',
    start_url: '/',
    scope: '/',
    lang: 'en-US',
    categories: ['finance', 'lifestyle'],
    display: 'standalone',
    background_color: '#faf9f6',
    theme_color: '#faf9f6',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/apple-icon', sizes: '180x180', type: 'image/png' },
      { src: '/app-icon/192', sizes: '192x192', type: 'image/png' },
      { src: '/app-icon/512', sizes: '512x512', type: 'image/png' },
      { src: '/app-icon/512', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Search recorded sales', url: '/sales' },
      { name: 'My Home', url: '/home' },
    ],
  };
}
