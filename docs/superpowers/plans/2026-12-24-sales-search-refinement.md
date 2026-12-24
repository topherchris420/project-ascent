# Sales search refinement: implementation plan

**Goal:** Make the `/sales` filters tappable and replace dead ends with counted alternatives.

**Architecture:** `src/lib/sales-refine.ts` (pure) turns filters into a query and derives every option.
`market-search-data.ts` supplies places and counts. `sales/page.tsx` renders links.

**Spec:** `docs/superpowers/specs/2026-12-24-sales-search-refinement-design.md`

## Review focus

- Maryland returns when the room filter goes; a mixed DC and Maryland question keeps both.
- "Sold for" bands do not double-count a boundary price ($500,000 belongs to one band).
- The first month of a relative window is partial; its link must keep the same count.
- Out-of-coverage questions (Virginia) offer nothing rather than unrelated sales.
- A chosen group containing every result offers no link to itself.

## Tasks

- [x] `parseSalesQuery` returns `askedMarkets`; `filterChips` labels each read-back line with its kind.
- [x] `sales-refine.ts` with unit tests: `salesQueryText`, `refineSearch`, `suggestSearches`, `groupQuery`.
- [x] Snapshot tests: every group link and suggestion reproduces its stated count on the real records.
- [x] Page and styles, with browser tests on phone and desktop, including accessibility checks.
- [x] Notes in `docs/remaining-work.md`; draft pull request.
