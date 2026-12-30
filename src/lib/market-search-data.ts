import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import {
  describeFilters,
  filterChips,
  matchesSale,
  longDay,
  parseSalesQuery,
  salesMarketLabels,
  salesMarkets,
  salesWindow,
  summarizeSales,
  type MarylandCounty,
  type SalesMarket,
  type SalesRecord,
  type SortOrder,
} from './market-search';
import { groupQuery, refineSearch, suggestSearches, type GroupKind } from './sales-refine';
import {
  ORIGINAL_SALES_VERSION,
  readSalesRelease,
  salesReleasePath,
  type SalesSearchRelease,
} from './sales-search-release';

/**
 * Server-only: the /sales snapshot, one row per recorded sale with its address, built from the bundled DC, DC condo and
 * Maryland snapshots by src/lib/sales-search-build.ts. Reading it costs a few megabytes; joining the full property
 * tables on each cold server instance cost seconds and hundreds of megabytes.
 */
export const SALES_SNAPSHOT_DIR = join(process.cwd(), 'src', 'datasets', 'sales-search');
export const SALES_SNAPSHOT_FILE = 'sales-search.json.gz';
export const SALES_SNAPSHOT_PROVENANCE = 'sales-search.provenance.json';
export const SALES_ACTIVE_VERSION_FILE = 'active-version.txt';

export type SalesSnapshotProvenance = {
  datasetId: 'sales-search';
  title: string;
  builtBy: string;
  /** Fingerprints of the bundled snapshots this one was built from. */
  sources: Record<SalesMarket, { sales: string; properties: string }>;
  attribution: Record<SalesMarket, string>;
  firstSale: Record<SalesMarket, string>;
  lastSale: Record<SalesMarket, string>;
  rows: number;
  jsonSha256: string;
};

type SnapshotRow = [
  SalesMarket,
  string,
  string,
  string,
  number,
  number | null,
  number | null,
  number | null,
  string,
  string | null,
  string | null,
  MarylandCounty | null,
];
/** One sale per line in a fixed column order, so the text and its fingerprint are the same on every platform. */
export const encodeSalesSnapshot = (sales: readonly SalesRecord[]) =>
  `[\n${sales
    .map(sale =>
      JSON.stringify([
        sale.market,
        sale.saleId,
        sale.parcelId,
        sale.soldOn,
        sale.price,
        sale.beds,
        sale.baths,
        sale.sqft,
        sale.zip,
        sale.address,
        sale.city,
        sale.county,
      ] satisfies SnapshotRow),
    )
    .join(',\n')}\n]\n`;

let provenance: SalesSnapshotProvenance | undefined;
/** Sources and dates only; cheap enough for a page that has not searched yet. */
export function salesSnapshotProvenance() {
  provenance ??= JSON.parse(
    readFileSync(join(SALES_SNAPSHOT_DIR, SALES_SNAPSHOT_PROVENANCE), 'utf8'),
  ) as SalesSnapshotProvenance;
  return provenance;
}

type SalesIndex = {
  sales: SalesRecord[];
  cities: string[];
  zipsByMarket: Record<SalesMarket, Set<string>>;
  lastSale: SalesSnapshotProvenance['lastSale'];
  release: SalesSearchRelease | null;
  refreshedIds: Set<string>;
};
const indexes = new Map<string, SalesIndex>();
const MAX_REFRESHED_INDEXES = 2;

export function salesVersionExists(version: string) {
  return (
    version === ORIGINAL_SALES_VERSION ||
    (/^r1-[a-f0-9]{64}$/.test(version) && existsSync(salesReleasePath(SALES_SNAPSHOT_DIR, version)))
  );
}

export function activeSalesVersion() {
  const path = join(SALES_SNAPSHOT_DIR, SALES_ACTIVE_VERSION_FILE);
  if (!existsSync(path)) return ORIGINAL_SALES_VERSION;
  const version = readFileSync(path, 'utf8').trim();
  if (!salesVersionExists(version)) throw new Error('Active recorded-sales release is missing.');
  return version;
}

function originalSales() {
  const { jsonSha256 } = salesSnapshotProvenance();
  const bytes = gunzipSync(readFileSync(join(SALES_SNAPSHOT_DIR, SALES_SNAPSHOT_FILE)));
  if (createHash('sha256').update(bytes).digest('hex') !== jsonSha256)
    throw new Error('The /sales snapshot does not match its provenance. Run: npm run datasets:sales-search');
  const rows = JSON.parse(bytes.toString('utf8')) as SnapshotRow[];
  return rows.map(
    ([market, saleId, parcelId, soldOn, price, beds, baths, sqft, zip, address, city, county]): SalesRecord => ({
      market,
      saleId,
      parcelId,
      soldOn,
      price,
      beds,
      baths,
      sqft,
      zip,
      address,
      city,
      county,
    }),
  );
}

