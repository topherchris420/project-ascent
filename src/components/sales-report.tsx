import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  MIN_GROUP_FOR_MEDIAN,
  SALES_SEARCH_BOUNDARIES,
  salesMarketLabels,
  type SalesGroup,
  type SalesRecord,
  type SalesSummary,
} from '@/lib/market-search';
import type { recordedSalesSources } from '@/lib/market-search-data';
import { displayDcAddress } from '@/lib/address-format';
import { salePlace, saleRooms, shortDay, usd } from '@/lib/sales-format';

/** The parts of a recorded-sales answer, shared by a visitor's own search and the page for a town or ZIP code. */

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
export function RefineLink({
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

export function Breakdown({
  title,
  groups,
  id = `sales-${title.replace(/\W+/g, '-').toLowerCase()}`,
  caption,
  hrefOf,
}: {
  title: string;
  id?: string;
  groups: SalesGroup[];
  caption?: string;
  /** Narrows the search to one row; without it the rows are plain figures. */
  hrefOf?: (group: SalesGroup) => string | null;
}) {
  if (!groups.length) return null;
  const most = Math.max(...groups.map(group => group.count));
  return (
    <section className="sales-breakdown" aria-labelledby={id}>
      <h3 id={id}>{title}</h3>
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
            const href = hrefOf?.(group);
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

export function SalesTiles({ summary }: { summary: SalesSummary }) {
  return (
    <dl className="sales-tiles">
      <div>
        <dt>Recorded sales</dt>
        <dd>{summary.count.toLocaleString('en-US')}</dd>
        <dd className="sales-tile-note">
          {summary.window.since
            ? `${shortDay(summary.window.since)} – ${shortDay(summary.window.until)}`
            : `Available records through ${shortDay(summary.window.until)}`}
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
        <dd>{summary.medianSqft !== null ? `${Math.round(summary.medianSqft).toLocaleString('en-US')} sq ft` : '—'}</dd>
        <dd className="sales-tile-note">As recorded by the assessor</dd>
      </div>
    </dl>
  );
}

export function SalesTable({
  rows,
  labelledBy,
  refreshed,
}: {
  rows: readonly SalesRecord[];
  labelledBy: string;
  /** Sales added since the original snapshot, which link to the source they came from. */
  refreshed?: ReadonlySet<string>;
}) {
  return (
    <div className="sales-table-wrap" tabIndex={0} role="region" aria-labelledby={labelledBy}>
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
          {rows.map(sale => (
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
                  {salePlace(sale)} · {salesMarketLabels[sale.market]}
                  {refreshed?.has(sale.saleId) && (
                    <>
                      {' '}
                      · <a href={`#${refreshSourceId(sale.market)}`}>Refresh source</a>
                    </>
                  )}
                </small>
              </th>
              <td role="cell" className="sales-sold">
                <span className="sales-cell-label">Sold </span>
                {shortDay(sale.soldOn)}
              </td>
              <td role="cell" className="num sales-price">
                {usd(sale.price)}
              </td>
              <td role="cell" className="sales-rooms">
                {sale.beds === null ? <Unrecorded phone="No room count" /> : saleRooms(sale)}
              </td>
              <td role="cell" className="num sales-area">
                {sale.sqft ? `${sale.sqft.toLocaleString('en-US')} sq ft` : <Unrecorded phone="No living area" />}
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
  );
}

const refreshSourceId = (market: SalesRecord['market']) =>
  market === 'maryland' ? 'md-sdat-assessments' : 'dc-property-sales';

export function SalesLimits({
  sources,
  markets,
  children,
}: {
  sources: ReturnType<typeof recordedSalesSources>;
  /** The record sets this page draws on; every set when left out. */
  markets?: readonly SalesRecord['market'][];
  /** Further limits, as list items, for a page that has its own. */
  children?: ReactNode;
}) {
  const refresh = Object.entries(sources.refresh ?? {}).filter(
    ([id]) => !markets || markets.some(market => refreshSourceId(market) === id),
  );
  return (
    <section className="sales-limits" aria-labelledby="sales-limits-title">
      <h2 id="sales-limits-title">What these records can and cannot tell you</h2>
      <ul>
        {SALES_SEARCH_BOUNDARIES.map(line => (
          <li key={line}>{line}</li>
        ))}
        {children}
      </ul>
      <h3>Sources</h3>
      <ul className="sales-sources">
        {sources.markets
          .filter(({ market }) => !markets || markets.includes(market))
          .map(snapshot => (
            <li key={snapshot.market}>
              <strong>{salesMarketLabels[snapshot.market]}</strong>: {snapshot.attribution} Latest sale included:{' '}
              {shortDay(snapshot.latestSale)}.
            </li>
          ))}
      </ul>
      {refresh.length > 0 && (
        <>
          <h3>Refresh provenance</h3>
          <p>
            Ascent filters transfers and joins them to addresses and property details from the original snapshots.
            Recent sales may arrive after a delay.
          </p>
          <ul className="sales-sources">
            {refresh.map(([id, source]) => (
              <li key={id} id={id}>
                <strong>{source.manifest.sourceName}</strong>. {source.attribution}{' '}
                <a href={source.termsUrl}>{source.manifest.license}</a> ·{' '}
                <a href={source.metadataUrl}>Publisher metadata</a>. {source.accepted.toLocaleString('en-US')} sales
                added. Checked {shortDay(source.manifest.finishedAt.slice(0, 10))}.
                {source.manifest.publishedAt && (
                  <> Source published {shortDay(source.manifest.publishedAt.slice(0, 10))}.</>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
