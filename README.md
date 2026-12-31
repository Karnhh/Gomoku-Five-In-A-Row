<div align="center">

<img src="client/public/icon-wood.svg" width="96" alt="" />

# Gomoku · หมากห้าตัว

Five in a row on a 15 × 15 board: play it, analyze it, and see how the AI thinks.<br />
หมากห้าตัวบนกระดาน 15 × 15 เล่นได้ วิเคราะห์ได้ และดูได้ว่า AI คิดอย่างไร

[![Checks](https://github.com/Karnhh/Gomoku-Five-In-A-Row/actions/workflows/checks.yml/badge.svg?branch=dev)](https://github.com/Karnhh/Gomoku-Five-In-A-Row/actions/workflows/checks.yml)
![100 languages](https://img.shields.io/badge/languages-100-a93926)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232a?logo=react&logoColor=61dafb)
![Express](https://img.shields.io/badge/Express-26221f?logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-15803d?logo=mongodb&logoColor=white)

**[Play online · เล่นบนเว็บ](https://gomoku-five-in-a-row-karnhh.vercel.app/)** &nbsp;•&nbsp; [English](#english) &nbsp;•&nbsp; [ภาษาไทย](#ภาษาไทย)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/home-dark.webp" />
  <img src="docs/images/home-light.webp" width="820" alt="The home page: a board with an example game in front of hills. Its scenery follows the seasons." />
</picture>

<sub>The site opens in Thailand only for now ([why](#where-the-site-is-open)) · ตอนนี้เปิดเฉพาะในประเทศไทย ([เหตุผล](#ประเทศที่เว็บเปิด))</sub>

</div>

---

## English

Play five in a row (Gomoku) with friends or a bot, ask the engine for the next move, or import a position from a picture. The site comes in [100 languages](#languages), has a light and a dark theme, and its home page changes with the seasons and festivals.

|                                          Play                                           |                                         Analyze                                         |                                      Learn                                      |
| :-------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------: |
| ![A game of six players, each with stones of their own color](docs/images/play-en.webp) | ![The analysis page suggests K7, a move that forces a win](docs/images/analyze-en.webp) | ![A step of the α–β pruning demo on the theory page](docs/images/learn-en.webp) |
|             2 to 8 players on one device or online, or a bot of five levels             |                The best moves, the lines behind them, and the game tree                 |           How minimax, α–β and the picture reader think, step by step           |

**Use the site:** [Pages](#pages) · [Rules](#rules) · [Bot](#play-against-the-bot) · [Online mode](#online-mode) · [3–8 players](#38-players) · [Reading a picture](#reading-a-board-from-a-picture-neuro-symbolic) · [Controls](#screens-and-input) · [Languages](#languages) · [Countries](#where-the-site-is-open)

**Work on it:** [How it fits together](#how-the-parts-fit-together) · [Run locally](#getting-started) · [Project layout](#project-layout-monorepo-npm-workspaces) · [Deploy](#deploying-to-vercel) · [Security](#security) · [Logging](#logging) · [API](#api) · [Sources](#sources)

### Pages

| Page                          | What you can do                                                                              |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `/`                           | Watch a short example game and start playing.                                                |
| `/play`                       | Play for two on one device, open the online lobby for two, or choose **Vs. bot**.            |
| `/multi`                      | Play with 3–8 people on one device or online, with an optional clock.                        |
| `/analyze`                    | Set up a position or read one from a picture, see suggested moves, or explore the game tree. |
| `/theory`                     | Learn how the move engine and picture reader work through interactive examples.              |
| `/patterns`                   | Explore common moves and threats, such as open fours and open threes.                        |
| `/manual`                     | Read the user guide.                                                                         |
| `/references`                 | See the sources, and the licenses of what the site uses.                                     |
| `/room/:code`, `/multi/:code` | Join a two-player or 3–8 player room. Online rooms need the backend.                         |

### Rules

- In two-player games, Black goes first. Stones go on the intersections of the 15×15 grid.
- A line of five or more of your stones wins, horizontally, vertically or diagonally.
- If the board fills up first, the game is a draw.

### Play against the bot

Choose **Play → Vs. bot** and one of five levels. The bot looks at the five best moves of the same engine that advises players, and draws one of them. This is how often, in percent, it picks each:

| Level                | 1st | 2nd | 3rd | 4th | 5th |
| -------------------- | --: | --: | --: | --: | --: |
| Very easy            |  20 |  20 |  20 |  20 |  20 |
| Easy                 |  35 |  25 |  15 |  15 |  10 |
| **Medium** (default) |  60 |  20 |  10 |  10 |   – |
| Hard                 |  90 |   7 |   3 |   – |   – |
| Very hard            | 100 |   – |   – |   – |   – |

### Online mode

Choose **Play → Online** to play a friend who is on another device. The server decides everything: whose turn it is, whether a point is free, who won and whose clock ran out.

```mermaid
%%{init: {'state': {'nodeSpacing': 130, 'rankSpacing': 60}}}%%
stateDiagram-v2
  direction TB
  [*] --> Waiting: create a room
  Waiting --> Playing: both tap Ready
  Playing --> TimeOut: both agree
  TimeOut --> Playing: time is up
  Playing --> Finished: game over
  Finished --> Playing: rematch
  Finished --> [*]: 24 hours without a change
  state "Time-out" as TimeOut
  classDef wait fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef play fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef done fill:#e7f4ea,stroke:#15803d,color:#26221f
  class Waiting,TimeOut wait
  class Playing play
  class Finished done
```

A game is over with five in a row, when a clock runs out, when somebody resigns, or when the board is full.

**Starting a game**

- Create a room and send the 5-character code or the link. The field for the code also takes the whole link. A third visitor becomes a spectator.
- The creator chooses who moves first (me, my friend or random) and the thinking time.
- Joining reserves a seat. The game and its clock start when both players have tapped “Ready”. “Cancel” takes that back until then.
- For more than two people, choose “Create a room for 3–8 players” ([3–8 players](#38-players)).

**During a game**

- **Undo:** you can ask to take back the move you just played. Your opponent has to accept.
- **Time-out:** ask for 5 to 60 seconds. The opponent has 5 seconds to answer while play goes on. If they agree, both clocks stop and the board is hidden from everyone until the time is up. No answer, or a refusal, changes nothing.
- **Advice:** it is worked out on your own device and shown on your own turns. Your opponent does not see it.
- **Rematch:** both players have to agree, and the colors swap.
- Players see how many spectators are watching.

**Your seat**

- The browser keeps a seat key in `localStorage`, so you can reload the page or come back. If it cannot, the key lasts for this page only, and the room says so.
- “Leave room” takes back your “Ready” or your request for a rematch, and keeps the key.
- On a shared device, tick “Remove my saved access on this device” before you leave, and close other tabs of the room. That does not free the seat on the server.

**Behind the scenes**

- A room asks the server about once a second. A hidden page, and a finished game that nobody has touched for a minute, ask every three seconds. They ask at once when somebody comes back, and every second again as soon as something changes.
- Online play needs `VITE_ONLINE=true` and an API address. In development that is `http://localhost:3000`; a built site needs the address of its own environment. Without them, links to rooms lead to the setup of a game on this device.

To try it on your machine, follow [Getting started](#getting-started). To put it on the internet, follow [Deploying to Vercel](#deploying-to-vercel), Part 2.

### 3–8 players

Choose **Play → 3–8 players** (`/multi`), the number of players and the time for each, then play on one device or create an online room. Players take turns in seat order on the same 15×15 board. The first to line up five or more stones wins; a full board is a draw.

Players 1–8 have black, white, red, blue, green, purple, orange and cyan stones. The stones show the numbers of their players unless you switch that off.

- **Joining online:** create a room under “Separate devices (online)” and share the code or link. Seats go in order of arrival. When every seat is taken and everyone, the creator included, has tapped “Ready”, the game starts. Whoever joins a full room or a running game watches.
- **Starting early:** with at least 3 players, the creator (seat 1) can start before the room is full once everyone seated is ready. If the creator has been offline for 30 seconds, any seated player can. The room shrinks to those who are there.
- **Clock:** 3, 5 or 10 minutes for each player, or **No clock**. Only the player to move loses time. Whoever runs out stops playing, their stones stay, and the next clock starts at that very moment, even if nobody is connected. The last one left wins.
- **During online play:** **Withdraw from game** ends your part, and you can stay and watch. There are no take-backs or time-outs. In a room without clocks, a player who has been offline for 30 seconds misses their turn once it has waited 15 seconds, and plays on when they are back.
- **Playing again:** the result stays until every player selects “Ready for next game”. The next seat in turn order goes first.
- **Room codes:** both kinds of room share one set of codes, so a code never stands for two rooms, and either page leads to the right one.

<details>
<summary><b>How the engine thinks with more than two players</b></summary>

Minimax and α–β are for two sides whose gains are each other’s losses. With more players the helper makes the _paranoid_ assumption (Sturtevant & Korf, 2000): the player to move is MAX, and all others are one MIN team that only wants MAX to lose. A five by anyone else counts as a loss. That brings the game back to two sides, so the same α–β, move ordering, iterative deepening and time limit apply.

Eval counts, for each player, the windows of five that hold only that player’s stones, with the weights of the two-player Eval. The score is MAX’s lines minus those of the most dangerous other player.

The cost is pessimism: real opponents each want to win and do not team up. And one round of n players is n plies deep, so the more players, the fewer rounds the search sees.

The rules are in `shared/multi.ts`, the search is in `ai/game-playing/multi.ts` and the page in `client/src/pages/MultiPlay.tsx`.

</details>

### Reading a board from a picture (neuro-symbolic)

In **Analyze → Photo**, choose, drop or paste a picture of a 15×15 board, or take one with the camera. Check who will receive the picture, press **Read the board**, and compare the stones with the picture before you use the board.

A vision model points at things (the neural side), and exact arithmetic and the rules of the game check what it says (the symbolic side). The numbers match the steps in section 10 of `/theory`.

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  subgraph B1["Browser · client/src/vision"]
    P["Picture<br/>screenshot, clipboard<br/>or camera"] --> S["Shrink<br/>JPEG, at most 1280 px"]
  end
  subgraph SV["Server · ai/neuro-symbolic · holds the API key"]
    M["1 · Point<br/>Google Gemini<br/>4 corners and every stone"]
    G1["2 · Gate 1<br/>shape of the answer"]
    H["3 · Homography<br/>picture → intersections"]
    G2["4 · Gate 2<br/>geometry"]
    G3["5 · Gate 3<br/>rules of the game"]
    F["6 · Feedback<br/>what is wrong,<br/>at most 3 tries"]
    M --> G1 --> H --> G2 --> G3
    G1 & G2 & G3 -.->|fails| F
    F -.->|look again| M
  end
  subgraph B2["Browser"]
    C["8 · A person confirms<br/>checks the orange rings"] --> E["α–β engine<br/>in a Web Worker"] --> MV["Suggested move"]
  end
  S -->|"POST /api/vision/read"| M
  G3 -->|"board + points to check"| C
  C -.->|"7 · optional: crop to the board, read again"| M
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef fail fill:#fde8e6,stroke:#b42318,color:#26221f,stroke-dasharray:4 3
  class P,S,E,MV plain
  class M neural
  class G1,H,G2,G3 sym
  class C person
  class F fail
  style B1 fill:transparent,stroke:#b8ad98
  style SV fill:transparent,stroke:#b8ad98
  style B2 fill:transparent,stroke:#b8ad98
```

**Why it points instead of writing the board.** Asked to write 15 rows of `.` `X` `O`, a model has to count lines, and puts stones one or two lines off. Pointing is what it does well, and the counting is left to arithmetic. Measured in wrong points out of 225:

| Model and method                                    | Screenshot, 4 stones | Photo, 28 stones |
| --------------------------------------------------- | :------------------: | :--------------: |
| `gemini-3.5-flash-lite`, writes 15 rows             |         7–8          |      34–37       |
| `gemini-3.5-flash-lite`, points                     |    0 in most runs    |       0–4        |
| `gemini-robotics-er-2-preview`, points (used first) |          –           |        0         |

What is still wrong is mostly a missed stone. The rules catch it only when the counts become impossible, so the second reading and the person’s check matter.

- **How close is close enough:** a stone more than 0.45 of a square from every intersection is refused, and one more than 0.35 away is marked for checking. On real pictures, right stones were up to 0.48 away and wrong ones 0.51 and more. The limit is stricter on purpose: refusing a right stone costs another try, while a wrong one would reach the board.
- **The shape of the answer** is also sent as a JSON schema, so the model cannot write broken JSON.

> [!IMPORTANT]
> Before you switch Gemini on, read the [Gemini API terms](https://ai.google.dev/gemini-api/terms) on use, age, regions and billing, and keep it off for an audience that is likely to include minors. On Vercel, unless `GEMINI_PAID=true`, the API refuses readings from the EEA, Switzerland and the UK, and from an unknown country. Set that only for a project that really is on a paid plan.

<details>
<summary><b>Which model answers, and what happens when one does not</b></summary>

The server tries `gemini-robotics-er-2-preview` first, which is built for locating things in pictures, then `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`. The free quota of the first was 20 requests a day for a project in December 2026, and as a preview model it may change or disappear. The page shows which model answered each try.

| What comes back                                                               | What the server does                                                                                       |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| busy or broken (408, 5xx), out of quota (429), gone (404), or silent for 25 s | asks the next model                                                                                        |
| all of them busy                                                              | waits 1.5 s and goes round once more, then the page asks the visitor to try again later                    |
| bad request (400)                                                             | asks the same model once more without the JSON schema, in case that was the problem, and stops if it fails |
| bad key (401, 403)                                                            | stops at once: another model would not help                                                                |

All tries for a picture together have 50 seconds. To change the list, set `GEMINI_MODELS`, with commas and the first one to try in front.

</details>

- **Settings:** `GEMINI_API_KEY` belongs on the server only; without it no model is called. `VISION_MOCK=true` puts a stand-in in its place and wins over the key. To try every step without a key: `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server`.
- **The way of a picture:** the browser makes the JPEG itself, which drops data such as the place it was taken, and asks the API who reads pictures before it sends anything. The first reading sends the whole picture made smaller, a second one the board cut out of it and the board read before. The stand-in keeps it on this site’s server; Gemini means that Google gets it, maybe more than once. It is never written to the database. Keep people and private things out of the picture.
- **Camera:** which controls there are depends on the camera, the system and the browser. Try lenses, focus, turning the device, a refused permission and the camera going off on real devices.
- **Experiment:** [`experiments/vision/`](experiments/vision/README.md) measures the reader on pictures of your own.

### Screens and input

| With                                 | What you can do                                                                                                                                                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Finger, pen, mouse                   | Tap an option, or drag the highlight along the row and let go on another one. Let go well above or below the row to keep the choice. Try it from **4** to **6** under **Number of players**. A vertical swipe scrolls the page. |
| Mouse, trackpad or a pen that hovers | Point at an empty intersection to see a faint stone in the color to move.                                                                                                                                                       |
| Keyboard                             | <kbd>Tab</kbd> goes from control to control, <kbd>Enter</kbd> presses. On a board the arrow keys choose a point, and in the game tree a node. <kbd>Esc</kbd> closes a menu or a dialog.                                         |
| Sun button                           | Light, dark or the theme of the device. For the home page also the scenery: by date, one season or none, with or without festivals and animations.                                                                              |
| Reduce Motion                        | Switched on in the device, it stops the animations.                                                                                                                                                                             |

- **Layout:** in a landscape window at least 500 CSS pixels wide, and up to 560 high or 860 wide, the board stands on the left and the controls beside it scroll on their own. A narrower window has them below the board. In the smallest iPad windows nothing stays fixed over the board.
- **120 Hz:** animations run on the GPU at the rate of the screen. The browser decides about each frame, so look at them on the device itself, with advice running.

### Languages

The globe button changes the language. A first visit starts in the language of the browser, or in American English if the site does not have it, and the browser remembers a choice. There are 100 languages and 200 entries in the menu, because some have more than one script or spelling. Every one covers the whole site. Browsers are asked not to translate the pages themselves: the site can no longer change a text that a browser has replaced, which broke off games.

<details>
<summary><b>All 100 languages</b></summary>

| Language         | In the menu                                                         | About it                                                                                                                                                                                               |
| ---------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Thai             | ไทย, ลายสือไท, ⠱⠾⠽                                                   | also in Lai Sue Thai, the script and spelling of the Sukhothai age, and in braille                                                                                                                     |
| English          | English (US), English (UK), ⠠⠑⠝⠛⠇⠊⠎⠓, 𐐆𐑍𐑀𐑊𐐮𐑇                        | American and British spelling, braille, and the Deseret alphabet, made in Utah in the 1850s to write English as it sounds                                                                              |
| German           | Deutsch                                                             |                                                                                                                                                                                                        |
| Dutch            | Nederlands                                                          | also in blackletter with the long s, as it was printed until about 1800                                                                                                                                |
| French           | Français, 𛰄𛰋𛱤𛰜𛱇                                                     | also in the shorthand of Duployé, which writes sounds, and in the type of 1557 called Civilité                                                                                                         |
| Spanish          | Español                                                             | for Spain and Latin America                                                                                                                                                                            |
| Portuguese       | Português (Brasil)                                                  | as in Brazil                                                                                                                                                                                           |
| Basque           | Euskara                                                             | from both sides of the Pyrenees, without relatives; also in the signs of the bronze hand of Irulegi                                                                                                    |
| Galician         | Galego                                                              | from the northwest of Spain                                                                                                                                                                            |
| Swedish          | Svenska, ᛌᚢᛂᚿᛌᚴᛆ                                                    | also in the runes of Dalarna                                                                                                                                                                           |
| Norwegian        | Norsk (bokmål)                                                      | in Bokmål                                                                                                                                                                                              |
| Finnish          | Suomi                                                               |                                                                                                                                                                                                        |
| Icelandic        | Íslenska                                                            |                                                                                                                                                                                                        |
| Latgalian        | Latgalīšu                                                           | from the east of Latvia                                                                                                                                                                                |
| Welsh            | Cymraeg                                                             |                                                                                                                                                                                                        |
| Polish           | Polski                                                              |                                                                                                                                                                                                        |
| Serbian          | Српски, Srpski                                                      | in Cyrillic or Latin letters                                                                                                                                                                           |
| Macedonian       | Македонски, Ⰿⰰⰽⰵⰴⱁⱀⱄⰽⰹ                                              | in Cyrillic letters, or in Glagolitic, the first letters of the Slavs, as in the books of Ohrid                                                                                                        |
| Russian          | Русский                                                             |                                                                                                                                                                                                        |
| Belarusian       | Беларуская                                                          |                                                                                                                                                                                                        |
| Chechen          | Нохчийн                                                             | in Cyrillic letters, in the spelling of 2020                                                                                                                                                           |
| Slovenian        | Slovenščina                                                         | with the dual, a form of its own for two                                                                                                                                                               |
| Greek            | Ελληνικά, Ellinika, 𐠁𐠐𐠛𐠊                                            | also in the Latin letters of passports and road signs, and in the syllabary of ancient Cyprus                                                                                                          |
| Italian          | Italiano                                                            |                                                                                                                                                                                                        |
| Friulian         | Furlan                                                              | from the northeast of Italy                                                                                                                                                                            |
| Hunsrik          | Hunsrik, Hunsrickisch                                               | from southern Brazil, spelled by sound or closer to German                                                                                                                                             |
| Esperanto        | Esperanto, 𐑧𐑕𐑐𐑧𐑮𐑨𐑵𐑑𐑩                                                | also in Shavian, the alphabet named after Bernard Shaw                                                                                                                                                 |
| Udmurt           | Удмурт                                                              | from Udmurtia, in the east of European Russia                                                                                                                                                          |
| Turkish          | Türkçe                                                              |                                                                                                                                                                                                        |
| Kyrgyz           | Кыргызча, قىرعىزچا, 𐰵𐰄𐰻𐰎𐰄𐰕𐰳𐰁                                        | in Cyrillic letters, in the Arabic ones of the Kyrgyz in China, or in the Old Turkic ones that the Kyrgyz of the Yenisei carved in stone                                                               |
| Arabic           | العربية                                                             | in ten scripts: Arabic, Kufic, chat letters, Hebrew, Syriac, Samaritan, Greek, Nabataean, Safaitic and Musnad                                                                                          |
| Persian          | فارسی, Farsi, 𐫜𐫀𐫡𐫘𐫏                                                 | the whole page runs from right to left; also in Latin letters, as in chats, and in the script of the Manichaeans, in which its oldest poems were found                                                 |
| Kurdish (Sorani) | کوردی                                                               | from Iraq and Iran, in Arabic letters that write every vowel, from right to left                                                                                                                       |
| Balochi          | بلوچی, Balòci                                                       | from Pakistan, Iran and Afghanistan, in Arabic letters from right to left, or in the Latin ones of Balòtin                                                                                             |
| Urdu             | اردو, Roman Urdu, उर्दू                                               | in Urdu letters from right to left, in Latin ones, or in Devanagari                                                                                                                                    |
| Punjabi          | ਪੰਜਾਬੀ, پنجابی, Punjabi, पंजाबी, 𑅨𑅛𑅪                                  | in Gurmukhi (India), Shahmukhi (Pakistan), Latin letters, Devanagari, or Mahajani, the script of merchants                                                                                             |
| Tamazight        | ⵜⴰⵎⴰⵣⵉⵖⵜ, Tamaziɣt, تامازيغت                                        | from Morocco, in Tifinagh, Latin or Arabic letters                                                                                                                                                     |
| Georgian         | ქართული, Ⴕⴀⴐⴇⴓⴊⴈ                                                    | also in Nuskhuri with Asomtavruli capitals, the letters of the church                                                                                                                                  |
| Baoulé           | Wawle                                                               | from Côte d’Ivoire                                                                                                                                                                                     |
| N’Ko, Bambara    | ߒߞߏ, Bamanankan                                                     | the common written language of Maninka, Bambara and Dyula, in the N’Ko script from right to left, with its own numbers; and Bambara as it is written in Mali, in Latin letters                         |
| Hausa            | Hausa, هَوْسَ                                                          | in Latin letters with the hooked ɓ, ɗ, ƙ and ƴ, or in Ajami, its Arabic letters with every vowel                                                                                                       |
| Swahili          | Kiswahili, كِسْوَهِيلِ                                                   | in Latin letters, or in the Arabic ones in which it was written for centuries                                                                                                                          |
| Swati            | siSwati                                                             |                                                                                                                                                                                                        |
| Tumbuka          | Citumbuka, Chitumbuka, 𖸂𖸡𖸓𖸣𖸥𖸁𖸣𖸊                                     | from Malawi and Zambia, in the new or the older spelling, or in the Mwangwego script                                                                                                                   |
| Bemba            | Ichibemba                                                           | from Zambia                                                                                                                                                                                            |
| Tswana           | Setswana                                                            | from Botswana and South Africa                                                                                                                                                                         |
| Ndau             | ChiNdau                                                             | from Zimbabwe and Mozambique, in the spelling of Zimbabwe                                                                                                                                              |
| Tigrinya         | ትግርኛ                                                                | from Eritrea and the north of Ethiopia, in the Ge’ez script                                                                                                                                            |
| Hindi            | हिन्दी, Hindi                                                        | in Devanagari, or in Latin letters as in messages                                                                                                                                                      |
| Marathi          | मराठी, 𑘦𑘨𑘰𑘙𑘲                                                        | in Devanagari, with Devanagari numbers, or in Modi, the hand of offices and letters until the 1950s                                                                                                    |
| Bengali          | বাংলা, Bangla, ꠛꠣꠋꠟꠣ                                                 | for Bangladesh and West Bengal, with Bengali numbers, in Latin letters as in messages, or in the Nagri of Sylhet                                                                                       |
| Gujarati         | ગુજરાતી, 𑈊𑈯𑈐𑈦𑈬𑈙𑈮                                                      | in Gujarati letters, or in Khojki, in which the Ismailis wrote their hymns                                                                                                                             |
| Nepali           | नेपाली                                                               | with Nepali numbers                                                                                                                                                                                    |
| Bhojpuri         | भोजपुरी, 𑂦𑂷𑂔𑂣𑂳𑂩𑂲, Bhojpuri                                            | from Bihar and Uttar Pradesh in India and the south of Nepal; also in Kaithi, the hand of the scribes                                                                                                  |
| Maithili         | मैथिली, 𑒧𑒻𑒟𑒱𑒪𑒲, 𑐩𑐿𑐠𑐶𑐮𑐷                                                | from Bihar in India and the southeast of Nepal, in Devanagari, in Tirhuta, its old script, or in the Newar script of the courts of Kathmandu                                                           |
| Sanskrit         | संस्कृतम्, saṃskṛtam, සංස්කෘතම්, 𑌸𑌂𑌸𑍍𑌕𑍃𑌤𑌮𑍍, 𑧍𑧞𑧍𑧠𑦮𑧖𑦽𑧆𑧠, 𑆱𑆁𑆱𑇀𑆑𑆸𑆠𑆩𑇀, 𑖭𑖽𑖭𑖿𑖎𑖴𑖝𑖦𑖿, 𑀲𑀁𑀲𑁆𑀓𑀾𑀢𑀫𑁆 | in Devanagari, with Devanagari numbers and the dual, in Latin letters with the marks of scholars, or in six scripts of India and Sri Lanka: Sinhala, Grantha, Nandinagari, Sharada, Siddham and Brahmi |
| Konkani          | कोंकणी, Konknni, ಕೊಂಕಣಿ, കൊങ്കണി, کونکنی                               | from Goa, in Devanagari, Roman, Kannada, Malayalam or Arabic letters, and in the old hands Modi and Kandevi                                                                                            |
| Telugu           | తెలుగు                                                               |                                                                                                                                                                                                        |
| Tulu             | ತುಳು, 𑎡𑎻𑎳𑎻                                                            | from the coast of Karnataka and Kerala in India, in Kannada letters or in Tigalari, in a font drawn for this site                                                                                      |
| Santali          | ᱥᱟᱱᱛᱟᱲᱤ, Santaṛi, सान्ताड़ि, সান্তাড়ি, ସାନ୍ତାଡ଼ି                          | in the Ol Chiki script, with its own numbers, and in the four others it is printed in: Latin, Devanagari, Bengali and Odia                                                                             |
| Dhivehi          | ދިވެހި, Dhivehi                                                        | from the Maldives, in Thaana from right to left, or in Latin letters                                                                                                                                   |
| Vietnamese       | Tiếng Việt                                                          |                                                                                                                                                                                                        |
| Tibetan          | བོད་ཡིག, bod yig                                                      | in print, in the hand Umê, in Wylie’s letters, and in ʼPhags-pa, Soyombo and Zanabazar’s script                                                                                                        |
| Dzongkha         | རྫོང་ཁ, Dzongkha                                                      | from Bhutan, in print, in the hand Joyig, or in Latin letters as it is spoken                                                                                                                          |
| Hakha Chin       | Laiholh                                                             | from Chin State in Myanmar and Mizoram in India                                                                                                                                                        |
| Indonesian       | Bahasa Indonesia, بهاس ايندونيسيا                                   | in Latin letters, or in Jawi, the Arabic letters of the Malay world                                                                                                                                    |
| Acehnese         | Bahsa Acèh                                                          | from the north of Sumatra, Indonesia                                                                                                                                                                   |
| Balinese         | Basa Bali, ᬩᬲᬩᬮᬶ                                                     | in the polite register, in Latin letters or the Balinese script                                                                                                                                        |
| Sundanese        | Basa Sunda, ᮘᮞ ᮞᮥᮔ᮪ᮓ, ꦧꦱ ꦱꦸꦤ꧀ꦝ                                        | from the west of Java, in Latin letters, in the Sundanese script, or in Javanese letters, as until the early 20th century                                                                              |
| Iban             | Jaku Iban                                                           | from Sarawak on Borneo                                                                                                                                                                                 |
| Tetum            | Tetun                                                               | from East Timor                                                                                                                                                                                        |
| Azerbaijani      | Azərbaycanca, Азәрбајҹанҹа, آذربایجانجا, Ազարբայջանջա, აზერბაჲჯანჯა | in Latin and Cyrillic letters, in the Arabic letters of Iran, and in the Armenian and Georgian ones of old poets                                                                                       |
| Bikol            | Bikol, ᜊᜒᜃᜓᜎ᜔                                                          | from the south of Luzon, in Latin letters and in Basahan                                                                                                                                               |
| Kapampangan      | Kapampangan, ᜃᜉᜋ᜔ᜉᜅᜈ᜔                                                 | from the plain north of Manila, in Latin letters or in Kulitan, in a font drawn for this site                                                                                                          |
| Nuer             | Thok Nath, ثٔك نَث                                                    | from South Sudan and Ethiopia, in Latin letters and in those of the schoolbooks of the 1950s                                                                                                           |
| Buryat           | Буряад                                                              | from around Lake Baikal, in Cyrillic letters                                                                                                                                                           |
| Chinese          | 简体中文, 繁體中文, ㄓㄨㄥ ㄨㄣˊ                                    | in simplified characters, as in mainland China and Singapore, in traditional ones, in the words of Taiwan, or in Zhuyin, with which children there learn to read                                       |
| Cantonese        | 廣東話                                                              | as spoken in Hong Kong, in traditional characters                                                                                                                                                      |
| Japanese         | 日本語                                                              |                                                                                                                                                                                                        |
| Korean           | 한국어                                                              |                                                                                                                                                                                                        |
| Samoan           | Gagana Sāmoa, Gagana Samoa                                          | with or without the marks of the glottal stop and the long vowels                                                                                                                                      |
| Tahitian         | Reo Tahiti                                                          |                                                                                                                                                                                                        |
| Māori            | Te Reo Māori                                                        |                                                                                                                                                                                                        |
| Marshallese      | Kajin M̧ajeļ                                                         | from the Marshall Islands, with letters drawn for this site                                                                                                                                            |
| Chuukese         | Fóósun Chuuk                                                        | from the islands of Chuuk in Micronesia                                                                                                                                                                |
| Inuktitut        | Inuktut, ᐃᓄᒃᑎᑐᑦ                                                     | from the Arctic of Canada, in Latin letters or in syllabics                                                                                                                                            |
| Jamaican Patois  | Patwa                                                               | in the spelling of Cassidy, which writes sounds                                                                                                                                                        |
| Papiamento       | Papiamentu                                                          | from Curaçao, Bonaire and Aruba, in the spelling of the first two                                                                                                                                      |
| Nahuatl          | Nahuatl                                                             | as spoken today in the eastern Huasteca of Mexico                                                                                                                                                      |
| Yucatec Maya     | Maayat’aan, and in glyphs                                           | also in the signs of the ancient cities, with Maya numbers                                                                                                                                             |
| Qʼeqchiʼ         | Q’eqchi’                                                            | a Maya language of Guatemala and Belize, in Latin letters                                                                                                                                              |
| Mam              | Qyol Mam                                                            | a Maya language of Guatemala and Mexico, in Latin letters                                                                                                                                              |
| Quechua          | Runasimi                                                            | the southern language of the Andes, as in Ayacucho                                                                                                                                                     |
| Ancient Egyptian | 𓂋𓏤𓈖𓆎𓅓𓏏𓊖                                                             | in hieroglyphs, with Egyptian numbers                                                                                                                                                                  |
| Sumerian         | 𒅴𒂠                                                                  | in cuneiform, with numbers that count in sixties                                                                                                                                                       |
| Akkadian         | 𒀝𒅗𒁺𒌑                                                                | the Babylonian of Hammurabi’s time, in cuneiform                                                                                                                                                       |
| Old Norse        | ᚾᚢᚱᚢᚾᛅ, ᚿᚢᚱᚢᚿᛆ, ᚿᚮᚱᚯᚿᛆ                                              | in runes: long branches, short twigs, without staves, or medieval                                                                                                                                      |
| Old English      | ᛖᛝᛚᛁᛊᚳ                                                              | in the runes of England                                                                                                                                                                                |
| Gothic           | ᚷᚢᛏᛁᛊᚲᚨ ᚱᚨᛉᛞᚨ, 𐌲𐌿𐍄𐌹𐍃𐌺𐌰 𐍂𐌰𐌶𐌳𐌰                                        | in the eldest runes, or in the alphabet of Wulfila’s Bible                                                                                                                                             |
| Old Chinese      | 武丁言, 帝辛言                                                      | in the oracle bone script of the Shang, in an early and a late hand                                                                                                                                    |

</details>

To correct a text or add a language, see [the guide to the texts](client/src/locales/README.md).

### Where the site is open

For now in Thailand only. Visitors from anywhere else get a page that says so, whatever language they read.

Vercel tells the site which country a connection comes from. [`client/vercel.json`](client/vercel.json) sends visitors from outside Thailand to [`closed.html`](client/public/closed.html) before any file of the site, and [`server/src/security.ts`](server/src/security.ts) closes the API to them. A test keeps the two the same: to open more countries, change both. The country is not saved, and somebody who uses a VPN in Thailand is not stopped. Search engines visit from abroad too, so they do not list the site.

<details>
<summary><b>Countries to read up on before the site opens there</b></summary>

A student wrote this list, not a lawyer.

| Country           | Why                                                                                                                                                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vietnam           | whoever offers online games there, also from abroad, needs a company and a license ([ministry](https://mst.gov.vn/quy-dinh-moi-ve-cung-cap-dich-vu-tro-choi-dien-tu-tren-mang-197241224215413858.htm))                                                            |
| Taiwan            | games, gomoku by name, need a rating label and an entry in a database ([regulation](https://law.moj.gov.tw/LawClass/LawAll.aspx?PCODE=J0030086))                                                                                                                  |
| Indonesia         | games need an official rating and their websites a registration ([law firm](https://www.abnrlaw.com/news/start-a-new-game-entering-the-indonesian-video-game-market))                                                                                             |
| Mainland China    | online games need an approval that foreigners cannot ask for ([regulation](https://www.cac.gov.cn/2016-02/15/c_1118048596.htm)); Hong Kong and Macau have laws of their own                                                                                       |
| North Korea, Cuba | the host’s terms on sanctions ([Vercel](https://vercel.com/legal/terms))                                                                                                                                                                                          |
| Iran              | unclear: foreign games may need a license ([interview](https://www.zoomg.ir/game-news/270286-illegal-games-ban-bonyad/)), and the host’s terms on sanctions                                                                                                       |
| Turkey            | unclear: since November 2026 game platforms have to rate their games by age ([law firm](https://cms.law/en/tur/legal-updates/tuerkiye-s-amends-internet-law-with-new-framework-for-digital-game-platforms-and-enhanced-obligations-for-social-network-providers)) |
| South Korea       | unclear: games need a rating, but for non-profit ones made “in the country” ([government guide](https://www.easylaw.go.kr/CSA/template/hwp/csm/2858/1-1-1-1/parsed/content.view.html))                                                                            |
| Brazil            | unclear: a law of 2025 protects children in online games ([law](https://www.planalto.gov.br/ccivil_03/_Ato2023-2026/2025/Lei/L15211.htm))                                                                                                                         |

</details>

### How the parts fit together

Everything a single visitor needs runs in their browser. The server is there for two things only: rooms, and reading pictures.

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  subgraph BR["The visitor's browser"]
    ENG["Move engine<br/>α–β in a Web Worker"]
    KEEP[("localStorage<br/>language, theme, seat keys")]
    SITE["The site<br/>React"]
    ENG <--> SITE
    KEEP <--> SITE
  end
  subgraph VE["Vercel · open in Thailand only"]
    API["API · Singapore<br/>server/"]
    WEB["Frontend<br/>client/"]
  end
  SITE <-->|"rooms, every second<br/>pictures, when asked"| API
  SITE -->|"opens the site"| WEB
  API <--> DB[("MongoDB Atlas<br/>rooms and game log")]
  API -->|"pictures,<br/>never stored"| GEM["Google Gemini<br/>finds the stones"]
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef data fill:#e7f4ea,stroke:#15803d,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  class SITE,ENG plain
  class WEB,API sym
  class KEEP,DB data
  class GEM neural
  style BR fill:transparent,stroke:#b8ad98
  style VE fill:transparent,stroke:#b8ad98
```

### Getting started

You need the Node.js version in `.nvmrc` (`nvm use`).

```bash
npm ci --ignore-scripts
npm run dev
```

Open [localhost:5173](http://localhost:5173). That is enough for playing on one device, the bot and the analysis. The dev server keeps running, so use another terminal for the rest.

| Command                         | What it does                                                                                                                                      |
| ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                   | the site at [localhost:5173](http://localhost:5173), which follows your changes                                                                   |
| `npm run dev:server`            | the API at [localhost:3000](http://localhost:3000/api/health)                                                                                     |
| `npm run format:check`          | says which files Prettier would lay out differently; `npm run format` does it                                                                     |
| `npm run lint`                  | ESLint, with the rules for how code is written here                                                                                               |
| `npm run typecheck`             | TypeScript, for every workspace                                                                                                                   |
| `npm test`                      | the unit tests, which sit next to the code they test as `*.test.ts`                                                                               |
| `npm run build`                 | the site, into `client/dist/`                                                                                                                     |
| `npm run bundle -w server`      | the API as one file, as Vercel builds it                                                                                                          |
| `npm run test:browser`          | the [browser tests](#browser-tests)                                                                                                               |
| `npm run test:i18n`             | only the tests of the languages                                                                                                                   |
| `npm run test:stores`           | the same questions to the store in memory and, if `MONGODB_TEST_URI` names one, to a MongoDB, in a database of its own that is deleted afterwards |
| `npm run vision:eval -- --mock` | the [picture experiment](experiments/vision/README.md) with the stand-in model                                                                    |

`npm outdated` lists TypeScript, which is held back on purpose: version 7 does not have the programming interface that `typescript-eslint` and `textsInCode.test.ts` use. `@types/node` follows the Node.js version in `.nvmrc`, which `engines` in the two `package.json` files asks of Vercel as well.

#### Try online rooms and picture reading locally

1. Start the API in a second terminal: `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server`
2. Start the site, or start it again: `VITE_ONLINE=true VITE_API_URL=http://localhost:3000 npm run dev`
3. [API health](http://localhost:3000/api/health) should say `local`, `memory` and `mock`.
4. Join a room from two browsers, or from a normal and a private window. Two tabs of one browser share one seat key.

> [!TIP]
> Rooms are kept in memory here, so starting the API again clears them. To keep online play switched on, put `VITE_ONLINE=true` in `client/.env.local`.

#### How the code is written

[`eslint.config.mjs`](eslint.config.mjs) and [`tsconfig.base.json`](tsconfig.base.json) check most of this:

- one function for one task, short enough to be seen at a glance, and nothing written twice
- names that say what a thing is; one letter only for counters, places and the two sides of a comparison
- numbers and texts with a meaning get a name with their unit, such as `STEP_MS`, and every fact stands in one place
- a comment says what a file, a class or a function is for and what its caller has to know, not how each line works
- what others need not know is `private`; the names with `#` would be slower in older browsers
- a test for every mistake that was found

#### Browser tests

```bash
npx playwright install chromium webkit
npm run test:browser
```

The first command downloads the two browsers; it is needed once, and again after a Playwright update. The second builds the site, starts it with an API of its own (rooms in memory, a stand-in for the vision model) and uses it like a visitor in Chromium and in WebKit, the engine of Safari. All of it takes one computer half an hour to an hour, nearly all for the look of every language.

| To run only                                 | Command                                           |
| ------------------------------------------- | ------------------------------------------------- |
| everything but the look, about five minutes | `npm run test:browser -- --grep-invert look.spec` |
| the look of one language                    | `npm run test:browser -- look --grep 'th:'`       |
| one file in one browser                     | `npm run test:browser -- rooms --project=webkit`  |

<details>
<summary><b>What the browser tests look at</b></summary>

| Topic              | What is tried                                                                                                                                                                                                                     |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The look           | Every page, running games and a room in every language on seven screens: no text cut off, on top of other text or outside the page, no button over another, no line that starts with a comma. Every text readable in both themes. |
| Keyboard           | Every page with the keyboard alone: each control has a name, shows the focus and is never hidden behind the menu.                                                                                                                 |
| Themes and scenery | Every season and every festival on its day, also in a page that stays open over New Year.                                                                                                                                         |
| Learning pages     | The demos and puzzles to the end and back; the search and the help button of the manual lead to the right heading.                                                                                                                |
| Analysis           | Setting a position up, advice for one side or both, the game tree by keyboard, and every way to bring a picture or to fail at reading it.                                                                                         |
| Games              | On one device, against the bot and online with up to four windows, from the first move to the rematch, a win, a full board or a clock that runs out.                                                                              |
| Camera             | Stand-ins for the lenses of a phone and the cameras of a Mac: which one is chosen, one that is refused, busy or taken away, and that it goes off again.                                                                           |
| What goes wrong    | Double taps, a turned screen, no network, a server without rooms, a site that does not start, a browser that keeps nothing, a page whose file is lost on its way, and a tab left open while a newer version goes online.          |
| Older browsers     | Every page without the functions that Safari 14 lacks.                                                                                                                                                                            |
| Time and data      | How much the first page downloads, the fonts of the language menu, how often a room asks the server, and a page that is laid out twice.                                                                                           |

They do not replace a real phone: a real camera, real pictures, 120 Hz and foldable screens are not covered.

</details>

#### Checks on GitHub

[GitHub Checks](.github/workflows/checks.yml) run on every push to `dev`, `feat/…`, `fix/…`, `refactor/…` and `docs/…` and on pull requests to `dev`: 25 jobs, about ten minutes.

| Job           | What it does                                                                                                                           |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `verify`      | layout, lint, types, unit tests, both builds, the picture experiment with the stand-in, and `npm audit` (stops at a high advisory)     |
| `deployments` | installs and builds the client and the server each from its own folder, as Vercel does, so a package missing in one of them is noticed |
| `database`    | the tests of the store against a real MongoDB that lives only as long as the job                                                       |
| `browsers`    | the browser tests, shared out among 21 machines with Playwright’s own image                                                            |

- When you upgrade `@playwright/test`, change the version of that image in the same commit.
- When a browser test fails, its pictures are under **Artifacts** on the page of the run for 7 days.
- Vercel does not wait: a push to `dev` updates the dev site even if a check fails.

#### Before merging

- [ ] Try **Back → Keep playing** in all three local modes: two players, the bot, and 3–8 players.
- [ ] Switch languages while searching Help, and walk the game tree with the keyboard.
- [ ] Join a room from separate browser profiles, reload, leave and come back, with and without removing the saved access.

### Project layout (monorepo, npm workspaces)

An arrow leads from a folder to those that use it. `ai/` and `shared/` know nothing of a page or a network, so the server judges a move with the same code as the browser.

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  SH["shared/<br/>rules, types, line breaks"]
  AI["ai/<br/>move engine, picture reader"]
  CL["client/<br/>the website"]
  SE["server/<br/>rooms and pictures"]
  BT["browser-tests/<br/>visitors made of code"]
  SH --> CL
  SH --> AI
  SH --> SE
  AI --> CL
  AI --> SE
  CL --> BT
  SE --> BT
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  class SH plain
  class AI neural
  class CL,SE sym
  class BT person
```

<details>
<summary><b><code>shared/</code> and <code>ai/</code></b></summary>

```
shared/
  rules.ts                    the rules: winningLine, isValidMove
  multi.ts                    turns and results of a 3–8 player game
  room.ts, multiroom.ts       types of the room API, for two and for 3–8 players
  text.ts, lineBreaks.ts      line breaks: a number stays with what it counts, in every language
  check.ts, lists.ts, time.ts small helpers: whole numbers, the last item, lengths of time
  testDice.ts, testDraw.ts,   for the tests: repeatable chance, games that nobody wins,
  testPoint.ts                points by their names
ai/                           see ai/README.md
  game-playing/               the search for two players and for 3–8
  neuro-symbolic/             reading a board from a picture: prompt, gates, feedback
```

</details>

<details>
<summary><b><code>client/</code></b>: Vite, React, TypeScript</summary>

```
src/main.tsx                  starts the site in the language of the visitor
src/App.tsx                   the menu, the footer and the address of every page
src/newVersion.ts             reloads the site once if the file of a page does not arrive
src/pages/                    one file for each page
src/components/               what pages share: board, clock, advice panel, menus, picture import
src/ai-worker/                runs the engine in a Web Worker, so that the page does not freeze
src/local/                    games on this device: rules of a turn, clocks, the bot
src/online/                   rooms: lobby, seats, state and controls
  roomLink.ts                 joins a room and keeps asking for its state
  roomTransport.ts            sends requests, with their time limits and errors
  pollPace.ts                 how often a room asks, and when it may ask less
  useRoomMoves.ts             confirming a move, and advice, in both kinds of room
  moveAdvice.ts               what is logged about the advice behind a move
src/analysis/                 the analysis page: position, tools, advice, game tree
src/vision/                   runs the camera, shrinks pictures and has them read
src/theory/                   the demos and the diagram of the theory page
src/manual/                   the sections and the search of the manual
src/references/               where the words of the languages come from
src/scenery/                  seasons and festivals of the home page, and the previews at /admin
src/data/                     sample positions and stone colors
src/locales/                  the texts, one folder for each language: see its README.md
src/i18n/                     loads a language and its font, fills in values and plurals
src/styles/                   base/ and studio/, in the order set by styles.css and studio.css
bundledNotices.ts             writes the licenses of everything bundled
contentSecurityPolicy.ts      writes what the built page may load
localeBundles.ts              bundles the texts, two files for each language
```

</details>

<details>
<summary><b><code>server/</code></b>: Express, TypeScript, MongoDB</summary>

```
src/app.ts                    puts the middleware and the routes together
src/local.ts                  runs the API on your machine
src/game.ts, multigame.ts     what happens in a room for two, and for 3–8, as pure functions
src/roomRoutes.ts             the routes of both kinds of room, and another try when two write at once
src/rooms.ts, multirooms.ts   what is special to each kind
src/roomResult.ts             what an action takes and returns: the new room, or an error
src/stale.ts                  refuses an action meant for a board that has changed since
src/roomCodes.ts              new codes; the last character tells the two kinds apart
src/presence.ts               who is still there
src/store.ts                  what a store for rooms and logs has to do
src/mongoStore.ts             in MongoDB
src/memoryStore.ts            in memory, for tests and local runs
src/defaultStore.ts           which store and which database this deployment uses
src/deployment.ts             the real site, a preview or your machine
src/log.ts, multiLog.ts       what is written down about a game (see Logging)
src/security.ts               security headers, and the country where the site is open
src/rateLimits.ts             limits for each client
src/tokens.ts                 seat keys and their hashes
src/http.ts, status.ts        helpers of the routes, and the HTTP status codes
src/vision.ts                 the route that reads pictures
src/visionModel.ts            who reads them: Gemini, the stand-in, or nobody
src/visionError.ts            what a visitor is told when a reading fails
src/gemini.ts                 calls Gemini, and the next model when one is busy
src/pictures.ts               checks that an upload is a picture
src/regions.ts                where the Gemini terms ask for paid use
src/requestBudget.ts          stops an experiment after so many requests
src/testApi.ts,               for the tests: calls the API like a browser,
src/testResults.ts            and reads what a rule answers
scripts/bundle.mjs            bundles the server into one file for Vercel
scripts/serve-bundle.mjs      runs that file on your machine
scripts/vision-eval.ts        the picture experiment
api/index.js                  where Vercel comes in
```

</details>

<details>
<summary><b><code>browser-tests/</code></b>: Playwright</summary>

```
*.spec.ts                     one file for each topic: games, rooms, analysis, pictures, camera, look, …
support/visitor.ts            one person at the site, with a language, a screen and a mouse or a finger
support/room.ts               steps that most tests of rooms begin with
support/host.ts               a web host that answers like Vercel, and can lose files
support/cameras.ts            cameras that are not there
support/look.ts               finds text that is cut off, covered or hard to read, with
                              layout.ts, lines.ts and contrast.ts
support/texts.ts              the texts of the site, to find a button in any language
support/serve.ts              serves the built site to these tests
support/addresses.ts          the ports of the site and the API under test
```

</details>

### Deploying to Vercel

The site is two Vercel projects made from this one repo. The first is enough for everything except online play and reading pictures.

| Project  | Root Directory | What it is                       | Needed for                      |
| -------- | -------------- | -------------------------------- | ------------------------------- |
| Frontend | `client`       | the website                      | everything                      |
| Backend  | `server`       | the room API and picture reading | online play and picture reading |

The examples use `https://my-gomoku.vercel.app` for the frontend and `https://my-gomoku-api.vercel.app` for the backend. Put your own addresses in their place.

> [!NOTE]
> The site answers visitors in Thailand only, also on your own project: see [Where the site is open](#where-the-site-is-open).

#### Part 1: the website (no database needed)

1. Push the repo to GitHub.
2. On Vercel: **Add New → Project**, and pick this repo.
3. Set **Root Directory** to `client` and **Framework Preset** to **Vite**.
4. Leave the rest alone, add no environment variables, and press **Deploy**.

Games on one device and the analysis work now. Rooms and picture reading stay off until Part 2.

#### Part 2: switching online play on

Keep to this order. With online play switched on before the backend exists, the button for a new room is there and fails.

**Step 1. Create the database (MongoDB Atlas)**

1. Create a free **M0** cluster, with any name.
2. Create a database user for each environment, with access to its own database only and the right to create indexes.
3. Restrict the [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) to addresses you trust, or use private networking, and make sure that the backend can still connect.
4. Under **Connect → Drivers**, copy the connection string (`mongodb+srv://…`) and put the real password in place of `<db_password>`.

The API creates its collections and indexes on first use.

**Step 2. Create the backend project**

1. On Vercel: **Add New → Project**, and pick the **same repo** again.
2. Set **Root Directory** to `server` and **Framework Preset** to **Other**.
3. Add `MONGODB_URI` and `CLIENT_ORIGIN` for **Production** ([all variables](#environment-variables)). Leave Gemini off until you have read its terms.
4. Press **Deploy**.

**Step 3. Check the backend**

Open `https://my-gomoku-api.vercel.app/api/health`. With rooms on and picture reading off it says:

```json
{
  "ok": true,
  "store": "mongodb",
  "env": "production",
  "vision": "off",
  "visionModels": []
}
```

This is what is configured, not a test of the connection: `store: mongodb` can still fail. Create a room and come back to it to be sure. `disabled` means that rooms are switched off or a variable is missing, and `memory` is for a run on your machine.

**Step 4. Tell the frontend about the backend**

In the **frontend** project, under **Settings → Environment Variables**, set `VITE_API_URL` to the address of the backend and `VITE_ONLINE` to `true`. Vercel warns that `VITE_` values can be seen in the browser. That is fine here: one is a public address and the other just the word `true`.

**Step 5. Redeploy the frontend**

**Deployments →** the `⋯` menu of the latest one **→ Redeploy**, for Production. Without this nothing changes, because `VITE_` values are built into the site.

#### Environment variables

| Variable                 | Project  | What it does                                                                                           |
| ------------------------ | -------- | ------------------------------------------------------------------------------------------------------ |
| `VITE_API_URL`           | frontend | the address of the **backend**, for production and for `npm run dev`                                   |
| `VITE_PREVIEW_API_URL`   | frontend | the same for Vercel previews, which use nothing else; empty switches everything off that needs the API |
| `VITE_ONLINE`            | frontend | `true` shows online play                                                                               |
| `CLIENT_ORIGIN`          | backend  | the address of the **frontend**; several with commas                                                   |
| `MONGODB_URI`            | backend  | connection string of the real site (secret), always with the database `gomoku`                         |
| `MONGODB_URI_DEV`        | backend  | connection string for everything else (secret); empty on your machine keeps rooms in memory            |
| `MONGODB_DB_DEV`         | backend  | the database for it, such as `gomoku_dev`; without it rooms are off                                    |
| `ROOMS_DISABLED`         | backend  | `true` switches rooms off; their routes answer 503                                                     |
| `GEMINI_API_KEY`         | backend  | switches the reading of pictures on (secret)                                                           |
| `GEMINI_MODELS`          | backend  | the models to try, in order, with commas                                                               |
| `GEMINI_PAID`            | backend  | `true` only for a project on a paid plan                                                               |
| `GEMINI_PREVIEW_ENABLED` | backend  | `true` lets previews use the real model                                                                |
| `VISION_MOCK`            | backend  | `true` puts a stand-in in place of the model                                                           |

[`server/.env.example`](server/.env.example) has those of the backend, ready to be copied to `server/.env`. After a change, redeploy the project: the frontend always needs it, and the backend takes the new value for sure.

Most problems come from the two addresses. Each project holds the one of the **other**:

- It starts with `https://`, and has no `/` and no `/api` at the end.
- It is the short, permanent address under **Domains** on the project’s Overview page, not the long one with a random code. That one belongs to a single deployment.

#### From a branch to the live site

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  W["feat/… · fix/… · refactor/… · docs/…"] -->|push| CI["GitHub Checks<br/>25 jobs"]
  CI -->|"green, then merge"| D["dev"]
  D --> DS["Dev site<br/>test database"]
  D -->|"release"| MA["main"]
  MA --> LS["Live site<br/>real database"]
  MA -.->|"kept before<br/>a release"| OLD["legacy/… and<br/>tag archive/…"]
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef data fill:#e7f4ea,stroke:#15803d,color:#26221f
  class W,OLD plain
  class CI person
  class D,MA sym
  class DS,LS data
```

- **Which branches deploy:** only `main` and `dev`, set by `git.deploymentEnabled` in both `vercel.json` files, because the free plan allows 100 deployments a day for all projects together.
- **Release order:** the API first, then the frontend, and then reload old tabs. If you go back to an older version, keep picture reading off until both sides fit together again.
- **Previews** need a database, a frontend address and, for real pictures, a Gemini key of their own. If one is missing, that part is off. Set `VISION_MOCK=true` for picture reading without a model.
- **Scenery previews:** `/admin` → **Admin Tools** shows any season or festival in your own tab. It exists on your machine and on the preview of `dev`, never on the live site.
- **Before you open to the public:** look at both projects signed out, decide how long data is kept, who may see the logs and whom to write to, and set limits for quotas and spending.

#### If something goes wrong

| What you see                                               | Likely cause                                                                                                                                  |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Online play is missing                                     | Check `VITE_ONLINE=true` and the API address for this build. Rebuild the frontend.                                                            |
| Creating a room says it cannot reach the server            | `VITE_API_URL` is wrong, or the backend is not deployed                                                                                       |
| The browser console shows a CORS error                     | `CLIENT_ORIGIN` does not match the frontend’s address character for character                                                                 |
| Room creation stalls                                       | Check Atlas access, credentials, database permissions and index creation from the backend.                                                    |
| Health shows `store: disabled`                             | Check `ROOMS_DISABLED`, the environment and its database configuration.                                                                       |
| Preview cannot reach the API                               | Check `VITE_PREVIEW_API_URL`, protection on each project and `CLIENT_ORIGIN` on the test API.                                                 |
| Photo reading unavailable                                  | On Analyze → Photo, check the status and retry. Check the API origin, `vision` and `visionRestricted` in health.                              |
| Reading a picture says every model is busy or out of quota | Gemini is crowded, or the free daily quota is used up. Wait and try again, or add another model to `GEMINI_MODELS`                            |
| Reading times out                                          | The API gives the model calls a combined 50 seconds. The client aborts the read after 65 seconds. Check platform limits and provider latency. |

<details>
<summary><b>How the backend is built</b></summary>

Vercel cannot run the TypeScript of the server directly, because it imports `.ts` files and the folders `shared/` and `ai/`. So `vercel-build` ([`server/scripts/bundle.mjs`](server/scripts/bundle.mjs)) first packs the server into one file, `server/dist/app.cjs`, and [`server/api/index.js`](server/api/index.js) loads it. [`server/vercel.json`](server/vercel.json) runs the function in Singapore (`sin1`), next to the database; change the region if your cluster is somewhere else.

To run that file on your machine: `cd server && npm run bundle && npm start`, at [localhost:3001](http://localhost:3001/api/health).

</details>

### Security

The site has no accounts and no passwords. What it protects is who holds which seat, the database, and the quota for reading pictures. It was checked against the OWASP Top 10 and ASVS and against the DVWA list (brute force, injection, CSRF, file inclusion and upload, weak session IDs, XSS, weak cryptography), and tests send the API random requests and let its database, its log and the model fail.

- **Seats:** a seat is opened by a random key of 128 bits. The database stores only its SHA-256 hash, and keys are compared in constant time, so a copy of the database hands out no seats.
- **Access:** the key travels in an `Authorization` header and never in a cookie, so another site cannot use it. CORS admits the site itself only. A script on the same origin could read the key in `localStorage` ([OWASP on that](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage)), which is why the site runs no script but its own.
- **Input:** room codes must be 5 characters of their alphabet, points whole numbers on the board, options one of the allowed values, and the advice is rebuilt field by field. Queries are made only from checked values, so there is no NoSQL injection. Bodies are limited to 10 KB, and to 8 MB for pictures, which must really begin like a PNG, JPEG or WebP file.
- **Output:** React escapes all text. The site never inserts HTML, evaluates code or runs shell commands. When something fails, visitors get a plain message, and the server log a status without the picture, the key or the address of the database.
- **Headers:** the API sends `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `no-store`, HSTS and a CSP that allows nothing. The site has a Content Security Policy (its own scripts only; data only to itself and its API), and `client/vercel.json` adds protection against framing, `Permissions-Policy` (the camera for this site only), `Cross-Origin-Opener-Policy` and HSTS.
- **When something is down:** the API tries the database again with the next request. A room request waits 4 seconds for the state of a room and 10 for an action; the state is asked for again by itself, and a failed action shows a message. Without rooms the API answers 503, and reading pictures goes on.
- **Packages:** install from the lockfile, and look at `npm audit` and the version of Node.js before a release. The checks fail for a high or critical advisory.
- **Secrets** are in `server/.env`, which is never committed, and in Vercel’s variables. If one was ever shown somewhere else, change it in MongoDB Atlas or Google AI Studio, and in Vercel.

Limits for each client ([`rateLimits.ts`](server/src/rateLimits.ts)):

| What                                       | Limit                                                              |
| ------------------------------------------ | ------------------------------------------------------------------ |
| Any API request                            | 20,000 a minute (a flood guard: about 300 devices polling at once) |
| Looking up a room code that does not exist | 120 a minute, then refused before the database is read             |
| Creating rooms                             | 300 every 10 minutes                                               |
| Reading a picture                          | 20 every 10 minutes                                                |

A client is told apart by a keyed hash of its IP address (of the /64 network for IPv6), which is kept in memory only. People on one network share a limit, and each running instance counts for itself, so set limits with the providers too.

<details>
<summary><b>How many people at once</b></summary>

Measured in December 2026 with 100 to 3,000 simulated people, on a laptop with a stand-in for the database: the API answered 3,000 people in 500 rooms without an error, 99% of the requests within 30 ms. The hosting sets the limit.

- Each person who plays causes about 1.1 requests and 1.6 database operations a second. A hidden or forgotten page causes a third of the requests and about half of the database work.
- A free Atlas cluster is slowed down above [100 operations a second](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), so it carries about 60 people in rooms, spectators included.
- The [million function calls a month](https://vercel.com/docs/functions/usage-and-pricing) of Vercel’s free plan last for about 250 hours of one person in a room.
- Games on one device and the analysis page need no server.

</details>

### Logging

The API writes down online games, to see how people play and how they use the advice. Games on one device leave no trace, and neither do pictures.

| Collection            | One document for each                               | Deleted                        |
| --------------------- | --------------------------------------------------- | ------------------------------ |
| `events`              | thing that happened, in time order                  | never                          |
| `gamesV2`             | finished game, unique by `roomId` and `game`        | never                          |
| `games`               | finished game of an old room without `roomId`       | never                          |
| `rooms`, `multirooms` | room that is open, with the hashes of its seat keys | 24 hours after its last update |

An event or a summary holds the room, the moves, times and the use of advice, but no seat key and no IP address. They are written after the room itself, and a failure there never stops a game, so data can be missing. Use `roomId` to tell apart rooms that had the same short code.

> [!IMPORTANT]
> Before you open a site of your own to the public, decide who may see this data, how long it is kept, how it is deleted, and whom people can write to. Look at the logs of the hosting too.

<details>
<summary><b>Types of events</b></summary>

| `type`            | When                                                                                   | `color`                                       | Extra fields                                                       |
| ----------------- | -------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| `create`          | a room is created                                                                      | the creator’s color                           | `minutes`, `first` (`me` / `opponent` / `random`)                  |
| `join`            | a player takes an open seat                                                            | the joining player                            |                                                                    |
| `move`            | a stone is placed (every stone, without exception)                                     | the mover                                     | `ply`, `cell`, `label`, `thinkMs`, `clock`, `advice`, `adviceBest` |
| `undo_request`    | a player asks to take back their last move                                             | the asker                                     | `ply`                                                              |
| `undo_accept`     | the opponent agrees; one move is rewound                                               | the one who answered                          | `ply` (before rewinding)                                           |
| `undo_decline`    | the opponent refuses                                                                   | the one who answered                          | `ply`                                                              |
| `undo_cancel`     | the asker withdraws the request                                                        | the asker                                     | `ply`                                                              |
| `pause_request`   | a player asks for a time-out                                                           | the asker                                     | `ply`, `seconds`                                                   |
| `pause_accept`    | the opponent agrees; the clocks stop for `seconds`                                     | the one who answered                          | `ply`, `seconds`                                                   |
| `pause_decline`   | the opponent refuses                                                                   | the one who answered                          | `ply`, `seconds`                                                   |
| `pause_cancel`    | the asker withdraws the request                                                        | the asker                                     | `ply`, `seconds`                                                   |
| `resign`          | a player resigns                                                                       | the one who resigned                          | `ply`                                                              |
| `timeout`         | the server finds that a clock has run out                                              | the side that ran out                         | `ply`                                                              |
| `rematch_request` | the first player asks for another game                                                 | the asker                                     | `ply`                                                              |
| `rematch_start`   | the second player agrees; colors swap                                                  | the one who agreed                            | `game` is already the new game number                              |
| `finish`          | a game ends, for any reason                                                            | `null` (written by the server)                | `ply`, `winner`, `reason`, `clock`                                 |
| `start`           | first game starts after all seated players confirm                                     | last to tap “Ready”, early starter, or `null` | `ply`                                                              |
| `leave`           | a player leaves a 3–8 player game                                                      | the one who left                              | `ply`                                                              |
| `skip`            | a turn passes because the player to move was offline for 30 s and the turn waited 15 s | the player skipped                            | `ply`                                                              |
| `new_game`        | everyone in a 3–8 player room confirms the next game                                   | the last player to confirm                    | `game` is already the new game number                              |

Events from 3–8 player rooms include `mode: 'multi'` and `players`. For player actions, `color` is the seat number (1–8). Only two-player rooms log `first` on `create` and `clock` on `finish`. Timed 3–8 player rooms log `clock` on `move` and `timeout`. Untimed 3–8 player rooms can omit it.

For `start`, `color` is the last player to confirm in a two-player room. In a 3–8 player room it is `null` for an automatic start or the seat that started early. Readiness is stored in room state. Individual readiness changes do not create log entries.

</details>

<details>
<summary><b>Fields that every event has</b></summary>

| Field    | Meaning                                                                                                                                                                                         |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`   | one of the types above                                                                                                                                                                          |
| `code`   | short room code, reusable after expiry                                                                                                                                                          |
| `roomId` | random ID assigned when a new room is created, absent in legacy records                                                                                                                         |
| `game`   | game number inside the room; starts at 1 and goes up on each rematch                                                                                                                            |
| `at`     | when it happened, as a UTC date (Thailand is UTC+7)                                                                                                                                             |
| `color`  | `1` = black, `2` = white, `null` = the server                                                                                                                                                   |
| `env`    | where it was recorded: `production` (the real site), `preview` (a branch preview), `development` or `local`. Records made before this field existed have none; they all came from the real site |

</details>

<details>
<summary><b>Fields of a <code>move</code></b></summary>

| Field            | Meaning                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `ply`            | number of stones on the board after this move (1 = the first stone)                                         |
| `cell`           | the point as a number 0–224: `row × 15 + column`, counted from the top-left                                 |
| `label`          | the same point as a board label: column `A`–`O`, row `1`–`15` from the bottom (`H8` is the center)          |
| `thinkMs`        | time from the start of this player’s turn to the move, in ms, measured by the server                        |
| `clock`          | ms left after the move. Two players use `[black, white]`. For 3–8 players use `clock[seat]` starting at 1.  |
| `advice.on`      | was “Show next-move advice” switched on                                                                     |
| `advice.timeMs`  | the thinking time selected at the moment of the move (the latest choice)                                    |
| `advice.rank`    | rank of the played point among the suggestions on screen (1 = the top one); `null` if it was not among them |
| `advice.shown`   | how many suggestions were on screen; `0` means the player moved before any appeared                         |
| `advice.depth`   | search depth the suggestions came from                                                                      |
| `advice.best`    | the top suggestion, as a cell number                                                                        |
| `advice.score`   | engine score of the top suggestion (40000 and above mean a forced line was found)                           |
| `advice.changes` | how many times the player changed the thinking time since their previous move                               |
| `advice.stops`   | how many times the player pressed “Stop” since their previous move                                          |
| `advice.done`    | had the latest search run its full time when the stone was placed                                           |
| `adviceBest`     | `advice.best` as a board label, such as `H9`                                                                |

When advice is off, `advice.on` is `false` and every other `advice` field is `null`.

</details>

<details>
<summary><b>A document of <code>gamesV2</code></b></summary>

| Field                                | Meaning                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `roomId`, `game`, `code`             | unique room ID and game number, plus a reusable short code                                                                 |
| `minutes`                            | thinking time per player; `0` = no clock                                                                                   |
| `moves`, `labels`                    | the final move list, as cell numbers and as labels; moves that were taken back are not in it                               |
| `plies`                              | number of moves                                                                                                            |
| `winner`                             | `1` = black, `2` = white, `0` = draw                                                                                       |
| `reason`                             | `five` in a row, `draw`, `resign`, or `time` that ran out. In 3–8 player games, `last` means the final opponent withdrew.  |
| `mode`, `players`, `by`              | 3–8 player games only: `'multi'`, the number of players, and the seat that placed each move (`winner` is then a seat, 1–8) |
| `startedAt`, `endedAt`, `durationMs` | when the game started and ended, and its length                                                                            |

</details>

<details>
<summary><b>Example of a game</b></summary>

This game was recorded before the `start` event and the `roomId` and `env` fields were added. Newer games have all three.

```json
{"type":"create","code":"JARZ5","game":1,"at":"2026-11-13T18:19:52.268Z","color":1,"minutes":5,"first":"me"}
{"type":"join","code":"JARZ5","game":1,"at":"2026-11-13T18:19:54.704Z","color":2}
{"type":"move","code":"JARZ5","game":1,"at":"2026-11-13T18:19:56.539Z","color":1,"ply":1,"cell":112,"label":"H8","thinkMs":1835,"clock":[298165,300000],"advice":{"on":false,"timeMs":null,"rank":null,"shown":null,"depth":null,"best":null,"score":null,"changes":null,"stops":null,"done":null},"adviceBest":null}
{"type":"move","code":"JARZ5","game":1,"at":"2026-11-13T18:20:07.622Z","color":1,"ply":5,"cell":96,"label":"G9","thinkMs":5566,"clock":[288589,298493],"advice":{"on":true,"timeMs":30000,"rank":3,"shown":14,"depth":8,"best":97,"score":247,"changes":2,"stops":1,"done":false},"adviceBest":"H9"}
{"type":"resign","code":"JARZ5","game":1,"at":"2026-11-13T18:20:42.000Z","color":1,"ply":7}
{"type":"finish","code":"JARZ5","game":1,"at":"2026-11-13T18:20:42.000Z","color":null,"ply":7,"winner":2,"reason":"resign","clock":[283044,269660]}
```

The fourth line reads: Black placed the 5th stone on G9 after 5.6 s. Advice was on with 30 s selected; the player had changed the time twice and pressed Stop once, moved before the search finished, and picked the 3rd suggestion while the top one was H9.

</details>

<details>
<summary><b>Things to know before you analyze</b></summary>

- **The `advice` block is reported by the browser.** The server keeps only well-formed values but cannot check that they are true. Everything else (`thinkMs`, `clock`, the moves, the result) is decided by the server.
- **`rank: null` has two causes:** the player ignored the list, or moved before it appeared. `advice.shown` tells them apart.
- **`advice.done` can be `true` before the time is up**, when the search ends early because it found a forced result or reached its depth limit.
- **Undo rewrites the game, not the log.** The `move` event of a move that was taken back stays in `events`; only `gamesV2.moves` reflects the final game.
- **A time-out request with no `pause_accept`, `pause_decline` or `pause_cancel` after it lapsed unanswered** (5 seconds). Lapsing writes no event of its own.
- **`thinkMs` after a time-out counts only the time since play resumed,** not the thinking done before it.
- Use `finish` for recorded completions. Check for missing data when reconciling events with summaries.
- **Advice is per player.** Each player switches it on for themselves; filter by `color` to follow one side.
- Measure storage including indexes and logs. Volume varies with game length and advice use.

</details>

<details>
<summary><b>Queries to start with</b></summary>

Filter by `env: 'production'` when examining production records. Check the source of records without `env` before including them.

Records of 3–8 player rooms carry `mode: 'multi'`; two-player records have no `mode`. The examples below look at two-player games only (`mode: { $exists: false }`); use `mode: 'multi'` for the others, where `color` and `winner` are seats 1–8.

Select the intended database in Atlas or `mongosh`. These examples use `events` and `gamesV2`.

```js
// How often is advice used?
db.events.aggregate([
  { $match: { type: 'move', mode: { $exists: false } } },
  { $group: { _id: '$advice.on', moves: { $sum: 1 } } },
]);

// When advice is on, which rank do players pick?
db.events.aggregate([
  { $match: { type: 'move', 'advice.on': true, mode: { $exists: false } } },
  { $group: { _id: '$advice.rank', moves: { $sum: 1 } } },
  { $sort: { _id: 1 } },
]);

// Per thinking time: how often is the top suggestion followed, and how often do players wait for it?
db.events.aggregate([
  { $match: { type: 'move', 'advice.on': true, mode: { $exists: false } } },
  {
    $group: {
      _id: '$advice.timeMs',
      moves: { $sum: 1 },
      followedTop: { $sum: { $cond: [{ $eq: ['$advice.rank', 1] }, 1, 0] } },
      waited: { $sum: { $cond: ['$advice.done', 1, 0] } },
      avgThinkMs: { $avg: '$thinkMs' },
    },
  },
  { $sort: { _id: 1 } },
]);

// Who wins, and how do games end?
db.gamesV2.aggregate([
  { $match: { mode: { $exists: false } } },
  { $group: { _id: { winner: '$winner', reason: '$reason' }, games: { $sum: 1 } } },
]);

// Replay one game, event by event
db.events.find({ code: 'JARZ5', game: 1 }).sort({ at: 1 });
```

Export only the data needed for the analysis, restrict access to the export and follow the retention policy.

</details>

### API

Every action of a player carries their seat key in the header `Authorization: Bearer <token>`. This is what happens with a move:

```mermaid
%%{init: {'sequence': {'mirrorActors': false, 'diagramMarginY': 85}}}%%
sequenceDiagram
  autonumber
  participant B as Player B
  participant A as Player A
  participant S as API
  participant M as MongoDB
  A->>S: POST /api/rooms/K7P2Q/move { cell, version }
  S->>M: read the room
  Note over S: seat, turn, clock and rules
  S->>M: write, if nobody else has written since
  opt somebody was faster
    S->>M: read again, decide again
  end
  S->>M: log the move
  S-->>A: the room as it is now
  loop about once a second
    B->>S: GET /api/rooms/K7P2Q
    S-->>B: the room with the move
  end
```

**Rooms for two** (`/api/rooms`)

| Method | Path             | Purpose                                                                                   |
| ------ | ---------------- | ----------------------------------------------------------------------------------------- |
| POST   | `/`              | Create a room: `{ first, minutes }` → `{ code, token, color }`                            |
| POST   | `/:code/join`    | Take the free seat → `{ token, color }`, or watch → `{ spectator: true }`                 |
| GET    | `/:code`         | The state of the room. Asking for it also counts as being online.                         |
| POST   | `/:code/ready`   | `{ ready, game }`: confirm the first game or take that back, also a request for a rematch |
| POST   | `/:code/move`    | Place a stone: `{ cell, advice? }`                                                        |
| POST   | `/:code/undo`    | `{ action }`: `request`, `accept`, `decline` or `cancel`                                  |
| POST   | `/:code/pause`   | A time-out: `{ action, seconds }`, with the same actions                                  |
| POST   | `/:code/resign`  | Resign                                                                                    |
| POST   | `/:code/rematch` | Ask for a rematch, or accept one                                                          |

**Rooms for 3–8** (`/api/multi`)

| Method | Path              | Purpose                                                                                                                        |
| ------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/`               | Create a room: `{ players, minutes? }` → `{ code, token, seat }`                                                               |
| POST   | `/:code/join`     | Take the next free seat → `{ token, seat }`, or watch a full room or a running game → `{ spectator: true }`                    |
| GET    | `/:code`          | The state of the room. Asking for it also counts as being online.                                                              |
| POST   | `/:code/ready`    | `{ ready, game }`: confirm the first or the next game, or take that back                                                       |
| POST   | `/:code/start`    | Start before the room is full, with at least 3 players who are all ready. For seat 1, or anyone seated once that is 30 s away. |
| POST   | `/:code/move`     | Place a stone: `{ cell, advice? }`                                                                                             |
| POST   | `/:code/leave`    | Withdraw from this game                                                                                                        |
| POST   | `/:code/new-game` | Confirm the next game after this one. It starts when everyone has.                                                             |

**Everything else**

| Method | Path               | Purpose                                                                                                                                                                                                  |
| ------ | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/vision/read` | `{ image, previous?, expectedMode }`: a data URL, the board read before, and `mock` or `gemini`, as the visitor was told. 409 if that has changed, 451 where it is not allowed, 504 when the time is up. |
| GET    | `/api/health`      | What is configured: `env`, `store`, `vision`, `visionModels`, and `visionRestricted` where pictures are not read. It tests neither the database nor a model.                                             |

- **`minutes`** is `0` (no clock), `3`, `5` or `10` for each player. Left out, a room for two has 5, and one for 3–8 has no clock.
- **`ready`** lists who has confirmed, by color (1 black, 2 white) or by seat. **`joined`** is `[black, white]` in a room for two, and `joined[seat]`, from 1 on, in the others.
- **`game`** is `room.game` while the first game waits, and `room.game + 1` for the next one. In a room for two, ask for a rematch at `/rematch`, and take your own request back with `ready: false` at `/ready`.
- **`version`** can go with every action: the `version` of the room that was on the screen. If the game, the turn or the question has changed since, the answer is 409 with the room as it is now, instead of an action on something else. A request counts from the moment it first arrives.

### Sources

The theory is based on the Game playing (Chapter 6) lecture slides for Russell & Norvig’s _Artificial Intelligence: A Modern Approach_, 2nd edition (the slide set the course links; in the current 4th edition the same material is Chapter 5, Adversarial Search and Games). Reading a board from a picture follows the structure of the course’s neuro-symbolic lab (LLM + Z3), after Logic-LM (Pan et al., 2023); the homography follows Hartley & Zisserman (2004). See the `/references` page for details. This site is educational and non-commercial.

---

## ภาษาไทย

เล่นหมากห้าตัวกับเพื่อนหรือบอท ให้ตัวช่วยแนะนำตาต่อไป หรือนำเข้ากระดานจากรูป เว็บมี [100 ภาษา](#ภาษาของเว็บ) มีธีมสว่างและมืด และฉากหน้าแรกเปลี่ยนตามฤดูกาลและเทศกาล

|                          เล่น                           |                            วิเคราะห์                             |                               เรียนรู้                                |
| :----------------------------------------------------: | :------------------------------------------------------------: | :----------------------------------------------------------------: |
| ![เกมหกคน แต่ละคนใช้หมากคนละสี](docs/images/play-th.webp) | ![หน้าวิเคราะห์แนะนำ K7 ซึ่งบังคับชนะได้](docs/images/analyze-th.webp) | ![ขั้นหนึ่งของตัวอย่าง α–β pruning ในหน้าทฤษฎี](docs/images/learn-th.webp) |
|    2 ถึง 8 คนบนเครื่องเดียวหรือออนไลน์ หรือเล่นกับบอทห้าระดับ     |                ตาที่ดีที่สุด แนวเดินที่คาดไว้ และต้นไม้เกม                 |              ดูทีละขั้นว่า minimax, α–β และตัวอ่านรูปคิดอย่างไร              |

**ใช้งานเว็บ:** [หน้าในเว็บ](#หน้าในเว็บ) · [กติกา](#กติกา) · [บอท](#เล่นกับบอท) · [โหมดออนไลน์](#โหมดออนไลน์) · [เล่น 3–8 คน](#เล่น-38-คน) · [อ่านรูป](#อ่านกระดานจากรูป-neuro-symbolic) · [วิธีควบคุม](#หน้าจอและการควบคุม) · [ภาษา](#ภาษาของเว็บ) · [ประเทศที่เปิด](#ประเทศที่เว็บเปิด)

**พัฒนาต่อ:** [ภาพรวมของระบบ](#ภาพรวมของระบบ) · [เปิดเว็บในเครื่อง](#เริ่มใช้งาน) · [โครงโปรเจกต์](#โครงโปรเจกต์-monorepo-npm-workspaces) · [ขึ้น Vercel](#วิธี-deploy-บน-vercel) · [ความปลอดภัย](#ความปลอดภัย) · [การเก็บ log](#การเก็บ-log) · [API](#api-1) · [ที่มา](#ที่มาของเนื้อหา)

### หน้าในเว็บ

| หน้า                           | ใช้ทำอะไร                                                 |
| ----------------------------- | -------------------------------------------------------- |
| `/`                           | ดูตัวอย่างเกมสั้น ๆ แล้วเริ่มเล่น                                 |
| `/play`                       | เล่นสองคนบนเครื่องเดียว เปิดห้องออนไลน์สองคน หรือเลือก **กับบอท**  |
| `/multi`                      | เล่น 3–8 คนบนเครื่องเดียวหรือออนไลน์ เลือกจับเวลาได้              |
| `/analyze`                    | จัดกระดานเองหรือนำเข้าจากรูป ดูตาที่แนะนำ หรือสำรวจต้นไม้เกม       |
| `/theory`                     | เรียนรู้วิธีคิดของตัวคำนวณและวิธีอ่านกระดานจากรูปผ่านตัวอย่างที่ลองเล่นได้ |
| `/patterns`                   | ดูรูปแบบการเดินและการคุกคาม เช่น สี่เปิดและสามเปิด                |
| `/manual`                     | อ่านคู่มือการใช้งาน                                           |
| `/references`                 | ดูแหล่งอ้างอิง และใบอนุญาตของสิ่งที่เว็บใช้                         |
| `/room/:code`, `/multi/:code` | เข้าห้อง 2 คนหรือ 3–8 คน ห้องออนไลน์ต้องมี backend              |

### กติกา

- เกมสองคน หมากดำเดินก่อน วางหมากบนจุดตัดของกระดาน 15×15
- เรียงหมากของตัวเองติดกันอย่างน้อย 5 ตัวในแนวนอน แนวตั้ง หรือแนวทแยงคือชนะ
- ถ้ากระดานเต็มก่อน เกมจะเสมอ

### เล่นกับบอท

เลือก **เล่น → กับบอท** แล้วเลือกหนึ่งในห้าระดับ บอทดูตาที่ดีที่สุดห้าอันดับจากตัวคำนวณตัวเดียวกับที่ใช้แนะนำผู้เล่น แล้วสุ่มเลือกหนึ่งตา ตารางนี้บอกว่าเลือกแต่ละอันดับกี่เปอร์เซ็นต์

| ระดับ               | ที่ 1 | ที่ 2 | ที่ 3 | ที่ 4 | ที่ 5 |
| ------------------ | --: | --: | --: | --: | --: |
| ง่ายมาก             |  20 |  20 |  20 |  20 |  20 |
| ง่าย                |  35 |  25 |  15 |  15 |  10 |
| **กลาง** (ค่าเริ่มต้น) |  60 |  20 |  10 |  10 |   – |
| ยาก                |  90 |   7 |   3 |   – |   – |
| ยากมาก             | 100 |   – |   – |   – |   – |

### โหมดออนไลน์

เลือก **เล่น → ออนไลน์** เพื่อเล่นกับเพื่อนที่อยู่คนละเครื่อง เซิร์ฟเวอร์เป็นผู้ตัดสินทุกอย่าง: ตาใคร ช่องว่างไหม ใครชนะ และใครหมดเวลา

```mermaid
%%{init: {'state': {'nodeSpacing': 130, 'rankSpacing': 60}}}%%
stateDiagram-v2
  direction TB
  state "รอผู้เล่น" as Waiting
  state "กำลังเล่น" as Playing
  state "เวลานอก" as TimeOut
  state "จบเกม" as Finished
  [*] --> Waiting: สร้างห้อง
  Waiting --> Playing: กดพร้อมทั้งคู่
  Playing --> TimeOut: ตกลงทั้งคู่
  TimeOut --> Playing: ครบเวลา
  Playing --> Finished: จบเกม
  Finished --> Playing: เล่นอีก
  Finished --> [*]: ไม่มีอะไรเปลี่ยน 24 ชั่วโมง
  classDef wait fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef play fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef done fill:#e7f4ea,stroke:#15803d,color:#26221f
  class Waiting,TimeOut wait
  class Playing play
  class Finished done
```

เกมจบเมื่อมีคนเรียงครบห้า หมดเวลา ยอมแพ้ หรือกระดานเต็ม

**เริ่มเกม**

- สร้างห้องแล้วส่งรหัส 5 ตัวหรือลิงก์ให้เพื่อน ช่องใส่รหัสรับลิงก์ทั้งเส้นได้ด้วย คนที่สามที่เปิดลิงก์จะเป็นผู้ชม
- คนสร้างห้องเลือกผู้เดินก่อน (ฉัน เพื่อน หรือสุ่ม) และเวลาคิด
- เข้าห้องคือจองที่นั่ง เกมและนาฬิกาเริ่มเมื่อกด “พร้อมเล่น” ครบทั้งสองคน ก่อนหน้านั้นกด “ยกเลิก” ได้
- ถ้ามีมากกว่า 2 คน กด “สร้างห้อง 3–8 คน” (ดู[เล่น 3–8 คน](#เล่น-38-คน))

**ระหว่างเกม**

- **ย้อนตา:** ขอย้อนได้เฉพาะตาที่เพิ่งเดิน และอีกฝ่ายต้องยอมรับ
- **เวลานอก:** ขอได้ 5 ถึง 60 วินาที อีกฝ่ายมีเวลาตอบ 5 วินาทีโดยเกมเดินต่อไปก่อน ถ้าตกลง นาฬิกาทั้งสองฝ่ายจะหยุดและกระดานถูกซ่อนจากทุกคนจนครบเวลา ถ้าไม่ตอบหรือปฏิเสธ ทุกอย่างเป็นไปตามเดิม
- **คำแนะนำ:** คำนวณบนเครื่องของผู้เล่นเองและแสดงเฉพาะตาของตัวเอง อีกฝ่ายไม่เห็น
- **เล่นอีกครั้ง:** ต้องตกลงทั้งสองฝ่าย แล้วสลับสีหมาก
- ผู้เล่นเห็นจำนวนผู้ชมที่กำลังดูอยู่

**ที่นั่งของคุณ**

- เบราว์เซอร์เก็บกุญแจที่นั่งไว้ใน `localStorage` จึงรีโหลดหรือกลับเข้าห้องได้ ถ้าเก็บไม่ได้ กุญแจจะอยู่แค่ระหว่างเปิดหน้านี้ และห้องจะบอกให้รู้
- “ออกจากห้อง” ยกเลิกความพร้อมหรือคำขอเล่นอีกครั้ง แต่ยังเก็บกุญแจไว้
- ถ้าใช้เครื่องร่วมกับคนอื่น ให้ติ๊ก “ลบสิทธิ์กลับเข้าเล่นบนเครื่องนี้” ก่อนออก และปิดแท็บอื่นของห้องนั้นด้วย การลบนี้ไม่ได้คืนที่นั่งบนเซิร์ฟเวอร์

**เบื้องหลัง**

- ห้องถามเซิร์ฟเวอร์ราววินาทีละครั้ง ถ้าซ่อนแท็บ หรือจบเกมแล้วไม่มีใครแตะเกินหนึ่งนาที จะถามทุกสามวินาที เมื่อมีคนกลับมาจะถามทันที และกลับไปถามทุกวินาทีเมื่อมีอะไรเปลี่ยน
- การเล่นออนไลน์ต้องมี `VITE_ONLINE=true` และที่อยู่ของ API ตอนพัฒนาคือ `http://localhost:3000` ส่วนเว็บที่ build แล้วต้องใช้ที่อยู่ของสภาพแวดล้อมนั้น ถ้าไม่มี ลิงก์ห้องจะพาไปหน้าตั้งค่าเกมบนเครื่องเดียว

ถ้าจะลองบนเครื่องตัวเอง ทำตามหัวข้อ [เริ่มใช้งาน](#เริ่มใช้งาน) ถ้าจะเปิดบนอินเทอร์เน็ต ทำตาม [วิธี deploy บน Vercel](#วิธี-deploy-บน-vercel) ส่วนที่ 2

### เล่น 3–8 คน

เลือก **เล่น → 3–8 คน** (`/multi`) ตั้งจำนวนผู้เล่นและเวลาของแต่ละคน แล้วเล่นบนเครื่องเดียวหรือสร้างห้องออนไลน์ ผู้เล่นผลัดกันวางตามลำดับที่นั่งบนกระดาน 15×15 เหมือนเดิม ใครเรียงได้อย่างน้อย 5 ตัวก่อนชนะ ถ้ากระดานเต็มจะเสมอ

ผู้เล่น 1–8 ใช้หมากสีดำ ขาว แดง น้ำเงิน เขียว ม่วง ส้ม และฟ้า ตามลำดับ บนหมากมีหมายเลขผู้เล่น ซึ่งปิดได้

- **เข้าห้องออนไลน์:** สร้างห้องในส่วน “คนละเครื่อง (ออนไลน์)” แล้วส่งรหัสหรือลิงก์ ที่นั่งเรียงตามลำดับที่เข้ามา เมื่อที่นั่งเต็มและทุกคนรวมถึงผู้สร้างห้องกด “พร้อมเล่น” แล้ว เกมจะเริ่มเอง ใครเข้ามาตอนห้องเต็มหรือเกมเริ่มแล้วจะเป็นผู้ชม
- **เริ่มก่อนห้องเต็ม:** ถ้ามีอย่างน้อย 3 คนและทุกคนที่นั่งอยู่พร้อมแล้ว ผู้สร้างห้อง (ที่นั่ง 1) กดเริ่มได้ ถ้าผู้สร้างห้องออฟไลน์ครบ 30 วินาที คนที่นั่งอยู่คนไหนก็กดแทนได้ ห้องจะเหลือที่นั่งเท่าคนที่อยู่
- **จับเวลา:** เลือกคนละ 3, 5 หรือ 10 นาที หรือ **ไม่จับเวลา** นาฬิกาเดินเฉพาะคนที่ถึงตา ใครหมดเวลาจะหยุดเล่นแต่หมากยังอยู่ และนาฬิกาของคนถัดไปเริ่มทันทีแม้ไม่มีใครเชื่อมต่ออยู่ คนสุดท้ายที่เหลือชนะ
- **ระหว่างเล่นออนไลน์:** **ถอนตัวจากเกมนี้** คือเลิกเล่นแต่อยู่ดูต่อได้ ห้องแบบนี้ไม่มีการย้อนตาหรือเวลานอก ถ้าไม่จับเวลา ผู้ที่ออฟไลน์ครบ 30 วินาทีจะเสียตาเมื่อตานั้นรอมาแล้ว 15 วินาที และกลับมาเล่นต่อได้
- **เล่นอีกครั้ง:** ผลเกมแสดงอยู่จนทุกคนกด “พร้อมเล่นเกมถัดไป” แล้วเลื่อนคนเดินก่อนไปหนึ่งที่นั่ง
- **รหัสห้อง:** ห้องทั้งสองแบบใช้รหัสชุดเดียวกัน รหัสหนึ่งจึงไม่ซ้ำสองห้อง และหน้าไหนก็พาไปห้องที่ถูกต้อง

<details>
<summary><b>ตัวช่วยคิดอย่างไรเมื่อมีมากกว่าสองคน</b></summary>

minimax และ α–β ใช้กับเกมสองฝ่ายที่ฝ่ายหนึ่งได้เท่ากับอีกฝ่ายเสีย เมื่อมีหลายคน ตัวช่วยใช้สมมติฐาน _paranoid_ (Sturtevant & Korf, 2000): คนที่กำลังจะเดินเป็น MAX และคนอื่นทั้งหมดเป็นทีม MIN ทีมเดียวที่อยากให้ MAX แพ้อย่างเดียว ถ้าคนอื่นคนไหนเรียงห้าได้ก็นับว่าแพ้ เกมจึงกลับเป็นสองฝ่าย และใช้ α–β, move ordering, iterative deepening และการจำกัดเวลาชุดเดิมได้

Eval นับแนวห้าช่องที่มีแต่หมากของผู้เล่นคนเดียว ด้วยน้ำหนักเดียวกับเกมสองคน แล้วเอาแนวของ MAX ลบแนวของคู่แข่งที่อันตรายที่สุด

ข้อเสียคือมองแง่ร้ายเกินจริง เพราะคู่แข่งจริงต่างคนต่างอยากชนะ ไม่ได้ร่วมมือกัน และหนึ่งรอบของ n คนลึก n ply ยิ่งคนมาก การค้นยิ่งเห็นได้น้อยรอบ

กติกาอยู่ใน `shared/multi.ts` การค้นอยู่ใน `ai/game-playing/multi.ts` และหน้าเว็บอยู่ใน `client/src/pages/MultiPlay.tsx`

</details>

### อ่านกระดานจากรูป (neuro-symbolic)

ใน **วิเคราะห์ → อ่านรูป** เลือกไฟล์ ลากมาวาง วางจากคลิปบอร์ด หรือถ่ายรูปกระดาน 15×15 ดูว่ารูปจะส่งไปให้ใคร กด **อ่านกระดาน** แล้วเทียบหมากกับรูปก่อนใช้

โมเดลอ่านภาพเป็นฝ่ายชี้ตำแหน่ง (neural) ส่วนการคำนวณและกติกาของเกมเป็นฝ่ายตรวจ (symbolic) ตัวเลขตรงกับขั้นตอนในข้อ 10 ของหน้า `/theory`

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  subgraph B1["เบราว์เซอร์ · client/src/vision"]
    P["รูป<br/>แคปจอ คลิปบอร์ด หรือกล้อง"] --> S["ย่อรูป<br/>JPEG ไม่เกิน 1280 px"]
  end
  subgraph SV["เซิร์ฟเวอร์ · ai/neuro-symbolic · เก็บ API key"]
    M["1 · ระบุตำแหน่ง<br/>Google Gemini<br/>มุม 4 มุมและหมากทุกเม็ด"]
    G1["2 · ด่าน 1<br/>รูปแบบคำตอบ"]
    H["3 · Homography<br/>จุดในรูป → จุดตัด"]
    G2["4 · ด่าน 2<br/>เรขาคณิต"]
    G3["5 · ด่าน 3<br/>กติกาของเกม"]
    F["6 · Feedback<br/>บอกว่าผิดตรงไหน<br/>ไม่เกิน 3 ครั้ง"]
    M --> G1 --> H --> G2 --> G3
    G1 & G2 & G3 -.->|ไม่ผ่าน| F
    F -.->|ดูใหม่| M
  end
  subgraph B2["เบราว์เซอร์"]
    C["8 · คนยืนยัน<br/>ตรวจจุดที่วงสีส้ม"] --> E["ตัวคำนวณ α–β<br/>ใน Web Worker"] --> MV["ตาที่แนะนำ"]
  end
  S -->|"POST /api/vision/read"| M
  G3 -->|"กระดาน + จุดที่ควรตรวจ"| C
  C -.->|"7 · ไม่บังคับ: ตัดเฉพาะกระดานแล้วอ่านใหม่"| M
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef fail fill:#fde8e6,stroke:#b42318,color:#26221f,stroke-dasharray:4 3
  class P,S,E,MV plain
  class M neural
  class G1,H,G2,G3 sym
  class C person
  class F fail
  style B1 fill:transparent,stroke:#b8ad98
  style SV fill:transparent,stroke:#b8ad98
  style B2 fill:transparent,stroke:#b8ad98
```

**ทำไมให้ระบุตำแหน่งแทนการเขียนกระดาน** ถ้าให้เขียน `.` `X` `O` เป็น 15 แถว โมเดลต้องนับเส้นเองและมักเลื่อนไปหนึ่งถึงสองเส้น การชี้ตำแหน่งเป็นสิ่งที่โมเดลทำได้ดี ส่วนการนับให้โค้ดคำนวณ ตารางนี้นับจุดที่ผิดจากทั้งหมด 225 จุด

| โมเดลและวิธี                                       | รูปแคปจอ 4 หมาก | รูปถ่าย 28 หมาก |
| ------------------------------------------------ | :------------: | :-----------: |
| `gemini-3.5-flash-lite` เขียน 15 แถว              |      7–8       |     34–37     |
| `gemini-3.5-flash-lite` ระบุตำแหน่ง                |   0 ในส่วนใหญ่   |      0–4      |
| `gemini-robotics-er-2-preview` ระบุตำแหน่ง (ใช้ก่อน) |       –        |       0       |

ที่ยังผิดส่วนใหญ่คือหาหมากไม่ครบ กติกาจะจับได้ก็ต่อเมื่อจำนวนหมากที่เหลือเป็นไปไม่ได้ การอ่านรอบสองและการตรวจของคนจึงยังสำคัญ

- **ใกล้แค่ไหนถึงนับว่าถูก:** หมากที่ห่างจุดตัดทุกจุดเกิน 0.45 ช่องถูกปฏิเสธ และที่ห่างเกิน 0.35 ช่องถูกวงให้ตรวจ จากรูปจริง หมากที่ถูกห่างได้ถึง 0.48 ช่อง ที่ผิดเริ่มที่ 0.51 เกณฑ์เข้มกว่านั้นโดยตั้งใจ เพราะถ้าปฏิเสธหมากที่ถูกก็แค่ต้องอ่านใหม่ แต่ถ้าปล่อยหมากที่ผิดผ่านไป หมากนั้นจะไปอยู่บนกระดาน
- **รูปแบบคำตอบ** ส่งเป็น JSON schema ด้วย โมเดลจึงเขียน JSON ผิดไม่ได้

> [!IMPORTANT]
> ก่อนเปิด Gemini ให้อ่าน[เงื่อนไขของ Gemini API](https://ai.google.dev/gemini-api/terms) เรื่องการใช้งาน อายุ พื้นที่ และค่าบริการ ถ้าผู้ใช้น่าจะมีผู้เยาว์ให้ปิดไว้ บน Vercel ถ้าไม่ได้ตั้ง `GEMINI_PAID=true` API จะไม่รับอ่านรูปจาก EEA สวิตเซอร์แลนด์ สหราชอาณาจักร และประเทศที่ระบุไม่ได้ ตั้งค่านี้เฉพาะเมื่อโปรเจกต์จ่ายเงินจริง

<details>
<summary><b>โมเดลไหนตอบ และถ้าไม่ตอบจะเกิดอะไรขึ้น</b></summary>

เซิร์ฟเวอร์ลอง `gemini-robotics-er-2-preview` ก่อน ซึ่งทำมาเพื่อหาตำแหน่งของสิ่งต่าง ๆ ในรูป แล้วจึงใช้ `gemini-3.5-flash-lite` และ `gemini-3.1-flash-lite` เมื่อธันวาคม 2026 ตัวแรกใช้ฟรีได้วันละ 20 ครั้งต่อโปรเจกต์ และเป็นรุ่น preview ที่อาจเปลี่ยนหรือเลิกให้บริการ หน้าเว็บบอกว่าแต่ละครั้งโมเดลไหนตอบ

| สิ่งที่ได้กลับมา                                                              | เซิร์ฟเวอร์ทำอะไร                                                  |
| ----------------------------------------------------------------------- | --------------------------------------------------------------- |
| ไม่ว่างหรือขัดข้อง (408, 5xx) โควตาหมด (429) ไม่มีแล้ว (404) หรือเงียบครบ 25 วินาที | ถามโมเดลถัดไป                                                    |
| ไม่ว่างทุกตัว                                                               | รอ 1.5 วินาทีแล้ววนอีกรอบ จากนั้นหน้าเว็บบอกให้ลองใหม่ภายหลัง              |
| คำขอผิด (400)                                                            | ถามโมเดลเดิมอีกครั้งโดยไม่ส่ง JSON schema เผื่อปัญหาอยู่ตรงนั้น ถ้ายังไม่ได้ก็หยุด |
| key ผิด (401, 403)                                                       | หยุดทันที เพราะเปลี่ยนโมเดลก็ไม่ช่วย                                    |

ทุกครั้งที่อ่านรูปหนึ่งรูปใช้เวลารวมกันไม่เกิน 50 วินาที ถ้าจะเปลี่ยนรายการ ตั้ง `GEMINI_MODELS` คั่นด้วยจุลภาค ตัวแรกลองก่อน

</details>

- **การตั้งค่า:** `GEMINI_API_KEY` อยู่บนเซิร์ฟเวอร์เท่านั้น ถ้าไม่มีจะไม่เรียกโมเดล `VISION_MOCK=true` ใช้โมเดลจำลองแทนและมีผลก่อน key ถ้าอยากลองทุกขั้นโดยไม่มี key: `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server`
- **เส้นทางของรูป:** เบราว์เซอร์ทำ JPEG เอง ข้อมูลอย่างสถานที่ถ่ายจึงหลุดไปด้วย แล้วถาม API ก่อนว่าใครเป็นผู้อ่าน จึงค่อยส่ง รอบแรกส่งทั้งรูปที่ย่อแล้ว รอบสองส่งเฉพาะส่วนกระดานพร้อมกระดานที่อ่านได้รอบก่อน โมเดลจำลองเก็บรูปไว้แค่เซิร์ฟเวอร์ของเว็บ ส่วน Gemini หมายถึงส่งต่อให้ Google และอาจส่งมากกว่าหนึ่งครั้ง รูปไม่ถูกเขียนลงฐานข้อมูล อย่าถ่ายติดคนหรือของส่วนตัว
- **กล้อง:** มีตัวเลือกอะไรบ้างขึ้นกับกล้อง ระบบ และเบราว์เซอร์ ควรลองเลนส์ โฟกัส การหมุนเครื่อง การไม่อนุญาต และการปิดกล้องบนเครื่องจริง
- **การทดลอง:** [`experiments/vision/`](experiments/vision/README.md) ใช้วัดความแม่นยำกับรูปของคุณเอง

### หน้าจอและการควบคุม

| ใช้                              | ทำอะไรได้                                                                                                                                            |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| นิ้ว ปากกา เมาส์                   | แตะตัวเลือก หรือลากกรอบไปตามแถบแล้วปล่อยที่ตัวเลือกอื่น ถ้าปล่อยเหนือหรือใต้แถบไกล ๆ จะคงค่าเดิม ลองลากจาก **4** ไป **6** ในแถบ **จำนวนผู้เล่น** ถ้าจะเลื่อนหน้า ให้ปัดขึ้นหรือลง |
| เมาส์ แทร็กแพด หรือปากกาที่ชี้เหนือจอได้ | ชี้ที่จุดตัดว่างเพื่อดูหมากจาง ๆ สีของฝ่ายที่จะเดิน                                                                                                                |
| คีย์บอร์ด                          | <kbd>Tab</kbd> ย้ายไปทีละปุ่ม <kbd>Enter</kbd> กดปุ่ม บนกระดานใช้ปุ่มลูกศรเลือกจุด ในต้นไม้เกมใช้เลือกโหนด <kbd>Esc</kbd> ปิดเมนูหรือกล่องข้อความ                        |
| ปุ่มพระอาทิตย์                      | ธีมสว่าง มืด หรือตามเครื่อง และฉากหน้าแรก: ตามวันที่ ฤดูเดียว หรือไม่มีฉาก จะมีเทศกาลกับภาพเคลื่อนไหวหรือไม่ก็ได้                                                          |
| ลดการเคลื่อนไหว                   | ถ้าเปิดไว้ในเครื่อง ภาพเคลื่อนไหวจะหยุด                                                                                                                     |

- **การจัดหน้า:** หน้าต่างแนวนอนที่กว้างอย่างน้อย 500 พิกเซล CSS และสูงไม่เกิน 560 หรือกว้างไม่เกิน 860 จะวางกระดานไว้ด้านซ้าย และเลื่อนปุ่มด้านข้างแยกกันได้ ถ้าแคบกว่านั้นปุ่มจะอยู่ใต้กระดาน ในหน้าต่างเล็กที่สุดของ iPad ไม่มีแถบใดค้างทับกระดาน
- **120 Hz:** ภาพเคลื่อนไหวทำงานบน GPU ตามอัตราของจอ เบราว์เซอร์เป็นผู้กำหนดแต่ละเฟรม จึงควรดูบนเครื่องจริงขณะเปิดคำแนะนำ

### ภาษาของเว็บ

ปุ่มลูกโลกใช้เปลี่ยนภาษา ครั้งแรกเว็บใช้ภาษาของเบราว์เซอร์ ถ้าไม่มีภาษานั้นจะขึ้นเป็นอังกฤษแบบอเมริกัน แล้วเบราว์เซอร์จะจำภาษาที่เลือก มีทั้งหมด 100 ภาษา รวม 200 รายการในเมนู เพราะบางภาษามีหลายตัวเขียนหรือหลายวิธีสะกด ทุกรายการแปลครบทั้งเว็บ เว็บขอให้เบราว์เซอร์ไม่แปลหน้าเอง เพราะเมื่อเบราว์เซอร์แปลทับ เว็บจะอัปเดตข้อความนั้นต่อไม่ได้ ซึ่งเคยทำให้เกมหลุดกลางคัน

<details>
<summary><b>ครบทั้ง 100 ภาษา</b></summary>

| ภาษา         | ชื่อในเมนู                                                             | รายละเอียด                                                                                                                             |
| ------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ไทย          | ไทย, ลายสือไท, ⠱⠾⠽                                                   | มีแบบลายสือไทที่ใช้ตัวอักษรและตัวสะกดสมัยสุโขทัย และแบบอักษรเบรลล์                                                                                 |
| อังกฤษ        | English (US), English (UK), ⠠⠑⠝⠛⠇⠊⠎⠓, 𐐆𐑍𐑀𐑊𐐮𐑇                        | สะกดแบบอเมริกันและแบบบริติช แบบอักษรเบรลล์ และแบบอักษรเดเซเรตที่คิดขึ้นในรัฐยูทาห์ช่วงทศวรรษ 1850 เพื่อเขียนตามเสียงอ่าน                                   |
| เยอรมัน       | Deutsch                                                             |                                                                                                                                       |
| ดัตช์          | Nederlands                                                          | มีแบบอักษรกอทิกที่ใช้ตัว ſ อย่างหนังสือก่อนราว ค.ศ. 1800 ด้วย                                                                                     |
| ฝรั่งเศส       | Français, 𛰄𛰋𛱤𛰜𛱇                                                     | มีชวเลขของดูปลัวเยที่เขียนตามเสียง และตัวพิมพ์ซีวีลีเตของปี 1557                                                                                    |
| สเปน         | Español                                                             | ใช้ได้ทั้งในสเปนและลาตินอเมริกา                                                                                                             |
| โปรตุเกส      | Português (Brasil)                                                  | แบบบราซิล                                                                                                                              |
| บาสก์         | Euskara                                                             | จากสองฝั่งเทือกเขาพิเรนีส ไม่มีภาษาญาติ มีแบบใช้อักษรจากมือสำริดแห่งอิรูเลกีด้วย                                                                        |
| กาลิเซีย       | Galego                                                              | จากตะวันตกเฉียงเหนือของสเปน                                                                                                              |
| สวีเดน        | Svenska, ᛌᚢᛂᚿᛌᚴᛆ                                                    | มีแบบอักษรรูนของแคว้นดาลาร์นาด้วย                                                                                                           |
| นอร์เวย์       | Norsk (bokmål)                                                      | ใช้ภาษาเขียนแบบ Bokmål                                                                                                                  |
| ฟินแลนด์       | Suomi                                                               |                                                                                                                                       |
| ไอซ์แลนด์      | Íslenska                                                            |                                                                                                                                       |
| ลัตเกล        | Latgalīšu                                                           | จากทางตะวันออกของลัตเวีย                                                                                                                 |
| เวลส์         | Cymraeg                                                             |                                                                                                                                       |
| โปแลนด์       | Polski                                                              |                                                                                                                                       |
| เซอร์เบีย      | Српски, Srpski                                                      | เขียนด้วยอักษรซีริลลิกหรืออักษรละติน                                                                                                           |
| มาซิโดเนีย     | Македонски, Ⰿⰰⰽⰵⰴⱁⱀⱄⰽⰹ                                              | ใช้อักษรซีริลลิก หรืออักษรกลาโกลิติก อักษรแรกของชาวสลาฟ อย่างหนังสือของสำนักโอห์ริด                                                                   |
| รัสเซีย        | Русский                                                             |                                                                                                                                       |
| เบลารุส       | Беларуская                                                          |                                                                                                                                       |
| เชเชน        | Нохчийн                                                             | ใช้อักษรซีริลลิก สะกดตามหลักปี 2020                                                                                                          |
| สโลวีเนีย      | Slovenščina                                                         | มีรูปทวิพจน์สำหรับของสองสิ่ง                                                                                                                 |
| กรีก          | Ελληνικά, Ellinika, 𐠁𐠐𐠛𐠊                                            | มีแบบอักษรละตินอย่างบนหนังสือเดินทางและป้ายถนน และแบบอักษรพยางค์ของไซปรัสโบราณด้วย                                                                |
| อิตาลี         | Italiano                                                            |                                                                                                                                       |
| ฟรูลี          | Furlan                                                              | จากตะวันออกเฉียงเหนือของอิตาลี                                                                                                             |
| ฮุนสริก        | Hunsrik, Hunsrickisch                                               | จากทางใต้ของบราซิล สะกดตามเสียงหรือสะกดใกล้เยอรมัน                                                                                          |
| เอสเปรันโต    | Esperanto, 𐑧𐑕𐑐𐑧𐑮𐑨𐑵𐑑𐑩                                                | มีฉบับอักษรชาเวียน ซึ่งตั้งชื่อตามเบอร์นาร์ด ชอว์ ด้วย                                                                                              |
| อุดมูร์ต        | Удмурт                                                              | จากอุดมูร์เตีย ทางตะวันออกของรัสเซียฝั่งยุโรป                                                                                                   |
| ตุรกี          | Türkçe                                                              |                                                                                                                                       |
| คีร์กีซ         | Кыргызча, قىرعىزچا, 𐰵𐰄𐰻𐰎𐰄𐰕𐰳𐰁                                        | ใช้อักษรซีริลลิก อักษรอาหรับแบบชาวคีร์กีซในจีน หรืออักษรเตอร์กิกโบราณที่ชาวคีร์กีซแถบแม่น้ำเยนีเซย์สลักไว้บนหิน                                                  |
| อาหรับ        | العربية                                                             | เขียนได้สิบแบบ: อาหรับ กูฟี ตัวแชต ฮีบรู ซีเรียก สะมาริตัน กรีก แนบาเทียน ซาฟาอิติก และมุสนัด                                                            |
| เปอร์เซีย      | فارسی, Farsi, 𐫜𐫀𐫡𐫘𐫏                                                 | ทั้งหน้าเรียงจากขวาไปซ้าย มีแบบอักษรละตินอย่างที่ใช้แชต และแบบอักษรมานีซึ่งพบบทกวีเก่าแก่ที่สุดของภาษานี้ด้วย                                                  |
| เคิร์ด (โซรานี) | کوردی                                                               | จากอิรักและอิหร่าน ใช้อักษรอาหรับที่เขียนสระครบ เรียงจากขวาไปซ้าย                                                                                 |
| บาโลจิ        | بلوچی, Balòci                                                       | จากปากีสถาน อิหร่าน และอัฟกานิสถาน ใช้อักษรอาหรับ เรียงจากขวาไปซ้าย หรืออักษรละตินแบบบาโลติน                                                        |
| อูรดู          | اردو, Roman Urdu, उर्दू                                               | เขียนด้วยอักษรอูรดูจากขวาไปซ้าย อักษรละติน หรืออักษรเทวนาครี                                                                                     |
| ปัญจาบ        | ਪੰਜਾਬੀ, پنجابی, Punjabi, पंजाबी, 𑅨𑅛𑅪                                  | อักษรคุรมุขี (อินเดีย) ชาห์มุขี (ปากีสถาน) ละติน เทวนาครี หรือมหาชนี อักษรของพ่อค้า                                                                    |
| ทามาไซต์      | ⵜⴰⵎⴰⵣⵉⵖⵜ, Tamaziɣt, تامازيغت                                        | จากโมร็อกโก เขียนด้วยอักษรทิฟินาค ละติน หรืออาหรับ                                                                                             |
| จอร์เจีย       | ქართული, Ⴕⴀⴐⴇⴓⴊⴈ                                                    | มีแบบอักษรนุสคุรีกับตัวใหญ่อาซอมตัฟรุลีที่ใช้ในโบสถ์ด้วย                                                                                              |
| เบาเล        | Wawle                                                               | จากโกตดิวัวร์                                                                                                                            |
| อึนโก, บัมบารา | ߒߞߏ, Bamanankan                                                     | ภาษาเขียนร่วมของมานินกา บัมบารา และดิวลา ใช้อักษรอึนโกจากขวาไปซ้าย มีตัวเลขของตัวเอง และภาษาบัมบาราแบบที่เขียนในมาลีด้วยอักษรละติน                        |
| เฮาซา        | Hausa, هَوْسَ                                                          | ใช้อักษรละตินที่มีตัวตะขอ ɓ ɗ ƙ ƴ หรืออักษรอาจามีซึ่งเป็นอักษรอาหรับที่ใส่สระครบ                                                                        |
| สวาฮีลี        | Kiswahili, كِسْوَهِيلِ                                                   | ใช้อักษรละติน หรืออักษรอาหรับที่ใช้เขียนกันมาหลายร้อยปี                                                                                            |
| สวาติ         | siSwati                                                             |                                                                                                                                       |
| ทุมบูกา        | Citumbuka, Chitumbuka, 𖸂𖸡𖸓𖸣𖸥𖸁𖸣𖸊                                     | จากมาลาวีและแซมเบีย มีตัวสะกดใหม่ ตัวสะกดเก่า และอักษรมวังเวโก                                                                                 |
| เบมบา        | Ichibemba                                                           | จากแซมเบีย                                                                                                                             |
| ซวานา        | Setswana                                                            | จากบอตสวานาและแอฟริกาใต้                                                                                                                |
| นดาว         | ChiNdau                                                             | จากซิมบับเวและโมซัมบิก ใช้ตัวสะกดแบบซิมบับเว                                                                                                  |
| ติกรินยา       | ትግርኛ                                                                | จากเอริเทรียและตอนเหนือของเอธิโอเปีย ใช้อักษรเกอเอซ                                                                                          |
| ฮินดี          | हिन्दी, Hindi                                                        | ใช้อักษรเทวนาครี หรืออักษรละตินแบบที่พิมพ์แชต                                                                                                   |
| มราฐี         | मराठी, 𑘦𑘨𑘰𑘙𑘲                                                        | ใช้อักษรและเลขเทวนาครี หรืออักษรโมดีที่ใช้ในสำนักงานและจดหมายจนถึงทศวรรษ 1950                                                                    |
| เบงกอล       | বাংলা, Bangla, ꠛꠣꠋꠟꠣ                                                 | ใช้ได้ทั้งในบังกลาเทศและเบงกอลตะวันตก มีตัวเลขของตัวเอง หรือใช้อักษรละตินแบบที่พิมพ์แชต หรืออักษรนาครีของเมืองสิเลฏ                                         |
| คุชราต        | ગુજરાતી, 𑈊𑈯𑈐𑈦𑈬𑈙𑈮                                                      | ใช้อักษรคุชราต หรืออักษรโขชกีที่ชาวอิสมาอีลีใช้เขียนบทสวด                                                                                          |
| เนปาล        | नेपाली                                                               | ใช้ตัวเลขเนปาล                                                                                                                          |
| โภชปุรี        | भोजपुरी, 𑂦𑂷𑂔𑂣𑂳𑂩𑂲, Bhojpuri                                            | จากรัฐพิหารและอุตตรประเทศของอินเดีย และทางใต้ของเนปาล มีฉบับอักษรไกถี ลายมือของอาลักษณ์ ด้วย                                                        |
| ไมถิลี         | मैथिली, 𑒧𑒻𑒟𑒱𑒪𑒲, 𑐩𑐿𑐠𑐶𑐮𑐷                                                | จากรัฐพิหารของอินเดียและตะวันออกเฉียงใต้ของเนปาล ใช้อักษรเทวนาครี อักษรติรหุตาที่เป็นอักษรเดิม หรืออักษรเนวารแบบราชสำนักกาฐมาณฑุ                            |
| สันสกฤต       | संस्कृतम्, saṃskṛtam, සංස්කෘතම්, 𑌸𑌂𑌸𑍍𑌕𑍃𑌤𑌮𑍍, 𑧍𑧞𑧍𑧠𑦮𑧖𑦽𑧆𑧠, 𑆱𑆁𑆱𑇀𑆑𑆸𑆠𑆩𑇀, 𑖭𑖽𑖭𑖿𑖎𑖴𑖝𑖦𑖿, 𑀲𑀁𑀲𑁆𑀓𑀾𑀢𑀫𑁆 | ใช้อักษรและเลขเทวนาครี มีรูปพจน์คู่ ใช้อักษรละตินที่มีเครื่องหมายแบบตำราวิชาการ หรืออักษรของอินเดียและศรีลังกาอีกหกแบบ: สิงหล คฤนถ์ นันทินาครี ศารทา สิทธัม และพราหมี |
| กอนกานี       | कोंकणी, Konknni, ಕೊಂಕಣಿ, കൊങ്കണി, کونکنی                               | จากรัฐกัว มีอักษรเทวนาครี โรมัน กันนาดา มลยาฬัม และอาหรับ กับอักษรโบราณโมดีและกันเดวี                                                               |
| เตลูกู         | తెలుగు                                                               |                                                                                                                                       |
| ตูลู           | ತುಳು, 𑎡𑎻𑎳𑎻                                                            | จากชายฝั่งรัฐกรณาฏกะและเกรละของอินเดีย ใช้อักษรกันนาดา หรืออักษรติกาลารีในฟอนต์ที่วาดขึ้นสำหรับเว็บนี้                                                     |
| สันตาลี        | ᱥᱟᱱᱛᱟᱲᱤ, Santaṛi, सान्ताड़ि, সান্তাড়ি, ସାନ୍ତାଡ଼ି                          | อักษรโอลจิกิ ใช้ตัวเลขของตัวเอง และมีอีกสี่แบบที่ใช้พิมพ์กัน คือ ละติน เทวนาครี เบงกอล และโอเดีย                                                          |
| ดิเวฮี         | ދިވެހި, Dhivehi                                                        | จากมัลดีฟส์ เขียนด้วยอักษรทานาจากขวาไปซ้าย หรืออักษรละติน                                                                                       |
| เวียดนาม      | Tiếng Việt                                                          |                                                                                                                                       |
| ทิเบต         | བོད་ཡིག, bod yig                                                      | มีตัวพิมพ์ ลายมืออูเม แบบไวลี และอักษรพักส์-ปา โซยอมโบ ซานาบาซาร์                                                                                |
| ซองคา        | རྫོང་ཁ, Dzongkha                                                      | จากภูฏาน มีตัวพิมพ์ ลายมือโจยิก และอักษรละตินตามเสียงพูด                                                                                         |
| ชินฮาคา       | Laiholh                                                             | จากรัฐชินในเมียนมาและรัฐมิโซรัมในอินเดีย                                                                                                      |
| อินโดนีเซีย     | Bahasa Indonesia, بهاس ايندونيسيا                                   | ใช้อักษรละติน หรืออักษรยาวี ซึ่งเป็นอักษรอาหรับของโลกมลายู                                                                                        |
| อาเจะห์       | Bahsa Acèh                                                          | จากตอนเหนือของเกาะสุมาตรา อินโดนีเซีย                                                                                                      |
| บาหลี         | Basa Bali, ᬩᬲᬩᬮᬶ                                                     | ภาษาระดับสุภาพ เขียนด้วยอักษรละตินหรืออักษรบาหลี                                                                                               |
| ซุนดา         | Basa Sunda, ᮘᮞ ᮞᮥᮔ᮪ᮓ, ꦧꦱ ꦱꦸꦤ꧀ꦝ                                        | จากทางตะวันตกของเกาะชวา ใช้อักษรละติน อักษรซุนดา หรืออักษรชวาที่ใช้กันจนถึงต้นศตวรรษที่ 20                                                            |
| อีบัน          | Jaku Iban                                                           | จากรัฐซาราวักบนเกาะบอร์เนียว                                                                                                              |
| เตตุม         | Tetun                                                               | จากติมอร์-เลสเต                                                                                                                         |
| อาเซอร์ไบจาน  | Azərbaycanca, Азәрбајҹанҹа, آذربایجانجا, Ազարբայջանջա, აზერბაჲჯანჯა | อักษรละตินและซีริลลิก อักษรอาหรับแบบอิหร่าน และอักษรอาร์เมเนียกับจอร์เจียของกวีสมัยก่อน                                                                 |
| บิโคล         | Bikol, ᜊᜒᜃᜓᜎ᜔                                                          | จากทางใต้ของเกาะลูซอน ทั้งอักษรละตินและอักษรบาซาฮัน                                                                                           |
| กาปัมปางัน     | Kapampangan, ᜃᜉᜋ᜔ᜉᜅᜈ᜔                                                 | จากที่ราบทางเหนือของมะนิลา ใช้อักษรละติน หรืออักษรกุลิตันในฟอนต์ที่วาดขึ้นสำหรับเว็บนี้                                                                    |
| นูเออร์        | Thok Nath, ثٔك نَث                                                    | จากซูดานใต้และเอธิโอเปีย ทั้งอักษรละตินและอักษรอาหรับของแบบเรียนยุค 1950                                                                          |
| บูเรียต        | Буряад                                                              | จากรอบทะเลสาบไบคาล ใช้อักษรซีริลลิก                                                                                                        |
| จีน           | 简体中文, 繁體中文, ㄓㄨㄥ ㄨㄣˊ                                    | ใช้อักษรจีนตัวย่อแบบจีนแผ่นดินใหญ่และสิงคโปร์ ตัวเต็มโดยใช้คำแบบไต้หวัน หรือจู้อินที่เด็กไต้หวันใช้หัดอ่าน                                                        |
| กวางตุ้ง       | 廣東話                                                              | แบบที่พูดในฮ่องกง เขียนด้วยอักษรจีนตัวเต็ม                                                                                                      |
| ญี่ปุ่น          | 日本語                                                              |                                                                                                                                       |
| เกาหลี        | 한국어                                                              |                                                                                                                                       |
| ซามัว         | Gagana Sāmoa, Gagana Samoa                                          | แบบใส่และแบบไม่ใส่เครื่องหมายเสียงกักกับสระยาว                                                                                                |
| ตาฮิตี         | Reo Tahiti                                                          |                                                                                                                                       |
| เมารี         | Te Reo Māori                                                        |                                                                                                                                       |
| มาร์แชลล์      | Kajin M̧ajeļ                                                         | จากหมู่เกาะมาร์แชลล์ มีตัวอักษรที่ทำขึ้นสำหรับเว็บนี้                                                                                                |
| ชุก           | Fóósun Chuuk                                                        | จากหมู่เกาะชุกในไมโครนีเซีย                                                                                                                |
| อินุกติตุต       | Inuktut, ᐃᓄᒃᑎᑐᑦ                                                     | จากเขตอาร์กติกของแคนาดา ใช้อักษรละตินหรืออักษรพยางค์                                                                                          |
| พาทัวจาเมกา   | Patwa                                                               | สะกดแบบแคสสิดี ซึ่งเขียนตามเสียง                                                                                                            |
| ปาเปียเมนโต   | Papiamentu                                                          | จากกือราเซา โบแนร์ และอารูบา ใช้ตัวสะกดแบบสองเกาะแรก                                                                                       |
| นาวัตล์        | Nahuatl                                                             | แบบที่พูดกันในปัจจุบันทางตะวันออกของวัสเตกา เม็กซิโก                                                                                             |
| มายายูกาตัน    | Maayat’aan และอักษรภาพ                                               | มีแบบอักษรภาพของเมืองโบราณด้วย ใช้ตัวเลขมายา                                                                                                |
| เกกชี         | Q’eqchi’                                                            | ภาษามายาของกัวเตมาลาและเบลีซ ใช้อักษรละติน                                                                                                 |
| มัม           | Qyol Mam                                                            | ภาษาตระกูลมายาในกัวเตมาลาและเม็กซิโก ใช้อักษรละติน                                                                                           |
| เกชัว         | Runasimi                                                            | ภาษาแถบเทือกเขาแอนดีสตอนใต้ แบบเมืองอายากูโช                                                                                               |
| อียิปต์โบราณ    | 𓂋𓏤𓈖𓆎𓅓𓏏𓊖                                                             | เป็นอักษรภาพ และใช้ตัวเลขอียิปต์                                                                                                             |
| สุเมเรียน      | 𒅴𒂠                                                                  | เป็นอักษรลิ่ม และใช้ตัวเลขฐานหกสิบ                                                                                                           |
| อัคคาเดียน     | 𒀝𒅗𒁺𒌑                                                                | เป็นอักษรลิ่ม ภาษาบาบิโลนสมัยพระเจ้าฮัมมูราบี                                                                                                   |
| นอร์สโบราณ    | ᚾᚢᚱᚢᚾᛅ, ᚿᚢᚱᚢᚿᛆ, ᚿᚮᚱᚯᚿᛆ                                              | เป็นอักษรรูน 4 แบบ: กิ่งยาว กิ่งสั้น ไร้แกน และยุคกลาง                                                                                           |
| อังกฤษโบราณ   | ᛖᛝᛚᛁᛊᚳ                                                              | เป็นอักษรรูนของอังกฤษ                                                                                                                     |
| กอท          | ᚷᚢᛏᛁᛊᚲᚨ ᚱᚨᛉᛞᚨ, 𐌲𐌿𐍄𐌹𐍃𐌺𐌰 𐍂𐌰𐌶𐌳𐌰                                        | ใช้อักษรรูนชุดเก่าแก่ที่สุด หรืออักษรกอทของคัมภีร์ไบเบิลฉบับวุลฟิลา                                                                                     |
| จีนโบราณ      | 武丁言, 帝辛言                                                      | เป็นอักษรกระดองเต่าสมัยราชวงศ์ชาง มีลายมือยุคต้นและยุคปลาย                                                                                      |

</details>

ถ้าจะแก้คำแปลหรือเพิ่มภาษา ดู[คู่มือเรื่องข้อความ](client/src/locales/README.md)

### ประเทศที่เว็บเปิด

ตอนนี้เปิดเฉพาะในประเทศไทย ผู้ที่เปิดเว็บจากที่อื่นจะเห็นหน้าที่บอกเรื่องนี้ ไม่ว่าใช้ภาษาไหน

Vercel บอกเว็บว่าการเชื่อมต่อมาจากประเทศใด [`client/vercel.json`](client/vercel.json) พาผู้ที่อยู่นอกไทยไปที่ [`closed.html`](client/public/closed.html) ก่อนไฟล์อื่นของเว็บ และ [`server/src/security.ts`](server/src/security.ts) ปิด API มีเทสต์คุมให้สองที่ตรงกัน ถ้าจะเปิดประเทศเพิ่มต้องแก้ทั้งสองที่ เว็บไม่บันทึกประเทศ และกั้นคนที่ใช้ VPN ของไทยไม่ได้ เครื่องมือค้นหาเข้าเว็บจากต่างประเทศเช่นกัน จึงไม่แสดงเว็บนี้ในผลค้นหา

<details>
<summary><b>ประเทศที่ควรศึกษาก่อนเปิดเว็บที่นั่น</b></summary>

รายการนี้นักศึกษาเป็นคนทำ ไม่ใช่นักกฎหมาย

| ประเทศ         | เหตุผล                                                                                                                                                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| เวียดนาม        | ใครเปิดเกมออนไลน์ให้คนที่นั่นเล่น แม้อยู่ต่างประเทศ ต้องตั้งบริษัทและมีใบอนุญาต ([กระทรวง](https://mst.gov.vn/quy-dinh-moi-ve-cung-cap-dich-vu-tro-choi-dien-tu-tren-mang-197241224215413858.htm))                                                           |
| ไต้หวัน          | เกมต้องติดป้ายเรตและลงทะเบียนในฐานข้อมูล กฎระบุชื่อหมากห้าตัวไว้ด้วย ([ระเบียบ](https://law.moj.gov.tw/LawClass/LawAll.aspx?PCODE=J0030086))                                                                                                            |
| อินโดนีเซีย       | เกมต้องมีเรตทางการ และเว็บเกมต้องลงทะเบียน ([สำนักงานกฎหมาย](https://www.abnrlaw.com/news/start-a-new-game-entering-the-indonesian-video-game-market))                                                                                          |
| จีนแผ่นดินใหญ่     | เกมออนไลน์ต้องผ่านการอนุมัติ ซึ่งต่างชาติขอเองไม่ได้ ([ระเบียบ](https://www.cac.gov.cn/2016-02/15/c_1118048596.htm)) ส่วนฮ่องกงและมาเก๊าใช้กฎหมายแยก                                                                                                       |
| เกาหลีเหนือ คิวบา | ข้อตกลงของโฮสต์เรื่องการคว่ำบาตร ([Vercel](https://vercel.com/legal/terms))                                                                                                                                                                    |
| อิหร่าน          | ไม่ชัด: เกมต่างชาติอาจต้องมีใบอนุญาต ([บทสัมภาษณ์](https://www.zoomg.ir/game-news/270286-illegal-games-ban-bonyad/)) และข้อตกลงของโฮสต์เรื่องการคว่ำบาตร                                                                                                |
| ตุรกี            | ไม่ชัด: ตั้งแต่พฤศจิกายน 2026 แพลตฟอร์มเกมต้องจัดเรตอายุ ([สำนักงานกฎหมาย](https://cms.law/en/tur/legal-updates/tuerkiye-s-amends-internet-law-with-new-framework-for-digital-game-platforms-and-enhanced-obligations-for-social-network-providers)) |
| เกาหลีใต้        | ไม่ชัด: เกมต้องจัดเรต ยกเว้นเกมไม่หากำไรที่ทำ “ในประเทศ” ([คู่มือของรัฐ](https://www.easylaw.go.kr/CSA/template/hwp/csm/2858/1-1-1-1/parsed/content.view.html))                                                                                       |
| บราซิล          | ไม่ชัด: กฎหมายปี 2025 คุ้มครองเด็กในเกมออนไลน์ ([กฎหมาย](https://www.planalto.gov.br/ccivil_03/_Ato2023-2026/2025/Lei/L15211.htm))                                                                                                               |

</details>

### ภาพรวมของระบบ

ทุกอย่างที่ผู้ใช้คนเดียวต้องใช้ทำงานในเบราว์เซอร์ของเขา เซิร์ฟเวอร์มีไว้สองเรื่องเท่านั้น คือห้องออนไลน์กับการอ่านรูป

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  subgraph BR["เบราว์เซอร์ของผู้ใช้"]
    ENG["ตัวคำนวณตาเดิน<br/>α–β ใน Web Worker"]
    KEEP[("localStorage<br/>ภาษา ธีม กุญแจที่นั่ง")]
    SITE["ตัวเว็บ<br/>React"]
    ENG <--> SITE
    KEEP <--> SITE
  end
  subgraph VE["Vercel · เปิดเฉพาะในไทย"]
    API["API · สิงคโปร์<br/>server/"]
    WEB["Frontend<br/>client/"]
  end
  SITE <-->|"ห้อง ทุกวินาที<br/>รูป เมื่อกดอ่าน"| API
  SITE -->|"เปิดเว็บ"| WEB
  API <--> DB[("MongoDB Atlas<br/>ห้องและบันทึกเกม")]
  API -->|"รูป<br/>ไม่ถูกเก็บไว้"| GEM["Google Gemini<br/>หาตำแหน่งหมาก"]
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef data fill:#e7f4ea,stroke:#15803d,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  class SITE,ENG plain
  class WEB,API sym
  class KEEP,DB data
  class GEM neural
  style BR fill:transparent,stroke:#b8ad98
  style VE fill:transparent,stroke:#b8ad98
```

### เริ่มใช้งาน

ใช้ Node.js รุ่นที่ระบุใน `.nvmrc` (`nvm use`)

```bash
npm ci --ignore-scripts
npm run dev
```

เปิด [localhost:5173](http://localhost:5173) แค่นี้ก็เล่นบนเครื่องเดียว เล่นกับบอท และวิเคราะห์ได้แล้ว คำสั่งนี้ทำงานค้างไว้ ให้ใช้เทอร์มินัลอีกหน้าสำหรับคำสั่งอื่น

| คำสั่ง                            | ทำอะไร                                                                                                 |
| ------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run dev`                   | เปิดเว็บที่ [localhost:5173](http://localhost:5173) และเปลี่ยนตามโค้ดที่แก้                                      |
| `npm run dev:server`            | เปิด API ที่ [localhost:3000](http://localhost:3000/api/health)                                           |
| `npm run format:check`          | บอกว่าไฟล์ไหนที่ Prettier จะจัดรูปแบบต่างไป ส่วน `npm run format` จัดให้เลย                                      |
| `npm run lint`                  | ESLint พร้อมกฎการเขียนโค้ดของโปรเจกต์                                                                      |
| `npm run typecheck`             | TypeScript ของทุก workspace                                                                             |
| `npm test`                      | unit test ไฟล์อยู่ข้างโค้ดที่ทดสอบ ชื่อลงท้ายด้วย `*.test.ts`                                                     |
| `npm run build`                 | สร้างเว็บลงใน `client/dist/`                                                                             |
| `npm run bundle -w server`      | รวม API เป็นไฟล์เดียวแบบที่ Vercel ใช้                                                                       |
| `npm run test:browser`          | [เทสต์ในเบราว์เซอร์](#เทสต์ในเบราว์เซอร์)                                                                    |
| `npm run test:i18n`             | เฉพาะเทสต์ของภาษา                                                                                       |
| `npm run test:stores`           | ถามคำถามเดียวกันกับที่เก็บในหน่วยความจำ และกับ MongoDB ถ้าตั้ง `MONGODB_TEST_URI` โดยใช้ฐานแยกของตัวเองแล้วลบทิ้งเมื่อจบ |
| `npm run vision:eval -- --mock` | [การทดลองอ่านรูป](experiments/vision/README.md)ด้วยโมเดลจำลอง                                             |

`npm outdated` จะแสดง TypeScript ซึ่งตั้งใจยังไม่อัปเกรด เพราะรุ่น 7 ยังไม่มีส่วนที่ให้โปรแกรมอื่นเรียกใช้ ซึ่ง `typescript-eslint` และ `textsInCode.test.ts` ต้องใช้ ส่วน `@types/node` ใช้รุ่นตาม Node.js ใน `.nvmrc` ซึ่ง `engines` ใน `package.json` ทั้งสองไฟล์บอก Vercel ให้ใช้รุ่นเดียวกัน

#### ลองห้องออนไลน์และอ่านรูปในเครื่อง

1. เปิด API ในเทอร์มินัลหน้าที่สอง: `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server`
2. เปิดเว็บ หรือปิดแล้วเปิดใหม่: `VITE_ONLINE=true VITE_API_URL=http://localhost:3000 npm run dev`
3. [สถานะ API](http://localhost:3000/api/health) ต้องขึ้น `local`, `memory` และ `mock`
4. เข้าห้องจากสองเบราว์เซอร์ หรือจากหน้าต่างปกติกับหน้าต่างไม่ระบุตัวตน เพราะสองแท็บในเบราว์เซอร์เดียวกันใช้กุญแจที่นั่งเดียวกัน

> [!TIP]
> ห้องอยู่ในหน่วยความจำ ถ้าเปิด API ใหม่ห้องจะหาย ถ้าจะเปิดโหมดออนไลน์ไว้ตลอด ใส่ `VITE_ONLINE=true` ใน `client/.env.local`

#### วิธีเขียนโค้ดของโปรเจกต์

[`eslint.config.mjs`](eslint.config.mjs) และ [`tsconfig.base.json`](tsconfig.base.json) ตรวจเรื่องส่วนใหญ่ในนี้ให้

- ฟังก์ชันหนึ่งทำงานเดียว สั้นพอที่จะเห็นได้ในครั้งเดียว และไม่เขียนเรื่องเดิมซ้ำสองที่
- ตั้งชื่อให้รู้ว่าเป็นอะไร ชื่อตัวอักษรเดียวใช้กับตัวนับ ตำแหน่ง และสองข้างของการเปรียบเทียบเท่านั้น
- ตัวเลขและข้อความที่มีความหมายต้องมีชื่อพร้อมหน่วย เช่น `STEP_MS` และข้อเท็จจริงหนึ่งเรื่องอยู่ที่เดียว
- คอมเมนต์บอกว่าไฟล์ คลาส หรือฟังก์ชันมีไว้ทำอะไร และคนเรียกใช้ต้องรู้อะไร ไม่ใช่อธิบายทีละบรรทัด
- สิ่งที่คนอื่นไม่ต้องรู้ให้เป็น `private` ส่วนชื่อที่ขึ้นต้นด้วย `#` จะช้ากว่าในเบราว์เซอร์รุ่นเก่า
- เจอข้อผิดพลาดหนึ่งเรื่อง เพิ่มเทสต์หนึ่งข้อ

#### เทสต์ในเบราว์เซอร์

```bash
npx playwright install chromium webkit
npm run test:browser
```

คำสั่งแรกดาวน์โหลดเบราว์เซอร์สองตัว ทำครั้งเดียว และทำอีกครั้งเมื่ออัปเดต Playwright คำสั่งที่สอง build เว็บ เปิดพร้อม API ของตัวเอง (ห้องอยู่ในหน่วยความจำ และใช้โมเดลจำลองอ่านรูป) แล้วใช้งานเหมือนผู้ใช้จริงใน Chromium และ WebKit ซึ่งเป็นเอนจินของ Safari ทั้งหมดใช้เวลาครึ่งถึงหนึ่งชั่วโมงบนเครื่องเดียว เกือบทั้งหมดเป็นการตรวจหน้าตาของทุกภาษา

| ถ้าจะรันเฉพาะ               | คำสั่ง                                              |
| ------------------------- | ------------------------------------------------- |
| ทุกอย่างยกเว้นหน้าตา ราวห้านาที | `npm run test:browser -- --grep-invert look.spec` |
| หน้าตาของภาษาเดียว          | `npm run test:browser -- look --grep 'th:'`       |
| ไฟล์เดียวในเบราว์เซอร์เดียว    | `npm run test:browser -- rooms --project=webkit`  |

<details>
<summary><b>เทสต์ในเบราว์เซอร์ตรวจอะไรบ้าง</b></summary>

| เรื่อง           | ลองอะไร                                                                                                                                          |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| หน้าตา          | ทุกหน้า เกมที่กำลังเล่น และห้องออนไลน์ ครบทุกภาษาบนจอ 7 ขนาด: ข้อความไม่ถูกตัด ไม่ซ้อน ไม่ล้นจอ ปุ่มไม่ทับกัน ไม่มีบรรทัดที่ขึ้นต้นด้วยเครื่องหมายอย่างจุลภาคหรือ ๆ และอ่านออกทั้งสองธีม |
| คีย์บอร์ด         | ใช้ทุกหน้าด้วยคีย์บอร์ดอย่างเดียว: ทุกปุ่มมีชื่อ เห็นว่าเลือกอยู่ที่ไหน และไม่ถูกเมนูด้านบนบัง                                                                              |
| ธีมและฉาก       | ทุกฤดูและทุกเทศกาลในวันของมัน รวมถึงหน้าที่เปิดค้างข้ามปีใหม่                                                                                                  |
| หน้าเรียนรู้       | ตัวอย่างและโจทย์จนจบแล้วย้อนกลับ ช่องค้นหาและปุ่มช่วยเหลือของคู่มือพาไปถูกหัวข้อ                                                                                   |
| หน้าวิเคราะห์     | จัดหมาก ขอคำแนะนำให้ฝ่ายเดียวหรือสองฝ่าย ใช้ต้นไม้เกมด้วยคีย์บอร์ด และทุกวิธีที่นำรูปเข้ามาหรืออ่านรูปไม่สำเร็จ                                                           |
| เกม            | บนเครื่องเดียว กับบอท และออนไลน์สูงสุดสี่หน้าต่าง ตั้งแต่ตาแรกจนขอเล่นอีก ทั้งแบบมีคนชนะ กระดานเต็ม และหมดเวลา                                                       |
| กล้อง           | จำลองเลนส์ของมือถือและกล้องของ Mac: เลือกตัวไหน กล้องที่ไม่ได้รับอนุญาต ไม่ว่าง หรือหลุดไป และกล้องดับเมื่อเลิกใช้                                                      |
| ตอนที่มีปัญหา      | แตะรัวสองที หมุนจอ เน็ตหลุด เซิร์ฟเวอร์ปิดห้อง เว็บไม่ยอมขึ้น เบราว์เซอร์ที่ไม่เก็บข้อมูล หน้าที่ไฟล์หายระหว่างทาง และแท็บที่เปิดค้างไว้ตอนเว็บขึ้นเวอร์ชันใหม่                         |
| เบราว์เซอร์รุ่นเก่า | เปิดทุกหน้าโดยไม่มีคำสั่งที่ Safari 14 ยังไม่มี                                                                                                              |
| เวลาและเน็ต     | ขนาดที่ดาวน์โหลดในหน้าแรก ฟอนต์ของเมนูภาษา ความถี่ที่ห้องถามเซิร์ฟเวอร์ และการจัดหน้าซ้ำโดยไม่จำเป็น                                                                |

เทสต์ชุดนี้ใช้แทนมือถือจริงไม่ได้ เพราะไม่ได้ตรวจกล้องจริง รูปจริง จอ 120 Hz และจอพับ

</details>

#### การตรวจบน GitHub

[GitHub Checks](.github/workflows/checks.yml) ทำงานเมื่อพุชไปยัง `dev`, `feat/…`, `fix/…`, `refactor/…` หรือ `docs/…` และเมื่อเปิด PR เข้า `dev` มี 25 งาน ใช้เวลาราวสิบนาที

| งาน           | ทำอะไร                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| `verify`      | รูปแบบไฟล์ lint ชนิดข้อมูล unit test สร้างทั้งสองฝั่ง การทดลองอ่านรูปด้วยโมเดลจำลอง และ `npm audit` (ไม่ผ่านถ้าเจอระดับสูง) |
| `deployments` | ติดตั้งและสร้างเว็บกับเซิร์ฟเวอร์แยกจากโฟลเดอร์ของตัวเองแบบเดียวกับ Vercel จึงรู้ทันทีถ้าลืมประกาศแพ็กเกจ                      |
| `database`    | เทสต์ที่เก็บข้อมูลกับ MongoDB จริงซึ่งเปิดไว้เฉพาะตอนตรวจ                                                             |
| `browsers`    | เทสต์ในเบราว์เซอร์ แบ่งไป 21 เครื่องที่ใช้ image ของ Playwright                                                    |

- เมื่ออัปเกรด `@playwright/test` ให้เปลี่ยนเวอร์ชันของ image ในคอมมิตเดียวกัน
- ถ้าเทสต์ในเบราว์เซอร์ไม่ผ่าน ดูภาพได้ที่ **Artifacts** ในหน้าของการรันนั้น เก็บไว้ 7 วัน
- Vercel ไม่รอผลตรวจ เมื่อพุชเข้า `dev` เว็บ dev จะอัปเดตแม้เทสต์ไม่ผ่าน

#### ก่อน merge

- [ ] ลองกดย้อนกลับแล้วเลือก **เล่นต่อ** ให้ครบทั้ง 3 โหมดบนเครื่องเดียว: 2 คน กับบอท และ 3–8 คน
- [ ] สลับภาษาระหว่างค้นหาในคู่มือ และใช้คีย์บอร์ดเดินในต้นไม้เกม
- [ ] เข้าห้องจากโปรไฟล์เบราว์เซอร์แยกกัน รีโหลด ออกแล้วกลับเข้าห้อง ทั้งแบบเก็บและลบสิทธิ์ที่บันทึกไว้

### โครงโปรเจกต์ (monorepo, npm workspaces)

ลูกศรชี้จากโฟลเดอร์ไปยังโฟลเดอร์ที่ใช้มัน `ai/` และ `shared/` ไม่รู้จักหน้าเว็บหรือเครือข่าย เซิร์ฟเวอร์จึงตัดสินตาเดินด้วยโค้ดชุดเดียวกับเบราว์เซอร์

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  SH["shared/<br/>กติกา type การตัดบรรทัด"]
  AI["ai/<br/>ตัวคำนวณตาเดิน ตัวอ่านรูป"]
  CL["client/<br/>ตัวเว็บ"]
  SE["server/<br/>ห้องและรูป"]
  BT["browser-tests/<br/>ผู้ใช้ที่เป็นโค้ด"]
  SH --> CL
  SH --> AI
  SH --> SE
  AI --> CL
  AI --> SE
  CL --> BT
  SE --> BT
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  class SH plain
  class AI neural
  class CL,SE sym
  class BT person
```

<details>
<summary><b><code>shared/</code> และ <code>ai/</code></b></summary>

```
shared/
  rules.ts                    กติกา: winningLine, isValidMove
  multi.ts                    ลำดับตาและผลของเกม 3–8 คน
  room.ts, multiroom.ts       type ของ API ห้อง 2 คน และ 3–8 คน
  text.ts, lineBreaks.ts      การตัดบรรทัด: ตัวเลขอยู่ติดกับสิ่งที่นับในทุกภาษา
  check.ts, lists.ts, time.ts ตัวช่วยเล็ก ๆ: จำนวนเต็ม ตัวสุดท้าย และหน่วยเวลา
  testDice.ts, testDraw.ts,   สำหรับเทสต์: ลูกเต๋าที่สุ่มซ้ำได้ เกมที่ไม่มีใครชนะ
  testPoint.ts                และจุดบนกระดานตามชื่อ
ai/                           ดู ai/README.md
  game-playing/               การค้นสำหรับสองคน และสำหรับ 3–8 คน
  neuro-symbolic/             อ่านกระดานจากรูป: คำสั่งให้โมเดล ด่านตรวจ และการส่งเหตุผลกลับ
```

</details>

<details>
<summary><b><code>client/</code></b>: Vite, React, TypeScript</summary>

```
src/main.tsx                  เปิดเว็บในภาษาของผู้ใช้
src/App.tsx                   เมนู ส่วนท้าย และที่อยู่ของทุกหน้า
src/newVersion.ts             โหลดเว็บใหม่หนึ่งครั้งถ้าไฟล์ของหน้ามาไม่ถึง
src/pages/                    หน้าละไฟล์
src/components/               สิ่งที่หลายหน้าใช้ร่วมกัน: กระดาน นาฬิกา แผงคำแนะนำ เมนู ตัวรับรูป
src/ai-worker/                รันตัวคำนวณใน Web Worker หน้าเว็บจึงไม่ค้าง
src/local/                    เกมบนเครื่องเดียว: กติกาของตา นาฬิกา และบอท
src/online/                   ห้องออนไลน์: หน้าเข้าห้อง ที่นั่ง สถานะ และปุ่ม
  roomLink.ts                 เข้าห้องแล้วคอยถามสถานะ
  roomTransport.ts            ส่งคำขอ พร้อมเวลารอและข้อผิดพลาด
  pollPace.ts                 ห้องถามบ่อยแค่ไหน และเมื่อไรถามน้อยลงได้
  useRoomMoves.ts             การยืนยันตาเดินและคำแนะนำของห้องทั้งสองแบบ
  moveAdvice.ts               สิ่งที่บันทึกเรื่องคำแนะนำของแต่ละตา
src/analysis/                 หน้าวิเคราะห์: ตำแหน่ง เครื่องมือ คำแนะนำ และต้นไม้เกม
src/vision/                   คุมกล้อง ย่อรูป แล้วส่งไปอ่าน
src/theory/                   ตัวอย่างและแผนภาพของหน้าทฤษฎี
src/manual/                   หัวข้อและช่องค้นหาของคู่มือ
src/references/               ที่มาของคำในแต่ละภาษา
src/scenery/                  ฤดูกาลและเทศกาลของหน้าแรก และหน้าทดลองที่ /admin
src/data/                     ตำแหน่งตัวอย่างและสีหมาก
src/locales/                  ข้อความ ภาษาละโฟลเดอร์ ดู README.md ข้างใน
src/i18n/                     โหลดภาษาและฟอนต์ ใส่ค่าและพหูพจน์
src/styles/                   base/ และ studio/ ลำดับอยู่ใน styles.css และ studio.css
bundledNotices.ts             เขียนใบอนุญาตของทุกอย่างที่รวมอยู่ในเว็บ
contentSecurityPolicy.ts      เขียนว่าหน้าเว็บโหลดอะไรได้บ้าง
localeBundles.ts              รวมข้อความเป็นภาษาละสองไฟล์
```

</details>

<details>
<summary><b><code>server/</code></b>: Express, TypeScript, MongoDB</summary>

```
src/app.ts                    รวม middleware และ route ทั้งหมด
src/local.ts                  รัน API ในเครื่อง
src/game.ts, multigame.ts     สิ่งที่เกิดในห้อง 2 คน และ 3–8 คน เขียนเป็น pure function
src/roomRoutes.ts             route ของห้องทั้งสองแบบ และลองใหม่เมื่อมีคนเขียนพร้อมกัน
src/rooms.ts, multirooms.ts   ส่วนที่มีเฉพาะห้องแต่ละแบบ
src/roomResult.ts             สิ่งที่แต่ละคำสั่งรับและคืน: ห้องใหม่หรือข้อผิดพลาด
src/stale.ts                  ปฏิเสธคำสั่งที่ตั้งใจใช้กับกระดานก่อนเปลี่ยน
src/roomCodes.ts              รหัสห้องใหม่ ตัวสุดท้ายแยกห้องสองแบบออกจากกัน
src/presence.ts               ใครยังอยู่ในห้อง
src/store.ts                  ที่เก็บห้องและ log ต้องทำอะไรได้บ้าง
src/mongoStore.ts             เก็บใน MongoDB
src/memoryStore.ts            เก็บในหน่วยความจำ สำหรับเทสต์และรันในเครื่อง
src/defaultStore.ts           เลือกที่เก็บและฐานข้อมูลของการ deploy นี้
src/deployment.ts             เว็บจริง พรีวิว หรือในเครื่อง
src/log.ts, multiLog.ts       สิ่งที่จดไว้เกี่ยวกับเกม (ดูหัวข้อการเก็บ log)
src/security.ts               security header และประเทศที่เปิดเว็บ
src/rateLimits.ts             จำกัดคำขอของผู้ใช้แต่ละราย
src/tokens.ts                 กุญแจที่นั่งและค่าแฮช
src/http.ts, status.ts        ตัวช่วยของ route และรหัสสถานะ HTTP
src/vision.ts                 route อ่านรูป
src/visionModel.ts            ใครเป็นผู้อ่าน: Gemini โมเดลจำลอง หรือไม่มี
src/visionError.ts            ข้อความที่ผู้ใช้เห็นเมื่ออ่านรูปไม่สำเร็จ
src/gemini.ts                 เรียก Gemini และโมเดลถัดไปเมื่อตัวหนึ่งไม่ว่าง
src/pictures.ts               ตรวจว่าไฟล์ที่ส่งมาเป็นรูปจริง
src/regions.ts                ที่ที่เงื่อนไขของ Gemini ให้ใช้แบบเสียเงินเท่านั้น
src/requestBudget.ts          หยุดการทดลองเมื่อส่งคำขอครบจำนวน
src/testApi.ts,               สำหรับเทสต์: เรียก API เหมือนเบราว์เซอร์
src/testResults.ts            และอ่านผลที่กติกาตอบกลับมา
scripts/bundle.mjs            รวมเซิร์ฟเวอร์เป็นไฟล์เดียวสำหรับ Vercel
scripts/serve-bundle.mjs      รันไฟล์นั้นบนเครื่อง
scripts/vision-eval.ts        การทดลองอ่านรูป
api/index.js                  จุดเข้าของ Vercel
```

</details>

<details>
<summary><b><code>browser-tests/</code></b>: Playwright</summary>

```
*.spec.ts                     เรื่องละไฟล์: เกม ห้อง วิเคราะห์ รูป กล้อง หน้าตา …
support/visitor.ts            ผู้ใช้หนึ่งคน มีภาษา ขนาดจอ และเมาส์หรือนิ้ว
support/room.ts               ขั้นตอนที่เทสต์ของห้องส่วนใหญ่ใช้เริ่มต้น
support/host.ts               เว็บเซิร์ฟเวอร์ที่ตอบเหมือน Vercel และทำไฟล์หายได้
support/cameras.ts            กล้องที่ไม่มีอยู่จริง
support/look.ts               หาข้อความที่ถูกตัด ถูกทับ หรืออ่านยาก ร่วมกับ
                              layout.ts, lines.ts และ contrast.ts
support/texts.ts              ข้อความของเว็บ ใช้หาปุ่มได้ในทุกภาษา
support/serve.ts              เปิดเว็บที่ build แล้วให้เทสต์ชุดนี้ใช้
support/addresses.ts          พอร์ตของเว็บและ API ที่ใช้ทดสอบ
```

</details>

### วิธี deploy บน Vercel

เว็บนี้คือ Vercel 2 โปรเจกต์ที่สร้างจาก repo เดียวกัน โปรเจกต์แรกอย่างเดียวก็ใช้ได้ทุกอย่าง ยกเว้นการเล่นออนไลน์และการอ่านรูป

| Project  | Root Directory | คืออะไร                | จำเป็นสำหรับ              |
| -------- | -------------- | --------------------- | ----------------------- |
| Frontend | `client`       | ตัวเว็บ                 | ทุกอย่าง                  |
| Backend  | `server`       | API ของห้องและการอ่านรูป | การเล่นออนไลน์และการอ่านรูป |

ตัวอย่างใช้ `https://my-gomoku.vercel.app` เป็น frontend และ `https://my-gomoku-api.vercel.app` เป็น backend ให้ใส่ที่อยู่ของคุณแทน

> [!NOTE]
> เว็บตอบเฉพาะผู้ใช้ในประเทศไทย แม้เป็นโปรเจกต์ของคุณเอง ดู[ประเทศที่เว็บเปิด](#ประเทศที่เว็บเปิด)

#### ส่วนที่ 1: ตัวเว็บ (ไม่ต้องมีฐานข้อมูล)

1. Push repo ขึ้น GitHub
2. ใน Vercel กด **Add New → Project** แล้วเลือก repo นี้
3. ตั้ง **Root Directory** เป็น `client` และ **Framework Preset** เป็น **Vite**
4. ที่เหลือไม่ต้องแก้ ไม่ต้องใส่ตัวแปร แล้วกด **Deploy**

ตอนนี้เล่นบนเครื่องเดียวและวิเคราะห์ได้แล้ว ส่วนห้องออนไลน์และการอ่านรูปจะเปิดในส่วนที่ 2

#### ส่วนที่ 2: เปิดการเล่นออนไลน์

ทำตามลำดับนี้ ถ้าเปิดโหมดออนไลน์ก่อนมี backend ปุ่มสร้างห้องจะขึ้นมาแต่กดแล้วใช้ไม่ได้

**ขั้นที่ 1 สร้างฐานข้อมูล (MongoDB Atlas)**

1. สร้าง cluster ฟรีแบบ **M0** ตั้งชื่ออะไรก็ได้
2. สร้างผู้ใช้ฐานข้อมูลแยกตามสภาพแวดล้อม ให้เข้าถึงเฉพาะฐานของตัวเองและสร้างดัชนีได้
3. จำกัด [IP access list ของ Atlas](https://www.mongodb.com/docs/atlas/security/ip-access-list/) ให้รับเฉพาะที่อยู่ที่เชื่อถือ หรือใช้เครือข่ายส่วนตัว แล้วตรวจว่า backend ยังเชื่อมต่อได้
4. ที่ **Connect → Drivers** คัดลอก connection string (`mongodb+srv://…`) แล้วใส่รหัสผ่านจริงแทน `<db_password>`

API จะสร้างคอลเลกชันและดัชนีเองเมื่อใช้ครั้งแรก

**ขั้นที่ 2 สร้างโปรเจกต์ backend**

1. ใน Vercel กด **Add New → Project** แล้วเลือก **repo เดิม**อีกครั้ง
2. ตั้ง **Root Directory** เป็น `server` และ **Framework Preset** เป็น **Other**
3. ใส่ `MONGODB_URI` และ `CLIENT_ORIGIN` ให้ **Production** ([ตัวแปรทั้งหมด](#ตัวแปรทั้งหมด)) ปิด Gemini ไว้จนกว่าจะอ่านเงื่อนไขแล้ว
4. กด **Deploy**

**ขั้นที่ 3 ตรวจ backend**

เปิด `https://my-gomoku-api.vercel.app/api/health` ถ้าเปิดห้องแล้วและยังปิดการอ่านรูป จะขึ้นแบบนี้

```json
{
  "ok": true,
  "store": "mongodb",
  "env": "production",
  "vision": "off",
  "visionModels": []
}
```

นี่คือค่าที่ตั้งไว้ ไม่ใช่ผลทดสอบการเชื่อมต่อ แม้ขึ้น `store: mongodb` ก็อาจเชื่อมต่อไม่สำเร็จ ถ้าอยากแน่ใจให้ลองสร้างห้องแล้วกลับเข้าห้องนั้น `disabled` หมายถึงปิดห้องไว้หรือตั้งตัวแปรไม่ครบ ส่วน `memory` ใช้ตอนรันในเครื่อง

**ขั้นที่ 4 บอก frontend ว่า backend อยู่ที่ไหน**

ที่โปรเจกต์ **frontend** เข้า **Settings → Environment Variables** ตั้ง `VITE_API_URL` เป็นที่อยู่ของ backend และ `VITE_ONLINE` เป็น `true` Vercel จะเตือนว่าค่า `VITE_` มองเห็นได้จากเบราว์เซอร์ ซึ่งไม่เป็นไร เพราะตัวหนึ่งเป็นที่อยู่สาธารณะ อีกตัวเป็นแค่คำว่า `true`

**ขั้นที่ 5 Redeploy frontend**

**Deployments →** กด `⋯` ที่รายการล่าสุด **→ Redeploy** เลือก Production ถ้าข้ามขั้นนี้เว็บจะไม่เปลี่ยน เพราะค่า `VITE_` ถูกฝังลงในเว็บตอน build

#### ตัวแปรทั้งหมด

| ตัวแปร                    | โปรเจกต์  | ทำอะไร                                                                      |
| ------------------------ | -------- | --------------------------------------------------------------------------- |
| `VITE_API_URL`           | frontend | ที่อยู่ของ **backend** ใช้กับเว็บจริงและ `npm run dev`                              |
| `VITE_PREVIEW_API_URL`   | frontend | แบบเดียวกันสำหรับ Preview ของ Vercel ซึ่งใช้ตัวนี้เท่านั้น ถ้าเว้นว่างจะปิดทุกอย่างที่ต้องใช้ API |
| `VITE_ONLINE`            | frontend | `true` แสดงการเล่นออนไลน์                                                     |
| `CLIENT_ORIGIN`          | backend  | ที่อยู่ของ **frontend** ถ้ามีหลายที่คั่นด้วยจุลภาค                                      |
| `MONGODB_URI`            | backend  | connection string ของเว็บจริง (ความลับ) ใช้ฐานชื่อ `gomoku` เสมอ                  |
| `MONGODB_URI_DEV`        | backend  | connection string ของที่อื่นทั้งหมด (ความลับ) ถ้าเว้นว่างในเครื่อง ห้องจะอยู่ในหน่วยความจำ  |
| `MONGODB_DB_DEV`         | backend  | ชื่อฐานของตัวข้างบน เช่น `gomoku_dev` ถ้าไม่ตั้งจะไม่มีห้อง                             |
| `ROOMS_DISABLED`         | backend  | `true` ปิดห้อง API ของห้องจะตอบ 503                                            |
| `GEMINI_API_KEY`         | backend  | เปิดการอ่านรูป (ความลับ)                                                        |
| `GEMINI_MODELS`          | backend  | โมเดลที่จะลองตามลำดับ คั่นด้วยจุลภาค                                               |
| `GEMINI_PAID`            | backend  | `true` เฉพาะโปรเจกต์ที่จ่ายเงิน                                                  |
| `GEMINI_PREVIEW_ENABLED` | backend  | `true` ให้ Preview ใช้โมเดลจริงได้                                              |
| `VISION_MOCK`            | backend  | `true` ใช้โมเดลจำลองแทน                                                      |

[`server/.env.example`](server/.env.example) มีตัวแปรของ backend ให้คัดลอกไปเป็น `server/.env` หลังเปลี่ยนค่าให้ redeploy โปรเจกต์นั้น ฝั่ง frontend จำเป็นทุกครั้ง ส่วนฝั่ง backend ทำเพื่อให้แน่ใจว่าใช้ค่าใหม่

ปัญหาส่วนใหญ่มาจากที่อยู่สองตัว จำง่าย ๆ ว่าแต่ละโปรเจกต์เก็บที่อยู่ของ**อีกโปรเจกต์หนึ่ง**

- ขึ้นต้นด้วย `https://` และไม่มี `/` หรือ `/api` ปิดท้าย
- ใช้ที่อยู่แบบสั้นที่ไม่เปลี่ยน ดูได้ที่ **Domains** ในหน้า Overview ไม่ใช่ที่อยู่ยาวที่มีรหัสสุ่ม ซึ่งเป็นของการ deploy ครั้งเดียว

#### จากบรานช์จนถึงเว็บจริง

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  W["feat/… · fix/… · refactor/… · docs/…"] -->|push| CI["GitHub Checks<br/>25 งาน"]
  CI -->|"ผ่านแล้ว merge"| D["dev"]
  D --> DS["เว็บ dev<br/>ฐานข้อมูลทดสอบ"]
  D -->|"ปล่อยรุ่น"| MA["main"]
  MA --> LS["เว็บจริง<br/>ฐานข้อมูลจริง"]
  MA -.->|"เก็บไว้ก่อน<br/>ปล่อยรุ่น"| OLD["legacy/… และ<br/>แท็ก archive/…"]
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef data fill:#e7f4ea,stroke:#15803d,color:#26221f
  class W,OLD plain
  class CI person
  class D,MA sym
  class DS,LS data
```

- **บรานช์ที่ deploy:** เฉพาะ `main` กับ `dev` ตั้งไว้ที่ `git.deploymentEnabled` ใน `vercel.json` ทั้งสองไฟล์ เพราะแผนฟรี deploy ได้วันละ 100 ครั้งรวมทุกโปรเจกต์
- **ลำดับการปล่อยรุ่น:** ลง API ก่อนแล้วตามด้วยหน้าเว็บ จากนั้นรีเฟรชแท็บเก่า ถ้าย้อนรุ่น ให้ปิดการอ่านรูปจนกว่าทั้งสองฝั่งเป็นรุ่นที่เข้ากันได้
- **Preview** ต้องมีฐานข้อมูลและที่อยู่ของ frontend เป็นของตัวเอง และมี key ของ Gemini แยกถ้าจะอ่านรูปจริง ขาดตัวไหนส่วนนั้นจะปิด ตั้ง `VISION_MOCK=true` เพื่ออ่านรูปโดยไม่ใช้โมเดล
- **ทดลองฉาก:** `/admin` → **เครื่องมือผู้ดูแล** แสดงฤดูหรือเทศกาลใดก็ได้ในแท็บของคุณ มีเฉพาะในเครื่องและบน Preview ของ `dev` ไม่มีบนเว็บจริง
- **ก่อนเปิดสาธารณะ:** ลองเปิดทั้งสองโปรเจกต์โดยไม่ลงชื่อเข้าใช้ กำหนดว่าเก็บข้อมูลนานแค่ไหน ใครดู log ได้ ติดต่อใคร และตั้งเพดานโควตากับค่าใช้จ่าย

#### ถ้ามีปัญหา

| อาการ                                 | สาเหตุที่น่าจะเป็น                                                                                          |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| ไม่มีเมนูออนไลน์                          | ตรวจ `VITE_ONLINE=true` และที่อยู่ API ของสภาพแวดล้อมนี้ แล้ว build หน้าเว็บใหม่                                  |
| กดสร้างห้องแล้วขึ้นว่าติดต่อเซิร์ฟเวอร์ไม่ได้      | `VITE_API_URL` ผิด หรือยังไม่ได้ deploy backend                                                             |
| console ของเบราว์เซอร์ขึ้น CORS error     | `CLIENT_ORIGIN` ไม่ตรงกับที่อยู่ของ frontend ทุกตัวอักษร                                                        |
| สร้างห้องแล้วค้าง                         | ตรวจการเข้าถึง Atlas บัญชี สิทธิ์ฐานข้อมูล และการสร้างดัชนีจาก backend                                             |
| Health แสดง `store: disabled`         | ตรวจ `ROOMS_DISABLED` สภาพแวดล้อม และการตั้งค่าฐานข้อมูล                                                     |
| Preview ติดต่อ API ไม่ได้                 | ตรวจ `VITE_PREVIEW_API_URL` สิทธิ์เข้าถึงทั้งสองโปรเจกต์ และ `CLIENT_ORIGIN` ที่ API ทดสอบ                       |
| อ่านรูปไม่ได้                             | ดูสถานะที่ วิเคราะห์ → อ่านรูป แล้วลองใหม่ ตรวจที่อยู่ API ค่า `vision` และ `visionRestricted` ใน health             |
| อ่านรูปแล้วขึ้นว่าโมเดลไม่ว่างทุกตัวหรือโควตาหมด | Gemini มีคนใช้เยอะ หรือโควตาฟรีรายวันหมด รอแล้วลองใหม่ หรือเพิ่มโมเดลใน `GEMINI_MODELS`                          |
| อ่านรูปหมดเวลา                          | API ให้เวลาเรียกโมเดลรวม 50 วินาที หน้าเว็บยกเลิกคำขอเมื่อครบ 65 วินาที ตรวจเวลาที่แพลตฟอร์มกำหนดและความล่าช้าของบริการ |

<details>
<summary><b>backend ถูก build อย่างไร</b></summary>

Vercel รัน TypeScript ของเซิร์ฟเวอร์ตรง ๆ ไม่ได้ เพราะโค้ด import ไฟล์ `.ts` และโฟลเดอร์ `shared/` กับ `ai/` `vercel-build` ([`server/scripts/bundle.mjs`](server/scripts/bundle.mjs)) จึงรวมเซิร์ฟเวอร์เป็นไฟล์เดียว `server/dist/app.cjs` ก่อน แล้ว [`server/api/index.js`](server/api/index.js) โหลดไฟล์นั้น ส่วน [`server/vercel.json`](server/vercel.json) ให้ฟังก์ชันรันที่สิงคโปร์ (`sin1`) ใกล้ฐานข้อมูล ถ้า cluster ของคุณอยู่ที่อื่น ให้แก้ region

ถ้าอยากรันไฟล์นั้นในเครื่อง: `cd server && npm run bundle && npm start` ที่ [localhost:3001](http://localhost:3001/api/health)

</details>

### ความปลอดภัย

เว็บนี้ไม่มีบัญชีผู้ใช้และไม่มีรหัสผ่าน สิ่งที่ต้องป้องกันคือใครถือที่นั่งไหน ฐานข้อมูล และโควตาการอ่านรูป ตรวจตาม OWASP Top 10 และ ASVS กับรายการของ DVWA (brute force, injection, CSRF, file inclusion และ upload, session ID ที่เดาได้, XSS, การเข้ารหัสที่อ่อน) และมีเทสต์ที่ยิงคำขอสุ่มใส่ API กับทำให้ฐานข้อมูล log และโมเดลล้มเหลว

- **ที่นั่ง:** เปิดด้วยกุญแจสุ่มขนาด 128 บิต ฐานข้อมูลเก็บเฉพาะค่า SHA-256 และเทียบด้วยเวลาคงที่ ถ้าฐานข้อมูลรั่วก็เอาไปนั่งแทนใครไม่ได้
- **การเข้าถึง:** กุญแจส่งในส่วนหัว `Authorization` ไม่ใช้คุกกี้ เว็บอื่นจึงใช้แทนไม่ได้ และ CORS รับเฉพาะตัวเว็บเอง สคริปต์จากต้นทางเดียวกันอ่านกุญแจใน `localStorage` ได้ ([OWASP เรื่องนี้](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage)) เว็บจึงไม่รันสคริปต์อื่นนอกจากของตัวเอง
- **ข้อมูลขาเข้า:** รหัสห้องต้องเป็นตัวอักษรของรหัสห้อง 5 ตัว จุดต้องเป็นจำนวนเต็มบนกระดาน ตัวเลือกต้องเป็นค่าที่อนุญาต และข้อมูลคำแนะนำถูกสร้างใหม่ทีละฟิลด์ คำสั่งฐานข้อมูลสร้างจากค่าที่ตรวจแล้วเท่านั้น จึงไม่มี NoSQL injection คำขอจำกัด 10 KB ส่วนรูป 8 MB และต้องขึ้นต้นเหมือนไฟล์ PNG, JPEG หรือ WebP จริง
- **ข้อมูลขาออก:** React escape ข้อความทั้งหมด เว็บไม่แทรก HTML ไม่รันโค้ดจากข้อความ และไม่เรียกคำสั่ง shell เมื่อมีอะไรผิดพลาด ผู้ใช้เห็นข้อความทั่วไป และ log ของเซิร์ฟเวอร์มีแค่สถานะ ไม่มีรูป กุญแจ หรือที่อยู่ฐานข้อมูล
- **Header:** API ส่ง `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `no-store`, HSTS และ CSP ที่ไม่อนุญาตอะไรเลย ตัวเว็บมี Content Security Policy (สคริปต์ของเว็บเองเท่านั้น ส่งข้อมูลได้เฉพาะเว็บนี้และ API) และ `client/vercel.json` เพิ่มการกันฝังเว็บใน frame, `Permissions-Policy` (กล้องใช้ได้เฉพาะเว็บนี้), `Cross-Origin-Opener-Policy` และ HSTS
- **เมื่อบางอย่างล่ม:** API ลองเชื่อมฐานข้อมูลใหม่ในคำขอถัดไป คำขอของห้องรอ 4 วินาทีเมื่ออ่านสถานะ และ 10 วินาทีเมื่อทำรายการ การอ่านสถานะลองใหม่เอง ส่วนรายการที่ไม่สำเร็จจะขึ้นข้อความ ถ้าไม่มีห้อง API ตอบ 503 โดยการอ่านรูปยังใช้ได้
- **แพ็กเกจ:** ติดตั้งจาก lockfile และดู `npm audit` กับรุ่นของ Node.js ก่อนปล่อยแต่ละรุ่น การตรวจบน GitHub ไม่ผ่านเมื่อเจอประกาศระดับสูงหรือวิกฤต
- **ความลับ** อยู่ใน `server/.env` ซึ่งไม่เคยคอมมิต และในตัวแปรของ Vercel ถ้าค่าใดเคยถูกแสดงที่อื่น ให้เปลี่ยนใน MongoDB Atlas หรือ Google AI Studio แล้วอัปเดตใน Vercel

จำนวนคำขอที่ผู้ใช้แต่ละรายส่งได้ ([`rateLimits.ts`](server/src/rateLimits.ts))

| อะไร            | จำกัด                                                   |
| --------------- | ------------------------------------------------------ |
| คำขอใด ๆ ถึง API | 20,000 ครั้งต่อนาที (กันการถล่ม: ราว 300 อุปกรณ์ที่ดึงข้อมูลพร้อมกัน) |
| ค้นรหัสห้องที่ไม่มีอยู่  | 120 ครั้งต่อนาที จากนั้นถูกปฏิเสธก่อนอ่านฐานข้อมูล                 |
| สร้างห้อง         | 300 ครั้งทุก 10 นาที                                       |
| อ่านรูป           | 20 ครั้งทุก 10 นาที                                        |

ระบบแยกผู้ใช้ด้วยค่าแฮชของ IP (IPv6 ใช้เครือข่าย /64) ซึ่งอยู่ในหน่วยความจำเท่านั้น คนในเครือข่ายเดียวกันใช้โควตาร่วมกัน และแต่ละอินสแตนซ์นับแยก จึงควรตั้งเพดานกับผู้ให้บริการด้วย

<details>
<summary><b>รับคนพร้อมกันได้เท่าไร</b></summary>

วัดเมื่อธันวาคม 2026 ด้วยผู้ใช้จำลอง 100 ถึง 3,000 คน บนโน้ตบุ๊กและฐานข้อมูลจำลอง: API ตอบคน 3,000 คนใน 500 ห้องได้โดยไม่มีข้อผิดพลาด 99% ของคำขอตอบภายใน 30 ms ตัวที่จำกัดคือโฮสติ้ง

- คนที่กำลังเล่นหนึ่งคนทำให้เกิดคำขอราว 1.1 ครั้งและใช้ฐานข้อมูลราว 1.6 ครั้งต่อวินาที หน้าที่ซ่อนหรือเปิดทิ้งไว้ใช้คำขอหนึ่งในสามและฐานข้อมูลราวครึ่งหนึ่ง
- cluster ฟรีของ Atlas ถูกหน่วงเมื่อเกิน [100 ครั้งต่อวินาที](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) จึงรับคนในห้องพร้อมกันได้ราว 60 คน รวมผู้ชม
- [การเรียกฟังก์ชันหนึ่งล้านครั้งต่อเดือน](https://vercel.com/docs/functions/usage-and-pricing) ของแพ็กเกจฟรีของ Vercel พอสำหรับคนหนึ่งคนอยู่ในห้องราว 250 ชั่วโมง
- เกมบนเครื่องเดียวและหน้าวิเคราะห์ไม่ใช้เซิร์ฟเวอร์

</details>

### การเก็บ log

API จดเกมออนไลน์ไว้เพื่อดูว่าคนเล่นอย่างไรและใช้คำแนะนำอย่างไร เกมบนเครื่องเดียวและรูปไม่ถูกเก็บ

| Collection            | หนึ่งเอกสารต่อ                          | ถูกลบเมื่อ              |
| --------------------- | ------------------------------------ | -------------------- |
| `events`              | หนึ่งเหตุการณ์ เรียงตามเวลา               | ไม่ลบ                 |
| `gamesV2`             | เกมที่จบแล้ว แยกด้วย `roomId` และ `game` | ไม่ลบ                 |
| `games`               | เกมที่จบแล้วของห้องรุ่นเก่าที่ไม่มี `roomId`    | ไม่ลบ                 |
| `rooms`, `multirooms` | ห้องที่ยังเปิดอยู่ พร้อมค่าแฮชของกุญแจที่นั่ง      | 24 ชั่วโมงหลังอัปเดตล่าสุด |

เหตุการณ์และสรุปเกมมีห้อง ตาเดิน เวลา และการใช้คำแนะนำ แต่ไม่มีกุญแจที่นั่งหรือที่อยู่ IP ระบบเขียนหลังบันทึกห้องแล้ว และถ้าเขียนไม่สำเร็จเกมก็เดินต่อ ข้อมูลจึงอาจไม่ครบ ใช้ `roomId` แยกห้องที่เคยใช้รหัสสั้นเดียวกัน

> [!IMPORTANT]
> ก่อนเปิดเว็บของคุณเองให้สาธารณะใช้ ให้กำหนดว่าใครดูข้อมูลนี้ได้ เก็บนานแค่ไหน ลบอย่างไร และติดต่อใครได้ และดู log ของโฮสต์ด้วย

<details>
<summary><b>ประเภทของเหตุการณ์</b></summary>

| `type`            | เกิดเมื่อ                                                   | `color`                        | ฟิลด์เพิ่ม                                                             |
| ----------------- | -------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `create`          | สร้างห้อง                                                  | สีของผู้สร้าง                      | `minutes`, `first` (`me` / `opponent` / `random`)                  |
| `join`            | ผู้เล่นรับที่นั่งที่ว่าง                                            | ผู้เล่นที่เข้าห้อง                    |                                                                    |
| `move`            | วางหมาก (ทุกตา ไม่มีข้อยกเว้น)                                | ผู้วาง                           | `ply`, `cell`, `label`, `thinkMs`, `clock`, `advice`, `adviceBest` |
| `undo_request`    | ขอย้อนตาล่าสุดของตัวเอง                                      | ผู้ขอ                            | `ply`                                                              |
| `undo_accept`     | อีกฝ่ายยอมรับ เกมย้อนหนึ่งตา                                   | ผู้ตอบ                           | `ply` (ก่อนย้อน)                                                     |
| `undo_decline`    | อีกฝ่ายปฏิเสธ                                               | ผู้ตอบ                           | `ply`                                                              |
| `undo_cancel`     | ผู้ขอยกเลิกคำขอเอง                                          | ผู้ขอ                            | `ply`                                                              |
| `pause_request`   | ขอเวลานอก                                                | ผู้ขอ                            | `ply`, `seconds`                                                   |
| `pause_accept`    | อีกฝ่ายตกลง นาฬิกาหยุดเป็นเวลา `seconds` วินาที                 | ผู้ตอบ                           | `ply`, `seconds`                                                   |
| `pause_decline`   | อีกฝ่ายปฏิเสธ                                               | ผู้ตอบ                           | `ply`, `seconds`                                                   |
| `pause_cancel`    | ผู้ขอยกเลิกคำขอเอง                                          | ผู้ขอ                            | `ply`, `seconds`                                                   |
| `resign`          | ยอมแพ้                                                    | ผู้ยอมแพ้                         | `ply`                                                              |
| `timeout`         | เซิร์ฟเวอร์พบว่านาฬิกาหมด                                     | ฝ่ายที่หมดเวลา                    | `ply`                                                              |
| `rematch_request` | คนแรกขอเล่นอีกครั้ง                                          | ผู้ขอ                            | `ply`                                                              |
| `rematch_start`   | คนที่สองตอบรับ สลับสีหมาก                                     | ผู้ตอบรับ                         | `game` เป็นเลขเกมใหม่แล้ว                                             |
| `finish`          | เกมจบ ไม่ว่าด้วยเหตุใด                                       | `null` (เซิร์ฟเวอร์เป็นผู้บันทึก)      | `ply`, `winner`, `reason`, `clock`                                 |
| `start`           | เกมแรกเริ่มหลังผู้เล่นยืนยันครบ                                  | ผู้กดพร้อมคนสุดท้าย ผู้เริ่ม หรือ `null` | `ply`                                                              |
| `leave`           | ผู้เล่นออกจากเกม 3–8 คน                                     | คนที่ออก                         | `ply`                                                              |
| `skip`            | ข้ามตาเพราะผู้ที่ถึงตาออฟไลน์ครบ 30 วินาที และตานั้นรอมาแล้ว 15 วินาที | คนที่ถูกข้าม                       | `ply`                                                              |
| `new_game`        | ผู้เล่นห้อง 3–8 คนยืนยันเล่นเกมถัดไปครบ                          | ผู้ที่ยืนยันคนสุดท้าย                  | `game` เป็นหมายเลขเกมใหม่แล้ว                                         |

เหตุการณ์จากห้อง 3–8 คนมี `mode: 'multi'` และ `players` เพิ่มเข้ามา เมื่อผู้เล่นเป็นคนทำรายการ `color` คือเลขที่นั่ง (1–8) เฉพาะห้อง 2 คนเท่านั้นที่บันทึก `first` ตอน `create` และ `clock` ตอน `finish` ส่วนห้อง 3–8 คนที่จับเวลาจะบันทึก `clock` ตอน `move` และ `timeout` ถ้าไม่จับเวลาอาจไม่มีฟิลด์นี้

สำหรับ `start` ในห้อง 2 คน `color` คือสีของผู้ที่กดพร้อมคนสุดท้าย ส่วนห้อง 3–8 คนจะเป็น `null` ถ้าเกมเริ่มอัตโนมัติ หรือเป็นเลขที่นั่งของผู้ที่กดเริ่มก่อนห้องเต็ม ระบบเก็บสถานะความพร้อมไว้ในห้องโดยไม่บันทึกการกดแต่ละครั้งลงในประวัติ

</details>

<details>
<summary><b>ฟิลด์ที่มีในทุกเหตุการณ์</b></summary>

| ฟิลด์      | ความหมาย                                                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `type`   | ประเภทตามตารางข้างบน                                                                                                                   |
| `code`   | รหัสห้องแบบสั้น อาจนำกลับมาใช้หลังห้องหมดอายุ                                                                                                  |
| `roomId` | รหัสสุ่มที่กำหนดเมื่อสร้างห้องใหม่ ข้อมูลเก่าไม่มีฟิลด์นี้                                                                                               |
| `game`   | เกมที่เท่าไรในห้อง เริ่มที่ 1 และเพิ่มขึ้นทุกครั้งที่เล่นอีกครั้ง                                                                                          |
| `at`     | เวลาที่เกิด เป็นเวลาสากล UTC (เวลาไทยคือ UTC+7)                                                                                            |
| `color`  | `1` = ดำ, `2` = ขาว, `null` = เซิร์ฟเวอร์                                                                                                |
| `env`    | บันทึกจากที่ไหน: `production` (เว็บจริง), `preview` (Preview ของบรานช์), `development` หรือ `local` ข้อมูลที่บันทึกก่อนมีฟิลด์นี้จะไม่มี ซึ่งมาจากเว็บจริงทั้งหมด |

</details>

<details>
<summary><b>ฟิลด์ของเหตุการณ์ <code>move</code></b></summary>

| ฟิลด์              | ความหมาย                                                                      |
| ---------------- | ----------------------------------------------------------------------------- |
| `ply`            | จำนวนหมากบนกระดานหลังตานี้ (1 = หมากตัวแรก)                                       |
| `cell`           | ตำแหน่งเป็นเลข 0–224: `แถว × 15 + คอลัมน์` นับจากมุมซ้ายบน                           |
| `label`          | ตำแหน่งเดียวกันเป็นชื่อช่อง: คอลัมน์ `A`–`O` แถว `1`–`15` นับจากล่าง (`H8` คือกลางกระดาน) |
| `thinkMs`        | เวลาตั้งแต่เริ่มตาของผู้เล่นจนวาง หน่วยมิลลิวินาที วัดโดยเซิร์ฟเวอร์                           |
| `clock`          | เวลาที่เหลือ (มิลลิวินาที) ห้อง 2 คนใช้ `[ดำ, ขาว]` ห้อง 3–8 คนใช้ `clock[seat]` เริ่มที่ 1  |
| `advice.on`      | เปิด “แสดงคำแนะนำตาต่อไป” อยู่หรือไม่                                               |
| `advice.timeMs`  | เวลาคิดที่เลือกอยู่ ณ ตอนวาง (ค่าล่าสุด)                                               |
| `advice.rank`    | อันดับของช่องที่วางในรายการแนะนำบนจอ (1 = อันดับแรก) เป็น `null` ถ้าไม่อยู่ในรายการ       |
| `advice.shown`   | จำนวนตาที่แนะนำบนจอ ถ้าเป็น `0` แปลว่าวางก่อนที่คำแนะนำจะขึ้น                           |
| `advice.depth`   | ความลึกของการค้นที่ให้คำแนะนำชุดนั้น                                                  |
| `advice.best`    | ตาที่แนะนำอันดับแรก เป็นเลขช่อง                                                     |
| `advice.score`   | คะแนนของตาอันดับแรก (ตั้งแต่ 40000 ขึ้นไปแปลว่าเจอแนวบังคับ)                            |
| `advice.changes` | จำนวนครั้งที่เปลี่ยนเวลาคิด นับจากตาก่อนหน้าของผู้เล่นคนนั้น                                 |
| `advice.stops`   | จำนวนครั้งที่กด “หยุดคิด” นับจากตาก่อนหน้าของผู้เล่นคนนั้น                                  |
| `advice.done`    | ตอนวางหมาก การคิดรอบล่าสุดครบเวลาแล้วหรือยัง                                        |
| `adviceBest`     | `advice.best` ในรูปชื่อช่อง เช่น `H9`                                              |

เมื่อปิดคำแนะนำ `advice.on` เป็น `false` และฟิลด์อื่นของ `advice` เป็น `null` ทั้งหมด

</details>

<details>
<summary><b>เอกสารใน <code>gamesV2</code></b></summary>

| ฟิลด์                                  | ความหมาย                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `roomId`, `game`, `code`             | รหัสประจำห้องและลำดับเกม พร้อมรหัสสั้นที่อาจใช้ซ้ำ                                                                 |
| `minutes`                            | เวลาคิดต่อคน `0` = ไม่จับเวลา                                                                               |
| `moves`, `labels`                    | ลำดับตาเดินสุดท้าย เป็นเลขช่องและเป็นชื่อช่อง ไม่รวมตาที่ถูกย้อน                                                       |
| `plies`                              | จำนวนตา                                                                                                 |
| `winner`                             | `1` = ดำ, `2` = ขาว, `0` = เสมอ                                                                         |
| `reason`                             | `five` เรียงห้า, `draw` เสมอ, `resign` ยอมแพ้ หรือ `time` หมดเวลา ในเกม 3–8 คนใช้ `last` เมื่อคู่แข่งคนสุดท้ายถอนตัว |
| `mode`, `players`, `by`              | เฉพาะเกม 3–8 คน: `'multi'` จำนวนผู้เล่น และที่นั่งของผู้วางหมากแต่ละตา (`winner` จึงเป็นเลขที่นั่ง 1–8)                 |
| `startedAt`, `endedAt`, `durationMs` | เวลาเริ่ม เวลาจบ และความยาวของเกม                                                                         |

</details>

<details>
<summary><b>ตัวอย่างเกมหนึ่งเกม</b></summary>

เกมนี้บันทึกไว้ก่อนจะมีเหตุการณ์ `start` และฟิลด์ `roomId` กับ `env` เกมใหม่มีครบทั้งสามอย่าง

```json
{"type":"create","code":"JARZ5","game":1,"at":"2026-11-13T18:19:52.268Z","color":1,"minutes":5,"first":"me"}
{"type":"join","code":"JARZ5","game":1,"at":"2026-11-13T18:19:54.704Z","color":2}
{"type":"move","code":"JARZ5","game":1,"at":"2026-11-13T18:19:56.539Z","color":1,"ply":1,"cell":112,"label":"H8","thinkMs":1835,"clock":[298165,300000],"advice":{"on":false,"timeMs":null,"rank":null,"shown":null,"depth":null,"best":null,"score":null,"changes":null,"stops":null,"done":null},"adviceBest":null}
{"type":"move","code":"JARZ5","game":1,"at":"2026-11-13T18:20:07.622Z","color":1,"ply":5,"cell":96,"label":"G9","thinkMs":5566,"clock":[288589,298493],"advice":{"on":true,"timeMs":30000,"rank":3,"shown":14,"depth":8,"best":97,"score":247,"changes":2,"stops":1,"done":false},"adviceBest":"H9"}
{"type":"resign","code":"JARZ5","game":1,"at":"2026-11-13T18:20:42.000Z","color":1,"ply":7}
{"type":"finish","code":"JARZ5","game":1,"at":"2026-11-13T18:20:42.000Z","color":null,"ply":7,"winner":2,"reason":"resign","clock":[283044,269660]}
```

บรรทัดที่ 4 อ่านได้ว่า ดำวางหมากตัวที่ 5 ที่ G9 หลังคิด 5.6 วินาที เปิดคำแนะนำไว้และเลือกเวลาคิด 30 วินาที ก่อนหน้านั้นเปลี่ยนเวลาคิด 2 ครั้งและกดหยุดคิด 1 ครั้ง ผู้เล่นวางก่อนที่การค้นจะเสร็จ และเลือกตาแนะนำอันดับ 3 ขณะที่อันดับแรกคือ H9

</details>

<details>
<summary><b>สิ่งที่ควรรู้ก่อนวิเคราะห์</b></summary>

- **ข้อมูล `advice` ส่งมาจากเบราว์เซอร์** เซิร์ฟเวอร์เก็บเฉพาะค่าที่รูปแบบถูกต้อง แต่ตรวจไม่ได้ว่าเป็นความจริง ส่วนค่าอื่นทั้งหมด (`thinkMs`, `clock`, ตาเดิน, ผลเกม) เซิร์ฟเวอร์เป็นผู้ตัดสิน
- **`rank: null` มีสองสาเหตุ:** ผู้เล่นไม่ทำตามรายการ หรือวางก่อนที่รายการจะขึ้น ใช้ `advice.shown` แยกได้
- **`advice.done` เป็น `true` ได้ก่อนครบเวลา** เมื่อการค้นจบเร็วเพราะเจอผลบังคับหรือถึงความลึกสูงสุด
- **การย้อนตาแก้เกม แต่ไม่แก้ log** เหตุการณ์ `move` ของตาที่ถูกย้อนยังอยู่ใน `events` มีเพียง `gamesV2.moves` ที่แสดงเกมสุดท้าย
- **คำขอเวลานอกที่ไม่มี `pause_accept`, `pause_decline` หรือ `pause_cancel` ตามมา คือคำขอที่หมดอายุโดยไม่มีคนตอบ** (5 วินาที) การหมดอายุไม่มีเหตุการณ์ของตัวเอง
- **`thinkMs` ของตาที่เดินหลังเวลานอก นับเฉพาะเวลาหลังเกมเดินต่อ** ไม่รวมเวลาที่คิดไปก่อนหน้า
- ใช้ `finish` นับเกมจบที่บันทึกได้ ตรวจข้อมูลที่อาจตกหล่นเมื่อเทียบกับสรุปเกม
- **คำแนะนำเป็นของแต่ละคน** ผู้เล่นแต่ละฝ่ายเปิดปิดเอง ใช้ `color` กรองเพื่อดูทีละฝ่าย
- วัดพื้นที่ที่ใช้จริงรวมดัชนีและบันทึก ขนาดขึ้นกับความยาวเกมและการใช้คำแนะนำ

</details>

<details>
<summary><b>คำสั่งค้นข้อมูลสำหรับเริ่มต้น</b></summary>

กรอง `env: 'production'` เมื่อต้องการเฉพาะเว็บจริง และตรวจที่มาของรายการที่ไม่มี `env` ก่อนนำมารวม

รายการจากห้อง 3–8 คนมี `mode: 'multi'` ส่วนห้อง 2 คนไม่มี `mode` ตัวอย่างข้างล่างดูเฉพาะเกม 2 คน (`mode: { $exists: false }`) ถ้าจะดูเกม 3–8 คนให้ใช้ `mode: 'multi'` ซึ่ง `color` และ `winner` เป็นเลขที่นั่ง 1–8

เลือกฐานข้อมูลที่ต้องการใน Atlas หรือ `mongosh` ตัวอย่างใช้ `events` และ `gamesV2`

```js
// เปิดคำแนะนำบ่อยแค่ไหน
db.events.aggregate([
  { $match: { type: 'move', mode: { $exists: false } } },
  { $group: { _id: '$advice.on', moves: { $sum: 1 } } },
]);

// ตอนเปิดคำแนะนำ ผู้เล่นเลือกอันดับไหน
db.events.aggregate([
  { $match: { type: 'move', 'advice.on': true, mode: { $exists: false } } },
  { $group: { _id: '$advice.rank', moves: { $sum: 1 } } },
  { $sort: { _id: 1 } },
]);

// แยกตามเวลาคิด: เดินตามอันดับแรกบ่อยแค่ไหน และรอจนคิดเสร็จบ่อยแค่ไหน
db.events.aggregate([
  { $match: { type: 'move', 'advice.on': true, mode: { $exists: false } } },
  {
    $group: {
      _id: '$advice.timeMs',
      moves: { $sum: 1 },
      followedTop: { $sum: { $cond: [{ $eq: ['$advice.rank', 1] }, 1, 0] } },
      waited: { $sum: { $cond: ['$advice.done', 1, 0] } },
      avgThinkMs: { $avg: '$thinkMs' },
    },
  },
  { $sort: { _id: 1 } },
]);

// ใครชนะ และเกมจบอย่างไร
db.gamesV2.aggregate([
  { $match: { mode: { $exists: false } } },
  { $group: { _id: { winner: '$winner', reason: '$reason' }, games: { $sum: 1 } } },
]);

// ดูเกมหนึ่งเกมทีละเหตุการณ์
db.events.find({ code: 'JARZ5', game: 1 }).sort({ at: 1 });
```

ส่งออกเฉพาะข้อมูลที่ต้องใช้ จำกัดคนที่เปิดไฟล์ได้ และลบเมื่อครบเวลาที่กำหนดไว้

</details>

### API

ทุกอย่างที่ผู้เล่นทำต้องแนบกุญแจที่นั่งในส่วนหัว `Authorization: Bearer <token>` หนึ่งตาเดินเกิดขึ้นตามนี้

```mermaid
%%{init: {'sequence': {'mirrorActors': false, 'diagramMarginY': 85}}}%%
sequenceDiagram
  autonumber
  participant B as ผู้เล่น B
  participant A as ผู้เล่น A
  participant S as API
  participant M as MongoDB
  A->>S: POST /api/rooms/K7P2Q/move { cell, version }
  S->>M: อ่านห้อง
  Note over S: ที่นั่ง ตาใคร นาฬิกา และกติกา
  S->>M: เขียน ถ้ายังไม่มีใครเขียนก่อน
  opt มีคนเขียนก่อน
    S->>M: อ่านใหม่แล้วตัดสินใหม่
  end
  S->>M: จดตาเดินลง log
  S-->>A: ห้องล่าสุด
  loop ราววินาทีละครั้ง
    B->>S: GET /api/rooms/K7P2Q
    S-->>B: ห้องที่มีตาเดินนี้แล้ว
  end
```

**ห้อง 2 คน** (`/api/rooms`)

| Method | Path             | ทำอะไร                                                           |
| ------ | ---------------- | ---------------------------------------------------------------- |
| POST   | `/`              | สร้างห้อง: `{ first, minutes }` → `{ code, token, color }`         |
| POST   | `/:code/join`    | รับที่นั่งที่ว่าง → `{ token, color }` หรือเป็นผู้ชม → `{ spectator: true }` |
| GET    | `/:code`         | สถานะห้อง การถามนับว่ายังออนไลน์อยู่ด้วย                                 |
| POST   | `/:code/ready`   | `{ ready, game }`: ยืนยันเกมแรกหรือถอนคำยืนยัน รวมถึงถอนคำขอเล่นอีกครั้ง   |
| POST   | `/:code/move`    | วางหมาก: `{ cell, advice? }`                                     |
| POST   | `/:code/undo`    | `{ action }`: `request`, `accept`, `decline` หรือ `cancel`        |
| POST   | `/:code/pause`   | เวลานอก: `{ action, seconds }` ใช้ action ชุดเดียวกัน                |
| POST   | `/:code/resign`  | ยอมแพ้                                                            |
| POST   | `/:code/rematch` | ขอเล่นอีกครั้ง หรือตอบตกลง                                            |

**ห้อง 3–8 คน** (`/api/multi`)

| Method | Path              | ทำอะไร                                                                                   |
| ------ | ----------------- | ---------------------------------------------------------------------------------------- |
| POST   | `/`               | สร้างห้อง: `{ players, minutes? }` → `{ code, token, seat }`                               |
| POST   | `/:code/join`     | รับที่นั่งว่างถัดไป → `{ token, seat }` หรือดูห้องที่เต็มหรือเริ่มแล้ว → `{ spectator: true }`            |
| GET    | `/:code`          | สถานะห้อง การถามนับว่ายังออนไลน์อยู่ด้วย                                                         |
| POST   | `/:code/ready`    | `{ ready, game }`: ยืนยันเกมแรกหรือเกมถัดไป หรือถอนคำยืนยัน                                     |
| POST   | `/:code/start`    | เริ่มก่อนห้องเต็มเมื่อมีอย่างน้อย 3 คนและพร้อมทุกคน เป็นสิทธิ์ของที่นั่ง 1 ถ้าหายไปครบ 30 วินาที คนที่นั่งอยู่ทำแทนได้ |
| POST   | `/:code/move`     | วางหมาก: `{ cell, advice? }`                                                             |
| POST   | `/:code/leave`    | ถอนตัวจากเกมนี้                                                                             |
| POST   | `/:code/new-game` | ยืนยันเกมถัดไปหลังเกมนี้จบ เริ่มเมื่อทุกคนยืนยันครบ                                                   |

**อย่างอื่น**

| Method | Path               | ทำอะไร                                                                                                                                                            |
| ------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/vision/read` | `{ image, previous?, expectedMode }`: data URL กระดานที่อ่านได้รอบก่อน และ `mock` หรือ `gemini` ตามที่บอกผู้ใช้ไว้ ได้ 409 ถ้าโหมดเปลี่ยนไปแล้ว 451 ในที่ที่ไม่อนุญาต และ 504 เมื่อหมดเวลา |
| GET    | `/api/health`      | ค่าที่ตั้งไว้: `env`, `store`, `vision`, `visionModels` และ `visionRestricted` ในที่ที่ไม่อ่านรูป ไม่ได้ทดสอบฐานข้อมูลหรือโมเดล                                                     |

- **`minutes`** คือ `0` (ไม่จับเวลา), `3`, `5` หรือ `10` นาทีต่อคน ถ้าไม่ส่ง ห้อง 2 คนจะได้คนละ 5 นาที ส่วนห้อง 3–8 คนไม่จับเวลา
- **`ready`** บอกว่าใครยืนยันแล้ว เป็นเลขสี (1 ดำ 2 ขาว) หรือเลขที่นั่ง ส่วน **`joined`** ของห้อง 2 คนคือ `[ดำ, ขาว]` ของห้องอื่นคือ `joined[seat]` เริ่มที่ 1
- **`game`** คือ `room.game` ระหว่างรอเกมแรก และ `room.game + 1` สำหรับเกมถัดไป ห้อง 2 คนขอเล่นอีกครั้งที่ `/rematch` และถอนคำขอของตัวเองด้วย `ready: false` ที่ `/ready`
- **`version`** แนบไปกับทุกคำสั่งได้ คือ `version` ของห้องที่อยู่บนจอตอนกด ถ้าเกม ตา หรือคำขอเปลี่ยนไปแล้ว จะได้ 409 พร้อมห้องล่าสุด แทนที่จะไปทำกับสิ่งอื่น เวลาของคำขอนับตั้งแต่มาถึงครั้งแรก

### ที่มาของเนื้อหา

ทฤษฎีอ้างอิงจากสไลด์ Game playing (บทที่ 6) ประกอบตำรา _Artificial Intelligence: A Modern Approach_ ของ Russell & Norvig ฉบับที่ 2 (ชุดสไลด์ที่วิชาลิงก์ไว้ ในฉบับที่ 4 ปัจจุบันเนื้อหาเดียวกันอยู่บทที่ 5 Adversarial Search and Games) ส่วนการอ่านกระดานจากรูปใช้โครงของ lab Neuro-Symbolic ในวิชา (LLM + Z3) ตามแนว Logic-LM (Pan et al., 2023) และคำนวณ homography ตาม Hartley & Zisserman (2004) รายละเอียดอยู่ในหน้า `/references` เว็บนี้ทำเพื่อการศึกษา ไม่ใช่เชิงพาณิชย์
