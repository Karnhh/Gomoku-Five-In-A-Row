// The files of a language folder that hold the long texts of the learning pages and the manual.
// They are a second download per language, fetched after the first screen. localeBundles.ts bundles
// them by this list, and nothing on another page may use them.
export const PAGE_FILES = ['learn', 'boardReader', 'patterns', 'manual', 'references'];

/** The two downloads of a language. */
export const PARTS = ['main', 'pages'] as const;
export type Part = (typeof PARTS)[number];
/** What a download is called. */
export const bundleId = (lang: string, part: Part): string => `${lang}/${part}`;

/** The pages with long texts of their own, by the first part of their address. */
export const LESSONS = ['theory', 'patterns', 'manual', 'references'] as const;
const LESSON_PATH = new RegExp(`^/(${LESSONS.join('|')})/?$`);
/** Is this the address of such a page? Every other page can do without the second download. */
export const isLesson = (path: string): boolean => LESSON_PATH.test(path);
