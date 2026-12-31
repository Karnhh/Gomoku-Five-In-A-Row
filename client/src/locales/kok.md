# Konkani

Notes on the texts in [`kok/`](kok) and its six other scripts. Change a text in `kok/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts) and, with Python, [`i18n/konkani/kandevi-font/build.py`](../i18n/konkani/kandevi-font/build.py). Tests compare the folders and name a syllable the font lacks.

- Konkani is the language of Goa and of the coast south and north of it. `kok/` is the standard of Goa, in Devanagari, as in schools and newspapers there. Browsers turn the code `gom`, Goan Konkani, into `kok`, so the site has `kok`.
- All sentences were written for this site. The words were looked up in [GATITOS](https://github.com/google-research/url-nlp), [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) and the Konkani Wikipedia; technical terms that none of them has were built from words that they do.
- The reader is `तुमी`, with polite imperatives (`वेंचात`, `दामात`). `{color}` and `{player}` cannot take an ending, so they stand behind a colon: `पाळी: {color}`.
- A feminine word in a case takes its adjective in `-े`: `फुडले चालीचो`, not `फुडल्या`.

| English      | Konkani           |     | English     | Konkani                     |
| ------------ | ----------------- | --- | ----------- | --------------------------- |
| board        | फळो               |     | ply         | अर्दचाल (half a move)        |
| stone        | फातर              |     | node, leaf  | गांठ (a knot), पान           |
| move         | चाल               |     | prune       | छाटप (to trim a tree)       |
| turn         | पाळी              |     | gate, check | तपासणी                      |
| intersection | छेदबिंदू             |     | open, split | मेकळें, फुटकें                    |
| room         | कूड                |     | fork        | दुप्पट धोको (a double danger) |
| suggestion   | सुचोवणी            |     | value       | मोल                         |
| score        | गूण (school marks) |     | position    | स्थिती                       |

## The other scripts

Devanagari has an `a` in every letter and does not show where it is silent. [`devanagari/syllables.ts`](../i18n/devanagari/syllables.ts) finds that out, after the rules in the article on [Konkani alphabets](https://en.wikipedia.org/wiki/Konkani_alphabets); the scripts that write Konkani as it is spoken use it.

- `kok-Latn`, Romi, is the oldest printed one (Thomas Stephens’s catechism of 1622) and has about half a million readers. The spelling is that of the Thomas Stephens Konknni Kendr, checked against the Romi texts of FineWeb-2: `अ` is `o`, letters of the roof of the mouth are double, `ल्ल` is `l’l`. [`shared.json`](../i18n/konkani/shared.json) lists the words that keep their English spelling.
- `kok-Knda` (Karnataka) and `kok-Mlym` (Kerala) use the letters of the state, with the short `e` and `o` of those scripts.
- `kok-Arab` is the script of the Nawayaths around Bhatkal. The published table has no letters for `ण` and `ळ`; they are written `ن` and `ل`.
- `kok-Modi` is the running hand of offices until the 20th century, letter for letter. Its font is Noto Sans Modi.
- `kok-x-kandevi` is Kandevi or Goykanadi, in which the villages of Goa kept their books. It is not in Unicode. Its font was drawn for this site after Ghantkar's chart in [L2/20-264](https://www.unicode.org/L2/L2020/20264-goyakanadi.pdf) and shows the texts of `kok/`, syllable by syllable. Signs of its own for some groups of consonants are known; the font sets the second one under the first, which the script did too.
