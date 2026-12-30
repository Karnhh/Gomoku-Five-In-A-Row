// For the tests of the site's own fonts: which characters a font file has.
// The format: https://www.w3.org/TR/WOFF2/ (the list of tables) and the OpenType specification (cmap).
import { brotliDecompressSync } from 'node:zlib';

/** Characters that follow each other, from the first to the last. */
type Range = readonly [start: number, end: number];

/** Bytes of a number in a font. */
const UINT16 = 2;
const UINT32 = 4;

/** The ranges of characters in a map, by its format. */
const RANGES: Record<number, (table: Buffer) => Range[]> = {
  // for characters up to U+FFFF: a list of the last characters, two empty bytes, then a list of the first
  4: (table) => {
    const bytes = table.readUInt16BE(6);
    const lasts = 14;
    const firsts = lasts + bytes + UINT16;
    const ranges = Array.from({ length: bytes / UINT16 }, (_, i): Range => {
      const at = i * UINT16;
      return [table.readUInt16BE(firsts + at), table.readUInt16BE(lasts + at)];
    });
    return ranges.filter(([start]) => start !== 0xffff); // the end of the list
  },
  // for characters above that too: groups of the first character, the last one and a glyph
  12: (table) => {
    const groups = 16;
    return Array.from({ length: table.readUInt32BE(12) }, (_, i): Range => {
      const at = groups + i * 3 * UINT32;
      return [table.readUInt32BE(at), table.readUInt32BE(at + UINT32)];
    });
  },
};

/** Where a WOFF2 file says how many tables it has and how long they are when compressed, and where their list begins. */
const HEADER = { tables: 12, compressedSize: 20, end: 48 };
/** The tables with a number of their own in the list: the map of characters, and the two with the outlines. */
const CMAP = 0;
const OUTLINES = [10, 11];
/** This number means that the table's name follows in letters. */
const OTHER_TABLE = 63;
/** Outlines that are stored as they are say so; every other table says if it is not. */
const PLAIN_OUTLINES = 3;

/** Reads the list of tables, one number after the other. */
class TableList {
  /** the byte that is read next, and after the last table the first one of the compressed data */
  at = HEADER.end;
  private readonly font: Buffer;

  constructor(font: Buffer) {
    this.font = font;
  }

  /** The next table: which one it is, and its size in the data. */
  next(): { table: number; size: number } {
    const flags = this.font[this.at++];
    const table = flags & 0b11_1111;
    const version = flags >> 6;
    if (table === OTHER_TABLE) this.at += UINT32;
    const size = this.number();
    const isTransformed = OUTLINES.includes(table) ? version !== PLAIN_OUTLINES : version !== 0;
    return { table, size: isTransformed ? this.number() : size };
  }

  /** A number of seven bits a byte; the first bit says that another byte follows. */
  private number(): number {
    let value = 0;
    let byte: number;
    do {
      byte = this.font[this.at++];
      value = value * 0b1000_0000 + (byte & 0b111_1111);
    } while (byte & 0b1000_0000);
    return value;
  }
}

/** All tables of a font behind the start of its map of characters, which is stored as it is, only compressed. */
function mapOf(font: Buffer): Buffer {
  const list = new TableList(font);
  let offset = 0;
  let start = 0;
  for (let i = 0; i < font.readUInt16BE(HEADER.tables); i++) {
    const { table, size } = list.next();
    if (table === CMAP) start = offset;
    offset += size;
  }
  const compressed = font.subarray(list.at, list.at + font.readUInt32BE(HEADER.compressedSize));
  return brotliDecompressSync(compressed).subarray(start);
}

/** The characters a WOFF2 font can draw. */
export function charactersOf(font: Buffer): Set<number> {
  const map = mapOf(font);
  const count = map.readUInt16BE(2);
  const found = new Set<number>();
  for (let i = 0; i < count; i++) {
    const table = map.subarray(map.readUInt32BE(8 * (i + 1)));
    for (const [start, end] of RANGES[table.readUInt16BE(0)]?.(table) ?? []) {
      for (let code = start; code <= end; code++) found.add(code);
    }
  }
  return found;
}
