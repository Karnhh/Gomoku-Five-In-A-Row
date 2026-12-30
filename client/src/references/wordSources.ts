// Where the words of the translations were checked, as the references page lists them.

/** A collection of texts or words, and where it is. */
export interface WordSource {
  name: string;
  url: string;
}
const SMOL: WordSource = {
  name: 'SMOL (Google, CC BY 4.0)',
  url: 'https://huggingface.co/datasets/google/smol',
};
const FINEWEB: WordSource = {
  name: 'FineWeb-2 (Hugging Face, ODC-By 1.0)',
  url: 'https://huggingface.co/datasets/HuggingFaceFW/fineweb-2',
};
const GATITOS: WordSource = {
  name: 'GATITOS (Google, CC BY 4.0)',
  url: 'https://github.com/google-research/url-nlp',
};
const FLORES: WordSource = {
  name: 'FLORES-200 (Meta, CC BY-SA 4.0)',
  url: 'https://github.com/facebookresearch/flores',
};
const wikipedia = (code: string): WordSource => ({
  name: 'Wikipedia (CC BY-SA 4.0)',
  url: `https://${code}.wikipedia.org/`,
});
const wiktionary = (language: string): WordSource => ({
  name: 'Wiktionary',
  url: `https://en.wiktionary.org/wiki/Category:${language}_lemmas`,
});

