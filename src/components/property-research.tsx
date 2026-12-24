'use client';
import { useEffect, useState } from 'react';
import { AnswerAnatomy } from './answer-anatomy';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  Download,
  LoaderCircle,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { Actor, AssistantResponse, CmaRecord, Workspace } from '@/lib/types';
import type {
  ProviderComparable,
  ProviderMarketStatistics,
  ProviderProperty,
  ProviderResult,
  ProviderSaleListing,
  ProviderValuation,
} from '@/lib/providers/property-provider';
import { simulatePricing } from '@/lib/analytics';
import type { PropertyProviderSnapshot } from '@/lib/property-provider-service';
import { ProviderReadiness } from './provider-readiness';

type Entry<T> = { sourceId: string; fixture: boolean; observedAt: string; expiresAt: string } & T;
type ProviderStatus = PropertyProviderSnapshot & { fixtureAddress?: string };
type Reply = ProviderStatus & {
  result?: { action?: string; cached?: boolean; pending?: boolean; data?: ProviderResult<unknown>; cma?: CmaRecord };
};
const money = (n?: number) =>
  n === undefined
    ? 'Not supplied'
    : new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(n);
const when = (s?: string) => (s ? new Date(s).toLocaleDateString('en-US', { timeZone: 'UTC' }) : 'Not supplied');
async function api<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(
    url,
    body === undefined
      ? {}
      : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
  );
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data.error === 'string' ? data.error : data.error?.message || 'Property research is unavailable.',
    );
  return data;
}

