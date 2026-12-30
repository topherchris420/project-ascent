'use client';
import { useState } from 'react';
import { Share2 } from 'lucide-react';
import { shareableUrl } from '@/lib/share-url';

/**
 * Shares the current page's public address: the phone's own share sheet where there is one, otherwise a copied link,
 * otherwise the link itself to copy by hand. The address never carries what the visitor entered.
 */
export function ShareButton({
  label = 'Share this page',
  title,
  className = 'button',
}: {
  label?: string;
  /** What is being shared, for apps that show a title beside the link. */
  title?: string;
  className?: string;
}) {
  const [status, setStatus] = useState<{ text: string; url?: string } | null>(null);
  const share = async () => {
    const url = shareableUrl(window.location.href);
    if (navigator.share) {
      try {
        await navigator.share({ title: title ?? document.title, url });
        setStatus(null);
        return;
      } catch (error) {
        // Closing the share sheet is a choice, not a failure.
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus({ text: 'Link copied.' });
    } catch {
      setStatus({ text: 'Copy this link:', url });
    }
  };
  return (
    <span className="share">
      <button type="button" className={className} onClick={() => void share()}>
        <Share2 size={16} aria-hidden="true" /> {label}
      </button>
      <span className="share-status" role="status">
        {status?.text}
      </span>
      {status?.url && (
        <input
          className="share-link"
          readOnly
          value={status.url}
          aria-label="Link to this page"
          onFocus={event => event.target.select()}
        />
      )}
    </span>
  );
}
