// The site's languages, which one to start in, and where the choice is saved. To add a language, see
// locales/README.md.
import { withoutAccents } from '@gomoku/shared/text';
import { searchKey } from './lai-sue-thai/spelling.ts';
import { NAMES_IN_RUNES } from './runes/names.ts';

/** One entry in the language menu. */
export interface Language {
  /** BCP 47 tag; a language written in two scripts gets one entry per script (pa-Guru, pa-Arab). */
  code: string;
  /** Its name in the language itself, so its readers can find it whatever the page is in. */
  name: string;
  /** What small screens show instead of the start of the code. */
  short?: string;
  /** Its name in the page's language, for one that browsers have no name for. */
  meaning?: string;
  /** Its name in other languages, before what the browser says: Chrome lacks many small languages. */
  names?: Partial<Record<string, string>>;
  /** A language that writes numbers the same way, for browsers that do not know this one. */
  numbersLike?: string;
  /** A language with the same plural forms, if browsers have no plural rules for this one. */
  pluralsLike?: string;
  /** Still being translated: shown on local and dev sites only. */
  draft?: boolean;
}

/** Every language with a folder in locales/. */
export const allLanguages = [
  { code: 'th', name: 'ไทย', names: { 'th-x-laisue': 'คำ\u200bไท\u200bใหม่' } },
  {
    code: 'th-x-laisue', // the script of the Sukhothai age, which has no code of its own
    name: 'ลาย\u200bสื\u200bไท',
    short: 'LST',
    names: {
      th: 'ลายสือไท (สุโขทัย)',
      'th-x-laisue': 'ลาย\u200bสื\u200bไท',
      en: 'Lai Sue Thai (Sukhothai)',
      de: 'Lai Sue Thai (Sukhothai)',
      sv: 'lai sue thai (Sukhothai)',
      pl: 'lai sue thai (Sukhothai)',
      fa: 'لای سو تای (سوکوتای)',
      ka: 'ლაი სიე ტაი (სუკოთაი)',
      ja: 'ラーイスータイ（スコータイ文字）',
      ko: '라이스타이 (수코타이 문자)',
      yue: '素可泰古泰文',
      vi: 'Lai Sue Thai (chữ Sukhothai)',
      udm: 'лай сы тай (Сукхотхай)',
      ti: 'ላይ ሱ ታይ (ሱክሆታይ)',
      ne: 'लाई सु थाई (सुखोथाई)',
      te: 'లాయ్ సూ థాయ్ (సుఖోథాయ్)',
      ace: 'Lai Sue Thai (Sukhothai)',
      sat: 'ᱞᱟᱭ ᱥᱩ ᱛᱷᱟᱭ (ᱥᱩᱠᱷᱚᱛᱷᱟᱭ)',
      yua: 'Lai Sue Thai (Sukhothai)',
      'yua-Maya': 'ｌａｙｉ ｓｕｙｕ ｔａｙｉ (ｓｕｋｏｔａｉ)',
    },
    numbersLike: 'th-u-nu-thai',
    pluralsLike: 'th',
  },
  { code: 'en-US', name: 'English (US)', names: { 'th-x-laisue': 'องงก\u0e3aริด อเมริกา' } },
  { code: 'en-GB', name: 'English (UK)', names: { 'th-x-laisue': 'องงก\u0e3aริด บ\u0e3aริเตน' } },
  { code: 'de', name: 'Deutsch', names: { 'th-x-laisue': 'เยอรมนน' } },
  { code: 'sv', name: 'Svenska', names: { 'th-x-laisue': 'สวีเดน' } },
  { code: 'pl', name: 'Polski', names: { 'th-x-laisue': 'โปแลน' } },
  {
    code: 'fur',
    name: 'Furlan',
    names: {
      th: 'ฟรูลี',
      'th-x-laisue': 'ฟ\u0e3aรูลี',
      en: 'Friulian',
      de: 'Friaulisch',
      sv: 'friuliska',
      pl: 'friulski',
      fa: 'فریولیایی',
      ka: 'ფრიულური',
      ja: 'フリウリ語',
      ko: '프리울리어',
      yue: '弗留利文',
      vi: 'Tiếng Friuli',
      ti: 'ፍሪዩልኛ',
      ne: 'फ्रियुलियन',
      te: 'ఫ్రియులియన్',
      ace: 'Friulia',
      sat: 'ᱯᱷᱨᱤᱭᱩᱞᱤᱭᱟᱱ',
      yua: 'Friulano',
      'yua-Maya': 'ｐｉｌｉｕｌａｎｏ',
    },
    numbersLike: 'it',
  },
  {
    code: 'hrx', // Wiesemann's spelling, written as it sounds
    name: 'Hunsrik',
    names: {
      th: 'ฮุนสริก ตามเสียง',
      'th-x-laisue': 'หุนส\u0e3aริก ตาม\u200bสยง',
      en: 'Hunsrik, phonetic',
      de: 'Hunsrückisch, lautnah',
      fa: 'هونسریکی، آوایی',
      ja: 'フンスリック語・表音式',
      ko: '훈스리크어 (발음식)',
      sv: 'hunsrik, ljudenlig',
      yue: '洪斯呂克文，拼音式',
      pl: 'hunsrik, zapis fonetyczny',
      ka: 'ჰუნსრიკული, ფონეტიკური',
      vi: 'Tiếng Hunsrik, viết theo âm',
      ti: 'ሁንስሪክኛ (ከም ዝድመጽ)',
      ne: 'हुन्स्रिक (उच्चारणअनुसार)',
      te: 'హున్స్‌రిక్ (ఉచ్చారణ ప్రకారం)',
      ace: 'Hunsrik (meunurot su)',
      sat: 'ᱦᱩᱱᱥᱨᱤᱠ (ᱥᱟᱰᱮ ᱞᱮᱠᱟ)',
      yua: 'Hunsrik, je’ex u yu’ubike’',
      'yua-Maya': 'ｕｎｕｓｕｌｉｋｉ, ｊｅｅｘｅ ｕ ｙｕｕｂｉｋｅｅ',
    },
    numbersLike: 'pt',
    pluralsLike: 'de',
  },
  {
    code: 'hrx-x-boll', // Boll's spelling; the registry has no variant of hrx, so the tag is a private one
    name: 'Hunsrickisch',
    names: {
      th: 'ฮุนสริก แบบเยอรมัน',
      'th-x-laisue': 'หุนส\u0e3aริก แบบ\u200bเยอรมนน',
      en: 'Hunsrik, German style',
      de: 'Hunsrückisch, deutschnah',
      fa: 'هونسریکی، به سبک آلمانی',
      ja: 'フンスリック語・ドイツ語式',
      ko: '훈스리크어 (독일어식)',
      sv: 'hunsrik, tyskliknande',
      yue: '洪斯呂克文，德文式',
      pl: 'hunsrik, zapis niemiecki',
      ka: 'ჰუნსრიკული, გერმანული',
      vi: 'Tiếng Hunsrik, viết kiểu Đức',
      ti: 'ሁንስሪክኛ (ከም ጀርመን)',
      ne: 'हुन्स्रिक (जर्मनजस्तै)',
      te: 'హున్స్‌రిక్ (జర్మన్ శైలి)',
      ace: 'Hunsrik (cara Jeureuman)',
      sat: 'ᱦᱩᱱᱥᱨᱤᱠ (ᱡᱟᱨᱢᱟᱱ ᱞᱮᱠᱟ)',
      yua: 'Hunsrik, bey alemane’',
      'yua-Maya': 'ｕｎｕｓｕｌｉｋｉ, ｂｅｙｅ ａｌｅｍａｎｅｅ',
    },
    numbersLike: 'pt',
    pluralsLike: 'de',
  },
  {
    code: 'udm',
    name: 'Удмурт',
    names: {
      th: 'อุดมูร์ต',
      'th-x-laisue': 'อุดมูด',
      en: 'Udmurt',
      de: 'Udmurtisch',
      sv: 'udmurtiska',
      pl: 'udmurcki',
      fa: 'اودمورتی',
      ka: 'უდმურტული',
      vi: 'Tiếng Udmurt',
      ja: 'ウドムルト語',
      ko: '우드무르트어',
      yue: '烏德穆爾特文',
      ti: 'ኡድሙርት',
      ne: 'उद्मुर्त',
      te: 'ఉద్ముర్త్',
      ace: 'Udmurt',
      sat: 'ᱩᱫᱢᱩᱨᱛ',
      yua: 'Udmurt',
      'yua-Maya': 'ｕｔｕｍｕｌｕｔｕ',
    },
    numbersLike: 'ru', // 10 000 and 0,45
    pluralsLike: 'id', // one form: a noun after a number stays as it is
  },
  { code: 'fa', name: 'فارسی', names: { 'th-x-laisue': 'เปอชียย' } },
  { code: 'ka', name: 'ქართული', names: { 'th-x-laisue': 'จอจียย' }, numbersLike: 'pl' }, // 85 821,5; Chrome does not know it
  {
    code: 'bci',
    name: 'Wawle',
    names: {
      th: 'เบาเล',
      'th-x-laisue': 'เบาเล',
      en: 'Baoulé',
      de: 'Baule',
      pl: 'baule',
      fa: 'بائوله',
      ka: 'ბაულე',
      ja: 'バウレ語',
      ko: '바울레어',
      sv: 'baule',
      yue: '鮑勒文',
      vi: 'Tiếng Baoulé',
      udm: 'бауле',
      ti: 'ባውለ',
      ne: 'बाउले',
      te: 'బావులే',
      ace: 'Baulé',
      sat: 'ᱵᱟᱣᱞᱮ',
      yua: 'Baulé',
      'yua-Maya': 'ｂａｕｌｅ',
    },
    numbersLike: 'fr',
    pluralsLike: 'id', // one form: a word after the noun shows the number
  },
  {
    code: 'ss',
    name: 'siSwati',
    names: {
      th: 'สวาติ',
      'th-x-laisue': 'สวาตี',
      en: 'Swati',
      de: 'Swazi',
      sv: 'swazi',
      pl: 'suazi',
      fa: 'سوازیایی',
      ka: 'სუატი',
      ja: 'スワジ語',
      ko: '스와티어',
      yue: '史瓦濟文',
      vi: 'Tiếng Swati',
      ti: 'ስዋቲ',
      ne: 'स्वाती',
      te: 'స్వాతి',
      ace: 'Swati',
      sat: 'ᱥᱣᱟᱛᱤ',
      yua: 'Suati',
      'yua-Maya': 'ｓｕａｔｉ',
    },
    numbersLike: 'af', // 1 234,5
  },
  {
    code: 'ti',
    name: 'ትግርኛ',
    names: {
      th: 'ติกรินยา',
      'th-x-laisue': 'ติก\u0e3aรินยา',
      ka: 'ტიგრინია',
      yue: '提格利尼亞文',
      ne: 'टिग्रिन्या',
      udm: 'тигринья',
      te: 'టిగ్రిన్యా',
      ace: 'Tigrinya',
      sat: 'ᱛᱤᱜᱨᱤᱱᱤᱭᱟ',
      yua: 'Tigriña',
      'yua-Maya': 'ｔｉｋｉｌｉｎａ',
    },
  },
  {
    code: 'ne',
    name: 'नेपाली',
    names: {
      'th-x-laisue': 'เนปาล',
      ka: 'ნეპალური',
      yue: '尼泊爾文',
      udm: 'непал',
      ace: 'Nèpal',
      sat: 'ᱱᱮᱯᱟᱞᱤ',
      yua: 'Nepalí',
      'yua-Maya': 'ｎｅｐａｌｉ',
    },
    numbersLike: 'hi-u-nu-deva',
  },
  {
    code: 'te',
    name: 'తెలుగు',
    names: {
      'th-x-laisue': 'เตลูกู',
      ka: 'ტელუგუ',
      yue: '泰盧固文',
      ne: 'तेलुगु',
      udm: 'телугу',
      ace: 'Telugu',
      sat: 'ᱛᱮᱞᱩᱜᱩ',
      yua: 'Telugu',
      'yua-Maya': 'ｔｅｌｕｋｕ',
    },
  },
  {
    code: 'sat',
    name: 'ᱥᱟᱱᱛᱟᱲᱤ',
    names: {
      th: 'สันตาลี',
      'th-x-laisue': 'สนนตาลี',
      en: 'Santali',
      de: 'Santali',
      sv: 'santali',
      pl: 'santali',
      fa: 'سانتالی',
      ka: 'სანტალი',
      ja: 'サンタル語',
      ko: '산탈리어',
      yue: '桑塔爾文',
      vi: 'Tiếng Santal',
      udm: 'сантали',
      ti: 'ሳንታሊ',
      ne: 'सन्थाली',
      te: 'సంతాలీ',
      ace: 'Santali',
      yua: 'Santali',
      'yua-Maya': 'ｓａｎａｔａｌｉ',
    },
    numbersLike: 'en-u-nu-olck', // ᱑,᱒᱓᱔.᱕
    pluralsLike: 'he', // one, two and more
  },
  { code: 'vi', name: 'Tiếng Việt', names: { 'th-x-laisue': 'วยดนาม' } },
  {
    code: 'ace',
    name: 'Bahsa Acèh',
    names: {
      th: 'อาเจะห์',
      'th-x-laisue': 'อาเจะ',
      en: 'Acehnese',
      de: 'Acehnesisch',
      sv: 'acehnesiska',
      pl: 'aceh',
      fa: 'آچه‌ای',
      ka: 'აჩეხური',
      ja: 'アチェ語',
      ko: '아체어',
      yue: '亞齊文',
      vi: 'Tiếng Aceh',
      udm: 'аче',
      ti: 'ኣቸህ',
      ne: 'आचेनी',
      te: 'ఆచెనీస్',
      sat: 'ᱟᱪᱮᱦ',
      yua: 'Achenés',
      'yua-Maya': 'ａｃｈｅｎｅｓｅ',
    },
    numbersLike: 'id', // 10.000 and 0,45
    pluralsLike: 'id', // one form
  },
  { code: 'yue', name: '廣東話', names: { 'th-x-laisue': 'กวางตุ้ง' } },
  { code: 'ja', name: '日本語', names: { 'th-x-laisue': 'ญี่ปุ่น' } },
  { code: 'ko', name: '한국어', names: { 'th-x-laisue': 'เกาหลี' } },
  {
    code: 'ty',
    name: 'Reo Tahiti',
    names: {
      th: 'ตาฮิตี',
      'th-x-laisue': 'ตาหิตี',
      en: 'Tahitian',
      de: 'Tahitisch',
      sv: 'tahitiska',
      pl: 'tahitański',
      fa: 'تاهیتیایی',
      ka: 'ტაიტური',
      ja: 'タヒチ語',
      ko: '타히티어',
      yue: '大溪地文',
      vi: 'Tiếng Tahiti',
      ti: 'ታሂቲኛ',
      ne: 'ताहिती',
      te: 'తాహితియన్',
      ace: 'Tahiti',
      sat: 'ᱛᱟᱦᱤᱛᱤ',
      yua: 'Tahitiano',
      'yua-Maya': 'ｔａｉｔｉａｎｏ',
    },
    numbersLike: 'fr',
    pluralsLike: 'id', // one form: a word before the noun shows the number
  },
  {
    code: 'yua',
    name: 'Maayat’aan',
    names: {
      th: 'มายา (ยูกาตัน)',
      'th-x-laisue': 'มายา',
      en: 'Yucatec Maya',
      de: 'Yukatekisches Maya',
      sv: 'yukatekisk maya',
      pl: 'maja jukatecki',
      fa: 'مایایی یوکاتان',
      ka: 'იუკატეკური მაია',
      udm: 'юкатек майя',
      ti: 'ማያ (ዩካታን)',
      ne: 'युकाटेक माया',
      vi: 'Tiếng Maya Yucatán',
      yue: '猶加敦瑪雅文',
      ja: 'マヤ語（ユカテコ）',
      ko: '유카텍 마야어',
      te: 'యుకాటెక్ మాయా',
      ace: 'Maya Yukatèk',
      sat: 'ᱭᱩᱠᱟᱴᱮᱠ ᱢᱟᱭᱟ',
    },
    numbersLike: 'es-MX', // 1,234.5
    pluralsLike: 'id', // one form: a word after the number shows what is counted
  },
  { code: 'egy-Egyp', name: '𓂋𓏤𓈖𓆎𓅓𓏏𓊖' },
  {
    code: 'sux-Xsux',
    name: '𒅴𒂠', // "tongue of the land"
    names: {
      th: 'สุเมเรียน',
      'th-x-laisue': 'สุเมรยน',
      en: 'Sumerian',
      de: 'Sumerisch',
      sv: 'sumeriska',
      pl: 'sumeryjski',
      fur: 'sumeric',
      hrx: 'Sumeerix',
      'hrx-x-boll': 'Sumerisch',
      fa: 'سومری',
      ka: 'შუმერული',
      bci: 'Sumɛli aniɛn',
      ss: 'SiSumeri',
      yue: '蘇美爾文',
      ja: 'シュメール語',
      ko: '수메르어',
      ty: 'Tumera tahito',
      'egy-Egyp': '𓋴𓅱𓅓𓂋𓈉',
      te: 'సుమేరియన్',
      ace: 'Sumeria',
      sat: 'ᱥᱩᱢᱮᱨᱤᱭᱟᱱ',
      yua: 'Sumerioil t’aan',
      'yua-Maya': 'ｓｕｍｅｌｉｏｉｌｉ ｔʼａｎａ',
      'akk-Xsux': '𒅴𒋗𒈨𒊑',
      vi: 'Tiếng Sumer',
      udm: 'шумер',
      ti: 'ሱመርኛ',
      ne: 'सुमेरियन',
    },
  },
  {
    code: 'akk-Xsux',
    name: '𒀝𒅗𒁺𒌑',
    names: {
      th: 'อัคคาเดียน',
      'th-x-laisue': 'อกกคาดยน',
      en: 'Akkadian',
      de: 'Akkadisch',
      sv: 'akkadiska',
      pl: 'akadyjski',
      fur: 'acadic',
      hrx: 'Akaatix',
      'hrx-x-boll': 'Akkadisch',
      fa: 'اکدی',
      ka: 'აქადური',
      bci: 'Akadi aniɛn',
      ss: 'SiAkhadi',
      yue: '阿卡德文',
      ja: 'アッカド語',
      ko: '아카드어',
      ty: '’Atati tahito',
      'egy-Egyp': '𓄿𓎡𓂧𓈉',
      te: 'అక్కాడియన్',
      ace: 'Akkadia',
      sat: 'ᱟᱠᱠᱟᱰᱤᱭᱟᱱ',
      yua: 'Akadioil t’aan',
      'yua-Maya': 'ａｋａｔｉｏｉｌｉ ｔʼａｎａ',
      'sux-Xsux': '𒅴𒌵',
      vi: 'Tiếng Akkad',
      udm: 'аккад',
      ti: 'ኣካድኛ',
      ne: 'अक्कादियन',
    },
  },
  {
    code: 'got-Runr', // the eldest row, as on the ring of Pietroassa
    name: 'ᚷᚢᛏᛁᛊᚲᚨ ᚱᚨᛉᛞᚨ',
    short: 'Goth',
    names: {
      th: 'กอท (รูนเอลเดอร์ฟูทาร์ก)',
      'th-x-laisue': 'กอด ลาย\u200bสื\u200bหิน',
      en: 'Gothic (Elder Futhark)',
      de: 'Gotisch (älteres Futhark)',
      sv: 'gotiska (urnordiska runor)',
      pl: 'gocki (futhark starszy)',
      fur: 'gotic (runis antighis)',
      hrx: 'Kootix (alte Ruune)',
      'hrx-x-boll': 'Gotisch (alte Rune)',
      fa: 'گوتی (فوثارک کهن)',
      ka: 'გოთური (ძველი რუნები)',
      bci: 'Gɔti aniɛn (runu laa)',
      ss: 'SiGoti (emaruni lamadzala)',
      yue: '哥德文（古弗薩克文）',
      ja: 'ゴート語（古フサルク）',
      ko: '고트어 (구 푸사르크)',
      ty: 'Toti (runa tahito)',
      vi: 'Tiếng Goth (rune Futhark cổ)',
      udm: 'гот (вужгес футарк)',
      ti: 'ጎቲክ (ጥንታዊ ሩን)',
      ne: 'गोथिक (एल्डर फुथार्क)',
      te: 'గోథిక్ (ఎల్డర్ ఫుథార్క్)',
      ace: 'Gotik (Futhark jameun)',
      sat: 'ᱜᱚᱴᱷᱤᱠ (ᱢᱟᱨᱮ ᱨᱩᱱ)',
      yua: 'Gótiko (úuchben runas)',
      'yua-Maya': 'ｋｏｔｉｋｏ (ｕｃｈｕｂｅｎｅ ｌｕｎａｓａ)',
    },
  },
  {
    code: 'ang-Runr', // the English row
    name: 'ᛖᛝᛚᛁᛊᚳ',
    short: 'Engl',
    names: {
      th: 'อังกฤษโบราณ (รูนฟูทอร์ก)',
      'th-x-laisue': 'องงก\u0e3aริด เก่า',
      en: 'Old English (Futhorc)',
      de: 'Altenglisch (Futhorc)',
      sv: 'fornengelska (futhorc)',
      pl: 'staroangielski (futhorc)',
      fur: 'inglês antîc (runis)',
      hrx: 'Alt-Englix (Ruune)',
      'hrx-x-boll': 'Altenglisch (Rune)',
      fa: 'انگلیسی باستان (فوثورک)',
      ka: 'ძველი ინგლისური (რუნები)',
      bci: 'Anglɛ aniɛn laa (runu)',
      ss: 'SiNgisi lesidzala (emaruni)',
      yue: '古英文（盎格魯撒克遜盧恩文）',
      ja: '古英語（アングロサクソン・ルーン）',
      ko: '고대 영어 (앵글로색슨 룬)',
      ty: 'Peretāne tahito (runa)',
      vi: 'Tiếng Anh cổ (rune Futhorc)',
      udm: 'вашкала англи (футорк)',
      ti: 'ጥንታዊ እንግሊዝኛ (ሩን)',
      ne: 'पुरानो अङ्ग्रेजी (फुथोर्क)',
      te: 'పాత ఆంగ్లం (ఫుథోర్క్)',
      ace: 'Inggréh jameun (Futhorc)',
      sat: 'ᱢᱟᱨᱮ ᱤᱝᱞᱤᱥ (ᱨᱩᱱ)',
      yua: 'Úuchben inglés (runas)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｉｎｉｋｉｌｅｓｅ (ｌｕｎａｓａ)',
    },
  },
  {
    code: 'non-Runr-x-long', // the younger row, on most rune stones
    name: 'ᚾᚢᚱᚢᚾᛅ',
    short: 'Long',
    names: {
      th: 'นอร์สโบราณ (รูนกิ่งยาว)',
      'th-x-laisue': 'นอด เก่า กิ่งยาว',
      en: 'Old Norse (long-branch runes)',
      de: 'Altnordisch (Langzweigrunen)',
      sv: 'fornnordiska (långkvistrunor)',
      pl: 'staronordyjski (runy długogałązkowe)',
      fur: 'norvegjês antîc (ramis luncs)',
      hrx: 'Alt-Nordix (lange Ruune)',
      'hrx-x-boll': 'Altnordisch (lange Rune)',
      fa: 'نورس باستان (رون شاخه‌بلند)',
      ka: 'ძველსკანდინავიური (გრძელტოტიანი რუნები)',
      bci: 'Nɔrsi aniɛn (runu tɛndɛn)',
      ss: 'SiNorse (emaruni lamadze)',
      yue: '古諾斯文（長枝盧恩文）',
      ja: '古ノルド語（長枝ルーン）',
      ko: '고대 노르드어 (긴 가지 룬)',
      ty: 'Norese tahito (runa roa)',
      vi: 'Tiếng Bắc Âu cổ (rune nhánh dài)',
      udm: 'вашкала скандинав (кузь вайем рунаос)',
      ti: 'ጥንታዊ ኖርስ (ሩን ምስ ነዋሕቲ ጨናፍር)',
      ne: 'पुरानो नोर्स (लामो हाँगाका रुन)',
      te: 'పాత నోర్స్ (పొడవాటి కొమ్మల రూన్‌లు)',
      ace: 'Norwègia jameun (rune cabeueng panyang)',
      sat: 'ᱢᱟᱨᱮ ᱱᱚᱨᱥ (ᱡᱤᱞᱤᱧ ᱰᱟᱹᱨ ᱨᱩᱱ)',
      yua: 'Úuchben nórdiko (runas chowak u k’ab)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｎｏｌｏｔｉｋｏ (ｌｕｎａｓａ ｃｈｏｗａｋａ ｕ ｋʼａｂａ)',
    },
  },
  {
    code: 'non-Runr-x-short', // the younger row, quicker to carve, as on the Rök stone
    name: 'ᚿᚢᚱᚢᚿᛆ',
    short: 'Twig',
    names: {
      th: 'นอร์สโบราณ (รูนกิ่งส้นน)',
      'th-x-laisue': 'นอด เก่า กิ่งส้นน',
      en: 'Old Norse (short-twig runes)',
      de: 'Altnordisch (Kurzzweigrunen)',
      sv: 'fornnordiska (kortkvistrunor)',
      pl: 'staronordyjski (runy krótkogałązkowe)',
      fur: 'norvegjês antîc (ramis curts)',
      hrx: 'Alt-Nordix (korze Ruune)',
      'hrx-x-boll': 'Altnordisch (korze Rune)',
      fa: 'نورس باستان (رون شاخه‌کوتاه)',
      ka: 'ძველსკანდინავიური (მოკლეტოტიანი რუნები)',
      bci: 'Nɔrsi aniɛn (runu kpɛkpɛ)',
      ss: 'SiNorse (emaruni lamafisha)',
      yue: '古諾斯文（短枝盧恩文）',
      ja: '古ノルド語（短枝ルーン）',
      ko: '고대 노르드어 (짧은 가지 룬)',
      ty: 'Norese tahito (runa poto)',
      vi: 'Tiếng Bắc Âu cổ (rune nhánh ngắn)',
      udm: 'вашкала скандинав (вакчи вайем рунаос)',
      ti: 'ጥንታዊ ኖርስ (ሩን ምስ ሓጸርቲ ጨናፍር)',
      ne: 'पुरानो नोर्स (छोटो हाँगाका रुन)',
      te: 'పాత నోర్స్ (పొట్టి కొమ్మల రూన్‌లు)',
      ace: 'Norwègia jameun (rune cabeueng paneuk)',
      sat: 'ᱢᱟᱨᱮ ᱱᱚᱨᱥ (ᱠᱷᱟᱴᱚ ᱰᱟᱹᱨ ᱨᱩᱱ)',
      yua: 'Úuchben nórdiko (runas kóom u k’ab)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｎｏｌｏｔｉｋｏ (ｌｕｎａｓａ ｋｏｍｏ ｕ ｋʼａｂａ)',
    },
  },
  {
    code: 'non-Runr-x-stavelos', // Hälsingland: the short twigs without their staves
    name: 'ᚿᚢᚱᚢᚿᛆ',
    short: 'Häls',
    names: {
      th: 'นอร์สโบราณ (รูนไร้แกน)',
      'th-x-laisue': 'นอด เก่า บ่มีแกน',
      en: 'Old Norse (staveless runes)',
      de: 'Altnordisch (stablose Runen)',
      sv: 'fornnordiska (stavlösa runor)',
      pl: 'staronordyjski (runy beztrzonowe)',
      fur: 'norvegjês antîc (cence stange)',
      hrx: 'Alt-Nordix (Ruune uune Xtaab)',
      'hrx-x-boll': 'Altnordisch (Rune ohne Stab)',
      fa: 'نورس باستان (رون بی‌ستون)',
      ka: 'ძველსკანდინავიური (უღერო რუნები)',
      bci: 'Nɔrsi aniɛn (runu ng’ɔ leman waka)',
      ss: 'SiNorse (emaruni lete lutsi)',
      yue: '古諾斯文（無幹盧恩文）',
      ja: '古ノルド語（無幹ルーン）',
      ko: '고대 노르드어 (줄기 없는 룬)',
      ty: 'Norese tahito (runa pou ’ore)',
      vi: 'Tiếng Bắc Âu cổ (rune không thân)',
      udm: 'вашкала скандинав (юботэм рунаос)',
      ti: 'ጥንታዊ ኖርስ (ሩን ብዘይ ዓንዲ)',
      ne: 'पुरानो नोर्स (डन्डीबिनाका रुन)',
      te: 'పాత నోర్స్ (నిలువు గీతలు లేని రూన్‌లు)',
      ace: 'Norwègia jameun (rune hana bak)',
      sat: 'ᱢᱟᱨᱮ ᱱᱚᱨᱥ (ᱠᱷᱩᱱᱴᱤᱹ ᱵᱮᱜᱚᱨ ᱨᱩᱱ)',
      yua: 'Úuchben nórdiko (runas mina’an u chuunil)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｎｏｌｏｔｉｋｏ (ｌｕｎａｓａ ｍｉｎａａｎａ ｕ ｃｈｕｎｉｌｉ)',
    },
  },
  {
    code: 'non-Runr-x-medieval', // a rune for every letter
    name: 'ᚿᚮᚱᚯᚿᛆ',
    short: 'Med',
    names: {
      th: 'นอร์สโบราณ (รูนยุคกลาง)',
      'th-x-laisue': 'นอด เก่า ยุคกลาง',
      en: 'Old Norse (medieval runes)',
      de: 'Altnordisch (mittelalterliche Runen)',
      sv: 'fornnordiska (medeltida runor)',
      pl: 'staronordyjski (runy średniowieczne)',
      fur: 'norvegjês antîc (runis medievâls)',
      hrx: 'Alt-Nordix (Mitlalter-Ruune)',
      'hrx-x-boll': 'Altnordisch (Mittelalter-Rune)',
      fa: 'نورس باستان (رون سده‌های میانه)',
      ka: 'ძველსკანდინავიური (შუა საუკუნეების რუნები)',
      bci: 'Nɔrsi aniɛn (afiɛn blɛ runu)',
      ss: 'SiNorse (emaruni ekhatsi nendzawo)',
      yue: '古諾斯文（中世紀盧恩文）',
      ja: '古ノルド語（中世ルーン）',
      ko: '고대 노르드어 (중세 룬)',
      ty: 'Norese tahito (runa ’ōteatea)',
      vi: 'Tiếng Bắc Âu cổ (rune trung đại)',
      udm: 'вашкала скандинав (шор даурысь рунаос)',
      ti: 'ጥንታዊ ኖርስ (ሩን ማእከላይ ዘመን)',
      ne: 'पुरानो नोर्स (मध्यकालीन रुन)',
      te: 'పాత నోర్స్ (మధ్యయుగపు రూన్‌లు)',
      ace: 'Norwègia jameun (rune abad teungoh)',
      sat: 'ᱢᱟᱨᱮ ᱱᱚᱨᱥ (ᱛᱟᱞᱟᱢᱟᱞᱟ ᱡᱩᱜ ᱨᱩᱱ)',
      yua: 'Úuchben nórdiko (runas medievales)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｎｏｌｏｔｉｋｏ (ｌｕｎａｓａ ｍｅｔｉｅｂａｌｅｓｅ)',
    },
  },
  {
    code: 'sv-Runr-x-dalrunor', // Dalarna, until the 20th century
    name: 'ᛌᚢᛂᚿᛌᚴᛆ',
    short: 'Dal',
    names: {
      th: 'สวีเดน (รูนดาลาร์นา)',
      'th-x-laisue': 'สวีเดน ลาย\u200bสื\u200bหิน',
      en: 'Swedish (Dalecarlian runes)',
      de: 'Schwedisch (Dalrunen)',
      sv: 'svenska (dalrunor)',
      pl: 'szwedzki (runy z Dalarny)',
      fur: 'svedês (runis di Dalarna)',
      hrx: 'Xweedix (Taalruune)',
      'hrx-x-boll': 'Schwedisch (Dalrune)',
      fa: 'سوئدی (رون دالارنا)',
      ka: 'შვედური (დალარნის რუნები)',
      bci: 'Syɛdi aniɛn (Dalarna runu)',
      ss: 'SiSwidi (emaruni aseDalarna)',
      yue: '瑞典文（達拉納盧恩文）',
      ja: 'スウェーデン語（ダーラナ・ルーン）',
      ko: '스웨덴어 (달라르나 룬)',
      ty: 'Tuete (runa no Dalarna)',
      vi: 'Tiếng Thụy Điển (rune Dalarna)',
      udm: 'швед (Даларна рунаос)',
      ti: 'ሽወደንኛ (ሩን ዳላርና)',
      ne: 'स्विडिस (डालार्नाका रुन)',
      te: 'స్వీడిష్ (దలార్నా రూన్‌లు)',
      ace: 'Swédia (rune Dalarna)',
      sat: 'ᱥᱩᱣᱤᱰᱤᱥ (ᱫᱟᱞᱟᱨᱱᱟ ᱨᱩᱱ)',
      yua: 'Sueko (runas ti’ Dalarna)',
      'yua-Maya': 'ｓｕｅｋｏ (ｌｕｎａｓａ ｔｉｉ ｔａｌａｌａｎａ)',
    },
    numbersLike: 'sv',
    pluralsLike: 'sv',
  },
  {
    code: 'och-x-early', // the scribes of King Wu Ding, about 1200 BC; the script has no code of its own
    name: '武丁言',
    short: 'Wu',
    names: {
      th: 'จีนโบราณ (กระดองเต่ายุคต้น)',
      'th-x-laisue': 'จีน เก่า ยุคตน',
      en: 'Old Chinese (oracle bones, early)',
      de: 'Altchinesisch (Orakelknochen, früh)',
      sv: 'fornkinesiska (orakelben, tidig)',
      pl: 'starochiński (kości wróżebne, wczesny)',
      fur: 'cinês antîc (vues di oracul, prin)',
      hrx: 'Alt-Xineesix (Orakelknoxe, frii)',
      'hrx-x-boll': 'Altchinesisch (Orakelknoche, früh)',
      fa: 'چینی باستان (استخوان پیشگویی، آغازین)',
      ka: 'ძველი ჩინური (სამკითხაო ძვლები, ადრეული)',
      bci: 'Siin aniɛn laa (klikli)',
      ss: 'SiShayina lesidzala (sekucala)',
      yue: '上古漢語（甲骨文・早期）',
      ja: '上古中国語（甲骨文・前期）',
      ko: '상고 중국어 (갑골문, 전기)',
      ty: 'Tinitō tahito (mātāmua)',
      vi: 'Tiếng Hán thượng cổ (giáp cốt, thời đầu)',
      udm: 'вашкала китай (лы вылысь гожтэт, вазьгес)',
      ti: 'ጥንታዊ ቻይንኛ (ጽሑፍ ዓጽሚ፣ ቀዳማይ እዋን)',
      ne: 'प्राचीन चिनियाँ (हाड लिपि, सुरुको)',
      te: 'ప్రాచీన చైనీస్ (ఎముకల లిపి, తొలి దశ)',
      ace: 'Cina jameun (haraih tuleueng, awai)',
      sat: 'ᱢᱟᱨᱮ ᱪᱤᱱ (ᱡᱟᱝ ᱪᱤᱠᱤ, ᱯᱩᱭᱞᱩ)',
      yua: 'Úuchben chino (ts’íib ti’ baak, yáax)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｃｈｉｎｏ (ｔｓʼｉｂｉ ｔｉｉ ｂａｋａ, ｙａｘａ)',
    },
    pluralsLike: 'id', // one form
  },
  {
    code: 'och-x-late', // those of the last Shang kings, about 1050 BC: the same texts, some signs in other shapes
    name: '帝辛言',
    short: 'Xin',
    names: {
      th: 'จีนโบราณ (กระดองเต่ายุคปลาย)',
      'th-x-laisue': 'จีน เก่า ยุคปลาย',
      en: 'Old Chinese (oracle bones, late)',
      de: 'Altchinesisch (Orakelknochen, spät)',
      sv: 'fornkinesiska (orakelben, sen)',
      pl: 'starochiński (kości wróżebne, późny)',
      fur: 'cinês antîc (vues di oracul, tart)',
      hrx: 'Alt-Xineesix (Orakelknoxe, xpeet)',
      'hrx-x-boll': 'Altchinesisch (Orakelknoche, spät)',
      fa: 'چینی باستان (استخوان پیشگویی، پایانی)',
      ka: 'ძველი ჩინური (სამკითხაო ძვლები, გვიანდელი)',
      bci: 'Siin aniɛn laa (kasiɛn)',
      ss: 'SiShayina lesidzala (sekugcina)',
      yue: '上古漢語（甲骨文・晚期）',
      ja: '上古中国語（甲骨文・後期）',
      ko: '상고 중국어 (갑골문, 후기)',
      ty: 'Tinitō tahito (hope’a)',
      vi: 'Tiếng Hán thượng cổ (giáp cốt, thời cuối)',
      udm: 'вашкала китай (лы вылысь гожтэт, бергес)',
      ti: 'ጥንታዊ ቻይንኛ (ጽሑፍ ዓጽሚ፣ ዳሕራይ እዋን)',
      ne: 'प्राचीन चिनियाँ (हाड लिपि, पछिको)',
      te: 'ప్రాచీన చైనీస్ (ఎముకల లిపి, చివరి దశ)',
      ace: 'Cina jameun (haraih tuleueng, akhé)',
      sat: 'ᱢᱟᱨᱮ ᱪᱤᱱ (ᱡᱟᱝ ᱪᱤᱠᱤ, ᱢᱩᱪᱟᱹᱫ)',
      yua: 'Úuchben chino (ts’íib ti’ baak, ts’ook)',
      'yua-Maya': 'ｕｃｈｕｂｅｎｅ ｃｈｉｎｏ (ｔｓʼｉｂｉ ｔｉｉ ｂａｋａ, ｔｓʼｏｋｏ)',
    },
    pluralsLike: 'id', // one form
  },
  {
    code: 'yua-Maya', // the same language in the signs of the ancient cities
    name: 'ｍａｙａｔʼａｎａ', // ma-ya-t’a-na
    short: 'MAYA',
    names: {
      th: 'มายา (อักษรมายา)',
      'th-x-laisue': 'มายา แบบ\u200bเก่า',
      en: 'Maya glyphs',
      de: 'Maya-Schrift',
      sv: 'mayaskrift',
      pl: 'pismo Majów',
      fur: 'glifs maya',
      hrx: 'Maya-tsaychen',
      'hrx-x-boll': 'Maya-Zeiche',
      fa: 'خط مایا',
      ka: 'მაიას დამწერლობა',
      bci: 'Maya klɛlɛ laa',
      ss: 'Umbhalo wemaMaya',
      udm: 'майя гожтэт',
      ti: 'ጽሑፍ ማያ',
      ne: 'माया लिपि',
      vi: 'Chữ tượng hình Maya',
      ko: '마야 문자',
      yue: '瑪雅文字',
      ja: 'マヤ文字',
      ty: 'Pāpa’i maya tahito',
      'egy-Egyp': '𓅓𓄿𓇋𓇋𓄿𓈉',
      'sux-Xsux': '𒅴𒈠𒅀',
      'akk-Xsux': '𒅴𒈠𒅀',
      te: 'మాయా లిపి',
      ace: 'Haraih Maya',
      sat: 'ᱢᱟᱭᱟ ᱪᱤᱠᱤ',
      yua: 'Úuchben ts’íib',
      'yua-Maya': 'ｍａｙａｔʼａｎａ',
    },
    pluralsLike: 'id',
  },
] as const satisfies readonly Language[];

