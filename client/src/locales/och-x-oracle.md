# Oracle bone script

Notes on the texts in [`och-x-early/`](och-x-early), which `och-x-late` shows in its own font, the language of the inscriptions that the kings of the Shang had carved into bones and turtle shells, around 1250 to 1050 BC.

Both folders hold the same texts; change them in both. They differ in the hand that writes them:

| Tag           | In the menu | The scribes                                                                                                                      |
| ------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `och-x-early` | 武丁言      | those of King Wu Ding, who wrote large                                                                                           |
| `och-x-late`  | 帝辛言      | those of the last kings, who wrote small. 王 has a line on top, 祭 an altar and 翌 a man; 有 is a hand; 月 and 夕 changed places |

- More than a thousand signs of the bones can be read today, but none stands for a modern thing. The texts use the 184 signs below and nothing else, so they are short. Names, code and formulas that the Persian texts keep in Latin letters stay so here.
- The language is terse and has no particles of later Chinese such as 也 or 者. 隹 is “it is, only”, 其 “if, may”, 叀 “must”, 弗 “not”, 亡 “there is none”, 既 “done”.
- The kings asked the oracle about hunts, battles and the weather. So does the site: the advisor is the diviner (貞人), its advice a crack that was read (占), a proof is what came true (允). A model that reads a picture is a diviner too (卜人), and each of its tries a crack (卜). The bones number them in the same way: 一卜, 二卜, 三卜.
- The bot is a man of wood (木人), the host the king (王), the opponent one of the enemy states (方), a score is counted in cowries (貝), and to start a room’s game everyone stands up (立).
- The bones have no marks between sentences. Here a space parts phrases and `·` sentences, and 「」 marks the name of a button.
- Numbers count in tens and are written by [`numbers.ts`](../i18n/oracle-bone/numbers.ts): 廿, 卅 and 卌 are twenty, thirty and forty, 十五萬 is fifteen times ten thousand, and 亡 is nothing. The bones have no fractions; the texts write 百分卌五, “of a hundred parts forty-five”.
- Every sentence was written for this site.

## The fonts

Unicode has no places for the script. The texts have the characters of today that the signs became, so they can be read where the font is missing, as in the title of a browser tab. The two fonts were drawn for this site: [`font/signs.py`](../i18n/oracle-bone/font/signs.py) has the strokes and `build.py` builds them. The shapes were compared one by one with pictures of the inscriptions; no picture and no other font was copied.

```sh
pip install fonttools brotli numpy contourpy
python3 client/src/i18n/oracle-bone/font/build.py
```

## The signs

A test rejects a sign that is not in this list. Where scholars disagree about what a sign shows, the list has one of their readings.

