import { DcPricingStudio } from '@/components/dc-pricing-studio';
import { pageMetadata } from '@/lib/page-metadata';
export const metadata = pageMetadata({
  title: 'Price a DC condo',
  description:
    'Look up a DC condo by unit address and see the recorded condo sales behind a price. The condo method failed its accuracy test, so treat its figures as a rough starting point. Free, no account.',
  path: '/dc/condos',
});
export default function DcCondosPage() {
  return <DcPricingStudio condos />;
}
