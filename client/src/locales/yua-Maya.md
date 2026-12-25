# Maya glyphs

The texts in [`yua-Maya/`](yua-Maya) are those of [`yua/`](yua), the same sentences in the signs of the ancient cities. Do not edit them: change the text in `yua/` and run

```sh
node --experimental-strip-types client/src/i18n/maya/write.ts
```

A test fails if the two differ. [`yua.md`](yua.md) explains the words.

- Unicode has no Maya syllables yet. The texts have them in full-width Latin letters, `ｔｕｎｉｃｈｉ`, and the site’s own font draws each syllable as its sign. So an editor, the title of a browser tab and a screen reader show something that can be read. Nothing else on the site uses these letters.
- Yucatec Maya is the language of three of the four books that survive, and their scribes could spell any word by syllables. So does [`spelling.ts`](../i18n/maya/spelling.ts): _tuunich_ is tu-ni-chi. A consonant at the end of a syllable takes the vowel before it, which stays silent. Ancient scribes also used signs for whole words; here everything is spelled out.
- Tones and long vowels are not written. The words with _p’_ use the signs of _p_, and letters that Maya lacks take the nearest one: _internet_ is i-ni-te-le-ne-te.
- Two signs make a block, read from top to bottom; one that is left over has a block to itself. Words are separated by spaces and sentences by `·`.
- Numbers are written by [`numbers.ts`](../i18n/maya/numbers.ts): a dot is one, a bar five and a shell zero, and each place is worth twenty times the next. What is less than one follows a point, in twentieths: 0.45 is 𝋠.𝋩.
- The font was drawn for this site: [`i18n/maya/font/`](../i18n/maya/font) has the strokes and the script that builds it. The signs are freely simplified after the shapes of the ancient ones, so that they can be read at the size of a text. No drawing or font was traced. For some syllables scribes had no sign, or none is known today: _ch’e_, _ch’i_, _ch’u_, _je_, _jo_, _k’e_, _me_, _ne_, _se_, _so_, _t’e_, _t’i_, _t’o_, _t’u_, _tsa_, _tse_, _tso_, _ts’e_, _ts’o_, _ts’u_, _we_, _wu_, _xe_, _xo_ were put together for this site.
- Names, code and formulas that the Persian texts keep in Latin letters stay so here.

![All signs with their syllables](../i18n/maya/font/signs.svg)
