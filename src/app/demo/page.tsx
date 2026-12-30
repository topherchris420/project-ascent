import { DemoPricingStudio } from '@/components/demo-pricing-studio';
import { pageMetadata } from '@/lib/page-metadata';
const title = 'Pricing Studio · Try Ascent without an account';
export const metadata = {
  ...pageMetadata({
    title,
    description:
      'Inspect comparable evidence, challenge a pricing decision and open a reproducible practice report. Clearly fictional data; real deterministic calculations.',
    path: '/demo',
  }),
  title,
};
export default function DemoPage() {
  return <DemoPricingStudio />;
}
