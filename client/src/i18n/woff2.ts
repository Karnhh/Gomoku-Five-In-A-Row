// For the tests of the site's own fonts: which characters a font file has.
import { brotliDecompressSync } from 'node:zlib';

/** The characters a WOFF2 font can draw. Its character map is stored as it is, only compressed. */
export function charactersOf(font: Buffer): Set<number> {
  let at = 48; // the tables' list follows the header
  const size = () => {
    let n = 0;
    for (;;) {
      const byte = font[at++];
      n = n * 128 + (byte & 127);
      if (byte < 128) return n;
    }
  };
  let offset = 0;
  let cmap = -1;
  for (let tables = font.readUInt16BE(12); tables > 0; tables--) {
    const flags = font[at++];
    const tag = flags & 63;
    if (tag === 63) at += 4;
    let length = size();
    const isOutline = tag === 10 || tag === 11; // glyf and loca: transformed unless marked otherwise
    if (isOutline ? flags >> 6 !== 3 : flags >> 6 !== 0) length = size();
    if (tag === 0) cmap = offset;
    offset += length;
  }
  const data = brotliDecompressSync(font.subarray(at, at + font.readUInt32BE(20))).subarray(cmap);
  const found = new Set<number>();
  for (let i = 0; i < data.readUInt16BE(2); i++) {
    const table = data.subarray(data.readUInt32BE(8 + i * 8));
    if (table.readUInt16BE(0) !== 12) continue; // the format for characters above U+FFFF
    for (let group = 0; group < table.readUInt32BE(12); group++) {
      const start = table.readUInt32BE(16 + group * 12);
      const end = table.readUInt32BE(20 + group * 12);
      for (let code = start; code <= end; code++) found.add(code);
    }
  }
  return found;
}
