// For the tests of the site's own fonts: which characters a font file has.
import { brotliDecompressSync } from 'node:zlib';

type Range = readonly [start: number, end: number];

/** The ranges of characters in a map, by its format. */
const RANGES: Record<number, (table: Buffer) => Range[]> = {
  // for characters up to U+FFFF: a list of the last characters, then one of the first
  4: (table) => {
    const bytes = table.readUInt16BE(6);
    return Array.from({ length: bytes / 2 }, (_, i): Range => {
      const at = 14 + i * 2;
      return [table.readUInt16BE(at + bytes + 2), table.readUInt16BE(at)];
    }).filter(([start]) => start !== 0xffff);
  },
  // for characters above that too
  12: (table) =>
    Array.from({ length: table.readUInt32BE(12) }, (_, i): Range => {
      const at = 16 + i * 12;
      return [table.readUInt32BE(at), table.readUInt32BE(at + 4)];
    }),
};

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
    for (const [start, end] of RANGES[table.readUInt16BE(0)]?.(table) ?? [])
      for (let code = start; code <= end; code++) found.add(code);
  }
  return found;
}