export type Lang = (typeof allLanguages)[number]['code'];

/** Set by vite.config.ts; absent in the tests, which see the live site's languages. */
declare const __DRAFT_LANGUAGES__: boolean | undefined;
const showDrafts = typeof __DRAFT_LANGUAGES__ !== 'undefined' && __DRAFT_LANGUAGES__;

/** What the menu offers, in this order. */
export const languages: readonly (Language & { code: Lang })[] = allLanguages.filter(
  (l) => showDrafts || !('draft' in l),
);

/** The localStorage key that remembers the chosen language. */
export const LANG_STORAGE_KEY = 'gomoku-handbook-lang';

/** The countries that spell the American way; the rest of the English-speaking world is closer to British. */
const AMERICAN = ['US', 'PH', 'PR'];

/** The site's language for a tag such as "de-AT", or "en", which older visits saved. Undefined if there is none. */
export function suited(tag: string): Lang | undefined {
  try {
    // Whole subtags: "fil" (Filipino) must not start in "fi" (Finnish).
    const { language, region = 'US' } = new Intl.Locale(tag).maximize();
    const code = language === 'en' ? (AMERICAN.includes(region) ? 'en-US' : 'en-GB') : language;
    return languages.find((l) => l.code === code && !l.draft)?.code;
  } catch {
    return undefined; // not a language tag
  }
}

