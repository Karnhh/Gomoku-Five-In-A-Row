// Writes the stylesheets that are made from tables: fontFaces.css from scriptFonts.ts, scriptStyles.css from catalog.ts.
// Run it after changing a table: node --experimental-strip-types client/src/i18n/writeFontFaces.ts
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { fontFaces } from './scriptFonts.ts';
import { scriptStyles } from './scriptStyles.ts';

/** A stylesheet that is written from a table. */
interface WrittenStyles {
  file: URL;
  /** The file with the table, for those who open the stylesheet. */
  table: string;
  rules: () => string;
}

/** Where the browser finds the fonts of the scripts. */
export const FONT_FACES = new URL('./fontFaces.css', import.meta.url);

/** Every stylesheet that is written from a table. */
export const WRITTEN_STYLES: readonly WrittenStyles[] = [
  { file: FONT_FACES, table: 'scriptFonts.ts', rules: fontFaces },
  { file: new URL('./scriptStyles.css', import.meta.url), table: 'catalog.ts', rules: scriptStyles },
];

/** The stylesheet as it has to be. */
export async function written({ file, table, rules }: WrittenStyles): Promise<string> {
  const filepath = fileURLToPath(file);
  const note = `/* Written by writeFontFaces.ts from the table in ${table}: change that one. */`;
  return format(`${note}\n${rules()}`, { ...(await resolveConfig(filepath)), filepath });
}

if (process.argv[1]?.endsWith('writeFontFaces.ts')) {
  for (const styles of WRITTEN_STYLES) writeFileSync(styles.file, await written(styles));
}
