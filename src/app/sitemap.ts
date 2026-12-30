import type { MetadataRoute } from 'next';
import { salesPlaces } from '@/lib/sales-places';
import { PUBLIC_PAGES, siteOrigin } from '@/lib/site-origin';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  const places = salesPlaces().map(place => `/sales/${place.slug}`);
  return [...PUBLIC_PAGES, ...places].map(path => ({
    url: `${origin}${path === '/' ? '' : path}`,
    changeFrequency: 'monthly',
    priority: path === '/' ? 1 : 0.7,
  }));
}
