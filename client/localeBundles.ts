// One dynamic import per folder of texts and part. Keep the paths to individual JSON files out of the
// initial script, while letting Vite watch and rebuild translations during development.
import type { Plugin } from 'vite';
import { availableLanguages, folderOf } from './src/i18n/catalog.ts';
import { PAGE_FILES, PARTS, bundleId } from './src/i18n/files.ts';

const INDEX = 'virtual:locale-loaders';
/** What Rollup wants in front of the name of a module that is no file. */
const RESOLVED = '\0';

/** The plugin that makes the bundles, with those of unfinished languages if `showDrafts` is set. */
export function localeBundles(showDrafts: boolean): Plugin {
  const modules = new Map<string, string>();
  const entries: string[] = [];
  for (const language of availableLanguages(showDrafts)) {
    const name = folderOf(language);
    const folder = `/src/locales/${name}`;
    const pages = `${folder}/{${PAGE_FILES.join(',')}}.json`;
    for (const part of PARTS) {
      const id = `${INDEX}/locale-${name}${part === 'pages' ? '.pages' : ''}.js`;
      const globs = part === 'pages' ? [pages] : [`${folder}/*.json`, `!${pages}`];
      modules.set(id, `export default import.meta.glob(${JSON.stringify(globs)}, { eager: true, import: 'default' });`);
      entries.push(`${JSON.stringify(bundleId(language.code, part))}: () => import(${JSON.stringify(id)})`);
    }
  }
  modules.set(INDEX, `export default { ${entries.join(',\n')} };`);
  return {
    name: 'locale-bundles',
    resolveId: (id) => (modules.has(id) ? RESOLVED + id : undefined),
    load: (id) => (id.startsWith(RESOLVED) ? modules.get(id.slice(RESOLVED.length)) : undefined),
  };
}