/** The language to start in: the one chosen on an earlier visit, else the browser's, else English. */
export function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    const known = languages.find((l) => l.code === saved)?.code ?? (saved && suited(saved));
    if (known) return known;
  } catch {
    /* storage unavailable */
  }
  return suited(typeof navigator !== 'undefined' ? navigator.language : 'th') ?? 'en-US';
}

/** Scripts written from right to left, living and ancient (ISO 15924). */
const RIGHT_TO_LEFT =
  'Adlm Arab Armi Avst Chrs Cprt Elym Gara Hatr Hebr Hung Khar Lydi Mand Mani Mend Merc Mero Narb Nbat Nkoo Orkh Ougr Palm Phli Phlp Phnx Prti Rohg Samr Sarb Sidt Sogd Sogo Syrc Thaa Yezi';

/** Which way a language reads. The script decides, not the language: pa-Guru and pa-Arab differ. */
export function direction(code: string): 'ltr' | 'rtl' {
  const { script } = new Intl.Locale(code).maximize();
  return script && RIGHT_TO_LEFT.includes(script) ? 'rtl' : 'ltr';
}

const entry = (code: string) => (allLanguages as readonly Language[]).find((l) => l.code === code);

/** What a language is called in another one: languageName('en', 'th') is "อังกฤษ". Undefined if unknown. */
export function languageName(code: string, inLang: string): string | undefined {
  const names = entry(code)?.names;
  const ours = names?.[inLang] ?? NAMES_IN_RUNES[inLang]?.[code] ?? names?.[inLang.split('-')[0]];
  if (ours) return ours;
  try {
    // Asked in a language it does not know, a browser would answer in its own.
    if (Intl.DisplayNames.supportedLocalesOf(inLang).length) {
      const name = new Intl.DisplayNames([inLang], { type: 'language', fallback: 'none' }).of(code);
      if (name) return name;
    }
  } catch {
    /* not a language tag */
  }
  return undefined;
}

