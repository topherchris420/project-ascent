import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { SalesRecord } from './market-search';
import type { IngestionManifest } from './sources/ingest';
import { sha256, type Observation } from './sources/observations';
import { assertSourceUse } from './sources/registry';

export const ORIGINAL_SALES_VERSION = 'original';
export const SALES_RELEASE_SCHEMA = 'ascent-sales-search-release-1';
export const SALES_REFRESH_SOURCES = ['dc-property-sales', 'md-sdat-assessments'] as const;
export type SalesRefreshSource = (typeof SALES_REFRESH_SOURCES)[number];

export type SalesSearchRelease = {
  schema: typeof SALES_RELEASE_SCHEMA;
  baseSha256: string;
  sources: Record<
    SalesRefreshSource,
    {
      endpoint: string;
      metadataUrl: string;
      termsUrl: string;
      attribution: string;
      manifest: IngestionManifest;
      accepted: number;
      excluded: Record<string, number>;
    }
  >;
  additions: { sale: SalesRecord; observation: Observation }[];
};

export function assertSalesRefreshPermission(source: SalesRefreshSource) {
  assertSourceUse(source, 'display');
  assertSourceUse(source, 'redistribution');
  return assertSourceUse(source, 'bulk-download');
}

export function salesReleaseVersion(payload: string) {
  return `r1-${sha256(payload)}`;
}

export function salesReleasePath(directory: string, version: string) {
  if (!/^r1-[a-f0-9]{64}$/.test(version)) throw new Error('Invalid recorded-sales release version.');
  return join(directory, 'releases', `${version}.json.gz`);
}

export function readSalesRelease(directory: string, version: string, baseSha256: string): SalesSearchRelease {
  const text = gunzipSync(readFileSync(salesReleasePath(directory, version)), {
    maxOutputLength: 64 * 1024 * 1024,
  }).toString('utf8');
  if (salesReleaseVersion(text) !== version) throw new Error('Recorded-sales release failed its checksum.');
  const release = JSON.parse(text) as SalesSearchRelease;
  if (release.schema !== SALES_RELEASE_SCHEMA || release.baseSha256 !== baseSha256)
    throw new Error('Recorded-sales release was built for a different base snapshot or schema.');
  for (const id of SALES_REFRESH_SOURCES) {
    assertSalesRefreshPermission(id);
    if (release.sources[id]?.manifest.sourceId !== id || release.sources[id].manifest.status !== 'complete')
      throw new Error(`Recorded-sales release has an incomplete source: ${id}.`);
  }
  return release;
}
