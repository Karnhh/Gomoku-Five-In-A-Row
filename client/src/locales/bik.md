# Bikol

Notes on the texts in [`bik/`](bik) and [`bik-Tglg/`](bik-Tglg). Change a text in `bik/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- The texts are in Central Bikol, as in Naga and in the Wikipedia. The reader is `kamo`, the polite form.
- A noun does not change after a number. Numbers are written as in English, `1,234.5`.
- A move is a `hiro`, a ply a `lakdang` (a step), a turn a `turno`, an intersection a `krusan`, a node a `buko` (the joint of a bamboo), a branch a `sanga`, a leaf a `dahon`, the root a `gamot`, pruning `pagputol`, a gate a `siyasat`, a fork a `dobleng atake`.
- All sentences were written for this site. The words were looked up in 11.7 million words of the Bikol Wikipedia and FineWeb-2, and in [GATITOS](https://github.com/google-research/url-nlp).

## Basahan

[`basahan.ts`](../i18n/bikol/basahan.ts) writes syllables as they are said: `website` is `ᜏᜒᜊ᜔ᜐᜌ᜔ᜆ᜔`, `mga` is `ᜋᜅ`. It has a letter of its own for `r`, which the script of the Tagalogs lacked. The first books left a consonant out that has no vowel behind it; here it has the cross that was added in 1620, so nothing is lost. The font is Noto Sans Tagalog.
