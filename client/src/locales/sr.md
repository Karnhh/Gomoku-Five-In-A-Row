# Serbian

Notes on the texts in [`sr/`](sr) and [`sr-Latn/`](sr-Latn). Change a text in `sr/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- Serbian is written in two alphabets that everybody in the country reads. The texts are in Cyrillic; [`latin.ts`](../i18n/serbian/latin.ts) writes the same words in Latin letters, one or two for each: `љ` is `lj`, `џ` is `dž`.
- Sentences speak to the reader as `ви`; a button is a short command (`Играј`, `Затвори`).
- `{color}` and `{player}` do not decline, so they stand behind a colon: `Победа: {player}`.
- A ply is a `полупотез` (half a move), a node a `чвор`, pruning `одсецање`, a gate a `провера`, a fork a `виљушка`; shapes are `тројка`, `четворка` and `петица`.
- Every word was looked up in 12.8 million words of the Serbian Wikipedia. No sentence was copied.
