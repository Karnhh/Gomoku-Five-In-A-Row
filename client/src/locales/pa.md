# Punjabi

Notes on the texts in [`pa/`](pa) and its four other scripts. Change a text in `pa/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the folders.

- `pa/` is in Gurmukhi, as in the schools of the Indian Punjab. Its words are, where there is a choice, those that Pakistan says too: `ਤਸਵੀਰ`, `ਵਜ੍ਹਾ`, `ਨਤੀਜਾ`.
- The reader is `ਤੁਸੀਂ`, with polite imperatives (`ਚੁਣੋ`, `ਦਬਾਓ`). `{color}` and `{player}` stand behind a colon, since nouns and verbs agree with them.
- All sentences were written for this site. The words were looked up in 11.7 million words of the Punjabi Wikipedia, 30 million of the western one, and [GATITOS](https://github.com/google-research/url-nlp).

| English | Punjabi           |     | English     | Punjabi               |
| ------- | ----------------- | --- | ----------- | --------------------- |
| board   | ਬੋਰਡ               |     | node, leaf  | ਗੰਢ (a knot), ਪੱਤਾ      |
| stone   | ਗੋਟੀ               |     | prune       | ਛਾਂਗਣਾ (to lop a tree) |
| move    | ਚਾਲ               |     | gate, check | ਜਾਂਚ                   |
| ply     | ਕਦਮ (a step)      |     | fork        | ਦੋਹਰਾ ਹਮਲਾ             |
| score   | ਅੰਕ (school marks) |     | three, four | ਤਿੱਕੜੀ, ਚੌਕੜੀ           |

## The other scripts

- `pa-Arab`, Shahmukhi, is the script of Pakistan, where most speakers live. It does not follow letter by letter: words from Arabic and Persian keep their old letters (`ਗ਼ਲਤ` is `غلط`), short vowels are not written, and some words are others (`ਵਿਸ਼ਲੇਸ਼ਣ` is `تجزیہ`, `ਹੈ` is `اے`). [`shahmukhi.json`](../i18n/punjabi/shahmukhi.json) lists them, [`shahmukhi.ts`](../i18n/punjabi/shahmukhi.ts) has the rules. A word that comes new into `pa/` and has `ਖ਼`, `ਜ਼`, `ਸ`, `ਤ`, `ਹ` or a final `ਾ` from Persian needs an entry there.
- `pa-Latn` is what people type. No spelling is official; [`popularLatin.ts`](../i18n/devanagari/popularLatin.ts) writes a long vowel double inside a word and single at its end, and leaves out the `a` that is not heard. English words keep their spelling ([`latin.json`](../i18n/punjabi/latin.json)).
- `pa-Deva`, Devanagari, was used for Punjabi by Hindu writers in the first half of the 20th century and helps readers of Hindi. Letter by letter.
- `pa-Mahj`, Mahajani, is the script in which merchants kept their books until the 20th century. It has no signs for vowels, as the older hands of the region did not, so two words can look the same: this version is for the eye of someone who knows the texts. Its font is Noto Sans Mahajani.
