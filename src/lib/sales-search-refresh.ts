import type { SalesSnapshotProvenance } from './market-search-data';
import { MARYLAND_MIN_PRICE, type SalesMarket, type SalesRecord } from './market-search';
import { dcData } from './providers/dc-public-records';
import { condoData } from './providers/dc-condo-public-records';
import { marylandData } from './providers/maryland-public-records';
import {
  SALES_RELEASE_SCHEMA,
  assertSalesRefreshPermission,
  type SalesRefreshSource,
  type SalesSearchRelease,
} from './sales-search-release';
import { dcSearchSalesAdapter, mdSearchSalesAdapter } from './sources/adapters';
import { ingest, type IngestionContext, type IngestionResult } from './sources/ingest';

type Home = {
  address: string;
  zip: string;
  sqft: number;
  yearBuilt: number;
  yearRemodeled?: number;
  beds?: number;
  baths?: number;
  city?: string;
  county?: string;
};
type Homes = Record<SalesMarket, ReadonlyMap<string, Home>>;

export async function fetchSearchTransfers(base: SalesSnapshotProvenance, context: IngestionContext = {}) {
  assertSalesRefreshPermission('dc-property-sales');
  assertSalesRefreshPermission('md-sdat-assessments');
  const before = (context.now?.() ?? new Date()).toISOString().slice(0, 10);
  const dc = { after: [base.lastSale.dc, base.lastSale['dc-condos']].sort()[0], before };
  const md = { after: base.lastSale.maryland, before };
  const [district, maryland] = await Promise.all([
    ingest(dcSearchSalesAdapter, dc, context),
    ingest(mdSearchSalesAdapter, md, context),
  ]);
  return { 'dc-property-sales': district, 'md-sdat-assessments': maryland };
}

export function buildSalesRelease(
  base: SalesSnapshotProvenance,
  runs: Record<SalesRefreshSource, IngestionResult>,
  homes: Homes = { dc: dcData().parcels, 'dc-condos': condoData().parcels, maryland: marylandData().parcels },
): SalesSearchRelease {
  const additions: SalesSearchRelease['additions'] = [];
  const compile = (adapter: typeof dcSearchSalesAdapter | typeof mdSearchSalesAdapter, id: SalesRefreshSource) => {
    const { observations, manifest } = runs[id];
    if (manifest.status !== 'complete' || manifest.sourceId !== id)
      throw new Error(`Cannot build from ${id} (${manifest.status}).`);
    const source = assertSalesRefreshPermission(id);
    const conflicts = new Set(manifest.conflicts.map(item => item.identity));
    const excluded: Record<string, number> = {};
    const reject = (reason: string) => (excluded[reason] = (excluded[reason] ?? 0) + 1);
    const isMaryland = id === 'md-sdat-assessments';
    const sharedDcPrices = new Map<string, Set<string | null>>();
    const sharedQualifiedDcPrices = new Map<string, Set<string | null>>();
    if (!isMaryland) {
      const publications = new Set(observations.map(item => item.dates.published).filter(Boolean));
      if (publications.size > 1) throw new Error('DC sales have mixed publication timestamps. Run the refresh again.');
      for (const item of observations) {
        const key = `${item.dates.transaction}:${item.values.price}`;
        const all = sharedDcPrices.get(key) ?? new Set();
        all.add(item.parcelId);
        sharedDcPrices.set(key, all);
        if (item.values.qualified) {
          const qualified = sharedQualifiedDcPrices.get(key) ?? new Set();
          qualified.add(item.parcelId);
          sharedQualifiedDcPrices.set(key, qualified);
        }
      }
    }
    const before = additions.length;
    for (const item of observations) {
      const { parcelId, values, dates } = item;
      const soldOn = dates.transaction;
      if (conflicts.has(item.identity)) {
        reject('conflicting transfer');
        continue;
      }
      if (!values.qualified) {
        reject('not qualified');
        continue;
      }
      if (!parcelId || !soldOn || typeof values.price !== 'number') {
        reject('missing transfer data');
        continue;
      }
      const market: SalesMarket = isMaryland ? 'maryland' : homes.dc.has(parcelId) ? 'dc' : 'dc-condos';
      const home = homes[market].get(parcelId);
      if (!home || (!isMaryland && homes.dc.has(parcelId) && homes['dc-condos'].has(parcelId))) {
        reject('unresolved or ambiguous parcel');
        continue;
      }
      const county = home.county === 'MONT' || home.county === 'PRIN' ? home.county : null;
      if (isMaryland && (!county || values.county !== county)) {
        reject('county does not match parcel');
        continue;
      }
      if (soldOn <= base.lastSale[market]) {
        reject('within original snapshot window');
        continue;
      }
      const price = Math.round(values.price);
      if (price < (isMaryland ? MARYLAND_MIN_PRICE : 1)) {
        reject('below price floor');
        continue;
      }
      const matches = market === 'dc' ? sharedDcPrices : sharedQualifiedDcPrices;
      if ((matches.get(`${soldOn}:${values.price}`)?.size ?? 0) > 1) {
        reject('shared date and price');
        continue;
      }
      if (Math.max(home.yearBuilt, home.yearRemodeled ?? 0) >= Number(soldOn.slice(0, 4))) {
        reject('property details may postdate sale');
        continue;
      }
      const prefix = market === 'maryland' ? 'md' : market === 'dc-condos' ? 'dc-condo' : 'dc';
      const sale: SalesRecord = {
        market,
        saleId: `${prefix}-${parcelId}-${soldOn}`,
        parcelId,
        soldOn,
        price,
        beds: isMaryland ? null : (home.beds ?? null),
        baths: isMaryland ? null : (home.baths ?? null),
        sqft: home.sqft > 0 ? home.sqft : null,
        zip: home.zip,
        address: home.address || null,
        city: home.city || null,
        county,
      };
      additions.push({ sale, observation: item });
    }
    return {
      endpoint: source.access.endpoint!,
      metadataUrl: adapter.publication!.url,
      termsUrl: source.license.termsUrl,
      attribution: source.attribution,
      manifest,
      accepted: additions.length - before,
      excluded,
    };
  };

  const sources = {
    'dc-property-sales': compile(dcSearchSalesAdapter, 'dc-property-sales'),
    'md-sdat-assessments': compile(mdSearchSalesAdapter, 'md-sdat-assessments'),
  };
  return {
    schema: SALES_RELEASE_SCHEMA,
    baseSha256: base.jsonSha256,
    sources,
    additions,
  };
}
