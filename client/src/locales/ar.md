# Arabic

Notes on the texts in [`ar/`](ar), Modern Standard Arabic, and on the nine folders written from it. Change a text in `ar/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- All sentences were written for this site. The words were looked up one at a time in [SMOL](https://huggingface.co/datasets/google/smol) and the Arabic Wikipedia; no sentence was copied.
- The reader is addressed with the imperative of one person (`اضغط`, `اختر`). `{player}` and `{color}` stand behind a colon or in brackets, because a verb would need to know he or she.
- A noun after a number has up to six forms (`نقلة واحدة`, `نقلتان`, `3 نقلات`, `11 نقلة`).
- A stone is a `قطعة`. `الحجر الأسود` is the Black Stone of the Kaaba, so `حجر` is not used.
- The page runs from right to left. Calculations and codes are wrapped in U+2066 … U+2069, so that they do not turn around.

## The other nine

Arabic writes consonants and long vowels only. Scripts that show more need the sound of each word: [`readings.json`](../i18n/arabic/readings.json) has it for every word on the site. A new word must be added there; the generator stops and names it.

| Folder       | What it is                                                                                                                                                                                        | Rules                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `ar-Latn`    | the chat alphabet (Arabizi): `3` for ع, `7` for ح                                                                                                                                                 | [`latin.ts`](../i18n/arabic/latin.ts)                                                             |
| `ar-x-kufic` | the angular hand of the first Korans, without dots                                                                                                                                                | the same letters in [Reem Kufi](https://github.com/aliftype/reem-kufi)                            |
| `ar-Hebr`    | Judeo-Arabic: Hebrew letters, with a dot for the sounds Hebrew lacks                                                                                                                              | [`sisters.ts`](../i18n/arabic/sisters.ts)                                                         |
| `ar-Syrc`    | Garshuni: Syriac letters, as the Christians of Syria and Iraq wrote                                                                                                                               | [`sisters.ts`](../i18n/arabic/sisters.ts)                                                         |
| `ar-Samr`    | Samaritan letters, as the Samaritans of Nablus wrote                                                                                                                                              | [`sisters.ts`](../i18n/arabic/sisters.ts)                                                         |
| `ar-Grek`    | Greek letters, with every vowel, after the Damascus Psalm Fragment as [A. Al-Jallad](https://isac.uchicago.edu/publications/damascus-psalm-fragment-middle-arabic-and-legacy-old-higazi) reads it | [`greek.ts`](../i18n/arabic/greek.ts)                                                             |
| `ar-Nbat`    | Nabataean, from which the Arabic script grew                                                                                                                                                      | [`consonants.ts`](../i18n/arabic/consonants.ts)                                                   |
| `ar-Narb`    | Safaitic, the letters of the nomads on the rocks of the Syrian desert; the font was drawn for this site after [Unicode N3937](https://www.unicode.org/wg2/docs/n3937.pdf)                         | [`consonants.ts`](../i18n/arabic/consonants.ts), [`safaitic-font/`](../i18n/arabic/safaitic-font) |
| `ar-Sarb`    | the Musnad of ancient Yemen, words divided by `𐩽`                                                                                                                                                 | [`consonants.ts`](../i18n/arabic/consonants.ts)                                                   |

Nabataean, Safaitic and Musnad write no vowels, the last two not even long ones. The names a device gives its cameras stay in Arabic letters in every folder.
