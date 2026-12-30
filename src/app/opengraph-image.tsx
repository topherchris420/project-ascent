import { previewImage, previewSize } from '@/lib/preview-image';

/** Link preview for shared Ascent pages that have no picture of their own. */
export const alt = 'Ascent: real estate intelligence for homeowners. See the recorded sales behind a home price.';
export const size = previewSize;
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return previewImage({
    eyebrow: 'Real estate intelligence for everyone',
    title: 'Real estate intelligence belongs to homeowners.',
    detail: 'Look up a covered DC or Maryland home and see the recorded sales behind its price.',
  });
}
