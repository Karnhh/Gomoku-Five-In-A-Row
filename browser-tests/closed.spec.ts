// In a country where the site may not offer its game, every address leads to one page that says so.
import { expect, test } from './support/visitor.ts';
import { SITE_URL } from './support/addresses.ts';

test('visitors in a closed country get the page that says so and nothing else, all others the site', async ({
  browser,
  request,
}) => {
  const context = await browser.newContext({
    extraHTTPHeaders: { 'x-vercel-ip-country': 'VN' },
    viewport: { width: 320, height: 640 },
  });
  const page = await context.newPage();
  const files: string[] = [];
  page.on('response', (r) => files.push(new URL(r.url()).pathname));
  for (const path of ['/', '/play', '/theory', '/manual#privacy', '/room/ABCDE', '/icon-stones.svg']) {
    await page.goto(SITE_URL + path);
    await expect(page).toHaveURL(new RegExp('/closed.html(#.*)?$'));
    await expect(page.getByRole('heading').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
  expect(files.filter((file) => file.startsWith('/assets/'))).toEqual([]);
  await context.close();

  const elsewhere = await request.get(SITE_URL + '/play', { headers: { 'x-vercel-ip-country': 'TH' } });
  expect(await elsewhere.text()).toContain('/assets/index-');
});
