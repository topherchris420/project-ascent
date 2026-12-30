# Homeowner reach: design

**Approved December 29, 2026.** "Mass adoption" here means many more homeowners in DC and in Montgomery and Prince
George's counties, Maryland. Nationwide coverage is a separate project: it needs new data sources and new studies, and
the Maryland method failed its registered test in four other counties.

**Why.** The product works, but little helps it spread. On December 29 every page, including a sales search, previewed
as the homepage; search engines had 10 pages to list; there was no privacy page and no way to report a problem; one DC
home ran to about 33 phone screens; and the first Maryland address search took 6 seconds on a cold server.

## What visitors get

1. **Local sales pages.** One page per ZIP code and Maryland town with at least 30 recorded sales in the 12 months
   shown: median price, middle half, months, newest sales, dates and limits, and an address box. DC houses and condos
   are summarized separately, never as one median. An index lists every place.
2. **Links worth sharing.** Every public page and every sales search has its own title and preview, and a Share button.
   A home's preview shows its address and never an estimate. A shared link never carries the visitor's own entries.
3. **A shorter home result.** Value, reliability, top sales and next steps come first. Everything else stays on the
   page, folded, with one control that opens it all. Links into a folded part open it.
4. **Trust basics.** A privacy page that states what the code does; "Report a problem" in the footer and on the error
   page, opening GitHub; contributor and security guides.
5. **Phone and speed.** Installable icons, a fast first Maryland search, and a My Home page that does not jump.

## Rules

- Estimates, published studies, frozen datasets and the free promise do not change.
- No visitor tracking or third-party script.
- `/demo` and `/demo/study/*` keep their layout: they belong to the registered comprehension study.
- Pages for single homes stay out of search engines; their previews still work.
- Maryland search returns exactly the homes it returned before, in the same order.

## Approaches

- **Extend the current app (chosen).** Local pages are prerendered from the bundled sales release and use the same
  parser and summary as `/sales`, so both always state the same numbers.
- A separate marketing site: easier to restyle, but it would copy figures that could drift from the product.
- Pages rendered on request for any place: covers more places, but thin pages with a handful of sales mislead.

## Left to the owner

Terms of use, a custom domain, the hosting plan (project notes record Vercel Hobby, which is for personal,
non-commercial use), and turning on GitHub private vulnerability reporting.
