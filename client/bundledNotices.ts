// THIRD_PARTY_NOTICES.txt: the license of everything in the site that others have made.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { version as viteVersion } from 'vite';
import type { Plugin } from 'vite';
import openFonts from './src/i18n/open-fonts/fonts.json' with { type: 'json' };

const textOf = (path: string | URL): string => readFileSync(path, 'utf8').trim();

/** The folder of the package that a file belongs to, if it is not the site's own. */
function packageOf(file: string): string | undefined {
  if (file.startsWith('\0')) return undefined; // made by a plugin
  return /^(.+\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(file)?.[1];
}

/** The name, version and license of a package. */
function packageNotice(root: string): string {
  const { name, version } = JSON.parse(textOf(join(root, 'package.json')));
  const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt'].find((candidate) => existsSync(join(root, candidate)));
  if (!file) throw new Error(`Review the license for ${name} before distributing it`);
  return `${name} ${version}\n\n${textOf(join(root, file))}`;
}

/** Fonts that the site holds itself, cut down to the characters it needs. */
const SUBSETS = [
  ['Noto Sans Cuneiform', 'cuneiform/LICENSE.txt'],
  ['Noto Sans Egyptian Hieroglyphs', 'egyptian/LICENSE.txt'],
  ['Marked Letters, from IBM Plex Sans Thai and IBM Plex Sans', 'marked-letters/LICENSE.txt'],
  ...openFonts.map(({ name }) => [name, `open-fonts/${name.replaceAll(' ', '-')}.LICENSE.txt`]),
];

/** The name and license of a font. */
const fontNotice = ([font, file]: string[]): string =>
  `${font} (subset)\n\n${textOf(new URL(`src/i18n/${file}`, import.meta.url))}`;

/**
 * Vite adds a few lines of its own that load the files of a page. The rest of its license file is about
 * packages it uses itself, which are not in the site.
 */
function viteNotice(): string {
  const folder = dirname(createRequire(import.meta.url).resolve('vite/package.json'));
  const own = /^MIT License\n[^]*?SOFTWARE\.\n/m.exec(readFileSync(join(folder, 'LICENSE.md'), 'utf8'))?.[0];
  if (!own) throw new Error('Review the license for vite before distributing it');
  return `vite ${viteVersion}\n\n${own.trim()}`;
}

/** Ship the exact notices from packages Vite loaded, including the locally hosted fonts. */
export function bundledNotices(): Plugin {
  return {
    name: 'bundled-notices',
    apply: 'build',
    generateBundle(_, bundle) {
      // code, and files such as the fonts that a stylesheet of the site takes from a package
      const assets = Object.values(bundle).flatMap((file) =>
        file.type === 'asset' ? file.originalFileNames.map((name) => resolve(import.meta.dirname, name)) : [],
      );
      const packages = new Set([...this.getModuleIds(), ...assets].flatMap((file) => packageOf(file) ?? []));
      const notices = [...[...packages].map(packageNotice), ...SUBSETS.map(fontNotice), viteNotice()];
      this.emitFile({
        type: 'asset',
        fileName: 'THIRD_PARTY_NOTICES.txt',
        source: `${notices.sort().join('\n\n---------\n\n')}\n`,
      });
    },
  };
}
