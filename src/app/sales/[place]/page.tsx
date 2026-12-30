import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { HomeSearch } from '@/components/home-search';
import { Breakdown, SalesLimits, SalesTable, SalesTiles } from '@/components/sales-report';
import { ShareButton } from '@/components/share-button';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { recordedSalesSources } from '@/lib/market-search-data';
import { pageMetadata } from '@/lib/page-metadata';
import { shortDay } from '@/lib/sales-format';
import { placeHeadline, placeHomes, placeReport, salesPlaces } from '@/lib/sales-places';
import '../../pricing-studio.css';
import '../../sales.css';

type Params = Promise<{ place: string }>;

/** Built ahead of time from the bundled records; any other address is a real 404. */
export const dynamicParams = false;
export const generateStaticParams = () => salesPlaces().map(({ slug }) => ({ place: slug }));

const RECENT_SALES = 10;
const areaNote = (area: string) => (area === 'Washington, DC' ? '' : ' Maryland condos are not covered.');

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const report = placeReport((await params).place);
  if (!report) return {};
  return pageMetadata({
    title: `Home sale prices in ${report.place.label}`,
    description: `${placeHeadline(report)} Government-recorded sales, free, no account.`,
    path: `/sales/${report.place.slug}`,
    image: `/sales/${report.place.slug}/opengraph-image`,
  });
}

export default async function SalesPlacePage({ params }: { params: Params }) {
  const report = placeReport((await params).place);
  if (!report) notFound();
  const { place, markets, nearby } = report;
  const zip = place.kind === 'zip';
  return (
    <div className="studio-page sales-page">
      <a className="skip-link" href="#place-main">
        Skip to the sales
      </a>
      <SiteHeader label="Recorded sales" current="sales" />
      <main id="place-main" className="sales-main">
        <section className="sales-intro" aria-labelledby="place-title">
          <p className="sales-trail">
            <Link href="/sales/places">Towns and ZIP codes</Link> · {place.area}
          </p>
          <h1 id="place-title">What homes sold for in {place.label}</h1>
          <p>
            Completed sales recorded by {place.area === 'Washington, DC' ? 'the District' : 'the State of Maryland'} in
            the past 12 months. This is a summary of past sales, not an estimate of any home’s value.
            {areaNote(place.area)}
          </p>
          <ShareButton title={`Home sale prices in ${place.label}`} />
        </section>

        {markets.map(({ market, query, summary, refreshed }) => {
          const id = `place-${market}`;
          const recent = summary.rows.slice(0, RECENT_SALES);
          const search = `/sales?${new URLSearchParams({ q: query })}`;
          return (
            <section key={market} className="sales-place-market" aria-labelledby={id}>
              <h2 id={id}>{placeHomes[market]}</h2>
              <div className="sales-summary">
                <SalesTiles summary={summary} />
              </div>
              <div className="sales-breakdowns">
                <Breakdown title="By price" id={`${id}-price`} groups={summary.byPriceBand} />
                <Breakdown title="By month sold" id={`${id}-month`} groups={summary.byMonth} />
                {summary.byBedrooms.length > 0 && (
                  <Breakdown title="By bedrooms" id={`${id}-beds`} groups={summary.byBedrooms} />
                )}
              </div>
              <div className="sales-list">
                <h3 id={`${id}-recent`}>
                  {recent.length < summary.count ? `${recent.length} most recent sales` : 'Every sale'}
                </h3>
                <SalesTable rows={recent} labelledBy={`${id}-recent`} refreshed={refreshed} />
                <Link className="sales-jump" href={search} prefetch={false} rel="nofollow">
                  See and filter all {summary.count.toLocaleString('en-US')} sales
                </Link>
              </div>
            </section>
          );
        })}

        <section className="sales-place-find" aria-labelledby="place-find-title">
          <h2 id="place-find-title">Look up one home</h2>
          <p>
            See the sales behind a single home’s price, how reliable the answer is and what to check next. Free, with no
            account.
          </p>
          <HomeSearch />
        </section>

        {nearby.length > 0 && (
          <section className="sales-limits" aria-labelledby="place-near-title">
            <h2 id="place-near-title">
              {nearby[0].kind === place.kind ? 'Other DC ZIP codes' : zip ? 'Towns in this ZIP code' : 'ZIP codes here'}
            </h2>
            <ul className="sales-places">
              {nearby.map(near => (
                <li key={near.slug}>
                  <Link href={`/sales/${near.slug}`}>{near.name}</Link>
                </li>
              ))}
            </ul>
            <p>
              <Link href="/sales/places">
                All towns and ZIP codes <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </p>
          </section>
        )}

        <SalesLimits sources={recordedSalesSources()} markets={markets.map(item => item.market)}>
          {!zip && (
            <li>
              A town here is the city in the State’s property records. It follows mailing addresses, not municipal
              borders.
            </li>
          )}
          <li>
            The 12 months end at the newest recorded sale in each record set:{' '}
            {markets
              .map(item => `${placeHomes[item.market].toLowerCase()} ${shortDay(item.summary.window.until)}`)
              .join('; ')}
            .
          </li>
        </SalesLimits>
      </main>
      <SiteFooter share />
    </div>
  );
}
