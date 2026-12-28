// Small checks to build the check of a whole reply from: what a server sends is unknown until it has passed.
import { isWholeBetween } from '@gomoku/shared/check';

export type Guard<T> = (value: unknown) => value is T;
type Fields<T> = { [K in keyof T]-?: Guard<T[K]> };

export const isText = (value: unknown): value is string => typeof value === 'string';
export const isFlag = (value: unknown): value is boolean => typeof value === 'boolean';
export const isFiniteNumber = (value: unknown): value is number => Number.isFinite(value);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** An object whose fields all pass their own check. It may have more. */
export function passes<T extends object>(fields: Fields<T>): Guard<T> {
  return (value): value is T =>
    isRecord(value) && Object.entries<Guard<unknown>>(fields).every(([key, check]) => check(value[key]));
}

export const wholeBetween =
  (lowest: number, highest: number): Guard<number> =>
  (value): value is number =>
    isWholeBetween(value, lowest, highest);

export function oneOf<const T extends readonly (string | number | boolean)[]>(...values: T): Guard<T[number]> {
  return (value): value is T[number] => values.some((option) => value === option);
}

export function nullable<T>(check: Guard<T>): Guard<T | null> {
  return (value): value is T | null => value === null || check(value);
}

export function listOf<T>(check: Guard<T>): Guard<T[]> {
  return (value): value is T[] => Array.isArray(value) && value.every((item: unknown) => check(item));
}

export function pairOf<T>(check: Guard<T>): Guard<[T, T]> {
  return (value): value is [T, T] => Array.isArray(value) && value.length === 2 && value.every((item) => check(item));
}
