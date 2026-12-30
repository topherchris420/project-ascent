import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FOOTER_GROUPS } from '../src/components/site-chrome';
import { PUBLIC_PAGES } from '../src/lib/site-origin';
import { PUBLIC_SOURCES } from '../src/lib/sources/registry';

const page = readFileSync('src/app/terms/page.tsx', 'utf8');

test('every public footer and the sitemap lead to the terms', () => {
  const links = FOOTER_GROUPS.flatMap(group => group.links.map(([href]) => href));
  assert.ok(links.includes('/terms'));
  assert.ok((PUBLIC_PAGES as readonly string[]).includes('/terms'));
});

test('the terms say Ascent is not advice, carries no warranty and was not written by a lawyer', () => {
  for (const phrase of [
    'not an appraisal',
    'not financial, legal, tax, lending or real estate advice',
    'without warranties of any kind',
    'not responsible for any loss',
    'have not been reviewed by a lawyer',
    'discriminate',
    'MIT license',
  ])
    assert.ok(page.includes(phrase), phrase);
  assert.match(page, /const TERMS_UPDATED = '[A-Z][a-z]+ \d{1,2}, \d{4}'/);
});

test('the terms credit every enabled source that asks for credit, with its license', () => {
  assert.match(page, /PUBLIC_SOURCES\.filter\(source => source\.status === 'enabled' && source\.attribution\)/);
  const credited = PUBLIC_SOURCES.filter(source => source.status === 'enabled' && source.attribution);
  // The District's CC BY 4.0 license requires credit and a link to the license.
  assert.ok(credited.some(source => source.license.termsUrl === 'https://creativecommons.org/licenses/by/4.0/'));
  for (const source of credited) assert.match(source.license.termsUrl, /^https:\/\//, source.id);
});
