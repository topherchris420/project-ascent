import test from 'node:test';
import assert from 'node:assert/strict';
import { pageMetadata } from '../src/lib/page-metadata';
import { shareableUrl } from '../src/lib/share-url';
import { homePreview } from '../src/lib/home-preview';
import { salesSearchPreview } from '../src/lib/sales-preview';
import { searchRecordedSales } from '../src/lib/market-search-data';

test('a page previews as itself, with an image and one canonical address', () => {
  const metadata = pageMetadata({ title: 'Buyer programs', description: 'What to ask.', path: '/programs' });
  assert.equal(metadata.title, 'Buyer programs · Ascent');
  assert.equal(metadata.alternates?.canonical, '/programs');
  assert.equal(metadata.robots, undefined);
  const { openGraph, twitter } = metadata as unknown as { openGraph: Record<string, unknown>; twitter: unknown };
  assert.equal(openGraph.title, 'Buyer programs');
  assert.equal(openGraph.description, 'What to ask.');
  assert.equal(openGraph.url, '/programs');
  assert.equal(openGraph.siteName, 'Ascent');
  assert.ok(Array.isArray(openGraph.images) && openGraph.images.length === 1);
  assert.deepEqual(twitter, { card: 'summary_large_image', title: 'Buyer programs', description: 'What to ask.' });
});

test('a page kept out of search engines names no canonical address', () => {
  const metadata = pageMetadata({ title: 'A search', description: '…', path: '/sales', index: false });
  assert.deepEqual(metadata.robots, { index: false });
  assert.equal(metadata.alternates, undefined);
});

test('a shared address keeps the public page and drops everything private', () => {
  const at = (path: string) => shareableUrl(`https://ascent.example${path}`);
  assert.equal(at('/'), 'https://ascent.example/');
  assert.equal(at('/dc?parcel=3313____0047#studio-report'), 'https://ascent.example/dc?parcel=3313____0047');
  assert.equal(
    at('/sales?dataset=original&q=condos+in+20009&sort=price-low&page=2#sales-list-title'),
    'https://ascent.example/sales?q=condos+in+20009&sort=price-low&page=2&dataset=original',
  );
  assert.equal(
    at('/maryland?parcel=161301059818&state=%7B%22asking%22%3A1%7D&invite=secret&token=t&utm_source=x'),
    'https://ascent.example/maryland?parcel=161301059818',
  );
  assert.equal(at('/programs?income=90000#key'), 'https://ascent.example/programs');
});

test('a home preview names the address and never a price', () => {
  for (const [market, parcel, address] of [
    ['dc', '3313____0047', /3313|Nw|NW/],
    ['maryland', '161301059818', /, MD \d{5}$/],
  ] as const) {
    const preview = homePreview(market, parcel)!;
    assert.match(preview.title, address);
    assert.doesNotMatch(`${preview.title} ${preview.description}`, /\$|estimate[sd]? (at|of)|worth \d/i);
  }
  for (const [market, parcel] of [
    ['dc', 'NOPE_0000'],
    ['dc', '../../etc'],
    ['maryland', '999999999999'],
    ['maryland', '3313____0047'],
    ['toString', '3313____0047'],
  ])
    assert.equal(homePreview(market, parcel), null);
});

test('a search preview states what Ascent read, not what the visitor typed', () => {
  const { title, description } = salesSearchPreview(
    searchRecordedSales('Call 555-0100 now! 2 bed condos in 20009 under $700k in the last 6 months'),
  );
  assert.match(title, /condo/i);
  assert.match(title, /20009/);
  assert.match(title, /\$700,000/);
  assert.doesNotMatch(title + description, /555|call/i);
  assert.match(description, /recorded sales/);
  // Too few sales show a count and no median, as on the page.
  const none = salesSearchPreview(searchRecordedSales('10 bed condos in 20009 under $60k'));
  assert.match(none.description, /^No recorded sales match/);
});
