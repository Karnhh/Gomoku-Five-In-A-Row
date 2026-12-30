// Taking a picture of a board with the camera, on devices with many, few and difficult cameras.
import type { Locator, Page } from '@playwright/test';
import { giveCameras } from './support/cameras.ts';
import type { FakeCamera } from './support/cameras.ts';
import { pattern } from './support/texts.ts';
import { expect, test } from './support/visitor.ts';
import type { Visitor, VisitorOptions } from './support/visitor.ts';

const IPHONE: FakeCamera[] = [
  { id: 'dual', label: 'Back Dual Wide Camera', facing: 'environment', color: '#200000' },
  { id: 'front', label: 'Front Camera', facing: 'user', color: '#0000ff' },
  { id: 'ultra', label: 'Back Ultra Wide Camera', facing: 'environment', color: '#ffff00' },
  {
    id: 'main',
    label: 'Back Camera',
    facing: 'environment',
    color: '#00ff00',
    can: { zoom: { min: 1, max: 5, step: 0.5 }, torch: true, exposureCompensation: { min: -2, max: 2, step: 0.5 } },
  },
];
const MAC: FakeCamera[] = [
  { id: 'mac', label: 'FaceTime HD Camera' },
  { id: 'phone', label: 'Pat Camera' },
  { id: 'desk', label: 'Pat Desk View Camera' },
];

const ON_MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)';

const view = (page: Page) => page.locator('.ns-camera');
const on = (page: Page) => page.evaluate(() => window.fakes.log.on);
const shutter = (visitor: Visitor) => visitor.button('photo.takePhoto', view(visitor.page));
/** A camera in the list: its own name and what the site says of it. */
const named = (visitor: Visitor, camera: string, key: string) => pattern(`${camera} (${visitor.text(key)})`);

/** Opens the camera on the analysis page. */
async function openCamera(
  visit: (options?: VisitorOptions) => Promise<Visitor>,
  cameras: FakeCamera[],
  options?: VisitorOptions,
): Promise<Visitor> {
  const visitor = await visit(options);
  await giveCameras(visitor.page, cameras);
  await visitor.page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  await visitor.button('photo.openCamera').click();
  return visitor;
}

async function switchNightMode(visitor: Visitor): Promise<void> {
  await visitor.button('photo.cameraSettings').click();
  await view(visitor.page).locator('input[type=checkbox]').last().check();
  await visitor.pause(); // the shutter can come to lie where the box was
}

/** The color in the middle of the picture that was taken, or of what the camera shows. */
const colorOf = (picture: Locator) =>
  picture.evaluate(async (from: HTMLImageElement | HTMLVideoElement) => {
    if (from instanceof HTMLImageElement) await from.decode();
    const pen = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!;
    pen.drawImage(from, 0, 0, 1, 1);
    return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)];
  });

test('a photo is taken with the main lens and read, and the camera goes off', async ({ visit }) => {
  const visitor = await openCamera(visit, IPHONE, { size: [390, 844], finger: true });
  const { page } = visitor;
  await expect(view(page).locator('select')).toHaveValue('main');
  expect(await on(page)).toEqual(['main']);
  // WebKit may begin a drawn camera with an empty picture; a person waits until there is something to see
  await expect.poll(async () => (await colorOf(page.locator('.ns-camera video')))[1]).toBeGreaterThan(200);
  await shutter(visitor).click();
  await expect(page.locator('.ns-shot img')).toBeVisible();
  const [red, green] = await colorOf(page.locator('.ns-shot img'));
  expect(green).toBeGreaterThan(200);
  expect(red).toBeLessThan(60);
  expect(await on(page)).toEqual([]);
  await visitor.pause(); // in some languages this button stands where the shutter was: a double tap there is ignored
  await visitor.button('photo.readBoard').click();
  await visitor.button('photo.useThisBoard').click();
  await expect(page.locator('.workspace .stone:not(.hover-ghost)')).toHaveCount(12);
});

