// Which pictures the server accepts: how large they may be, and whether they are what they claim to be.

/** Longest data URL accepted. The page shrinks screenshots well below this. */
const MAX_IMAGE_CHARS = 3_500_000;
/** A PNG, JPEG or WebP picture as a base64 data URL. */
const IMAGE = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;
/** Base64 characters that hold the longest signature. */
const HEAD_CHARS = 24;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

const startsWith = (bytes: Buffer, signature: Buffer) => bytes.subarray(0, signature.length).equals(signature);

/** The first bytes every file of each picture type starts with. */
const SIGNATURES: Readonly<Record<string, (bytes: Buffer) => boolean>> = {
  png: (bytes) => startsWith(bytes, PNG_SIGNATURE),
  jpeg: (bytes) => startsWith(bytes, JPEG_SIGNATURE),
  // four bytes between the two words are the length of the file
  webp: (bytes) => /^RIFF[^]{4}WEBP/.test(bytes.toString('latin1')),
};

/** Is the picture larger than the page ever sends? */
export const isTooLarge = (dataUrl: string): boolean => dataUrl.length > MAX_IMAGE_CHARS;

/** Does the data URL really hold a picture of the type it claims (not just any data labelled as one)? */
export function isPicture(dataUrl: string): boolean {
  const [, type, data] = IMAGE.exec(dataUrl) ?? [];
  return type !== undefined && SIGNATURES[type](Buffer.from(data.slice(0, HEAD_CHARS), 'base64'));
}
