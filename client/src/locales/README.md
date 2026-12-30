# Site texts

One folder per language, the same files in each. American English (`en-US/`) defines which texts exist.

| Files                                                                               | Loaded                              |
| ----------------------------------------------------------------------------------- | ----------------------------------- |
| `common`, `appearance`, `home`, `play`, `online`, `multiplayer`, `analyze`, `photo` | before the first screen             |
| `learn`, `boardReader`, `patterns`, `manual`, `references`                          | after it, or when such a page opens |
| `names`: what the language calls the others, where browsers have no name            | before the first screen             |

A visitor downloads only the language they read, and that of their browser once they open the language menu. Drafts also load English to fill gaps. [The build plugin](../../localeBundles.ts) creates both bundles for each available language from [the same file list](../i18n/files.ts). Adding a language requires no new import or route.

## Add a language

1. Add an entry to `allLanguages` in [`i18n/catalog.ts`](../i18n/catalog.ts) with its [BCP 47 tag](https://www.w3.org/International/articles/language-tags/), its own name and `draft: true`. Use one entry per script (e.g. `pa`, `pa-Arab`) or spelling. Use a private subtag such as `hrx-x-boll` if no registered tag fits. Give `english`, `numbersLike` and `pluralsLike` where browsers lack a name or the rules: Chrome knows few small languages. Give `otherTags` where browsers call the same language something else, as with N’Ko (`nqo`).
2. Create a folder named after the tag. Start with one translated file using the keys from `en-US/`. Omit untranslated keys and files so the site can show English there. In `photo.cameraSideWords`, separate the words for the front and back cameras with a literal `|`.
3. Run `npm run test:i18n` from the project root. It counts translated keys for each draft and checks placeholders, plural forms and script rules.
4. Run `npm run dev` and select the draft from the language menu. Check numbers, text direction, fonts and the fallback for unfinished pages. Only the local development server and the Vercel preview of the `dev` branch include draft bundles.
5. If browsers lack its name in other languages, add it to their `names.json`. Its own `names.json` names the languages they lack in it. The languages in runes need a name for every other one, in [`runes/texts/`](../i18n/runes/texts)`*/names.json`; then run `node --experimental-strip-types client/src/i18n/runes/write.ts`.
6. Give it an entry in [`shared/lineBreaks.ts`](../../../shared/lineBreaks.ts) with the words that count or number something, so that no line ends between `5` and `stones`. If its letters need a font, give the font a row in [`i18n/scriptFonts.ts`](../i18n/scriptFonts.ts), name the font in [`i18n/catalog.ts`](../i18n/catalog.ts) with the height of a line (`font: { family, letter, line }`) and run `node --experimental-strip-types client/src/i18n/writeFontFaces.ts`, which writes the rules. Only a script that needs more gets a stylesheet in [`i18n/scripts.css`](../i18n/scripts.css). Long words, long button labels, or letters that touch are `traits` in the catalog; the stylesheets go by the traits and name no languages.
7. Remove `draft: true` and rerun `npm run test:i18n`. Every English key must now have a translation.
8. Run `npm run test:browser -- --project=chromium look.spec.ts --grep 'th:'`, replacing `th` with the new tag. This checks the menu, pages, games and rooms at different screen sizes. Run `npm test` before merging.

## Writing a text

| Syntax                                      | Meaning                                                                                                                    |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `{player} to move`                          | A value from the code. Move it anywhere in the sentence.                                                                   |
| `{n, plural, one {# move} other {# moves}}` | By the plural rules of the language; `#` is the number. Russian needs `one`, `few`, `many` and `other`; Thai only `other`. |
| `{n, plural, =0 {none} other {#}}`          | An exact number first                                                                                                      |
| `{you, select, yes {win} other {wins}}`     | By a word from the code                                                                                                    |
| `'{'`                                       | A brace shown as text                                                                                                      |
| `Press <b>Next</b>`                         | Bold words. The only tag there is.                                                                                         |

- One sentence is one text, so that every language can choose its own word order. Bold words are part of it, and a button or a link inside it is a value like any other: `{undo} takes back one move`. The tests reject a sentence in pieces.
- Keep spaces at the start or end of a text: it joins another one.
- `\n` in `home.tagline` sets the line breaks by hand. Break where a reader would pause.
- A value comes in as it stands in a list: `{color}` is “Black”, `{player}` is “you”, “your friend” or “Black”. Where your language needs another case or another form of the verb, set the value apart: `koniec czasu ({player})`, `Ræd: {color}`.
- Read the text next to the button or field it speaks of, and use the same word. If the button says “flash”, the hint does not say “light”.
- `photo.cameraSideWords` lists words, separated by `|`, that a camera's name uses for its side.

## English

`en-US` and `en-GB` hold the same sentences. Change a text in both; a test names the ones that differ in more than spelling. Browsers set to English get American English in the United States, Puerto Rico and the Philippines, and British English everywhere else.

## Right-to-left languages

The script decides the direction, and the whole page is mirrored: nothing to set per language. In the code:

- Use `margin-inline-start`, `inset-inline-end`, `text-align: start` and so on, not `left` and `right`. A test checks the spacing. Only the safe area around a phone's camera keeps its real side.
- What a mirrored page needs on top of that is in [`i18n/rtl.css`](../i18n/rtl.css): arrows, scenery, and the parts that keep their direction (boards, coordinates, scores, code).
- Arrows typed in a text belong to the translator: `Next →` is `بعدی ←`.
- Formulas in a text go between U+2066 and U+2069, or they turn around: `9 = 3²`.
- Between two texts, use `common.separator`. The dot `·` looks like a Persian zero.
- Write a number in a sentence or on a button with `num()`, so that Persian gets ۳, and several of them with `list()`, which knows the comma of each script. Coordinates, clocks and scores keep 0–9, like the board.

## Urdu

- `ur` is written in Urdu letters, `ur-Latn` in Latin ones, as many people write it in chats, on posters and in film titles. They hold the same sentences. Change a text in both.
- The reader is `آپ` (`aap`), with polite imperatives (`چنیں`, `chunein`). Verbs agree with a man or a woman, so what `{player}` does is said with a noun behind a colon: `جیت: {player}`, `باری: {player}`.
- A stone is a `مہرہ` (a piece of a board game), an intersection a `چوراہا` (a crossroads), a point a `نقطہ`, a ply a `قدم` (a step), pruning `چھنٹائی`, a gate a `جانچ` (a check), a fork a `دوہرا حملہ` (a double attack). Shapes: `کھلے` open, `بند` closed, `ٹوٹے` split.
- Roman Urdu has no official spelling. The texts write long vowels double (`khaali`, `qataar`), `keh` for "that" and `ke` for "of".
- The full stop is `۔`, calculations go between U+2066 and U+2069 as in Persian. The letters come from the device: Apple's draw Urdu in the hanging Nastaliq hand, others in Naskh.
- Every word in Urdu letters was looked up in the Urdu Wikipedia (16 million words read); the ones it lacks are technical loans, checked by hand. No sentence was copied.

## Tamazight

One language in three scripts: `zgh-Tfng` (Tifinagh), `zgh-Latn` and `zgh-Arab`. Change a text in `zgh-Tfng/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). [`zgh-Tfng.md`](zgh-Tfng.md) explains the words and the spelling tables. The Tifinagh letters come from the npm package `@fontsource/noto-sans-tifinagh`; the other two use the fonts of the device.

## Tswana

- The spelling is the one of schools and newspapers in Botswana and South Africa: `š` is written (`mošwa`, `tšhono`), `ê` and `ô` only stand in textbooks and are left out.
- The reader is `o` (one person), in the plain polite style of public notices. The greeting for a man is `Dumela rra`, for a woman `Dumela mma`: the site cannot know which, so it does not greet.
- Every verb and adjective agrees with the class of its noun. A stone is a `letlapa` (`le lentsho`, `le lesweu`), stones are `matlapa` (`a mantsho`, `a masweu`), and in the shapes only the number is left: `a le mararo a a bulegileng`. The colors by themselves are nouns: `Bontsho`, `Bosweu`.
- A number follows its noun with `le`: `matlapa a le 5`. The rules in [`shared/lineBreaks.ts`](../../../shared/lineBreaks.ts) keep `le` and the number on one line.
- A turn is a `tšhono`, a move a `motsamao`, a ply a `kgato` (a step), an intersection a `makopanelo`, a node a `lefuto` (a knot), a gate a `tlhatlhobo` (a check), pruning `go kgaola dikala` (to cut branches). "Boto" is the board, so the bot is the `khomputara`.
- The words were counted in GATITOS, SMOL, FineWeb-2 and the Tswana Wikipedia (10 million words). No sentence was copied.

## Dhivehi

- `dv` is written in Thaana, from right to left; `dv-Latn` is made from it by the rules in [`i18n/thaana/spelling.ts`](../i18n/thaana/spelling.ts), the Latin letters the government laid down in 1976. Change `dv`, then run `node --experimental-strip-types client/src/i18n/writeSpellings.ts`.
- Thaana marks every vowel. A consonant without one carries a sukun; only `ނ` before another consonant and `ރ` in loans stand bare. A word can never end in `ހް`: the h that is heard at the end is `އް` or `ށް` (`އެއް` is "eh", `ރަށް` is "rah").
- Requests use the polite verb (`ކުޅުއްވާ`, `ފިއްތަވާ`), the reader is `ތިޔަ ފަރާތް`, on short labels `ތިބާ`. Sentences end in `އެވެ`, as in print.
- A noun after a number does not change, so there is one plural form.
- [`dv.md`](dv.md) lists the words chosen.

## Tigrinya

- The spelling is that of Eritrea: `ጸ` and `ኣ`, not `ፀ` and `አ`; `ቈ` and `ቝ` are kept (`ዕምቈት`, `ኣቝጽልቲ`). A comma is `፣`, a full stop `።`, a colon before a list or a quote `፦`. Numbers use 0–9, as in the newspapers.
- The reader is addressed with respect: `-ኩም` and the plural of the verb (`ምረጹ`, `ጠውቑ`). Decline is `ኣይፋል`, accept is `ሕራይ`.
- How common a word is and how it is used was checked in [TLMD](https://doi.org/10.5281/zenodo.5139094) (Gaim et al., CC BY 4.0), 35 million words from Eritrean newspapers and other pages. No sentence was copied.
- The game is `ሓሙሽተ ብሓደ መስርዕ`, a stone `እምኒ` (`ኣእማን`), an intersection `ነጥቢ`, a move and a ply `ስጉምቲ` (a step), a score `ግምት` (an estimate). Shapes: `ክፉት` open, `ዕጹው` closed, `ማንታ` (twins) a fork.
- The letters come from the visitor's device; [`i18n/ethiopic.css`](../i18n/ethiopic.css) says when a font is downloaded.

## Nepali

- The reader is `तपाईं` and the friend in a room is spoken of with the same respect (`माग्नुभयो`); buttons end in `-नुहोस्`. Black, White and the pieces are things: `कालोले खेल्छ`.
- Numbers use १२३, also with a point (`०.४५`) and grouped by hundreds after the thousand (`५,४९,९४६`). Formulas, coordinates and room codes keep 0–9.
- A case ending is joined to a Nepali word (`कालोको`) and to a value such as `{color}` or `{player}`; after Latin letters, digits and quotation marks it stands apart (`AI ले`), and `keepTogether()` keeps it on the same line. A sentence ends with `।`, with no space before it.
- The game keeps its name, Gomoku; the goal is `एकै लहरमा पाँच`. A stone is `गोटी`, a move `चाल`, a ply `अर्धचाल`, an intersection `काटिने बिन्दु`, a square `कोठा`, a score `स्कोर`, a gate `जाँच` (a check), pruning `छँटाइ`. The game tree is a `रूख` with `जरा`, `हाँगा` and `पात`. Shapes: `खुला` open, `बन्द` closed, `रोकिएको` blocked, `दोबाटो` (where a road splits) a fork.
- The bot is `कम्प्युटर`: `बोट` means a plant.
- Every word was compared with the Nepali lexicon in Google's [Language Resources](https://github.com/google/language-resources) (CC BY 4.0), 54,000 words; the forms it lacks were checked by hand. No sentence was copied.
- The letters come from the visitor's device; [`i18n/devanagari.css`](../i18n/devanagari.css) says when a font is downloaded.

## Telugu

- The reader is `మీరు` and the friend in a room `మీ ఫ్రెండ్`, with the verb of respect, which also says neither he nor she (`అడుగుతున్నారు`). Buttons end in `-ండి`. Black, White, the bot and the advisor are things: `నలుపు ఆడుతుంది`.
- Endings are joined to the word, also to digits and Latin letters: `AIకి`, `Googleకు`, `10⁷⁰కు`. They are not joined to `{player}`, which can be `మీరు`: a colon or brackets set it apart (`సమయం ముగిసింది ({player})`).
- A zero-width non-joiner (U+200C) stands inside loans where two consonants must not melt into one sign: `ఆన్‌లైన్`, `ట్యాబ్‌లు`.
- Numbers use 0–9, as Telugu newspapers do, and are grouped as in India: `5,49,946`; a million is `పది లక్షలు`.
- The game keeps its name, Gomoku; the goal is `ఒకే వరుసలో ఐదు`. A stone is `పావు`, a move `ఎత్తు` (as in chess), a ply `అంచె` (a stage), an intersection `ఖండన బిందువు`, a square `గడి`, a gate `తనిఖీ` (a check), pruning `కోత` (cutting). The game tree is a `చెట్టు` with `వేరు`, `కొమ్మ` and `ఆకు`. Shapes: `తెరిచిన` open, `మూసిన` closed, `జంట దాడి` (a double attack) a fork.
- Every word was compared with the Telugu Wikipedia (26 million words read); the forms it lacks were checked by hand. No sentence was copied.
- The letters come from the visitor's device; [`i18n/telugu.css`](../i18n/telugu.css) says when a font is downloaded.

## Udmurt

[`udm.md`](udm.md) has the words and the rules. `keepTogether()` ties an ending to its number (`1-тӥ`) and a number to what it counts. The letters `ӝ ӟ ӥ ӧ ӵ` come from IBM Plex Sans, see [`i18n/scriptFonts.ts`](../i18n/scriptFonts.ts).

## Vietnamese

- The site's own font lacks its letters (`ư`, `ạ`, `ế`); [`i18n/scriptFonts.ts`](../i18n/scriptFonts.ts) adds them from IBM Plex Sans, the same design. Type every letter as one character (NFC), not a letter and its marks; a test checks it.
- The game is `cờ caro`, a stone is `quân`, a move and a ply are `nước`, an intersection is `giao điểm`. The reader is `bạn`; the friend in an online room is `bạn chơi`, so that the two do not mix.
- Shapes have the names players use: bốn thoáng, bốn bị chặn, ba thoáng, ba nhảy, nước đôi.
- Decimals have a comma (`0,45`) and thousands a dot (`10.000`).

## Japanese and Cantonese

- Their letters come from the visitor's device; no font is downloaded. [`i18n/han.css`](../i18n/han.css) names the fonts, so that nobody gets the shapes of another country, and has the line breaking.
- Cantonese is written as people in Hong Kong speak (`嘅`, `喺`, `唔`, `咗`), not in Standard Chinese. Use characters every device has: `撳`, not the rare variants.
- No spaces between these letters and Latin letters or digits. Digits are half-width; `、。「」（）：？` are full-width.
- `keepTogether()` in [`shared/text.ts`](../../../shared/text.ts) keeps a number with its counter (`5手`, `5分鐘`, `第3節`) by adding U+2060. Do not type it in a text.
- A text that names a button or a tab puts its exact label in `「」`.

## Korean

- One entry: the standard of South Korea, in polite sentences that end in `-습니다`; buttons are nouns or end in `-기`.
- The letters come from the visitor's device; no font is downloaded. [`i18n/korean.css`](../i18n/korean.css) names the fonts and lets a line end only between words.
- A particle depends on the last sound of the word before it (`돌을`, `수를`). Do not put `은/는`, `이/가`, `을/를` or `(으)로` right after a value whose sound can differ, such as `{color}` or `{player}`: write `{color} 차례` or `{color} 쪽이`. `에`, `에서` and `의` fit every word.
- A number and its counter have no space between them: `5초`, `3명`. `keepTogether()` ties a number to the word before it (`관문 2`).
- Shapes have the names players use: 열린 4, 막힌 4, 띈 3, 사삼, 사사, 쌍삼.

## Arabic

[`ar.md`](ar.md) has the words, the spelling and the rules. The folder `ar/` is edited; nine others, from the chat alphabet to the Musnad of ancient Yemen, are written from it.

## Tumbuka

[`tum.md`](tum.md) has the words, the spelling and the rules.

## Hakha Chin

[`cnh.md`](cnh.md) has the words, the spelling and the rules.

## Tibetan

[`bo.md`](bo.md) has the words, the spelling and the rules.

## Dzongkha

[`dz.md`](dz.md) has the words, the spelling and the rules. `dz-x-joyig` is the same folder in another font.

## Santali

[`sat.md`](sat.md) has the words, the spelling and the rules.

## Acehnese

[`ace.md`](ace.md) has the words, the spelling and the rules.

## Polish

`keepTogether()` ties a one-letter word (`w`, `z`, `i`, `o`…) to the next one with a no-break space, so that no line ends in it. Do not type it in a text.

## Welsh

- The reader is `chi`. The friend in a room is `eich ffrind`, which says neither he nor she. The style is that of public services: short sentences, `Nid yw’r …`, `Methwyd …`.
- The first letter of many words changes with what stands before it: `carreg`, `y garreg`, `a charreg`. A number does it too, and digits are read as words: `1 carreg` and `5 carreg`, but `2 garreg` and `6 charreg`. The noun stays singular. So a text with a number needs all six plural forms, unless the word starts with a letter that never changes (`symudiad`, `chwaraewr`).
- `{color}` and `{player}` stand behind a colon or in brackets, where nothing changes.
- A site is `gwefan`; `safle`, which can also mean that, is only a position on the board. The game keeps its name, Gomoku; the goal is `pump mewn rhes`. A stone is `carreg`, an intersection `croestoriad`, a move `symudiad`, a ply `hanner symudiad` (half a move), a gate `gwiriad` (a check), pruning `tocio`, a time-out `egwyl`. The game tree is a `coeden` with `gwraidd`, `cangen` and `deilen`. Shapes: `agored` open, `caeedig` closed, `hollt` split, `fforch` a fork.
- Every word was looked up in the Welsh Hunspell dictionary of Bangor University and in the Welsh Wikipedia; the new ones were checked by hand. No sentence was copied.

## French

`fr`, `fr-Dupl` (shorthand) and `fr-x-civilite` (the type of the 16th century). [`fr.md`](fr.md) has the words chosen, how the shorthand finds the sound of a word, and where both fonts come from.

## Basque

`eu` and `eu-x-irulegi`, today's Basque in the signs of a bronze hand of the 1st century BC. [`eu.md`](eu.md) has the words chosen and the spelling rules.

## Konkani

`kok` (Devanagari) and six other scripts: `kok-Latn`, `kok-Knda`, `kok-Mlym`, `kok-Arab`, `kok-Modi`, `kok-x-kandevi`. [`kok.md`](kok.md) has the words chosen and how each script is spelled.

## Serbian

`sr` (Cyrillic) and `sr-Latn`, letter for letter. [`sr.md`](sr.md) has the words chosen.

## Punjabi

`pa` (Gurmukhi) and four other scripts: `pa-Arab` (Shahmukhi, of Pakistan), `pa-Latn`, `pa-Deva`, `pa-Mahj` (Mahajani, of the merchants). [`pa.md`](pa.md) has the words chosen, and what a new word needs in Shahmukhi.

## Bhojpuri

`bho` (Devanagari), `bho-Kthi` (Kaithi) and `bho-Latn`. [`bho.md`](bho.md) has the words chosen.

## Esperanto

`eo` and `eo-Shaw`, in the alphabet named after Bernard Shaw. [`eo.md`](eo.md) has the words chosen.

## Balinese

`ban` and `ban-Bali`, in the Balinese script. [`ban.md`](ban.md) has the words chosen, where to write `é`, and the rules of the script.

## Tetum

[`tet.md`](tet.md) has the words chosen.

## Azerbaijani

`az` and four other scripts: `az-Cyrl`, `az-Arab` (of Iran), `az-Armn` and `az-Geor` (of the poets of the 18th century). [`az.md`](az.md) has the words chosen, and what a new word needs in Arabic letters.

## Bikol

`bik` and `bik-Tglg`, in Basahan. [`bik.md`](bik.md) has the words chosen and the rules of the script.

## Nuer

`nus` and `nus-Arab`. [`nus.md`](nus.md) has the words chosen, the forms of the verb that the texts use, and where the Arabic signs come from.

## Languages in one way of writing

These have one entry each. Their pages name the words chosen, the reader’s “you” and what a new text must mind: [Turkish](tr.md), [Finnish](fi.md), [Galician](gl.md), [Macedonian](mk.md), [Māori](mi.md), [Bemba](bem.md), [Jamaican Patois](jam.md), [Maithili](mai.md), [Inuktitut](iu-Latn.md), [Buryat](bua.md), [Marshallese](mh.md), [Chuukese](chk.md), [Nahuatl of the Eastern Huasteca](nhe.md), [Slovenian](sl.md), [Icelandic](is.md), [Latgalian](ltg.md), [Kyrgyz](ky.md), [Sorani Kurdish](ckb.md), [Balochi](bal.md), [N’Ko](bm-Nkoo.md), [Sundanese](su.md), [Iban](iba.md), [Qʼeqchiʼ](kek.md), [Chinese](zh-CN.md), [Spanish](es.md), [Portuguese](pt-BR.md), [Russian](ru.md), [Indonesian](id.md), [Swahili](sw.md), [Hausa](ha.md), [Hindi](hi.md), [Marathi](mr.md), [Bengali](bn.md), [Belarusian](be.md), [Norwegian](no.md), [Gujarati](gu.md), [Kapampangan](pam.md), [Papiamento](pap.md), [Ndau](ndc-ZW.md), [Chechen](ce.md), [Sanskrit](sa.md), [Mam](mam.md), [Quechua](qu.md).

## Dutch

- The reader is `je`. The friend in a room is `je vriend`; where a sentence would need he or she it says `je vriend` again.
- `{color}` stands without an article (`Zwart is aan zet`), and `{player}` fits in front of any verb.
- The board is a `bord`, a stone a `steen`, a move a `zet`, a ply a `halve zet`, an intersection a `kruispunt`, a fork a `vork`, pruning `snoeien`, a gate a `poort`. The game tree is a `boom` with `wortel`, `tak` and `blad`.
- `nl-Latf` is the same text in blackletter, as Dutch was printed until about 1800. Change a text in `nl/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts), which puts the long s (`ſ`) where printers did: not at the end of a word, nor in front of tall letters. The fonts are UnifrakturMaguntia and UnifrakturCook.
- Every word was looked up in the Dutch Wikipedia and an open dictionary; the new ones were checked by hand. No sentence was copied.

