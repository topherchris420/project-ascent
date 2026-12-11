import { randomUUID } from 'node:crypto';
import { mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import {
  activeSalesVersion,
  SALES_SNAPSHOT_DIR,
  SALES_ACTIVE_VERSION_FILE,
  salesSnapshotProvenance,
} from '../src/lib/market-search-data';
import { salesMarkets } from '../src/lib/market-search';
import { buildSalesRelease, fetchSearchTransfers } from '../src/lib/sales-search-refresh';
import {
  ORIGINAL_SALES_VERSION,
  readSalesRelease,
  salesReleasePath,
  salesReleaseVersion,
} from '../src/lib/sales-search-release';

function writeAtomically(path: string, contents: string | Buffer) {
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, contents, { flag: 'wx' });
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}

async function main() {
  const args = process.argv.slice(2);
  const base = salesSnapshotProvenance();
  if (args[0] === '--activate' && args.length === 2) {
    const version = args[1];
    if (version !== ORIGINAL_SALES_VERSION) readSalesRelease(SALES_SNAPSHOT_DIR, version, base.jsonSha256);
    writeAtomically(join(SALES_SNAPSHOT_DIR, SALES_ACTIVE_VERSION_FILE), `${version}\n`);
    console.log(`Activated ${version} in the local checkout.`);
    return;
  }
  const dryRun = args.length === 1 && args[0] === '--dry-run';
  if (args.length && !dryRun)
    throw new Error('Usage: npm run datasets:sales-search:refresh -- [--dry-run | --activate VERSION]');
  const runs = await fetchSearchTransfers(base);
  for (const { manifest } of Object.values(runs)) {
    console.log(
      `${manifest.sourceId}: ${manifest.status}, ${manifest.pages} pages, ${manifest.observations} observations`,
      manifest.errors.join(' '),
    );
  }
  const release = buildSalesRelease(base, runs);
  const active = activeSalesVersion();
  const previous =
    active === ORIGINAL_SALES_VERSION ? [] : readSalesRelease(SALES_SNAPSHOT_DIR, active, base.jsonSha256).additions;
  const next = new Map(release.additions.map(row => [row.sale.saleId, row.observation.fingerprint]));
  for (const market of salesMarkets) {
    const rows = release.additions.filter(({ sale }) => sale.market === market);
    const previousRows = previous.filter(({ sale }) => sale.market === market);
    const missing = previousRows.filter(({ sale }) => !next.has(sale.saleId)).length;
    const revised = previousRows.filter(({ sale, observation }) => {
      const fingerprint = next.get(sale.saleId);
      return fingerprint && fingerprint !== observation.fingerprint;
    }).length;
    const latest =
      rows
        .map(({ sale }) => sale.soldOn)
        .sort()
        .at(-1) ?? base.lastSale[market];
    console.log(
      `${market}: ${rows.length} additional sales through ${latest}; ${missing} absent relative to the active release, ${revised} revised.`,
    );
  }
  for (const [id, run] of Object.entries(release.sources)) console.log(id, JSON.stringify(run.excluded));
  if (dryRun) return;

  const contents = `${JSON.stringify(release)}\n`;
  const version = salesReleaseVersion(contents);
  writeAtomically(salesReleasePath(SALES_SNAPSHOT_DIR, version), gzipSync(contents, { level: 9 }));
  console.log(`Prepared ${version}; preview at /sales?dataset=${version}`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
