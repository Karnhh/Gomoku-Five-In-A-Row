// The font of the site, and the fonts for letters that it lacks. writeFontFaces.ts makes the rules of fontFaces.css from
// them.
// A browser fetches a file only when a page shows one of its letters.

/** A font for a script. */
interface ScriptFont {
  family: string;
  /** Paths from this folder or in a package: one for every weight, or one each for text and for headings. */
  files?: readonly string[];
  /** What devices call fonts of their own that do as well, for text and for headings. They come before the files. */
  installed?: readonly [text: readonly string[], headings: readonly string[]];
  /** The characters it is for, as in unicode-range but without "U+"; all of them if missing. */
  letters?: string;
  /** In percent, for letters that would look too small or too large beside digits and Latin ones. */
  size?: number;
  /** Until it is here, the text shows in another font. A font from this folder keeps its text empty for a moment. */
  hasStandIn?: true;
}

/** A font from this folder, or from open-fonts/, in the weights 400 and 700. */
const both = (path: string) => [`${path}-400.woff2`, `${path}-700.woff2`];
const single = (path: string) => [`${path}-400.woff2`];

/** Some weights of one part of a font from the package of its name. */
const packaged = (name: string, part: string, weights = [400, 600]) =>
  weights.map((weight) => `@fontsource/${name}/files/${name}-${part}-${weight}-normal.woff2`);

/** The package of a font called Noto Sans, and its part with the letters of the script. */
function notoSans(script: string): [name: string, part: string] {
  const part = script.toLowerCase().replaceAll(' ', '-');
  return [`noto-sans-${part}`, part];
}

const SITE_FONT = 'IBM Plex Sans Thai';
const PLEX_WEIGHTS = [400, 500, 600, 700];
/**
 * Letters of IBM Plex Sans, which has the same design and the same widths as the Thai one. They join the site's font
 * under its own name, so every list of fonts that names it gets them, also for the names in the language menu.
 */
const plex = (part: string, letters: string): ScriptFont => ({
  family: SITE_FONT,
  files: packaged('ibm-plex-sans', part, PLEX_WEIGHTS),
  letters,
});

/** Joiners and the dotted circle, which stand among the letters of India. */
const JOINERS = '200C-200D 25CC';
const HAN = '20 3000-30FF 3400-4DBF 4E00-9FFF FF00-FFEF';
const TIBETAN = 'F00-FFF';
const RUNES = '20 A0 16A0-16F8 FF10-FF19';

/** The ṭ of Hakha Chin, the ẍ of Mam, and the dotted letters of Santali and Sanskrit. */
const DOTTED_LETTERS = '1E0C-1E0D 1E24-1E25 1E36-1E37 1E42-1E47 1E5A-1E5D 1E62-1E63 1E6C-1E6D 1E8C-1E8D';
const MARKED_LETTERS = PLEX_WEIGHTS.map((weight) => `marked-letters/marked-letters-${weight}.woff2`);

// The packages of the fonts have stylesheets of their own. These rules ask for less: no file for a letter that no text
// has, and none a second time for the space, which is in every file.
const LATIN = '0-FF 0131 0152-0153 02BB-02BC 02C6 02DA 02DC 2000-206F 20AC 2122 2191 2193 2212 2215';
const VIETNAMESE =
  '0102-0103 0110-0111 0128-0129 0168-0169 01A0-01A1 01AF-01B0 0300-0301 0303-0304 0308-0309 0323 0329 1EA0-1EF9 20AB';
const CYRILLIC = '0301 0400-045F 0490-0491 04B0-04B1 2116';
const site = (part: string, letters: string): ScriptFont => ({
  family: SITE_FONT,
  files: packaged('ibm-plex-sans-thai', part, PLEX_WEIGHTS),
  letters,
});
/** Letters of the font for coordinates, codes and scores. */
const mono = (part: string, letters: string): ScriptFont => ({
  family: 'IBM Plex Mono',
  files: packaged('ibm-plex-mono', part, [500]),
  letters,
});

