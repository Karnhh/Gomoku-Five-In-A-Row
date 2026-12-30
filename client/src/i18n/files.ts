// The files of a language folder that hold the long texts of the learning pages and the manual.
// They are a second download per language, fetched after the first screen. localeBundles.ts bundles
// them by this list.
export const PAGE_FILES = ['learn', 'boardReader', 'patterns', 'manual', 'references'];

/** The two downloads of a language. */
export const PARTS = ['main', 'pages'] as const;
export type Part = (typeof PARTS)[number];
/** What a download is called. */
export const bundleId = (lang: string, part: Part): string => `${lang}/${part}`;
