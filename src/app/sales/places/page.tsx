import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { usd } from '@/lib/sales-format';
import { MIN_PLACE_SALES, placeReport, salesPlaces, type SalesPlace } from '@/lib/sales-places';
import { pageMetadata } from '@/lib/page-metadata';
import '../../pricing-studio.css';
import '../../sales.css';

export const metadata = pageMetadata({
  title: 'Home sale prices by town and ZIP code',
  description:
    'Median recorded sale prices for Washington, DC ZIP codes and for towns and ZIP codes in Montgomery and Prince George’s counties, Maryland. Government records, free, no account.',
  path: '/sales/places',
});

const count = (value: number) => value.toLocaleString('en-US');

function Places({ id, title, places }: { id: string; title: string; places: SalesPlace[] }) {
  return (
    <section className="sales-list" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      <ul className="sales-place-list">
        {places.map(place => (
          <li key={place.slug}>
            <Link href={`/sales/${place.slug}`}>{place.name}</Link>
            {placeReport(place.slug)!.markets.map(({ market, summary }) => (
              <span key={market}>
                {market === 'dc' ? 'Houses' : market === 'dc-condos' ? 'Condos' : ''}{' '}
                <strong>{summary.medianPrice === null ? 'Too few for a median' : usd(summary.medianPrice)}</strong>{' '}
                <small>
                  {count(summary.count)} {summary.count === 1 ? 'sale' : 'sales'}
                </small>
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SalesPlacesPage() {
  const places = salesPlaces();
  const dc = (place: SalesPlace) => place.area === 'Washington, DC';
  return (
    <div className="studio-page sales-page">
      <a className="skip-link" href="#places-main">
        Skip to the places
      </a>
      <SiteHeader label="Recorded sales" current="sales" />
      <main id="places-main" className="sales-main">
        <section className="sales-intro" aria-labelledby="places-title">
          <h1 id="places-title">Home sale prices by town and ZIP code</h1>
          <p>
            Median prices of completed, government-recorded sales over the past 12 months. A place is listed when it has
            at least {MIN_PLACE_SALES} sales. DC houses and condos are counted apart.
          </p>
          <p>
            Looking for something more specific? <Link href="/sales">Search recorded sales in your own words</Link>.
          </p>
        </section>
        <Places id="places-towns" title="Maryland towns" places={places.filter(place => place.kind === 'town')} />
        <Places id="places-dc" title="Washington, DC ZIP codes" places={places.filter(dc)} />
        <Places
          id="places-md"
          title="Maryland ZIP codes"
          places={places.filter(place => place.kind === 'zip' && !dc(place))}
        />
      </main>
      <SiteFooter share />
    </div>
  );
}
