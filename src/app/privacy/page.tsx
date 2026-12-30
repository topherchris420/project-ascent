import Link from 'next/link';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { pageMetadata } from '@/lib/page-metadata';

export const metadata = pageMetadata({
  title: 'Privacy',
  description:
    'What Ascent keeps and where: work done without an account stays in your browser, there is no tracking, and an account stores only what its features need.',
  path: '/privacy',
});

/** Every statement here describes the code. tests/privacy-page.test.ts fails when browser storage or scripts change. */
const WITHOUT_ACCOUNT: readonly [string, string][] = [
  [
    'Your work stays in your browser',
    'Saved homes, your changes to an analysis, offers you compare and homes you watch are kept in this browser, unencrypted. Ascent does not receive or back them up. Anyone who uses this browser may see them, and clearing site data removes them.',
  ],
  [
    'The server gets what it needs to answer',
    'That is the address you type, the sales you search for and the home you open. Ascent answers and does not save them. A pricing report also sends your changes, costs and mortgage payoff, because the report is made from them.',
  ],
  [
    'No tracking',
    'There is no advertising, no analytics and no script from another company. The only cookie keeps you signed in, and it is set only when you sign in or open a workspace.',
  ],
  [
    'Ascent asks public agencies for you',
    'When you check a home against live records, Ascent’s server asks the government source about that home. Your browser does not contact the agency.',
  ],
];

const WITH_ACCOUNT: readonly [string, string][] = [
  [
    'Sign-in details',
    'Your name, email address and a one-way hash of your password. A sign-in lasts up to 7 days. A two-step verification secret is encrypted.',
  ],
  [
    'What you put in your workspace',
    'Clients, properties, offers, deadlines and other records are stored in Ascent’s database. Uploaded documents are encrypted before they are stored.',
  ],
  [
    'Transaction rooms',
    'People you invite see only the sections you chose. Room documents expire after 730 days unless the owner sets another period, and are deleted the next time the room is opened. A log records who did what.',
  ],
  [
    'Outside services',
    'Password-reset messages go through an email provider. Three other services are off unless Ascent’s operator turns them on: an AI model for the assistant, extra property research and card payments. Each would receive what its feature needs. No AI is used in any figure.',
  ],
];

const LIMITS: readonly string[] = [
  'The company that hosts Ascent can record ordinary request details, such as your network address, the time and the page address. A search or a report’s settings are part of that address.',
  'To stop abuse, Ascent counts recent requests by account or network address.',
  'A shared link holds only the page and the home or search it shows, never your changes or finances. A file you download and send cannot be called back.',
  'You can remove a saved home, a watch or a transaction room yourself. Ascent does not yet have a button that deletes a whole account.',
];

export default function PrivacyPage() {
  return (
    <div className="studio-page">
      <a className="skip-link" href="#privacy-main">
        Skip to the privacy page
      </a>
      <SiteHeader label="Privacy" />
      <main id="privacy-main" className="public-main">
        <span className="public-eyebrow">Privacy</span>
        <h1 className="public-title">
          What Ascent keeps. <span>And where.</span>
        </h1>
        <p className="public-lede">
          You can look up homes, search sales and save decisions without an account. This page describes what the
          software does today. It is not a contract or legal advice.
        </p>

        <section className="public-section" aria-labelledby="privacy-without">
          <h2 id="privacy-without">Without an account</h2>
          <ul className="public-grid">
            {WITHOUT_ACCOUNT.map(([title, body]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="public-section" aria-labelledby="privacy-with">
          <h2 id="privacy-with">If you create an account</h2>
          <ul className="public-grid">
            {WITH_ACCOUNT.map(([title, body]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="public-section" aria-labelledby="privacy-limits">
          <h2 id="privacy-limits">What else to know</h2>
          <ul className="public-list plain">
            {LIMITS.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p>
            Back up or remove what this browser holds in <Link href="/home">My Home</Link>. Ascent is open source, so
            anyone can{' '}
            <a href="https://github.com/topherchris420/project-ascent">check these statements against the code</a>.
          </p>
        </section>
      </main>
      <SiteFooter share />
    </div>
  );
}
