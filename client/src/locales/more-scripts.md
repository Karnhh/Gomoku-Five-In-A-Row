# More ways of writing a language

Twenty folders are written from another one by rules, as [`writeSpellings.ts`](../i18n/writeSpellings.ts) lists them. Change the source, then run

```bash
node --experimental-strip-types client/src/i18n/writeSpellings.ts
```

Never edit the written folder. Where a rule cannot know how a word is said, a list next to the speller has it; the spellers of Urdu and Balochi stop at a word that is missing from their list. Names of products, formulas and keys stay in Latin letters.

| Folder          | Source    | Speller                                                                                              | What it is                                                                                           |
| --------------- | --------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `el-Latn`       | `el`      | [`greek/latin.ts`](../i18n/greek/latin.ts)                                                           | ELOT 743, as on passports and road signs, without accents. The α and β of the search stay Greek.     |
| `hi-Latn`       | `hi`      | [`hindi/latin.ts`](../i18n/hindi/latin.ts), `latin.json`                                             | As typed in messages: long vowels double inside a word, no marks.                                    |
| `bn-Latn`       | `bn`      | [`bengali/latin.ts`](../i18n/bengali/latin.ts), `latin.json`                                         | As typed in messages, by ear: o for the vowel that no sign shows.                                    |
| `sa-Latn`       | `sa`      | [`sanskrit/latin.ts`](../i18n/sanskrit/latin.ts)                                                     | IAST, letter for letter, without capitals.                                                           |
| `bal-Latn`      | `bal`     | [`balochi/latin.ts`](../i18n/balochi/latin.ts), `latin.json`                                         | Balòtin of the Balochi Academy. The list has every word: Arabic letters leave out short vowels.      |
| `ur-Deva`       | `ur`      | [`urdu/devanagari.ts`](../i18n/urdu/devanagari.ts), `devanagari.json`                                | As Urdu poetry is printed in India, with dots for `क़ ख़ ग़ ज़ फ़`. The list has every word.              |
| `ha-Arab`       | `ha`      | [`hausa/ajami.ts`](../i18n/hausa/ajami.ts), `lengths.json`                                           | Ajami in the letters of the Hafs tradition, every vowel marked. The list says which vowels are long. |
| `ky-Arab`       | `ky`      | [`kyrgyz/arabic.ts`](../i18n/kyrgyz/arabic.ts)                                                       | The alphabet of the Kyrgyz in China, with a letter for every vowel.                                  |
| `ka-Geok`       | `ka`      | [`georgian/church.ts`](../i18n/georgian/church.ts)                                                   | Nuskhuri with Asomtavruli capitals, as in the books of the church.                                   |
| `mai-Tirh`      | `mai`     | [`maithili/tirhuta.ts`](../i18n/maithili/tirhuta.ts)                                                 | Letter for letter.                                                                                   |
| `sat-Latn`      | `sat`     | [`santali/scripts.ts`](../i18n/santali/scripts.ts)                                                   | The letters of the missions and dictionaries: `ạ`, `ṅ`, `k’`.                                        |
| `sat-Deva`      | `sat`     | the same                                                                                             | As in Jharkhand: a closed consonant for a checked sound, `आ़` for `ạ`.                                |
| `sat-Beng`      | `sat`     | the same                                                                                             | As in West Bengal: `ৎ` for the checked t, `ঃ` for the checked k.                                     |
| `sat-Orya`      | `sat`     | the same                                                                                             | As in Odisha; the checked sounds go by the model of Devanagari.                                      |
| `su-Sund`       | `su`      | [`sundanese/script.ts`](../i18n/sundanese/script.ts)                                                 | The standard of the province of West Java, with 0–9.                                                 |
| `iu-Cans`       | `iu-Latn` | [`inuktitut/syllabics.ts`](../i18n/inuktitut/syllabics.ts)                                           | The syllabics of Nunavut with their finals. English words of the source stay English.                |
| `tcy-Tutg`      | `tcy`     | [`tulu/tigalari.ts`](../i18n/tulu/tigalari.ts), [font](../i18n/tulu/tigalari-font)                   | Tigalari of Unicode 16, letter for letter.                                                           |
| `pam-x-kulitan` | `pam`     | [`kapampangan/kulitan.ts`](../i18n/kapampangan/kulitan.ts), [font](../i18n/kapampangan/kulitan-font) | Kulitan in lines from left to right.                                                                 |
| `en-Brai`       | `en-US`   | [`braille/english.ts`](../i18n/braille/english.ts)                                                   | Unified English Braille, uncontracted (grade 1).                                                     |
| `th-Brai`       | `th`      | [`braille/thai.ts`](../i18n/braille/thai.ts)                                                         | Thai braille: a vowel around a consonant is one sign behind it.                                      |

## What to know

- **Drawn fonts.** No open font has Tigalari or Kulitan, so both were drawn for this site, in proportions of its own. They hold only the syllables that the texts and the names in the menu use. After changing `tcy/` or `pam/`, write the spellings and run `build.py` in the folder of the font; a test names what is missing.
- **Kulitan** has no code points in Unicode yet. The texts have the letters of Baybayin, which the font turns into the syllables of Kulitan, so they can be read without the font too. The proposal L2/15-232 is the model. Usually Kulitan runs downward; the lines from left to right are for this site, and so is the place of the vowel letters beside the consonant.
- **Braille** is shown for those who see it and want to learn it. A blind reader needs the ordinary entry: the screen reader turns print into braille by itself. In Thai a space that is not seen (U+200B) marks the end of each word, where a line may end.
- **Santali in Odia letters** follows by analogy what is printed in Devanagari: for the open `ạ` it has no sign of its own.
- **Numbers** are 0–9 in all of them, except in braille ([`braille/numbers.ts`](../i18n/braille/numbers.ts), the only file of that folder that reaches the browser).

## Written by hand

- **`zh-TW`**: traditional characters with the words of Taiwan (`螢幕`, `伺服器`, `連結`, `程式`), not a change of characters from `zh-CN/`. Hong Kong and Macau get it too, by `zh-Hant`. Change a text in both folders.
- **`fa-Latn`**: Persian as typed in chats: `a` for both a's, `kh`, `gh`, `sh`, `zh`, the joining vowel written as `-e` or `-ye` (`safheye bazi`). Change a text in `fa/` too.
- **`bm-Latn`**: Bamanankan in the official spelling of Mali, with `ɛ ɔ ɲ ŋ` and the apostrophe for a vowel that is dropped (`k’a`). Tones are not written, as in newspapers. A noun after a number does not change. The words were counted in SMOL, GATITOS and FineWeb-2; no sentence was copied.

| English | Bamanankan  |     | English      | Bamanankan            |
| ------- | ----------- | --- | ------------ | --------------------- |
| board   | walan       |     | intersection | bɛnyɔrɔ               |
| stone   | bɛlɛ        |     | prune        | tigɛli (cutting)      |
| move    | sigili      |     | check, gate  | sɛgɛsɛgɛli            |
| ply     | ply, sigili |     | fork         | sira fila (two roads) |
| player  | tulonkɛla   |     | advice       | ladilikan             |
| depth   | dunya       |     | leaf, root   | furabulu, dili        |
