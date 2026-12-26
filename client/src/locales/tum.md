# Tumbuka

Notes on the texts in [`tum/`](tum), [`tum-x-old/`](tum-x-old) and [`tum-Mwgo/`](tum-Mwgo). Change a text in `tum/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- Tumbuka is spoken in the north of Malawi and the east of Zambia. The spelling is today's, with `ŵ`; the standard of writing is that of public notices.
- All sentences were written for this site. The words were looked up one at a time in [SMOL](https://huggingface.co/datasets/google/smol), [GATITOS](https://github.com/google-research/url-nlp), [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) and the Tumbuka Wikipedia; terms that none of them has were built from roots that they do.
- The reader is addressed with the polite plural (`mu-`, `Dinyani`). People are `mu-/ŵa-`, things have the class of their noun.
- A number stands behind the noun: `maminiti 5`. `shared/lineBreaks.ts` keeps the two on one line.

## The other two

- `tum-x-old` is the older spelling, still that of newspapers and of many who learned to write at school: `banthu` and `chaka`, where the official one has `ŵanthu` and `caka`. [`oldSpelling.ts`](../i18n/tumbuka/oldSpelling.ts) has the rules.
- `tum-Mwgo` is the syllabary that Nolence Mwangwego made for the languages of Malawi and published in 1997. Unicode plans it ([L2/26-029](https://www.unicode.org/L2/L2026/26029-mwangwego-proposal.pdf)); the texts use its proposed places and [`mwangwego.ts`](../i18n/tumbuka/mwangwego.ts) has the signs. The font is by the Athinkra project (OFL).