const SCRIPT_FONTS: readonly ScriptFont[] = [
  site('thai', '02D7 0303 0331 0E01-0E5B 200C-200D 25CC'),
  site('latin-ext', '0192 0237 02C7 02DD 2020 20A1-20AB 20AD-20BF 2113'),
  site('latin', LATIN),
  mono('cyrillic-ext', '0460-052F'),
  mono('cyrillic', CYRILLIC),
  mono('vietnamese', VIETNAMESE),
  mono('latin-ext', '0100-02BA 02BD-02C5 02C7-02CC 02CE-02D7 02DD-02FF 0304 0308 0329 1E00-1E9F 1EF2-1EFF 2020 2113'),
  mono('latin', LATIN),
  plex('vietnamese', VIETNAMESE),
  plex('cyrillic', CYRILLIC),
  plex('cyrillic-ext', '0460-048F 0492-04AF 04B2-052F'),
  // all but those that the file above has
  plex('latin-ext', '0100-0101 0104-010F 0112-0127 012A-0167 016A-017F 018F 0259 1E80-1E9E'),
  { family: SITE_FONT, files: MARKED_LETTERS, letters: DOTTED_LETTERS, hasStandIn: true },
  // with a name of its own, so that the α and β on the pages of other languages stay as they are
  { family: 'IBM Plex Sans Greek', files: packaged('ibm-plex-sans', 'greek', PLEX_WEIGHTS) },

  // Every current system has a font for these. Only where there is none (some Linux) the browser fetches ours, if
  // there is one.
  {
    family: 'Japanese',
    installed: [
      ['HiraginoSans-W4', 'HiraginoSans-W3', 'NotoSansCJKjp-Regular', 'NotoSansJP-Regular', 'BIZ UDPGothic', 'Meiryo'],
      ['HiraginoSans-W6', 'NotoSansCJKjp-Bold', 'NotoSansJP-Bold', 'BIZ UDPGothic Bold', 'Meiryo Bold'],
    ],
    letters: HAN,
  },
  {
    family: 'Cantonese',
    installed: [
      ['PingFangHK-Regular', 'PingFang HK', 'NotoSansCJKhk-Regular', 'NotoSansHK-Regular', 'Microsoft JhengHei'],
      [
        ...['PingFangHK-Semibold', 'PingFang HK Semibold', 'NotoSansCJKhk-Bold', 'NotoSansHK-Bold'],
        'Microsoft JhengHei Bold',
      ],
    ],
    letters: HAN,
  },
  {
    family: 'Chinese',
    installed: [
      ['PingFangSC-Regular', 'PingFang SC', 'NotoSansCJKsc-Regular', 'NotoSansSC-Regular', 'Microsoft YaHei'],
      [
        ...['PingFangSC-Semibold', 'PingFang SC Semibold', 'NotoSansCJKsc-Bold', 'NotoSansSC-Bold'],
        'Microsoft YaHei Bold',
      ],
    ],
    letters: HAN,
  },
  {
    family: 'Traditional Chinese',
    installed: [
      ['PingFangTC-Regular', 'PingFang TC', 'NotoSansCJKtc-Regular', 'NotoSansTC-Regular', 'Microsoft JhengHei'],
      [
        ...['PingFangTC-Semibold', 'PingFang TC Semibold', 'NotoSansCJKtc-Bold', 'NotoSansTC-Bold'],
        'Microsoft JhengHei Bold',
      ],
    ],
    letters: HAN,
  },
  {
    family: 'Korean',
    installed: [
      ['AppleSDGothicNeo-Regular', 'NotoSansCJKkr-Regular', 'NotoSansKR-Regular', 'Malgun Gothic'],
      ['AppleSDGothicNeo-Bold', 'NotoSansCJKkr-Bold', 'NotoSansKR-Bold', 'Malgun Gothic Bold'],
    ],
    letters: '20 1100-11FF 3130-318F AC00-D7A3',
  },
  {
    family: 'Ethiopic',
    files: packaged('noto-sans-ethiopic', 'ethiopic', [400, 700]),
    installed: [
      ['KefaIII-Regular', 'Kefa-Regular', 'NotoSansEthiopic-Regular', 'Noto Sans Ethiopic', 'Ebrima', 'Nyala'],
      ['KefaIII-Bold', 'Kefa-Bold', 'NotoSansEthiopic-Bold', 'Noto Sans Ethiopic Bold', 'Ebrima Bold'],
    ],
    letters: '1200-139F 2D80-2DDF AB00-AB2F',
  },
  {
    family: 'Devanagari',
    files: packaged('ibm-plex-sans-devanagari', 'devanagari'),
    installed: [
      [
        ...['KohinoorDevanagari-Regular', 'NotoSansDevanagari-Regular', 'Noto Sans Devanagari', 'Nirmala UI'],
        'DevanagariSangamMN',
      ],
      [
        ...['KohinoorDevanagari-Semibold', 'NotoSansDevanagari-SemiBold', 'NotoSansDevanagari-Bold'],
        ...['Noto Sans Devanagari Bold', 'Nirmala UI Bold', 'DevanagariSangamMN-Bold'],
      ],
    ],
    letters: `0900-097F 1CD0-1CF9 A8E0-A8FF ${JOINERS}`,
  },
  {
    family: 'Bengali',
    files: packaged('noto-sans-bengali', 'bengali'),
    installed: [
      ['KohinoorBangla-Regular', 'NotoSansBengali-Regular', 'Noto Sans Bengali', 'Nirmala UI', 'BanglaSangamMN'],
      [
        ...['KohinoorBangla-Semibold', 'KohinoorBangla-Bold', 'NotoSansBengali-SemiBold', 'NotoSansBengali-Bold'],
        ...['Noto Sans Bengali Bold', 'Nirmala UI Bold', 'BanglaSangamMN-Bold'],
      ],
    ],
    letters: `0980-09FF 0964-0965 ${JOINERS}`,
  },
  {
    family: 'Gujarati',
    files: packaged('noto-sans-gujarati', 'gujarati'),
    installed: [
      ['KohinoorGujarati-Regular', 'NotoSansGujarati-Regular', 'Noto Sans Gujarati', 'Nirmala UI', 'GujaratiSangamMN'],
      [
        ...['KohinoorGujarati-Semibold', 'KohinoorGujarati-Bold', 'NotoSansGujarati-SemiBold'],
        ...['NotoSansGujarati-Bold', 'Noto Sans Gujarati Bold', 'Nirmala UI Bold', 'GujaratiSangamMN-Bold'],
      ],
    ],
    letters: `0A80-0AFF 0964-0965 ${JOINERS}`,
  },
  {
    family: 'Gurmukhi',
    files: packaged('noto-sans-gurmukhi', 'gurmukhi'),
    installed: [
      ['NotoSansGurmukhi-Regular', 'Noto Sans Gurmukhi', 'Nirmala UI', 'GurmukhiMN'],
      [
        ...['NotoSansGurmukhi-SemiBold', 'NotoSansGurmukhi-Bold', 'Noto Sans Gurmukhi Bold', 'Nirmala UI Bold'],
        'GurmukhiMN-Bold',
      ],
    ],
    letters: `0A00-0A7F 0964-0965 ${JOINERS}`,
  },
  {
    family: 'Telugu',
    files: packaged('noto-sans-telugu', 'telugu'),
    installed: [
      ['KohinoorTelugu-Regular', 'NotoSansTelugu-Regular', 'Noto Sans Telugu', 'Nirmala UI', 'TeluguSangamMN'],
      [
        ...['KohinoorTelugu-Semibold', 'KohinoorTelugu-Bold', 'NotoSansTelugu-SemiBold', 'NotoSansTelugu-Bold'],
        ...['Noto Sans Telugu Bold', 'Nirmala UI Bold', 'TeluguSangamMN-Bold'],
      ],
    ],
    letters: `0C00-0C7F ${JOINERS}`,
  },
  {
    family: 'Kannada',
    files: packaged('noto-sans-kannada', 'kannada'),
    installed: [
      ['NotoSansKannada-Regular', 'Noto Sans Kannada', 'Nirmala UI', 'KannadaSangamMN'],
      [
        ...['NotoSansKannada-SemiBold', 'NotoSansKannada-Bold', 'Noto Sans Kannada Bold', 'Nirmala UI Bold'],
        'KannadaSangamMN-Bold',
      ],
    ],
    letters: `0C80-0CFF ${JOINERS}`,
  },
  {
    family: 'Malayalam',
    files: packaged('noto-sans-malayalam', 'malayalam'),
    installed: [
      ['NotoSansMalayalam-Regular', 'Noto Sans Malayalam', 'Nirmala UI', 'MalayalamSangamMN'],
      [
        ...['NotoSansMalayalam-SemiBold', 'NotoSansMalayalam-Bold', 'Noto Sans Malayalam Bold', 'Nirmala UI Bold'],
        'MalayalamSangamMN-Bold',
      ],
    ],
    letters: `0D00-0D7F ${JOINERS}`,
  },
  {
    family: 'Sinhala',
    files: packaged('noto-sans-sinhala', 'sinhala'),
    installed: [
      ['NotoSansSinhala-Regular', 'Noto Sans Sinhala', 'Nirmala UI', 'SinhalaSangamMN'],
      [
        ...['NotoSansSinhala-SemiBold', 'NotoSansSinhala-Bold', 'Noto Sans Sinhala Bold', 'Nirmala UI Bold'],
        'SinhalaSangamMN-Bold',
      ],
    ],
    letters: `0D80-0DFF ${JOINERS}`,
    size: 92, // its letters are wide
  },
  {
    family: 'Odia',
    files: packaged('noto-sans-oriya', 'oriya'),
    installed: [
      ['NotoSansOriya-Regular', 'Noto Sans Oriya', 'Nirmala UI', 'OriyaSangamMN'],
      [
        ...['NotoSansOriya-SemiBold', 'NotoSansOriya-Bold', 'Noto Sans Oriya Bold', 'Nirmala UI Bold'],
        'OriyaSangamMN-Bold',
      ],
    ],
    letters: `0B00-0B7F 0964-0965 ${JOINERS}`,
  },
  {
    family: 'Syllabics',
    files: packaged('noto-sans-canadian-aboriginal', 'canadian-aboriginal'),
    installed: [
      ['NotoSansCanadianAboriginal-Regular', 'Noto Sans Canadian Aboriginal', 'Gadugi', 'EuphemiaUCAS'],
      [
        ...['NotoSansCanadianAboriginal-SemiBold', 'NotoSansCanadianAboriginal-Bold'],
        ...['Noto Sans Canadian Aboriginal Bold', 'Gadugi Bold', 'EuphemiaUCAS-Bold'],
      ],
    ],
    letters: '1400-167F',
    size: 92, // its triangles are wider than letters
  },
  {
    family: 'Armenian',
    files: packaged('noto-sans-armenian', 'armenian'),
    installed: [
      ['NotoSansArmenian-Regular', 'Noto Sans Armenian', 'Segoe UI', 'Mshtakan'],
      [
        ...['NotoSansArmenian-SemiBold', 'NotoSansArmenian-Bold', 'Noto Sans Armenian Bold', 'Segoe UI Bold'],
        'Mshtakan Bold',
      ],
    ],
    letters: '0530-058F',
  },

  // Many devices have no font for these, or only one without bold.
  { family: 'Noto Sans Ol Chiki', files: packaged('noto-sans-ol-chiki', 'ol-chiki'), letters: '1C50-1C7F' },
  { family: 'Noto Sans Thaana', files: packaged('noto-sans-thaana', 'thaana'), letters: '0780-07BF', size: 118 },
  { family: 'Sundanese', files: packaged('noto-sans-sundanese', 'sundanese'), letters: '1B80-1BBF', size: 94 },
  { family: 'Tirhuta', files: packaged('noto-sans-tirhuta', 'tirhuta', [400]), letters: '11480-114DF 0964-0965' },
  ...[
    { name: 'Newa', letters: '11400-1147F' },
    { name: 'Sharada', letters: '11180-111DF' },
    { name: 'Siddham', letters: '11580-115FF' },
    { name: 'Brahmi', letters: '11000-1107F' },
    { name: 'Nandinagari', letters: '119A0-119FF 0964-0965' },
    { name: 'Glagolitic', letters: '2C00-2C5F', size: 88 },
    { name: 'Gothic', letters: '10330-1034F 308', size: 92 },
    { name: 'Deseret', letters: '10400-1044F' },
    { name: 'Old Turkic', letters: '10C00-10C4F 205A' },
    { name: 'Manichaean', letters: '10AC0-10AFF', size: 92 },
    { name: 'Cypriot', letters: '10800-1083F' },
  ].map(({ name, ...font }) => ({ family: name, files: packaged(...notoSans(name), [400]), ...font })),
  { family: 'Sylheti Nagri', files: packaged('noto-sans-syloti-nagri', 'syloti-nagri', [400]), letters: 'A800-A82F' },
  { family: 'Khojki', files: packaged('noto-serif-khojki', 'khojki'), letters: '11200-1124F' },
  { family: 'Javanese', files: packaged('noto-sans-javanese', 'javanese'), letters: 'A980-A9DF 200C-200D', size: 84 },
  { family: 'Nuskhuri', files: packaged('noto-serif-georgian', 'georgian'), letters: '10A0-10CF 2D00-2D2F' },
  { family: 'Braille', files: packaged('noto-sans-symbols-2', 'braille', [400]), letters: '2800-28FF' },
  { family: 'Noto Sans Tifinagh', files: packaged('noto-sans-tifinagh', 'tifinagh', [400]), letters: '2D30-2D7F' },

  // No device has these: open-fonts/ says where they come from, and the others were drawn for this site.
  { family: 'Kufic', files: both('open-fonts/kufic'), size: 112 },
  { family: 'Judeo-Arabic', files: both('open-fonts/hebrew'), letters: '5C4 5D0-5EA', size: 112 },
  { family: 'Garshuni', files: both('open-fonts/garshuni'), letters: '307-308 710-74F', size: 120 },
  { family: 'Samaritan', files: single('open-fonts/samaritan'), letters: '800-83F', size: 74 },
  { family: 'Nabataean', files: single('open-fonts/nabataean'), letters: '10880-108AF' },
  { family: 'South Arabian', files: single('open-fonts/south-arabian'), letters: '10A60-10A7F' },
  { family: 'Safaitic', files: both('arabic/safaitic'), letters: '10A80-10A9F' },
  { family: 'Psalm Greek', files: both('open-fonts/greek'), letters: '391-3CE 1F01 1F31 1F51 1FE6', size: 84 },
  { family: 'Irulegi', files: both('basque/irulegi'), letters: 'FF21-FF5A' },
  { family: 'Blackletter', files: both('open-fonts/blackletter'), size: 112 },
  { family: 'Civilite', files: both('french/civilite'), size: 124 },
  { family: 'Duployan', files: both('open-fonts/duployan'), letters: '1BC00-1BC9F 2E3C' },
  {
    family: 'Noto Sans Cuneiform',
    files: ['cuneiform/noto-sans-cuneiform.woff2'],
    letters: '20 A0 12000-1247F',
  },
  {
    family: 'Noto Sans Egyptian Hieroglyphs',
    files: ['egyptian/noto-sans-egyptian-hieroglyphs.woff2'],
    letters: '20 A0 13000-1342F',
    size: 125, // birds and people need more room than letters
  },
  { family: 'Modi', files: single('open-fonts/modi'), letters: '11600-1165F', size: 118 },
  { family: 'Kandevi', files: both('konkani/kandevi'), letters: '0900-097F', size: 112 },
  { family: 'Tigalari', files: both('tulu/tigalari'), letters: '11380-113FF', size: 108 },
  { family: 'Kulitan', files: both('kapampangan/kulitan'), letters: '1700-171F 200C', size: 124 },
  { family: 'Lai Sue Thai', files: both('lai-sue-thai/lai-sue-thai'), letters: 'E01-E5B 200B-200D 2060' },
  {
    family: 'Maya Blocks',
    files: both('maya/maya-blocks'),
    letters: '20 A0 2BC FF41-FF5A 1D2E0-1D2F3',
    size: 118, // a block holds two signs
  },
  { family: 'Oracle Bone Early', files: both('oracle-bone/oracle-bone-early'), letters: '20 A0 4E00-9FFF', size: 128 },
  { family: 'Oracle Bone Late', files: both('oracle-bone/oracle-bone-late'), letters: '20 A0 4E00-9FFF', size: 122 },
  { family: 'Grantha', files: single('open-fonts/grantha'), letters: '11300-1137F 0964-0965 200C', size: 84 },
  { family: 'Mahajani', files: single('open-fonts/mahajani'), letters: '11150-1117F', size: 112 },
  { family: 'Kaithi', files: single('open-fonts/kaithi'), letters: '11080-110CF', size: 112 },
  { family: 'Shavian', files: single('open-fonts/shavian'), letters: '10450-1047F', size: 108 },
  { family: 'Balinese', files: both('open-fonts/balinese'), letters: '1B00-1B7F 200C' },
  { family: 'Basahan', files: single('open-fonts/basahan'), letters: '1700-171F 1735-1736', size: 112 },
  { family: 'NKo', files: single('open-fonts/nko'), letters: '07C0-07FF' },
  { family: 'Sudanic', files: both('open-fonts/sudanic'), letters: '0600-06FF 0750-077F 200C-200D' },
  { family: 'Runes', files: both('runes/runes'), letters: RUNES },
  { family: 'Runes Staveless', files: both('runes/runes-staveless'), letters: RUNES, size: 118 },
  { family: 'Runes Dalarna', files: both('runes/runes-dalarna'), letters: '20 A0 308 30A 16A0-16F8' },
  { family: 'Samoan Glottal Stop', files: both('samoan/glottal-stop'), letters: '2BB', hasStandIn: true },
  // Marshallese: M N O m n o and the marks
  { family: 'Marked Letters', files: MARKED_LETTERS, letters: '4D-4F 6D-6F 304 327' },
  { family: 'Tibetan', files: both('open-fonts/tibetan'), letters: TIBETAN, size: 112 },
  { family: 'Ume', files: both('open-fonts/ume'), letters: TIBETAN, size: 112 },
  { family: 'Phags-pa', files: single('open-fonts/phags-pa'), letters: 'A840-A87F' },
  { family: 'Soyombo', files: single('open-fonts/soyombo'), letters: '11A50-11AAF' },
  { family: 'Zanabazar', files: single('open-fonts/zanabazar'), letters: '11A00-11A4F' },
  { family: 'Bhutanese', files: single('open-fonts/bhutanese'), letters: TIBETAN, size: 112 },
  { family: 'Joyig', files: single('open-fonts/joyig'), letters: TIBETAN, size: 146 },
  { family: 'Mwangwego', files: single('open-fonts/mwangwego'), letters: '16E00-16E3F', size: 116 },
];

