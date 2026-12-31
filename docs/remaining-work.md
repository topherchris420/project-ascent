> October 18 follow-up: [current production-readiness checkpoint](production-readiness.md). Maryland v2 and DC condo results are now published separately; both fail acceptance and keep calibrated ranges disabled. The original Maryland failure below is preserved.

# Remaining work and production gates

## December 29: town pages, shorter home results and sharing

Delivered. No estimate, dataset, fingerprint or published study changed. ([Design](superpowers/specs/2026-12-29-homeowner-reach-design.md))

- **Sales by town and ZIP code** at `/sales/places`: 40 Maryland towns and 85 ZIP codes, each with at least 30 recorded sales in the 12 months before its newest sale. Every figure is the one the same search on `/sales` shows. `sales-places.ts`, `tests/sales-places.test.ts`.
- **Shorter home results.** A chosen home opens with its value, how far to trust it, the three sales that count most and three next steps. The rest is in six closed sections. A closed 390 px page is about 5.5 screens; it was about 33. A link into a section opens it, and printing includes closed sections. `/demo` and `/demo/study/*` keep the full layout because they belong to a registered study.
- **Sharing.** Every page has its own title and preview. A home's preview shows its address, never a price, and is kept out of search engines. The Share button keeps only the public parts of an address.
- **Faster first Maryland search.** Search and single-home reads no longer parse the whole table. On the development machine the first search went from 2.4 seconds to about 0.26, and memory from about 850 MB to under 280 MB. Later searches take longer than before, up to about 0.2 seconds for a broad term.
- **Phone.** Ascent has the icons a phone needs to install it, fonts are cached for a week, and My Home no longer shifts while it loads (0.28 to 0).
- **Trust.** `/privacy`, a public problem form, `CONTRIBUTING.md` and `SECURITY.md`.

Still open:

- **Terms of use.** A plain-language draft is at `/terms` (December 31), linked from every footer, with credit and license links for each enabled public source. It was not written or reviewed by a lawyer, and it names no governing law. The owner should have it reviewed before relying on it.
- **Private vulnerability reports.** `SECURITY.md` points to GitHub's private form, which the owner must turn on in the repository's security settings.
- **Hosting plan.** The [deployment notes](vercel-hobby.md) describe Vercel Hobby, which is for personal, non-commercial use. Check the plan and its limits before inviting many people.
- **Account deletion.** [Self-service deletion](account-deletion.md) is off by default. Review migration 006, workspace holds, retention and restore reconciliation before enabling it.
- **Shared home links** are answered by the server instead of a prebuilt file: about 0.3 to 0.5 seconds on a cold start in local tests, 0.02 after that.
- **Comprehension** of the shorter page is unmeasured.

## December 24: tappable sales-search filters

Delivered on `/sales`: each filter in the read-back can be removed, the time window and price can be changed in one tap, and breakdown rows open the sales they counted. A search with fewer than 5 matches offers up to three changes that find more, each with its count. "3 bedroom houses in Bethesda" previously ended at zero because Maryland records have no room counts; it now offers the same search for homes of every size. Every option is a plain link holding an English question that the parser reads back to exactly the intended filters. `sales-refine.ts`, `tests/sales-refine.test.ts`.

Still open: DC neighborhood names, which the records do not contain, and townhouse versus detached filtering.

## October 30: free homeowner tools for searching sales, buyer programs and closing taxes

Delivered, all free and without an account:

