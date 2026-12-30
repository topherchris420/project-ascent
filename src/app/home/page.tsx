import { SavedHomes } from '@/components/saved-homes';
import { pageMetadata } from '@/lib/page-metadata';
export const metadata = pageMetadata({
  title: 'My Home',
  description:
    'Your browser-local homeowner profiles, evidence passports and financial decision history. No account required.',
  path: '/home',
});
export default function HomePage() {
  return <SavedHomes />;
}