## Italian

- The reader is `tu`. The friend in a room is `il tuo amico`. What a person has done is said without a participle where that would need he or she: `Ci sono`, `Abbandono: {player}`, `Tempo scaduto: {player}`.
- `{player}` and `{color}` behind a colon or an article that fits every color: `Tocca a: {player}`, `Vince il {color}`.
- A plural needs the forms `one`, `many` and `other`; `many` is for millions, `1.000.000 di mosse`.
- The board is a `tavoliere`, a stone a `pietra`, a draw a `patta`, a ply a `semimossa`, pruning `potatura`, a fork a `forchetta`, a gate a `controllo`, a time-out a `pausa`. The tabs stay short: `In due`, `Da 3 a 8`.
- The names of the cameras are those of macOS and iOS: `Fotocamera Continuity`, `Panoramica Scrivania`.
- Every word was compared with the Italian Wikipedia (14 million words read); the ones it lacks were checked by hand. No sentence was copied.

## Samoan

- `sm` has the glottal stop and the macrons (`taʻaloga`, `lē`); `sm-x-nomarks` is the same without them (`taaloga`, `le`), as most newspapers and letters have it. Change a text in `sm/` only, then run [`i18n/writeSpellings.ts`](../i18n/writeSpellings.ts). A test compares the two.
- The glottal stop is `ʻ` (U+02BB), not a quotation mark. The site's font draws it as wide as an m, so [`i18n/samoan/`](../i18n/samoan) has a font with this one sign.
- The reader is `oe`. Verbs have no person, so `{player}` fits in front or behind.
- A noun has one form; `le`, `se` and `ni` before it show the number. People are counted with `toʻa`: `tagata e toʻalua`, `Toʻa 2`.
- The game is a `taʻaloga`, the board a `laupapa`, a stone a `maʻa`, a point a `nofoaga`, a move a `gaioiga`, a ply a `laʻasaga` (a step), a score `togi`, a gate a `siaki` (a check), a time-out a `mālōlōga`, a fork a `maga`. The game tree is a `lāʻau` with `aʻa`, `lālā`, `pona` and `lau`. Shapes: `matala` open, `tapunia` closed.
- Every word was looked up in 82 million words of Samoan web pages (FineWeb-2) and in the Samoan Wikipedia; the ones they lack were checked by hand. No sentence was copied.

