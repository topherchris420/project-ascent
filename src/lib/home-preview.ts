import { displayDcAddress } from './address-format';
import { coveredHome } from './sources/property-check';

/** What a shared link to one home says: its address and what the page offers, never a price or an estimate. */
export function homePreview(market: string, parcelId: string) {
  const home = coveredHome(market, parcelId);
  if (!home) return null;
  const state = home.county === 'dc' ? 'Washington, DC' : 'MD';
  return {
    title: `${displayDcAddress(home.address)}, ${state} ${home.zip}`,
    description:
      'See the recorded sales behind this home’s price, how reliable the answer is and what to check next. Public records. Free, no account.',
  };
}
