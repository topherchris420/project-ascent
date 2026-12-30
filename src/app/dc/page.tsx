import { DcPricingStudio } from '@/components/dc-pricing-studio';
import { pageMetadata } from '@/lib/page-metadata';
export const metadata = pageMetadata({
  title: 'Price a DC home',
  description:
    'Look up a house or rowhome in Washington, DC. See the recorded sales behind its price, how reliable the answer is and what to check next. Free, no account. Built from District public records (CC BY 4.0).',
  path: '/dc',
});
export default function DcPage() {
  return <DcPricingStudio />;
}