function salesIndex(version: string): SalesIndex {
  const cached = indexes.get(version);
  if (cached) return cached;
  const { jsonSha256, lastSale } = salesSnapshotProvenance();
  const release = version === ORIGINAL_SALES_VERSION ? null : readSalesRelease(SALES_SNAPSHOT_DIR, version, jsonSha256);
  const sales = release
    ? [...salesIndex(ORIGINAL_SALES_VERSION).sales, ...release.additions.map(({ sale }) => sale)]
    : originalSales();
  const latest = { ...lastSale };
  const zipsByMarket = Object.fromEntries(salesMarkets.map(market => [market, new Set<string>()])) as Record<
    SalesMarket,
    Set<string>
  >;
  const cities = new Set<string>();
  for (const sale of sales) {
    if (sale.zip) zipsByMarket[sale.market].add(sale.zip);
    if (sale.city) cities.add(sale.city);
  }
  for (const { sale } of release?.additions ?? []) {
    if (sale.soldOn > latest[sale.market]) latest[sale.market] = sale.soldOn;
  }
  const index = {
    sales,
    cities: [...cities],
    zipsByMarket,
    lastSale: latest,
    release,
    refreshedIds: new Set(release?.additions.map(({ sale }) => sale.saleId)),
  };
  const refreshed = [...indexes.keys()].filter(key => key !== ORIGINAL_SALES_VERSION);
  if (release && refreshed.length >= MAX_REFRESHED_INDEXES) indexes.delete(refreshed[0]);
  indexes.set(version, index);
  return index;
}

/** Every sale in a release, for pages built ahead of time. */
export const recordedSales = (version = activeSalesVersion()): readonly SalesRecord[] => salesIndex(version).sales;

export function recordedSalesSources(version = activeSalesVersion()) {
  const { attribution, lastSale } = salesSnapshotProvenance();
  const index = version === ORIGINAL_SALES_VERSION ? null : salesIndex(version);
  return {
    markets: salesMarkets.map(market => ({
      market,
      latestSale: index?.lastSale[market] ?? lastSale[market],
      attribution: attribution[market],
    })),
    refresh: index?.release?.sources ?? null,
  };
}

export function searchRecordedSales(
  query: string,
  sort: SortOrder = 'newest',
  page = 1,
  version = activeSalesVersion(),
) {
  const index = salesIndex(version);
  const { firstSale } = salesSnapshotProvenance();
  const { lastSale } = index;
  const overall = salesMarkets
    .map(market => lastSale[market])
    .sort()
    .at(-1)!;
  const places = { marylandCities: index.cities, zipsByMarket: index.zipsByMarket };
  const read = (text: string) => {
    const parsed = parseSalesQuery(text, places, overall);
    // Relative windows end at the newest sale in the markets actually searched, so a later DC snapshot does not
    // quietly shorten a Maryland-only window.
    const latest =
      parsed.filters.markets
        .map(market => lastSale[market])
        .sort()
        .at(-1) ?? overall;
    return { parsed, latest };
  };
  const { parsed, latest } = read(query);
  if (latest !== overall) parsed.readBack = describeFilters(parsed.filters, latest);
  const window = salesWindow(parsed.filters, latest);
  for (const market of parsed.filters.markets)
    if (window.since === null || window.since < firstSale[market])
      parsed.notes.push(
        `${salesMarketLabels[market]} in Ascent’s records start ${longDay(firstSale[market])}; there are no earlier sales to show.`,
      );
  const summary = summarizeSales(index.sales, parsed.filters, latest, sort, page);
  const sources = recordedSalesSources(version);
  const refreshedPage = new Set(
    summary.rows.filter(sale => index.refreshedIds.has(sale.saleId)).map(sale => sale.saleId),
  );
  const countFor = (text: string) => {
    const other = read(text);
    const otherWindow = salesWindow(other.parsed.filters, other.latest);
    return index.sales.reduce((n, sale) => n + Number(matchesSale(sale, other.parsed.filters, otherWindow)), 0);
  };
  return {
    parsed,
    summary,
    snapshots: sources.markets,
    refresh: sources.refresh,
    refreshedPage,
    chips: filterChips(parsed.filters, latest),
    refine: refineSearch(parsed, places, overall),
    suggestions: suggestSearches(parsed, places, overall, summary.count, countFor),
    groupQuery: (kind: GroupKind, key: string) => {
      const text = groupQuery(kind, key, parsed, summary.window, places, overall);
      if (!text || kind === 'month') return text;
      const next = read(text);
      const moved = salesWindow(next.parsed.filters, next.latest);
      return moved.since === window.since && moved.until === window.until
        ? text
        : groupQuery(kind, key, parsed, summary.window, places, overall, true);
    },
  };
}
