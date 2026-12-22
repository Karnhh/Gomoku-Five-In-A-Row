# Site texts

One folder per language, the same files in each. English (`en/`) defines which texts exist.

| Files                                                                               | Loaded                              |
| ----------------------------------------------------------------------------------- | ----------------------------------- |
| `common`, `appearance`, `home`, `play`, `online`, `multiplayer`, `analyze`, `photo` | before the first screen             |
| `learn`, `boardReader`, `patterns`, `manual`, `references`                          | after it, or when such a page opens |

A visitor downloads only the language they read.

## Add a language

1. Add it to `allLanguages` in [`i18n/languages.ts`](../i18n/languages.ts) with its [BCP 47 tag](https://www.w3.org/International/articles/language-tags/), its own name and `draft: true`. A language written in two scripts gets one entry per script: `pa-Guru`, `pa-Arab`.
2. Copy `en/` to a folder named after the tag and translate the values. Leave the keys alone. Files or texts you have not translated yet can be deleted; the site shows English there.
3. Run `npm test`. It lists missing texts, unknown values and missing plural forms.
4. Check it with `npm run dev`. Drafts appear in the language menu only there and on the dev site.
5. When a native speaker has checked every text, remove `draft: true`. The tests then require the language to be complete.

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
- `photo.cameraSideWords` lists words, separated by `|`, that a camera's name uses for its side.

## Right-to-left languages

The script decides the direction, and the whole page is mirrored: nothing to set per language. In the code:

- Use `margin-inline-start`, `inset-inline-end`, `text-align: start` and so on, not `left` and `right`. A test checks the spacing. Only the safe area around a phone's camera keeps its real side.
- What a mirrored page needs on top of that is in [`i18n/rtl.css`](../i18n/rtl.css): arrows, scenery, and the parts that keep their direction (boards, coordinates, scores, code).
- Arrows typed in a text belong to the translator: `Next →` is `بعدی ←`.
- Formulas in a text go between U+2066 and U+2069, or they turn around: `9 = 3²`.
- Between two texts, use `common.separator`. The dot `·` looks like a Persian zero.
- Write a number in a sentence or on a button with `num()`, so that Persian gets ۳. Coordinates, clocks and scores keep 0–9, like the board.

## Change or add a text

Add the key to every finished language, then call `t('file.key', { value })`. A text with bold words, or with a page element as a value, needs `rich('file.key', { undo: <button>…</button> })` instead. TypeScript rejects a key that does not exist, and the tests find texts nothing uses.

## Not ready yet

- **Fonts:** the site ships Latin and Thai letters. Other scripts use the visitor's own fonts.
- **German and Persian** are complete, but no native speaker has checked them yet.
