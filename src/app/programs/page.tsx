import { HomebuyerPrograms } from '@/components/homebuyer-programs';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata = pageMetadata({
  title: 'Homebuyer programs to ask about',
  description:
    'Compare your situation with the posted rules of DC, Maryland, Montgomery County and Prince George’s County homebuyer assistance programs. Every rule is dated and linked to its official source. Free, nothing saved.',
  path: '/programs',
});

export default function ProgramsPage() {
  return <HomebuyerPrograms />;
}
