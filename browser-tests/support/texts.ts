// The site's own texts, so that a test finds a button in any language by the name it has there.
import { readFileSync } from 'node:fs';
import { allLanguages, folderOf } from '../../client/src/i18n/catalog.ts';

/** The files that have been read, by their paths. */
const files = new Map<string, Record<string, string>>();
/** A language that differs only in its font has no folder of its own. */
const folders = new Map(allLanguages.map((language) => [language.code as string, folderOf(language)]));

/** A text by its key, such as `common.newGame`, without the marks for bold words. */
export function text(lang: string, key: string): string {
  const [file, name] = key.split('.');
  const path = `../../client/src/locales/${folders.get(lang)}/${file}.json`;
  let texts = files.get(path);
  if (!texts) {
    texts = JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as Record<string, string>;
    files.set(path, texts);
  }
  if (!(name in texts)) throw new Error(`${lang} has no text ${key}`);
  return texts[name].replace(/<[^>]+>/g, '');
}

/** Characters nobody sees: they allow or forbid a line break, or set the direction. */
const UNSEEN = '[\\u00ad\\u200b\\u2060\\u2066-\\u2069]*';

/** Matches a text on the page, whatever was added to it for the line breaks. A value matches anything. */
export function pattern(wanted: string): RegExp {
  const parts = wanted
    .split(/\{\w+\}/)
    .map((part) =>
      [...part.replace(new RegExp(UNSEEN, 'g'), '')]
        .map((char) => (/\s/.test(char) ? '\\s+' : char.replace(/[$()*+.?[\\\]^{|}]/, '\\$&')))
        .join(UNSEEN),
    );
  return new RegExp(`^\\s*${UNSEEN}${parts.join('.*')}${UNSEEN}\\s*$`);
}
