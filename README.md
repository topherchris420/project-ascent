<div align="center">

# ascent.

**See the evidence behind a home's value.**

Ascent is a free, open-source home decision studio for buyers, homeowners and sellers in **Washington, DC, Montgomery County and Prince George's County, Maryland**.

Search recorded sales, inspect the reasoning behind an estimate, and explore the financial consequences of selling, staying or buying another home. The decision remains yours.

**[Try the demo](https://project-ascent-theta.vercel.app/demo)** · [Search recorded sales](https://project-ascent-theta.vercel.app/sales) · [Find a home](https://project-ascent-theta.vercel.app/#find-home) · [Read the validation studies](#published-accuracy-including-failures)

No account, payment card or professional license required for public tools.

<a href="https://project-ascent-theta.vercel.app/demo"><img src="evidence/ascent-home-decision-brief-1440.png" width="880" alt="Archived Home Decision Brief with a fictional practice estimate, its comparable-sale range, calculation and assumption labels, and a visible caution about unusual sales."></a>

<sub>Home Decision Brief · October 21, 2026 browser verification capture. Fictional practice records, not a market valuation. [Verification record](docs/verification-results.md#october-21-2026--home-decision-brief-financial-depth-and-external-validation).</sub>

</div>

---

## A clearer way to make a home decision

A price without an explanation is not enough. Ascent keeps four things separate: **recorded facts, your assumptions, computed figures and unknowns.** It shows which sales support a number, how assumptions affect it, and when there is too little evidence to state a value.

### Start with the question you're asking

These are five distinct ways into the studio. Each opens a real tool or evidence record rather than a product promise.

- **What have homes actually sold for?** [Search recorded sales](https://project-ascent-theta.vercel.app/sales). Ask in plain English and inspect the actual filters, source dates and transactions.
- **Could I qualify for buyer assistance?** [Explore ten published programs](https://project-ascent-theta.vercel.app/programs). See which rules appear met, unmet or unknown. Screening is not approval.
- **What does the evidence say about my home?** [Find a covered property](https://project-ascent-theta.vercel.app/#find-home) and read its Home Decision Brief, or [practice with a fictional home](https://project-ascent-theta.vercel.app/demo) before making a real decision.
- **What if I sell, stay, rent or refinance?** [Open My Home](https://project-ascent-theta.vercel.app/home). Compare scenarios, offers and closing costs, then keep a private record.
- **How well has the method performed?** [Read the accuracy studies](https://project-ascent-theta.vercel.app/accuracy), including failed acceptance criteria and unresolved questions.

### New in the repository · December 29, 2026

These changes require a deployment of the updated revision.

- **Sales by town and ZIP code.** 40 Maryland towns and 85 ZIP codes each have a page with the median price, sales by price and month, the newest sales and what the records cannot show. A place needs at least 30 recorded sales in 12 months.
- **A shorter home page.** The value, how far to trust it, the sales that count most and what to do next come first. The full analysis is unchanged and sits below in six sections that open on request.
- **Links worth sharing.** A shared home link names the address and never shows a price. Sharing leaves out your changes and finances.
- **Privacy in plain words.** `/privacy` says what Ascent keeps and where. A test fails if browser storage changes without it.
- **Terms in plain words.** `/terms` says Ascent is a decision aid, not professional advice, offered without warranty, and credits each public source with its license. It is a draft that has not been reviewed by a lawyer.

[Implementation notes](docs/remaining-work.md#december-29-town-pages-shorter-home-results-and-sharing)

### December 24, 2026

**Refine a search without starting over.** The current repository adds controls to remove individual filters, change the time window or price with one tap, and open the sales behind a breakdown row where that link can reproduce the group. These changes require a deployment of the updated revision.

Try the search [“3 bedroom houses in Bethesda”](https://project-ascent-theta.vercel.app/sales?dataset=original&q=3+bedroom+houses+in+Bethesda). Maryland records do not contain bedroom counts. Rather than inventing them, Ascent can offer a search of homes of every size. When a query returns fewer than five sales, it can offer up to three explicit refinements that find more sales, each with its matching count. These are alternatives you choose, not silently broadened results.

The repository includes a [December 11 recorded-sales release](docs/public-data-network.md#recorded-sales-search-releases) with 402 added DC house sales (through December 3), 196 DC condo sales (through December 2), and 1,450 Maryland sales (through November 18). Every search pins a dataset release; the new sales **do not change the frozen valuation datasets or estimates**. DC neighborhood names and townhouse-versus-detached filters remain open work.

[Implementation notes](docs/remaining-work.md#december-24-tappable-sales-search-filters) · [Search refinement logic](src/lib/sales-refine.ts) · [Regression tests](tests/sales-refine.test.ts)

### Browse by market

| Market | Public studio | Evidence boundary |
| --- | --- | --- |
| Washington, DC houses and rowhouses | [DC studio](https://project-ascent-theta.vercel.app/dc) | Separately validated house configuration, with eligibility and release gates |
| Washington, DC condominiums | [Condo studio](https://project-ascent-theta.vercel.app/dc/condos) | Unit-level evidence; condo validation failed overall |
| Montgomery and Prince George's counties, Maryland | [Maryland studio](https://project-ascent-theta.vercel.app/maryland) | Revised model still fails a price-related bias criterion |

The mobile reading-position navigator and compact sale results keep the price and date in view ([PR #19](https://github.com/topherchris420/project-ascent/pull/19)); the public pages share a consistent visual system ([PR #18](https://github.com/topherchris420/project-ascent/pull/18)).

**Coverage matters:** Ascent is not an appraisal, live MLS feed or lending decision. Public tools cover supported DC and Maryland markets; see [limits that matter](#limits-that-matter).

**Jump to:** [Capabilities](#what-ascent-actually-does) · [Evidence flow](#how-the-evidence-flows) · [Validation](#published-accuracy-including-failures) · [Privacy](#privacy-and-ownership) · [Free commitment](#free-is-part-of-the-design) · [Run locally](#run-it-locally) · [Contribute](#contribute-to-the-evidence)

## What Ascent actually does

| Capability | What you can investigate | Important boundary |
| --- | --- | --- |
| **Recorded-sales search** | Natural-language filters over DC and Maryland recorded sales; counts, distributions and linked property pages | These are recorded transactions, **not live homes for sale**; unsupported filters are disclosed |
| **Homebuyer program screener** | Compare entered details with 10 DC and Maryland assistance programs; each published rule marked met, unmet or unknown | Screening is not approval; funding, lender and administrator requirements must be verified |
| **Home Decision Brief** | Seven plain-language answers about value, supporting sales, reliability, freshness, missing facts, choices, sensitivities and next steps | If evidence is inadequate, the answer is **Not stated**, not a made-up figure |
| **Explainable pricing** | Closed comparable sales, adjustments, weights, exclusions, source records, price and condition sensitivity | Adjusted-sale ranges are **not** automatically calibrated confidence intervals |
| **Homeowner Workbench** | Six ownership choices, cash flow, debt, equity, cash requirements and break-even points | User-supplied inputs; **illustrative, pre-tax arithmetic**, not forecasts |
| **Property Evidence Passport** | Save versions of evidence, assumptions, decisions and calculations; compare changes and export JSON or printable HTML | Private copies require care; browser storage is not encrypted or synced |
| **Ask Ascent** | Ask questions grounded in the brief's figures, calculations and source references | **AI does not set a home's price**; external model synthesis is gated |
| **Offer Lab and closing costs** | Compare up to six offers, seller proceeds or buyer cash to close, deadlines, transfer/recordation taxes and seller-credit limits | Tax estimates and loan assumptions need professional confirmation; no offer ranking or closing prediction |
| **Homeowner OS** | Property timeline, public-record watch, offer comparisons, decisions, transaction planning and selective agent sharing | Public functions are account-free; private transaction-room services require configured accounts |

### Research before you commit

The [sales search](https://project-ascent-theta.vercel.app/sales) uses versioned, provenance-checked public records. The original snapshot contains **118,868 transactions** through **October 7, 2026** in DC and **September 24, 2026** in Maryland. The search page shows the latest sale dates and publisher metadata for the selected release, including independently versioned refreshes. Search refreshes are not valuation refreshes. It reads each search back as explicit filters and says which requests the data cannot answer, such as interior renovations, schools or active listings.

The [buyer program screener](https://project-ascent-theta.vercel.app/programs) checks **10 published programs** across DC, Montgomery County and Prince George's County. It shows which requirements appear satisfied, unsatisfied or unknown, with administrator links. It does not submit applications, store answers or promise eligibility. Each program shows when its rules were checked. The Prince George’s programs were refreshed **November 28, 2026** using the county’s [program pages](https://www.princegeorgescountymd.gov/business/redevelopment-authority/first-time-home-buyer-assistance-programs/pathway-to-purchase) and [FY27 income table](https://www.princegeorgescountymd.gov/sites/default/files/media-document/AMI%20Limits%20-%20FY%2027.pdf). Verify current terms and funding with the administrator.

**[Search sales](https://project-ascent-theta.vercel.app/sales)** · **[Explore buyer assistance](https://project-ascent-theta.vercel.app/programs)** · [Current implementation notes](docs/remaining-work.md#october-30-free-homeowner-tools-for-searching-sales-buyer-programs-and-closing-taxes)

<a href="https://project-ascent-theta.vercel.app/media/the-block-has-receipts.mp4"><img src="public/media/the-block-has-receipts.jpg" width="640" alt="Play The Block Has Receipts, a 29-second Project Ascent film"></a>

**[Watch The Block Has Receipts](https://project-ascent-theta.vercel.app/media/the-block-has-receipts.mp4)** · [Download MP4](public/media/the-block-has-receipts.mp4?raw=true)

One question, 934 recorded sales. [Reproduce the Silver Spring search](https://project-ascent-theta.vercel.app/sales?dataset=original&q=Houses+in+Silver+Spring+between+%24500k+and+%24750k) from the film: houses priced $500,000–$750,000, September 25, 2025 through September 24, 2026, on the original dataset. The recorded median is $625,000 ([release notes](docs/public-data-network.md#recorded-sales-search-releases)).

Also watch [More Than a Number](docs/media/more-than-a-number.mp4), a 58-second film featuring a fictional home.

### Make a number explain itself

A comparable is not simply a dot on a map. See which recorded sales qualified, what differs from the subject property, the explicit adjustments made, the weight each sale receives, and why a sale was excluded. Change a condition assumption, remove a questionable comparable with a reason, or examine another asking price. The calculation changes visibly; it is not replaced by an opaque AI opinion.

The **Home Decision Brief** puts conclusions before technical tables, but never hides their foundations. It separates **recorded fact**, **your assumption**, **computed figure**, and **unknown**. With fewer than three eligible recorded sales, or where release checks withhold a result, it declines to state a value. Additional public property facts, including permitted work and record freshness, are contextual information and do not silently alter the price model.

[Brief methodology](docs/home-decision-brief.md) · [Pricing design](docs/pricing-studio.md) · [Property data and freshness](docs/property-data.md)

### Follow the financial consequences

<p align="center">
  <a href="https://project-ascent-theta.vercel.app/home"><img src="evidence/ascent-finance-whatif-390.png" width="390" alt="Mobile verification capture of the Ascent financial what-if workbench."></a>
</p>

<sub>Financial what-if on a phone · October 21, 2026 browser verification capture, not a separate financial validation. [Verification record](docs/verification-results.md#october-21-2026--home-decision-brief-financial-depth-and-external-validation).</sub>

The workbench compares six choices **without ranking them**: **sell now**, **continue owning**, **rent out**, **renovate then sell**, **refinance**, or **buy another home while retaining this one**. You supply financing, costs, rent and other inputs. Missing figures remain unknown.

It shows 1-, 3-, 5-, 10- and 20-year calculations, tests one input at a time, and solves five break-even questions: selling versus holding price, property-value change, rent versus sale, zero-cash-flow vacancy and refinance rate versus keeping the current loan. These are calculations **conditional on your assumptions**, not predictions of home appreciation, loan eligibility, buyer behavior or renovation returns.

The choices do not imply equivalent housing outcomes. Taxes, replacement housing, financing availability and other personal circumstances are excluded from the core comparison.

[How the workbench calculates and abstains](docs/homeowner-workbench.md)

### Keep the history, not just the result

A **Property Evidence Passport** preserves the selected and excluded sales, changed inputs, checks, missing facts, report versions and next steps. The **Decision Time Machine** distinguishes changes in recorded comparable evidence from changes in your own assumptions.

Export a privacy-filtered JSON record or standalone HTML report and print it to PDF from your browser. On-demand evidence comparisons are **not** background listing searches or price alerts.

[Evidence history and replay](docs/evidence-and-decision-time-machine.md) · [Backup and restore](docs/homeowner-backups.md)

### A home has a workflow, not just a price

From a covered property's studio or **My Home**, open the **Homeowner OS** at `/home/{market}/{parcel}`.

| Area | Purpose |
| --- | --- |
| **My Property** | Read the brief and a dated property evidence timeline for recorded sales, permits, assessments, tax and flood information |
| **Market Watch** | Opt into browser-local checks of public records and newer nearby sales; checks occur when you use Ascent, not in the background |
| **Compare Offers** | Examine up to six offers, missing terms, cash-to-close or seller proceeds, dates, sensitivities and printable comparisons |
| **My Decisions** | Revisit the six-choice workbench and saved decision versions |
| **Transaction Room** | Manage milestones, deadlines, encrypted server documents, inspection items and notes in a private account workspace |
| **Share With My Agent** | Download a selective packet or use expiring, revocable invitations for chosen room content |

Offer analysis presents financial and term differences, **not a recommended winning offer, legal interpretation or predicted closing probability**. Unknown acceptance dates remain unknown, and conflicting dates are checked before calendar export. An MLS Bridge exists in code but remains **disabled without an agreement**.

[Homeowner OS and feature boundaries](docs/homeowner-os.md) · [Public-data permissions and refresh](docs/public-data-network.md) · [Account-security requirements](docs/account-security.md)

### What works without an account?

| Mode | What you can use | What it requires |
| --- | --- | --- |
| **Public, account-free** | Recorded-sales search, buyer-program screening, supported property studios, fictional demo, evidence explanation, homeowner scenarios and browser-local exports | A browser. No login, payment card or AI key |
| **Browser-local homeowner history** | Save decisions and comparisons on your own device; export or restore private backups | Browser storage and deliberate backups; **not encrypted or synchronized** |
| **Private transaction workspace** | Account-backed documents, deadlines, notes and selective invitations | A properly configured deployment with identity, database, encryption, migrations and security controls |
| **Optional external providers** | Licensed property research or gated model-generated synthesis | Provider permissions, credentials, approved budgets and explicit operator configuration; **not necessary for the public studios** |

A public demo being usable does not mean every account-backed feature is enabled on the hosted service. See the [production-readiness checklist](docs/production-readiness.md) before treating private workflows as production-ready.

## How the evidence flows

```mermaid
flowchart TD
    A["Recorded public sales<br/>and property records"] --> B["Source provenance<br/>and eligibility rules"]
    B --> C["Comparable analysis<br/>and validation gates"]
    C --> D{"Enough support<br/>to state a value?"}
    D -->|Yes| E["Home Decision Brief<br/>value + limitations"]
    D -->|No| F["Not stated<br/>missing evidence explained"]
    E --> G["Homeowner scenarios<br/>your own inputs"]
    F --> G
    G --> H["Evidence Passport<br/>versioned, exportable record"]
```

**The pricing engine and homeowner financial calculations are deterministic.** Explaining evidence and computing a number are separate responsibilities. Records are shown with their provenance and date; uncertainties and failed checks travel with the result rather than disappearing between screens.

**Four labels protect the distinction:**

| Label | Meaning |
| --- | --- |
| **Recorded fact** | A source-backed observation with a record and date |
| **Your assumption** | An editable input such as condition, rent, costs or financing |
| **Computed figure** | A reproducible calculation under stated rules and inputs |
| **Unknown / Not stated** | Missing support, an unresolved dependency or a result withheld by an evidence gate |

Changing an assumption should change the calculation, **not rewrite the recorded fact**. An external AI model may help explain grounded evidence, but it does not set prices or override a withheld value.

[Technical architecture](docs/engineering.md) · [AI architecture and gates](docs/ai-architecture.md)

## Published accuracy, including failures

**Do not mistake a plausible price for a validated price.** Ascent publishes retrospective, reproducible internal tests, including models that did not meet their acceptance criteria.

| Market / test | Held-out sales | Median absolute percentage error | Within ±10% of recorded price | Criteria met |
| --- | ---: | ---: | ---: | --- |
| **DC single-family and rowhouses** | 2,254 | **9.98%** | 50.2% | **9/9**; several narrow passes |
| **Montgomery + Prince George's, revised model** | 2,812 | **9.52%** | 52.0% | **8/9**; price-related bias failed |
| **DC condominiums** | 1,434 | **12.95%** | 41.16% | **4/9**; overall acceptance failed |
| **External Maryland study: four unserved counties** | 19,039 | **12.26%** | 42.49% | **5/9**; overall acceptance failed |

*Published internal holdout results as of October 21, 2026. Median error describes the group tested, **not** the likely error for any particular property. These are not independently certified results, appraisals or guarantees.*

What those numbers **do and do not** mean:

- **DC houses:** Only the unmodified, eligible validated configuration may show a calibrated interval. Custom assumptions or insufficient evidence remove that claim. Several criteria were met narrowly.
- **Maryland:** The revised model used a **different holdout** than the original failed study; the headline change is not a like-for-like improvement comparison. The price-related bias criterion still fails. No calibrated current-home interval is released.
- **DC condos:** Overall acceptance failed, and key building features such as HOA costs, floor, view, parking and amenities are not modeled. No calibrated interval is released.
- **Four-county external test:** The protocol was registered before those additional Maryland data were downloaded. Acceptance failed, so Ascent does not claim coverage there. The registered supplementary study supported both Home Decision Brief verdict-policy hypotheses: withheld cases had 16.8% median error, limited cases 13.1%, and supported cases 9.0%.
- **All studies:** Public records can lag, observed sales can be correlated, and an adjusted comparable-price envelope is not by itself a probability interval. **No independent replication has been completed.**

The [independent replication kit](docs/independent-replication.md) invites outside quantitative researchers to re-derive all published reports, inspect the protocols, evaluate methodological weaknesses and publish findings, including unfavorable ones. The [homeowner comprehension study](docs/usability/README.md) is registered but has **no participants or outcomes yet**.

**[Read the full accuracy report](https://project-ascent-theta.vercel.app/accuracy)** · [Validation methods and historical results](docs/valuation-validation.md) · [Release gates](docs/production-readiness.md)

## Limits that matter

Ascent is **not** an appraisal, brokerage, live MLS feed, tax or legal adviser, or autonomous transaction agent.

- **Geography:** Public address-based pricing covers eligible Washington, DC houses and condos, plus homes in Montgomery and Prince George's counties in Maryland. It is **not nationwide**. Virginia public-record pricing is unavailable pending written source-use permission.
- **Recorded sales are not listings:** The free search shows completed, recorded transactions from dated snapshots, not active, pending or newly listed homes. An MLS agreement is not in place.
- **Program and closing-cost checks are not approvals or quotes:** Program administrators and lenders decide eligibility; tax exemptions, contract allocations and settlement costs require professional verification.
- **What records cannot tell you:** Interior condition, concessions, title, current listings, unpermitted work, condo dues and reserves, and other decision-critical facts may be missing. A recorded permit does not prove work was completed. DC and Montgomery permit data are contextual, not direct price adjustments.
- **When the model declines:** Fewer than three eligible sales, or applicable release-gate failures, cause a **Not stated** value verdict. A withheld estimate stays withheld in the brief, offers, reports and sharing.
- **What a scenario is not:** Seller proceeds and ownership scenarios do not predict market response, timing, appreciation or returns. The app does not rank homeowner choices.
- **Source rights:** Public visibility and this repository's MIT license do **not** authorize redistribution of third-party MLS, vendor or restricted data. External providers need their own credentials, rights and review.

The goal is **inspectable uncertainty**, not manufactured confidence.

[DC coverage](docs/dc-public-records.md) · [Maryland coverage](docs/maryland-public-records.md) · [Condominium limitations](docs/dc-condominiums.md) · [Source and use permissions](docs/public-data-network.md)

## Privacy and ownership

For the public studios, **My Home** stores saved property decisions and additional financial inputs **in your browser**. You can save up to **10 homes and 10 versions per home**, subject to browser limits. This is not encrypted browser storage or cloud synchronization.

- **Back up and restore:** Export a private backup and preview restoration on another device. The backup contains **unencrypted** finances and notes; protect it. Exports made for reference are not automatically restorable backups.
- **Share deliberately:** Privacy-filtered JSON and HTML reports exclude private finances and notes by default. Choose a private export only when you intend to include them. Once a download is shared, it cannot be recalled.
- **Understand device risks:** Clearing browser data can erase local work. Anyone with access to a shared browser profile may access saved data. Export before deleting a home or switching devices.
- **Know the separate boundary:** Optional account-backed transaction rooms use server-side identity, encryption, tenant isolation and deployment requirements. Their security depends on correct production configuration.

[What Ascent stores](https://project-ascent-theta.vercel.app/privacy) · [Terms of use](https://project-ascent-theta.vercel.app/terms) · [Browser storage and calculations](docs/homeowner-workbench.md) · [Backup design](docs/homeowner-backups.md) · [Production account security](docs/account-security.md) · [Account deletion and retention](docs/account-deletion.md)

## Free is part of the design

**Free is a product commitment, not a limited-time beta.** Public recorded-sales research, buyer-program screening, basic comparable analysis, homeowner decision tools, reports, and core client, offer and deadline workflows are committed to staying **free**, without a payment card or subscription. There are no current paid plans or new subscription checkout.

That promise covers Ascent's public and core tools; it does **not** make third-party MLS access, external data licenses, hosting or optional models cost-free. Those providers have independent costs, permissions and quotas. Ascent will not silently charge you when a provider limit is reached, and an open-source license does not guarantee permanent hosted availability.

[Read the free-service promise](https://project-ascent-theta.vercel.app/free)

## Run it locally

[![CI](https://github.com/topherchris420/project-ascent/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/topherchris420/project-ascent/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/License-MIT-24344d.svg)](LICENSE) [![Node.js 24](https://img.shields.io/badge/Node.js-24.x-24344d.svg)](package.json)

**Requirements:** Node.js **24.x** (use **24.15+** for the documented environment-file workflow) and npm. No paid API subscription is required for the public research experience or fictional demo.

```bash
git clone https://github.com/topherchris420/project-ascent.git
cd project-ascent
npm ci
cp .env.example .env.local
npm run dev
```

Open **http://localhost:3040**. For Windows PowerShell, use `Copy-Item .env.example .env.local` in place of `cp`. The development server binds to `127.0.0.1`, so it is local to your machine.

**First checks after installation:**

```bash
npm run typecheck
npm test
npm run validate:valuation -- --check
```

The recorded-sales page can use an independently versioned search release. See the [refresh runbook](docs/public-data-network.md#recorded-sales-search-releases) for permission checks, local review, activation and links that reproduce a specific release.

The bundled DC/Maryland studios, fictional demo and deterministic calculations do **not** need RentCast, Groq or OpenAI keys. Local workspaces use SQLite under the ignored `.data/` directory. A production account workspace requires PostgreSQL, migrations, configured account services and the documented security controls.

**Never commit** `.env.local`, `.data/` or provider credentials. Optional RentCast research and gated Groq/OpenAI integrations require authorized, server-side configuration.

[Engineering setup](docs/engineering.md) · [Provider integration](docs/rentcast-integration.md) · [PostgreSQL](docs/postgres-connection.md) · [Hostinger deployment](docs/hostinger.md) · [Vercel deployment](docs/vercel-hobby.md)

## Verify the work

Ascent uses **Next.js 16, React 19, TypeScript and Node.js 24**. The calculation and data paths are testable without depending on a hosted AI model.

```bash
npm run typecheck
npm test
npm run validate:valuation -- --check
npm run build
npm run test:e2e
npm run replicate -- --quick
```

The browser suite requires Playwright Chromium (`npx playwright install chromium`) or an explicitly configured supported Chrome executable. CI also exercises offline domain and AI checks and a disposable PostgreSQL restore drill. **The existence of a test or workflow is not proof that the latest run passed or that deployment is production-ready.**

| Where to look | What you will find |
| --- | --- |
| `src/app/` and `src/components/` | Next.js routes and homeowner interface |
| `src/lib/` | Pricing, decision logic, provenance, account and data-service boundaries |
| `src/datasets/` and `evidence/` | Bundled research inputs and documented validation evidence |
| `migrations/` | Versioned database changes |
| `tests/` and `scripts/` | Automated checks, data tooling and reproducibility commands |
| `docs/` | Specifications, methods, permissions, threat boundaries and open work |

[Current CI](https://github.com/topherchris420/project-ascent/actions/workflows/ci.yml) · [Verification results](docs/verification-results.md) · [Capability matrix](docs/capability-matrix.md) · [Production-readiness checklist](docs/production-readiness.md)

## Contribute to the evidence

Start with [CONTRIBUTING.md](CONTRIBUTING.md); report security problems through [SECURITY.md](SECURITY.md). Contributions are welcome, especially in homeowner clarity, accessibility, documentation, reliable public-data provenance, permission-aware integrations, deterministic financial modeling and reproducible evaluation.

Two particularly valuable contributions need **independent people**, not another feature:

1. **[Replicate the valuation studies](docs/independent-replication.md).** Reproduce the figures, question the methodology and publish a signed assessment. Unfavorable findings are welcome.
2. **[Participate in or facilitate the homeowner comprehension study](docs/usability/README.md).** Help test whether real homeowners can distinguish estimates, assumptions, missing facts and risks. The study has not yet produced participant results.

Please preserve frozen evaluation records, dataset/source permissions, tenant isolation, privacy defaults and visible abstentions. Improve the model by testing it, not by hiding a failed metric. For substantial changes, open an [issue](https://github.com/topherchris420/project-ascent/issues) to discuss the evidence and expected behavior.

## Documentation map

| Topic | Primary reference |
| --- | --- |
| Product experience and homeowner reasoning | [Home Decision Brief](docs/home-decision-brief.md) · [Homeowner OS](docs/homeowner-os.md) |
| Estimation and historical validation | [Valuation validation](docs/valuation-validation.md) · [Independent replication](docs/independent-replication.md) |
| Property sources, permitted uses and freshness | [Property data](docs/property-data.md) · [Public-data network](docs/public-data-network.md) |
| Financial calculations and local history | [Homeowner Workbench](docs/homeowner-workbench.md) · [Backups](docs/homeowner-backups.md) |
| Engineering and security | [Engineering](docs/engineering.md) · [Account security](docs/account-security.md) |
| Evidence of completion and remaining gaps | [Verification results](docs/verification-results.md) · [Production readiness](docs/production-readiness.md) · [Remaining work](docs/remaining-work.md) |

## License

Released under the **[MIT License](LICENSE)**. You can use, inspect, modify and distribute Ascent's code under its terms. **Third-party datasets, MLS content, API responses and services keep their own licensing, access and redistribution rules.**

---

<div align="center">

### The best real estate decision is one you can explain.

**[Open Ascent](https://project-ascent-theta.vercel.app/)** · **[Search sales](https://project-ascent-theta.vercel.app/sales)** · **[Check buyer programs](https://project-ascent-theta.vercel.app/programs)** · **[Inspect the evidence](https://project-ascent-theta.vercel.app/accuracy)**

<sub>Open source. Evidence first. Your decision remains yours.</sub>

</div>
