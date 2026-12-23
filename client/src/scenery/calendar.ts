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
export type Choice = (typeof choices)[number];
export type Festival = (typeof festivals)[number];

export function seasonFor(date: Date) {
  return seasons[Math.floor(((date.getMonth() + 10) % 12) / 3)];
}

// November day. 2026: https://thainews.prd.go.th/regionnews/news/view/2472917/
// Provisional lunar calendar for 2027–36: https://goosiam.com/th/festivals/loy-krathong
// Recheck against Thai official announcements when published. Never extrapolate.
const loyDays: Partial<Record<number, number>> = {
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
export function festivalFor(date: Date): Festival | undefined {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const year = date.getFullYear();
  const full = loyDays[year];
  const lunar = chineseNewYear[year];
  // Use local calendar dates rather than adding 24 hours across clock changes.
  const matches = (m: number, d: number, offset = 0) => {
    const candidate = new Date(year, m - 1, d + offset);
    return candidate.getFullYear() === year && candidate.getMonth() + 1 === month && candidate.getDate() === day;
  };
  const lunarMonth = lunar === undefined ? 0 : Math.floor(lunar / 100);
  const lunarDay = lunar === undefined ? 0 : lunar % 100;

  // Observance dates always win over adjacent decorative days. Where observance
  // dates themselves overlap, Thai festivals retain priority, then the original order.
  if (month === 1 && day === 1) return 'new-year';
  if (month === 4 && day >= 13 && day <= 15) return 'songkran';
  if (full !== undefined && matches(11, full)) return 'loy-krathong';
  if (month === 10 && day === 31) return 'halloween';
  if (month === 12 && day === 25) return 'christmas';
  if (month === 7 && day === 7) return 'tanabata';
  if (month === 2 && day === 14) return 'valentine';
  if (lunar !== undefined && matches(lunarMonth, lunarDay)) return 'chinese-new-year';

  // Outside actual dates, preserve the existing festival priority on overlaps.
  if ((month === 12 && day === 31) || (month === 1 && day === 2)) return 'new-year';
  if (month === 4 && day === 16) return 'songkran';
  if (full !== undefined && (matches(11, full, -1) || matches(11, full, 1))) return 'loy-krathong';
  if (month === 10 && day >= 29 && day <= 30) return 'halloween';
  if (month === 12 && day === 24) return 'christmas';
  if (month === 7 && (day === 6 || day === 8)) return 'tanabata';
  if (month === 2 && (day === 13 || day === 15)) return 'valentine';
  if (lunar !== undefined && (matches(lunarMonth, lunarDay, -1) || matches(lunarMonth, lunarDay, 1)))
    return 'chinese-new-year';
}

// Each festival has its own art direction, even when previewed out of season.
const festivalSeason: Record<Festival, (typeof seasons)[number]> = {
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
export type ScenePreview = { season: (typeof seasons)[number] } | { festival: Festival };

// Only the dev-only admin route reads preview parameters.
export function readPreview(params: URLSearchParams): ScenePreview | undefined {
  const festival = festivals.find((f) => f === params.get('festival'));
  if (festival) return { festival };
  const season = seasons.find((s) => s === params.get('season'));
  if (season) return { season };
}

export function resolveScene(date: Date, prefs: Preferences, preview?: ScenePreview) {
  if (preview) {
    if ('festival' in preview) return { season: festivalSeason[preview.festival], festival: preview.festival };
    return { season: preview.season, festival: undefined };
  }
  const active = prefs.choice !== 'minimal' && prefs.festivals ? festivalFor(date) : undefined;
  const normal = prefs.choice === 'auto' ? seasonFor(date) : prefs.choice;
  return { season: active ? festivalSeason[active] : normal, festival: active };
}
