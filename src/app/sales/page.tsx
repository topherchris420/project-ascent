import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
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
  MIN_GROUP_FOR_MEDIAN,
  SALES_SEARCH_BOUNDARIES,
  salesMarketLabels,
  sortOrders,
  type SalesGroup,
  type SalesRecord,
  type SortOrder,
} from '@/lib/market-search';
import type { GroupKind } from '@/lib/sales-refine';
import { displayDcAddress } from '@/lib/address-format';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import '../pricing-studio.css';
import '../sales.css';
import { SalesResultsHeading } from './results-heading';

export const metadata: Metadata = {
  title: 'Search recorded home sales · Ascent',
  description:
    'Ask in plain English what DC and Maryland homes sold for. Ascent reads your words back as filters and summarizes government-recorded sales: medians, price bands, months and every sale. Free, no account.',
};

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
const usd = (value: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(value);
const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
const place = (sale: SalesRecord) =>
  sale.market !== 'maryland'
    ? `Washington, DC ${sale.zip}`
    : `${sale.city ? `${displayDcAddress(sale.city)}, ` : ''}MD ${sale.zip}`;
const rooms = (sale: SalesRecord) =>
  sale.beds === null
    ? 'Not recorded'
    : `${sale.beds === 0 ? (sale.market === 'dc-condos' ? 'Studio' : '0 bd') : `${sale.beds} bd`} · ${sale.baths} ba`;

/** "Not recorded" under its column heading; on a phone, where headings are gone, a phrase that names the field. */
function Unrecorded({ phone }: { phone: string }) {
  return (
    <>
      <span className="sales-cell-wide">Not recorded</span>
      <span className="sales-cell-label">{phone}</span>
    </>
  );
}

/** One changed filter: an ordinary link, so it can be shared, opened in a tab and used without JavaScript. */
function RefineLink({
  href,
  children,
  ...rest
}: {
  href: string;
  children: ReactNode;
  className?: string;
  'aria-label'?: string;
  'aria-current'?: 'true';
}) {
  return (
    <Link href={href} prefetch={false} rel="nofollow" {...rest}>
      {children}
    </Link>
  );
}

function Breakdown({
  title,
  groups,
  caption,
  hrefOf,
}: {
  title: string;
  groups: SalesGroup[];
  caption?: string;
  hrefOf: (group: SalesGroup) => string | null;
}) {
  if (!groups.length) return null;
  const most = Math.max(...groups.map(group => group.count));
  return (
    <section className="sales-breakdown" aria-labelledby={`sales-${title.replace(/\W+/g, '-').toLowerCase()}`}>
      <h3 id={`sales-${title.replace(/\W+/g, '-').toLowerCase()}`}>{title}</h3>
      {caption && <p className="sales-fine">{caption}</p>}
      <table>
        <thead>
          <tr>
            <th scope="col">Group</th>
            <th scope="col" className="num">
              Sales
            </th>
            <th scope="col" className="num">
              Median price
            </th>
          </tr>
        </thead>
        <tbody>
          {groups.map(group => {
            const href = hrefOf(group);
            return (
              <tr key={group.key}>
                <th scope="row">{href ? <RefineLink href={href}>{group.label}</RefineLink> : group.label}</th>
                <td>
                  <span className="sales-count">
                    <span className="sales-bar" aria-hidden="true">
                      <span style={{ width: `${Math.max(2, (group.count / most) * 100)}%` }} />
                    </span>
                    <span>{group.count.toLocaleString('en-US')}</span>
                  </span>
                </td>
                <td className="num">
                  {group.medianPrice === null ? <span className="sales-muted">Too few</span> : usd(group.medianPrice)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default async function SalesSearchPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string | string[];
    sort?: string | string[];
    page?: string | string[];
    dataset?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const query = (typeof params.q === 'string' ? params.q : '').slice(0, MAX_QUERY_LENGTH).trim();
  const sort = sortOrders.find(order => order === params.sort) ?? 'newest';
  const page = typeof params.page === 'string' && /^\d+$/.test(params.page) ? Number(params.page) : 1;
  const active = activeSalesVersion();
  const version = params.dataset ?? active;
  if (typeof version !== 'string' || !salesVersionExists(version)) notFound();
  const queryParams = (text: string, dataset: string, order: SortOrder = 'newest', pageNumber = 1) => {
    const search = new URLSearchParams({ dataset });
    if (text) search.set('q', text);
    if (order !== 'newest') search.set('sort', order);
    if (pageNumber > 1 && Number.isSafeInteger(pageNumber)) search.set('page', String(pageNumber));
    return search;
  };
  if (query && params.dataset === undefined) redirect(`/sales?${queryParams(query, version, sort, page)}`);
  const result = query ? searchRecordedSales(query, sort, page, version) : null;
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
              <dl className="sales-tiles">
                <div>
                  <dt>Recorded sales</dt>
                  <dd>{summary.count.toLocaleString('en-US')}</dd>
                  <dd className="sales-tile-note">
                    {summary.window.since
                      ? `${day(summary.window.since)} – ${day(summary.window.until)}`
                      : `Available records through ${day(summary.window.until)}`}
                  </dd>
                </div>
                <div>
                  <dt>Median sale price</dt>
                  <dd>{summary.medianPrice !== null ? usd(summary.medianPrice) : '—'}</dd>
                  <dd className="sales-tile-note">
                    {summary.lowerQuartile !== null && summary.upperQuartile !== null
                      ? `Middle half ${usd(summary.lowerQuartile)} – ${usd(summary.upperQuartile)}`
                      : `Shown from ${MIN_GROUP_FOR_MEDIAN} sales`}
                  </dd>
                </div>
                <div>
                  <dt>Median price per sq ft</dt>
                  <dd>{summary.medianPricePerSqft !== null ? usd(summary.medianPricePerSqft) : '—'}</dd>
                  <dd className="sales-tile-note">
                    {summary.withArea.toLocaleString('en-US')} sales with a recorded living area
                  </dd>
                </div>
                <div>
                  <dt>Median living area</dt>
                  <dd>
                    {summary.medianSqft !== null
                      ? `${Math.round(summary.medianSqft).toLocaleString('en-US')} sq ft`
                      : '—'}
                  </dd>
                  <dd className="sales-tile-note">As recorded by the assessor</dd>
                </div>
              </dl>
              {summary.count > 0 && (
                <a className="sales-jump" href="#sales-list-title">
                  View individual sales
                </a>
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
                <div className="sales-table-wrap" tabIndex={0} role="region" aria-labelledby="sales-list-title">
                  {/* Roles keep the table's semantics where a phone layout re-flows rows into stacked cards. */}
                  <table className="sales-table" role="table">
                    <thead role="rowgroup">
                      <tr role="row">
                        <th scope="col" role="columnheader">
                          Home
                        </th>
                        <th scope="col" role="columnheader">
                          Sold
                        </th>
                        <th scope="col" role="columnheader" className="num">
                          Price
                        </th>
                        <th scope="col" role="columnheader">
                          Rooms
                        </th>
                        <th scope="col" role="columnheader" className="num">
                          Living area
                        </th>
                        <th scope="col" role="columnheader" className="num">
                          $/sq ft
                        </th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      {summary.rows.map(sale => (
                        <tr key={sale.saleId} role="row">
                          <th scope="row" role="rowheader" className="sales-home">
                            {sale.address ? (
                              <Link href={`/home/${sale.market}/${encodeURIComponent(sale.parcelId)}`}>
                                {displayDcAddress(sale.address)}
                              </Link>
                            ) : (
                              'Address not in snapshot'
                            )}
                            <small>
                              {place(sale)} · {salesMarketLabels[sale.market]}
                              {result.refreshedPage.has(sale.saleId) && (
                                <>
                                  {' '}
                                  ·{' '}
                                  <a href={sale.market === 'maryland' ? '#md-sdat-assessments' : '#dc-property-sales'}>
                                    Refresh source
                                  </a>
                                </>
                              )}
                            </small>
                          </th>
                          <td role="cell" className="sales-sold">
                            <span className="sales-cell-label">Sold </span>
                            {day(sale.soldOn)}
                          </td>
                          <td role="cell" className="num sales-price">
                            {usd(sale.price)}
                          </td>
                          <td role="cell" className="sales-rooms">
                            {sale.beds === null ? <Unrecorded phone="No room count" /> : rooms(sale)}
                          </td>
                          <td role="cell" className="num sales-area">
                            {sale.sqft ? (
                              `${sale.sqft.toLocaleString('en-US')} sq ft`
                            ) : (
                              <Unrecorded phone="No living area" />
                            )}
                          </td>
                          <td role="cell" className={`num sales-psf${sale.sqft ? '' : ' is-empty'}`}>
                            {sale.sqft ? (
                              <>
                                {usd(sale.price / sale.sqft)}
                                <span className="sales-cell-label">/sq ft</span>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {pagination}
              </section>
            )}
          </>
        )}

        <section className="sales-limits" aria-labelledby="sales-limits-title">
          <h2 id="sales-limits-title">What these records can and cannot tell you</h2>
          <ul>
            {SALES_SEARCH_BOUNDARIES.map(line => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <h3>Sources</h3>
          <ul className="sales-sources">
            {sources.markets.map(snapshot => (
              <li key={snapshot.market}>
                <strong>{salesMarketLabels[snapshot.market]}</strong>: {snapshot.attribution} Latest sale included:{' '}
                {day(snapshot.latestSale)}.
              </li>
            ))}
          </ul>
          {sources.refresh && (
            <>
              <h3>Refresh provenance</h3>
              <p>
                Ascent filters transfers and joins them to addresses and property details from the original snapshots.
                Recent sales may arrive after a delay.
              </p>
              <ul className="sales-sources">
                {Object.entries(sources.refresh).map(([id, source]) => (
                  <li key={id} id={id}>
                    <strong>{source.manifest.sourceName}</strong>. {source.attribution}{' '}
                    <a href={source.termsUrl}>{source.manifest.license}</a> ·{' '}
                    <a href={source.metadataUrl}>Publisher metadata</a>. {source.accepted.toLocaleString('en-US')} sales
                    added. Checked {day(source.manifest.finishedAt.slice(0, 10))}.
                    {source.manifest.publishedAt && (
                      <> Source published {day(source.manifest.publishedAt.slice(0, 10))}.</>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
