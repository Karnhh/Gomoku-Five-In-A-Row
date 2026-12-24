# Runes

Notes on the seven languages of the menu that are written in runes. Runes are an alphabet, so each language keeps its own words; what differs from row to row is which sounds have a rune.

| Tag                   | Language    | Runes                                                                                                   |
| --------------------- | ----------- | ------------------------------------------------------------------------------------------------------- |
| `got-Runr`            | Gothic      | the elder row, 24 runes, as on the gold ring of Pietroassa                                              |
| `ang-Runr`            | Old English | the English row, as on the Franks Casket                                                                |
| `non-Runr-x-long`     | Old Norse   | the younger row of the Viking Age, 16 runes with long branches, as on the stones of Jelling             |
| `non-Runr-x-short`    | Old Norse   | the same row with short twigs, as on the Rök stone                                                      |
| `non-Runr-x-stavelos` | Old Norse   | the same again without staves, from Hälsingland                                                         |
| `non-Runr-x-medieval` | Old Norse   | the row of the Middle Ages, with a rune for every letter                                                |
| `sv-Runr-x-dalrunor`  | Swedish     | the runes of Dalarna, in use from the 16th to the 20th century, which took up some letters of the Latin |

## Change a text

Never edit the folders `*-Runr*` by hand. The texts are written in Latin letters and [`write.ts`](../i18n/runes/write.ts) turns them into runes:

- Old Norse, Old English and Gothic: [`i18n/runes/texts/`](../i18n/runes/texts)
- Swedish: [`sv/`](sv), the texts of the Swedish pages

```sh
node --experimental-strip-types client/src/i18n/runes/write.ts
npx prettier --write client/src/locales client/src/i18n/runes
```

A test fails if the two do not match.

## Spelling

[`spelling.ts`](../i18n/runes/spelling.ts) has the rules. They follow the inscriptions:

- A doubled letter is carved once: _steinn_ is ᛌᛏᛅᛁᚾ.
- A dot (᛫) stands for a comma, two dots (᛬) for a full stop, a colon and a question mark. Words have spaces between them, which few carvers left, so that a line can end there.
- **The younger row** has sixteen runes for all sounds: ᛏ is t and d, ᚴ is k and g, ᛒ is b and p, ᚢ is u, o, y, ø and v, ᛁ is i, e and j. _Ei_ is ᛅᛁ, _ey_ and _ǫ_ are ᛅᚢ, _ok_ is ᛅᚢᚴ. ᚬ is an _a_ heard through the nose, before an n or where one was lost. ᛦ is the r at the end of a word that had once been a z; words such as _fyrir_ and _var_ never had it.
- **The Middle Ages** added dots and new runes: ᛂ e, ᚵ g, ᛑ d, ᛔ p, ᚮ o, ᚯ ø, ᛅ æ, ᛦ y, ᚡ v.
- **Old English** writes _ea_ as ᛠ, _ng_ as ᛝ and _x_ as ᛉ. The texts have no marks for long vowels, as in the manuscripts.
- **Gothic** follows Wulfila’s spelling: _gg_ is ᛜ (ng), _ei_ is ᛇ, _q_ is ᚲᚹ, _ƕ_ is ᚺᚹ.
- **Dalarna** writes _å_, _ä_ and _ö_ as runes with a ring or two dots, and _j_ and _v_ as ᛁ and ᚢ.

## Numbers

Inscriptions spell numbers out. The one set of signs that belongs to runes is that of the rune calendars of Scandinavia and the clog almanacs of England: a line on a stave is one, a bow is five. The calendars went to 19. The notes of Edvard Larsson, a young tailor, have the date 1885 with these signs in places, in tens, with the sign for ten as zero; [`numbers.ts`](../i18n/runes/numbers.ts) does the same. In Norse a _hundrað_ was 120, so the texts write large numbers with signs and avoid that word.

The texts have the signs as full-width digits (１５), because Unicode has no place for them. They can still be read where the site’s font is missing, as in the title of a browser tab. Dalarna wrote its years with our digits, and so do its pages.

## What to keep out

A few shapes were taken over as badges in the 1930s, and some countries ban them (§ 86a of the German criminal code, the Austrian _Abzeichengesetz_). Runes as letters of words are not banned, and a test keeps the texts clear of the rest:

- never ᛋ, the angular s: the younger rows have the short ᛌ, the older ones ᛊ
- never two s runes side by side
- no s, t, o or z rune by itself: “30 s” is written ᛌᛂᚴ

The font draws ᛟ without feet, as the ring of Pietroassa has it.

## Fonts

