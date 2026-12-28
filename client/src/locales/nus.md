# Nuer

Notes on the texts in [`nus/`](nus) and [`nus-Arab/`](nus-Arab). Change a text in `nus/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- The spelling is that of the Bible and of schoolbooks: a breathy vowel has a line below (`gua̱th`), a long one is doubled. Writers differ; the commonest form in the open texts was taken.
- A stroke in front of a verb says "not": `/cɛ lät`, it does not work. No line may end behind it.
- The verb needs a helper with the person in it: `cɛ thuk` it has finished, `bɛ tok` it will begin, `derɛ gɛr` it can change, `bɛ dhil` it must. `ca la̱th` is "has been placed", `ba guil` "will be checked".
- Texts are short and use few words, since the open texts are few: 0.4 million words of FineWeb-2, OLDI Seed and [GATITOS](https://github.com/google-research/url-nlp), and the dictionary of Ray Huffman (1929). All sentences were written for this site.
- Things that Nuer has no word for keep the name they have in these texts (`kamɛra`, `intɛrnɛt`, `wɛbthay`) or get one in the same way (`thɛrbɛr`, `brawthɛr`): Nuer has no `s`, `f`, `v` and `z`.

| English | Nuer                          |     | English      | Nuer                       |
| ------- | ----------------------------- | --- | ------------ | -------------------------- |
| board   | thubur                        |     | root, node   | ciök (a leg), kuɔ̱r         |
| stone   | päm                           |     | branch, leaf | kar, jith (an ear)         |
| move    | ja̱l                           |     | prune        | tɛm (to cut)               |
| ply     | käth (a step)                 |     | gate, check  | ɣɔ̱n (a test)               |
| turn    | gua̱th ŋarä (the time to play) |     | fork         | riɛk da̱ŋ rɛw (two dangers) |

## Arabic letters

In the 1950s the Sudan had schoolbooks for nine languages of the south written in Arabic letters, Nuer among them. The books are not to be had, but one of their two authors, Yusuf al-Khalifa Abu Bakr, published the signs that he later set for the languages of Africa ([`arabic.ts`](../i18n/nuer/arabic.ts)): `o` has a wave above, `ɔ` a hamza above, `e` a hamza below, `ɛ` a stroke below, and `ä` a turned damma. A breathy vowel has the sign of the clear one. The font is Noto Sans Arabic.