- **Recorded-sales search** at `/sales`. A plain-English question ("3 bedroom houses in Silver Spring under $700k last 6 months") is read back as filters before any result. Words it cannot search (basements, schools, views, active listings, rentals) are listed as not searched, never guessed. Results: count, median and quartile prices, price per square foot, breakdowns by market, price band, bedrooms, month and ZIP (medians hidden for groups under 5 sales), and all matching sales in pages of 50, with links to individual homes. Maryland records have no room counts, so room filters exclude Maryland and say so. Maryland sales under $50,000 are left out, the same floor comparable selection uses. Each search URL pins the dataset used by its results and pagination. See the [refresh runbook](public-data-network.md#recorded-sales-search-releases) for source coverage and activation.
- **Homebuyer program screener** at `/programs`. Ten DC, Montgomery and Prince George's programs (DC HPAP, DC Open Doors, DC EAHP, Maryland Mortgage Program, Montgomery's Homeownership Assistance Fund, HOC, MPDU, and Prince George's Pathway, Equity and Workforce programs). Each rule is shown as met, not met or unknown, with the administrator's page and the date it was checked (October 30, 2026). Nothing is saved or sent. `homebuyer-programs.ts`, `tests/homebuyer-programs.test.ts`.
- **Transfer and recordation taxes and seller-credit limits** in Compare Offers. Details are in [the Homeowner OS](homeowner-os.md#offer-lab-arithmetic).
- **Plainer pages.** The pricing pages and the Home Decision Brief no longer lead with checksums, "held-out", "arm's-length", "CAMA" or "SDAT/MDP". Reference IDs remain in "References for reproducing this brief". A visitor who never signed in no longer triggers a 401 from `/api/auth/me`. Market Watch checkboxes sit beside their labels.

Still open:

- **Mortgage rates.** The terms of Freddie Mac's PMMS do not clearly allow redisplay, so Ascent links to it and shows no rate. The owner should decide before any rate is displayed.
- **Unconfirmed program limits.** The Prince George's Pathway price cap and Montgomery HOC's current income limits were not published in a form Ascent could confirm. Those rules show as "ask the administrator".
- **Annual changes.** DC sets first-time buyer recordation limits each October 1; the FY2027 Form ROD 11 (revised October 2026: $794,000 price ceiling, income limits effective October 1, 2026) is reflected in Offer Lab's note. Prince George's County Code §10-187 could not be read directly; its rates come from the county's Finance Affidavit instructions and the Maryland DLS table.
- **Comprehension** of the new pages is unmeasured.

## October 22 (continued): the Homeowner OS

Delivered: the [Homeowner OS](homeowner-os.md) at `/home/{market}/{parcel}`, with six areas:

- My Property, with the Property Evidence Timeline
- Market Watch, with the opt-in Property Watchtower
- Compare Offers (the Offer Lab)
- My Decisions
- the owner-controlled Transaction Room, with least-privilege invitations
- Share With My Agent, with a local agent packet

It also adds a [refreshable public-data network](public-data-network.md) with permission records, a dated ingestion record with data-quality metrics (`npm run sources:refresh`), and a disabled, permission-aware MLS Bridge. No estimate, snapshot, fingerprint or published result changed.

With the owner's approval, migrations 004 and 005 were applied to the hosted database on October 22, 2026, and the runtime role was granted their eight tables. Migration 004 had been merged on October 18 but never applied, and the app refuses PostgreSQL requests until its tables exist; production `/api/health` returned 503 until then and has returned 200 since.

Still open:

- **Email watch alerts** need an account-based server-side watch, an email provider and recorded consent. Notifications are in-app only.
- **Prince George's permits** need a stated open license. **Northern Virginia** needs the drafted county permissions to be sent and answered.
- **MLS listings** need a written IDX, VOW or data-license agreement through a participating broker.
- **Comprehension of the OS** is unmeasured. It is not part of the registered study, which has no participants yet.
- **Refreshed records in an estimate** need a new registered protocol and an untouched holdout.

## October 22: a replication kit, a runnable comprehension study and better property records

Delivered. The parts that need people are ready, but no person has taken part yet:

- **Independent replication.** A [brief for an outside quantitative researcher](independent-replication.md): a ten-question methodology rubric, four levels of replication, a method specification and data dictionary written for reimplementation, `npm run replicate` (evidence checks, dataset fingerprints and an exact standard-library Python re-derivation of every published figure; `--full` re-runs every study's valuations), and a signed record format (`ascent-replication-record-1`, Ed25519) that `--check` verifies and the accuracy page shows unedited. The Python re-derivation reproduced all six reports exactly, digests and bootstrap intervals included. **No researcher has been engaged and no record exists.**
- **Homeowner comprehension.** The [usability protocol](usability-protocol.md) is registered (`ascent-usability-brief-1`, digest `sha256-5ae60b44…`) with nine tasks; fixed study pages at `/demo/study/{value,abstention,finance}` that never read or write device storage; a screener, consent form, facilitator guide, SUS, scoring sheet and generated answer key; and `npm run usability:analyze` with Wilson intervals ([study kit](usability/README.md)). Browser pre-flight checks pass on all three pages. **No participant has completed a session and there are no results.**
- **Property records.** The brief now shows [assessor facts, building permits since 2016 (DC and Montgomery County), condominium building facts and snapshot freshness](property-data.md). None of them reaches the estimate; the engine and every calculation hash are unchanged.

Still open, in priority order:

- **Recruit and run.** An outside researcher for the replication brief, and 12–16 homeowners for the comprehension study, including at least two screen-reader or magnification users and at least half on phones. Both need people, not code. Until they report, Ascent claims neither independent replication nor homeowner comprehension.
- **A registered study of the new facts.** Effective year built, permitted work after the last remodel and structure type are the plausible remedy for Maryland's price-related bias and DC's unrecorded renovations. Using them in the model needs a new protocol and an untouched holdout first.
- **Facts no public source records.** Interior condition, condominium dues, reserves and special assessments. Prince George's permits need a stated open license.
- **Authorized fresher sales.** On October 22 the live sources already held 31 DC house sales and 7 condo sales beyond the snapshots, and no Maryland sales. Folding them in changes the validated fingerprints and needs a new registered protocol. A live listing or sales feed needs a license none of the current sources grants.
- The prospective holdout, verdict-policy revision and rising-market trend items from October 21 remain as listed below.

## October 21: Home Decision Brief, financial depth and an external validation

Delivered: the [Home Decision Brief](home-decision-brief.md) in every studio, exact financial sensitivity and break-evens, the brief in the Evidence Passport and report, Ask Ascent value and evidence answers with references, and an [external Maryland validation](valuation-validation.md#external-maryland-validation-four-counties-protocol-ascent-valuation-validation-maryland-external-1) registered before its data was downloaded. It failed acceptance; its supplement supports the verdict policy.

Still open, in priority order:

- **Comprehension.** The [usability protocol](usability-protocol.md) has not been run. No claim about how well homeowners understand the brief is possible until it has, with its results published.
- **A prospective holdout for the served markets.** The registration, data-lock and supplement tooling now exists. A study of DC and Montgomery / Prince George's sales recorded after the current snapshots, registered before they exist, is the strongest next test of the shipped settings and the verdict policy.
- **Maryland vertical equity.** The external diagnostic points to sale prices varying for reasons the records lack, not to compressed estimates. Better characteristics (interior condition, recent permits) are the plausible fix, not a recalibration. No authorized source for them is configured.
- **Verdict policy revision.** The outlier check fired on 31% of stated values without separating accuracy. Any change needs its own registration and an untouched holdout; the external results cannot be used to tune it.
- **Trend in rising markets.** The external fit's monthly trend (+1.1%) was double Maryland v2's and coincided with a 3% median over-valuation. Test this as a registered hypothesis, not a retune.
- **Independent replication.** No third-party attestation exists for any report, including the external one.

## October 18: Maryland, Virginia permission drafts and DC condos

- `/maryland` adds 462,347 searchable Montgomery and Prince George’s homes from public-domain state data, with unavailable rooms omitted and a published pooled accuracy result, including every miss. [Details](maryland-public-records.md). Separate county validation is still required before calibrated county ranges.
- `/dc/condos` adds 51,340 unit addresses and 8,470 qualified transfers. Condition is missing and its adjustment disabled. Condo accuracy is unmeasured; house calibration is not reused. [Details](dc-condominiums.md).
- Virginia remains unavailable. [Four written requests](data-permissions/virginia-requests.md) are drafted for Fairfax GIS, Fairfax Tax Administration, Arlington and Loudoun. They are unsent; the maintainer sends them and records the precise permission before import or publication.

## October 17 continuation II: real DC homes and validated accuracy

- **Validated accuracy merged** after review (PR #6): DC and King County backtests reproduce byte for byte; the scorecard now discloses that DC's 10.0% median error is the DC-calibrated settings (defaults: 16.3%).
- **Real DC homes**: `/dc` prices any of 92,142 single-family District parcels from CC BY 4.0 public records with the validated settings and the calibrated range when unmodified ([details](dc-public-records.md)). Maryland and the unvalidated condo studio were added October 18; remaining work is Virginia permission, county/condo validation, MLS history and deliberate snapshot refresh with re-validation.

## October 17 continuation: decision drivers, seller plan and labeled answers

Added on top of the Pricing Studio slice: the one-axis range chart linked to the comparable inspector, ranked input sensitivity, the seller plan with reduction-versus-credit arithmetic and search-threshold notes, subject-condition and user-entered practice sales, four task sections in the workspace Pricing Studio, labeled Ask Ascent answers, the landing page's own decision-loop framing, and a fix for an unread sign-in response that held a browser request open. See [implementation and limits](pricing-studio.md) and the [product experience audit](competitive-scorecard.md).

External dependencies that remain with the owner:

- **Hosted accounts.** Configured and redeployed on October 17 with production-only secrets; the demo workflow passes on the live site ([results](verification-results.md#october-17-2026-hosted-production-configuration)). Database acceptance against the production database passed 6/6 with cleanup. Still to do: one manual registration and password sign-in through the deployed pages, and moving local development and tests to a separate database or branch. The Hobby plan permits personal, non-commercial use only.
- **Unmerged parallel work.** The remote branch `claude/exciting-lamport-3153iy` adds valuation backtests on public DC and King County sales and an accuracy scorecard. It is not on `master` and also edits the landing page and workspace; merging it requires reconciling those files and reviewing its accuracy claims before they appear in the product.
- **Licensed history.** Asking-position outcomes (days on market or under-contract rates by distance above estimate), permits, assessor condition grades and mortgage-rate context require licensed or public-record sources that are not configured.

## October 17 delivery checkpoint

The complete account-free Pricing Studio, comparable inspector, sensitivity analysis, arithmetic decision comparison, selected-price report and task-preserving navigation are implemented; see [the delivered slice](pricing-studio.md). The [product experience audit](competitive-scorecard.md) summarizes Ascent's capabilities and remaining validation work. Existing client, offer, transaction, provider and inference workflows are preserved.

The Vercel UI inspection found **no project environment variables** and a **Hobby** team. The connected environment API returned a scope-level 403; the official CLI had no credentials. No secrets were transferred and no subscription, source rights or spending caps were changed. Commercial release needs an appropriately authorized commercial hosting plan, deployment secret configuration, redeployment and actual hosted authentication/tenant/report acceptance. The local optimized sample is testable without those prerequisites. This does not turn previously completed local PostgreSQL acceptance into deployed acceptance.

New data adapters, complete DMV inventory, verified title/permit/tax coverage, email recovery/MFA, production jobs and the existing legal/provider/privacy operational gates below remain open. This release does not claim all requested phases are complete. The new exclusion-rationale editor is a practice feature; broader licensed-note permissions need a deliberate server-side model before extending it.

This is a prioritization of actual gaps in the delivered local application, not a claim that every requested production system is finished. The complete synthetic professional workflow is usable locally; live-data deployment and commercial operation require the work below. See [capability-matrix.md](capability-matrix.md) for the code/test basis and [verification results](verification-results.md) for the final executed checks.

## Before broader licensed deployment or production client records

1. **Complete PostgreSQL operational acceptance.** A dedicated Neon PostgreSQL 18/PostGIS database is provisioned with all three migrations, a restricted non-owner runtime role, pooled verified TLS and forced tenant policies. Hosted acceptance now verifies registration, real cross-tenant workspace/document denial, pool context reset, concurrent edits, spatial queries, encrypted files and reproducible CMA/report persistence; browser registration is confirmed in PostgreSQL. Continue exhaustive tenant-route, team-invitation, billing-event and API-key isolation/expiry/revocation testing, upgrade migration acceptance, load/capacity checks, backup/restore and encryption-key recovery drills. Vercel environment setup and deployed acceptance remain pending. [Connection scope and results](postgres-connection.md).

2. **Validate and operationalize source-use enforcement before live enablement.** Central read/export scoping now applies source/grant/expiry/revocation/retention rules to workspace data and derived paths, with focused local tests. Verify all of these paths against the actual provider contract and deployed role: workspace JSON, canonical records, properties, CMA inputs/snapshots, graph, alerts, reports/JSON, documents, Enterprise API and assistant context. Preserve audit records without exposing forbidden content. Physically purge data when retention requires deletion, including copies and backups according to the contract. Retaining history does not itself create permission to display/export expired licensed facts.

3. **Extend scoped contracts and real provider acceptance.** The bounded RentCast local workflow is verified; obtain additional MLS/provider credentials and permitted-use agreements for named jurisdictions; verify fields/metadata, attribution, retention, reporting and AI restrictions. Keep live ingestion disabled until allowed-host policy and authorization paths pass integration tests. The bounded canonical adapter's first page is not a complete market. Implement incremental cursors, full eligible pagination, deletions/status reconciliation, rate limits, retry/backoff, idempotent checkpoints and coverage accounting before making regional market completeness claims. Legacy standalone import must not bypass the canonical permission model.

4. **Validate model privacy and semantic correctness before professional reliance.** Licensed-source model blocking and default known-value PII redaction are implemented and tested locally. A global data-sharing switch is not proof a source permits AI use; keep restricted sources blocked until an expressly approved source-specific policy exists. Test all model/tool contexts against client/buyer/contact information, free text, source restrictions and prompt injection. Known-value redaction does not guarantee unknown names or misspellings are removed. Keep deterministic evidence mode available. Complete Groq 20B/120B paths now pass synthetic live smoke, but qualitative and count errors escaped validators; see [the quality review](ai-evaluation-review.md). Establish an independent grounding rate, field-to-value agreement and expert acceptance before quality claims. Privacy controls require deployment-specific validation.

5. **Operate trustworthy identity and professional eligibility.** Add email verification, secure password recovery, MFA for privileged users, safe account recovery, session/device controls and administrative credential rotation. Owner-level license review currently does not verify every invited agent. Add per-member eligibility and provider membership checks where agreements require them. Configure trusted reviewer credentials, evidence collection/review procedure, restriction handling, expiry/reverification and revocation operations; no real board or ARELLO feed has been exercised.

6. **Validate historical reporting in production.** Reports now use frozen subject/comparable inputs and source export scoping; local tests cover survival after current records are removed. Validate snapshot completeness, escaped output, source export rights and accurate synthetic/live labeling on actual licensed records. Reproducibility checksums identify calculations; they are not cryptographic proof of an unmodified record. Retest reports after changing/deleting current source facts and after revocation, under both HTML and JSON formats.

7. **Complete privacy operations.** Retention settings, expired-document purge, permission-filtered JSON/CSV portability and bounded import rollback are implemented. Operator-assisted subject access and deletion, legal-hold policy and sensitive-data lifecycle remain. Define backups, audit retention, legal holds and jurisdictional obligations with the operator.

## Before paid or unattended production operation

8. **Exercise real Stripe sandbox lifecycle with the configured API/version.** Test checkout, customer portal, subscription metadata, annual/monthly prices, cancellation, upgrades/downgrades, webhook retries/order/dedupe, failed payments, refunds/taxes and support recovery. Current tests use signed synthetic events and mock HTTP only. Configure paid plan labels/terms/price IDs intentionally; avoid committing a final tariff based on the hypothetical economics document.

9. **Make usage units and money unambiguous.** One assisted question may involve several provider tool rounds. Distinguish workflow reservations, underlying provider calls and input/output tokens in quotas and copy. Reconcile actual provider usage/costs, model/service-tier rates, retries and cross-month work. Separate estimates from provider invoices and customer charges; account for feed licenses, verification, email, storage, backups, support and payment/billing fees. Stress-test fully used free allowances and hard spend limits.

10. **Add production job reliability and observability.** Current scheduled market route evaluates stored evidence serially; it is not a reliable distributed refresh pipeline. Add job ownership/leases, durable retries/dead letters, per-source freshness checks, alert deduplication across retries, delivery tracking, operational dashboards, failure budgets and incident response. Test tenant scale and request duration against deployed limits. Configure notification delivery only with explicit recipient authorization and reviewed content.

11. **Build operational audit assurances.** The current hash-linked application audit is useful but not append-only external storage. Add restricted append access, signed/external anchors or immutable retention as warranted, review access logs, and validate incident reconstruction. Conduct dependency/security review, penetration testing and role-matrix tests on the deployed system. No external security certification or SLA is implied by local tests.

The bounded Enterprise API slice is implemented and locally tested: two read scopes, tenant-bound expiring/revocable keys, SHA-256-only storage, active Enterprise/use gate, current issuing-owner membership, rate/query quotas and current source export scoping. Cancellation blocks use but preserves owner cleanup. Remaining enterprise integration work is production RLS/rotation/recovery testing, partner onboarding, operational monitoring, contractual permitted use and any future fine-grained resource scopes. No write API, SSO or unrestricted national-data feed is provided.

## Functional depth

12. **Licensed property intelligence:** verified parcel history, jurisdiction-specific assessor/permit/transfers, source-date fields, listing-chain true DOM, concessions, off-market transfer interpretation, conflicts and incomplete records. Add authenticated real-source research flows and complete geospatial/map integration; the current map is an intentionally labeled coordinate schematic.

13. **Validate each market before claiming accuracy there.** [Valuation validation](valuation-validation.md) covers DC (2,254-sale holdout, Oct 2025 – Sep 2026; 9 of 9 pre-registered criteria met, three narrowly) and King County, WA (2015; 5 of 9). The pooled Maryland result is now published. Next: separate county and condo validation; authorized Virginia recorded sales; at least one external Ed25519 attestation; and a fresh DC holdout once the next year of sales is recorded, because three DC passes sit inside their sampling error. Address the regressivity both markets show (DC homes over $1.5M under-valued by 5.8%) with model features or price-band calibration, then score that change on a holdout that has never been used.

14. **Advanced CMA evidence:** professionally justified local adjustment models, richer property types/amenities/condition rubrics, manual-comp workflows, previous-sale treatment, rental/cost cross-checks, comp search expansion rationale and missingness. Preserve the distinction between valuation, asking strategy and professional premium. Avoid double counting correlated features. Current range is an observed adjusted-comp envelope, not a calibrated confidence interval.

15. **Client intelligence:** phones/roles, follow-up dates/tasks, saved searches with structured bed/bath/sqft/type/geography criteria, relevance/near-match engine, shown-property status tracking and source-backed outreach reasons. Structured bed/bath/living-area/state/ZIP/status criteria, explainable stored-inventory matches, deduplicated in-app alerts, saved homes and complete/reopen follow-up tasks are implemented and tested. Phone, role, a lost stage and a stage/role pipeline are now implemented. Remaining: property-type handling where known, genuinely refreshed licensed inventory and notification delivery.

16. **Market monitoring:** licensed ZIP/price-band series, complete competing/pending/failed inventory and a mortgage-rate source. Weekly showing/feedback check-ins with rule-of-thumb signals and a user-entered rate sensitivity table are implemented; their thresholds are not fitted to outcomes. Current alert logic detects certain stored changes; it does not establish the causal reason a listing has not sold.

17. **Offers and transactions:** actual contractual contingency lengths, lender/proof-of-funds checks, closing flexibility, accepted-offer state machine, verified relative-date semantics and broker-reviewed forms. Text/PDF proposals now retain source-page references, exact matched text, separate named anchors, unresolved issues and reviewed corrections; weekday arithmetic works in both directions. Numeric, written and ISO dates remain unapproved until reviewed. Remaining: OCR for scanned files, professionally validated contract semantics, holiday/extension calendars, PDF glyph coordinates, decoder isolation and malware/content review, calendar integration, notifications and e-signatures. Character/page/output limits are not a hard CPU or memory sandbox for malicious PDFs. Approval records a workspace review; it never sends a legal communication or executes a contract. [Implemented scope and limits](contract-deadlines.md).

18. **Contextual assistant depth:** consistent selected-region/page context, richer authorized retrieval, explicit missing/conflicting/stale evidence handling, report drafts and human-reviewed communications. Run a human-adjudicated factual grounding benchmark and model-failure evaluation before claiming improved intelligence. Citation membership alone is not semantic entailment. No autonomous price change, client message, offer acceptance or document execution should be introduced without a separate explicit approval model.

19. **Reports and complete decision exploration:** the report now has a strategy-first layout, seller net sheet, adjustment waterfalls and a presentation view; remaining are branded templates, accessible paginated PDFs, full snapshot/source history and deterministic rendering checks. The graph includes node search/type filters, 24-node paging and bounded focused neighborhoods. Remaining: complete high-degree neighborhood exploration, richer temporal queries and source/version comparisons.

20. **Mobile and accessibility:** keep responsive browser workflows and keyboard navigation; add full screen-reader/focus/zoom/reflow tests across forms, error states, dialogs, assistant, graph and maps. Automated axe tests cover specific states and cannot certify full WCAG conformance. Resolve/retest any page-by-page scan findings and preserve current screenshots as dated artifacts. There is no native iOS/Android app or offline synchronization.

## Preserve verifiable claims


21. **Evaluate with lawful, frozen cohorts.** Gather licensed outcomes only after recommendations are frozen; predefine time-based holdouts, geography/price/property strata, missing and unsold cases, selected forecast per property or clustered analysis, paired baseline and uncertainty. Current MAE/MAPE/RMSE/coverage outputs are evaluation infrastructure, not learning or accuracy improvement. Add model fitting/adaptation only after the evaluation design can distinguish improvement from selection bias and market shifts.


## Delivery boundary

The repository contains Ascent source, local persistence, synthetic fixtures, migrations, APIs, tests, UI, deployment configuration and measured validation evidence. It has not obtained national MLS rights or production-wide provider approvals, sent real client communications, completed a real transaction, verified a real professional, settled a real payment or demonstrated market accuracy superiority. The owner authorized source publication to the private [topherchris420/project-ascent](https://github.com/topherchris420/project-ascent) repository. Local environment files, databases, private access credentials and licensed raw records are excluded; production deployment remains a separate step. The Hobby-compatible profile and setup checks are documented in [vercel-hobby.md](vercel-hobby.md); a real hosted PostgreSQL configuration and deployment acceptance remain required.

## Continuations III–V checkpoint

Domain rules, layered triage, Academy/support queues, authorized CSV migration/rollback, aggregate opt-in metrics, stable feature variations, Groq routing/budgets and the four-endpoint RentCast adapter are implemented. See competitive-advantage-validation.md, professional-portability.md, ai-architecture.md and rentcast-integration.md. These close portions of the earlier roadmap but do not establish licensed coverage or expert-reviewed correctness. RentCast ordinary tests use invented fixtures/mocked HTTP. The owner has activated the API subscription, and seven actual requests verified the four-endpoint private local workflow across DMV and San Antonio. A 365-day assumption was necessary for sufficient DMV sales, with a wide resulting range. Production rights and licensed-data external inference remain separate gates. Live Groq attempts and executed checks are recorded separately in verification-results.md.
