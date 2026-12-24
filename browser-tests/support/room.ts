// Steps that most tests of online rooms begin with.
import { expect } from '@playwright/test';
import { expectGoodLayout } from './look.ts';
import type { Visitor } from './visitor.ts';

/** The first visitor creates a two-player room and the others join by its address. Returns the address. */
export async function openRoom(host: Visitor, ...guests: Visitor[]): Promise<string> {
  await host.page.goto('/play?online=1');
  await host.startButton.click();
  await expect(host.page).toHaveURL(/\/room\/[A-Z0-9]{5}$/);
  await expect(host.board).toBeVisible();
  await host.pause(); // "Ready" is where "Create" was
  for (const guest of guests) await join(guest, host.page.url());
  return host.page.url();
}

export async function join(guest: Visitor, address: string): Promise<void> {
  await guest.page.goto(address);
  await guest.button('online.joinRoom').click();
  await expect(guest.board).toBeVisible();
  await guest.pause();
}

/** Everyone presses "Ready". Returns the visitor whose turn it is, then the other one. */
export async function startGame(one: Visitor, two: Visitor): Promise<[mover: Visitor, other: Visitor]> {
  await one.button('online.readyButton').click();
  await two.button('online.readyButton').click();
  const turn = await whoseTurn([one, two]);
  await two.pause();
  return turn as [Visitor, Visitor];
}

/** The visitor who may place a stone now, then the others. */
export async function whoseTurn(visitors: Visitor[]): Promise<Visitor[]> {
  let mover: Visitor | undefined;
  await expect
    .poll(
      async () => {
        const may = await Promise.all(visitors.map((visitor) => visitor.boardToPlay.count()));
        mover = visitors[may.indexOf(1)];
        return may.filter(Boolean).length;
      },
      { message: 'one visitor has the turn' },
    )
    .toBe(1);
  return [mover!, ...visitors.filter((visitor) => visitor !== mover)];
}

const SCREENS = [
  [320, 568],
  [375, 667],
  [390, 844],
  [594, 368],
  [667, 375],
  [844, 390],
  [768, 1024],
  [951, 585],
  [1280, 800],
] as const;

/** A button can be pressed on every screen, without scrolling. Returns the width of the board on each. */
export async function expectOnEveryScreen(visitor: Visitor, key: string): Promise<number[]> {
  const widths: number[] = [];
  const button = visitor.button(key);
  for (const [width, height] of SCREENS) {
    await visitor.page.setViewportSize({ width, height });
    const isOnTop = () =>
      button.evaluate((e) => {
        const box = e.getBoundingClientRect();
        const at = (part: number) => document.elementFromPoint(box.left + box.width / 2, box.top + box.height * part);
        return [0.1, 0.5, 0.9].every((part) => e.contains(at(part)));
      });
    await expect.poll(isOnTop, { message: `"${key}" at ${width} × ${height}` }).toBe(true);
    await expectGoodLayout(visitor.page, `${key} at ${width} × ${height}`);
    // the board takes its size a moment after the window
    await visitor.page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    widths.push((await visitor.board.boundingBox())!.width);
  }
  return widths;
}
