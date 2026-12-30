// Reads and writes the files of a language, for the scripts that write one language from another.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

/** What a language calls the others, see languageNames.ts. */
export const NAMES_FILE = 'names.json';

/** The texts of one file by key. */
export type Texts = Record<string, string>;
/** The folder of all languages. */
const locales = new URL('../locales/', import.meta.url);

/** A file of texts, by its path from locales/. */
export const readTexts = (path: string): Texts => JSON.parse(readFileSync(new URL(path, locales), 'utf8'));

/** The same texts, each one changed. */
export const mapTexts = (texts: Texts, change: (text: string, key: string) => string): Texts =>
  Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, change(text, key)]));

/** Replaces the files of a language. A soft hyphen is written as an escape, or nobody would see it. */
export function writeLanguage(lang: string, files: ReadonlyMap<string, Texts>): void {
  const folder = new URL(`${lang}/`, locales);
  mkdirSync(folder, { recursive: true });
  for (const [file, texts] of files) {
    const json = JSON.stringify(texts, null, 2).replaceAll('\u00ad', '\\u00ad');
    writeFileSync(new URL(file, folder), `${json}\n`);
  }
}

/** The files with the texts of the site in a folder, by its path from locales/. The names of the languages are apart. */
export const textFiles = (folder: string): string[] =>
  readdirSync(new URL(folder, locales)).filter((file) => file !== NAMES_FILE);
