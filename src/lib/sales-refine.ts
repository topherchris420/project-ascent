/**
 * One-tap changes to a recorded-sales search. Each change is written as a plain-English question and read back by the
 * same parser; a question that does not read back to exactly the intended filters is never offered. The search box
 * therefore always shows what was searched, and every change is an ordinary link.
 */
import {
  DEFAULT_MONTHS,
  MARYLAND_MIN_PRICE,
  MAX_MONTHS,
  MIN_GROUP_FOR_MEDIAN,
  PRICE_BANDS,
  countyLabels,
  parseSalesQuery,
  salesMarkets,
  type FilterKind,
  type ParsedSalesQuery,
  type SalesFilters,
  type SalesMarket,
  type SalesPlaces,
  type SalesSummary,
} from './market-search';

/** What a visitor asked for. `markets` is the coverage before a room filter leaves out Maryland. */
export type SalesIntent = Omit<SalesFilters, 'markets'> & { markets: SalesMarket[] };
type Search = Pick<ParsedSalesQuery, 'filters' | 'askedMarkets'>;
export type SalesOption = { label: string; query: string };
export type SalesSuggestion = SalesOption & { count: number };

const usd = (value: number) => `$${value.toLocaleString('en-US')}`;
const noRooms = { minBeds: null, maxBeds: null, minBaths: null, maxBaths: null } as const;
const titleCase = (city: string) => city.toLowerCase().replace(/\b\w/g, c => c.toUpperCase());

const asksRooms = (f: SalesIntent) => [f.minBeds, f.maxBeds, f.minBaths, f.maxBaths].some(value => value !== null);
const searched = (intent: SalesIntent) =>
  asksRooms(intent) ? intent.markets.filter(market => market !== 'maryland') : intent.markets;

/** An explicit date range makes the relative window irrelevant, so it is not compared. */
const comparable = (filters: SalesFilters) =>
  JSON.stringify([
    [...filters.markets].sort(),
    [...filters.zips].sort(),
    [...filters.cities].sort(),
    [...filters.counties].sort(),
    filters.minPrice,
    filters.maxPrice,
    filters.minBeds,
    filters.maxBeds,
    filters.minBaths,
    filters.maxBaths,
    filters.minSqft,
    filters.maxSqft,
    filters.since,
    filters.until,
    filters.since || filters.until ? null : filters.months,
  ]);

function bedsText(low: number | null, high: number | null, condosOnly: boolean) {
  if (low === null && high === null) return '';
  if (low === 0 && high === 0 && condosOnly) return 'studio';
  if (low === 0 && high !== null) return `at most ${high} bedroom`;
  if (high === null) return `${low}+ bedroom`;
  return low === high ? `${low} bedroom` : `${low} to ${high} bedroom`;
}
function bathsText(low: number | null, high: number | null) {
  if (low !== null && high !== null) return `${low} to ${high} bath`;
  if (low !== null) return `${low}+ bath`;
  return high !== null ? `at most ${high} bath` : '';
}
function boundsText(low: number | null, high: number | null, write: (value: number) => string, under: string) {
  if (low !== null && high !== null) return `between ${write(low)} and ${write(high)}`;
  if (low !== null) return `at least ${write(low)}`;
  return high !== null ? `${under} ${write(high)}` : '';
}
function windowText({ since, until, months }: SalesIntent) {
  if (since || until) return [since && `since ${since}`, until && `through ${until}`].filter(Boolean).join(' ');
  return months % 12 === 0 && months > 12 ? `last ${months / 12} years` : `last ${months} months`;
}

