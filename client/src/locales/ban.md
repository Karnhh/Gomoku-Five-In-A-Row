# Balinese

Notes on the texts in [`ban/`](ban) and [`ban-Bali/`](ban-Bali). Change a text in `ban/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- Balinese has words of its own for polite speech. The texts are in the polite register, `basa alus`: the reader is `ragané`, "not" is `nénten`, "to see" `nyingakin`. The site speaks of itself as `titiang`, "we" in an explanation is `iraga`.
- Write `é` wherever it is heard as in "café", and `e` where it is a schwa: `nénten`, `peteng`. The Latin spelling of the web often leaves the mark out, but the other script needs it.
- A noun after a number stays as it is.
- A move is a `lampah`, a ply a `tindak` (a step), a node a `simpul` (a knot), a branch a `carang`, a leaf a `don`, pruning `pamunggelan` (cutting off the top), a gate a `panuréksan`, a fork an `anceman kalih` (two threats).
- All sentences were written for this site. The words were looked up in 14.8 million words of the Balinese Wikipedia and FineWeb-2, and in [GATITOS](https://github.com/google-research/url-nlp).

## The Balinese script

[`script.ts`](../i18n/balinese/script.ts) follows the rules that schools teach, with their eighteen letters: a vowel at the start stands on `ᬳ`, a consonant without a vowel takes the next one below it, also from the next word, and never three below each other. There are no spaces; an invisible U+200B marks where a line may end. A comma is `᭞`, a full stop `᭟`, a colon `᭝`. The learned spelling of words from Sanskrit is not used. Its font is Noto Sans Balinese.
