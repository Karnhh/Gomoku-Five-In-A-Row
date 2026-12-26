// The texts that have been downloaded, and the downloads under way.
import { direction, languageFor, type Lang } from './languages.ts';
import { bundleId, type Part } from './files.ts';

export type Messages = Readonly<Record<string, string>>;
type Files = Record<string, Messages>;
export type LocaleLoaders = Record<string, () => Promise<{ default: Files }>>;

/** Flatten only the selected bundle. An unfinished translation inherits missing keys from English. */
function collect(files: Files, english?: Messages, rtl = false): Messages {
  const texts: Record<string, string> = {};
  if (english) {
    // Isolate English punctuation inside right-to-left text.
    for (const [key, text] of Object.entries(english)) texts[key] = rtl ? `\u2066${text}\u2069` : text;
  }
  for (const [path, file] of Object.entries(files)) {
    const name = path.slice(path.lastIndexOf('/') + 1, -'.json'.length);
    for (const [key, text] of Object.entries(file)) texts[`${name}.${key}`] = text;
  }
  return texts;
}

/** Share an in-flight download across callers. Only successful loads stay cached. */
export class MessageStore {
  private readonly loaders: LocaleLoaders;
  private readonly isDraft: (lang: Lang) => boolean;
  private readonly ready = new Map<string, Messages>();
  private readonly pending = new Map<string, Promise<Messages>>();

  constructor(loaders: LocaleLoaders, isDraft = (lang: Lang) => !!languageFor(lang).draft) {
    this.loaders = loaders;
    this.isDraft = isDraft;
  }

  /** The texts of a part, or undefined while it is not here yet. */
  get(lang: Lang, part: Part): Messages | undefined {
    return this.ready.get(bundleId(lang, part));
  }

  load(lang: Lang, part: Part): Promise<Messages> {
    const id = bundleId(lang, part);
    const ready = this.ready.get(id);
    if (ready) return Promise.resolve(ready);
    const pending = this.pending.get(id);
    if (pending) return pending;
    const request = this.read(id, lang, part)
      .then((texts) => {
        this.ready.set(id, texts);
        return texts;
      })
      .finally(() => this.pending.delete(id));
    this.pending.set(id, request);
    return request;
  }

  private async read(id: string, lang: Lang, part: Part) {
    const load = this.loaders[id];
    if (!load) throw new Error(`Missing language bundle: ${id}`);
    const draft = lang !== 'en-US' && this.isDraft(lang);
    const [files, english] = await Promise.all([load(), draft ? this.load('en-US', part) : undefined]);
    return collect(files.default, english, draft && direction(lang) === 'rtl');
  }
}