test('a photo comes from the camera the browser itself opens', async ({ visit, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium has a test camera on every system');
  const visitor = await visit();
  const { page } = visitor;
  await page.goto('/analyze');
  await visitor.button('analyze.photo').click();
  await visitor.button('photo.openCamera').click();
  await shutter(visitor).click();
  const picture = page.locator('.ns-shot img');
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(600);
});

test('every lens is offered by a name that says what it is', async ({ visit }) => {
  const visitor = await openCamera(visit, IPHONE);
  const options = view(visitor.page).locator('option');
  await expect(options).toHaveText([
    named(visitor, 'Back Camera', 'photo.mainLensRecommended'),
    named(visitor, 'Back Dual Wide Camera', 'photo.severalLensesInOnePhone'),
    named(visitor, 'Back Ultra Wide Camera', 'photo.extraWideCurvedEdges'),
    'Front Camera',
  ]);
  await view(visitor.page).locator('select').selectOption('front');
  await expect.poll(() => on(visitor.page)).toEqual(['front']);
});

test('a Mac offers its own camera, the iPhone and Desk View', async ({ visit }) => {
  const visitor = await openCamera(visit, MAC, { userAgent: ON_MAC });
  await expect(view(visitor.page).locator('option')).toHaveText([
    named(visitor, 'Pat Desk View Camera', 'photo.looksDownAtDeskGood'),
    named(visitor, 'Pat Camera', 'photo.iphoneCameraThroughContinuityCamera'),
    named(visitor, 'FaceTime HD Camera', 'photo.builtInCamera'),
  ]);
});

for (const [lang, mac, phone, desk] of [
  ['de', 'MacBook Pro-Kamera', 'Pat Kamera', 'Pat Schreibtischansicht-Kamera'],
  ['sv', 'MacBook Pro-kamera', 'Pat kamera', 'Pat Bordsvisning-kamera'],
  ['yue', 'MacBook Pro相機', 'Pat相機', 'Pat桌上視角相機'],
  ['vi', 'Camera MacBook Pro', 'Camera Pat', 'Camera Desk View Pat'],
  ['udm', 'Камера (MacBook Pro)', 'Камера (Pat)', 'Камера Обзора стола (Pat)'],
  ['ko', 'MacBook Pro 카메라', 'Pat 카메라', 'Pat 데스크뷰 카메라'],
]) {
  test(`the cameras of a Mac are known in other languages too: ${lang}`, async ({ visit }) => {
    const visitor = await openCamera(
      visit,
      [
        { id: 'mac', label: mac },
        { id: 'phone', label: phone },
        { id: 'desk', label: desk },
      ],
      { lang, userAgent: ON_MAC },
    );
    await expect(view(visitor.page).locator('option')).toHaveText([
      named(visitor, desk, 'photo.looksDownAtDeskGood'),
      named(visitor, phone, 'photo.iphoneCameraThroughContinuityCamera'),
      named(visitor, mac, 'photo.builtInCamera'),
    ]);
  });
}

for (const [lang, front, main, two] of [
  ['de', 'Frontkamera', 'Rückkamera', 'Duale Rückkamera'],
  ['pl', 'Kamera przednia', 'Kamera tylna', 'Podwójna kamera tylna'],
  ['vi', 'Camera trước', 'Camera sau', 'Camera kép mặt sau'],
  ['udm', 'Фронтальная камера', 'Задняя камера', 'Задняя двойная камера'],
  ['ko', '전면 카메라', '후면 카메라', '후면 듀얼 카메라'],
]) {
  test(`a phone starts with its main lens, also where only the names tell the sides: ${lang}`, async ({ visit }) => {
    const { page } = await openCamera(
      visit,
      [
        { id: 'front', label: front },
        { id: 'two', label: two },
        { id: 'main', label: main },
      ],
      { lang, size: [390, 844], finger: true },
    );
    await expect(view(page).locator('select')).toHaveValue('main');
    await expect(view(page).locator('option')).toContainText([main, two, front]);
    await expect.poll(() => on(page)).toEqual(['main']);
  });
}

test('zoom, light and flash reach the camera', async ({ visit }) => {
  const visitor = await openCamera(visit, IPHONE);
  const { page } = visitor;
  await expect(view(page).locator('select')).toHaveValue('main');
  await visitor.button('photo.cameraSettings').click();
  await view(page).locator('input[type=range]').first().fill('2.5');
  await view(page).locator('input[type=checkbox]').first().check();
  await view(page).locator('input[type=range]').nth(1).fill('1.5');
  await visitor.button('photo.flashOn').click();
  await expect(visitor.button('photo.flashOff')).toBeVisible();
  const set = await page.evaluate(() => Object.assign({}, ...window.fakes.log.set) as object);
  expect(set).toEqual({ zoom: 2.5, exposureCompensation: 1.5, torch: true });
});

test('night mode makes a dark picture brighter', async ({ visit }) => {
  const visitor = await openCamera(visit, [{ id: 'dark', label: 'Webcam', color: '#201810' }]);
  const { page } = visitor;
  await switchNightMode(visitor);
  await shutter(visitor).click();
  await expect(page.locator('.ns-shot img')).toBeVisible();
  const [red, green, blue] = await colorOf(page.locator('.ns-shot img'));
  expect(red).toBeGreaterThan(80); // three times as bright, at most
  expect(red).toBeLessThan(110);
  expect(green).toBeGreaterThan(blue);
});

test('a failed night frame leaves both retry and close available', async ({ visit }) => {
  const visitor = await openCamera(visit, [{ id: 'dark', label: 'Webcam' }]);
  const { page } = visitor;
  await switchNightMode(visitor);
  await page.evaluate(() => {
    const canvas = CanvasRenderingContext2D.prototype;
    const original = canvas.getImageData;
    canvas.getImageData = () => {
      canvas.getImageData = original;
      throw new DOMException('Frame unavailable', 'InvalidStateError');
    };
  });
  await shutter(visitor).click();
  await expect(view(page).getByRole('alert')).toHaveText(visitor.shown('common.tryAgain'));
  await expect(shutter(visitor)).toBeEnabled();
  await expect(visitor.button('photo.closeCamera')).toBeEnabled();
  await expect(page.locator('.ns-shot img')).toHaveCount(0);
  await shutter(visitor).click();
  await expect(page.locator('.ns-shot img')).toBeVisible();
  await expect.poll(() => on(page)).toEqual([]);
});

test('a failed JPEG can be dismissed and releases the camera', async ({ visit }) => {
  const visitor = await openCamera(visit, [{ id: 'webcam', label: 'Webcam' }]);
  const { page } = visitor;
  await page.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = (done) => done(null);
  });
  await shutter(visitor).click();
  await expect(view(page).getByRole('alert')).toHaveText(visitor.shown('common.tryAgain'));
  await visitor.button('photo.closeCamera').click();
  await expect.poll(() => on(page)).toEqual([]);
});

