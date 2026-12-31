# Standard Moroccan Tamazight

Notes on the texts in [`zgh-Tfng/`](zgh-Tfng), [`zgh-Latn/`](zgh-Latn) and [`zgh-Arab/`](zgh-Arab).

- Tamazight is written in three scripts today: Tifinagh, which is the official one in Morocco, Latin and Arabic. All three folders hold the same sentences. Change a text in `zgh-Tfng/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.
- The language is `zgh`, the standard of the Royal Institute of the Amazigh Culture (IRCAM). `ber` is the code of the whole family, Kabyle, Riffian and Tuareg included, which are other languages.
- All sentences were written for this site. The words were looked up one at a time in the Tamazight Wikipedia (two million words) and in the translated sentences of [FLORES-200](https://github.com/facebookresearch/flores) and [SMOL](https://huggingface.co/datasets/google/smol); terms that none of them has were built from roots that they do.
- The reader is addressed with the imperative of one person (`ⵙⵜⵉ`, `ⴰⴷⵔ`), the form of signs and manuals. `{player}` and `{color}` stand behind a colon or in brackets, because a noun changes its first letter after `ⵏ`: `ⴰⴱⵔⴽⴰⵏ`, but `ⵏ ⵓⴱⵔⴽⴰⵏ`.
- A number is joined to its noun by `ⵏ`: `5 ⵏ ⵉⵎⵓⵔⴰⵔⵏ`. Browsers do not agree on the plural rules, so a text has the forms `=1` and `other`.
- Numbers are written as in Morocco: `0,45`, `10 000`.
- Words with a capital letter, names and formulas stay in Latin letters.

## The other two scripts

[`i18n/tamazight/spelling.ts`](../i18n/tamazight/spelling.ts) has the tables. Tifinagh has one letter for each sound, so nothing has to be guessed.

- Latin letters are those of the usual notation: `ɣ ɛ ḍ ḥ ṛ ṣ ṭ ẓ`, `c` for _sh_, `x` for _kh_. A sentence and a label in quotation marks start with a capital.
- Arabic letters follow the manuscripts of the Sous, as [Wikipedia](https://en.wikipedia.org/wiki/Berber_orthography) describes them: `ݣ` for ⴳ and `ڞ` for ⵥ. As in print today, vowels are written with `ا ي و`, not with marks. A doubled consonant has a shadda. The page runs from right to left; calculations are wrapped so that they do not turn around.

## Words

| Word                      | In Latin letters          | Used for                                |
| ------------------------- | ------------------------- | --------------------------------------- |
| ⵜⵓⵔⴰⵔⵜ, ⴰⵎⵓⵔⴰⵔ            | turart, amurar            | game, player                            |
| ⵜⴰⴼⵍⵡⵉⵜ, ⴰⵥⵕⵓ, ⴰⴷⵖⴰⵔ      | taflwit, aẓṛu, adɣar      | board, stone, point                     |
| ⴰⵎⵢⴰⴳⴰⵔ                   | amyagar                   | intersection (a meeting place)          |
| ⴰⵎⵓⵙⵙⵓ, ⵜⴰⵙⵓⵔⵉⴼⵜ, ⵜⴰⵡⴰⵍⴰ  | amussu, tasurift, tawala  | move, ply (a step), turn                |
| ⵙⵎⵎⵓⵙ ⴳ ⵓⵣⵔⵉⵔⵉⴳ           | smmus g uzririg           | five in a row                           |
| ⵜⴰⵏⵇⵇⵉⴹⵜ, ⴰⵣⴰⵍ, ⴰⵙⵡⵉⵔ     | tanqqiḍt, azal, aswir     | score, value, depth (a level)           |
| ⴰⵏⵙⵎⵓⵙⵙ, ⴰⵎⴰⵡⴰⵙ, ⴰⵎⵙⵙⵓⴷⵙ  | ansmuss, amawas, amssuds  | engine, advisor (a helper), the bot     |
| ⴰⴷⴷⴰⴳ, ⴰⵛⴹⵃ, ⵜⵉⴼⵔⵉⵜ, ⴰⵥⵓⵕ | addag, acḍḥ, tifrit, aẓuṛ | tree, branch, leaf, root                |
| ⵜⴰⴽⵔⵓⵙⵜ                   | takrust                   | node (a knot)                           |
| ⵓⴱⵓⵢ, ⵜⴰⴳⴳⵓⵔⵜ             | ubuy, taggurt             | pruning (cutting), a gate (a door)      |
| ⴰⵙⵓⵏⴼⵓ, ⴰⵙⵙⴰⵖⵓⵍ           | asunfu, assaɣul           | time-out (a rest), undo (bringing back) |
| ⵙⵉⵏ ⵉⵎⵉⵣⵉⵜⵏ               | sin imizitn               | a fork (two dangers)                    |
| ⴰⵏⵓⵔⵓⵏⵉ, ⴰⵣⴰⵎⵓⵍⴰⵏ         | anuruni, azamulan         | neural, symbolic                        |
