import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FOOTER_GROUPS, REPORT_PROBLEM_URL } from '../src/components/site-chrome';
import { ROOM_LIMITS } from '../src/lib/room-model';

const sources = readdirSync('src', { recursive: true, encoding: 'utf8' })
  .filter(file => /\.(ts|tsx)$/.test(file))
  .map(file => ({ file, text: readFileSync(join('src', file), 'utf8') }));
const page = readFileSync('src/app/privacy/page.tsx', 'utf8');

test('the privacy page covers everything Ascent keeps in the browser', () => {
  // Every browser-storage name in the code, and the words on /privacy that cover it. A new name fails this test until
  // the page says what it holds.
  const covered: Record<string, string | null> = {
    'homeowner-profiles': 'Saved homes',
    '${api}-studio': 'your changes to an analysis',
    'maryland-studio': 'your changes to an analysis',
    'practice-studio': 'your changes to an analysis',
    '${prefix}': 'your changes to an analysis',
    'offer-lab': 'offers you compare',
    watchtower: 'homes you watch',
    // Whether the signed-in workspace menu is collapsed: a display setting, not something the visitor entered.
    nav: null,
    // The registered study pages name a session but never read or write storage.
    'study-session': null,
  };
  const names = new Set<string>();
  for (const { text } of sources) for (const [, name] of text.matchAll(/['"`]ascent\.([^'"`.]+)/g)) names.add(name);
  assert.deepEqual([...names].sort(), Object.keys(covered).sort());
  for (const phrase of Object.values(covered)) if (phrase) assert.ok(page.includes(phrase), phrase);
  // Writing goes through these files only, so no other name can be built elsewhere.
  assert.deepEqual(
    sources
      .filter(({ text }) => /localStorage\.setItem|sessionStorage|indexedDB/.test(text))
      .map(({ file }) => file)
      .sort(),
    [
      'components/homeowner-workbench.tsx',
      'components/os/shared.tsx',
      'components/pricing-studio.tsx',
      'components/saved-homes.tsx',
      'components/workspace.tsx',
    ],
  );
});

test('no page loads a script, a pixel or analytics from another company', () => {
  for (const { file, text } of sources) {
    assert.doesNotMatch(text, /<script[^>]+src=|next\/script|@vercel\/(analytics|speed-insights)|sendBeacon/, file);
    assert.doesNotMatch(text, /document\.cookie/, file);
  }
  const config = readFileSync('next.config.ts', 'utf8');
  assert.match(config, /connect-src 'self'/);
  assert.match(config, /script-src 'self' 'unsafe-inline'/);
});

test('the stated sign-in and document periods are the ones in the code', () => {
  assert.match(readFileSync('src/lib/auth.ts', 'utf8'), /SESSION_MS = 7 \* 24 \* 60 \* 60 \* 1000/);
  assert.match(page, /up to 7 days/);
  assert.match(readFileSync('src/lib/rooms.ts', 'utf8'), /retentionDays: 730/);
  assert.match(page, /after 730 days/);
  assert.ok(ROOM_LIMITS.minRetentionDays < 730 && ROOM_LIMITS.maxRetentionDays > 730);
});

test('every public footer links to privacy and to a problem report that warns it is public', () => {
  const links = FOOTER_GROUPS.flatMap(group => group.links.map(([href]) => href));
  assert.ok(links.includes('/privacy'));
  assert.ok(links.includes(REPORT_PROBLEM_URL));
  const form = readFileSync('.github/ISSUE_TEMPLATE/problem.yml', 'utf8');
  assert.match(form, /public/i);
  assert.match(form, /do not include/i);
});
