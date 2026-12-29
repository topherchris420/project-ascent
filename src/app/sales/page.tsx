import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { Search, X } from 'lucide-react';
import {
  activeSalesVersion,
  recordedSalesSources,
  salesVersionExists,
  searchRecordedSales,
} from '@/lib/market-search-data';
import { ORIGINAL_SALES_VERSION } from '@/lib/sales-search-release';
import {
  MAX_QUERY_LENGTH,
  MAX_ROWS,
  MAX_ZIP_GROUPS,
  sortOrders,
  type SalesGroup,
  type SortOrder,
} from '@/lib/market-search';

import type { GroupKind } from '@/lib/sales-refine';
import { pageMetadata } from '@/lib/page-metadata';
import { salesSearchPreview } from '@/lib/sales-preview';
import { Breakdown, RefineLink, SalesLimits, SalesTable, SalesTiles } from '@/components/sales-report';
import { ShareButton } from '@/components/share-button';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import '../pricing-studio.css';
import '../sales.css';
import { SalesResultsHeading } from './results-heading';

type SalesParams = Partial<Record<'q' | 'sort' | 'page' | 'dataset', string | string[]>>;
const readParams = (params: SalesParams) => ({
  query: (typeof params.q === 'string' ? params.q : '').slice(0, MAX_QUERY_LENGTH).trim(),
  sort: sortOrders.find(order => order === params.sort) ?? 'newest',
  page: typeof params.page === 'string' && /^\d+$/.test(params.page) ? Number(params.page) : 1,
  version: params.dataset ?? activeSalesVersion(),
});
/** The page and its preview ask the same question; answer it once per request. */
const search = cache(searchRecordedSales);

export async function generateMetadata({ searchParams }: { searchParams: Promise<SalesParams> }): Promise<Metadata> {
  const { query, sort, page, version } = readParams(await searchParams);
  if (query && typeof version === 'string' && salesVersionExists(version))
    return pageMetadata({ ...salesSearchPreview(search(query, sort, page, version)), path: '/sales', index: false });
  return pageMetadata({
    title: 'Search recorded home sales',
    description:
      'Ask in plain English what DC and Maryland homes sold for. Ascent reads your words back as filters and summarizes government-recorded sales: medians, price bands, months and every sale. Free, no account.',
    path: '/sales',
  });
}

