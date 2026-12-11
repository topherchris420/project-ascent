import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { SALES_SNAPSHOT_DIR, salesSnapshotProvenance, searchRecordedSales } from '../src/lib/market-search-data';
import { salesMarkets } from '../src/lib/market-search';
import { buildSalesRelease, fetchSearchTransfers } from '../src/lib/sales-search-refresh';
import {
  ORIGINAL_SALES_VERSION,
  readSalesRelease,
  salesReleasePath,
  salesReleaseVersion,
} from '../src/lib/sales-search-release';
import { mdSearchSalesAdapter } from '../src/lib/sources/adapters';
import { resetIngestionState, type Fetcher } from '../src/lib/sources/ingest';
import { observationFingerprint } from '../src/lib/sources/observations';

const base = salesSnapshotProvenance();
const now = () => new Date('2026-12-11T12:00:00Z');
const response = (value: unknown) => ({ ok: true, status: 200, text: async () => JSON.stringify(value) });
const dcInfo = { licenseInfo: '<a href="https://creativecommons.org:443/licenses/by/4.0/">CC BY 4.0</a>' };
const mdInfo = { id: 'ed4q-f8tm', licenseId: 'PUBLIC_DOMAIN', rowsUpdatedAt: Date.parse('2026-12-04') / 1000 };
const hold = async () => {};
const film = 'Houses in Silver Spring between $500k and $750k';

test('search releases keep the film results and expose the refreshed dates and attribution', () => {
  const original = searchRecordedSales(film, 'newest', 1, ORIGINAL_SALES_VERSION);
  assert.equal(base.rows, 118_868);
  assert.equal(original.summary.count, 934);
  assert.equal(original.summary.medianPrice, 625_000);
  assert.deepEqual(original.summary.window, { since: '2025-09-25', until: '2026-09-24' });

  const version = readdirSync(join(SALES_SNAPSHOT_DIR, 'releases'))[0].split('.')[0];
  const release = readSalesRelease(SALES_SNAPSHOT_DIR, version, base.jsonSha256);
  assert.equal(new Set(release.additions.map(({ sale }) => sale.saleId)).size, release.additions.length);
  for (const market of salesMarkets) {
    const rows = release.additions.filter(({ sale }) => sale.market === market);
    assert.ok(rows.length > 0);
    for (const { sale, observation } of rows) {
      assert.ok(sale.soldOn > base.lastSale[market]);
      assert.equal(sale.soldOn, observation.dates.transaction);
      assert.equal(sale.parcelId, observation.parcelId);
      assert.equal(observation.fingerprint, observationFingerprint(observation));
      if (market === 'maryland') {
        assert.equal(sale.beds, null);
        assert.equal(sale.baths, null);
        assert.ok(sale.price >= 50_000);
      }
    }
  }
  for (const source of Object.values(release.sources)) {
    const excluded = Object.values(source.excluded).reduce((total, count) => total + count, 0);
    assert.equal(source.accepted + excluded, source.manifest.observations);
    assert.ok(source.manifest.publishedAt);
    assert.ok(source.termsUrl.startsWith('https://'));
  }

  const first = searchRecordedSales(film, 'newest', 1, version);
  const second = searchRecordedSales(film, 'newest', 2, version);
  assert.ok(first.summary.window.until > original.summary.window.until);
  assert.equal(first.summary.window.until, first.snapshots.find(item => item.market === 'maryland')?.latestSale);
  assert.equal(first.summary.count, second.summary.count);
  assert.equal(first.summary.medianPrice, second.summary.medianPrice);
  assert.equal(first.summary.rows.length, 50);
  assert.equal(second.summary.rows.length, 50);
  assert.equal(new Set([...first.summary.rows, ...second.summary.rows].map(row => row.saleId)).size, 100);
  assert.ok(first.refreshedPage.size);
});

