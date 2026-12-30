// For the tests: numbers that look random and are the same in every run, so a failure can be repeated.

const MULTIPLIER = 1_103_515_245;
const INCREMENT = 12_345;
const MODULUS = 2 ** 31;

/** A linear congruential generator. */
export class Dice {
  private state: number;

  constructor(seed: number) {
    this.state = seed;
  }

  /** From 0 up to, but not including, `sides`. */
  roll(sides: number): number {
    this.state = (this.state * MULTIPLIER + INCREMENT) % MODULUS;
    return Math.floor((this.state / MODULUS) * sides);
  }

  /** One of these. */
  pick<T>(items: readonly T[]): T {
    return items[this.roll(items.length)];
  }
}
