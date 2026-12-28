# Azerbaijani

Notes on the texts in [`az/`](az) and its four other scripts. Change a text in `az/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- Sentences speak to the reader as `siz`; a button is a short command (`Oyna`, `Bağla`).
- Nouns do not change after a number, so the texts need no plural forms. `{color}` and `{player}` cannot take an ending: they stand behind a colon, `Qalib: {player}`, and a player is `oyunçu 3`, since the ending of "third" depends on the number.
- An ending behind a name or a number has a hyphen: `Google-a`, `0,3-dən`.
- All sentences were written for this site. The words were looked up in 17.6 million words of the Azerbaijani Wikipedia.

| English | Azerbaijani              |     | English     | Azerbaijani              |
| ------- | ------------------------ | --- | ----------- | ------------------------ |
| board   | taxta                    |     | node, leaf  | düyün (a knot), yarpaq   |
| stone   | daş                      |     | prune       | budamaq (to trim a tree) |
| move    | gediş                    |     | gate, check | yoxlama                  |
| ply     | yarımgediş (half a move) |     | fork        | ikili hücum              |
| score   | xal                      |     | three, four | üçlük, dördlük           |

## The other scripts

- `az-Cyrl` has the letters of 1958, one for each of the Latin ones. Dagestan still uses them.
- `az-Arab` is the spelling of Iran. Most vowels are written; `ə` only at the end of a word, and it stays apart from an ending (`بؤلمه‌ده`). Words from Arabic and Persian keep their letters: [`arabic.json`](../i18n/azerbaijani/arabic.json) lists them, and a new one in `az/` needs an entry there. A `k` that the north softens to `y` is `گ` (`birliyi`, `بیرلیگی`). 86 of 100 word forms were found in 34.7 million words of the South Azerbaijani Wikipedia and FineWeb-2.
- `az-Armn` follows the songbook of Arti Oghlu from New Julfa (18th and 19th centuries), whose letters [Soner Atalan lists](https://doi.org/10.12981/mahder.1513836). Armenian has no `ə`, `ö` and `ü`: they are `եա`, `եօ` and `իւ` behind a consonant.
- `az-Geor` follows the poems that Sayat-Nova wrote in Georgian letters. They have one letter for `ə` and `e`, for `ü` and `u`; the others are chosen in the same way.
