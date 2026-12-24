# Maya glyphs

The texts in [`yua-Maya/`](yua-Maya) are those of [`yua/`](yua), the same sentences in the signs of the ancient cities. Do not edit them: change the text in `yua/` and run

```sh
node --experimental-strip-types client/src/i18n/maya/write.ts
```

A test fails if the two differ. [`yua.md`](yua.md) explains the words.

- **An editor shows boxes here, and that is fine.** Unicode has no Maya syllables yet. They stand in its Private Use Area, in places that mean something on this site only, and the site’s own font draws them.
- Yucatec Maya is the language of three of the four books that survive, and their scribes could spell any word by syllables. So does [`spelling.ts`](../i18n/maya/spelling.ts): _tuunich_ is tu-ni-chi. A consonant at the end of a syllable takes the vowel before it, which stays silent. Ancient scribes also used signs for whole words; here everything is spelled out.
- Tones and long vowels are not written. The words with _p’_ use the signs of _p_, and letters that Maya lacks take the nearest one: _internet_ is i-ni-te-le-ne-te.
- Two signs make a block, read from top to bottom; one that is left over has a block to itself. Words are separated by spaces and sentences by `·`.
- Numbers are written by [`numbers.ts`](../i18n/maya/numbers.ts): a dot is one, a bar five and a shell zero, and each place is worth twenty times the next. What is less than one follows a point, in twentieths: 0.45 is 𝋠.𝋩.
- The font was drawn for this site: [`i18n/maya/font/`](../i18n/maya/font) has the strokes and the script that builds it. The signs are freely simplified after the shapes of the ancient ones, so that they can be read at the size of a text. No drawing or font was traced. For some syllables scribes had no sign, or none is known today: those marked “new” were put together for this site.
- Names, code and formulas that the Persian texts keep in Latin letters stay so here.

| Sign | Place  | Syllable | Shows                 | New |
| ---- | ------ | -------- | --------------------- | --- |
|     | U+E100 | a        | the head of a turtle  |     |
|     | U+E101 | e        |                       |     |
|     | U+E102 | i        |                       |     |
|     | U+E103 | o        |                       |     |
|     | U+E104 | u        |                       |     |
|     | U+E105 | ba       |                       |     |
|     | U+E106 | be       | a footprint           |     |
|     | U+E107 | bi       |                       |     |
|     | U+E108 | bo       |                       |     |
|     | U+E109 | bu       |                       |     |
|     | U+E10A | cha      |                       |     |
|     | U+E10B | che      |                       |     |
|     | U+E10C | chi      | a hand                |     |
|     | U+E10D | cho      | a jaw                 |     |
|     | U+E10E | chu      |                       |     |
|     | U+E10F | ch’a     |                       |     |
|     | U+E110 | ch’e     |                       | yes |
|     | U+E111 | ch’i     |                       | yes |
|     | U+E112 | ch’o     |                       |     |
|     | U+E113 | ch’u     |                       | yes |
|     | U+E114 | ja       | the moon              |     |
|     | U+E115 | je       |                       | yes |
|     | U+E116 | ji       |                       |     |
|     | U+E117 | jo       |                       | yes |
|     | U+E118 | ju       | the head of an iguana |     |
|     | U+E119 | ka       | a fin                 |     |
|     | U+E11A | ke       | antlers               |     |
|     | U+E11B | ki       | plumes                |     |
|     | U+E11C | ko       | a bone                |     |
|     | U+E11D | ku       | a stone               |     |
|     | U+E11E | k’a      | a fist                |     |
|     | U+E11F | k’e      |                       | yes |
|     | U+E120 | k’i      | a wing                |     |
|     | U+E121 | k’o      |                       |     |
|     | U+E122 | k’u      | a nest                |     |
|     | U+E123 | la       | a face upside down    |     |
|     | U+E124 | le       |                       |     |
|     | U+E125 | li       | a mirror              |     |
|     | U+E126 | lo       |                       |     |
|     | U+E127 | lu       |                       |     |
|     | U+E128 | ma       |                       |     |
|     | U+E129 | me       |                       | yes |
|     | U+E12A | mi       | a flower              |     |
|     | U+E12B | mo       |                       |     |
|     | U+E12C | mu       |                       |     |
|     | U+E12D | na       |                       |     |
|     | U+E12E | ne       | a tail                | yes |
|     | U+E12F | ni       | a tail                |     |
|     | U+E130 | no       |                       |     |
|     | U+E131 | nu       | a knot                |     |
|     | U+E132 | pa       | a mat                 |     |
|     | U+E133 | pe       |                       |     |
|     | U+E134 | pi       | a bundle              |     |
|     | U+E135 | po       | plaiting              |     |
|     | U+E136 | pu       | reeds                 |     |
|     | U+E137 | sa       |                       |     |
|     | U+E138 | se       |                       | yes |
|     | U+E139 | si       |                       |     |
|     | U+E13A | so       | a shell               | yes |
|     | U+E13B | su       |                       |     |
|     | U+E13C | ta       |                       |     |
|     | U+E13D | te       | wood                  |     |
|     | U+E13E | ti       | a torch               |     |
|     | U+E13F | to       | smoke                 |     |
|     | U+E140 | tu       |                       |     |
|     | U+E141 | t’a      |                       |     |
|     | U+E142 | t’e      |                       | yes |
|     | U+E143 | t’i      |                       | yes |
|     | U+E144 | t’o      | drops                 | yes |
|     | U+E145 | t’u      |                       | yes |
|     | U+E146 | tsa      | a star                | yes |
|     | U+E147 | tse      |                       | yes |
|     | U+E148 | tsi      |                       |     |
|     | U+E149 | tso      | a centipede           | yes |
|     | U+E14A | tsu      | ribs                  |     |
|     | U+E14B | ts’a     | a bowl                |     |
|     | U+E14C | ts’e     |                       | yes |
|     | U+E14D | ts’i     |                       |     |
|     | U+E14E | ts’o     |                       | yes |
|     | U+E14F | ts’u     |                       | yes |
|     | U+E150 | wa       |                       |     |
|     | U+E151 | we       |                       | yes |
|     | U+E152 | wi       | roots                 |     |
|     | U+E153 | wo       | a toad                |     |
|     | U+E154 | wu       |                       | yes |
|     | U+E155 | xa       |                       |     |
|     | U+E156 | xe       |                       | yes |
|     | U+E157 | xi       | a skull               |     |
|     | U+E158 | xo       | a flower              | yes |
|     | U+E159 | xu       | an ant                |     |
|     | U+E15A | ya       |                       |     |
|     | U+E15B | ye       | a hand that gives     |     |
|     | U+E15C | yi       |                       |     |
|     | U+E15D | yo       | a leaf                |     |
|     | U+E15E | yu       |                       |     |
