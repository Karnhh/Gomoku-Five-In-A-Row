# Esperanto

Notes on the texts in [`eo/`](eo) and [`eo-Shaw/`](eo-Shaw). Change a text in `eo/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- Buttons are infinitives (`Ludi`, `Fermi`), instructions have `-u` (`Tuŝu`, `Elektu`). The reader is `vi`.
- `{color}` and `{player}` cannot take the ending of the accusative, so they stand behind a colon: `Venko: {player}`.
- Shapes are nouns made of numbers: `triopo`, `kvaropo`, `kvinopo`. A ply is a `duonmovo`, pruning `stucado` (trimming a tree), a gate a `kontrolo`, a fork a `duobla atako`.
- Every word was looked up in 19.8 million words of the Esperanto Wikipedia; technical compounds that it lacks are built from words it has. No sentence was copied.
- `eo-Shaw` is the [Ŝava alfabeto](<https://en.wikipedia.org/wiki/Shavian_alphabet#Shavian_in_Esperanto_(%C5%9Cava_alfabeto)>), Shavian as John Wesley Starling arranged it for Esperanto: one letter for one sound, with some letters that mean another sound in English ([`shavian.ts`](../i18n/esperanto/shavian.ts)). The ligatures of the booklet are not in Unicode and are left out. Its font is Noto Sans Shavian.