| Sign | Picture                              | In the texts                                                         |
| ---- | ------------------------------------ | -------------------------------------------------------------------- |
| 一   | one stroke                           | one                                                                  |
| 二   | two strokes                          | two; both players                                                    |
| 三   | three strokes                        | three                                                                |
| 四   | four strokes                         | four                                                                 |
| 五   | a cross between two lines            | five                                                                 |
| 六   | a hut                                | six                                                                  |
| 七   | a cross                              | seven                                                                |
| 八   | two halves                           | eight                                                                |
| 九   | a bent arm                           | nine                                                                 |
| 十   | one upright stroke                   | ten                                                                  |
| 廿   | two tens tied together               | twenty                                                               |
| 卅   | three tens                           | thirty                                                               |
| 卌   | four tens                            | forty                                                                |
| 百   | a round face with a line             | hundred                                                              |
| 千   | a man with a stroke                  | thousand                                                             |
| 萬   | a scorpion                           | ten thousand                                                         |
| 人   | a man from the side                  | person, player                                                       |
| 大   | a man with open arms                 | large; Thai people are the people of the south                       |
| 天   | a man with a large head              | sky, world                                                           |
| 立   | a man on the ground                  | to stand; a seat; ready                                              |
| 交   | a man with crossed legs              | crossing, a point of the board                                       |
| 亦   | a man, two strokes at his arms       | also                                                                 |
| 文   | a man with a painted chest           | writing, format                                                      |
| 黑   | a man with a marked face             | black                                                                |
| 赤   | a man over a fire                    | red                                                                  |
| 黃   | a man with a jade at his belt        | yellow; with red: orange                                             |
| 舞   | a dancer with tassels                | movement, animation                                                  |
| 女   | a kneeling woman                     | woman; read “you”, as on the bones                                   |
| 子   | a child                              | child; a child of a node                                             |
| 好   | woman and child                      | good, best                                                           |
| 王   | the blade of an axe                  | king; the host of a room                                             |
| 臣   | an upright eye, looking down         | servant; the server                                                  |
| 从   | two men, one behind the other        | to follow                                                            |
| 北   | two men back to back                 | north                                                                |
| 眾   | three men under the sun              | everyone                                                             |
| 何   | a man with a load on his shoulder    | what, which                                                          |
| 先   | a foot in front of a man             | first, ahead; depth                                                  |
| 見   | an eye on a kneeling man             | to see, to read, to check                                            |
| 允   | a man who turns his head             | true, indeed; certain                                                |
| 若   | a kneeling man with raised hands     | to agree, yes; or; as                                                |
| 及   | a hand that catches a man            | and, with                                                            |
| 疾   | a man hit by an arrow                | quick                                                                |
| 鬼   | a man with a strange head            | spirit                                                               |
| 畏   | a spirit with a stick                | to fear, dread                                                       |
| 又   | a right hand                         | again; and (in numbers)                                              |
| 右   | the same hand                        | right                                                                |
| 友   | two hands                            | friend                                                               |
| 尹   | a hand with a staff                  | officer; admin                                                       |
| 史   | a hand with a brush case             | scribe; to record                                                    |
| 事   | the same with a fork                 | matter, task                                                         |
| 取   | a hand and an ear                    | to take, to choose, to press                                         |
| 受   | a tray from hand to hand             | to receive                                                           |
| 爭   | two hands pull one thing             | to contend; the game                                                 |
| 得   | a hand with a shell                  | to get, to find                                                      |
| 采   | a hand over a tree                   | to pick; color                                                       |
| 止   | a foot                               | to stop                                                              |
| 步   | two feet                             | step; a move, a ply                                                  |
| 之   | a foot on a line                     | of; this                                                             |
| 正   | a foot before a town                 | right, correct; to correct                                           |
| 出   | a foot out of a pit                  | to go out, to leave                                                  |
| 往   | a foot and the king                  | to go, to send                                                       |
| 各   | a foot into a pit                    | each                                                                 |
| 至   | an arrow in the ground               | to arrive; until                                                     |
| 復   | a foot back from a house             | to return; undo                                                      |
| 後   | a foot held by a thread              | after, behind                                                        |
| 降   | two feet down a hill                 | to come down; to surrender, resign                                   |
| 行   | a crossroads                         | road, link; row, line; to run                                        |
| 衛   | feet around a town                   | to guard, to block                                                   |
| 目   | an eye                               | eye; the camera                                                      |
| 自   | a nose                               | self, own; from                                                      |
| 首   | a head                               | head, top, end; the root of a tree                                   |
| 曰   | a mouth with a breath                | to say, to answer; called                                            |
| 言   | a mouth with a tongue                | speech, language, word                                               |
| 告   | an ox over a mouth                   | to tell; a reason, a result                                          |
| 名   | a mouth in the evening               | name; the code of a room                                             |
| 可   | a mouth and a branch                 | can, may                                                             |
| 同   | a mold over a mouth                  | the same; a draw                                                     |
| 合   | a lid on a mouth                     | to close; closed; to combine                                         |
| 今   | a lid with a stroke                  | now, today                                                           |
| 令   | a lid over a kneeling man            | to order, to let                                                     |
| 占   | a crack and a mouth                  | to read a crack; advice, an estimate                                 |
| 卜   | a crack in a bone                    | to divine; a try; chance                                             |
| 去   | a man over a pit                     | to go away; to remove, to cancel                                     |
| 古   | a shield over a mouth                | old                                                                  |
| 日   | the sun                              | day, time; the clock                                                 |
| 月   | the moon                             | month                                                                |
| 夕   | the moon                             | evening                                                              |
| 明   | sun and moon                         | bright, clear                                                        |
| 星   | suns over a plant                    | star                                                                 |
| 火   | flames                               | fire; the flash                                                      |
| 水   | a stream                             | water                                                                |
| 泉   | water out of a cave                  | spring; the references                                               |
| 山   | three peaks                          | mountain                                                             |
| 石   | a cliff and a stone                  | stone                                                                |
| 土   | a lump on the ground                 | land, region                                                         |
| 田   | a field with paths                   | field; the board                                                     |
| 玉   | jade on a string                     | jade; a key                                                          |
| 木   | a tree                               | tree, wood                                                           |
| 未   | a tree full of leaves                | not yet                                                              |
| 束   | a bundle of wood                     | knot, a node of the tree                                             |
| 葉   | leaves on a tree                     | leaf                                                                 |
| 來   | wheat                                | to come                                                              |
| 年   | a man under grain                    | year                                                                 |
| 生   | a sprout                             | to grow; green                                                       |
| 春   | sprouts and the sun                  | spring                                                               |
| 秋   | a cricket over fire                  | autumn                                                               |
| 冬   | a thread with two ends               | winter                                                               |
| 終   | the same thread                      | end                                                                  |
| 莫   | the sun among plants                 | dusk; the dark theme                                                 |
| 隹   | a bird                               | only; to be                                                          |
| 象   | an elephant                          | picture, example, pattern                                            |
| 它   | a snake                              | other                                                                |
| 角   | a horn                               | corner; diagonal                                                     |
| 貝   | a cowrie shell                       | money; the score, a value                                            |
| 用   | a tub                                | to use, a tool                                                       |
| 其   | a basket                             | if; its, their                                                       |
| 示   | an altar stone                       | to show, to point at                                                 |
| 祐   | an altar and a hand                  | help from above; help                                                |
| 祭   | a hand with meat                     | sacrifice, festival                                                  |
| 帝   | a bundle for burning                 | the high god                                                         |
| 冊   | strips of bamboo, tied               | book, page, list; to write down                                      |
| 典   | a book in two hands                  | rule, setting; symbolic                                              |
| 网   | a net                                | the network, online                                                  |
| 買   | a net and a shell                    | to buy, trade                                                        |
| 皿   | a bowl                               | vessel; a device                                                     |
| 奠   | a jar on a stand                     | to set down; to place a stone                                        |
| 衣   | a coat                               | clothes; the theme                                                   |
| 門   | a gate with two leaves               | gate, a check of the board reading                                   |
| 囧   | a window                             | window; the browser                                                  |
| 室   | a house where one arrives            | room                                                                 |
| 安   | a woman in a house                   | calm                                                                 |
| 啟   | a hand opens a door                  | to open; open at both ends                                           |
| 中   | a flag on a pole                     | middle, within                                                       |
| 東   | a tied bag                           | east                                                                 |
| 西   | a nest                               | west                                                                 |
| 南   | a bell                               | south                                                                |
| 力   | a digging stick                      | strength; difficulty                                                 |
| 心   | a heart                              | heart, mind; neural; memory                                          |
| 我   | a toothed axe                        | I, we                                                                |
| 伐   | an axe at a man’s neck               | to attack; a threat, a fork is two                                   |
| 成   | an axe and a nail                    | to complete; to become                                               |
| 咸   | an axe over a mouth                  | all                                                                  |
| 歲   | an axe with two marks                | year, season                                                         |
| 新   | an axe at a tree                     | new                                                                  |
| 折   | an axe between two halves of a plant | to cut; to prune                                                     |
| 分   | a knife parts a thing                | part; a minute (a small part is a second, a few parts a millisecond) |
| 茲   | two skeins of silk                   | this                                                                 |
| 幽   | silk over fire                       | dark; blue                                                           |
| 叀   | a spindle                            | must                                                                 |
| 既   | a man turned away from his food      | done, already                                                        |
| 即   | a man before his food                | near                                                                 |
| 小   | three grains                         | small                                                                |
| 少   | four grains                          | few, less                                                            |
| 上   | a mark over a line                   | up, above                                                            |
| 下   | a mark under a line                  | down, below                                                          |
| 入   | a point that goes in                 | to enter, to pass                                                    |
| 多   | two pieces of meat                   | many, more                                                           |
| 于   | a beam                               | in, on, at                                                           |
| 乃   | a bent line                          | then; your                                                           |
| 亡   | a man who hides                      | there is none; to lose, to miss                                      |
| 白   | an acorn                             | white                                                                |
| 外   | a crack to the other side            | outside                                                              |
| 貞   | a cauldron                           | to ask the oracle; to analyze, to think                              |
| 在   | a sprout through the ground          | to be at, to be in the middle of                                     |
| 作   | the seam of a coat                   | to make, to start, to try                                            |
| 弗   | two sticks, bound                    | not                                                                  |
| 求   | a fur                                | to seek, to search, to ask for                                       |
| 克   | a man under a helmet                 | to win                                                               |
| 易   | a cup that pours                     | to change, to take turns; the homography                             |
| 方   | a man with a yoke                    | the enemy states; the opponent; a square                             |
| 翌   | a wing                               | the next day; next                                                   |
| 非   | two wings apart                      | wrong, not so                                                        |
| 有   | horns                                | to have; late: a hand                                                |
| 勿   | a knife with drops                   | do not                                                               |
| 喪   | mouths in a mulberry tree            | to lose                                                              |
| 歸   | hill and broom                       | to go home                                                           |
| 學   | crossed sticks over a roof           | to learn                                                             |
| 教   | a hand with a stick, a child         | to teach; the theory                                                 |
| 旁   | the sides of a thing                 | beside                                                               |
| 初   | a coat and a knife                   | first, beginning                                                     |
| 或   | an axe guards a town                 | perhaps, sometimes                                                   |
| 武   | an axe on the march                  | King Wu Ding, in the name of the early hand                          |
| 丁   | a nail from above                    | the same                                                             |
| 辛   | a chisel                             | King Di Xin, in the name of the late hand                            |
