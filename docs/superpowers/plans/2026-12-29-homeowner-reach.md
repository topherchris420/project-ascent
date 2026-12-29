# Homeowner reach: implementation plan

**Goal:** Make Ascent easy to find, share, trust and use on a phone for DC and Maryland homeowners.

**Architecture:** Local pages are static routes over the existing sales search. One metadata helper gives each page its
title, preview and canonical address. The real-home studio gains a short answer and native `<details>` folds. Maryland
search scans the bundled text instead of building an index.

**Spec:** `docs/superpowers/specs/2026-12-29-homeowner-reach-design.md`

**Constraints:** Node 24, no new dependencies, no tracking, no change to any estimate, dataset or published study;
`/demo` and `/demo/study/*` unchanged; copy is plain English.

## Review focus

- A town or ZIP whose question reads back as a different place: it must not get a page.
- A link to a folded section, including `#homeowner-workbench` from My Home on first load, opens the fold.
- Sharing from a page whose address carries an invitation: the private part is dropped.
- A malformed or unknown home in the address: a generic title, no error.
- Maryland addresses with lower-case letters or punctuation ("227a Ashley Ave", "E. Randolph Rd") still match.

## Tasks

- [ ] **1. Maryland search and home load.** `providers/maryland-property-text.ts`: `MarylandPropertyText` with
  `get(parcelId)` (binary search) and `matching(terms)` (scan). `maryland-public-records.ts` uses both; the full parcel
  map stays, built only when a script or test asks. Tests: same results as the reference for every existing query plus
  mixed-case and punctuated addresses; `get` equals the parsed row.
- [ ] **2. Titles, previews and sharing.** `lib/page-metadata.ts`: `pageMetadata({ title, description, path, index? })`.
  `lib/share-url.ts`: `shareableUrl(href)` keeps only `q`, `sort`, `page`, `dataset`, `parcel`. `components/share-button.tsx`.
  Home titles from `lib/home-preview.ts`. Preview images per section. Tests: metadata, share address, browser previews.
- [ ] **3. Local sales pages.** `lib/sales-places.ts`: `MIN_PLACE_SALES = 30`, `salesPlaces()`, `placeReport(slug)`.
  Routes `/sales/places` and `/sales/[place]`; sitemap; links from `/sales`, the homepage and the footer. Tests: every
  page's counts equal the search it links to; unknown places answer 404.
- [ ] **4. Shorter home result.** `components/studio-fold.tsx` and `components/home-answer.tsx`, used only when
  `resultFirst`. Tests: first-screen order, folds, expand control, hash links, length on a phone, accessibility.
- [ ] **5. Trust basics.** `/privacy`, footer and error-page links, issue form, `CONTRIBUTING.md`, `SECURITY.md`.
- [ ] **6. Phone and speed.** 192 and 512 px icons with a maskable one, font caching, My Home layout shift.
- [ ] **7. Notes and verification.** `docs/remaining-work.md`, README; types, unit, browser, build; draft pull request.
