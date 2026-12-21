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
// Provisional lunar calendar for 2027–30: https://goosiam.com/th/articles/loy-krathong-belief
// Recheck against Thai official announcements when published. Never extrapolate.
const loyDays: Partial<Record<number, number>> = { 2026: 24, 2027: 13, 2028: 1, 2029: 20, 2030: 9 };
// First day of the lunar year, MMDD. Hong Kong Observatory conversion tables:
// https://www.hko.gov.hk/en/gts/time/calendar/pdf/files/{year}e.pdf
const lunarNewYear: Partial<Record<number, number>> = { 2026: 217, 2027: 206, 2028: 126, 2029: 213, 2030: 203 };

export function festivalFor(date: Date): Festival | undefined {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) return 'new-year';
  if (month === 4 && day >= 13 && day <= 15) return 'songkran';
  const full = loyDays[date.getFullYear()];
  // Local dates also cover Oct 31 when the full moon is Nov 1.
  if (full && ((month === 11 && (day === full || day === full - 1)) || (full === 1 && month === 10 && day === 31)))
    return 'loy-krathong';

  // Thai river scenes take precedence, including the overlap on Oct 31, 2028.
  if (month === 10 && day >= 29) return 'halloween';
  if (month === 12 && (day === 24 || day === 25)) return 'christmas';
  if (month === 7 && day === 7) return 'tanabata';
  if (month === 2 && day === 14) return 'valentine';
  if (month * 100 + day === lunarNewYear[date.getFullYear()]) return 'chinese-new-year';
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
