// Loads the texts of one language from locales/<language>/. A visitor downloads only the language
// they read, in two parts: what every page needs, then the long texts of the learning pages.
import { PAGE_FILES } from './files.ts';
import { direction, languages, type Lang } from './languages.ts';
import type common from '../locales/en-US/common.json';
import type appearance from '../locales/en-US/appearance.json';
import type home from '../locales/en-US/home.json';
import type play from '../locales/en-US/play.json';
import type online from '../locales/en-US/online.json';
import type multiplayer from '../locales/en-US/multiplayer.json';
import type analyze from '../locales/en-US/analyze.json';
import type photo from '../locales/en-US/photo.json';
import type learn from '../locales/en-US/learn.json';
import type boardReader from '../locales/en-US/boardReader.json';
import type patterns from '../locales/en-US/patterns.json';
import type manual from '../locales/en-US/manual.json';
import type references from '../locales/en-US/references.json';

type Json<File> = Exclude<keyof File & string, 'default'>;

/** The files of a language folder. American English has every key, so it defines them. */
interface Keys {
  common: Json<typeof common>;
  appearance: Json<typeof appearance>;
  home: Json<typeof home>;
  play: Json<typeof play>;
  online: Json<typeof online>;
  multiplayer: Json<typeof multiplayer>;
  analyze: Json<typeof analyze>;
  photo: Json<typeof photo>;
  learn: Json<typeof learn>;
  boardReader: Json<typeof boardReader>;
  patterns: Json<typeof patterns>;
  manual: Json<typeof manual>;
  references: Json<typeof references>;
}

/** The name of a text: its file and its key there, like "play.startGame". */
export type MessageKey = { [File in keyof Keys]: `${File}.${Keys[File]}` }[keyof Keys];
export type Messages = Readonly<Record<string, string>>;

const files = import.meta.glob<Record<string, string>>('../locales/*/*.json', { import: 'default' });

/** 'main' is needed to draw anything; 'pages' only by the learning pages and the manual. */
export type Part = 'main' | 'pages';
export const partOf = (key: MessageKey): Part => (PAGE_FILES.includes(key.split('.')[0]) ? 'pages' : 'main');

async function read(lang: string, part: Part): Promise<Record<string, string>> {
  const folder = `../locales/${lang}/`;
  const texts: Record<string, string> = {};
  await Promise.all(
    Object.entries(files).map(async ([path, load]) => {
      if (!path.startsWith(folder)) return;
      const file = path.slice(folder.length, -'.json'.length);
      if (PAGE_FILES.includes(file) !== (part === 'pages')) return;
      for (const [key, text] of Object.entries(await load())) texts[`${file}.${key}`] = text;
    }),
  );
  return texts;
}

/**
 * English standing in for a missing translation. Inside a right-to-left page it is marked as a
 * left-to-right run (U+2066 … U+2069), or its punctuation would jump to the wrong end.
 */
async function readEnglishFor(lang: Lang, part: Part): Promise<Record<string, string>> {
  const texts = await read('en-US', part);
  if (direction(lang) === 'ltr') return texts;
  return Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, `\u2066${text}\u2069`]));
}

const loading = new Map<string, Promise<void>>();
const ready = new Map<string, Messages>();

/** Fetches a part once, or tries again if that failed. A language still being translated shows English for what is missing. */
export function loadMessages(lang: Lang, part: Part): Promise<void> {
  const id = `${lang}/${part}`;
  let promise = loading.get(id);
  if (!promise) {
    const draft = languages.some((l) => l.code === lang && l.draft);
    promise = Promise.all([draft ? readEnglishFor(lang, part) : {}, read(lang, part)]).then(([english, own]) => {
      ready.set(id, { ...english, ...own });
    });
    loading.set(id, promise);
    promise.catch(() => loading.delete(id)); // the network may be back the next time, see also newVersion.ts
  }
  return promise;
}

/** The texts of a part, or undefined while it is not here yet. */
export const messagesNow = (lang: Lang, part: Part): Messages | undefined => ready.get(`${lang}/${part}`);
