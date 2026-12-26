// One dynamic import per language and part. Keep the paths to individual JSON files out of the
// initial script, while letting Vite watch and rebuild translations during development.
import type { Plugin } from 'vite';
import { availableLanguages } from './src/i18n/catalog.ts';
import { PAGE_FILES, PARTS, bundleId } from './src/i18n/files.ts';

const INDEX = 'virtual:locale-loaders';

export function localeBundles(showDrafts: boolean): Plugin {
  const modules = new Map<string, string>();
  const entries: string[] = [];
  for (const { code } of availableLanguages(showDrafts)) {
    const folder = `/src/locales/${code}`;
    const pages = `${folder}/{${PAGE_FILES.join(',')}}.json`;
    for (const part of PARTS) {
      const id = `${INDEX}/locale-${code}${part === 'pages' ? '.pages' : ''}.js`;
      const globs = part === 'pages' ? [pages] : [`${folder}/*.json`, '!' + pages];
      modules.set(id, `export default import.meta.glob(${JSON.stringify(globs)}, { eager: true, import: 'default' });`);
      entries.push(`${JSON.stringify(bundleId(code, part))}: () => import(${JSON.stringify(id)})`);
    }
  }
  modules.set(INDEX, `export default { ${entries.join(',\n')} };`);
  return {
    name: 'locale-bundles',
    resolveId(id) {
      if (modules.has(id)) return '\0' + id;
    },
    load(id) {
      if (id.startsWith('\0')) return modules.get(id.slice(1));
    },
  };
}