test('the refresh reads all transfer slots and rejects source conflicts and shared DC prices', async () => {
  resetIngestionState();
  const [account, county, date1, price1, convey1, date2, price2, convey2, date3, price3, convey3] =
    mdSearchSalesAdapter.fields;
  const price = 523_000;
  const priceDay = Date.parse('2026-10-15');
  const dcRows = [
    { SSL: '0001    0001', SALE_DATE: priceDay, SALE_PRICE: price, QUALIFIED: 'Q', GIS_LAST_MOD_DTTM: now().getTime() },
    { SSL: '0001    0002', SALE_DATE: priceDay, SALE_PRICE: price, QUALIFIED: 'U', GIS_LAST_MOD_DTTM: now().getTime() },
  ];
  const mdRow = {
    [account]: '16000000001',
    [county]: 'MONT',
    [date1]: '2026.11.10',
    [price1]: price,
    [convey1]: 'Other (2)',
    [date2]: '2026.10.28',
    [price2]: price,
    [convey2]: 'Private arms-length transfer, Improved (1)',
    [date3]: '2026.10.02',
    [price3]: price,
    [convey3]: 'Private arms-length transfer, Improved (1)',
  };
  const fetcher: Fetcher = async raw => {
    const url = new URL(raw);
    if (url.pathname.endsWith('/iteminfo')) return response(dcInfo);
    if (url.pathname.includes('/api/views/')) return response(mdInfo);
    if (url.pathname.endsWith('/query')) {
      assert.equal(url.searchParams.get('returnGeometry'), 'false');
      assert.doesNotMatch(url.searchParams.get('outFields')!, /OWNER/i);
      if (url.searchParams.get('resultOffset') === '0') {
        const page = Array.from({ length: 2000 }, () => ({ attributes: dcRows[0] }));
        return response({ features: page, exceededTransferLimit: true });
      }
      assert.equal(url.searchParams.get('resultOffset'), '2000');
      return response({ features: [{ attributes: dcRows[1] }] });
    }
    assert.match(url.searchParams.get('$where')!, new RegExp(date3));
    assert.doesNotMatch(url.searchParams.get('$select')!, /owner|grantor|assessment|mailing/i);
    return response([mdRow, { ...mdRow, [price2]: price + 10_000 }]);
  };

  const runs = await fetchSearchTransfers(base, { now, sleep: hold, fetcher });
  const home = { address: '101 Example Street', zip: '20850', sqft: 1400, yearBuilt: 1950 };
  const release = buildSalesRelease(base, runs, {
    dc: new Map([['0001____0001', home]]),
    'dc-condos': new Map(),
    maryland: new Map([['16000000001', { ...home, county: 'MONT' }]]),
  });
  assert.deepEqual(
    release.additions.map(row => row.sale.soldOn),
    ['2026-10-02'],
  );
  assert.equal(release.sources['dc-property-sales'].excluded['shared date and price'], 1);
  assert.equal(release.sources['dc-property-sales'].manifest.pages, 2);
  assert.equal(release.sources['md-sdat-assessments'].excluded['conflicting transfer'], 2);
  assert.equal(release.sources['md-sdat-assessments'].manifest.duplicates, 2);
});

test('the refresh fails closed on unverifiable licenses, incomplete pages and mid-run source changes', async () => {
  resetIngestionState();
  let mdMetadataRequest = 0;
  const fetcher: Fetcher = async raw => {
    const url = new URL(raw);
    if (url.pathname.endsWith('/iteminfo')) return response(dcInfo);
    if (url.pathname.endsWith('/query')) return response({ features: [], exceededTransferLimit: true });
    if (url.pathname.includes('/api/views/')) {
      return response({ ...mdInfo, rowsUpdatedAt: mdInfo.rowsUpdatedAt + mdMetadataRequest++ });
    }
    return response([]);
  };
  const incomplete = await fetchSearchTransfers(base, { now, sleep: hold, fetcher });
  assert.match(incomplete['dc-property-sales'].manifest.errors[0], /short page/);
  assert.match(incomplete['md-sdat-assessments'].manifest.errors[0], /changed during pagination/);
  const homes = { dc: new Map(), 'dc-condos': new Map(), maryland: new Map() };
  assert.throws(() => buildSalesRelease(base, incomplete, homes), /Cannot build/);

  const metadataOnly: Fetcher = async raw => {
    assert.match(raw, /iteminfo|api\/views\//);
    return response({});
  };
  const denied = await fetchSearchTransfers(base, { now, sleep: hold, fetcher: metadataOnly });
  assert.match(denied['dc-property-sales'].manifest.errors[0], /did not confirm CC BY/);
  assert.match(denied['md-sdat-assessments'].manifest.errors[0], /did not confirm the dataset/);
  assert.ok(Object.values(denied).every(({ manifest }) => manifest.status === 'failed' && manifest.requests === 1));
});

test('release files are checked against the URL hash and the original snapshot hash', () => {
  const directory = mkdtempSync(join(tmpdir(), 'ascent-search-release-'));
  try {
    const payload = JSON.stringify({ schema: 'ascent-sales-search-release-1', baseSha256: 'different base' });
    const version = salesReleaseVersion(payload);
    const archive = salesReleasePath(directory, version);
    mkdirSync(dirname(archive));
    writeFileSync(archive, gzipSync(payload));
    assert.throws(() => readSalesRelease(directory, version, base.jsonSha256), /different base snapshot/);
    writeFileSync(archive, gzipSync(payload + '\n'));
    assert.throws(() => readSalesRelease(directory, version, base.jsonSha256), /failed its checksum/);
    assert.throws(() => salesReleasePath(directory, '../../original'), /Invalid recorded-sales release version/);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});
