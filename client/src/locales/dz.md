# Dzongkha

Notes on the texts in [`dz/`](dz) and in [`dz-Latn/`](dz-Latn), which is written from it. Change a text in `dz/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the two.

- Dzongkha is the national language of Bhutan. It shares its letters with Tibetan and is a language of its own: `ཨིན` for _is_, `འབད` for _do_, `ལུ` for _to_, `གནང` for _please_.
- Words are written as in Bhutan, with the endings joined: `རྩེདམོ`, `དཀརཔོ`, `ཡོདཔ་ཨིན`, `བཏངམ་ཨིན`. A stem that ends in `ག ད ས` takes `པ`, one in `ང ན` takes `མ`, one in a vowel, `ར` or `ལ` takes `ཝ`.
- All sentences were written for this site. The words were looked up one at a time in [FineWeb-2](https://huggingface.co/datasets/HuggingFaceFW/fineweb-2) (12 million syllables), [GATITOS](https://github.com/google-research/url-nlp) and the Dzongkha Wikipedia; terms that none of them has were built from words that they do, such as `རྩེད་པང`, the board of a game.
- Numbers are written with `༠–༩`, formulas with 0–9.

## Three ways to write it

- `dz` is the print of Bhutan, in the font Jomolhari.
- `dz-x-joyig` is Joyig, the quick hand of Bhutan, on signs, invitations and money: the same folder in another font, ThinWangT Joyig.
- `dz-Latn` is Roman Dzongkha, the official romanization of 1991, which writes what is heard and not the letters: `བརྟག་དཔྱད` is `takcê`. `’` in front marks a high tone, `°` a consonant without voice, `^` a long vowel. [`sounds.ts`](../i18n/dzongkha/sounds.ts) has the rules of the _Guide to Official Dzongkha Romanization_ (Dzongkha Development Commission, 1991), and [`words.json`](../i18n/dzongkha/words.json) the words of more than one syllable and those that are spoken in their own way. A new word of more than one syllable belongs there.
