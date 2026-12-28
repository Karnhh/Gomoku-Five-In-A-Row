// Writes fontFaces.css from the table in scriptFonts.ts.
// Run it after changing the table: node --experimental-strip-types client/src/i18n/writeFontFaces.ts
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { fontFaces } from './scriptFonts.ts';

export const FONT_FACES = new URL('./fontFaces.css', import.meta.url);

/** The stylesheet as it has to be. */
export async function writtenFontFaces(): Promise<string> {
  const filepath = fileURLToPath(FONT_FACES);
  const note = '/* Written by writeFontFaces.ts from the table in scriptFonts.ts: change that one. */';
  return format(`${note}\n${fontFaces()}`, { ...(await resolveConfig(filepath)), filepath });
}

if (process.argv[1]?.endsWith('writeFontFaces.ts')) writeFileSync(FONT_FACES, await writtenFontFaces());