## Greek

- The reader is addressed in the polite plural (`Πατήστε`, `η σειρά σας`). The friend in a room is `ο φίλος σας`. Quotes are `«…»`, a semicolon is `·`, a question ends with `;`.
- Colors are neuter nouns, `Μαύρο` and `Λευκό`, and stand behind a colon or in brackets (`Παίζει: {color}`): a noun before them would need another ending. The same goes for `{player}`.
- The game keeps its name, Gomoku; the goal is `πέντε στη σειρά`. The board is `ταμπλό`, a stone `πέτρα` as in go, an intersection `διασταύρωση`, a move `κίνηση`, a ply `ημικίνηση` (half a move), a score `σκορ`, a gate `έλεγχος` (a check), pruning `κλάδεμα`. The game tree is a `δέντρο` with `ρίζα`, `κλαδί` and `φύλλο`. Shapes: `ανοιχτή` open, `κλειστή` closed, `σπαστή` split, `διπλή απειλή` (a double threat) a fork.
- Every word was looked up in the Greek Hunspell dictionary and the Greek Wikipedia; the new ones were checked by hand. No sentence was copied.
- The letters are those of IBM Plex Sans, which the site ships: [`i18n/greek.css`](../i18n/greek.css).

## Georgian

- The letters come from the visitor's device; no font is downloaded. There are no capitals.
- `keepTogether()` keeps an ending with its word (`AI-ის`) and puts soft hyphens (U+00AD) in long words, because browsers cannot divide them. Do not type either in a text. [`i18n/traits.css`](../i18n/traits.css) says which parts of a page use the hyphens.

