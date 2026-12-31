// The language menu: finding a language by what the visitor calls it, and changing to it.
import { availableLanguages } from '../client/src/i18n/catalog.ts';
import { allLanguages, numberLocales } from '../client/src/i18n/languages.ts';
import { languageNamesFor } from '../client/src/i18n/testTexts.ts';
import { drawn, expectWholeLetters, expectWholePlaceholder } from './support/look.ts';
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

test('the list of languages is walked with the keyboard, and says when nothing matches', async ({ visit }) => {
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/');
  const trigger = page.locator('.lang-trigger');
  await trigger.focus();
  await page.keyboard.press('Enter');
  const rows = page.locator('.lang-list button');
  await expect(rows.first()).toBeVisible();
  const last = (await rows.count()) - 1;
  const search = page.locator('.lang-menu input');
  await search.focus();
  for (const [key, row] of [
    ['ArrowDown', 0],
    ['ArrowUp', last],
    ['ArrowDown', 0],
    ['ArrowDown', 1],
    ['ArrowUp', 0],
    ['End', last],
    ['Home', 0],
  ] as const) {
    await page.keyboard.press(key);
    await expect(rows.nth(row), key).toBeFocused();
  }
  await search.fill('no such language');
  await expect(visitor.shows('common.noMatchTryAnotherName')).toBeVisible();
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', /^en/);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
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
    await expect(page.locator('.lang-list [data-code="egy-Egyp"]')).toContainText(name);
    const unnamed = await page
      .locator('.lang-list button:not(:has(small))')
      .evaluateAll((rows) => rows.map((row) => [(row as HTMLElement).dataset.code!, row.textContent] as const));
    // only those that the page calls as they call themselves, such as "Hausa" in English
    const names = languageNamesFor(lang);
    const nameless = unnamed.filter(([code, own]) => names.of(code)?.toLowerCase() !== own.toLowerCase());
    expect(nameless, lang).toEqual([]);
  }
});

// The menu has the letters of all languages at once, and its button those of the page.
test('no letter in the menu is cut off', async ({ visit }) => {
  // Safari's pictures add a style, which the site's own rules (CSP) would report
  const { page } = await visit({ lang: 'fr-Dupl', deviceScaleFactor: 2, bypassCSP: true });
  await page.goto('/');
  await expect(page.locator('.lang-name')).toBeVisible();
  await expectWholeLetters(page, 'the button');
  await page.locator('.lang-trigger').click();
  const count = availableLanguages(false).length; // no drafts in this build
  await expect(page.locator('.lang-list b')).toHaveCount(count);
  // a name gets its own letters when its row comes near
  const list = page.locator('.lang-list');
  for (let i = 0; i < count; i += 5) {
    await list.locator('button').nth(i).scrollIntoViewIfNeeded();
    await drawn(page);
  }
  await expect(list.locator('b[lang]')).toHaveCount(count);
  await page.evaluate(() => document.fonts.ready);
  await expectWholeLetters(page, 'the menu');
  await expectWholePlaceholder(page, page.locator('.lang-menu input'), 'the empty field');
});

// Browsers do not name the script of a language alike: for Urdu Safari says "Aran", Chrome "Arab".
test('a page reads from right to left in every language that the browser says does', async ({ visit }) => {
  const { page } = await visit({ lang: 'en-US' });
  await page.goto('/');
  await page.locator('.lang-trigger').click();
  const rightToLeft = await page.locator('.lang-list button').evaluateAll((rows) =>
    rows
      .map((row) => (row as HTMLElement).dataset.code ?? '')
      .filter((code) => {
        const locale = new Intl.Locale(code) as Intl.Locale & { getTextInfo(): { direction: string } };
        return locale.getTextInfo().direction === 'rtl';
      }),
  );
  expect(rightToLeft).toContain('fa');
  // not every browser knows these
  for (const lang of new Set([...rightToLeft, 'ur', 'dv', 'zgh-Arab', 'ar-Samr', 'ar-Narb'])) {
    const visitor = await visit({ lang });
    await visitor.page.goto('/play');
    await expect(visitor.page.locator('html'), lang).toHaveAttribute('dir', 'rtl');
  }
});

// A score can be a word, "win". In a font of one width its joined letters came apart.
test('Arabic letters keep their own widths in a score', async ({ visit }) => {
  for (const lang of ['fa', 'ur', 'ckb', 'ky-Arab']) {
    const { page } = await visit({ lang });
    await page.goto('/play');
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    const [narrow, wide] = await page.evaluate(() =>
      ['ا', 'س'].map((letter) => {
        const score = document.createElement('b');
        score.className = 'mono';
        score.style.position = 'absolute';
        score.textContent = letter.repeat(10);
        document.body.append(score);
        return score.getBoundingClientRect().width;
      }),
    );
    expect(wide, lang).toBeGreaterThan(narrow * 1.3);
  }
});

// Chrome knows fewer languages than Node or Safari and would write their numbers the English way.
test('Chrome writes numbers as the language does', async ({ visit, browserName }) => {
  test.skip(browserName !== 'chromium', 'Safari has the numbers of the system it runs on');
  const { page } = await visit({ lang: 'en-US' });
  await page.goto('/');
  const locales = Object.fromEntries(allLanguages.map(({ code }) => [code, numberLocales(code)]));
  // which kind of space stands between the digits depends on the version
  const written = (known: typeof locales) =>
    Object.fromEntries(
      Object.entries(known).map(([code, like]) => [
        code,
        new Intl.NumberFormat(like).format(1234567.5).replace(/\s/g, ' '),
      ]),
    );
  expect(await page.evaluate(written, locales)).toEqual(written(locales));
});

test('every page has a title and a heading of its own, in the language of the page', async ({ visit }) => {
  const visitor = await visit({ lang: 'th' });
  const { page } = visitor;
  for (const [path, name] of [
    ['/', null],
    ['/play', 'common.play'],
    ['/analyze', 'common.analyze'],
    ['/theory', 'common.theory'],
    ['/patterns', 'common.patterns'],
    ['/manual', 'common.help'],
    ['/references', 'common.references'],
  ] as const) {
    await page.goto(path);
    const site = visitor.text('common.siteTitle');
    await expect(page).toHaveTitle(name ? `${visitor.text(name)} · ${site}` : site);
    await expect(page.locator('h1')).toHaveCount(1);
  }
  await page.goto('/play');
  await visitor.startGame();
  await expect(page.locator('h1')).toHaveCount(1);
  await visitor.chooseLanguage('Deutsch');
  visitor.lang = 'de';
  await expect(page).toHaveTitle(`${visitor.text('common.play')} · Gomoku`);
  await page.locator('nav a[href="/analyze"]').click();
  await expect(page).toHaveTitle(`${visitor.text('common.analyze')} · Gomoku`);
});

test('a browser is asked not to translate the page, which would break off a game', async ({ visit }) => {
  const { page } = await visit({ lang: 'en' });
  await page.goto('/play');
  await expect(page.locator('html')).toHaveAttribute('lang', /^en/);
  expect(await page.evaluate(() => document.documentElement.translate)).toBe(false);
  await expect(page.locator('meta[name="google"]')).toHaveAttribute('content', 'notranslate');
});
