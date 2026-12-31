import Link from 'next/link';
import { REPORT_PROBLEM_URL, SiteFooter, SiteHeader } from '@/components/site-chrome';
import { pageMetadata } from '@/lib/page-metadata';
import { PUBLIC_SOURCES } from '@/lib/sources/registry';

export const metadata = pageMetadata({
  title: 'Terms of use',
  description:
    'The terms for using Ascent: a free decision aid, not an appraisal or professional advice, offered as it is, with credit to the public records it is built from.',
  path: '/terms',
});

/**
 * Plain-language terms for the hosted site. Drafted December 30, 2026 and not reviewed by a lawyer; the page says so.
 * tests/terms-page.test.ts checks the footer link, the advice and warranty statements and the source credits.
 */
const TERMS_UPDATED = 'December 31, 2026';

const WHAT_IT_IS: readonly [string, string][] = [
  [
    'A decision aid, not advice',
    'Ascent shows recorded sales, calculations and their limits. It is not an appraisal, and it is not financial, legal, tax, lending or real estate advice. Nobody at Ascent acts as your agent, appraiser, lawyer, lender or adviser.',
  ],
  [
    'Estimates can be wrong',
    'Every figure comes from public records that can be late, incomplete or wrong, and from your own assumptions. The accuracy page shows how far off estimates have been, failed tests included. Check anything important with a licensed professional before you act on it.',
  ],
  [
    'Recorded sales, not listings',
    'Sales are completed, recorded transactions from dated copies of public records. Ascent does not show homes for sale and does not know a home’s condition.',
  ],
  [
    'Program screening, not approval',
    'The buyer-program screener compares your answers with each program’s published rules. Only the program and your lender decide whether you qualify.',
  ],
];

const USING: readonly string[] = [
  'You may use Ascent for yourself, your family, your clients or your research, free of charge.',
  'Do not use it to break the law, and do not use it to discriminate against anyone in housing.',
  'Do not present an Ascent figure as an appraisal or as a licensed professional’s opinion.',
  'Do not try to get into another person’s account or workspace, disrupt the service, get around its limits or send automated requests heavy enough to slow it for others. The code and the study records are open, so you do not need to copy the site to study them.',
];

const ACCOUNTS: readonly string[] = [
  'An account is optional. Keep your password and sign-in codes to yourself. You are responsible for what is done with your account.',
  'What you put in your workspace stays yours. You let Ascent store and process it only to run the features you use, as the privacy page describes.',
  'Upload only documents you have the right to share, and invite only people who should see them.',
  'An account that breaks these terms or puts other people at risk can be suspended or closed.',
  'You can remove saved homes, watches and transaction rooms yourself. Where enabled, Account security lets you permanently delete your account and the rooms you own. A sole owner with no teammates also deletes the workspace. Other people keep their workspaces, rooms and history. Membership, billing or retention holds can prevent deletion. See the privacy page for limits and copies that remain.',
];

const NO_GUARANTEES: readonly string[] = [
  'Ascent is offered as it is, without warranties of any kind, including that it is accurate, complete, available or fit for a particular purpose.',
  'It is run by a small independent lab. It can change, pause or stop at any time, and saved work can be lost. Keep your own copies; My Home can export them.',
  'As far as the law allows, Vers3Dynamics and the people who contribute to Ascent are not responsible for any loss that comes from using Ascent or relying on it. Where the law does not allow these limits, they apply only as far as it does.',
];

/** The enabled sources that ask for credit, each with its license. Disabled sources supply nothing. */
const CREDITED = PUBLIC_SOURCES.filter(source => source.status === 'enabled' && source.attribution);

export default function TermsPage() {
  return (
    <div className="studio-page">
      <a className="skip-link" href="#terms-main">
        Skip to the terms
      </a>
      <SiteHeader label="Terms" />
      <main id="terms-main" className="public-main">
        <span className="public-eyebrow">Terms of use</span>
        <h1 className="public-title">
          Free to use. <span>Yours to decide.</span>
        </h1>
        <p className="public-lede">
          Ascent is a free, open-source project of Vers3Dynamics, an independent research lab. By using it you accept
          these terms. They are written in plain words and have not been reviewed by a lawyer. Updated {TERMS_UPDATED}.
        </p>

        <section className="public-section" aria-labelledby="terms-what">
          <h2 id="terms-what">What Ascent is, and is not</h2>
          <ul className="public-grid">
            {WHAT_IT_IS.map(([title, body]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
          <p>
            <Link href="/accuracy">Read the published accuracy results</Link>, including the tests that failed.
          </p>
        </section>

        <section className="public-section" aria-labelledby="terms-using">
          <h2 id="terms-using">Using Ascent</h2>
          <ul className="public-list plain">
            {USING.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="public-section" aria-labelledby="terms-accounts">
          <h2 id="terms-accounts">If you create an account</h2>
          <ul className="public-list plain">
            {ACCOUNTS.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            <Link href="/privacy">What Ascent keeps and where</Link>.
          </p>
        </section>

        <section className="public-section" aria-labelledby="terms-sources">
          <h2 id="terms-sources">Where the records come from</h2>
          <p>
            Ascent selects fields from these public records, filters them and joins them to addresses and property
            details. It never asks a source for owner names. Each source keeps its own license, and the MIT license that
            covers Ascent’s code does not cover them.
          </p>
          <ul className="public-list plain">
            {CREDITED.map(source => (
              <li key={source.id}>
                <strong>{source.name}</strong>, {source.publisher}. {source.attribution}{' '}
                <a href={source.license.termsUrl}>{source.license.name}</a>
              </li>
            ))}
          </ul>
          <p>
            Buyer-program rules come from each program’s own pages, linked beside every program. Check current terms
            with the program before you rely on them.
          </p>
        </section>

        <section className="public-section" aria-labelledby="terms-warranty">
          <h2 id="terms-warranty">No guarantees</h2>
          <ul className="public-list plain">
            {NO_GUARANTEES.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="public-section" aria-labelledby="terms-code">
          <h2 id="terms-code">The code, changes and questions</h2>
          <ul className="public-list plain">
            <li>
              Ascent’s code is open source under the{' '}
              <a href="https://github.com/topherchris420/project-ascent/blob/master/LICENSE">MIT license</a>, which has
              its own terms. These terms cover the site you are using.
            </li>
            <li>
              When these terms change, the date at the top changes. Using Ascent after a change means you accept it.
            </li>
            <li>
              For questions or problems, <a href={REPORT_PROBLEM_URL}>report a problem</a>. Reports are public, so leave
              out private details. Security problems go through the{' '}
              <a href="https://github.com/topherchris420/project-ascent/blob/master/SECURITY.md">security policy</a>.
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter share />
    </div>
  );
}