test('a refused or missing camera is explained, and can be tried again', async ({ visit }) => {
  const visitor = await openCamera(visit, []);
  const { page } = visitor;
  const problem = view(page).getByRole('alert');
  await expect(problem).toHaveText(visitor.shown('photo.noCameraWasFoundOn'));
  await page.evaluate((cameras) => Object.assign(window.fakes, { cameras, denied: true }), IPHONE);
  await visitor.button('photo.closeCamera').click();
  await visitor.button('photo.openCamera').click();
  await expect(problem).toHaveText(visitor.shown('photo.browserIsNotAllowedTo'));
  await page.evaluate(() => Object.assign(window.fakes, { denied: false }));
  await visitor.button('photo.closeCamera').click();
  await visitor.button('photo.openCamera').click();
  await expect(shutter(visitor)).toBeEnabled();
});

test('a chosen camera that another app uses does not stand in the way of the others', async ({ visit }) => {
  const visitor = await openCamera(
    visit,
    MAC.map((camera) => (camera.id === 'phone' ? { ...camera, error: 'NotReadableError' } : camera)),
  );
  const { page } = visitor;
  await expect(shutter(visitor)).toBeEnabled();
  await view(page).locator('select').selectOption('phone');
  await expect(view(page).getByRole('alert')).toHaveText(visitor.shown('photo.cameraCouldNotStartAnother'));
  await expect(view(page).locator('video')).toBeHidden();
  await view(page).locator('select').selectOption('desk');
  await expect.poll(() => on(page)).toEqual(['desk']);
  await expect(shutter(visitor)).toBeEnabled();
  await expect(view(page).getByRole('alert')).toHaveCount(0);
});

test('when a camera goes away, another one takes over', async ({ visit }) => {
  const visitor = await openCamera(visit, MAC);
  const { page } = visitor;
  await expect(shutter(visitor)).toBeEnabled();
  await view(page).locator('select').selectOption('phone');
  await expect.poll(() => on(page)).toEqual(['phone']);
  await page.evaluate(() => window.fakes.unplug('phone'));
  await expect.poll(() => on(page)).toEqual(['mac']);
  await expect(shutter(visitor)).toBeEnabled();
  await expect(view(page).locator('option')).toHaveCount(2);
});

test('the camera goes off when it is closed, left or hidden', async ({ visit }) => {
  const visitor = await openCamera(visit, IPHONE);
  const { page } = visitor;
  const reopen = async () => {
    await visitor.pause(); // the button can come to lie where the last one was
    await visitor.button('photo.openCamera').click();
    await expect.poll(() => on(page)).toEqual(['main']);
  };
  await expect.poll(() => on(page)).toEqual(['main']);
  await visitor.button('photo.closeCamera').click();
  await expect.poll(() => on(page)).toEqual([]);
  await reopen();
  await visitor.button('analyze.suggestions').click();
  await expect.poll(() => on(page)).toEqual([]);
  await visitor.button('analyze.photo').click();
  await reopen();
  await page.locator('nav a[href="/play"]').first().click();
  await expect(page).toHaveURL(/\/play$/);
  await expect.poll(() => on(page)).toEqual([]);
});