## Hunsrik

`hrx` and `hrx-x-boll` hold the same sentences in two spellings. Change a text in both. [`hrx.md`](hrx.md) explains them.

## Ancient Egyptian

It is a language like the others: every text is translated, and only names, code and formulas that Persian keeps in Latin letters stay so (a test checks this). What is special about it:

- [`egy-Egyp.md`](egy-Egyp.md) lists every word with its spelling and meaning. A test rejects a word that is not in it.
- Browsers know neither the language nor its numbers. [`i18n/egyptian/`](../i18n/egyptian) has the numbers, the styles and the font. A text needs only the plural forms `other` and `=0`, `=1`, `=2`.
- The font holds only the signs in use, and a test names the ones it lacks. To add some, install [fonttools](https://github.com/fonttools/fonttools), take `noto-sans-egyptian-hieroglyphs-egyptian-hieroglyphs-400-normal.woff2` from the npm package `@fontsource/noto-sans-egyptian-hieroglyphs`, put every sign (the old ones, the new ones, the space and the no-break space) in `signs.txt` and run:

  ```sh
  pyftsubset noto-sans-egyptian-hieroglyphs-egyptian-hieroglyphs-400-normal.woff2 --text-file=signs.txt \
    --flavor=woff2 --layout-features='' --no-hinting --name-IDs='*' --output-file=noto-sans-egyptian-hieroglyphs.woff2
  ```

## Sumerian and Akkadian

They are languages like the others: every text is translated, and only names, code and formulas that Persian keeps in Latin letters stay so (a test checks this). What is special about them:

- [`sux-Xsux.md`](sux-Xsux.md) and [`akk-Xsux.md`](akk-Xsux.md) list every word with its signs, reading and meaning. A test rejects a word that is not in them.
- Browsers know neither the languages nor their numbers. [`i18n/cuneiform/`](../i18n/cuneiform) has the numbers, the styles and the font. A text needs only the plural forms `other` and `=0`, `=1`, `=2`.
- The font holds only the signs in use, and a test names the ones it lacks. To add some, write the texts first, install [fonttools](https://github.com/fonttools/fonttools), take `noto-sans-cuneiform-cuneiform-400-normal.woff2` from the npm package `@fontsource/noto-sans-cuneiform` and run:

  ```sh
  python3 client/src/i18n/cuneiform/font/build.py noto-sans-cuneiform-cuneiform-400-normal.woff2
  ```

## Runes

Gothic, Old English, Old Norse in four kinds of runes, and Swedish in those of Dalarna. They are languages like the others, but nobody edits their folders by hand: the texts are written in Latin letters and a script turns them into runes. [`runes.md`](runes.md) has the rules, the words and how to change a text.

## Oracle bone script

The language of the Shang inscriptions, in the hands of early and of late scribes. It is a language like the others, with few words: the texts use only signs that are known from the bones. [`och-x-oracle.md`](och-x-oracle.md) explains every sign, the numbers and the two fonts, which were drawn for this site. Change a text in both folders.

## Lai Sue Thai

Thai in the script and spelling of the Sukhothai age. It is a language like the others, with words of its own: modern ideas are put in plain Thai instead of loans. What is special about it:

- [`th-x-laisue.md`](th-x-laisue.md) has the spelling rules, the marks a text needs (U+200B between words, U+0E3A in some clusters) and every word. A test rejects a word that is not in it.
- The script has no place in Unicode, so the texts are ordinary Thai characters and the font does the rest. It was drawn for this site: [`i18n/lai-sue-thai/font/`](../i18n/lai-sue-thai/font) has the strokes and the script that builds it. It lacks the letters the inscription does not use, and a test names them.
- [`i18n/lai-sue-thai/spelling.ts`](../i18n/lai-sue-thai/spelling.ts) lets a reader search in today's spelling.

## Yucatec Maya in glyphs

`yua` is written in Latin letters and `yua-Maya` in the signs of the ancient cities. Only `yua/` is edited; [`write.ts`](../i18n/maya/write.ts) writes the other folder from it. Unicode has no Maya syllables yet: `yua-Maya/` has them in full-width Latin letters, `ｂａｘａｌａ`, and the site's own font draws the signs. [`yua-Maya.md`](yua-Maya.md) lists the signs and explains the spelling, the numbers and the font.

## Change or add a text

Add the key to every finished language, then call `t('file.key', { value })`. A text with bold words, or with a page element as a value, needs `rich('file.key', { undo: <button>…</button> })` instead. TypeScript rejects a key that does not exist, and the tests find texts nothing uses.

## Languages and fonts

All languages are complete and have the same standing. The pages in this folder explain the words chosen in most of them.

The site ships Latin, Greek, Thai and Tibetan letters, blackletter, Civilité, Duployé’s shorthand, Lai Sue Thai, Modi, Kandevi, the signs of Irulegi, Ol Chiki, Thaana, Mwangwego, Kufic, Hebrew, Syriac, Samaritan, Nabataean, Safaitic, Musnad, ʼPhags-pa, Soyombo, Zanabazar’s script, hieroglyphs, cuneiform, Maya glyphs, runes and oracle bone script. Other scripts use the visitor's own fonts. Another script that few devices can draw needs its font under `font` in [`i18n/catalog.ts`](../i18n/catalog.ts).

## More ways of writing

[`more-scripts.md`](more-scripts.md) has the twenty folders that are written from another one by rules, from Greek in Latin letters to braille, and what to run after changing their sources; also traditional Chinese, Persian in Latin letters and Bamanankan.
