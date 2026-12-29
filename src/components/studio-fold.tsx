'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * One section of a home's analysis, closed until it is wanted. A native disclosure keeps the content on the page for
 * find-in-page, printing and visits without JavaScript. With `fold` off the section is shown as it is.
 */
export function StudioFold({
  fold,
  title,
  detail,
  children,
}: {
  fold: boolean;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  if (!fold) return <>{children}</>;
  return (
    <details className="studio-fold" data-studio-fold>
      <summary>
        <span>
          <strong>{title}</strong>
          <span>{detail}</span>
        </span>
      </summary>
      <div className="studio-fold-body">{children}</div>
    </details>
  );
}

/** Opens and closes the folds inside `root`, and opens whichever one a link or the page address points into. */
export function useStudioFolds(enabled: boolean) {
  const root = useRef<HTMLElement>(null);
  const [allOpen, setAllOpen] = useState(false);
  const folds = useCallback(
    () => [...(root.current?.querySelectorAll<HTMLDetailsElement>('details[data-studio-fold]') ?? [])],
    [],
  );
  const setAll = (open: boolean) => folds().forEach(item => (item.open = open));
  useEffect(() => {
    const node = root.current;
    if (!enabled || !node) return;
    const reveal = (hash: string) => {
      const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
      if (!target || !node.contains(target)) return null;
      for (let item: Element | null = target; item && item !== node; item = item.parentElement)
        if (item instanceof HTMLDetailsElement) item.open = true;
      return target;
    };
    // Opened before the browser follows the link, so it finds the section laid out. This also covers a second click
    // on the same link, which changes no address and so fires no hashchange.
    const onClick = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (link) reveal(link.getAttribute('href')!);
    };
    const onHash = () => reveal(window.location.hash)?.scrollIntoView();
    const onToggle = () => setAllOpen(folds().every(item => item.open));
    node.addEventListener('click', onClick);
    // A toggle event does not bubble; capturing still sees it.
    node.addEventListener('toggle', onToggle, true);
    window.addEventListener('hashchange', onHash);
    // The home arrives after the page, too late for the browser's own jump.
    onHash();
    return () => {
      node.removeEventListener('click', onClick);
      node.removeEventListener('toggle', onToggle, true);
      window.removeEventListener('hashchange', onHash);
    };
  }, [enabled, folds]);
  return { root, allOpen, setAll };
}