/** Which weights of a text each file of a font is for, by how many files there are. One is for all of them. */
const WEIGHTS: Readonly<Record<number, readonly (string | undefined)[]>> = {
  1: [undefined],
  2: ['100 500', '600 900'],
  4: PLEX_WEIGHTS.map(String),
};

const sourceOf = (file: string): string => `url('${file.startsWith('@') ? file : `./${file}`}') format('woff2')`;

/** The rules of a font, one for each of its weights. */
function rulesOf({ family, files = [], installed = [[], []], letters, size, hasStandIn }: ScriptFont): string[] {
  // Fonts of other sites' packages are for scripts that most devices can draw meanwhile.
  const waits = !hasStandIn && files.some((file) => !file.startsWith('@'));
  const weights = WEIGHTS[files.length || installed.length];
  return weights.map((weight, i) => {
    const sources = [...(installed[i] ?? []).map((name) => `local('${name}')`), ...files.slice(i, i + 1).map(sourceOf)];
    const declarations = {
      'font-family': `'${family}'`,
      'font-weight': weight,
      'font-display': files.length ? (waits && 'block') || 'swap' : undefined,
      'size-adjust': size && `${size}%`,
      src: sources.join(', '),
      'unicode-range': letters?.replace(/\S+/g, 'U+$&').replaceAll(' ', ', '),
    };
    const lines = Object.entries(declarations).filter(([, value]) => value);
    return `@font-face { ${lines.map(([name, value]) => `${name}: ${value};`).join(' ')} }`;
  });
}

/** The files of a font that this site has, and whether it is for a character. For the tests. */
export function fontNamed(family: string): { files: readonly string[]; isFor: (character: string) => boolean } {
  const fonts = SCRIPT_FONTS.filter((font) => font.family === family);
  const ranges = fonts.flatMap(({ letters }) =>
    (letters ?? '0-10FFFF').split(' ').map((range) => range.split('-').map((code) => Number.parseInt(code, 16))),
  );
  return {
    files: fonts.flatMap(({ files = [] }) => files),
    isFor: (character) => {
      const code = character.codePointAt(0) ?? 0;
      return ranges.some(([first, last = first]) => first <= code && code <= last);
    },
  };
}

/** fontFaces.css, before it is laid out. */
export const fontFaces = (): string => SCRIPT_FONTS.flatMap(rulesOf).join('\n');
