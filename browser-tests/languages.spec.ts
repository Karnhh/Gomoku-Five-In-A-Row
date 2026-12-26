// The language menu: finding a language by what the visitor calls it, and changing to it.
import { expect, test } from './support/visitor.ts';

test('a language is found by its name in the page’s language, the browser’s and English', async ({ visit }) => {
  // a Thai browser on a Japanese page
  const { page } = await visit({ lang: 'ja', locale: 'th-TH' });
  await page.goto('/');
  await page.locator('.lang-trigger').click();
  const search = page.locator('.lang-menu input');
  const found = page.locator('.lang-list button');
  // Friulian, for which Chrome has no name in any of the three
  for (const typed of ['フリウリ', 'ฟรูลี', 'friulian', 'furlan', 'fur']) {
    await search.fill(typed);
    await expect(found.first().locator('b'), typed).toHaveText('Furlan');
    await expect(found.first().locator('small'), typed).toHaveText('フリウリ語');
  }
  await search.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fur');
  await expect(page.locator('.lang-menu')).toHaveCount(0);
});

test('every language in the menu says what the page calls it', async ({ visit }) => {
  for (const [lang, name] of [
    ['en-US', 'Ancient Egyptian'],
    ['th', 'อียิปต์โบราณ'],
    ['fa', 'مصری باستان'],
  ]) {
    const { page } = await visit({ lang });
    await page.goto('/');
    await page.locator('.lang-trigger').click();
    await expect(page.locator('.lang-list button', { has: page.locator('[lang="egy-Egyp"]') })).toContainText(name);
    const unnamed = await page
      .locator('.lang-list button:not(:has(small))')
      .evaluateAll((rows) => rows.map((row) => row.textContent));
    expect(unnamed.length, `${lang}: ${unnamed.join(', ')}`).toBeLessThan(4); // the page's own, and its other kinds
  }
});

// Browsers do not name the script of a language alike: for Urdu Safari says "Aran", Chrome "Arab".
test('a page reads from right to left in every language that the browser says does', async ({ visit }) => {
  const { page } = await visit({ lang: 'en-US' });
  await page.goto('/');
  await page.locator('.lang-trigger').click();
  const rightToLeft = await page.locator('.lang-list button b').evaluateAll((names) =>
    names
      .map((name) => (name.closest('[lang]') ?? name).getAttribute('lang') ?? '')
      .filter((code) => {
        const locale = new Intl.Locale(code) as Intl.Locale & { getTextInfo(): { direction: string } };
        return locale.getTextInfo().direction === 'rtl';
      }),
  );
  expect(rightToLeft).toEqual(expect.arrayContaining(['fa', 'ur', 'dv']));
  // Safari does not know this one
  for (const lang of new Set([...rightToLeft, 'zgh-Arab'])) {
    const visitor = await visit({ lang });
    await visitor.page.goto('/play');
    await expect(visitor.page.locator('html'), lang).toHaveAttribute('dir', 'rtl');
  }
});