/** The question for these filters, or null when the parser would not read it back to exactly them. */
export function salesQueryText(intent: SalesIntent, places: SalesPlaces, latestSale: string): string | null {
  const { markets } = intent;
  if (!markets.length) return null;
  const maryland = markets.includes('maryland');
  const condosOnly = markets.length === 1 && markets[0] === 'dc-condos';
  const home = condosOnly ? 'condos' : markets.includes('dc-condos') ? 'homes' : 'houses';
  const named = maryland
    ? [...intent.cities.map(titleCase), ...intent.counties.map(county => countyLabels[county])]
    : [];
  const zips = intent.zips.join(' or ');
  const places_ = [
    ...(markets.some(market => market !== 'maryland') ? ['DC'] : []),
    ...(maryland ? (named.length ? named : ['Maryland']) : []),
  ].join(' or ');
  // A ZIP code usually says which records to read by itself.
  const wheres = zips ? [...(named.length ? [] : [`in ${zips}`]), `in ${places_}, ${zips}`] : [`in ${places_}`];
  const area = boundsText(intent.minSqft, intent.maxSqft, value => value.toLocaleString('en-US'), 'at most');
  const wanted = comparable({
    ...intent,
    markets: searched(intent),
    // Without Maryland in the search, its place names no longer limit anything.
    ...(maryland ? {} : { cities: [], counties: [] }),
  });
  for (const where of wheres) {
    const text = [
      bedsText(intent.minBeds, intent.maxBeds, condosOnly),
      bathsText(intent.minBaths, intent.maxBaths),
      home,
      where,
      boundsText(intent.minPrice, intent.maxPrice, usd, 'up to'),
      area && `${area} sq ft`,
      windowText(intent),
    ]
      .filter(Boolean)
      .join(' ');
    const read = parseSalesQuery(text, places, latestSale);
    if (
      read.query === text &&
      !read.ignored.length &&
      comparable(read.filters) === wanted &&
      [...read.askedMarkets].sort().join() === [...markets].sort().join()
    )
      return text;
  }
  return null;
}

const intentOf = (search: Search): SalesIntent => ({ ...search.filters, markets: search.askedMarkets });

const cleared: Partial<Record<FilterKind, Partial<SalesIntent>>> = {
  zips: { zips: [] },
  cities: { cities: [] },
  counties: { counties: [] },
  price: { minPrice: null, maxPrice: null },
  beds: { minBeds: null, maxBeds: null },
  baths: { minBaths: null, maxBaths: null },
  area: { minSqft: null, maxSqft: null },
};
const lastMonths = (months: number) => ({ since: null, until: null, months });

const priceStep = (price: number) => (price < 500_000 ? 50_000 : price < 1_000_000 ? 100_000 : 250_000);
/** The next round price below and above the bound a buyer usually moves: the ceiling, or the floor when alone. */
function priceSteps(intent: SalesIntent) {
  const bound = intent.maxPrice !== null ? 'maxPrice' : intent.minPrice !== null ? 'minPrice' : null;
  if (!bound) return [];
  const price = intent[bound]!;
  const step = priceStep(price);
  const down = priceStep(price - 1);
  const steps = [Math.ceil(price / down) * down - down, Math.floor(price / step) * step + step];
  return steps
    .filter(value => value > Math.max(MARYLAND_MIN_PRICE, bound === 'maxPrice' ? (intent.minPrice ?? 0) : 0))
    .map(value => ({ label: `${bound === 'maxPrice' ? 'Up to' : 'From'} ${usd(value)}`, patch: { [bound]: value } }));
}

const WINDOWS = [
  { months: 6, label: '6 months' },
  { months: 12, label: '1 year' },
  { months: 24, label: '2 years' },
];

export type SalesRefinements = {
  /** The search without this filter, for each filter that can be dropped on its own. */
  remove: Partial<Record<FilterKind, string>>;
  windows: (SalesOption & { current: boolean })[];
  prices: SalesOption[];
};
export function refineSearch(search: Search, places: SalesPlaces, latestSale: string): SalesRefinements {
  const intent = intentOf(search);
  const write = (patch: Partial<SalesIntent>) => salesQueryText({ ...intent, ...patch }, places, latestSale);
  const remove: SalesRefinements['remove'] = {};
  for (const [kind, patch] of Object.entries(cleared) as [FilterKind, Partial<SalesIntent>][]) {
    const applied = (Object.keys(patch) as (keyof SalesIntent)[]).some(key => {
      const value = intent[key];
      return Array.isArray(value) ? value.length > 0 : value !== null;
    });
    const query = applied ? write(patch) : null;
    if (query) remove[kind] = query;
  }
  const windows = WINDOWS.flatMap(({ months, label }) => {
    const query = write(lastMonths(months));
    return query ? [{ label, query, current: !intent.since && !intent.until && intent.months === months }] : [];
  });
  const prices = priceSteps(intent).flatMap(({ label, patch }) => {
    const query = write(patch);
    return query ? [{ label, query }] : [];
  });
  return { remove, windows, prices };
}

export const MAX_SUGGESTIONS = 3;
/**
 * For a search with too few sales to summarize: up to three single changes that find more, each with its real count.
 * Smallest departures come first; changes that reach a summarizable count come before those that do not.
 */
