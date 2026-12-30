import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DcPricingStudio } from '@/components/dc-pricing-studio';
import { MarylandPricingStudio } from '@/components/maryland-pricing-studio';
import { homePreview } from '@/lib/home-preview';
import { isHomeRoute } from '@/lib/home-routes';
import { pageMetadata } from '@/lib/page-metadata';

/**
 * A studio opened at one home. Visitors never see this address: next.config.ts answers /dc?parcel=…, /dc/condos?parcel=…
 * and /maryland?parcel=… from here so the link previews as that home.
 */
type Params = Promise<{ market: string; parcel: string }>;

const STUDIOS = { dc: '/dc', 'dc-condos': '/dc/condos', maryland: '/maryland' } as const;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { market, parcel } = await params;
  if (!isHomeRoute(market, parcel)) return {};
  const home = homePreview(market, parcel) ?? {
    title: 'Home not found',
    description: 'This link does not name a home in Ascent’s DC and Maryland records. Search for an address instead.',
  };
  return pageMetadata({ ...home, path: `${STUDIOS[market]}?parcel=${parcel}`, index: false });
}

export default async function HomePreviewPage({ params }: { params: Params }) {
  const { market, parcel } = await params;
  if (!isHomeRoute(market, parcel)) notFound();
  return market === 'maryland' ? <MarylandPricingStudio /> : <DcPricingStudio condos={market === 'dc-condos'} />;
}
