'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function SalesResultsHeading({ children, pageUrl }: { children: ReactNode; pageUrl: string }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // A streamed result can arrive after the browser first looks for the fragment target.
    if (window.location.hash === '#sales-list-title') heading.current?.scrollIntoView();
  }, [pageUrl]);

  return (
    <h2 id="sales-list-title" tabIndex={-1} ref={heading}>
      {children}
    </h2>
  );
}
