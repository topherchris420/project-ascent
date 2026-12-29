import { salesMarketLabels } from './market-search';
import type { searchRecordedSales } from './market-search-data';
import { shortDay, usd } from './sales-format';

/**
 * What a shared sales search says. It repeats the filters Ascent read, never the visitor's own words: anyone can write
 * a link, and its preview carries Ascent's name.
 */
export function salesSearchPreview({
  parsed,
  chips,
  summary,
}: Pick<ReturnType<typeof searchRecordedSales>, 'parsed' | 'chips' | 'summary'>) {
  const { markets } = parsed.filters;
  const homes = markets.length
    ? `${markets.map(market => salesMarketLabels[market]).join(', ')}: recorded sales`
    : 'Recorded home sales';
  const filters = chips.filter(chip => chip.kind !== 'markets' && chip.kind !== 'window').map(chip => chip.label);
  const { count, medianPrice, window } = summary;
  const dates = window.since
    ? `${shortDay(window.since)} to ${shortDay(window.until)}`
    : `through ${shortDay(window.until)}`;
  const median = medianPrice === null ? '' : ` Median price ${usd(medianPrice)}.`;
  return {
    title: [homes, ...filters].join(' · '),
    description:
      count === 0
        ? 'No recorded sales match this search. Try a wider price, place or time.'
        : `${count.toLocaleString('en-US')} recorded ${count === 1 ? 'sale' : 'sales'}, ${dates}.${median} From government records, not listings or estimates.`,
  };
}
