import test from 'node:test';
import assert from 'node:assert/strict';
import { recordedSales, searchRecordedSales } from '../src/lib/market-search-data';
import { MIN_PLACE_SALES, placeReport, salesPlaces } from '../src/lib/sales-places';

const places = salesPlaces();
const bySlug = new Map(places.map(place => [place.slug, place]));

test('every place page rests on enough sales and has one clean address', () => {
  assert.ok(places.length > 100, String(places.length));
  assert.equal(bySlug.size, places.length);
  for (const place of places) {
    assert.match(place.slug, place.kind === 'zip' ? /^\d{5}$/ : /^[a-z]+(-[a-z]+)*-md$/);
    assert.ok(place.count >= MIN_PLACE_SALES, `${place.slug}: ${place.count}`);
  }
  // Places with a handful of sales have no page: a dozen sales do not describe a market.
  for (const thin of ['glen-echo-md', 'waldorf-md', 'cabin-john-md', '22201', ''])
    assert.equal(placeReport(thin), null);
});

test('each figure on a place page is the figure its own search shows', () => {
  for (const { slug } of places) {
    const report = placeReport(slug)!;
    assert.ok(report.markets.length > 0);
    for (const { market, query, summary } of report.markets) {
      const search = searchRecordedSales(query);
      assert.deepEqual(search.parsed.ignored, [], query);
      assert.deepEqual(search.parsed.filters.markets, [market], query);
      assert.equal(search.summary.count, summary.count, query);
      assert.equal(search.summary.medianPrice, summary.medianPrice, query);
    }
    assert.equal(
      report.place.count,
      report.markets.reduce((sum, item) => sum + item.summary.count, 0),
    );
  }
});

test('a place counts exactly the recorded sales in that town or ZIP code', () => {
  for (const slug of ['bethesda-md', 'fort-washington-md', '20814', '20009']) {
    const { place, markets } = placeReport(slug)!;
    for (const { market, summary } of markets) {
      const expected = recordedSales().filter(
        sale =>
          sale.market === market &&
          (place.kind === 'zip' ? sale.zip === slug : sale.city === place.name.toUpperCase()) &&
          sale.soldOn >= summary.window.since! &&
          sale.soldOn <= summary.window.until,
      );
      // The search leaves out Maryland transfers under $50,000, as it says.
      assert.equal(summary.count, expected.filter(sale => market !== 'maryland' || sale.price >= 50_000).length, slug);
    }
  }
});

test('DC houses and condos keep separate medians', () => {
  const { markets } = placeReport('20009')!;
  assert.deepEqual(
    markets.map(item => item.market),
    ['dc', 'dc-condos'],
  );
  assert.notEqual(markets[0].summary.medianPrice, markets[1].summary.medianPrice);
});

test('towns and ZIP codes point to each other, and only to pages that exist', () => {
  const bethesda = placeReport('bethesda-md')!;
  assert.equal(bethesda.place.label, 'Bethesda, MD');
  assert.equal(bethesda.place.area, 'Montgomery County');
  assert.ok(bethesda.nearby.some(place => place.slug === '20814'));
  assert.ok(placeReport('20814')!.nearby.some(place => place.slug === 'bethesda-md'));
  assert.equal(bySlug.get('takoma-park-md')!.area, 'Montgomery County and Prince George’s County');
  for (const { slug } of places)
    for (const near of placeReport(slug)!.nearby) {
      assert.ok(bySlug.has(near.slug), near.slug);
      assert.notEqual(near.slug, slug);
    }
});
