# Basque

Notes on the texts in [`eu/`](eu) and [`eu-x-irulegi/`](eu-x-irulegi). Change a text in `eu/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- Basque has no known relative. The texts are in the common standard, Batua, for a reader addressed as `zu`.
- The one who does something has the ending `-k`: `Beltzak irabazi du`, Black has won. All colors, `Zu` and `{player}. jokalaria` end in a way that lets it follow the value: `{color}k`, `{color}ren` (of), `{color}rentzat` (for).
- A noun behind a number stays as it is: `5 harri`. An ordinal has a full stop: `2. egiaztapena`.
- A ply is a `jokaldi-erdi` (half a move), a fork a `mehatxu bikoitza` (a double threat), pruning `inausketa` (trimming trees), a gate an `egiaztapen`, an intersection an `elkargune` (a meeting place); shapes are `hiruko`, `lauko` and `bosteko`.
- Every word was looked up in 22 million words of the Basque Wikipedia. No sentence was copied.

## The signs of Irulegi

`eu-x-irulegi` is written in the signs of the [Hand of Irulegi](https://en.wikipedia.org/wiki/Hand_of_Irulegi), a bronze hand of the 1st century BC found near Pamplona in 2021. Its first word is `sorioneku`; `zorioneko` is Basque for "of good fortune". Whether its language is an early Basque is not settled, so this is today's Basque in signs that the country knew 2,000 years ago, not a text of that time.

- The signs are those of the northeastern Iberian script, which is not in Unicode. A vowel, `l`, `m`, `n`, two kinds of `r` and two of `s` have signs of their own; `b`, `d`, `g`, `k` and `t` only stand with a vowel, `ba be bi bo bu`. The pairs `ga`/`ka` and `da`/`ta` differ by a line, as in the older inscriptions; `gu` and `ku` are one sign.
- [`irulegi.ts`](../i18n/basque/irulegi.ts) spells: a consonant without a vowel borrows the nearest one (`beltzak` is `be-l-sa-ka`), `z` is the `s` of the hand, `s`, `x` and `tx` its other one, `p` and `f` are `b`, `h` is left out.
- The texts keep the sounds in full-width letters, `ｓｏｒｉｏｎｅｋｏ`, which a reader can copy; the font shows them as signs. It was drawn for this site ([`irulegi-font/`](../i18n/basque/irulegi-font)), in the angular shapes of the hand.
