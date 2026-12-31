// Loads the texts of one language from locales/<language>/. A visitor downloads only the language
// they read, in two parts: what every page needs, then the long texts of the learning pages.
import { PAGE_FILES, type Part } from './files.ts';
import loaders from 'virtual:locale-loaders';
import { MessageStore } from './messageStore.ts';

/** American English defines the available files and keys. Type imports ship no translations. */
interface Dictionaries {
  common: typeof import('../locales/en-US/common.json');
  appearance: typeof import('../locales/en-US/appearance.json');
  home: typeof import('../locales/en-US/home.json');
  play: typeof import('../locales/en-US/play.json');
  online: typeof import('../locales/en-US/online.json');
  multiplayer: typeof import('../locales/en-US/multiplayer.json');
  analyze: typeof import('../locales/en-US/analyze.json');
  photo: typeof import('../locales/en-US/photo.json');
  learn: typeof import('../locales/en-US/learn.json');
  boardReader: typeof import('../locales/en-US/boardReader.json');
  patterns: typeof import('../locales/en-US/patterns.json');
  manual: typeof import('../locales/en-US/manual.json');
  references: typeof import('../locales/en-US/references.json');
}

/** The name of a text: its file and its key, such as "play.startGame". */
export type MessageKey = {
  [File in keyof Dictionaries]: `${File}.${Exclude<keyof Dictionaries[File] & string, 'default'>}`;
}[keyof Dictionaries];

/** Which of the two downloads has this text. */
export const partOf = (key: MessageKey): Part => (PAGE_FILES.includes(key.split('.')[0]) ? 'pages' : 'main');

/** The texts of the site. */
export const messages = new MessageStore(loaders);
