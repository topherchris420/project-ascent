# Contributing to Ascent

Thank you for helping homeowners understand their options. Small fixes can go straight to a pull request. For a larger change, open an [issue](https://github.com/topherchris420/project-ascent/issues) first.

## Ways to help without code

- [Report something wrong or confusing](https://github.com/topherchris420/project-ascent/issues/new/choose). Reports are public, so leave out private details.
- [Take part in the homeowner comprehension study](docs/usability/README.md).
- [Check the published accuracy results independently](docs/independent-replication.md).

Security problems go through the [security policy](SECURITY.md), not a public issue.

## Set up

You need Node.js 24.

```bash
npm ci
npm run dev
```

Open `http://localhost:3040`. The public tools need no keys and no account.

## Before you open a pull request

```bash
npm run typecheck
npm test
npm run format:check
npm run validate:valuation -- --check
npm run build
npm run test:e2e
```

The browser tests need Chromium: `npx playwright install chromium`. CI runs the same checks except formatting.

## Rules that protect homeowners

- **Do not change a frozen dataset, a published study or a registered protocol.** A change to the estimate needs a new registered study first. See [valuation validation](docs/valuation-validation.md).
- **State what is unknown.** Do not fill a gap with a guess, hide a failed test or remove a warning to make a page look cleaner.
- **Use only data Ascent may use.** Record the source, its license and the date it was collected. See [data permissions](docs/public-data-network.md).
- **Keep private work private.** What a visitor enters without an account stays in their browser. If you store something new, update `/privacy` in the same pull request.
- **Do not add tracking, advertising or third-party scripts.**
- **Keep the core tools free and usable without an account.**
- **Work on a phone, with a keyboard and with a screen reader.** The browser tests check accessibility automatically; please also try it yourself.
- **Leave `/demo` and `/demo/study/*` as they are.** They belong to a registered study.
- **Never commit** secrets, `.env.local`, `.data/` or licensed records.

Next.js in this repository is newer than most guides. Read the matching page in `node_modules/next/dist/docs/` before changing routing or rendering.
