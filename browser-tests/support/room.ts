// Steps that most tests of online rooms begin with.
import { expect } from '@playwright/test';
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