export function PropertyResearchView({
  workspace,
  user,
  onWorkspace,
  onContext,
}: {
  workspace: Workspace;
  user: Actor;
  onWorkspace: (value: Workspace) => void;
  onContext?: (cmaId: string) => void;
}) {
  const [info, setInfo] = useState<ProviderStatus | null>(null),
    [fixture, setFixture] = useState(true);
  const [address, setAddress] = useState('4821 Example Ridge Road, Arlington, VA 22207'),
    [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [warnings, setWarnings] = useState<string[]>([]);
  const [savedId, setSavedId] = useState(''),
    [askingPrice, setAskingPrice] = useState(0),
    [omitCondition, setOmitCondition] = useState(false),
    [monthlyTrend, setMonthlyTrend] = useState(0);
  const [answer, setAnswer] = useState<AssistantResponse | null>(null),
    [question, setQuestion] = useState(
      'Explain the recorded sales, comparable exclusions, valuation assumptions and missing evidence.',
    );
  const [nextOffset, setNextOffset] = useState<number | undefined>(undefined);
  const [maxAgeDays, setMaxAgeDays] = useState(180),
    [maxDistanceMiles, setMaxDistanceMiles] = useState(3);
  useEffect(() => {
    let active = true;
    api<ProviderStatus>('/api/providers/property')
      .then(d => {
        if (active) {
          setInfo(d);
          if (d.fixtureAddress) setAddress(d.fixtureAddress);
        }
      })
      .catch(e => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, []);
  const records = info?.records.filter(r => r.fixture === fixture) || [];
  const selected = records.find(r => r.record.id === selectedId) || records[0];
  const record = selected?.record;
  useEffect(() => {
    const existing = workspace.cmas.findLast(
      cma =>
        cma.providerContext &&
        cma.result.inputSnapshot?.subject.address === record?.address.formatted &&
        cma.name.startsWith('SYNTHETIC DEMO') === fixture,
    );
    setSavedId(existing?.id || '');
    if (existing) {
      setAskingPrice(existing.result.estimate);
      setMaxAgeDays(existing.result.assumptions.maxAgeDays);
      setMaxDistanceMiles(existing.result.assumptions.maxDistanceMiles);
      setMonthlyTrend(existing.result.assumptions.monthlyTrend);
    }
  }, [record?.id, fixture, workspace.cmas]);
  const listings = info?.listings.filter(r => r.fixture === fixture) || [];
  const valuation = info?.valuations
    .filter(
      r =>
        r.fixture === fixture &&
        record &&
        (r.valuation.subject?.id === record.id || r.valuation.subject?.address.formatted === record.address.formatted),
    )
    .at(-1)?.valuation;
  const market = info?.markets
    .filter(r => r.fixture === fixture && r.market.zipCode === record?.address.zipCode)
    .at(-1)?.market;
  const saved = workspace.cmas.find(c => c.id === savedId);
  const scenario = saved
    ? simulatePricing(saved.result, askingPrice || saved.result.estimate, {
        commissionPercent: 2.5,
        closingPercent: 1,
        concessions: 0,
      })
    : null;
  useEffect(() => {
    onContext?.(savedId);
  }, [savedId]);
  const disabled = busy || user.role === 'viewer';
  const unavailable = (use: 'research' | 'valuation' | 'market') =>
    disabled ||
    (!fixture &&
      (!info?.readiness.configurationReady ||
        !info.readiness.permissions.find(permission => permission.use === use)?.allowed));

  async function post(action: string, query: Record<string, unknown>, extra: Record<string, unknown> = {}) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const body = action === 'saveCma' ? { action, fixture, ...extra } : { action, query, fixture };
      const d = await api<Reply>('/api/providers/property', body);
      setInfo(d);
      setWarnings(d.result?.data?.warnings || []);
      if (action === 'getProperty') {
        const found = d.result?.data?.data as ProviderProperty | null | undefined;
        if (found?.id) setSelectedId(found.id);
        else
          setWarnings(w => [
            ...w,
            'No record found for the requested address. Prior stored evidence, if shown, is not a match to this lookup.',
          ]);
      }
      if (action === 'searchProperties') setNextOffset(d.result?.data?.page?.nextOffset);
      if (d.result?.cma) {
        setSavedId(d.result.cma.id);
        setAskingPrice(d.result.cma.result.estimate);
        const fresh = await api<{ workspace: Workspace }>('/api/workspace');
        onWorkspace(fresh.workspace);
      }
      setNotice(
        d.result?.pending
          ? 'An equivalent request is already in progress. Refresh stored evidence after it completes.'
          : d.result?.cached
            ? 'Authorized stored evidence reused. No additional provider request.'
            : fixture
              ? 'Synthetic provider fixture processed. No RentCast network request.'
              : 'Provider response stored with its source and retrieval time.',
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function searchSales(offset = 0) {
    if (!record) return;
    void post('searchProperties', {
      ...(record.location
        ? { latitude: record.location.latitude, longitude: record.location.longitude, radius: 3 }
        : { address: record.address.formatted, radius: 3 }),
      saleDateRange: 180,
      limit: 25,
      offset,
      includeTotalCount: true,
    });
  }
  async function ask() {
    setBusy(true);
    setError('');
    try {
      const response = await api<AssistantResponse>('/api/assistant', {
        message: question,
        context: { page: 'properties', cmaId: savedId || undefined },
      });
      setAnswer(response);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="provider-research">
      <div className="page-heading">
        <div>
          <span className="eyebrow">NATIONAL PROPERTY RESEARCH</span>
          <h1>One address. Evidence you can inspect.</h1>
          <p>RentCast records, listing context, an independent CMA and transparent pricing scenarios.</p>
        </div>
      </div>
      <div className={`provider-mode-banner ${fixture ? 'fixture' : ''}`}>
        <Database size={21} />
        <div>
          <strong>{fixture ? 'SYNTHETIC RENTCAST-SHAPED FIXTURES' : 'RENTCAST · AUTHORIZED PROVIDER DATA'}</strong>
          <p>
            {fixture
              ? 'Fictional properties and responses exercise the real adapter and workflows. They are not live RentCast results.'
              : 'Licensed national property data. This is not Bright MLS, an MLS-complete feed, or an inspected appraisal.'}
          </p>
        </div>
      </div>
      {error && (
        <div className="error-box" role="alert">
          {error}
        </div>
      )}
      {notice && (
        <div className="intelligence-notice" role="status">
          <CheckCircle2 size={18} />
          <p>{notice}</p>
        </div>
      )}
      <section className="panel provider-search-panel">
        <form
          onSubmit={e => {
            e.preventDefault();
            setSelectedId('');
            setSavedId('');
            setAnswer(null);
            void post('getProperty', { address });
          }}
        >
          <label>
            Data environment
            <select
              aria-label="Data environment"
              value={fixture ? 'fixture' : 'live'}
              disabled={busy}
              onChange={e => {
                const nextFixture = e.target.value === 'fixture';
                setFixture(nextFixture);
                if (nextFixture) setAddress('4821 Example Ridge Road, Arlington, VA 22207');
                else if (address === '4821 Example Ridge Road, Arlington, VA 22207') setAddress('');
                setSavedId('');
                setAnswer(null);
                setSelectedId('');
                setWarnings([]);
                setNotice('');
                setError('');
              }}
            >
              <option value="fixture">Clearly labeled synthetic fixtures · no API spend</option>
              <option value="live">Authorized live RentCast · explicit API requests</option>
            </select>
          </label>
          <label>
            US property address
            <input
              value={address}
              onChange={e => setAddress(e.target.value)}
              disabled={busy}
              required
              minLength={10}
              maxLength={250}
              placeholder="Street, City, State, ZIP"
              autoComplete="street-address"
            />
          </label>
          <button className="button primary" disabled={unavailable('research')}>
            {busy ? <LoaderCircle className="spin" size={16} /> : <Search size={16} />}Retrieve property record
          </button>
        </form>
        <p className="fine">
          Only an explicit request can fetch new data. Every uncached page or valuation can consume a provider request.
          Owner/contact details are discarded by the adapter.
        </p>
        {!info?.configured && (
          <p className="fine">
            Live provider is not configured. Server-side credentials, reviewed terms, entitlements and budget controls
            are required.
          </p>
        )}
        {!fixture && info?.configured && !info.enabled && (
          <p className="fine" role="status">
            Live requests are not enabled yet. Finish provider activation and workspace access setup; no API request has
            been made by changing this selector.
          </p>
        )}
      </section>
      {!fixture && info && <ProviderReadiness info={info} />}
      {warnings.length > 0 && (
        <ul className="caution-list">
          {warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
      {records.length > 0 && (
        <div className="provider-record-selector">
          <label>
            Stored property evidence
            <select
              aria-label="Stored property evidence"
              value={record?.id || ''}
              onChange={e => {
                setSelectedId(e.target.value);
                setSavedId('');
                setAnswer(null);
              }}
            >
              {records.map(r => (
                <option value={r.record.id} key={r.record.id}>
                  {r.record.address.formatted}
                </option>
              ))}
            </select>
          </label>
          <span className="badge">
            {records.length} authorized records · {fixture ? 'fictional' : 'provider-supplied'}
          </span>
        </div>
      )}
      {record && (
        <>
          <div className="settings-grid section-space">
            <section className="panel">
              <div className="panel-heading">
                <div>
                  <span className="eyebrow">PROPERTY RECORD</span>
                  <h2>{record.address.formatted}</h2>
                </div>
                <MapPin size={20} />
              </div>
              <div className="record-facts">
                {[
                  ['Bedrooms', record.facts.bedrooms],
                  ['Bathrooms', record.facts.bathrooms],
                  [
                    'Living area',
                    record.facts.squareFootage === undefined ? undefined : `${record.facts.squareFootage} sf`,
                  ],
                  ['Year built', record.facts.yearBuilt],
                ].map(([k, v]) => (
                  <div key={String(k)}>
                    <span>{k}</span>
                    <strong>{v ?? 'Not supplied'}</strong>
                  </div>
                ))}
              </div>
              <p className="fine">
                {record.location
                  ? `${record.location.latitude.toFixed(5)}, ${record.location.longitude.toFixed(5)}`
                  : 'Coordinates not supplied'}{' '}
                · Parcel {record.assessorId || 'not supplied'}
              </p>
              <h3>Recorded sale history</h3>
              {record.sales.length ? (
                <ol className="timeline">
                  {record.sales.map((sale, i) => (
                    <li key={i}>
                      <span className="timeline-dot" />
                      <div>
                        <strong>{money(sale.price)}</strong>
                        <small>
                          {when(sale.date)} · {sale.kind} · {sale.sourceField}
                        </small>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="body-note">
                  No recorded sale history supplied. An inactive listing does not establish a closing or sale price.
                </p>
              )}
              <h3>Assessments & property taxes</h3>
              <AssessmentTable record={record} />
            </section>
            <section className="panel">
              <span className="eyebrow">QUALITY & PROVENANCE</span>
              <h2>Separate what is known from what is missing.</h2>
              <dl className="offer-facts">
                <div>
                  <dt>Provider</dt>
                  <dd>{fixture ? 'Synthetic RentCast fixture' : record.providerId}</dd>
                </div>
                <div>
                  <dt>Retrieved / stored</dt>
                  <dd>{when(selected?.observedAt)}</dd>
                </div>
                <div>
                  <dt>Access expires</dt>
                  <dd>{when(selected?.expiresAt)}</dd>
                </div>
                <div>
                  <dt>Condition</dt>
                  <dd>Not inspected or supplied</dd>
                </div>
                <div>
                  <dt>Record identity</dt>
                  <dd>Provider ID and address; parcel match requires review</dd>
                </div>
                <div>
                  <dt>Recorded-sale candidates</dt>
                  <dd>
                    {
                      records.filter(r => r.record.id !== record.id && r.record.sales.some(s => s.price !== undefined))
                        .length
                    }
                  </dd>
                </div>
              </dl>
              <p className="body-note">
                {['bedrooms', 'bathrooms', 'squareFootage'].filter(
                  k => record.facts[k as keyof typeof record.facts] === undefined,
                ).length
                  ? 'Structural facts are incomplete; valuation may be unavailable.'
                  : 'Basic structural fields supplied. Verify condition, upgrades, concessions and representativeness before relying on a CMA.'}
              </p>
              <p className="fine">
                Missing fields: {selected?.quality.missingFields.join(', ') || 'None among checked basic fields'}.
                Conflicting observations:{' '}
                {selected?.quality.conflictingFields.join(', ') || 'None detected among cached records'}. Full property
                records take precedence over AVM subject stubs; conflicts require review.
              </p>
              <p className="fine">
                Retrieval time is not the observation date of every fact. Sale dates identify recorded events; listing
                observation dates and ZIP market updates remain separate. Non-disclosure states and local gaps can limit
                sale prices.
              </p>
              <div className="provider-actions">
                <button className="button" disabled={unavailable('research')} onClick={() => searchSales()}>
                  <Search size={15} />
                  Find recent recorded sales
                </button>
                <button
                  className="button"
                  disabled={unavailable('research')}
                  onClick={() =>
                    void post('getSaleListings', { address: record.address.formatted, status: 'Active', limit: 25 })
                  }
                >
                  Retrieve active listing context
                </button>
                <button
                  className="button"
                  disabled={unavailable('research')}
                  onClick={() =>
                    void post('getSaleListings', { address: record.address.formatted, status: 'Inactive', limit: 25 })
                  }
                >
                  Retrieve inactive listing context
                </button>
                <button
                  className="button"
                  disabled={unavailable('valuation')}
                  onClick={() => void post('getValuation', { address: record.address.formatted, compCount: 5 })}
                >
                  Retrieve RentCast valuation benchmark
                </button>
                <button
                  className="button"
                  disabled={unavailable('valuation')}
                  onClick={() => void post('getComparables', { address: record.address.formatted, compCount: 5 })}
                >
                  Retrieve provider listing comparables
                </button>
                {record.address.zipCode && (
                  <button
                    className="button"
                    disabled={unavailable('market')}
                    onClick={() =>
                      void post('getMarketStatistics', { zipCode: record.address.zipCode, historyRange: 12 })
                    }
                  >
                    Retrieve ZIP market statistics
                  </button>
                )}
                {nextOffset !== undefined && (
                  <button className="button" disabled={unavailable('research')} onClick={() => searchSales(nextOffset)}>
                    Request next recorded-sale page
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </section>
          </div>
          <section className="panel section-space">
            <div className="panel-heading">
              <div>
                <span className="eyebrow">SAME ASCENT VALUATION ENGINE</span>
                <h2>Build an independent recorded-sale CMA</h2>
              </div>
              <ShieldCheck size={21} />
            </div>
            <p className="body-note">
              Only property-record sales with a closing date and positive recorded price can enter this calculation.
              Provider-selected listing comparables and AVM estimates are benchmarks. They cannot substitute for closed
              sales.
            </p>
            <div className="form-grid">
              <label>
                Maximum comparable sale age (days)
                <input
                  type="number"
                  min="1"
                  max="1825"
                  value={maxAgeDays}
                  onChange={e => setMaxAgeDays(Number(e.target.value))}
                />
              </label>
              <label>
                Maximum comparable distance (miles)
                <input
                  type="number"
                  min="0.1"
                  max="100"
                  step="0.1"
                  value={maxDistanceMiles}
                  onChange={e => setMaxDistanceMiles(Number(e.target.value))}
                />
              </label>
              <label>
                Explicit monthly price trend
                <input
                  type="number"
                  min="-0.1"
                  max="0.1"
                  step="0.001"
                  value={monthlyTrend}
                  onChange={e => setMonthlyTrend(Number(e.target.value))}
                />
              </label>
              <label className="check-label">
                <input type="checkbox" checked={omitCondition} onChange={e => setOmitCondition(e.target.checked)} />I
                acknowledge condition is unknown and explicitly omit its adjustment.
              </label>
            </div>
            <button
              className="button primary"
              disabled={unavailable('valuation') || !omitCondition || records.length < 2}
              onClick={() =>
                void post(
                  'saveCma',
                  {},
                  {
                    subjectId: record.id,
                    comparableIds: records.filter(r => r.record.id !== record.id).map(r => r.record.id),
                    omitUnobservedCondition: true,
                    assumptions: { monthlyTrend, maxAgeDays, maxDistanceMiles },
                  },
                )
              }
            >
              <BookOpen size={16} />
              Calculate & preserve independent CMA
            </button>
            <p className="fine">
              Distance, age, size and structural adjustments are explicit analyst assumptions. If evidence is
              insufficient the calculation is refused; values are not filled with guesses.
            </p>
            {saved && (
              <div className="provider-cma-result">
                <p className="fine">
                  {fixture ? 'Fictional practice analysis date' : 'Analysis date'}: {when(saved.result.asOf)}
                </p>
                <div className="metrics-grid">
                  <article className="metric">
                    <span>Ascent deterministic estimate</span>
                    <strong>{money(saved.result.estimate)}</strong>
                    <small>{saved.result.comps.length} eligible recorded sales</small>
                  </article>
                  <article className="metric">
                    <span>Ascent empirical range</span>
                    <strong>
                      {money(saved.result.low)}–{money(saved.result.high)}
                    </strong>
                    <small>Adjusted sale dispersion · not calibrated confidence</small>
                  </article>
                  <article className="metric">
                    <span>RentCast reference benchmark</span>
                    <strong>{money(valuation?.estimate)}</strong>
                    <small>Provider AVM · distinct methodology</small>
                  </article>
                </div>
                <h3>Inspect the admitted sales</h3>
                <div className="table-scroll" tabIndex={0}>
                  <table>
                    <thead>
                      <tr>
                        <th>Comparable</th>
                        <th>Distance / sale age</th>
                        <th>Adjustment</th>
                        <th>Adjusted sale / weight</th>
                      </tr>
                    </thead>
                    <tbody>
                      {saved.result.comps.map(comp => (
                        <tr key={comp.propertyId}>
                          <td>
                            {saved.result.inputSnapshot?.candidates.find(c => c.id === comp.propertyId)?.address ||
                              comp.propertyId}
                            <details>
                              <summary>Explain each adjustment</summary>
                              {comp.adjustments.map(a => (
                                <p key={a.factor}>
                                  {a.explanation} = {money(a.amount)}
                                </p>
                              ))}
                            </details>
                          </td>
                          <td>
                            {comp.distanceMiles.toFixed(2)} miles<small>{comp.ageDays.toFixed(0)} days</small>
                          </td>
                          <td>{money(comp.netAdjustment)}</td>
                          <td>
                            {money(comp.adjustedPrice)}
                            <small>{(comp.weight * 100).toFixed(1)}%</small>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <details>
                  <summary>Excluded evidence & uncertainty</summary>
                  {saved.result.excluded.map((e, i) => (
                    <p key={i}>
                      {e.propertyId}: {e.reason}
                    </p>
                  ))}
                  {saved.result.warnings.map((w, i) => (
                    <p key={i}>{w}</p>
                  ))}
                </details>
                <div className="section-space">
                  <label>
                    Hypothetical sale price
                    <input
                      aria-label="Provider pricing scenario"
                      type="number"
                      min="1"
                      step="1000"
                      value={askingPrice}
                      onChange={e => setAskingPrice(Number(e.target.value))}
                    />
                  </label>
                  <p>
                    Illustrative proceeds before mortgage payoff: <strong>{money(scenario?.estimatedNet)}</strong>
                  </p>
                  <p className="fine">
                    Assumes a sale at the entered price, 2.5% negotiable commission and 1% other costs. This is
                    arithmetic, not a sale forecast. {scenario?.position}
                  </p>
                </div>
                <a className="button" href={`/api/report?cmaId=${saved.id}`} target="_blank" rel="noreferrer">
                  <Download size={16} />
                  Export evidence-grounded CMA report
                </a>
              </div>
            )}
          </section>
        </>
      )}
      {valuation && (
        <section className="panel section-space">
          <span className="eyebrow">PROVIDER ESTIMATE · NOT GROUND TRUTH</span>
          <h2>RentCast reference: {money(valuation.estimate)}</h2>
          <p>
            Provider range {money(valuation.rangeLow)}–{money(valuation.rangeHigh)}. Its interval claim has not been
            independently calibrated by Ascent.
          </p>
          <p className="fine">
            Differences between this AVM and the independent CMA may reflect different data, methods and assumptions. A
            difference alone is not an accuracy measurement.
          </p>
        </section>
      )}
      {listings.length > 0 && (
        <section className="panel section-space">
          <h2>Listing comparables & competing inventory</h2>
          <p className="body-note">
            These are asking prices, including inactive listings. They are not confirmed transaction amounts.
          </p>
          <div className="table-scroll" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Asking price / status</th>
                  <th>Provider similarity</th>
                  <th>Listing chronology</th>
                </tr>
              </thead>
              <tbody>
                {listings.map((e, i) => (
                  <tr key={`${e.listing.id}-${i}`}>
                    <td>{e.listing.address.formatted}</td>
                    <td>
                      {money(e.listing.askingPrice)}
                      <small>{e.listing.status || 'Status missing'}</small>
                    </td>
                    <td>
                      {'correlation' in e.listing && typeof e.listing.correlation === 'number'
                        ? `${(e.listing.correlation * 100).toFixed(1)}% provider similarity`
                        : 'Not supplied'}
                    </td>
                    <td>
                      Listed {when(e.listing.listedAt)}
                      <small>Last seen {when(e.listing.lastSeenAt)}</small>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {market && <MarketEvidence market={market} fixture={fixture} />}
      <div className="settings-grid section-space">
        <section className="panel">
          <h2>Ask about the evidence</h2>
          <p className="body-note">
            This retrieves stored authorized evidence. It does not make a RentCast call. Real provider records remain
            outside external AI until terms and privacy are explicitly reviewed.
          </p>
          <form
            onSubmit={e => {
              e.preventDefault();
              void ask();
            }}
          >
            <label>
              Question about this research
              <textarea value={question} onChange={e => setQuestion(e.target.value)} required maxLength={4000} />
            </label>
            <button className="button" disabled={busy || !savedId}>
              <Sparkles size={16} />
              Explain saved research
            </button>
          </form>
          {answer && (
            <div className="provider-answer">
              <span className="badge">{answer.mode === 'model' ? 'Model synthesis' : 'Evidence retrieval'}</span>
              <AnswerAnatomy response={answer} />
              {answer.citations.map((c, i) => (
                <p className="fine" key={i}>
                  <strong>{c.label}</strong> · {c.detail}
                </p>
              ))}
            </div>
          )}
        </section>
        <section className="panel">
          <h2>Provider controls & observed health</h2>
          <p className="fine">
            Counts cover this application. Activity using the same key elsewhere is not observable here. No key or query
            text appears in these operational summaries.
          </p>
          <details>
            <summary>Request budget & usage</summary>
            <pre className="cost-config" tabIndex={0}>
              {JSON.stringify({ budget: info?.budget, usage: info?.usage }, null, 2)}
            </pre>
          </details>
          <details>
            <summary>Health from explicit requests</summary>
            <pre className="cost-config" tabIndex={0}>
              {JSON.stringify(info?.health || { status: 'not-measured' }, null, 2)}
            </pre>
          </details>
          <details>
            <summary>Reviewed contract policy</summary>
            <pre className="cost-config" tabIndex={0}>
              {JSON.stringify(info?.policy || { status: 'not-configured' }, null, 2)}
            </pre>
          </details>
          <p className="fine">
            Bright MLS, MLS Grid and REdistribute can implement the same provider interface; no access to those services
            is implied.
          </p>
        </section>
      </div>
    </div>
  );
}

function AssessmentTable({ record }: { record: ProviderProperty }) {
  const data = record as ProviderProperty & {
    assessments?: { year: number; value?: number; land?: number; improvements?: number }[];
    taxes?: { year: number; total?: number }[];
  };
  if (!data.assessments?.length && !data.taxes?.length)
    return (
      <p className="body-note">
        No assessment or tax history supplied. Assessed value is never substituted for sale price.
      </p>
    );
  return (
    <div className="table-scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th>Year</th>
            <th>Assessed value</th>
            <th>Annual property tax</th>
          </tr>
        </thead>
        <tbody>
          {[...new Set([...(data.assessments || []).map(a => a.year), ...(data.taxes || []).map(t => t.year)])]
            .sort((a, b) => b - a)
            .map(year => (
              <tr key={year}>
                <td>{year}</td>
                <td>{money(data.assessments?.find(a => a.year === year)?.value)}</td>
                <td>{money(data.taxes?.find(t => t.year === year)?.total)}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </div>
  );
}
function MarketEvidence({ market, fixture }: { market: ProviderMarketStatistics; fixture: boolean }) {
  return (
    <section className="panel section-space">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">ZIP AGGREGATE · {fixture ? 'SYNTHETIC FIXTURE' : 'RENTCAST'}</span>
          <h2>ZIP {market.zipCode}: listing market context</h2>
        </div>
        <span className="badge">Updated {when(market.lastUpdatedAt)}</span>
      </div>
      <p className="body-note">
        These statistics describe sale listings across this ZIP, not closed-sale prices or neighborhood-level
        conditions. Gaps remain missing; no interpolation is presented as observation.
      </p>
      <div className="metrics-grid">
        <article className="metric">
          <span>Median asking price</span>
          <strong>{money(market.current?.medianAskingPrice)}</strong>
        </article>
        <article className="metric">
          <span>Listing count</span>
          <strong>{market.current?.totalListings ?? 'Not supplied'}</strong>
        </article>
        <article className="metric">
          <span>Median days on market</span>
          <strong>{market.current?.medianDaysOnMarket ?? 'Not supplied'}</strong>
        </article>
      </div>
      <div className="table-scroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th>Period</th>
              <th>Median asking price</th>
              <th>Listings</th>
              <th>Median DOM</th>
            </tr>
          </thead>
          <tbody>
            {market.history.map((p, i) => (
              <tr key={i}>
                <td>{when(p.date)}</td>
                <td>{money(p.medianAskingPrice)}</td>
                <td>{p.totalListings ?? 'Missing'}</td>
                <td>{p.medianDaysOnMarket ?? 'Missing'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
