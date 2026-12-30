import { notFound } from 'next/navigation';
import { previewImage, previewSize } from '@/lib/preview-image';
import { placeHeadline, placeReport, salesPlaces } from '@/lib/sales-places';

export const alt = 'Recorded home sales in one town or ZIP code, from Ascent.';
export const size = previewSize;
export const contentType = 'image/png';
export const dynamicParams = false;
export const generateStaticParams = () => salesPlaces().map(({ slug }) => ({ place: slug }));

export default async function PlaceImage({ params }: { params: Promise<{ place: string }> }) {
  const report = placeReport((await params).place);
  if (!report) notFound();
  return previewImage({
    eyebrow: `Recorded home sales · ${report.place.area}`,
    title: `What homes sold for in ${report.place.label}`,
    detail: placeHeadline(report),
  });
}
