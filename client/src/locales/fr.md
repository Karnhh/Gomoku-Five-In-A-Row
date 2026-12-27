# French

Notes on the texts in [`fr/`](fr), [`fr-Dupl/`](fr-Dupl) and the entry `fr-x-civilite`, which shows the texts of `fr/` in another font. Change a text in `fr/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts) and `python3 client/src/i18n/open-fonts/fetch.py Duployan`. A test names a word that its font lacks.

- The French of France, for a reader addressed as `vous`. A ply is a `demi-coup`, a fork a `fourchette`, pruning `élagage`, a gate a `contrôle`; the clock is a `pendule`, as in chess.
- `:`, `;`, `!`, `?` and the inside of `« »` have a no-break space.
- Every word was looked up in a spelling dictionary and in 18 million words of the French Wikipedia. No sentence was copied.

## Shorthand

`fr-Dupl` is the shorthand that Émile Duployé published in 1860. It writes sounds, not letters, and was taught in schools until the typewriter and the dictating machine replaced it. The signs are those of the method's [advertising card of 1912](https://commons.wikimedia.org/wiki/File:Stenographie_Duploye-1912-carte.jpg).

- [`sounds.ts`](../i18n/french/sounds.ts) has the rules from spelling to sound and the words they read wrongly. They were compared with 1,100 words of [WikiPron](https://github.com/CUNY-CL/wikipron).
- An `e` that is not heard has no sign. `s` and `z`, `j` and `ch`, `n` and `gn` differ by a dot, as on the card.
- Unicode has the signs, but browsers cannot join them: Chrome gives up on the thousands of rules of Noto Sans Duployan, Safari needs seconds. So [`joined.py`](../i18n/open-fonts/joined.py) joins every word of the texts once and puts it into the font as one stroke.

## Civilité

`fr-x-civilite` is the type that Robert Granjon cut in Lyon in 1557 after the handwriting of his time. Children learned to read handwriting from it until the 19th century. Its font was drawn for this site after a page he printed that year ([`civilite-font/`](../i18n/french/civilite-font)): a long s inside words, a round one at their end. Granjon's last `e` has a horn that looks like the accent of `é` today, so the font leaves it out.
