// Which season and which festival the home page shows on a day.
import { DAY_MS } from '@gomoku/shared/time';
import { chineseNewYear } from './chineseNewYear.ts';

export const seasons = ['spring', 'summer', 'autumn', 'winter'] as const;
export const festivals = [
  'songkran',
  'loy-krathong',
  'new-year',
  'chinese-new-year',
  'valentine',
  'tanabata',
  'halloween',
  'christmas',
] as const;
export const choices = ['auto', ...seasons, 'minimal'] as const;
type Season = (typeof seasons)[number];
export type Choice = (typeof choices)[number];
export type Festival = (typeof festivals)[number];

/** Spring begins in March, the third month. */
const SPRING = 2;

export function seasonFor(date: Date): Season {
  const monthsOfSpringYear = (date.getMonth() - SPRING + 12) % 12;
  return seasons[Math.floor(monthsOfSpringYear / 3)];
}

// November day. 2026: https://thainews.prd.go.th/regionnews/news/view/2472917/
// Provisional lunar calendar for 2027–36: https://goosiam.com/th/festivals/loy-krathong
// Recheck against Thai official announcements when published. Never extrapolate.
const LOY_KRATHONG_DAY: Partial<Record<number, number>> = {
  2026: 24,
  2027: 13,
  2028: 1,
  2029: 20,
  2030: 9,
  2031: 28,
  2032: 17,
  2033: 6,
  2034: 25,
  2035: 15,
  2036: 3,
};

function loyKrathong(year: number): MonthDay | undefined {
  const day = LOY_KRATHONG_DAY[year];
  return day === undefined ? undefined : [11, day];
}

type MonthDay = readonly [month: number, day: number];

/** When a festival is, and on how many days around it the page shows it as well. */
interface Observance {
  festival: Festival;
  /** its first day; undefined for a year whose calendar is not known */
  first: (year: number) => MonthDay | undefined;
  /** 1 if missing */
  days?: number;
  before?: number;
  after?: number;
}

/** Where dates overlap, Thai festivals have priority (New Year first), then the original order. */
const OBSERVANCES: readonly Observance[] = [
  { festival: 'new-year', first: () => [1, 1], before: 1, after: 1 },
  { festival: 'songkran', first: () => [4, 13], days: 3, after: 1 },
  { festival: 'loy-krathong', first: loyKrathong, before: 1, after: 1 },
  { festival: 'halloween', first: () => [10, 31], before: 2 },
  { festival: 'christmas', first: () => [12, 25], before: 1 },
  { festival: 'tanabata', first: () => [7, 7], before: 1, after: 1 },
  { festival: 'valentine', first: () => [2, 14], before: 1, after: 1 },
  { festival: 'chinese-new-year', first: chineseNewYear, before: 1, after: 1 },
];

/** Counts calendar days and not hours, which some days have fewer or more of. */
const dayNumber = (year: number, month: number, day: number): number => Date.UTC(year, month - 1, day) / DAY_MS;

export function festivalFor(date: Date): Festival | undefined {
  const year = date.getFullYear();
  const today = dayNumber(year, date.getMonth() + 1, date.getDate());
  /** Is today between so many days before the festival and so many after it? The new year may be the next one. */
  const falls = ({ first, days = 1 }: Observance, before: number, after: number) =>
    [year, year + 1].some((y) => {
      const start = first(y);
      const since = start ? today - dayNumber(y, ...start) : NaN;
      return since >= -before && since < days + after;
    });
  // The dates themselves always win over the decorated days next to another festival.
  const found =
    OBSERVANCES.find((o) => falls(o, 0, 0)) ?? OBSERVANCES.find((o) => falls(o, o.before ?? 0, o.after ?? 0));
  return found?.festival;
}

/** Each festival has its own art direction, even when previewed out of season. */
const FESTIVAL_SEASON: Record<Festival, Season> = {
  songkran: 'spring',
  'loy-krathong': 'autumn',
  'new-year': 'winter',
  'chinese-new-year': 'winter',
  valentine: 'spring',
  tanabata: 'summer',
  halloween: 'autumn',
  christmas: 'winter',
};

export interface Preferences {
  choice: Choice;
  festivals: boolean;
  motion: boolean;
}
export type ScenePreview = { season: Season } | { festival: Festival };

/** Only the dev-only admin route reads preview parameters. */
export function readPreview(params: URLSearchParams): ScenePreview | undefined {
  const festival = festivals.find((f) => f === params.get('festival'));
  if (festival) return { festival };
  const season = seasons.find((s) => s === params.get('season'));
  return season && { season };
}

/** The festival on show today, unless the visitor wants none. */
export const festivalOnShow = (date: Date, prefs: Preferences): Festival | undefined =>
  prefs.choice !== 'minimal' && prefs.festivals ? festivalFor(date) : undefined;

export function resolveScene(
  date: Date,
  prefs: Preferences,
  preview?: ScenePreview,
): { season: Season | 'minimal'; festival: Festival | undefined } {
  if (preview && 'season' in preview) return { season: preview.season, festival: undefined };
  const festival = preview ? preview.festival : festivalOnShow(date, prefs);
  if (festival) return { season: FESTIVAL_SEASON[festival], festival };
  return { season: prefs.choice === 'auto' ? seasonFor(date) : prefs.choice, festival: undefined };
}