export function suggestSearches(
  search: Search,
  places: SalesPlaces,
  latestSale: string,
  found: number,
  countFor: (query: string) => number,
): SalesSuggestion[] {
  if (found >= MIN_GROUP_FOR_MEDIAN) return [];
  const intent = intentOf(search);
  const changes: { label: string; patch: Partial<SalesIntent> }[] = [];
  const namesMaryland = intent.cities.length > 0 || intent.counties.length > 0;
  if (!intent.markets.length && namesMaryland)
    changes.push({
      label: asksRooms(intent)
        ? 'Maryland houses of every size instead of condos'
        : 'Maryland houses instead of condos',
      patch: { markets: ['maryland'], ...noRooms },
    });
  if (intent.markets.includes('maryland') && asksRooms(intent))
    changes.push({ label: 'Homes of every size, without the room filter', patch: noRooms });
  const relative = !intent.since && !intent.until;
  if (relative && intent.months < MAX_MONTHS) {
    const months = intent.months < DEFAULT_MONTHS ? DEFAULT_MONTHS : intent.months < 24 ? 24 : MAX_MONTHS;
    changes.push({
      label: months === DEFAULT_MONTHS ? 'Look back 1 year' : `Look back ${months / 12} years`,
      patch: lastMonths(months),
    });
  }
  if (intent.maxPrice !== null) {
    const higher = priceSteps(intent).at(-1)!;
    changes.push({ label: higher.label, patch: higher.patch });
  }
  if (intent.minBeds !== null || intent.maxBeds !== null)
    changes.push({ label: 'Any number of bedrooms', patch: cleared.beds! });
  if (intent.minBaths !== null || intent.maxBaths !== null)
    changes.push({ label: 'Any number of bathrooms', patch: cleared.baths! });
  if (intent.minSqft !== null || intent.maxSqft !== null)
    changes.push({ label: 'Any living area', patch: cleared.area! });
  if (intent.minPrice !== null || intent.maxPrice !== null) changes.push({ label: 'Any price', patch: cleared.price! });
  if (intent.zips.length) changes.push({ label: 'Without the ZIP code', patch: cleared.zips! });

  const useful: SalesSuggestion[] = [];
  const seen = new Set<string>();
  for (const { label, patch } of changes) {
    const query = salesQueryText({ ...intent, ...patch }, places, latestSale);
    if (!query || seen.has(query)) continue;
    seen.add(query);
    const count = countFor(query);
    if (count > found) useful.push({ label, query, count });
  }
  const enough = (option: SalesSuggestion) => Number(option.count >= MIN_GROUP_FOR_MEDIAN);
  return useful.sort((a, b) => enough(b) - enough(a)).slice(0, MAX_SUGGESTIONS);
}

export type GroupKind = 'market' | 'price' | 'beds' | 'month' | 'zip';
const higher = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.max(a, b));
const lower = (a: number | null, b: number | null) => (a === null ? b : b === null ? a : Math.min(a, b));

/**
 * The search narrowed to one breakdown row, holding exactly the sales that row counted. A relative window ends at the
 * newest sale of the markets searched, so narrowing to one market can move it; `pinWindow` writes its dates instead.
 */
export function groupQuery(
  kind: GroupKind,
  key: string,
  search: Search,
  window: SalesSummary['window'],
  places: SalesPlaces,
  latestSale: string,
  pinWindow = false,
): string | null {
  const intent = intentOf(search);
  let patch: Partial<SalesIntent>;
  if (kind === 'market') patch = { markets: salesMarkets.filter(market => market === key) };
  else if (kind === 'zip')
    patch = { zips: [key], markets: intent.markets.filter(market => places.zipsByMarket[market].has(key)) };
  else if (kind === 'price') {
    const band = Number(key);
    const floor = band > 0 ? PRICE_BANDS[band - 1].max : null;
    // Bands stop just short of the next one; the search's upper bound is inclusive.
    const ceiling = Number.isFinite(PRICE_BANDS[band].max) ? PRICE_BANDS[band].max - 1 : null;
    patch = { minPrice: higher(intent.minPrice, floor), maxPrice: lower(intent.maxPrice, ceiling) };
  } else if (kind === 'beds') {
    const beds = Number(key);
    patch = { minBeds: beds, maxBeds: beds === 5 ? intent.maxBeds : beds };
    if (beds === 5) patch.minBeds = higher(intent.minBeds, 5);
  } else {
    const [year, month] = key.split('-').map(Number);
    const first = `${key}-01`;
    const last = new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
    patch = {
      since: window.since !== null && window.since > first ? window.since : first,
      until: window.until < last ? window.until : last,
    };
  }
  return salesQueryText({ ...intent, ...(pinWindow ? window : {}), ...patch }, places, latestSale);
}
