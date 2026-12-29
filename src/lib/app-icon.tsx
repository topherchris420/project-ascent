import { ImageResponse } from 'next/og';

/**
 * The Ascent peak on a full-bleed square. Phones cut their own shape from it, so the peak stays inside the middle 80%
 * that every shape keeps.
 */
export function appIcon(size: number) {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#1a1714',
      }}
    >
      <svg width={(size * 96) / 180} height={(size * 106) / 180} viewBox="0 0 29 32">
        <path d="M14.5 0 29 32h-8.7L14.5 17.9 8.4 32H0z" fill="#faf9f6" />
      </svg>
    </div>,
    { width: size, height: size },
  );
}
