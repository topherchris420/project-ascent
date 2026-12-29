import { MarylandPricingStudio } from '@/components/maryland-pricing-studio';
import { pageMetadata } from '@/lib/page-metadata';
export const metadata = pageMetadata({
  title: 'Price a Maryland home',
  description:
    'Look up a house or townhouse in Montgomery or Prince George’s County. See the recorded sales behind its price, the published accuracy results and what the records leave out. Free, no account.',
  path: '/maryland',
});
export default function MarylandPage() {
  return <MarylandPricingStudio />;
}