const EXAMPLES = [
  '2 bed condos in 20009 under $700k in the last 6 months',
  'Houses in Silver Spring between $500k and $750k',
  '3+ bedroom houses in DC over 1,500 sq ft',
  'Prince George’s County since 2025',
];
const sortLabels: Record<SortOrder, string> = {
  newest: 'Newest first',
  'price-high': 'Highest price',
  'price-low': 'Lowest price',
  'ppsf-high': 'Highest $/sq ft',
  'ppsf-low': 'Lowest $/sq ft',
};
export default async function SalesSearchPage({ searchParams }: { searchParams: Promise<SalesParams> }) {
  const params = await searchParams;
  const { query, sort, page, version } = readParams(params);
  const active = activeSalesVersion();
  if (typeof version !== 'string' || !salesVersionExists(version)) notFound();
  const queryParams = (text: string, dataset: string, order: SortOrder = 'newest', pageNumber = 1) => {
    const address = new URLSearchParams({ dataset });
    if (text) address.set('q', text);
    if (order !== 'newest') address.set('sort', order);
    if (pageNumber > 1 && Number.isSafeInteger(pageNumber)) address.set('page', String(pageNumber));
    return address;
  };
  if (query && params.dataset === undefined) redirect(`/sales?${queryParams(query, version, sort, page)}`);
  const result = query ? search(query, sort, page, version) : null;
  const sources = result ? { markets: result.snapshots, refresh: result.refresh } : recordedSalesSources(version);
  const summary = result?.summary;
  const hrefFor = (order: SortOrder, pageNumber = 1) =>
    `/sales?${queryParams(query, version, order, pageNumber)}#sales-list-title`;
  /** A changed search starts at its read-back, where the visitor can check what it now covers. */
  const refineHref = (text: string) => `/sales?${queryParams(text, version, sort)}#sales-readback-title`;
  const groupHref = (kind: GroupKind) => (group: SalesGroup) => {
    // A row holding every sale would only reload the same results.
    const text = result && group.count < result.summary.count ? result.groupQuery(kind, group.key) : null;
    return text && refineHref(text);
  };
  const sizesUnknown =
    result !== null && result.summary.count > 0 && result.parsed.filters.markets.includes('maryland');
  const offset = summary ? (summary.page - 1) * MAX_ROWS : 0;
  const pagination = summary && summary.pageCount > 1 && (
    <nav className="sales-pagination" aria-label="Sales result pages">
      {summary.page > 1 && (
        <a rel="prev" href={hrefFor(sort, summary.page - 1)}>
          Previous page
        </a>
      )}
      <span>
        Page {summary.page.toLocaleString('en-US')} of {summary.pageCount.toLocaleString('en-US')}
      </span>
      {summary.page < summary.pageCount && (
        <a rel="next" href={hrefFor(sort, summary.page + 1)}>
          Next page
        </a>
      )}
    </nav>
  );
  return (
    <div className="studio-page sales-page">
      <a className="skip-link" href="#sales-main">
        Skip to the sales search
      </a>
      <SiteHeader label="Recorded sales" current="sales" />
      <main id="sales-main" className="sales-main">
        <section className="sales-intro" aria-labelledby="sales-title">
          <h1 id="sales-title">What did homes like this sell for?</h1>
          <p>
            Ask in plain words. Ascent reads your question back as filters, then summarizes completed sales recorded by
            the District of Columbia and the State of Maryland. Nothing here is a listing, a prediction or a value
            estimate.
          </p>
          <form className="sales-form" action="/sales" method="get" role="search">
            <input type="hidden" name="dataset" value={version} />
            <label htmlFor="sales-q">Describe the sales you want to see</label>
            <div className="sales-field">
              <Search size={20} aria-hidden="true" />
              <input
                id="sales-q"
                name="q"
                type="search"
                defaultValue={query}
                maxLength={MAX_QUERY_LENGTH}
                placeholder="2 bed condos in 20009 under $700k"
                autoComplete="off"
                enterKeyHint="search"
              />
              <button className="button primary" type="submit">
                Search
              </button>
            </div>
          </form>
          <div className="sales-examples" aria-label="Example searches">
            <span>Try:</span>
            {EXAMPLES.map(example => (
              <Link key={example} href={`/sales?${queryParams(example, version)}`}>
                {example}
              </Link>
            ))}
            <Link href="/sales/places">Browse by town or ZIP code</Link>
          </div>
          <p>
            {sources.refresh ? 'Refreshed recorded-sales dataset.' : 'Original recorded-sales snapshot.'}
            {version !== active && (
              <>
                {' '}
                <Link href={`/sales?${queryParams(query, active, sort)}`}>Search the current dataset</Link>
              </>
            )}
          </p>
        </section>

        {result && summary && (
          <>
            <section className="sales-readback" aria-labelledby="sales-readback-title">
              <h2 id="sales-readback-title" tabIndex={-1}>
                How Ascent read “{result.parsed.query}”
              </h2>
              <ul className="sales-chips">
                {result.chips.map(({ kind, label }) => {
                  const without = result.refine.remove[kind];
                  return (
                    <li key={kind}>
                      {label}
                      {without && (
                        <RefineLink href={refineHref(without)} aria-label={`Remove filter: ${label}`}>
                          <X size={16} aria-hidden="true" />
                        </RefineLink>
                      )}
                    </li>
                  );
                })}
              </ul>
              {(result.refine.windows.length > 0 || result.refine.prices.length > 0) && (
                <div className="sales-refine">
                  {result.refine.windows.length > 0 && (
                    <nav aria-label="Change how far back to look">
                      <span>Look back</span>
                      {result.refine.windows.map(option => (
                        <RefineLink
                          key={option.label}
                          href={refineHref(option.query)}
                          aria-current={option.current ? 'true' : undefined}
                        >
                          {option.label}
                        </RefineLink>
                      ))}
                    </nav>
                  )}
                  {result.refine.prices.length > 0 && (
                    <nav aria-label="Change the price">
                      <span>Price</span>
                      {result.refine.prices.map(option => (
                        <RefineLink key={option.label} href={refineHref(option.query)}>
                          {option.label}
                        </RefineLink>
                      ))}
                    </nav>
                  )}
                </div>
              )}
              {result.parsed.ignored.length > 0 && (
                <div className="sales-ignored">
                  <h3>Not searched</h3>
                  {summary.count > 0 && (
                    <p className="sales-note">These results only reflect the filters listed above.</p>
                  )}
                  <ul>
                    {result.parsed.ignored.map(item => (
                      <li key={item.term}>
                        <strong>{item.term}</strong>: {item.reason}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {sizesUnknown && (
                <p className="sales-note">
                  Maryland results include homes of every size: those records have no bedroom or bathroom counts.
                </p>
              )}
              {result.parsed.notes.map(note => (
                <p key={note} className="sales-note">
                  {note}
                </p>
              ))}
            </section>

            <section className="sales-summary" aria-labelledby="sales-summary-title" aria-live="polite">
              <h2 id="sales-summary-title" className="sr-only">
                Summary
              </h2>
              <SalesTiles summary={summary} />
              {summary.count > 0 && (
                <div className="sales-summary-actions">
                  <a className="sales-jump" href="#sales-list-title">
                    View individual sales
                  </a>
                  <ShareButton label="Share this search" />
                </div>
              )}
              {summary.count === 0 && (
                <p className="sales-empty">
                  {result.parsed.filters.markets.length === 0
                    ? 'No covered sales can be searched with these filters. Check the coverage notes above or try an example search.'
                    : `No recorded sales match.${result.suggestions.length ? '' : ' Widen the price, drop a filter or try a longer window, such as “in the last 2 years”.'}`}
                </p>
              )}
              {result.suggestions.length > 0 && (
                <div className="sales-suggestions">
                  <h3>{summary.count === 0 ? 'Searches that do find sales' : 'Change one thing to see more sales'}</h3>
                  <ul>
                    {result.suggestions.map(option => (
                      <li key={option.query}>
                        <RefineLink href={refineHref(option.query)}>
                          <strong>{option.label}</strong>
                          <span>
                            {option.count.toLocaleString('en-US')} {option.count === 1 ? 'sale' : 'sales'}
                          </span>
                        </RefineLink>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {summary.count > 0 && (
              <div className="sales-breakdowns">
                <Breakdown title="By price" groups={summary.byPriceBand} hrefOf={groupHref('price')} />
                <Breakdown title="By month sold" groups={summary.byMonth} hrefOf={groupHref('month')} />
                <Breakdown
                  title="By bedrooms"
                  groups={summary.byBedrooms}
                  hrefOf={groupHref('beds')}
                  caption={
                    summary.byMarket.some(group => group.key === 'maryland')
                      ? 'DC sales only: Maryland records carry no bedroom counts.'
                      : undefined
                  }
                />
                {summary.byMarket.length > 1 && (
                  <Breakdown title="By record set" groups={summary.byMarket} hrefOf={groupHref('market')} />
                )}
                {summary.byZip.length > 1 && (
                  <Breakdown
                    title={`By ZIP code (${MAX_ZIP_GROUPS} busiest)`}
                    groups={summary.byZip}
                    hrefOf={groupHref('zip')}
                  />
                )}
              </div>
            )}

            {summary.count > 0 && (
              <section className="sales-list" aria-labelledby="sales-list-title">
                <div className="sales-list-head">
                  <SalesResultsHeading pageUrl={hrefFor(sort, summary.page)}>
                    {summary.shown < summary.count
                      ? `Sales ${(offset + 1).toLocaleString('en-US')}–${(offset + summary.shown).toLocaleString('en-US')} of ${summary.count.toLocaleString('en-US')}`
                      : `All ${summary.count.toLocaleString('en-US')} sales`}
                  </SalesResultsHeading>
                  <nav className="sales-sort" aria-label="Sort sales">
                    {sortOrders.map(order => (
                      <Link key={order} href={hrefFor(order)} aria-current={order === sort ? 'true' : undefined}>
                        {sortLabels[order]}
                      </Link>
                    ))}
                  </nav>
                </div>
                {pagination}
                <SalesTable rows={summary.rows} labelledBy="sales-list-title" refreshed={result.refreshedPage} />
                {pagination}
              </section>
            )}
          </>
        )}

        <SalesLimits sources={sources} />
      </main>
      <SiteFooter share />
    </div>
  );
}
