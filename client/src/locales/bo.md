# Tibetan

Notes on the texts in [`bo/`](bo) and the folders written from it. Change a text in `bo/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- The language is the standard written Tibetan of newspapers and software, with the polite `རོགས` in requests.
- All sentences were written for this site. The words were looked up one at a time in [SMOL](https://huggingface.co/datasets/google/smol), [GATITOS](https://github.com/google-research/url-nlp) and the Tibetan Wikipedia; terms that none of them has were built from words that they do.
- A noun has one form with every number. A sentence ends with `།`, left out behind `ག` and `ཀ`.
- Numbers are written with 0–9, as in most software.

## Six ways to write it

| Entry      | What it is                                                                                                                | How it is made                                 |
| ---------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `bo`       | Uchen, the letters of print                                                                                               | written by hand, Noto Serif Tibetan            |
| `bo-x-ume` | Umê, the hand people write in, without the line on top                                                                    | the same folder in another font, KhaWa Betsugs |
| `bo-Latn`  | Wylie's transliteration, letter for letter, as in libraries                                                               | [`wylie.ts`](../i18n/tibetan/wylie.ts)         |
| `bo-Phag`  | ʼPhags-pa, the square script made for Kublai Khan in 1269, from top to bottom then and in lines on seals and on this site | [`mongol.ts`](../i18n/tibetan/mongol.ts)       |
| `bo-Soyo`  | Soyombo, made by Zanabazar in 1686 for Mongolian, Tibetan and Sanskrit; its first letter is on the flag of Mongolia       | [`mongol.ts`](../i18n/tibetan/mongol.ts)       |
| `bo-Zanb`  | Zanabazar's square script, made for the same languages                                                                    | [`mongol.ts`](../i18n/tibetan/mongol.ts)       |

[`syllables.ts`](../i18n/tibetan/syllables.ts) takes a syllable apart into the letter it is named after and those around it; every script needs that.
