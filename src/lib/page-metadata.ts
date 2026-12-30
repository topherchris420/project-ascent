import type { Metadata } from 'next';

/**
 * One page's title, search description and link preview. Next.js replaces a parent's whole preview when a page sets any
 * part of it, the picture included, so every part is given here.
 */
export function pageMetadata({
  title,
  description,
  path,
  image = '/opengraph-image',
  index = true,
}: {
  title: string;
  description: string;
  path: string;
  /** The page's own preview picture, when it has one. */
  image?: string;
  /** False for one home or one search: they can be shared, but search engines should not list them. */
  index?: boolean;
}): Metadata {
  return {
    title: `${title} · Ascent`,
    description,
    ...(index ? { alternates: { canonical: path } } : { robots: { index: false } }),
    openGraph: {
      type: 'website',
      siteName: 'Ascent',
      title,
      description,
      url: path,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description },
  };
}