The three fonts were drawn for this site: [`font/runes.py`](../i18n/runes/font/runes.py) has the strokes and `build.py` builds them. Unicode counts the staveless and the Dalecarlian runes as other shapes of runes it has, so each has a font of its own. The shapes are those of the inscriptions; for Dalarna, of the table in _Fornvännen_ (1906).

```sh
pip install fonttools brotli numpy contourpy
python3 client/src/i18n/runes/font/build.py
```

## Words

The site’s own sentences, in the language of the sagas, of West Saxon prose and of Wulfila’s Bible. Modern ideas borrow an old word. \* marks a word made for this site from attested parts.

| In English                          | Old Norse                                 | Old English                                     | Gothic                                                    |
| ----------------------------------- | ----------------------------------------- | ----------------------------------------------- | --------------------------------------------------------- |
| board, stone                        | borð, steinn                              | bord, stan                                      | baurd, stains                                             |
| game, player                        | tafl, maðr                                | tæfl, plegere                                   | laiks\*, laikands\*                                       |
| a move, to move                     | leikr, eiga leik                          | gang, gan                                       | gagg, gaggan                                              |
| point, intersection                 | staðr, kross                              | stow, gemot                                     | staþs, gaqumþs                                            |
| five in a row                       | fimm í rǫð                                | fif on rawe                                     | fimf ana strika                                           |
| win, loss                           | sigr, tjón (ósigr)                        | sige, lyre                                      | sigis, fralusts                                           |
| advice, the advisor                 | ráð, ráðgjafi                             | ræd, rædbora                                    | ragin, ragineis                                           |
| score, value                        | tala, verð                                | getæl, weorþ                                    | raþjo, wairþ                                              |
| estimate, proof                     | ætlan, sǫnnun                             | wen, soþung                                     | wens, sunjons                                             |
| game tree, root, branch, node, leaf | taflstré, rót, kvistr, knútr (knot), lauf | tæfltreow, wyrtruma, telga, cnotta (knot), leaf | laikabagms\*, waurts, asts, liþus (joint), laufs          |
| ply, depth                          | skref (step), dýpt                        | stæpe (step), deopnes                           | griþs (step), diupei                                      |
| to prune                            | hǫggva (to hew)                           | ceorfan (to carve)                              | afmaitan (to cut off)                                     |
| a fork                              | tjúga                                     | forca                                           | gafla\*                                                   |
| the bot                             | trémaðr, the wooden man of the sagas      | searumann\*, a man of skilled work              | triweins manna, a wooden man                              |
| the engine                          | vél, a device                             | searu, a device                                 | waurstwja, a worker                                       |
| AI, a model                         | gǫrt vit (made wit), spámaðr (a seer)     | geworht gewit, witega (a seer)                  | gawaurht fraþi, praufetus (a prophet)                     |
| neural, symbolic                    | hugr, lǫg (mind, law)                     | mod, æ (mind, law)                              | hugs, witoþ (mind, law)                                   |
| a gate, a reason sent back          | hlið, orsǫk                               | geat, intinga                                   | daur, fairina                                             |
| homography, geometry                | skipti, mæling                            | wending, eorþgemet                              | wandeins\*, mitaþs                                        |
| picture, camera                     | mynd, auga (eye)                          | anlicnes, eage (eye)                            | manleika, augo (eye)                                      |
| browser, server                     | vindauga (window), þjónn (servant)        | eagþyrel (window), þegn (thane)                 | augadauro (window), andbahts (servant)                    |
| database, log                       | safn, dagbók                              | hord (hoard), dægboc                            | huzd (hoard), dagabokos\*                                 |
| online, a room, its code            | á neti, stofa, mark                       | on nette, heall, tacen                          | ana natja, gards, taikns                                  |
| host, spectators                    | húsbóndi, þeir er horfa á                 | hlaford, sceaweras                              | heiwafrauja, saiƕandans                                   |
| clock, minute, second               | klukka, mínúta, sekunda                   | dægmæl, minute, bearhtm (a twinkling)           | melamitaþs\*, minuta\*, stiks (a point of time, Luke 4:5) |
| orange, cyan                        | gulrauðr, blágrœnn                        | geoluread, hæwengrene                           | gilwarauþs\*, blewagronis\*                               |
| theory, patterns, references        | speki, myndir, heimildir                  | lar, hiw, æwielmas (springs)                    | laiseins, hiwja, brunnans (springs)                       |

Festivals: New Year, _Nýár_, _Niwe Gear_, _Niujata Jer_; Christmas is _Jól_, _Geol_ and _Jiuleis_, the name of the season in the Gothic calendar.
