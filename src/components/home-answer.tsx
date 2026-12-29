'use client';
import { useEffect, useState } from 'react';
import { ArrowRight, FileText, Save } from 'lucide-react';
import type { HomeDecisionBrief } from '@/lib/home-decision-brief';
import { snapshotAge } from '@/lib/data-freshness';
import { BriefVerdict } from './home-decision-brief';
import { ShareButton } from './share-button';

const SHOWN = 3;

/**
 * What a homeowner needs on the first screens: how far to trust the value above, the sales that carry it and what to
 * do next. Every line comes from the Home Decision Brief, which stays below in full.
 */
export function HomeAnswer({
  brief,
  edited,
}: {
  brief: HomeDecisionBrief;
  /** The visitor changed something. */ edited: boolean;
}) {
  const { value, comparables, reliability, nextSteps } = brief;
  // The snapshot's age depends on today, so it is computed after hydration.
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => setNow(Date.now()), []);
  const passed = reliability.checks.filter(check => check.status === 'pass').length;
  const more = value.reasons.length - 1;
  return (
    <section id="home-answer" className="panel home-answer" aria-labelledby="home-answer-title">
      <h2 id="home-answer-title">The short answer</h2>
      {edited && (
        <p className="home-answer-edited">
          This result uses your changes, not the original analysis.{' '}
          <a href="#studio-assumptions">Review or reset them</a>
        </p>
      )}
      <div className="home-answer-grid">
        <div>
          <h3>How far to trust it</h3>
          <BriefVerdict value={value} />
          {value.reasons[0] && <p>{value.reasons[0]}</p>}
          <p>
            {reliability.checks.length > 0 && `${passed} of ${reliability.checks.length} evidence checks pass. `}
            {now !== null && reliability.newestRecorded && snapshotAge(reliability.newestRecorded, now).text}
          </p>
          <a className="brief-link" href="#brief-reliability">
            {more > 0 ? `See ${more} more caution${more === 1 ? '' : 's'} and every check` : 'See every check'}{' '}
            <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
        <div>
          <h3>Sales that count most</h3>
          {comparables.leading.length > 0 ? (
            <ol className="home-answer-sales">
              {comparables.leading.slice(0, SHOWN).map(sale => (
                <li key={sale.id}>
                  <strong>{sale.address}</strong>
                  <span>
                    {sale.soldPrice ? `Sold for ${sale.soldPrice.text} · ` : ''}
                    {sale.distanceMiles} {sale.distanceMiles === 1 ? 'mile' : 'miles'} away
                    {sale.entered ? ' · entered by you, unverified' : ''}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p>{comparables.answer}</p>
          )}
          <a className="brief-link" href="#studio-evidence">
            See every sale and its adjustments <ArrowRight size={14} aria-hidden="true" />
          </a>
        </div>
        <div>
          <h3>What to do next</h3>
          <ol className="home-answer-steps">
            {nextSteps.slice(0, SHOWN).map(step => (
              <li key={step.item}>
                <strong>{step.item}</strong>
                <span>{step.why}</span>
              </li>
            ))}
          </ol>
          {nextSteps.length > SHOWN && (
            <a className="brief-link" href="#brief-next">
              See all {nextSteps.length} steps <ArrowRight size={14} aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
      <div className="home-answer-actions">
        <a className="button primary" href="#studio-report">
          <FileText size={16} aria-hidden="true" /> Get your report
        </a>
        <a className="button" href="#homeowner-workbench">
          <Save size={16} aria-hidden="true" /> Save this home or compare choices
        </a>
        <ShareButton label="Share this home" title={brief.property.address} />
      </div>
      <p className="fine">Sharing sends a link to this home’s public records, not your changes or financial details.</p>
    </section>
  );
}