/** Where the words of languages without a common spelling checker were looked up; `latin` is a name that all can read. */
export const LOOKED_UP: readonly (readonly [code: string, latin: string, ...sources: WordSource[]])[] = [
  ['bci', 'Baoulé', SMOL],
  ['yua', 'Maayat’aan', SMOL],
  [
    'udm',
    'Udmurt',
    {
      name: 'uniparser-udmurt (T. Arkhangelskiy, MIT)',
      url: 'https://github.com/timarkh/uniparser-grammar-udm',
    },
  ],
  ['ti', 'Tigrinya', { name: 'TLMD (F. Gaim et al., CC BY 4.0)', url: 'https://doi.org/10.5281/zenodo.5139094' }],
  [
    'ne',
    'Nepali',
    {
      name: 'Language Resources, Nepali lexicon (Google, CC BY 4.0)',
      url: 'https://github.com/google/language-resources',
    },
  ],
  ['te', 'Telugu', SMOL, wikipedia('te')],
  ['tcy', 'Tulu', SMOL, wikipedia('tcy')],
  ['sat', 'Santali', SMOL, wikipedia('sat')],
  ['ace', 'Acehnese', SMOL, wikipedia('ace')],
  ['cy', 'Welsh', wikipedia('cy')],
  ['it', 'Italian', wikipedia('it')],
  ['sm', 'Gagana Sāmoa', FINEWEB, wikipedia('sm')],
  ['ur', 'Urdu', wikipedia('ur')],
  ['nl', 'Nederlands', wikipedia('nl')],
  [
    'fr',
    'Français',
    wikipedia('fr'),
    { name: 'WikiPron (Wiktionary, CC BY-SA 4.0)', url: 'https://github.com/CUNY-CL/wikipron' },
    {
      name: 'Sténographie Duployé (1912)',
      url: 'https://commons.wikimedia.org/wiki/File:Stenographie_Duploye-1912-carte.jpg',
    },
  ],
  ['eu', 'Euskara', wikipedia('eu')],
  [
    'kok',
    'Konknni',
    GATITOS,
    FINEWEB,
    wikipedia('gom'),
    {
      name: 'Introducing the Goyakanadi Alphabet (S. S. Basty, L2/20-264)',
      url: 'https://www.unicode.org/L2/L2020/20264-goyakanadi.pdf',
    },
  ],
  ['sr', 'Srpski', wikipedia('sr')],
  ['pa', 'Punjabi', SMOL, GATITOS, wikipedia('pa'), wikipedia('pnb')],
  ['bho', 'Bhojpuri', GATITOS, FINEWEB, wikipedia('bh')],
  [
    'eo',
    'Esperanto',
    wikipedia('eo'),
    { name: 'La Ŝava Alfabeto (J. W. Starling)', url: 'http://esperanto.us/sxava_alfabeto/' },
  ],
  [
    'az',
    'Azərbaycanca',
    wikipedia('az'),
    wikipedia('azb'),
    {
      name: 'Aşıġ Arti Oġlı Defteri (S. Atalan, 2024)',
      url: 'https://doi.org/10.12981/mahder.1513836',
    },
  ],
  ['bik', 'Bikol', GATITOS, FINEWEB, wikipedia('bcl')],
  [
    'nus',
    'Thok Nath',
    GATITOS,
    FINEWEB,
    { name: 'OLDI Seed (CC BY-SA 4.0)', url: 'https://huggingface.co/datasets/openlanguagedata/oldi_seed' },
    {
      name: 'Nuer-English Dictionary (R. Huffman, 1929)',
      url: 'https://archive.org/details/nuerenglishdicti00huffuoft',
    },
  ],
  ['ban', 'Basa Bali', GATITOS, FINEWEB, wikipedia('ban')],
  ['tet', 'Tetun', GATITOS, FINEWEB, wikipedia('tet')],
  ['tn', 'Setswana', SMOL, FINEWEB, wikipedia('tn')],
  ['dv', 'Dhivehi', SMOL, FINEWEB, wikipedia('dv')],
  ['ar', 'Arabic', SMOL, wikipedia('ar')],
  ['tum', 'Chitumbuka', SMOL, GATITOS, FINEWEB, wikipedia('tum')],
  ['cnh', 'Laiholh', GATITOS, FINEWEB],
  ['bo', 'Bod-yig', SMOL, GATITOS, wikipedia('bo')],
  [
    'dz',
    'Dzongkha',
    GATITOS,
    FINEWEB,
    wikipedia('dz'),
    {
      name: 'Guide to Official Dzongkha Romanization (G. van Driem, 1991)',
      url: 'https://web.archive.org/web/20150923221236/http://www.dzongkha.gov.bt/publications/publication_pdf/1191-1.pdf',
    },
  ],
  ['tr', 'Türkçe', wikipedia('tr')],
  ['fi', 'Suomi', wikipedia('fi')],
  ['gl', 'Galego', wikipedia('gl')],
  ['mk', 'Makedonski', wikipedia('mk')],
  ['mi', 'Te Reo Māori', FINEWEB, wikipedia('mi')],
  ['bem', 'Ichibemba', SMOL, GATITOS, FINEWEB],
  ['bm-Latn', 'Bamanankan', SMOL, GATITOS, FINEWEB],
  ['jam', 'Patwa', GATITOS, FINEWEB, wikipedia('jam')],
  ['mai', 'Maithili', GATITOS, FINEWEB, wikipedia('mai')],
  ['iu-Latn', 'Inuktut', GATITOS, FINEWEB, wikipedia('iu')],
  ['bua', 'Buryaad', GATITOS, FINEWEB, wikipedia('bxr')],
  ['mh', 'Kajin Majel', GATITOS, FINEWEB, wikipedia('mh')],
  ['chk', 'Fóósun Chuuk', GATITOS, FINEWEB],
  ['nhe', 'Nahuatl', GATITOS, FINEWEB],
  ['sl', 'Slovenščina', wikipedia('sl')],
  ['is', 'Íslenska', SMOL, GATITOS, wikipedia('is')],
  ['ltg', 'Latgalīšu', GATITOS, FINEWEB, wikipedia('ltg')],
  ['ky', 'Kyrgyzcha', wikipedia('ky')],
  ['ckb', 'Kurdî (Soranî)', SMOL, GATITOS, wikipedia('ckb')],
  [
    'bal',
    'Balochi',
    GATITOS,
    { name: 'GlotCC (CIS, LMU Munich, CC0 1.0)', url: 'https://huggingface.co/datasets/cis-lmu/GlotCC-V1' },
    {
      name: 'Balochi spelling and grammar correction (R. Iqra, CC BY-SA 4.0)',
      url: 'https://huggingface.co/datasets/rashidiqra/balochi-spelling-grammar-correction',
    },
  ],
  ['bm-Nkoo', 'N’Ko', SMOL, GATITOS, FINEWEB, wikipedia('nqo')],
  ['su', 'Basa Sunda', wikipedia('su')],
  ['iba', 'Jaku Iban', GATITOS, FINEWEB, wikipedia('iba')],
  ['kek', 'Q’eqchi’', GATITOS, FINEWEB],
  ['zh-CN', 'Zhongwen', wikipedia('zh')],
  ['hi', 'Hindi', wikipedia('hi')],
  ['es', 'Español', wikipedia('es')],
  ['bn', 'Bangla', wikipedia('bn')],
  ['pt-BR', 'Português', wikipedia('pt')],
  ['id', 'Bahasa Indonesia', wikipedia('id')],
  ['ru', 'Russkiy', wikipedia('ru')],
  ['mr', 'Marathi', wikipedia('mr')],
  ['sw', 'Kiswahili', wikipedia('sw')],
  ['ha', 'Hausa', wikipedia('ha')],
  ['be', 'Belaruskaya', wikipedia('be')],
  ['no', 'Norsk', wikipedia('no')],
  ['gu', 'Gujarati', wikipedia('gu'), SMOL],
  ['pam', 'Kapampangan', GATITOS, FINEWEB, wikipedia('pam')],
  ['pap', 'Papiamentu', GATITOS, FINEWEB, wikipedia('pap')],
  ['ndc-ZW', 'ChiNdau', SMOL, FINEWEB],
  ['ce', 'Nokhchiyn', SMOL, FINEWEB],
  ['sa', 'Samskritam', SMOL, wikipedia('sa')],
  ['mam', 'Qyol Mam', GATITOS, FINEWEB],
  ['qu', 'Runasimi', SMOL, FINEWEB, wikipedia('qu')],
  ['zgh-Tfng', 'Tamazight', FLORES, SMOL, wikipedia('zgh')],
  ['sux-Xsux', 'Sumerian', wiktionary('Sumerian')],
  ['akk-Xsux', 'Akkadian', wiktionary('Akkadian')],
  [
    'en-Dsrt',
    'English (Deseret)',
    {
      name: 'CMU Pronouncing Dictionary (Carnegie Mellon University, BSD)',
      url: 'https://github.com/cmusphinx/cmudict',
    },
  ],
  ['zh-Bopo', 'Zhuyin', { name: 'pypinyin (MIT)', url: 'https://github.com/mozillazg/python-pinyin' }],
  [
    'su-Java',
    'Cacarakan',
    {
      name: 'Panduan Penulisan Cacarakan Sunda (I. Nurwansah)',
      url: 'https://ilhamnurwansah.wordpress.com/',
    },
  ],
];
