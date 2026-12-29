import { appIcon } from '@/lib/app-icon';

/** The sizes Android and desktop browsers need before they offer to install Ascent. */
export const dynamic = 'force-static';
export const dynamicParams = false;
export const generateStaticParams = () => [{ size: '192' }, { size: '512' }];

export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  return appIcon(Number((await params).size));
}