/**
 * What to give Intl for a language: it takes the first one the browser knows. With the language alone,
 * a browser that lacks it would use the visitor's own, and write Arabic digits on a Friulian page.
 */
export const numberLocales = (code: string): string[] => {
  const like = entry(code)?.numbersLike ?? 'en';
  // Browsers take th-x-laisue for Thai and would write 0–9, so its own choice of digits goes first.
  return like.startsWith(code.split('-x-')[0] + '-') ? [like, 'en'] : [code, like, 'en'];
};
/** The same for plural rules. */
export const pluralLocales = (code: string): string[] => [code, entry(code)?.pluralsLike ?? 'en', 'en'];

/** Ignores case and accents, so "turkce" finds Türkçe. */
const plain = (text: string) => withoutAccents(text).trim();

/**
 * The languages that match what was typed: a code, the language's own name, or its name in any of
 * `readers` (the page's language, the browser's, English). Names starting with it come first.
 */
export function searchLanguages<T extends Language>(list: readonly T[], typed: string, readers: string[]): T[] {
  const query = plain(typed);
  if (!query) return [...list];
  const oldQuery = searchKey(query); // either spelling of Thai finds a name in the other
  const rank = (l: T) => {
    if (plain(l.code) === query) return 0;
    const names = [l.name, l.meaning ?? '', ...readers.map((r) => languageName(l.code, r) ?? '')].map(plain);
    if (names.some((n) => n.startsWith(query) || searchKey(n).startsWith(oldQuery))) return 1;
    return names.some((n) => n.includes(query) || searchKey(n).includes(oldQuery)) ? 2 : 3;
  };
  return list
    .map((l) => ({ l, r: rank(l) }))
    .filter(({ r }) => r < 3)
    .sort((a, b) => a.r - b.r)
    .map(({ l }) => l);
}
