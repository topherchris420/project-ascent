import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN_GROUP_FOR_MEDIAN, parseSalesQuery } from '../src/lib/market-search';
import { searchRecordedSales } from '../src/lib/market-search-data';
import { refineSearch, suggestSearches } from '../src/lib/sales-refine';

const places = {
  marylandCities: ['SILVER SPRING', 'MONTGOMERY VILLAGE', 'BETHESDA'],
  zipsByMarket: {
    dc: new Set(['20002', '20009']),
    'dc-condos': new Set(['20009', '20001']),
    maryland: new Set(['20910', '20814']),
  },
};
const LATEST = '2026-10-07';
const parse = (text: string) => parseSalesQuery(text, places, LATEST);
const refine = (text: string) => refineSearch(parse(text), places, LATEST);

test('removing one filter keeps every other filter', () => {
  const { remove } = refine('2 bed condos in 20009 under $700k in the last 6 months');
  assert.equal(remove.price, '2 bedroom condos in 20009 last 6 months');
  assert.equal(remove.beds, 'condos in 20009 up to $700,000 last 6 months');
  assert.equal(remove.zips, '2 bedroom condos in DC up to $700,000 last 6 months');
  assert.equal(remove.markets, undefined, 'coverage is not a removable filter');
  assert.equal(remove.window, undefined, 'the window is changed, not removed');
});

test('Maryland comes back when the room filter that left it out goes', () => {
  assert.deepEqual(parse('3 bedroom houses in Bethesda').filters.markets, []);
  const { remove } = refine('3 bedroom houses in Bethesda');
  assert.equal(remove.beds, 'houses in Bethesda last 12 months');
  assert.deepEqual(parse(remove.beds!).filters.markets, ['maryland']);
  const mixed = refine('3 bedroom houses in DC and Silver Spring').remove.beds!;
  assert.deepEqual(parse(mixed).filters.markets, ['dc', 'maryland']);
});

test('time and price options say what they do and mark the current window', () => {
  const { windows, prices } = refine('houses in 20002 between $500k and $700k in the last 6 months');
  assert.deepEqual(
    windows.map(option => [option.label, option.current]),
    [
      ['6 months', true],
      ['1 year', false],
      ['2 years', false],
    ],
  );
  assert.deepEqual(
    prices.map(option => option.label),
    ['Up to $600,000', 'Up to $800,000'],
  );
  assert.equal(parse(prices[0].query).filters.minPrice, 500_000);
  // A step never reaches the floor of the range, and an explicit date range is no preset window.
  assert.deepEqual(
    refine('houses in 20002 between $600k and $700k').prices.map(option => option.label),
    ['Up to $800,000'],
  );
  assert.ok(refine('houses in 20002 since 2025').windows.every(option => !option.current));
});

test('an answered search gets no suggestions, and changes that find nothing more are not offered', () => {
  const parsed = parse('3 bedroom houses in Bethesda');
  assert.deepEqual(
    suggestSearches(parsed, places, LATEST, MIN_GROUP_FOR_MEDIAN, () => 999),
    [],
  );
  assert.deepEqual(
    suggestSearches(parsed, places, LATEST, 0, () => 0),
    [],
  );
});

test('places outside coverage are not answered with unrelated sales', () => {
  for (const query of ['houses in Arlington, VA under $700k', 'houses in 22201 under $700k'])
    assert.deepEqual(
      suggestSearches(parse(query), places, LATEST, 0, () => 999),
      [],
    );
});

test('dead ends in the real records lead somewhere, with the count the next page shows', () => {
  for (const [query, first] of [
    ['3 bedroom houses in Bethesda', 'Homes of every size, without the room filter'],
    ['4 bed 2 bath houses in Silver Spring under $700k', 'Homes of every size, without the room filter'],
    ['2 bed condos in Bethesda', 'Maryland houses of every size instead of condos'],
    ['5 bed condos in 20001 under $600k', null],
    ['houses in 20814 under $600k last 3 months', null],
  ] as const) {
    const { suggestions } = searchRecordedSales(query);
    assert.ok(suggestions.length > 0 && suggestions.length <= 3, query);
    if (first) assert.equal(suggestions[0].label, first);
    for (const option of suggestions) {
      const next = searchRecordedSales(option.query);
      assert.equal(next.summary.count, option.count, option.query);
      assert.deepEqual(next.parsed.ignored, []);
    }
  }
});

test('every breakdown row opens exactly the sales it counted', () => {
  let checked = 0;
  for (const query of [
    'homes in DC and Maryland last 6 months',
    '2+ bed homes in 20009 between $400k and $1.2m',
    'houses in Silver Spring between $500k and $750k',
    'condos in DC over 700 sq ft at least 1.5 baths since 2026',
    'houses in Prince George’s County under $400k last 3 months',
  ]) {
    const { summary, groupQuery } = searchRecordedSales(query);
    for (const [kind, groups] of [
      ['price', summary.byPriceBand],
      ['month', summary.byMonth],
      ['beds', summary.byBedrooms],
      ['market', summary.byMarket],
      ['zip', summary.byZip],
    ] as const)
      for (const group of groups) {
        const next = groupQuery(kind, group.key);
        assert.ok(next, `${query}: ${kind} ${group.key}`);
        assert.equal(searchRecordedSales(next).summary.count, group.count, `${query} → ${next}`);
        checked++;
      }
  }
  assert.ok(checked > 60);
});
