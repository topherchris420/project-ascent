import { countyLabels, salesMarkets, type MarylandCounty, type SalesMarket, type SalesRecord } from './market-search';
import { recordedSales, searchRecordedSales } from './market-search-data';
import { displayDcAddress } from './address-format';
import { shortDay, usd } from './sales-format';

/** A place needs this many recorded sales in the past 12 months to have a page. */
export const MIN_PLACE_SALES = 30;
const MAX_NEARBY = 12;

export type SalesPlace = {
  slug: string;
  kind: 'zip' | 'town';
  /** "Bethesda" or "20814". */
  name: string;
  /** "Bethesda, MD" or "ZIP code 20814". */
  label: string;
  /** The county, counties or city it is in. */
  area: string;
  markets: SalesMarket[];
  count: number;
};
export type PlaceMarket = {
  market: SalesMarket;
  /** The /sales question that shows exactly these sales. */
  query: string;
  summary: ReturnType<typeof searchRecordedSales>['summary'];
  /** Sales added since the original snapshot, which link to their source. */
  refreshed: ReadonlySet<string>;
};

const homes: Record<SalesMarket, string> = { dc: 'houses', 'dc-condos': 'condos', maryland: 'houses' };
/** Houses and condos are searched apart: one median across both describes neither. */
const placeQuery = (market: SalesMarket, name: string) => `${homes[market]} in ${name} last 12 months`;

/** Counties holding at least one sale in twenty; a stray record on a border does not rename a town. */
function areaOf(sales: readonly SalesRecord[]) {
  if (sales.some(sale => sale.market !== 'maryland')) return 'Washington, DC';
  return (Object.keys(countyLabels) as MarylandCounty[])
    .filter(county => sales.filter(sale => sale.county === county).length >= sales.length / 20)
    .map(county => countyLabels[county])
    .join(' and ');
}

type Entry = { place: SalesPlace; markets: PlaceMarket[]; near: Map<string, number> };
let cached: Map<string, Entry> | undefined;

function placeIndex() {
  if (cached) return cached;
  const groups = new Map<string, { kind: SalesPlace['kind']; name: string; sales: SalesRecord[] }>();
  const add = (slug: string, kind: SalesPlace['kind'], name: string, sale: SalesRecord) => {
    const group = groups.get(slug);
    if (group) group.sales.push(sale);
    else groups.set(slug, { kind, name, sales: [sale] });
  };
  const townSlug = (city: string) => `${city.toLowerCase().replace(/[^a-z]+/g, '-')}-md`;
  for (const sale of recordedSales()) {
    if (sale.zip) add(sale.zip, 'zip', sale.zip, sale);
    if (sale.city) add(townSlug(sale.city), 'town', displayDcAddress(sale.city), sale);
  }
  const index = new Map<string, Entry>();
  for (const [slug, { kind, name, sales }] of groups) {
    if (sales.length < MIN_PLACE_SALES) continue;
    const markets: PlaceMarket[] = [];
    for (const market of salesMarkets) {
      if (!sales.some(sale => sale.market === market)) continue;
      const query = placeQuery(market, name);
      const { parsed, summary, refreshedPage: refreshed } = searchRecordedSales(query);
      const { filters } = parsed;
      const place = kind === 'zip' ? filters.zips : filters.cities;
      // The page states what the search shows, so a question read as anything but this place gets no page.
      if (
        parsed.ignored.length ||
        filters.markets.join() !== market ||
        place.length !== 1 ||
        place[0].toUpperCase() !== name.toUpperCase()
      )
        continue;
      if (summary.count) markets.push({ market, query, summary, refreshed });
    }
    const count = markets.reduce((sum, item) => sum + item.summary.count, 0);
    if (count < MIN_PLACE_SALES) continue;
    const near = new Map<string, number>();
    for (const sale of sales) {
      const other = kind === 'zip' ? sale.city && townSlug(sale.city) : sale.zip;
      if (other) near.set(other, (near.get(other) ?? 0) + 1);
    }
    index.set(slug, {
      place: {
        slug,
        kind,
        name,
        label: kind === 'zip' ? `ZIP code ${name}` : `${name}, MD`,
        area: areaOf(sales),
        markets: markets.map(item => item.market),
        count,
      },
      markets,
      near,
    });
  }
  cached = index;
  return index;
}

/** Every place with a page: towns by name, then ZIP codes in order. */
export function salesPlaces(): SalesPlace[] {
  return [...placeIndex().values()]
    .map(entry => entry.place)
    .sort((a, b) => (a.kind === b.kind ? (a.name < b.name ? -1 : 1) : a.kind === 'town' ? -1 : 1));
}

export function placeReport(slug: string) {
  const index = placeIndex();
  const entry = index.get(slug);
  if (!entry) return null;
  const { place, markets, near } = entry;
  // A town lists its ZIP codes and a ZIP code its towns. DC records carry no town, so DC lists its other ZIP codes.
  const related = [...near.keys()].filter(other => index.has(other)).sort((a, b) => near.get(b)! - near.get(a)!);
  const nearby = (
    related.length
      ? related.map(other => index.get(other)!.place)
      : salesPlaces().filter(other => other.area === place.area && other.slug !== slug)
  ).slice(0, place.area === 'Washington, DC' ? undefined : MAX_NEARBY);
  return { place, markets, nearby };
}
export type PlaceReport = NonNullable<ReturnType<typeof placeReport>>;

/** What each record set covers, as a visitor would say it. */
export const placeHomes: Record<SalesMarket, string> = {
  dc: 'Houses and rowhomes',
  'dc-condos': 'Condos',
  maryland: 'Houses and townhouses',
};

/** The figures in one line, for a search result, a link preview and its picture. */
export function placeHeadline({ markets }: Pick<PlaceReport, 'markets'>) {
  const parts = markets.map(({ market, summary: { count, medianPrice } }) => {
    const sales = `${count.toLocaleString('en-US')} ${count === 1 ? 'sale' : 'sales'}`;
    return `${placeHomes[market]}: ${medianPrice === null ? sales : `median ${usd(medianPrice)}, ${sales}`}`;
  });
  const until = markets
    .map(item => item.summary.window.until)
    .sort()
    .at(-1)!;
  return `${parts.join('. ')}. 12 months to ${shortDay(until)}.`;
}
