# Gomoku · หมากห้าตัว

[Play online / เล่นบนเว็บ](https://gomoku-five-in-a-row-karnhh.vercel.app/) · [English](#english) · [ภาษาไทย](#ภาษาไทย)

---

## English

Play Gomoku with friends or a bot on a 15×15 board. Use Analyze for move suggestions or to import a position from a picture. The site comes in [100 languages](#languages), has light and dark themes, and the scenery on its home page changes with the seasons and festivals.

**Use the site:** [Pages](#pages) · [Rules](#rules) · [Play against the bot](#play-against-the-bot) · [Online mode](#online-mode) · [3–8 players](#38-players) · [Reading a picture](#reading-a-board-from-a-picture-neuro-symbolic) · [Controls](#screens-and-input) · [Languages](#languages)

**Work on it:** [Run locally](#getting-started) · [Project layout](#project-layout-monorepo-npm-workspaces) · [Deploy](#deploying-to-vercel) · [Security](#security) · [Logging](#logging) · [API](#api) · [Sources](#sources)

### Pages

| Page                          | What you can do                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------- |
| `/`                           | Watch a short example game and start playing.                                   |
| `/play`                       | Play on one device, open the two-player online lobby, or choose **Vs. bot**.    |
| `/multi`                      | Play with 3–8 people on one device or online, with an optional clock.           |
| `/analyze`                    | Set up or import a position, see suggested moves, or explore the game tree.     |
| `/theory`                     | Learn how the move engine and picture reader work through interactive examples. |
| `/patterns`                   | Explore common moves and threats, such as open fours and open threes.           |
| `/manual`                     | Read the user guide.                                                            |
| `/references`                 | See sources and third-party notices.                                            |
| `/room/:code`, `/multi/:code` | Join a two-player or 3–8 player room. Online rooms need the backend.            |

### Rules

- In two-player games, Black goes first. Place stones on the intersections of the 15×15 grid.
- Make a line of five or more of your stones horizontally, vertically, or diagonally to win.
- If nobody wins before the board fills up, the game is a draw.

### Play against the bot

Choose **Play → Vs. bot**, then select one of five difficulty levels. The default is **Medium**. The bot chooses from up to five moves ranked by the same engine that suggests moves to players. Higher levels favor the top move more often. **Very hard** always plays the top move.

### Online mode

Choose **Play → Online** to play a friend who is on another device.

- Create a room and send the 5-character code or the link to a friend. The field for the code also takes the whole link. A third visitor becomes a spectator.
- For more than two people, choose “Create a room for 3–8 players” ([3–8 players](#38-players)).
- The room creator chooses who moves first (me / my friend / random) and the thinking time.
- Joining reserves a seat. The game and clock start only when both players, including the room creator, tap “Ready”. Either player can tap “Cancel” to undo their confirmation before the game starts. Spectators do not vote.
- The server decides everything: whose turn it is, whether a point is free, who won and whose clock ran out.
- A player may ask to take back the move they just played; the opponent has to accept.
- A rematch needs both players to agree, and swaps colors.
- A player may ask for a time-out of 5 to 60 seconds. The opponent has 5 seconds to answer, and play simply goes on meanwhile. If they agree, both clocks stop, the board is hidden from everyone (spectators included) and a countdown is shown; then play resumes by itself. No answer, or a refusal, changes nothing.
- Players see how many spectators are watching.
- Next-move advice is available in a room: it is computed on the player's own device and shown on their own turns only; the opponent does not see it.
- The browser saves a seat key in `localStorage` when possible. If saving fails, the key lasts only for this page session. “Leave room” cancels your readiness or pending rematch request and keeps the key by default. On a shared device, select “Remove my saved access on this device” before confirming and close other tabs for this room. Removing the local key does not free the seat on the server.
- Rooms poll about once a second. A hidden page, and a finished game that nobody has touched for a minute, poll every three seconds; they poll at once when somebody comes back, and every second again as soon as anything changes or a player asks for another game. MongoDB can expire room state 24 hours after its last update. Deletion is asynchronous.

Online play requires `VITE_ONLINE=true` and an API endpoint. Development uses `http://localhost:3000` by default. Built sites require the environment-specific URL. Without online play, shared room routes return to local setup.

To try it on your machine, follow [Getting started](#getting-started). To put online play on the internet, follow [Deploying to Vercel](#deploying-to-vercel), Part 2.

### 3–8 players

Choose **Play → 3–8 players** (`/multi`). Set the number of players and the time per player, then play on one device or create an online room. Players take turns in seat order on a 15×15 board. The first to line up five or more stones wins. A full board with no winner is a draw.

Players 1–8 use black, white, red, blue, green, purple, orange and cyan, in that order. Stones show player numbers by default. When numbers are on, rings mark suggested moves.

- **Joining online:** create a room under “Separate devices (online)” and share the code or link. Seats are assigned in order of arrival. Everyone, including the creator, taps “Ready”. Select “Cancel” to undo your confirmation before play starts. A full room starts automatically when all players are ready. Anyone who joins a full room or a game in progress watches as a spectator.
- **Starting early:** with at least 3 players and seats still open, the creator (seat 1) can start once every seated player has confirmed. If the creator has been offline for 30 seconds, another seated player can start under the same conditions. The room shrinks to the number of players who joined.
- **Clock:** before starting a game or creating a room, choose 3, 5 or 10 minutes per player, or **No clock**. Time comes off your clock only on your turn. If you run out, your stones stay on the board and the others play on: the next clock starts at that very moment, also if nobody is connected. The last remaining player wins.
- **During online play:** choose **Withdraw from game** to stop taking turns and stay to watch. Your stones stay on the board. Online rooms have no take-backs or time-outs. In an untimed room, a player who has been offline for 30 seconds misses their turn once it has been waiting for 15 seconds. They can play again when they reconnect.
- **Playing again:** the result stays visible until every player selects “Ready for next game”. The next seat in turn order goes first.
- **Same code space:** the server never gives a 3–8 player room a code a two-player room uses, or the other way round, and each room page sends a code of the other kind to the right page.
- **The advice:** minimax and α–β assume two sides whose gains are each other's losses. With more players the helper makes the _paranoid_ assumption (Sturtevant & Korf, 2000): the player to move is MAX and every other player is one MIN team that only wants MAX to lose, so a five by anyone else counts as a loss. That brings the game back to two sides, so the same α–β, move ordering, iterative deepening and time limit apply. Eval counts, for each player, the windows of five that hold only that player's stones (the same weights as the two-player Eval), and scores MAX's lines minus those of the most dangerous other player. The cost is pessimism (real opponents each want to win and do not team up), and with n players one round of moves is n plies deep, so the more players, the fewer rounds the search sees.
- **Code:** rules in `shared/multi.ts`, search in `ai/game-playing/multi.ts` (both with tests), page in `client/src/pages/MultiPlay.tsx`. The engine worker runs the paranoid search when it is given more than two players.

### Reading a board from a picture (neuro-symbolic)

In Analyze → Photo, choose, drop or paste a picture of a 15×15 board, or take one using the camera. Review the selected picture and recipient before pressing Read. Check the resulting stones before using the board.

**Architecture** (what runs where; the numbers match the steps in section 10 of `/theory`):

```mermaid
flowchart TB
  subgraph B1["Browser · client/src/vision"]
    P["Picture<br/>screenshot, pasted image or camera"] --> S["Shrink<br/>JPEG, at most 1280 px"]
  end
  subgraph SV["Server · ai/neuro-symbolic · holds the API key"]
    subgraph N["Neural · Google Gemini"]
      M["1 · Point<br/>4 grid corners + every stone<br/>as [y, x] 0–1000, in JSON"]
    end
    subgraph SY["Symbolic · TypeScript"]
      G1["2 · Gate 1<br/>answer format"] --> H["3 · Homography<br/>picture point → nearest intersection"] --> G2["4 · Gate 2<br/>geometry"] --> G3["5 · Gate 3<br/>rules of the game"]
    end
    F["6 · Feedback<br/>reasons go back, 3 tries in all"]
    M --> G1
    G1 & G2 & G3 -.->|fail| F
    F -.-> M
  end
  subgraph B2["Browser"]
    C["8 · A person confirms<br/>checks the orange rings, can fix the board"] --> E["α–β engine<br/>in a Web Worker"] --> MV["Suggested move"]
  end
  S -->|"POST /api/vision/read<br/>picture + earlier board, if any"| M
  G3 -->|"all 3 gates passed<br/>board + points to check"| C
  C -.->|"7 · optional: crop to the board and read again"| M
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#1c1b19
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#1c1b19
  classDef person fill:#fdf1df,stroke:#b45309,color:#1c1b19
  classDef fail fill:#fde8e6,stroke:#b42318,color:#1c1b19,stroke-dasharray:4 3
  class M neural
  class G1,H,G2,G3 sym
  class C person
  class F fail
```

- **Model:** Google Gemini, called from the server: `gemini-robotics-er-2-preview` first, then `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` as fallbacks. The first is built for locating things in pictures: on a real 28-stone photo it placed every stone right, where `gemini-3.5-flash-lite` got 3 points wrong. Its free tier allows only 20 requests a day per project, after which the fallbacks answer. It is a preview model, so Google may change or withdraw it; if it disappears (404) the fallbacks take over. When a model is busy (503), rate-limited or out of quota (429), or gone (404), the next one is tried; if all are busy, the server waits 1.5 s and goes round once more, then tells the page to try again later. A model that has not answered within 25 s counts as busy. A bad key or a bad request (400/401/403) stops at once; a 400 is first asked once more without the answer schema, in case that option was the problem. The page shows which model answered each try, and the experiment records it. To change the list: `GEMINI_MODELS=gemini-robotics-er-2-preview,gemini-3.5-flash` (comma-separated, first is tried first).
- **Before enabling Gemini:** review the [Gemini API terms](https://ai.google.dev/gemini-api/terms), including intended use, age restrictions, regions and billing. Keep it off for an audience likely to include minors. On Vercel, without `GEMINI_PAID=true`, the API rejects Gemini reads in the EEA, Switzerland and the UK, and when it cannot identify the country. Set that flag only for a verified paid project. This check alone cannot establish eligibility.
- **Why it points instead of writing the board:** asked to write 15 rows of `.` `X` `O`, models have to count lines and put stones one or two lines off. Pointing at positions is what they do well, and the counting is done by exact arithmetic. With `gemini-3.5-flash-lite`, this took a real screenshot from 8 wrong points to none in most runs, and a 28-stone photo from 34–37 wrong points to 0–4. The mistakes left are mostly missed stones: the stone-count rule catches them only when the counts become impossible, so the zoomed second reading and the person's check still matter. A stone more than 0.45 of a square from every intersection is rejected and one more than 0.35 away is marked for checking; both values come from measurements on real pictures (correct stones were up to 0.48 away, wrong ones 0.51 and more). The limit is stricter than that on purpose: rejecting a correct stone only costs another try, while a wrong one would reach the board. The answer shape is also sent as a JSON schema (structured output), so the model cannot write broken JSON; a model that refuses that option is asked again without it.
- **Configuration:** keep `GEMINI_API_KEY` on the backend. Remove it to turn off real model calls. `VISION_MOCK=true` takes precedence over the key. Rebuild or redeploy after changes.
- **Without a key:** run the API with `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server` to try every step with a stand-in model.
- **Camera:** supported controls depend on the camera, OS and browser. Check lens selection, focus, resolution, orientation, permission denial and camera release on physical devices.
- **Picture handling:** the browser prepares the JPEG locally and checks the API mode before a read. The initial read sends the entire resized picture. A crop retry sends a crop and the earlier board. Mock reads send data to the app server only. Gemini reads forward the picture to Google and can involve retries. The app does not write pictures to MongoDB. Review provider policies, host logs and retention separately. Avoid identifiable people or private information in the frame.
- **Experiment:** put screenshots and their right answers in `experiments/vision/` and run `npm run vision:eval`; add `-- --max-calls=6` to cap how many requests are sent, second tries included (see the README there).

### Screens and input

- **Tap or drag:** tap or click an option, or drag sideways along the row with a finger, an Apple Pencil or a mouse. You can also press and hold an option for a moment to pick up the highlight, then slide. The highlight stays under your finger. Release to confirm, or release well above or below the row to keep the current choice. Try dragging from **4** to **6** under **Number of players**. Swipe vertically to scroll.
- **Keyboard:** press Tab to move between controls and Enter to select an option or open and close **Game settings**.
- **Motion:** enable Reduce Motion on your device to skip the sliding highlight and menu animations.
- **Responsive layout:** check both orientations on small and large screens, including zoomed text and safe areas around notches and the home bar.
- **Landscape:** in a landscape window at least 500 CSS pixels wide, and up to 560 high or 860 wide, the board fits below the header on the left. The controls on the right scroll independently. A narrower window keeps the controls below the board, even when it is wider than tall. In the smallest iPad windows no bar stays fixed over the board.
- **Appearance:** the sun button in the header sets the light, dark or system theme. It also sets the scenery on the home page: by date, one fixed season or none, with or without festival scenes and animations.
- **Hover:** use a mouse, trackpad or compatible pen to hover over an empty intersection. A faint stone shows the color to move.
- **High refresh rates:** check animation smoothness on the target device with advice running. The browser schedules each frame, so the actual frame rate can vary.

### Languages

The globe button in the header changes the language. A first visit starts in the browser's language, or in American English if the site does not have it. The browser remembers the choice.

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
| Tumbuka          | Chitumbuka                                                          | from Malawi and Zambia, in the new or the older spelling, or in the Mwangwego script                                                                                                                   |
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
| Gothic           | ᚷᚢᛏᛁᛊᚲᚨ ᚱᚨᛉᛞᚨ, 𐌲𐌿𐍄𐌹𐍃𐌺𐌰 𐍂𐌰𐌶𐌳𐌰                                        | in the eldest runes, or in the alphabet of Wulfila's Bible                                                                                                                                             |
| Old Chinese      | 武丁言, 帝辛言                                                      | in the oracle bone script of the Shang, in an early and a late hand                                                                                                                                    |

Every language covers the whole site. To correct one or add another, see [the guide to the texts](client/src/locales/README.md).

### Where the site is open

For now in Thailand only. Visitors from anywhere else get a page that says so, whatever language they read.

Before the site opens in more countries, read up on these first. A student wrote this list, not a lawyer.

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

Vercel tells the site which country a connection comes from. [`client/vercel.json`](client/vercel.json) sends visitors from outside Thailand to [`closed.html`](client/public/closed.html) before any file of the site, and [`server/src/security.ts`](server/src/security.ts) closes the API to them. A test keeps the two the same. To open more countries, change both. The country is not saved, and somebody who uses a VPN in Thailand is not stopped. Search engines visit from abroad too, so they do not list the site.

### Getting started

Use the Node.js version in `.nvmrc` (`nvm use`). From the repository root, install dependencies and start the frontend.

```bash
npm ci --ignore-scripts
npm run dev
```

Open [localhost:5173](http://localhost:5173). The dev server stays running, so use another terminal for checks.

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run bundle -w server
```

`format:check` only reports; `npm run format` lets Prettier fix the files. Tests sit next to the code they test, as `*.test.ts`.

`npm outdated` lists TypeScript, which is held back on purpose: version 7 does not have the programming interface that `typescript-eslint` and `textsInCode.test.ts` use. `@types/node` follows the Node.js version in `.nvmrc`, which `engines` in the two `package.json` files asks of Vercel as well.

**How the code is written**

[`eslint.config.mjs`](eslint.config.mjs) and [`tsconfig.base.json`](tsconfig.base.json) check most of this:

- one function for one task, short enough to be seen at a glance, and nothing written twice
- names that say what a thing is; one letter only for counters, places and the two sides of a comparison
- numbers and texts with a meaning get a name with their unit, such as `STEP_MS`, and every fact stands in one place
- a comment says what a file, a class or a function is for and what its caller has to know, not how each line works
- what others need not know is `private`; the names with `#` would be slower in older browsers
- a test for every mistake that was found

**Browser tests**

```bash
npx playwright install chromium webkit
npm run test:browser
```

The first command downloads the two browsers and is needed once, and again after a Playwright update. The second builds the site, starts it with its own API (rooms in memory, a stand-in for the vision model) and uses it like a visitor in Chromium and in WebKit, the engine of Safari. One computer needs about an hour, most of it for the look of every language; `npm run test:browser -- look --grep 'th:'` checks a single one. The tests are in `browser-tests/`:

- every page, running games and a room in every language on seven screen sizes: no text cut off, on top of other text or outside the page, no button over another, and no line that starts with a comma
- readable colors in the light and the dark theme, and every page with the keyboard alone: each control has a name, shows the focus and is never hidden behind the menu
- the themes, the seasons and every festival on its day, also in a page that stays open over New Year
- the manual: its search and the help button lead to the right heading
- the demos of the theory page and the puzzles, to the end
- the analysis page: setting a position up, advice for one side or both, and the game tree by keyboard
- a picture of a board: every way to bring one, and every way in which reading it can fail
- games on one device, against the bot and online with up to four windows, from the first move to the rematch; what a room asks for can be pressed on nine screen sizes without scrolling
- how often a room asks the server: less from a hidden or forgotten page, without anybody appearing offline or seeing a rematch late
- the camera, with stand-ins for the lenses of a phone and the cameras of a Mac: which one is chosen, one that is refused, busy or taken away, and that it goes off again
- what goes wrong: double taps, a turned screen, no network, a server without rooms, a site that does not start, a browser that keeps nothing, and a tab left open while a newer version goes online
- older browsers: every page without the functions that Safari 14 lacks
- what costs time or data for nothing: how much the first page downloads, the fonts of the language menu, and a page that is laid out twice

`npm run test:browser -- rooms --project=webkit` runs one file in one browser. These tests do not replace a real phone: a real camera, the reading of real pictures, 120 Hz and foldable screens are not covered.

[GitHub Checks](.github/workflows/checks.yml) runs all of these commands on pushes to `dev`, `feat/…`, `fix/…`, `refactor/…` and `docs/…` and on pull requests to `dev`, and also `npm run vision:eval -- --mock` (the picture experiment with a stand-in model) and `npm audit`. A separate job installs and builds the client and the server each from its own folder, as Vercel does, so a package that is missing in one `package.json` is noticed before `dev`. Another one runs `npm run test:stores` against a real MongoDB that lives only as long as the job. The web build includes package and font licenses in `THIRD_PARTY_NOTICES.txt`. After deployment, open the link on the References page.

The browser tests are shared out among 18 machines there, so all checks together take about seven minutes. The machines use Playwright's own image with the browsers inside: when you upgrade `@playwright/test`, change the version of the image in the same commit.

When a browser test fails there, the pictures of it are under **Artifacts** on the page of the run for 7 days. Vercel does not wait for the checks: a push to `dev` updates the dev site even if they fail.

**Try online rooms and picture reading locally**

1. Start the API in a separate terminal with `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server`.
2. Start or restart the frontend with `VITE_ONLINE=true VITE_API_URL=http://localhost:3000 npm run dev`.
3. Check that [API health](http://localhost:3000/api/health) reports `local`, `memory` and `mock`.
4. Join a room from two browsers, or from a normal and a private window. Two tabs of the same browser share one token.

Rooms stay in memory, so restarting the API clears them. Use synthetic boards for picture tests. To keep online play switched on, put `VITE_ONLINE=true` in `client/.env.local`.

**Before merging**

- Try **Back → Keep playing** in all three local modes (two players, vs. bot and 3–8 players).
- Switch languages while searching Help and use the keyboard to explore the game tree.
- Use separate browser profiles to join a room, refresh, leave and rejoin. Try both keeping and removing saved access.

### Project layout (monorepo, npm workspaces)

```
ai/       ALL THE AI LOGIC (no UI, no network code) — see ai/README.md
  game-playing/engine.ts      the search for two players
  game-playing/multi.ts       3–8 players: paranoid α–β (everyone else plays as one team)
  game-playing/alphaBeta.ts   minimax, α–β and the cutoff, for both searches
  game-playing/deepening.ts   iterative deepening and the time limit, for both searches
  game-playing/position.ts    Eval and move ordering
  neuro-symbolic/             reading a board from a picture: prompt, gates, feedback loop
shared/   rules.ts            the rules: winningLine, isValidMove (used by client and server)
          multi.ts            turns and results of a 3–8 player game
          room.ts             types of the online-room API
          multiroom.ts        types of the 3–8 player room API
          text.ts             line breaks: keeps a number together with what it counts
          lineBreaks.ts       what single languages add to that
          check.ts, time.ts   whole numbers within bounds; seconds and minutes in milliseconds
client/   Vite + React + TypeScript (the website)
  src/App.tsx                 the menu, the footer and the address of every page
  src/ai-worker/              runs the engine in a Web Worker so the page does not freeze
  src/analysis/               the analysis page: the position, its tools, the advice and the game tree
  src/vision/                 runs the camera, shrinks pictures and calls the server to read them
  src/components/             shared board, clock, advice panel, menus and picture input
  src/locales/                the site's texts, one folder per language — see its README.md to add one
  src/i18n/                   loads a language and its font, fills in values and plurals, keeps the folders in step
  src/local/                  local game state, turn clocks and move validation
  src/manual/                 the search and the sections of the manual
  src/pages/                  page layout and interaction
  src/references/             where the words of the languages come from
  src/scenery/                home page seasons and festivals, their dates, and the /admin previews
  src/data/                   sample positions and stone colors
  src/online/                 room API, lobby, seats, snapshots and shared room controls
    roomLink.ts               joins a room and keeps asking for its state
    useRoomMoves.ts           move confirmation and on-device advice in both online modes
    moveAdvice.ts             advice statistics for each move confirmed by the server
    roomTransport.ts          sends room requests, with their time limits and errors
    pollPace.ts               how often a room asks the server, and when it may ask less
  src/styles/                 base/ and studio/ rules in the order set by styles.css and studio.css
  src/theory/                 interactive theory demos and diagram data
server/   Express + TypeScript
  src/app.ts                  puts the middleware and routes together
  src/local.ts                runs the API on your machine
  src/game.ts                 two-player room logic as pure functions
  src/multigame.ts            3–8 player room logic as pure functions
  src/roomRoutes.ts           the routes of both kinds of room: polls, joins, actions, and retries on conflicting updates
  src/rooms.ts                what is special to two-player rooms (/api/rooms)
  src/multirooms.ts           what is special to 3–8 player rooms (/api/multi)
  src/roomResult.ts           what an action on a room takes and returns: the new room or an error
  src/store.ts                what a storage for rooms and logs can do
  src/mongoStore.ts           storage in MongoDB
  src/memoryStore.ts          storage in memory, for tests and local development
  src/defaultStore.ts         which storage and which database this deployment uses
  src/deployment.ts           where the server runs: the real site, a preview or your machine
  src/log.ts                  the fields of an event and of a finished game (see Logging)
  src/multiLog.ts             multiplayer event and finished-game records
  src/http.ts, status.ts      helpers of the routes, and the HTTP status codes
  src/roomCodes.ts            new room codes: the last character tells the two kinds of room apart
  src/presence.ts             who is still there: the polls of players and spectators
  src/security.ts             security headers, and the country where the site is open
  src/rateLimits.ts           rate limits, and how a client is told apart
  src/tokens.ts               seat tokens and their hashes
  src/vision.ts               board-reading route
  src/visionModel.ts          which model reads pictures: Gemini, the stand-in, or none
  src/gemini.ts               calls Gemini, and the next model when one is busy
  src/pictures.ts             checks that an upload is a picture
  src/regions.ts              where the Gemini terms require paid use
  scripts/bundle.mjs          bundles the server into one file for Vercel
  scripts/serve-bundle.mjs    runs that bundle on your machine
  scripts/vision-eval.ts      the board-reading experiment
  api/index.js                Vercel entry point (imports the bundle)
browser-tests/                Playwright tests that use the built site like a visitor (see Browser tests)
  support/host.ts             a web host that answers like Vercel and can lose files
  support/look.ts             finds text that is cut off, covered or hard to read
  support/visitor.ts          one person at the site, with a language, a screen and a mouse or a finger
experiments/vision/           screenshots + right answers for the experiment
```

### Deploying to Vercel

The site is two Vercel projects made from this one repo. The first is enough for everything except online play and reading boards from pictures.

| Project  | Root Directory | What it is                       | Needed for                                |
| -------- | -------------- | -------------------------------- | ----------------------------------------- |
| Frontend | `client`       | the website                      | everything                                |
| Backend  | `server`       | the room API and picture reading | online play, reading boards from pictures |

In the examples below the frontend ends up at `https://my-gomoku.vercel.app` and the backend at `https://my-gomoku-api.vercel.app`. Use your own addresses.

#### Part 1: the website (no database needed)

1. Push the repo to GitHub.
2. On Vercel: **Add New → Project** and pick this repo.
3. Set **Root Directory** to `client` and **Framework Preset** to **Vite**.
4. Leave everything else alone, add no environment variables, and press **Deploy**.

With no API configured in the build, local play and on-device analysis work. Online rooms and photo reading are unavailable.

#### Part 2: switching online play on

Do the steps in this order. Turning online play on before the backend exists gives buttons for creating a room that fail.

**Step 1. Create the database (MongoDB Atlas)**

1. Create a free **M0** cluster. Any name is fine.
2. Create a dedicated database user for each environment. Limit access to the intended database and the operations the app needs, including index creation.
3. Restrict the [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) to trusted egress addresses or use private networking. Verify connectivity from the backend before enabling rooms.
4. **Connect → Drivers:** copy the connection string, which starts with `mongodb+srv://`, and put the real password in place of `<db_password>`.

The API initializes collections and indexes on first use. Check permissions with a disposable room in an isolated test environment.

**Step 2. Create the backend project**

1. On Vercel: **Add New → Project** and pick the **same repo** again.
2. Set **Root Directory** to `server` and **Framework Preset** to **Other**.
3. Scope these settings to **Production**. Leave Gemini off until its audience, terms and data handling have been reviewed.

   | Name             | Value                                                       | Type   |
   | ---------------- | ----------------------------------------------------------- | ------ |
   | `MONGODB_URI`    | the connection string from Step 1                           | Secret |
   | `CLIENT_ORIGIN`  | `https://my-gomoku.vercel.app` (the **frontend's** address) | Config |
   | `GEMINI_API_KEY` | optional: turns on reading boards from pictures             | Secret |

4. Press **Deploy**.

**Step 3. Check the backend**

Open `https://my-gomoku-api.vercel.app/api/health`. Example with online rooms configured and photo reading off:

```json
{
  "ok": true,
  "store": "mongodb",
  "env": "production",
  "vision": "off",
  "visionModels": []
}
```

Health reports configuration. `store: mongodb` does not test connectivity. `disabled` means rooms are switched off or missing configuration. Only a local run without a database can use `memory`. Verify storage by creating and rejoining a test room. Photo reading has its own `vision` status.

**Step 4. Tell the frontend about the backend**

In the **frontend** project: **Settings → Environment Variables**, add two variables, both of type **Config**:

| Name           | Value                                                          |
| -------------- | -------------------------------------------------------------- |
| `VITE_API_URL` | `https://my-gomoku-api.vercel.app` (the **backend's** address) |
| `VITE_ONLINE`  | `true`                                                         |

Vercel warns that `VITE_` values are visible in the browser. For these two that is fine: one is a public address and the other is the word `true`.

**Step 5. Redeploy the frontend**

**Deployments →** the `⋯` menu of the latest one **→ Redeploy**, with the environment set to Production. Without this step nothing changes, because `VITE_` values are fixed into the site when it is built.

Open Play → Online and create a room in a test environment.

#### Rules for the addresses

Most problems come from the two address variables. Each one holds the **other** project's address.

- Start with `https://`.
- No `/` at the end, and no `/api`.
- Use the project's short, permanent address (shown under **Domains** on the project's Overview page), not the long address with a random code that every deployment also gets. Those stop matching on the next deployment.

#### After the first deployment

- **Release order:** deploy the API first, then the frontend. Clients predating `expectedMode` cannot submit to Gemini after the API upgrade. Refresh old tabs. If reverting, keep photo reading off until both versions agree.
- **A changed environment variable:** redeploy that project. For the frontend this is always needed; for the backend a redeploy is also the reliable way to pick the change up.
- **A changed database password:** update `MONGODB_URI` in the backend project and redeploy it.
- **Disable online play:** set `ROOMS_DISABLED=true` on the backend and redeploy. The room endpoints respond with HTTP 503. Remove `VITE_ONLINE` and rebuild the frontend to hide the controls.

#### Branches and previews

Check the production branch and deployment environment for both projects. A branch name alone does not prove which data or services it uses.

- **Which branches deploy:** only `main` and `dev`, set by `git.deploymentEnabled` in `client/vercel.json` and `server/vercel.json`. The free plan allows 100 deployments a day for all projects together. Try a work branch with `npm run dev`, or on the dev site once it is merged.
- **Data:** Production uses `MONGODB_URI` and database `gomoku`. For other environments, configure both `MONGODB_URI_DEV` and `MONGODB_DB_DEV` (e.g. `gomoku_dev`). Use a separate test account. Verify any previous data location before switching. Incomplete Preview configuration disables rooms.
- **Preview:** with `VERCEL_ENV=preview`, the frontend uses only `VITE_PREVIEW_API_URL` (the HTTPS test API). Leave it blank to disable API features. Set `VITE_ONLINE=true` for rooms and `CLIENT_ORIGIN` on the test API to the matching frontend origin. Use `VISION_MOCK=true` or leave reading off. Live Gemini on Preview needs a separate key and `GEMINI_PREVIEW_ENABLED=true`.
- **Scenery previews:** open `/admin` → **Admin Tools** on the local dev server (`npm run dev`) or the Vercel preview of `dev`; production builds leave it out. Anyone with preview access can try a season or festival in their own tab. The URL holds the selection. The public home page ignores these parameters.
- **Access:** verify deployment protection on both projects while signed out. Check the built API target, CORS and health before testing. Confirm synthetic room data stays in the test database. Review retention, deletion, privacy contacts, quotas and access to logs before opening to the public.

#### If something goes wrong

| What you see                                               | Likely cause                                                                                                                                  |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Online play is missing                                     | Check `VITE_ONLINE=true` and the API address for this build. Rebuild the frontend.                                                            |
| Creating a room says it cannot reach the server            | `VITE_API_URL` is wrong, or the backend is not deployed                                                                                       |
| The browser console shows a CORS error                     | `CLIENT_ORIGIN` does not match the frontend's address character for character                                                                 |
| Room creation stalls                                       | Check Atlas access, credentials, database permissions and index creation from the backend.                                                    |
| Health shows `store: disabled`                             | Check `ROOMS_DISABLED`, the environment and its database configuration.                                                                       |
| Preview cannot reach the API                               | Check `VITE_PREVIEW_API_URL`, protection on each project and `CLIENT_ORIGIN` on the test API.                                                 |
| Photo reading unavailable                                  | On Analyze → Photo, check the status and retry. Check the API origin, `vision` and `visionRestricted` in health.                              |
| Reading a picture says every model is busy or out of quota | Gemini is crowded, or the free daily quota is used up. Wait and try again, or add another model to `GEMINI_MODELS`                            |
| Reading times out                                          | The API gives the model calls a combined 50 seconds. The client aborts the read after 65 seconds. Check platform limits and provider latency. |

#### How the backend build works

Nothing to configure, but for the curious: Vercel cannot run the server's TypeScript directly, because it imports `.ts` files and the `shared/` folder. So the `vercel-build` script (`server/scripts/bundle.mjs`) first packs the server into one file, `server/dist/app.cjs`, and `server/api/index.js` loads it. `server/vercel.json` runs the function in Singapore (`sin1`) to sit next to the database; change the region there if your cluster is somewhere else. To run the same bundle on your machine: `cd server && npm run bundle && npm start` (http://localhost:3001).

### Security

The site has no accounts and no passwords; what it protects is who holds which seat, the database, and the picture-reading quota. Checked against the OWASP Top 10 and the DVWA list (brute force, injection, CSRF, file inclusion and upload, weak session IDs, XSS, weak cryptography).

- **Seats:** a seat is opened by a 128-bit random token (made with Node's `crypto` or the browser's `crypto.getRandomValues`). The database stores only its SHA-256 hash, and tokens are compared in constant time, so a copy of the database hands out no seats.
- **Access:** seat keys travel in an `Authorization` header. CORS limits browser origins. Protect the API separately. Scripts on this origin can read persisted keys. See [OWASP guidance on local storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage).
- **Rate limits** (`server/src/rateLimits.ts`), per client:

  | What                                       | Limit                                                              |
  | ------------------------------------------ | ------------------------------------------------------------------ |
  | Any API request                            | 20,000 a minute (a flood guard: about 300 devices polling at once) |
  | Looking up a room code that does not exist | 120 a minute, then refused before the database is read             |
  | Creating rooms                             | 300 every 10 minutes                                               |
  | Reading a picture                          | 20 every 10 minutes                                                |

  The limiter uses a keyed digest of the IP address (of the /64 network for IPv6) in process memory. Users on a shared network can share a limit. Instances and restarts have independent counters. Configure shared quotas and provider spending limits before public use.

- **How many people at once** (measured in December 2026 with 100 to 3,000 simulated people, on a laptop with a stand-in for the database): the API itself answered 3,000 people in 500 rooms without an error, 99% of the requests within 30 ms. The hosting sets the limit. Each person who plays causes about 1.1 requests and 1.6 database operations a second (a hidden or forgotten page a third of the requests and about half of the database work), so a free Atlas cluster, slowed down above [100 operations a second](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), carries about 60 people in rooms at the same time, spectators included. The [million function calls a month](https://vercel.com/docs/functions/usage-and-pricing) of Vercel's free plan last for about 250 hours of one person in a room. Games on one device and the analysis page need no server.

- **Input:** room codes must be 5 characters of the code alphabet, cells whole numbers on the board, options one of the allowed values, and the advice block is rebuilt field by field. Database queries are built only from these checked values, so there is no NoSQL injection. Bodies are capped at 10 KB (8 MB for pictures), and a picture must really start like a PNG, JPEG or WebP file, not just claim to be one.
- **Output:** React escapes all text and the site never inserts HTML, evaluates code, or runs shell commands. Errors from the model service are written to the server log only; visitors see a plain message.
- **Headers:** the API sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`, a CSP that allows nothing, and HSTS on Vercel; it does not name its framework. The built site carries a Content Security Policy (scripts from the site only; data only to the site and its API) and `client/vercel.json` adds framing protection, `Permissions-Policy` (the camera for this site only), `Referrer-Policy`, `Cross-Origin-Opener-Policy` and HSTS.
- **Availability:** if a database connection fails the API can retry on a later request. A disabled room service returns 503 independently of photo reading. The client stops automatic retries on that response and retains the seat key. Each room request has a time limit: 4 seconds to read the room and 10 seconds for an action. Reading is tried again by itself. A failed action shows a message, and the player can try again.
- **Dependencies:** use the lockfile and check `npm audit`, runtime advisories and provider runtime versions before release. CI fails for high or critical npm advisories.
- **Secrets:** kept only in `server/.env` (never committed) and in Vercel's environment variables. If one has ever been shown somewhere else, change it in MongoDB Atlas or Google AI Studio and update Vercel.

### Logging

The API logs online play for analysis. Local games and move searches run in the browser. Photo reading uses the configured API as described above.

Events and summaries contain room identifiers, moves, timing and advice metadata. Raw seat keys are excluded from game logs. Live rooms hold hashes. Check infrastructure and provider logs separately. Document access, a retention period, deletion procedures and a privacy contact before launch.

MongoDB collections used by `server/src/mongoStore.ts`:

| Collection            | One document per                                           | Deleted automatically                |
| --------------------- | ---------------------------------------------------------- | ------------------------------------ |
| `events`              | thing that happened, in time order                         | never                                |
| `gamesV2`             | finished game in a new room, unique by `roomId` and `game` | no TTL                               |
| `games`               | finished game in a legacy room without `roomId`            | no TTL                               |
| `rooms`, `multirooms` | live room state, including seat hashes                     | TTL of 24 hours from the last update |

Logging is best effort after a room change. A write failure can leave incomplete event or summary data. The upgrade leaves existing records and indexes in place. Use `roomId` to distinguish rooms that reused the same short code. Review legacy records separately.

#### Event types

| `type`            | When                                                                                   | `color`                                       | Extra fields                                                       |
| ----------------- | -------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| `create`          | a room is created                                                                      | the creator's color                           | `minutes`, `first` (`me` / `opponent` / `random`)                  |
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

#### Fields common to every event

| Field    | Meaning                                                                                                                                                                                         |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`   | one of the types above                                                                                                                                                                          |
| `code`   | short room code, reusable after expiry                                                                                                                                                          |
| `roomId` | random ID assigned when a new room is created, absent in legacy records                                                                                                                         |
| `game`   | game number inside the room; starts at 1 and goes up on each rematch                                                                                                                            |
| `at`     | when it happened, as a UTC date (Thailand is UTC+7)                                                                                                                                             |
| `color`  | `1` = black, `2` = white, `null` = the server                                                                                                                                                   |
| `env`    | where it was recorded: `production` (the real site), `preview` (a branch preview), `development` or `local`. Records made before this field existed have none; they all came from the real site |

#### Fields of a `move` event

| Field            | Meaning                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `ply`            | number of stones on the board after this move (1 = the first stone)                                         |
| `cell`           | the point as a number 0–224: `row × 15 + column`, counted from the top-left                                 |
| `label`          | the same point as a board label: column `A`–`O`, row `1`–`15` from the bottom (`H8` is the center)          |
| `thinkMs`        | time from the start of this player's turn to the move, in ms, measured by the server                        |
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

#### A `gamesV2` document

| Field                                | Meaning                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `roomId`, `game`, `code`             | unique room ID and game number, plus a reusable short code                                                                 |
| `minutes`                            | thinking time per player; `0` = no clock                                                                                   |
| `moves`, `labels`                    | the final move list, as cell numbers and as labels; moves that were taken back are not in it                               |
| `plies`                              | number of moves                                                                                                            |
| `winner`                             | `1` = black, `2` = white, `0` = draw                                                                                       |
| `reason`                             | `five`, `draw`, `resign` or `time`. In 3–8 player games, `last` means the final opponent withdrew.                         |
| `mode`, `players`, `by`              | 3–8 player games only: `'multi'`, the number of players, and the seat that placed each move (`winner` is then a seat, 1–8) |
| `startedAt`, `endedAt`, `durationMs` | when the game started and ended, and its length                                                                            |

#### Example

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

#### Things to know before analyzing

- **The `advice` block is reported by the browser.** The server keeps only well-formed values but cannot check that they are true. Everything else (`thinkMs`, `clock`, the moves, the result) is decided by the server.
- **`rank: null` has two causes:** the player ignored the list, or moved before it appeared. `advice.shown` tells them apart.
- **`advice.done` can be `true` before the time is up**, when the search ends early because it found a forced result or reached its depth limit.
- **Undo rewrites the game, not the log.** The `move` event of a move that was taken back stays in `events`; only `gamesV2.moves` reflects the final game.
- **A time-out request with no `pause_accept`, `pause_decline` or `pause_cancel` after it lapsed unanswered** (5 seconds). Lapsing writes no event of its own.
- **`thinkMs` after a time-out counts only the time since play resumed,** not the thinking done before it.
- Use `finish` for recorded completions. Check for missing data when reconciling events with summaries.
- **Advice is per player.** Each player switches it on for themselves; filter by `color` to follow one side.
- Measure storage including indexes and logs. Volume varies with game length and advice use.

#### Looking at the data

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

### API

Send the seat token in the `Authorization: Bearer <token>` header.

When creating a room, set `minutes` to `0` (no clock), `3`, `5` or `10` per player. If you omit `minutes`, two-player rooms default to 5 minutes per player and 3–8 player rooms have no clock.

The room view lists confirmed players in `ready` by color (1 for black, 2 for white) or seat number for 3–8 players. In two-player rooms, `joined` is a pair of booleans in `[black, white]` order. For 3–8 players, `joined[seat]` uses seat numbers starting at 1.

Everything a player does may carry `version`, the `version` of the room that was on their screen. If the game, the turn or the question they acted on has changed since, the server answers 409 with the present room instead of applying it to something else. Requests without `version` are accepted as before. A request counts from the moment it first reaches the server.

Only seated players can post to `/ready`. Send `{ ready: boolean, game: number }` with `true` to confirm or `false` to cancel. Use `room.game` while waiting for the first game and `room.game + 1` for the next game in a finished 3–8 player room. In two-player rooms, request or accept a rematch via `/rematch`. To cancel your own pending request, send `ready: false` with `room.game + 1` to `/ready`.

| Method | Path                        | Purpose                                                                                                                                                                                                               |
| ------ | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/rooms`                | Create a room `{ first, minutes }` → `{ code, token, color }`                                                                                                                                                         |
| POST   | `/api/rooms/:code/join`     | Join → `{ token, color }` or `{ spectator: true }`                                                                                                                                                                    |
| GET    | `/api/rooms/:code`          | Room state (polled)                                                                                                                                                                                                   |
| POST   | `/api/rooms/:code/ready`    | Confirm or cancel readiness for the first game, or cancel your own rematch request                                                                                                                                    |
| POST   | `/api/rooms/:code/move`     | Place a stone with `{ cell, advice? }`                                                                                                                                                                                |
| POST   | `/api/rooms/:code/undo`     | `{ action: request / accept / decline / cancel }`                                                                                                                                                                     |
| POST   | `/api/rooms/:code/resign`   | Resign                                                                                                                                                                                                                |
| POST   | `/api/rooms/:code/pause`    | Time-out: `{ action: request / accept / decline / cancel, seconds }`                                                                                                                                                  |
| POST   | `/api/rooms/:code/rematch`  | Ask for a rematch                                                                                                                                                                                                     |
| POST   | `/api/multi`                | Create a 3–8 player room with `{ players, minutes? }` → `{ code, token, seat }`                                                                                                                                       |
| POST   | `/api/multi/:code/join`     | Take the next free seat (`{ token, seat }`) or watch if full or started (`{ spectator: true }`)                                                                                                                       |
| GET    | `/api/multi/:code`          | Room state; also counts as being online                                                                                                                                                                               |
| POST   | `/api/multi/:code/ready`    | Confirm or cancel readiness for the first or next game                                                                                                                                                                |
| POST   | `/api/multi/:code/start`    | Start early with at least 3 players and everyone ready. Only seat 1 can start unless offline for 30 seconds, then any seated player can.                                                                              |
| POST   | `/api/multi/:code/move`     | Place a stone with `{ cell, advice? }`                                                                                                                                                                                |
| POST   | `/api/multi/:code/leave`    | Leave the current game                                                                                                                                                                                                |
| POST   | `/api/multi/:code/new-game` | Record the caller’s confirmation for the next game after the current game ends. Play waits for all players.                                                                                                           |
| POST   | `/api/vision/read`          | `{ image, previous?, expectedMode }` with a data URL and optional previous board. Send `mock` or `gemini` as shown to the user. A mode mismatch returns 409, regional restrictions 451 and an exhausted deadline 504. |
| GET    | `/api/health`               | Configuration including `env`, `store`, `vision` and optional `visionRestricted`. No live database or model probe.                                                                                                    |

### Sources

The theory is based on the Game playing (Chapter 6) lecture slides for Russell & Norvig's _Artificial Intelligence: A Modern Approach_, 2nd edition (the slide set the course links; in the current 4th edition the same material is Chapter 5, Adversarial Search and Games). Reading a board from a picture follows the structure of the course's neuro-symbolic lab (LLM + Z3), after Logic-LM (Pan et al., 2023); the homography follows Hartley & Zisserman (2004). See the `/references` page for details. This site is educational and non-commercial.

---

## ภาษาไทย

เล่นหมากห้าตัวกับเพื่อนหรือบอทบนกระดาน 15×15 ใช้หน้า “วิเคราะห์” เพื่อดูตาที่แนะนำหรือนำเข้ากระดานจากรูป เว็บมี [100 ภาษา](#ภาษาของเว็บ) มีธีมสว่างและมืด และฉากหน้าแรกเปลี่ยนตามฤดูกาลและเทศกาล

**ใช้งานเว็บ:** [หน้าในเว็บ](#หน้าในเว็บ) · [กติกา](#กติกา) · [เล่นกับบอท](#เล่นกับบอท) · [โหมดออนไลน์](#โหมดออนไลน์) · [เล่น 3–8 คน](#เล่น-38-คน) · [อ่านรูป](#อ่านกระดานจากรูป-neuro-symbolic) · [วิธีควบคุม](#หน้าจอและการควบคุม) · [ภาษา](#ภาษาของเว็บ)

**พัฒนาต่อ:** [เปิดเว็บในเครื่อง](#เริ่มใช้งาน) · [โครงโปรเจกต์](#โครงโปรเจกต์-monorepo-npm-workspaces) · [ขึ้น Vercel](#วิธี-deploy-บน-vercel) · [ความปลอดภัย](#ความปลอดภัย) · [การเก็บ log](#การเก็บ-log) · [API](#api-1) · [ที่มา](#ที่มาของเนื้อหา)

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
| `/references`                 | ดูแหล่งอ้างอิงและใบอนุญาตที่เกี่ยวข้อง                             |
| `/room/:code`, `/multi/:code` | เข้าห้อง 2 คนหรือ 3–8 คน โหมดออนไลน์ต้องเปิดเซิร์ฟเวอร์           |

### กติกา

- ในเกมสองคน หมากดำเดินก่อน วางหมากบนจุดตัดของกระดาน 15×15
- เรียงหมากสีตัวเองติดกันอย่างน้อย 5 ตัวในแนวนอน แนวตั้ง หรือแนวทแยงก็ชนะทันที
- ถ้ากระดานเต็มแล้วไม่มีใครชนะ เกมจะเสมอ

### เล่นกับบอท

เลือก **เล่น → กับบอท** แล้วเลือกระดับความยากจาก 5 ระดับ ค่าเริ่มต้นคือ **กลาง** บอทเลือกจากตาที่ระบบแนะนำจัดอันดับไว้สูงสุด 5 ตา ยิ่งตั้งระดับสูง บอทยิ่งเลือกตาอันดับแรกบ่อยขึ้น ระดับ **ยากมาก** เลือกอันดับแรกทุกตา

### โหมดออนไลน์

เลือก **เล่น → ออนไลน์** เพื่อเล่นกับเพื่อนที่อยู่คนละเครื่อง

- สร้างห้องแล้วส่งรหัส 5 ตัวหรือลิงก์ให้เพื่อน ช่องใส่รหัสรับลิงก์ทั้งเส้นได้ด้วย คนที่สามที่เปิดลิงก์จะเป็นผู้ชม
- ถ้ามีมากกว่า 2 คน กด “สร้างห้อง 3–8 คน” (ดู[เล่น 3–8 คน](#เล่น-38-คน))
- คนสร้างห้องเลือกผู้เดินก่อน (ฉัน / เพื่อน / สุ่ม) และเวลาคิด
- การเข้าห้องเป็นการจองที่นั่ง เกมและนาฬิกาจะเริ่มเมื่อผู้สร้างห้องและเพื่อนกด “พร้อมเล่น” ทั้งคู่ หากเปลี่ยนใจ กด “ยกเลิก” ได้ก่อนเกมเริ่ม ผู้ชมไม่ต้องยืนยัน
- เซิร์ฟเวอร์เป็นผู้ตัดสินทุกอย่าง: ตาใคร ช่องว่างไหม ใครชนะ และใครหมดเวลา
- ขอย้อนตาได้เฉพาะตาที่เพิ่งเดิน และอีกฝ่ายต้องยอมรับ
- ขอเล่นอีกครั้งได้ โดยต้องตอบรับทั้งสองฝ่าย แล้วสลับสีหมาก
- ขอเวลานอกได้ 5 ถึง 60 วินาที อีกฝ่ายมีเวลาตอบ 5 วินาที ระหว่างนั้นเกมเดินต่อตามปกติ ถ้าตกลง นาฬิกาทั้งสองฝ่ายจะหยุด กระดานจะถูกซ่อนจากทุกคน (รวมผู้ชม) และมีตัวนับถอยหลัง จากนั้นเกมเดินต่อเอง ถ้าไม่ตอบหรือปฏิเสธ ทุกอย่างเป็นไปตามเดิม
- ผู้เล่นเห็นจำนวนผู้ชมที่กำลังดูอยู่
- เปิดคำแนะนำตาต่อไปได้ในห้อง: คำนวณบนเครื่องของผู้เล่นเอง แสดงเฉพาะตาของตัวเอง อีกฝ่ายไม่เห็น
- เบราว์เซอร์พยายามเก็บกุญแจที่นั่งใน `localStorage` หากบันทึกไม่ได้จะใช้ได้แค่ระหว่างเปิดหน้านี้ ปุ่ม “ออกจากห้อง” จะยกเลิกความพร้อมหรือคำขอเล่นอีกครั้งของคุณ และเก็บกุญแจไว้ตามปกติ หากใช้เครื่องร่วมกัน ให้เลือก “ลบสิทธิ์กลับเข้าเล่นบนเครื่องนี้” ก่อนยืนยันและปิดแท็บอื่นที่เปิดห้องนี้ไว้ด้วย การลบกุญแจบนเครื่องไม่ได้คืนที่นั่งให้ผู้เล่นอื่น
- ขณะอยู่ในห้อง เว็บถามสถานะประมาณวินาทีละครั้ง ถ้าซ่อนแท็บ หรือจบเกมแล้วไม่มีใครแตะหน้านั้นเกินหนึ่งนาที จะถามทุกสามวินาที เมื่อมีคนกลับมาจะถามทันที และกลับมาถามทุกวินาทีเมื่อมีอะไรเปลี่ยนหรือมีคนขอเล่นใหม่ MongoDB จะทยอยลบสถานะห้องหลังอัปเดตล่าสุด 24 ชั่วโมง

การเล่นออนไลน์ต้องมี `VITE_ONLINE=true` และปลายทาง API โหมดพัฒนาใช้ `http://localhost:3000` เป็นค่าเริ่มต้น ส่วนเว็บที่ build ต้องกำหนด URL ตามสภาพแวดล้อม หากปิดออนไลน์ ลิงก์ห้องจะพากลับไปตั้งค่าเกมในเครื่อง

ถ้าจะลองบนเครื่องตัวเอง ทำตามหัวข้อ [เริ่มใช้งาน](#เริ่มใช้งาน) ถ้าจะเปิดการเล่นออนไลน์บนเว็บจริง ทำตามหัวข้อ [วิธี deploy บน Vercel](#วิธี-deploy-บน-vercel) ส่วนที่ 2

### เล่น 3–8 คน

เลือก **เล่น → 3–8 คน** (`/multi`) ตั้งจำนวนผู้เล่นและเวลาคิดต่อคน แล้วเลือกเล่นบนเครื่องเดียวหรือสร้างห้องออนไลน์ ผู้เล่นผลัดกันวางหมากตามลำดับที่นั่งบนกระดาน 15×15 ใครเรียงหมากสีของตัวเองได้อย่างน้อย 5 ตัวติดกันก่อนชนะ ถ้ากระดานเต็มโดยไม่มีผู้ชนะจะเสมอกัน

ผู้เล่น 1–8 ใช้หมากสีดำ ขาว แดง น้ำเงิน เขียว ม่วง ส้ม และฟ้า ตามลำดับ เกมแสดงหมายเลขผู้เล่นบนหมากเป็นค่าเริ่มต้น เมื่อเปิดใช้ตัวเลือกนี้ วงแหวนจะแสดงตำแหน่งที่แนะนำให้เดิน

- **เข้าห้องออนไลน์:** สร้างห้องในส่วน “คนละเครื่อง (ออนไลน์)” แล้วส่งรหัสหรือลิงก์ให้เพื่อน ผู้เล่นได้ที่นั่งตามลำดับที่เข้าห้อง ทุกคนรวมถึงผู้สร้างห้องต้องกด “พร้อมเล่น” หากเปลี่ยนใจ กด “ยกเลิก” ได้ก่อนเกมเริ่ม เกมเริ่มอัตโนมัติเมื่อคนครบและทุกคนพร้อม ผู้ที่เข้ามาเมื่อห้องเต็มหรือเริ่มเกมแล้วจะเป็นผู้ชม
- **เริ่มก่อนห้องเต็ม:** เมื่อมีผู้เล่นอย่างน้อย 3 คนและทุกคนที่เข้ามาเล่นกดพร้อมแล้ว ผู้สร้างห้อง (ผู้เล่น 1) กดเริ่มได้ ถ้าผู้สร้างห้องออฟไลน์ครบ 30 วินาที ผู้เล่นคนอื่นกดเริ่มแทนได้ภายใต้เงื่อนไขเดียวกัน ห้องจะลดจำนวนที่นั่งลงเท่ากับจำนวนผู้เล่นที่เข้ามา
- **จับเวลา:** ก่อนเริ่มเกมหรือสร้างห้อง เลือกเวลาคิดต่อคน 3, 5 หรือ 10 นาที หรือเลือก **ไม่จับเวลา** นาฬิกาเดินเฉพาะเมื่อถึงตาของคุณ ถ้าเวลาหมด หมากเดิมยังอยู่และคนที่เหลือเล่นต่อ นาฬิกาของคนถัดไปเริ่มเดินทันทีแม้ไม่มีใครเชื่อมต่ออยู่ ผู้เล่นคนสุดท้ายที่ยังอยู่ในเกมจะชนะ
- **ระหว่างเล่นออนไลน์:** กด **ถอนตัวจากเกมนี้** เพื่อหยุดเล่นและอยู่ดูต่อ หมากเดิมของคุณยังอยู่บนกระดาน ห้องออนไลน์ไม่มีการย้อนตาหรือเวลานอก ในห้องที่ไม่จับเวลา ถ้าผู้เล่นออฟไลน์ครบ 30 วินาทีและคนอื่นรอตาของเขามาแล้ว 15 วินาที ระบบจะข้ามตานั้น เมื่อเชื่อมต่อใหม่ก็กลับมาเล่นต่อได้
- **เล่นอีกครั้ง:** ผลเกมจะแสดงอยู่จนทุกคนกด “พร้อมเล่นเกมถัดไป” จากนั้นเกมใหม่จะเริ่มโดยเลื่อนคนเดินก่อนไปหนึ่งที่นั่ง
- **รหัสห้องชุดเดียวกัน:** เซิร์ฟเวอร์ไม่ให้รหัสห้อง 3–8 คนซ้ำกับห้อง 2 คน และกลับกัน และหน้าห้องแต่ละแบบจะพารหัสของอีกแบบไปหน้าที่ถูกต้องเอง
- **ตัวช่วยคิด:** minimax และ α–β ใช้กับเกมสองฝ่ายที่ฝ่ายหนึ่งได้เท่ากับอีกฝ่ายเสีย เมื่อมีหลายคน ตัวช่วยใช้สมมติฐาน _paranoid_ (Sturtevant & Korf, 2000): ผู้ที่กำลังจะเดินเป็น MAX ส่วนผู้เล่นคนอื่นทั้งหมดเป็นทีม MIN ทีมเดียวที่ต้องการให้ MAX แพ้ การที่คนอื่นคนใดเรียงห้าได้จึงนับเป็นแพ้ เกมจึงกลับเป็นสองฝ่าย และใช้ α–β, move ordering, iterative deepening และการจำกัดเวลาชุดเดิมได้ Eval นับแนว 5 ช่องที่มีแต่หมากของผู้เล่นแต่ละคน (น้ำหนักเดียวกับ Eval สองคน) แล้วคิดคะแนนเป็นแนวของ MAX ลบแนวของคู่แข่งที่อันตรายที่สุด ข้อเสียคือมองแง่ร้ายเกินจริง (คู่แข่งจริงต่างคนต่างอยากชนะ ไม่ได้ร่วมมือกัน) และเมื่อมี n คน หนึ่งรอบมี n ply ยิ่งคนมาก การค้นยิ่งเห็นได้น้อยรอบ
- **โค้ด:** กติกาอยู่ใน `shared/multi.ts` การค้นอยู่ใน `ai/game-playing/multi.ts` (มีเทสต์ทั้งคู่) หน้าเว็บอยู่ใน `client/src/pages/MultiPlay.tsx` worker ของตัวคำนวณจะใช้การค้นแบบ paranoid เมื่อได้รับจำนวนผู้เล่นเกินสองคน

### อ่านกระดานจากรูป (neuro-symbolic)

ในหน้าวิเคราะห์ เลือกแท็บอ่านรูป แล้วเลือกไฟล์ ลาก วางจากคลิปบอร์ด หรือถ่ายรูปกระดานขาวดำ 15×15 ตรวจภาพและผู้รับก่อนกดอ่าน ตรวจตำแหน่งหมากอีกครั้งก่อนใช้กระดาน

**สถาปัตยกรรม** (แต่ละส่วนทำงานที่ไหน ตัวเลขตรงกับขั้นตอนในข้อ 10 ของหน้า `/theory`):

```mermaid
flowchart TB
  subgraph B1["เบราว์เซอร์ · client/src/vision"]
    P["รูป<br/>แคปจอ วางจากคลิปบอร์ด หรือกล้อง"] --> S["ย่อรูป<br/>JPEG ด้านยาวไม่เกิน 1280 px"]
  end
  subgraph SV["เซิร์ฟเวอร์ · ai/neuro-symbolic · เก็บ API key"]
    subgraph N["Neural · Google Gemini"]
      M["1 · ระบุตำแหน่ง<br/>มุม 4 มุมของตาราง + หมากทุกเม็ด<br/>เป็น [y, x] 0–1000 แบบ JSON"]
    end
    subgraph SY["Symbolic · TypeScript"]
      G1["2 · ด่าน 1<br/>รูปแบบคำตอบ"] --> H["3 · Homography<br/>จุดในรูป → จุดตัดที่ใกล้ที่สุด"] --> G2["4 · ด่าน 2<br/>เรขาคณิต"] --> G3["5 · ด่าน 3<br/>กติกาของเกม"]
    end
    F["6 · Feedback<br/>ส่งเหตุผลกลับ รวมไม่เกิน 3 ครั้ง"]
    M --> G1
    G1 & G2 & G3 -.->|ไม่ผ่าน| F
    F -.-> M
  end
  subgraph B2["เบราว์เซอร์"]
    C["8 · คนยืนยัน<br/>ตรวจจุดที่วงสีส้ม แก้กระดานได้"] --> E["Engine α–β<br/>ใน Web Worker"] --> MV["ตาที่แนะนำ"]
  end
  S -->|"POST /api/vision/read<br/>รูป + กระดานรอบก่อน (ถ้ามี)"| M
  G3 -->|"ผ่านครบ 3 ด่าน<br/>กระดาน + จุดที่ควรตรวจ"| C
  C -.->|"7 · ไม่บังคับ: ตัดเฉพาะกระดานแล้วอ่านใหม่"| M
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#1c1b19
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#1c1b19
  classDef person fill:#fdf1df,stroke:#b45309,color:#1c1b19
  classDef fail fill:#fde8e6,stroke:#b42318,color:#1c1b19,stroke-dasharray:4 3
  class M neural
  class G1,H,G2,G3 sym
  class C person
  class F fail
```

- **โมเดล:** Google Gemini เรียกจากเซิร์ฟเวอร์ ลอง `gemini-robotics-er-2-preview` ก่อน แล้วใช้ `gemini-3.5-flash-lite` และ `gemini-3.1-flash-lite` เป็นตัวสำรอง ตัวแรกเป็นโมเดลที่ทำมาเพื่อหาตำแหน่งของสิ่งต่าง ๆ ในรูป เมื่อทดสอบกับรูปถ่ายจริง 28 หมาก วางหมากถูกทุกเม็ด ขณะที่ `gemini-3.5-flash-lite` ผิด 3 จุด ตัวแรกใช้ฟรีได้วันละ 20 ครั้งต่อโปรเจกต์ เกินจากนั้นตัวสำรองจะตอบแทน และเป็นรุ่น preview ที่ Google อาจเปลี่ยนหรือเลิกให้บริการ ถ้าหายไป (404) ตัวสำรองจะทำงานแทน ถ้าโมเดลไม่ว่าง (503) ถูกจำกัดการเรียกหรือโควตาหมด (429) หรือไม่มีโมเดลนั้นแล้ว (404) จะลองตัวถัดไป ถ้าไม่ว่างทุกตัว เซิร์ฟเวอร์จะรอ 1.5 วินาทีแล้ววนอีกรอบ จากนั้นบอกหน้าเว็บให้ลองใหม่ภายหลัง โมเดลที่ไม่ตอบภายใน 25 วินาทีนับว่าไม่ว่าง ถ้า key ผิดหรือคำขอผิด (400/401/403) จะหยุดทันที แต่ 400 จะถามซ้ำหนึ่งครั้งโดยไม่ส่ง schema ของคำตอบก่อน เผื่อปัญหาอยู่ที่ตัวเลือกนั้น หน้าเว็บแสดงว่าแต่ละครั้งโมเดลไหนตอบ และการทดลองก็บันทึกไว้ ถ้าจะเปลี่ยนรายการ: `GEMINI_MODELS=gemini-robotics-er-2-preview,gemini-3.5-flash` (คั่นด้วยจุลภาค ตัวแรกลองก่อน)
- **ก่อนเปิด Gemini:** ตรวจ [เงื่อนไข Gemini API](https://ai.google.dev/gemini-api/terms) ทั้งวัตถุประสงค์ อายุ พื้นที่ และการคิดค่าบริการ หากกลุ่มผู้ใช้มีแนวโน้มรวมผู้ที่อายุต่ำกว่า 18 ปี ให้ปิด Gemini ไว้ บน Vercel ถ้าไม่ได้ตั้ง `GEMINI_PAID=true` ระบบจะปฏิเสธคำขอจาก EEA สวิตเซอร์แลนด์ สหราชอาณาจักร และกรณีระบุประเทศไม่ได้ ตั้งค่านี้เฉพาะเมื่อยืนยันแผนแบบชำระเงินแล้ว การตรวจประเทศเพียงอย่างเดียวยังยืนยันสิทธิ์ใช้งานไม่ได้
- **ทำไมให้ระบุตำแหน่งแทนการเขียนกระดาน:** ถ้าให้เขียนเป็นตัวอักษร 15 แถว โมเดลต้องนับเส้นเองและมักเลื่อนไป 1–2 เส้น การระบุตำแหน่งเป็นสิ่งที่โมเดลทำได้ดี ส่วนการนับให้โค้ดคำนวณ เมื่อทดสอบกับ `gemini-3.5-flash-lite` รูปแคปจอจริงจากผิด 8 จุดเหลือ 0 ในการทดสอบส่วนใหญ่ และรูปถ่าย 28 หมากจากผิด 34–37 จุดเหลือ 0–4 จุด ข้อผิดพลาดที่เหลือส่วนใหญ่คือหาหมากไม่ครบ ซึ่งกฎจำนวนหมากจับได้เฉพาะเมื่อจำนวนกลายเป็นไปไม่ได้ การอ่านซ้ำแบบซูมและการตรวจของคนจึงยังสำคัญ หมากที่ห่างจุดตัดทุกจุดเกิน 0.45 ช่องจะถูกปฏิเสธ และที่ห่างเกิน 0.35 ช่องจะถูกวงให้ตรวจ ค่าทั้งสองมาจากการวัดกับรูปจริง (หมากที่ถูกห่างได้ถึง 0.48 ช่อง ที่ผิดเริ่มที่ 0.51) และตั้งเกณฑ์ให้เข้มกว่านั้นโดยตั้งใจ เพราะถ้าปฏิเสธหมากที่ถูกก็แค่อ่านใหม่อีกรอบ แต่ถ้าปล่อยหมากที่ผิด มันจะไปอยู่บนกระดาน รูปแบบคำตอบยังถูกส่งเป็น JSON schema (structured output) ทำให้โมเดลเขียน JSON ผิดไม่ได้ ถ้าโมเดลไหนไม่รองรับ จะถามซ้ำโดยไม่ส่ง schema
- **การตั้งค่า:** เก็บ `GEMINI_API_KEY` ไว้ที่ backend เท่านั้น ลบคีย์เพื่อปิดการเรียกโมเดลจริง `VISION_MOCK=true` มีผลก่อนคีย์เสมอ หลังเปลี่ยนค่าให้ build หรือ deploy ใหม่
- **ไม่มี key:** รัน API ด้วย `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server` เพื่อลองทุกขั้นด้วยโมเดลจำลอง
- **กล้อง:** ตัวเลือกขึ้นกับกล้อง ระบบปฏิบัติการ และเบราว์เซอร์ ควรตรวจการเลือกเลนส์ โฟกัส ความละเอียด การหมุนเครื่อง การปฏิเสธสิทธิ์ และการปิดกล้องบนเครื่องจริง
- **การส่งภาพ:** เบราว์เซอร์เตรียม JPEG ในเครื่องและตรวจโหมด API ก่อนส่ง ครั้งแรกส่งภาพเต็มที่ย่อแล้ว เมื่ออ่านแบบครอบซ้ำจะส่งส่วนที่ตัดพร้อมกระดานเดิม โหมดจำลองส่งถึงเซิร์ฟเวอร์ของเว็บเท่านั้น ส่วน Gemini ส่งภาพต่อไปยัง Google และอาจเรียกซ้ำ เว็บไม่เขียนภาพลง MongoDB ควรตรวจนโยบายของผู้ให้บริการ บันทึกโฮสต์ และอายุข้อมูลแยกกัน หลีกเลี่ยงการถ่ายติดคนหรือข้อมูลส่วนตัว
- **การทดลอง:** ใส่รูปแคปจอพร้อมเฉลยใน `experiments/vision/` แล้วรัน `npm run vision:eval` เพิ่ม `-- --max-calls=6` เพื่อจำกัดจำนวนคำขอที่ส่งออกไป นับรวมการลองซ้ำด้วย (ดู README ในโฟลเดอร์นั้น)

### หน้าจอและการควบคุม

- **แตะหรือลาก:** แตะหรือคลิกปุ่มได้ทันที หรือลากนิ้ว Apple Pencil หรือเมาส์ไปตามแถบในแนวนอน จะกดค้างไว้ครู่หนึ่งเพื่อหยิบกรอบขึ้นมาก่อนแล้วค่อยเลื่อนก็ได้ กรอบจะอยู่ใต้นิ้วตลอด เมื่อปล่อยจึงจะเปลี่ยนค่า ถ้าปล่อยห่างจากแถบมาก ๆ ทั้งด้านบนหรือด้านล่าง จะคงค่าเดิมไว้ เช่น ลากจาก **4** ไป **6** ในแถบ **จำนวนผู้เล่น** หากต้องการเลื่อนหน้า ให้ปัดขึ้นหรือลง
- **คีย์บอร์ด:** กด Tab เพื่อย้ายไปยังปุ่มที่ต้องการ แล้วกด Enter เพื่อเลือกตัวเลือก หรือเปิดและปิดเมนู **ตั้งค่าเกม**
- **การเคลื่อนไหว:** เปิดโหมดลดการเคลื่อนไหวในการตั้งค่าของอุปกรณ์เพื่อข้ามแอนิเมชันของกรอบตัวเลือกและเมนู
- **ขนาดหน้าจอ:** ลองใช้ทั้งจอเล็กและจอใหญ่ในแนวตั้งและแนวนอน ตรวจข้อความเมื่อขยายขนาดและพื้นที่รอบรอยบากกับแถบโฮม
- **แนวนอน:** ในหน้าต่างแนวนอนที่กว้างอย่างน้อย 500 พิกเซล CSS และสูงไม่เกิน 560 หรือกว้างไม่เกิน 860 กระดานจะอยู่ใต้เมนูทางซ้าย ส่วนแผงควบคุมทางขวาเลื่อนแยกได้ ถ้าหน้าต่างแคบกว่านั้น แผงควบคุมจะอยู่ใต้กระดานแม้หน้าต่างจะกว้างกว่าสูง และในหน้าต่างเล็กที่สุดของ iPad จะไม่มีแถบใดค้างทับกระดาน
- **รูปลักษณ์:** ปุ่มดวงอาทิตย์ด้านบนใช้เลือกธีมสว่าง มืด หรือตามระบบ และตั้งฉากหน้าแรกให้เปลี่ยนตามวันที่ คงไว้ฤดูเดียว หรือไม่มีฉาก พร้อมเปิดหรือปิดฉากเทศกาลและภาพเคลื่อนไหว
- **ดูตำแหน่งก่อนวาง:** ใช้เมาส์ แทร็กแพด หรือปากกาที่รองรับการชี้เหนือหน้าจอ ชี้ที่จุดตัดว่างเพื่อดูหมากจาง ๆ สีของฝ่ายที่กำลังจะเดิน
- **จอรีเฟรชเรตสูง:** ลองดูความลื่นไหลบนอุปกรณ์จริงขณะเปิดคำแนะนำ เบราว์เซอร์เป็นตัวกำหนดจังหวะวาดภาพ อัตราเฟรมที่ได้จึงอาจต่างจากอัตรารีเฟรชจอ

### ภาษาของเว็บ

ปุ่มลูกโลกด้านบนใช้เปลี่ยนภาษา ครั้งแรกเว็บจะใช้ภาษาของเบราว์เซอร์ ถ้าเว็บไม่มีภาษานั้นจะขึ้นเป็นอังกฤษแบบอเมริกัน จากนั้นเบราว์เซอร์จะจำภาษาที่เลือกไว้

| ภาษา         | ชื่อในเมนู                                                             | รายละเอียด                                                                                                                             |
| ------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| ไทย          | ไทย, ลายสือไท, ⠱⠾⠽                                                   | มีแบบลายสือไทที่ใช้ตัวอักษรและตัวสะกดสมัยสุโขทัย และแบบอักษรเบรลล์                                                                                 |
| อังกฤษ        | English (US), English (UK), ⠠⠑⠝⠛⠇⠊⠎⠓, 𐐆𐑍𐑀𐑊𐐮𐑇                        | สะกดแบบอเมริกันและแบบบริติช แบบอักษรเบรลล์ และแบบอักษรเดเซเรตที่คิดขึ้นในรัฐยูทาห์ราว ค.ศ. 1850 เพื่อเขียนตามเสียงอ่าน                                    |
| เยอรมัน       | Deutsch                                                             |                                                                                                                                       |
| ดัตช์          | Nederlands                                                          | มีแบบอักษรกอทิกที่ใช้ตัว ſ อย่างหนังสือก่อนราว ค.ศ. 1800 ด้วย                                                                                     |
| ฝรั่งเศส       | Français, 𛰄𛰋𛱤𛰜𛱇                                                     | มีชวเลขของดูปลัวเยที่เขียนตามเสียง และตัวพิมพ์ซีวีลีเต ลายมือของปี 1557                                                                              |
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
| ทุมบูกา        | Chitumbuka                                                          | จากมาลาวีและแซมเบีย มีตัวสะกดใหม่ ตัวสะกดเก่า และอักษรมวังเวโก                                                                                 |
| เบมบา        | Ichibemba                                                           | จากแซมเบีย                                                                                                                             |
| ซวานา        | Setswana                                                            | จากบอตสวานาและแอฟริกาใต้                                                                                                                |
| นดาว         | ChiNdau                                                             | จากซิมบับเวและโมซัมบิก ใช้ตัวสะกดแบบซิมบับเว                                                                                                  |
| ติกรินยา       | ትግርኛ                                                                | จากเอริเทรียและตอนเหนือของเอธิโอเปีย ใช้อักษรเกอเอซ                                                                                          |
| ฮินดี          | हिन्दी, Hindi                                                        | ใช้อักษรเทวนาครี หรืออักษรละตินแบบที่พิมพ์แชต                                                                                                   |
| มราฐี         | मराठी, 𑘦𑘨𑘰𑘙𑘲                                                        | ใช้อักษรและเลขเทวนาครี หรืออักษรโมดีที่ใช้ในสำนักงานและจดหมายจนถึงราว ค.ศ. 1950                                                                  |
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
| อินโดนีเซีย     | Bahasa Indonesia, بهاس ايندونيسيا                                   | ใช้อักษรละติน หรืออักษรยาวี                                                                                                                 |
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

ทุกภาษาแปลครบทั้งเว็บ ถ้าจะแก้คำแปลหรือเพิ่มภาษา ดู[คู่มือเรื่องข้อความ](client/src/locales/README.md)

### ประเทศที่เว็บเปิด

ตอนนี้เปิดเฉพาะในประเทศไทย ผู้ที่เปิดเว็บจากที่อื่นจะเห็นหน้าที่บอกเรื่องนี้ ไม่ว่าใช้ภาษาไหน

ก่อนเปิดในประเทศอื่น ให้ดูประเทศเหล่านี้ก่อน รายการนี้นักศึกษาเป็นคนทำ ไม่ใช่นักกฎหมาย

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

Vercel บอกเว็บว่าการเชื่อมต่อมาจากประเทศใด [`client/vercel.json`](client/vercel.json) พาผู้ที่อยู่นอกไทยไปที่ [`closed.html`](client/public/closed.html) ก่อนไฟล์อื่นของเว็บ และ [`server/src/security.ts`](server/src/security.ts) ปิด API มีเทสต์คุมให้สองที่ตรงกัน ถ้าจะเปิดประเทศเพิ่มต้องแก้ทั้งสองที่ เว็บไม่บันทึกประเทศ และกั้นคนที่ใช้ VPN ของไทยไม่ได้ เครื่องมือค้นหาเข้าเว็บจากต่างประเทศเช่นกัน จึงไม่แสดงเว็บนี้ในผลค้นหา

### เริ่มใช้งาน

ใช้ Node.js รุ่นที่ระบุใน `.nvmrc` (`nvm use`) แล้วติดตั้งแพ็กเกจและเปิดเว็บจากโฟลเดอร์หลักของโปรเจกต์

```bash
npm ci --ignore-scripts
npm run dev
```

เปิด [localhost:5173](http://localhost:5173) คำสั่งเปิดเว็บจะทำงานค้างไว้ ให้ใช้หน้าต่างเทอร์มินัลอีกหน้าสำหรับสั่งตรวจโค้ด

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run bundle -w server
```

`format:check` ตรวจอย่างเดียว ถ้าจะให้ Prettier จัดรูปแบบไฟล์ให้ ใช้ `npm run format` ไฟล์เทสต์อยู่ข้างโค้ดที่ทดสอบ ชื่อลงท้ายด้วย `.test.ts`

`npm outdated` จะแสดง TypeScript ซึ่งตั้งใจยังไม่อัปเกรด เพราะรุ่น 7 ยังไม่มีส่วนที่ให้โปรแกรมอื่นเรียกใช้ ซึ่ง `typescript-eslint` และ `textsInCode.test.ts` ต้องใช้ ส่วน `@types/node` ใช้รุ่นตาม Node.js ใน `.nvmrc` ซึ่ง `engines` ใน `package.json` ทั้งสองไฟล์บอก Vercel ให้ใช้รุ่นเดียวกัน

**วิธีเขียนโค้ดของโปรเจกต์**

[`eslint.config.mjs`](eslint.config.mjs) และ [`tsconfig.base.json`](tsconfig.base.json) ตรวจเรื่องส่วนใหญ่ในนี้ให้

- ฟังก์ชันหนึ่งทำงานเดียว สั้นพอที่จะเห็นได้ในครั้งเดียว และไม่เขียนเรื่องเดิมซ้ำสองที่
- ตั้งชื่อให้รู้ว่าเป็นอะไร ชื่อตัวอักษรเดียวใช้กับตัวนับ ตำแหน่ง และสองข้างของการเปรียบเทียบเท่านั้น
- ตัวเลขและข้อความที่มีความหมายต้องมีชื่อพร้อมหน่วย เช่น `STEP_MS` และข้อเท็จจริงหนึ่งเรื่องอยู่ที่เดียว
- คอมเมนต์บอกว่าไฟล์ คลาส หรือฟังก์ชันมีไว้ทำอะไร และคนเรียกใช้ต้องรู้อะไร ไม่ใช่อธิบายทีละบรรทัด
- สิ่งที่คนอื่นไม่ต้องรู้ให้เป็น `private` ส่วนชื่อที่ขึ้นต้นด้วย `#` จะช้ากว่าในเบราว์เซอร์รุ่นเก่า
- เจอข้อผิดพลาดหนึ่งเรื่อง เพิ่มเทสต์หนึ่งข้อ

**เทสต์ในเบราว์เซอร์**

```bash
npx playwright install chromium webkit
npm run test:browser
```

คำสั่งแรกดาวน์โหลดเบราว์เซอร์สองตัว ทำครั้งเดียว และทำอีกครั้งเมื่ออัปเดต Playwright คำสั่งที่สอง build เว็บ เปิดเว็บพร้อม API ของตัวเอง (ห้องอยู่ในหน่วยความจำ และใช้โมเดลจำลองอ่านรูป) แล้วใช้งานเหมือนผู้ใช้จริงใน Chromium และ WebKit ซึ่งเป็นเอนจินของ Safari ถ้ารันบนคอมพิวเตอร์เครื่องเดียวใช้เวลาราวหนึ่งชั่วโมง ส่วนใหญ่เป็นการตรวจหน้าตาของทุกภาษา ถ้าจะตรวจภาษาเดียวใช้ `npm run test:browser -- look --grep 'th:'` เทสต์อยู่ใน `browser-tests/`

- ทุกหน้า เกมที่กำลังเล่น และห้องออนไลน์ ครบทุกภาษา บนจอ 7 ขนาด: ข้อความไม่ถูกตัด ไม่ซ้อนกัน และไม่ล้นจอ ปุ่มไม่ทับกัน และไม่มีบรรทัดที่ขึ้นต้นด้วยเครื่องหมายอย่างจุลภาคหรือ ๆ
- สีตัวอักษรอ่านออกทั้งธีมสว่างและธีมมืด และใช้ทุกหน้าได้ด้วยคีย์บอร์ดอย่างเดียว: ทุกปุ่มมีชื่อ เห็นว่าเลือกอยู่ที่ปุ่มไหน และไม่ถูกเมนูด้านบนบัง
- ธีม ฤดูกาล และทุกเทศกาลในวันของมัน รวมถึงหน้าที่เปิดค้างข้ามปีใหม่
- คู่มือ: ช่องค้นหาและปุ่มช่วยเหลือพาไปถูกหัวข้อ
- ตัวอย่างในหน้าทฤษฎีและโจทย์รูปแบบหมาก ลองจนจบ
- หน้าวิเคราะห์: จัดหมาก ขอคำแนะนำให้ฝ่ายเดียวหรือสองฝ่าย และใช้ต้นไม้เกมด้วยคีย์บอร์ด
- รูปกระดาน: ทุกวิธีที่นำรูปเข้ามา และทุกแบบที่อ่านรูปไม่สำเร็จ
- เกมบนเครื่องเดียว เกมกับบอท และเกมออนไลน์สูงสุดสี่หน้าต่าง ตั้งแต่ตาแรกจนขอเล่นอีกตา และปุ่มที่ห้องรอให้กดต้องกดได้โดยไม่ต้องเลื่อนบนจอ 9 ขนาด
- ห้องถามเซิร์ฟเวอร์บ่อยแค่ไหน: หน้าที่ซ่อนหรือเปิดทิ้งไว้ถามน้อยลง โดยไม่ขึ้นว่าออฟไลน์และไม่รู้ช้าตอนเริ่มเล่นใหม่
- กล้อง โดยจำลองเลนส์ของมือถือและกล้องของ Mac: เลือกกล้องตัวไหน กล้องที่ไม่ได้รับอนุญาต มีแอปอื่นใช้อยู่ หรือหลุดไป และกล้องดับเมื่อเลิกใช้
- ตอนที่มีปัญหา: แตะรัวสองที หมุนจอ เน็ตหลุด เซิร์ฟเวอร์ปิดห้องออนไลน์ เว็บไม่ยอมขึ้น เบราว์เซอร์ที่ไม่เก็บข้อมูล และแท็บที่เปิดค้างไว้ตอนเว็บขึ้นเวอร์ชันใหม่
- เบราว์เซอร์รุ่นเก่า: เปิดทุกหน้าโดยไม่มีคำสั่งที่ Safari 14 ยังไม่มี
- สิ่งที่เสียเวลาหรือเสียเน็ตเปล่า: ขนาดที่ดาวน์โหลดในหน้าแรก ฟอนต์ของเมนูภาษา และการจัดหน้าซ้ำโดยไม่จำเป็น

ถ้าจะรันไฟล์เดียวในเบราว์เซอร์เดียว ใช้ `npm run test:browser -- rooms --project=webkit` เทสต์ชุดนี้ใช้แทนมือถือจริงไม่ได้ เพราะไม่ได้ตรวจกล้องจริง การอ่านรูปจริง จอ 120 Hz และจอพับ

[GitHub Checks](.github/workflows/checks.yml) รันคำสั่งทั้งหมดนี้เมื่อพุชโค้ดไปยัง `dev`, `feat/…`, `fix/…`, `refactor/…` หรือ `docs/…` หรือเปิด PR เข้า `dev` พร้อมกับ `npm run vision:eval -- --mock` (การทดลองอ่านรูปด้วยโมเดลจำลอง) และ `npm audit` อีกงานหนึ่งติดตั้งและ build เว็บกับเซิร์ฟเวอร์แยกจากโฟลเดอร์ของตัวเองแบบเดียวกับ Vercel ถ้า `package.json` ไหนลืมประกาศแพ็กเกจจะรู้ก่อนเข้า `dev` และมีอีกงานที่รัน `npm run test:stores` กับ MongoDB จริงซึ่งเปิดไว้เฉพาะตอนตรวจ เมื่อ build เว็บ ระบบจะรวมใบอนุญาตของแพ็กเกจและฟอนต์ไว้ใน `THIRD_PARTY_NOTICES.txt` หลังนำเว็บขึ้นใช้งาน ให้ลองเปิดไฟล์นี้จากหน้าอ้างอิง

บน GitHub เทสต์ในเบราว์เซอร์แบ่งไปรันบน 18 เครื่องพร้อมกัน การตรวจทั้งหมดจึงใช้เวลาราวเจ็ดนาที แต่ละเครื่องใช้ image ของ Playwright ที่มีเบราว์เซอร์อยู่แล้ว เมื่ออัปเกรด `@playwright/test` ให้เปลี่ยนเวอร์ชันของ image ในคอมมิตเดียวกันด้วย

ถ้าเทสต์ในเบราว์เซอร์ไม่ผ่านบน GitHub ดูภาพตอนที่พลาดได้ที่ **Artifacts** ในหน้าของการรันนั้น เก็บไว้ 7 วัน Vercel ไม่รอผลตรวจ เมื่อพุชเข้า `dev` เว็บ dev จะอัปเดตแม้เทสต์ไม่ผ่าน

**ลองห้องออนไลน์และอ่านรูปในเครื่อง**

1. เปิดเทอร์มินัลอีกหน้าสำหรับ API แล้วรัน `MONGODB_URI_DEV='' VISION_MOCK=true npm run dev:server`
2. เปิดเว็บหรือหยุดแล้วเปิดใหม่ด้วย `VITE_ONLINE=true VITE_API_URL=http://localhost:3000 npm run dev`
3. เปิด [สถานะ API](http://localhost:3000/api/health) แล้วตรวจว่าขึ้น `local`, `memory` และ `mock`
4. เข้าห้องจากสองเบราว์เซอร์ หรือจากหน้าต่างปกติกับหน้าต่างไม่ระบุตัวตน เพราะสองแท็บในเบราว์เซอร์เดียวกันใช้ token เดียวกัน

ห้องอยู่ในหน่วยความจำ ถ้ารีสตาร์ต API ห้องจะหาย ใช้ภาพกระดานจำลองเมื่อลองอ่านรูป ถ้าจะเปิดโหมดออนไลน์ไว้ตลอด ให้ใส่ `VITE_ONLINE=true` ใน `client/.env.local`

**ก่อน merge**

- ลองกดย้อนกลับแล้วเลือก **เล่นต่อ** ให้ครบทั้ง 3 โหมดบนเครื่องเดียว (2 คน กับบอท และ 3–8 คน)
- สลับภาษาระหว่างค้นหาในคู่มือ และลองใช้คีย์บอร์ดเลือกตาเดินในต้นไม้เกม
- ใช้โปรไฟล์เบราว์เซอร์แยกกันเพื่อทดสอบเข้าห้อง รีโหลด ออกแล้วกลับเข้าห้อง ทั้งแบบเก็บและลบสิทธิ์ที่บันทึกไว้

### โครงโปรเจกต์ (monorepo, npm workspaces)

```
ai/       โค้ด AI ทั้งหมด (ไม่มีหน้าจอ ไม่มีโค้ดเครือข่าย) ดู ai/README.md
  game-playing/engine.ts      การค้นสำหรับสองคน
  game-playing/multi.ts       3–8 คน: paranoid α–β (มองผู้เล่นคนอื่นทั้งหมดเป็นทีมเดียว)
  game-playing/alphaBeta.ts   minimax, α–β และ cutoff ใช้กับการค้นทั้งสองแบบ
  game-playing/deepening.ts   iterative deepening และการจำกัดเวลา ใช้กับการค้นทั้งสองแบบ
  game-playing/position.ts    Eval และ move ordering
  neuro-symbolic/             อ่านกระดานจากรูป: คำสั่งให้โมเดล ด่านตรวจ และการส่งเหตุผลกลับ
shared/   rules.ts            กติกา: winningLine, isValidMove (ใช้ทั้ง client และ server)
          multi.ts            ลำดับตาและผลแพ้ชนะของเกม 3–8 คน
          room.ts             type ของ API ห้องออนไลน์
          multiroom.ts        type ของ API ห้อง 3–8 คน
          text.ts             การตัดบรรทัด: ให้ตัวเลขอยู่ติดกับสิ่งที่นับ
          lineBreaks.ts       กฎเพิ่มของแต่ละภาษา
          check.ts, time.ts   ตรวจว่าเป็นจำนวนเต็มในช่วงที่กำหนด และวินาทีกับนาทีเป็นมิลลิวินาที
client/   Vite + React + TypeScript (ตัวเว็บ)
  src/App.tsx                 เมนู ส่วนท้าย และที่อยู่ของทุกหน้า
  src/ai-worker/              รันตัวคำนวณใน Web Worker หน้าเว็บจะได้ไม่ค้าง
  src/analysis/               หน้าวิเคราะห์: ตำแหน่งหมาก เครื่องมือ คำแนะนำ และต้นไม้ของเกม
  src/vision/                 คุมกล้อง ย่อรูป แล้วส่งให้เซิร์ฟเวอร์อ่าน
  src/components/             กระดาน นาฬิกา แผงคำแนะนำ เมนู และตัวรับรูปที่ใช้ร่วมกัน
  src/locales/                ข้อความบนเว็บ ภาษาละโฟลเดอร์ วิธีเพิ่มภาษาอยู่ใน README.md ข้างใน
  src/i18n/                   โหลดภาษาและฟอนต์ของภาษานั้น ใส่ค่าและพหูพจน์ และตรวจให้ทุกโฟลเดอร์ตรงกัน
  src/local/                  สถานะเกมในเครื่อง นาฬิกา และการตรวจตาเดิน
  src/manual/                 ช่องค้นหาและหัวข้อของคู่มือ
  src/pages/                  หน้าจอและการโต้ตอบกับผู้ใช้
  src/references/             ที่มาของคำในแต่ละภาษา
  src/scenery/                ฉากฤดูกาลและเทศกาลของหน้าแรก วันที่ที่ใช้ และหน้า /admin สำหรับทดลองฉาก
  src/data/                   ตำแหน่งตัวอย่างและสีหมาก
  src/online/                 เรียก API จัดการที่นั่งและสถานะห้อง รวมถึงปุ่มที่ห้องทั้งสองแบบใช้ร่วมกัน
    roomLink.ts               เข้าห้องแล้วคอยถามสถานะล่าสุดของห้อง
    useRoomMoves.ts           ยืนยันการวางหมากและแสดงคำแนะนำในเครื่องผู้เล่นทั้งสองโหมดออนไลน์
    moveAdvice.ts             เก็บสถิติการใช้คำแนะนำในแต่ละตาที่เซิร์ฟเวอร์ยืนยัน
    roomTransport.ts          ส่งคำขอของห้อง กำหนดเวลารอและข้อผิดพลาด
    pollPace.ts               กำหนดว่าห้องถามเซิร์ฟเวอร์บ่อยแค่ไหน และเมื่อไรถามน้อยลงได้
  src/styles/                 แยกกฎไว้ใน base/ และ studio/ โดยกำหนดลำดับโหลดใน styles.css และ studio.css
  src/theory/                 ตัวอย่างโต้ตอบและข้อมูลแผนภาพหน้าทฤษฎี
server/   Express + TypeScript
  src/app.ts                  รวม middleware และ route ทั้งหมด
  src/local.ts                รัน API ในเครื่อง
  src/game.ts                 ตรรกะของห้อง 2 คน เขียนเป็น pure function
  src/multigame.ts            ตรรกะของห้อง 3–8 คน เขียนเป็น pure function
  src/roomRoutes.ts           route ของห้องทั้งสองแบบ: ตอบสถานะ เข้าห้อง สั่งการ และลองบันทึกใหม่เมื่อมีการแก้ไขพร้อมกัน
  src/rooms.ts                ส่วนที่มีเฉพาะห้อง 2 คน (/api/rooms)
  src/multirooms.ts           ส่วนที่มีเฉพาะห้อง 3–8 คน (/api/multi)
  src/roomResult.ts           สิ่งที่แต่ละคำสั่งในห้องรับและคืน: สถานะห้องใหม่หรือข้อผิดพลาด
  src/store.ts                ที่เก็บห้องและ log ต้องทำอะไรได้บ้าง
  src/mongoStore.ts           เก็บใน MongoDB
  src/memoryStore.ts          เก็บในหน่วยความจำ สำหรับเทสต์และรันในเครื่อง
  src/defaultStore.ts         เลือกที่เก็บและฐานข้อมูลตามสภาพแวดล้อม
  src/deployment.ts           เซิร์ฟเวอร์รันอยู่ที่ไหน: เว็บจริง พรีวิว หรือในเครื่อง
  src/log.ts                  ฟิลด์ของเหตุการณ์และของเกมที่จบแล้ว (ดูหัวข้อการเก็บ log)
  src/multiLog.ts             สร้างบันทึกเหตุการณ์และสรุปผลเกม 3–8 คน
  src/http.ts, status.ts      ตัวช่วยของ route และรหัสสถานะ HTTP
  src/roomCodes.ts            สร้างรหัสห้องใหม่ ตัวสุดท้ายแยกห้องสองแบบออกจากกัน
  src/presence.ts             ใครยังอยู่ในห้อง: การถามเซิร์ฟเวอร์ของผู้เล่นและผู้ชม
  src/security.ts             security header และประเทศที่เปิดเว็บ
  src/rateLimits.ts           การจำกัดจำนวนคำขอ และการแยกผู้ใช้แต่ละราย
  src/tokens.ts               token ของที่นั่งและค่าแฮช
  src/vision.ts               route อ่านกระดานจากรูป
  src/visionModel.ts          เลือกโมเดลที่อ่านรูป: Gemini ตัวจำลอง หรือไม่มี
  src/gemini.ts               เรียก Gemini และใช้โมเดลถัดไปเมื่อตัวหลักไม่ว่าง
  src/pictures.ts             ตรวจว่าไฟล์ที่ส่งมาเป็นรูปจริง
  src/regions.ts              ประเทศที่เงื่อนไขของ Gemini ให้ใช้แบบเสียเงินเท่านั้น
  scripts/bundle.mjs          รวมเซิร์ฟเวอร์เป็นไฟล์เดียวสำหรับ Vercel
  scripts/serve-bundle.mjs    รันไฟล์ที่รวมแล้วบนเครื่อง
  scripts/vision-eval.ts      การทดลองอ่านกระดาน
  api/index.js                จุดเข้าของ Vercel (โหลดไฟล์ที่รวมแล้ว)
browser-tests/                เทสต์ Playwright ที่ใช้เว็บจริงเหมือนผู้ใช้ (ดูหัวข้อเทสต์ในเบราว์เซอร์)
  support/host.ts             เว็บเซิร์ฟเวอร์ที่ตอบเหมือน Vercel และทำไฟล์หายได้
  support/look.ts             หาข้อความที่ถูกตัด ถูกทับ หรืออ่านยาก
  support/visitor.ts          ผู้ใช้หนึ่งคน มีภาษา ขนาดจอ และเมาส์หรือนิ้ว
experiments/vision/           รูปแคปจอพร้อมเฉลยสำหรับการทดลอง
```

### วิธี deploy บน Vercel

เว็บนี้คือ Vercel 2 โปรเจกต์ที่สร้างจาก repo เดียวกัน โปรเจกต์แรกอย่างเดียวก็ใช้ได้ทุกอย่าง ยกเว้นการเล่นออนไลน์และการอ่านกระดานจากรูป

| Project  | Root Directory | คืออะไร                      | จำเป็นสำหรับ                     |
| -------- | -------------- | --------------------------- | ------------------------------ |
| Frontend | `client`       | ตัวเว็บ                       | ทุกอย่าง                         |
| Backend  | `server`       | API ของห้องออนไลน์และการอ่านรูป | การเล่นออนไลน์ การอ่านกระดานจากรูป |

ตัวอย่างด้านล่างสมมติว่า frontend อยู่ที่ `https://my-gomoku.vercel.app` และ backend อยู่ที่ `https://my-gomoku-api.vercel.app` ให้ใช้ที่อยู่จริงของคุณแทน

#### ส่วนที่ 1: ตัวเว็บ (ไม่ต้องมีฐานข้อมูล)

1. Push repo ขึ้น GitHub
2. ใน Vercel กด **Add New → Project** แล้วเลือก repo นี้
3. ตั้ง **Root Directory** เป็น `client` และ **Framework Preset** เป็น **Vite**
4. ที่เหลือไม่ต้องแก้ ไม่ต้องใส่ Environment Variables แล้วกด **Deploy**

ถ้าไม่ได้ตั้ง API ตอน build จะเล่นบนเครื่องและวิเคราะห์ตาเดินได้ ส่วนห้องออนไลน์และการอ่านรูปจะใช้ไม่ได้

#### ส่วนที่ 2: เปิดการเล่นออนไลน์

ทำตามลำดับนี้ ถ้าเปิดโหมดออนไลน์ก่อน backend พร้อม ปุ่มสร้างห้องจะขึ้นมาแต่กดแล้วใช้ไม่ได้

**ขั้นที่ 1 สร้างฐานข้อมูล (MongoDB Atlas)**

1. สร้าง cluster ฟรีแบบ **M0** ตั้งชื่ออะไรก็ได้
2. สร้างผู้ใช้ฐานข้อมูลแยกตามสภาพแวดล้อม ให้สิทธิ์เฉพาะฐานและงานที่จำเป็น รวมถึงการสร้างดัชนี
3. จำกัด [IP access list ของ Atlas](https://www.mongodb.com/docs/atlas/security/ip-access-list/) ให้รับเฉพาะ IP ขาออกที่เชื่อถือได้ หรือใช้เครือข่ายส่วนตัว ตรวจว่า backend เชื่อมต่อได้ก่อนเปิดห้อง
4. กด **Connect → Drivers:** คัดลอก connection string ที่ขึ้นต้นด้วย `mongodb+srv://` แล้วแทน `<db_password>` ด้วยรหัสผ่านจริง

API จะเตรียมคอลเลกชันและดัชนีเมื่อเริ่มใช้งาน ตรวจสิทธิ์โดยสร้างห้องชั่วคราวในระบบทดสอบที่แยกไว้

**ขั้นที่ 2 สร้างโปรเจกต์ backend**

1. ใน Vercel กด **Add New → Project** แล้วเลือก **repo เดิม**อีกครั้ง
2. ตั้ง **Root Directory** เป็น `server` และ **Framework Preset** เป็น **Other**
3. ตั้งค่าต่อไปนี้เฉพาะ **Production** ปิด Gemini ไว้จนกว่าจะตรวจกลุ่มผู้ใช้ เงื่อนไขบริการ และการจัดการข้อมูลเรียบร้อย

   | ชื่อ               | ค่า                                                   | ประเภท |
   | ---------------- | ---------------------------------------------------- | ------ |
   | `MONGODB_URI`    | connection string จากขั้นที่ 1                           | Secret |
   | `CLIENT_ORIGIN`  | `https://my-gomoku.vercel.app` (ที่อยู่ของ **frontend**) | Config |
   | `GEMINI_API_KEY` | ไม่บังคับ: เปิดการอ่านกระดานจากรูป                         | Secret |

4. กด **Deploy**

**ขั้นที่ 3 ตรวจ backend**

เปิด `https://my-gomoku-api.vercel.app/api/health` ตัวอย่างนี้ตั้งค่าห้องออนไลน์แล้วและปิดการอ่านรูปไว้

```json
{
  "ok": true,
  "store": "mongodb",
  "env": "production",
  "vision": "off",
  "visionModels": []
}
```

Health แสดงค่าที่ระบบเลือกใช้ แม้เห็น `store: mongodb` ก็ยังต้องทดสอบการเชื่อมต่อโดยสร้างห้องและกลับเข้าห้องทดสอบ `disabled` หมายถึงปิดห้องไว้หรือตั้งค่าไม่ครบ `memory` ใช้ได้เฉพาะตอนรันในเครื่องโดยไม่มีฐานข้อมูล ส่วนสถานะอ่านรูปดูที่ `vision`

**ขั้นที่ 4 บอก frontend ว่า backend อยู่ที่ไหน**

ที่โปรเจกต์ **frontend** เข้า **Settings → Environment Variables** แล้วเพิ่ม 2 ตัว เลือกประเภท **Config** ทั้งคู่:

| ชื่อ             | ค่า                                                      |
| -------------- | ------------------------------------------------------- |
| `VITE_API_URL` | `https://my-gomoku-api.vercel.app` (ที่อยู่ของ **backend**) |
| `VITE_ONLINE`  | `true`                                                  |

Vercel จะเตือนว่าค่าที่ขึ้นต้นด้วย `VITE_` มองเห็นได้จากเบราว์เซอร์ สำหรับสองตัวนี้ไม่เป็นไร ตัวหนึ่งเป็นที่อยู่สาธารณะ อีกตัวเป็นแค่คำว่า `true`

**ขั้นที่ 5 Redeploy frontend**

เข้า **Deployments →** กด `⋯` ที่รายการล่าสุด **→ Redeploy** โดยเลือก environment เป็น Production ถ้าข้ามขั้นนี้ เว็บจะไม่เปลี่ยน เพราะค่า `VITE_` ถูกฝังลงในเว็บตอน build

เปิด เล่น → ออนไลน์ แล้วลองสร้างห้องในระบบทดสอบ

#### กติกาของที่อยู่ (URL)

ปัญหาส่วนใหญ่มาจากตัวแปรที่อยู่สองตัวนี้ จำง่าย ๆ ว่าแต่ละตัวเก็บที่อยู่ของ**อีกโปรเจกต์หนึ่ง**

- ขึ้นต้นด้วย `https://`
- ไม่มี `/` ปิดท้าย และไม่มี `/api`
- ใช้ที่อยู่หลักแบบสั้นของโปรเจกต์ (ดูได้ที่ช่อง **Domains** ในหน้า Overview) ไม่ใช่ที่อยู่ยาวที่มีรหัสสุ่ม ซึ่ง Vercel สร้างให้ทุกครั้งที่ deploy เพราะที่อยู่แบบนั้นจะใช้ไม่ได้ตั้งแต่ deploy รอบถัดไป

#### หลัง deploy ครั้งแรก

- **ลำดับการปล่อยรุ่น:** ลง API ก่อนแล้วตามด้วยหน้าเว็บ หน้าเว็บรุ่นเก่าที่ไม่ส่ง `expectedMode` จะอ่านรูปผ่าน Gemini ไม่ได้หลังเปลี่ยน API ให้รีเฟรชแท็บเก่า หากย้อนรุ่น ให้ปิดการอ่านรูปจนกว่าทั้งสองฝั่งเป็นรุ่นที่เข้ากันได้
- **แก้ Environment Variables:** ต้อง Redeploy โปรเจกต์นั้น ฝั่ง frontend ต้องทำทุกครั้ง ส่วนฝั่ง backend การ Redeploy ก็เป็นวิธีที่แน่นอนที่สุดให้ค่าใหม่มีผล
- **เปลี่ยนรหัสผ่านฐานข้อมูล:** แก้ `MONGODB_URI` ที่โปรเจกต์ backend แล้ว Redeploy
- **ปิดห้องออนไลน์:** ตั้ง `ROOMS_DISABLED=true` ที่ backend แล้ว deploy ใหม่ API ห้องจะตอบ HTTP 503 หากต้องการซ่อนเมนูด้วย ให้ลบ `VITE_ONLINE` แล้ว build หน้าเว็บใหม่

#### บรานช์และ Preview

ตรวจชื่อบรานช์ที่กำหนดเป็น Production และสภาพแวดล้อมของทั้งสองโปรเจกต์ ชื่อบรานช์อย่างเดียวระบุฐานข้อมูลหรือบริการที่ใช้งานจริงไม่ได้

- **บรานช์ที่ deploy:** เฉพาะ `main` กับ `dev` ตั้งไว้ที่ `git.deploymentEnabled` ใน `client/vercel.json` และ `server/vercel.json` เพราะแผนฟรี deploy ได้วันละ 100 ครั้งรวมทุกโปรเจกต์ ลองงานในบรานช์อื่นด้วย `npm run dev` หรือดูที่เว็บ dev หลัง merge
- **ข้อมูล:** Production ใช้ `MONGODB_URI` กับฐาน `gomoku` ส่วนระบบอื่นให้ตั้งทั้ง `MONGODB_URI_DEV` และ `MONGODB_DB_DEV` เช่น `gomoku_dev` ใช้บัญชีทดสอบแยกและตรวจที่เก็บข้อมูลเดิมก่อนเปลี่ยน หากตั้งค่า Preview ไม่ครบ ระบบจะปิดห้องออนไลน์
- **Preview:** เมื่อ `VERCEL_ENV=preview` หน้าเว็บใช้เฉพาะ `VITE_PREVIEW_API_URL` ซึ่งต้องชี้ไปที่ API ทดสอบผ่าน HTTPS เว้นว่างเพื่อปิดส่วนที่ต้องใช้ API ตั้ง `VITE_ONLINE=true` เพื่อเปิดห้อง และตั้ง `CLIENT_ORIGIN` ที่ API ทดสอบให้ตรงกับหน้าเว็บ ใช้ `VISION_MOCK=true` หรือปิดอ่านรูปไว้ หากจะใช้ Gemini จริงใน Preview ต้องตั้งคีย์แยกและ `GEMINI_PREVIEW_ENABLED=true`
- **ทดลองฉาก:** เปิด `/admin` → **เครื่องมือผู้ดูแล** ได้บนเครื่องตัวเอง (`npm run dev`) หรือบน Vercel Preview ของบรานช์ `dev` เท่านั้น เว็บจริงไม่มีหน้านี้ ทุกคนที่เข้าถึง Preview ได้สามารถลองฤดูและเทศกาลในแท็บของตัวเองได้ ตัวเลือกอยู่ใน URL และไม่มีผลกับหน้าแรกปกติ
- **การเข้าถึง:** ลองเปิดทั้งเว็บและ API โดยไม่ลงชื่อเข้าใช้เพื่อตรวจการจำกัดสิทธิ์ ตรวจปลายทาง API ที่ build แล้ว CORS และ health จากนั้นยืนยันว่าห้องจำลองถูกเขียนเฉพาะในฐานทดสอบ ก่อนเปิดสาธารณะให้กำหนดอายุข้อมูล วิธีลบ ช่องทางติดต่อ โควตา และสิทธิ์เข้าถึงบันทึก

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

#### backend ถูก build อย่างไร

ไม่ต้องตั้งค่าอะไร แต่อธิบายไว้สำหรับคนที่สงสัย: Vercel รัน TypeScript ของเซิร์ฟเวอร์ตรง ๆ ไม่ได้ เพราะโค้ด import ไฟล์ `.ts` และโฟลเดอร์ `shared/` สคริปต์ `vercel-build` (`server/scripts/bundle.mjs`) จึงรวมเซิร์ฟเวอร์เป็นไฟล์เดียว `server/dist/app.cjs` ก่อน แล้ว `server/api/index.js` โหลดไฟล์นั้น ส่วน `server/vercel.json` ตั้งให้ฟังก์ชันรันที่สิงคโปร์ (`sin1`) เพื่ออยู่ใกล้ฐานข้อมูล ถ้า cluster ของคุณอยู่ที่อื่น ให้แก้ region ในไฟล์นั้น ถ้าอยากรันไฟล์ที่รวมแล้วบนเครื่อง: `cd server && npm run bundle && npm start` (http://localhost:3001)

### ความปลอดภัย

เว็บนี้ไม่มีบัญชีผู้ใช้และไม่มีรหัสผ่าน สิ่งที่ต้องป้องกันคือใครถือที่นั่งไหน ฐานข้อมูล และโควตาการอ่านรูป ตรวจตาม OWASP Top 10 และรายการของ DVWA (brute force, injection, CSRF, file inclusion และ upload, session ID ที่เดาได้, XSS, การเข้ารหัสที่อ่อน)

- **ที่นั่ง:** เปิดด้วย token สุ่มขนาด 128 บิต (สร้างด้วย `crypto` ของ Node หรือ `crypto.getRandomValues` ของเบราว์เซอร์) ฐานข้อมูลเก็บเฉพาะค่า SHA-256 ของ token และเทียบค่าด้วยเวลาคงที่ ถ้าข้อมูลในฐานข้อมูลรั่ว ก็เอาไปนั่งแทนใครไม่ได้
- **การเข้าถึง:** ส่งกุญแจที่นั่งในส่วนหัว `Authorization` ส่วน CORS จำกัดต้นทางในเบราว์เซอร์ ต้องควบคุมการเข้าถึง API แยกด้วย สคริปต์จากต้นทางเดียวกับเว็บอ่านกุญแจที่เก็บไว้ได้ ดู [คำแนะนำ OWASP เรื่อง local storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage)
- **จำกัดจำนวนคำขอ** (`server/src/rateLimits.ts`) ต่อหนึ่งผู้ใช้:

  | อะไร            | จำกัด                                                   |
  | --------------- | ------------------------------------------------------ |
  | คำขอใด ๆ ถึง API | 20,000 ครั้งต่อนาที (กันการถล่ม: ราว 300 อุปกรณ์ที่ดึงข้อมูลพร้อมกัน) |
  | ค้นรหัสห้องที่ไม่มีอยู่  | 120 ครั้งต่อนาที จากนั้นถูกปฏิเสธก่อนอ่านฐานข้อมูล                 |
  | สร้างห้อง         | 300 ครั้งทุก 10 นาที                                       |
  | อ่านรูป           | 20 ครั้งทุก 10 นาที                                        |

  ระบบจำกัดคำขอใช้ค่าแฮชของ IP (ถ้าเป็น IPv6 ใช้เครือข่าย /64) ร่วมกับกุญแจในหน่วยความจำ ผู้ใช้เครือข่ายเดียวกันอาจใช้โควตาร่วมกัน แต่ละอินสแตนซ์นับแยกและเริ่มใหม่เมื่อรีสตาร์ต ก่อนเปิดสาธารณะให้กำหนดโควตารวมและเพดานค่าใช้จ่ายกับผู้ให้บริการ

- **รับคนพร้อมกันได้เท่าไร** (วัดเมื่อธันวาคม 2026 ด้วยผู้ใช้จำลอง 100 ถึง 3,000 คน บนโน้ตบุ๊กและฐานข้อมูลจำลอง): ตัว API ตอบคน 3,000 คนใน 500 ห้องได้โดยไม่มีข้อผิดพลาด 99% ของคำขอตอบภายใน 30 ms ตัวที่จำกัดคือโฮสติ้ง แต่ละคนที่กำลังเล่นทำให้เกิดคำขอราว 1.1 ครั้งและใช้ฐานข้อมูลราว 1.6 ครั้งต่อวินาที (หน้าที่ซ่อนหรือเปิดทิ้งไว้ใช้คำขอหนึ่งในสามและฐานข้อมูลราวครึ่งหนึ่ง) cluster ฟรีของ Atlas ซึ่งถูกหน่วงเมื่อเกิน [100 ครั้งต่อวินาที](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) จึงรับคนในห้องพร้อมกันได้ราว 60 คน รวมผู้ชม ส่วน [การเรียกฟังก์ชันหนึ่งล้านครั้งต่อเดือน](https://vercel.com/docs/functions/usage-and-pricing) ของแพ็กเกจฟรีของ Vercel พอสำหรับคนหนึ่งคนอยู่ในห้องราว 250 ชั่วโมง เกมบนเครื่องเดียวและหน้าวิเคราะห์ไม่ใช้เซิร์ฟเวอร์

- **ข้อมูลขาเข้า:** รหัสห้องต้องเป็นตัวอักษรของรหัสห้อง 5 ตัว ช่องต้องเป็นจำนวนเต็มบนกระดาน ตัวเลือกต้องเป็นค่าที่อนุญาต และข้อมูลคำแนะนำถูกสร้างใหม่ทีละช่อง คำสั่งฐานข้อมูลสร้างจากค่าที่ตรวจแล้วเท่านั้น จึงไม่มี NoSQL injection ขนาดคำขอจำกัด 10 KB (รูป 8 MB) และรูปต้องขึ้นต้นเหมือนไฟล์ PNG, JPEG หรือ WebP จริง ไม่ใช่แค่อ้างว่าเป็น
- **ข้อมูลขาออก:** React escape ข้อความทั้งหมด และเว็บไม่แทรก HTML ไม่รันโค้ดจากข้อความ และไม่เรียกคำสั่ง shell ข้อผิดพลาดจากบริการโมเดลบันทึกใน log ของเซิร์ฟเวอร์เท่านั้น ผู้ใช้เห็นข้อความทั่วไป
- **Header:** API ส่ง `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`, CSP ที่ไม่อนุญาตอะไรเลย และ HSTS บน Vercel และไม่บอกชื่อ framework เว็บที่ build แล้วมี Content Security Policy (สคริปต์จากเว็บนี้เท่านั้น ส่งข้อมูลได้เฉพาะเว็บนี้และ API) และ `client/vercel.json` เพิ่มการกันฝังเว็บใน frame, `Permissions-Policy` (กล้องใช้ได้เฉพาะเว็บนี้), `Referrer-Policy`, `Cross-Origin-Opener-Policy` และ HSTS
- **ความพร้อมใช้งาน:** ถ้าเชื่อมฐานข้อมูลล้มเหลว API จะลองใหม่ได้ในคำขอถัดไป เมื่อปิดห้องไว้ API ห้องจะตอบ 503 แยกจากการอ่านรูป หน้าเว็บจะหยุดลองซ้ำอัตโนมัติและเก็บกุญแจที่นั่งไว้ คำขอของห้องแต่ละครั้งมีเวลารอจำกัด คือ 4 วินาทีเมื่ออ่านสถานะห้อง และ 10 วินาทีเมื่อผู้เล่นทำรายการ การอ่านสถานะจะลองใหม่เอง ส่วนรายการที่ไม่สำเร็จจะขึ้นข้อความให้ผู้เล่นลองอีกครั้ง
- **แพ็กเกจ:** ใช้ lockfile และตรวจ `npm audit` ประกาศด้านความปลอดภัยของ Node.js รวมถึงรุ่นที่โฮสต์ใช้งานก่อนปล่อยแต่ละรุ่น CI จะไม่ผ่านเมื่อ npm พบประกาศระดับสูงหรือวิกฤต
- **ความลับ:** อยู่ใน `server/.env` (ไม่เคยคอมมิต) และตัวแปรของ Vercel เท่านั้น ถ้าค่าใดเคยถูกแสดงที่อื่น ให้เปลี่ยนใน MongoDB Atlas หรือ Google AI Studio แล้วอัปเดตใน Vercel

### การเก็บ log

API บันทึกการเล่นออนไลน์เพื่อวิเคราะห์ เกมในเครื่องและการค้นหาตาเดินทำงานในเบราว์เซอร์ ส่วนการอ่านรูปใช้ API ที่ตั้งไว้ตามรายละเอียดข้างต้น

บันทึกเหตุการณ์และสรุปเกมมีตัวระบุห้อง ตาเดิน เวลา และข้อมูลการใช้คำแนะนำ บันทึกเกมไม่เก็บกุญแจที่นั่งดิบ สถานะห้องเก็บค่าแฮช ตรวจบันทึกของโฮสต์และผู้ให้บริการแยกกัน ก่อนเปิดใช้งานให้ระบุผู้มีสิทธิ์เข้าถึง ระยะเวลาเก็บ วิธีลบ และช่องทางติดต่อเรื่องข้อมูล

คอลเลกชัน MongoDB ที่ `server/src/mongoStore.ts` ใช้งาน

| Collection            | หนึ่งเอกสารต่อ                               | ถูกลบอัตโนมัติ               |
| --------------------- | ----------------------------------------- | ------------------------ |
| `events`              | หนึ่งเหตุการณ์ เรียงตามเวลา                    | ไม่ลบ                     |
| `gamesV2`             | เกมที่จบในห้องใหม่ แยกด้วย `roomId` และ `game` | ไม่มี TTL                  |
| `games`               | เกมที่จบในห้องรุ่นเก่าที่ไม่มี `roomId`             | ไม่มี TTL                  |
| `rooms`, `multirooms` | สถานะห้องและแฮชกุญแจที่นั่ง                     | TTL 24 ชั่วโมงหลังอัปเดตล่าสุด |

ระบบพยายามเขียนบันทึกหลังบันทึกสถานะห้องสำเร็จ หากเขียนล้มเหลว เหตุการณ์หรือสรุปเกมอาจไม่ครบ การอัปเกรดจะคงข้อมูลและดัชนีเดิมไว้ ใช้ `roomId` แยกห้องใหม่ที่นำรหัสสั้นมาใช้ซ้ำ ตรวจข้อมูลเก่าแยกต่างหาก

#### ประเภทของเหตุการณ์

| `type`            | เกิดเมื่อ                                                         | `color`                        | ฟิลด์เพิ่ม                                                             |
| ----------------- | -------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `create`          | สร้างห้อง                                                        | สีของผู้สร้าง                      | `minutes`, `first` (`me` / `opponent` / `random`)                  |
| `join`            | ผู้เล่นใหม่เข้าห้อง                                                  | ผู้เล่นที่เข้าห้อง                    |                                                                    |
| `move`            | วางหมาก (ทุกตา ไม่มีข้อยกเว้น)                                      | ผู้วาง                           | `ply`, `cell`, `label`, `thinkMs`, `clock`, `advice`, `adviceBest` |
| `undo_request`    | ขอย้อนตาล่าสุดของตัวเอง                                            | ผู้ขอ                            | `ply`                                                              |
| `undo_accept`     | อีกฝ่ายยอมรับ เกมย้อนหนึ่งตา                                         | ผู้ตอบ                           | `ply` (ก่อนย้อน)                                                     |
| `undo_decline`    | อีกฝ่ายปฏิเสธ                                                     | ผู้ตอบ                           | `ply`                                                              |
| `undo_cancel`     | ผู้ขอยกเลิกคำขอเอง                                                | ผู้ขอ                            | `ply`                                                              |
| `pause_request`   | ขอเวลานอก                                                      | ผู้ขอ                            | `ply`, `seconds`                                                   |
| `pause_accept`    | อีกฝ่ายตกลง นาฬิกาหยุดเป็นเวลา `seconds` วินาที                       | ผู้ตอบ                           | `ply`, `seconds`                                                   |
| `pause_decline`   | อีกฝ่ายปฏิเสธ                                                     | ผู้ตอบ                           | `ply`, `seconds`                                                   |
| `pause_cancel`    | ผู้ขอยกเลิกคำขอเอง                                                | ผู้ขอ                            | `ply`, `seconds`                                                   |
| `resign`          | ยอมแพ้                                                          | ผู้ยอมแพ้                         | `ply`                                                              |
| `timeout`         | เซิร์ฟเวอร์พบว่านาฬิกาหมด                                           | ฝ่ายที่หมดเวลา                    | `ply`                                                              |
| `rematch_request` | คนแรกขอเล่นอีกครั้ง                                                | ผู้ขอ                            | `ply`                                                              |
| `rematch_start`   | คนที่สองตอบรับ สลับสีหมาก                                           | ผู้ตอบรับ                         | `game` เป็นเลขเกมใหม่แล้ว                                             |
| `finish`          | เกมจบ ไม่ว่าด้วยเหตุใด                                             | `null` (เซิร์ฟเวอร์เป็นผู้บันทึก)      | `ply`, `winner`, `reason`, `clock`                                 |
| `start`           | เกมแรกเริ่มหลังผู้เล่นยืนยันครบ                                        | ผู้กดพร้อมคนสุดท้าย ผู้เริ่ม หรือ `null` | `ply`                                                              |
| `leave`           | ผู้เล่นออกจากเกม 3–8 คน                                           | คนที่ออก                         | `ply`                                                              |
| `skip`            | ข้ามตาเพราะผู้ที่ถึงตาหลุดการเชื่อมต่อเกิน 30 วินาที และตานั้นรอมาแล้ว 15 วินาที | คนที่ถูกข้าม                       | `ply`                                                              |
| `new_game`        | ผู้เล่นห้อง 3–8 คนยืนยันเล่นเกมถัดไปครบ                                | ผู้ที่ยืนยันคนสุดท้าย                  | `game` เป็นหมายเลขเกมใหม่แล้ว                                         |

เหตุการณ์จากห้อง 3–8 คนมี `mode: 'multi'` และ `players` เพิ่มเข้ามา เมื่อผู้เล่นเป็นคนทำรายการ `color` คือเลขที่นั่ง (1–8) เฉพาะห้อง 2 คนเท่านั้นที่บันทึก `first` ตอน `create` และ `clock` ตอน `finish` ส่วนห้อง 3–8 คนที่จับเวลาจะบันทึก `clock` ตอน `move` และ `timeout` ถ้าไม่จับเวลาอาจไม่มีฟิลด์นี้

สำหรับ `start` ในห้อง 2 คน `color` คือสีของผู้ที่กดพร้อมคนสุดท้าย ส่วนห้อง 3–8 คนจะเป็น `null` ถ้าเกมเริ่มอัตโนมัติ หรือเป็นเลขที่นั่งของผู้ที่กดเริ่มก่อนห้องเต็ม ระบบเก็บสถานะความพร้อมไว้ในห้องโดยไม่บันทึกการกดแต่ละครั้งลงในประวัติ

#### ฟิลด์ที่มีในทุกเหตุการณ์

| ฟิลด์      | ความหมาย                                                                                                                              |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `type`   | ประเภทตามตารางข้างบน                                                                                                                   |
| `code`   | รหัสห้องแบบสั้น อาจนำกลับมาใช้หลังห้องหมดอายุ                                                                                                  |
| `roomId` | รหัสสุ่มที่กำหนดเมื่อสร้างห้องใหม่ ข้อมูลเก่าไม่มีฟิลด์นี้                                                                                               |
| `game`   | เกมที่เท่าไรในห้อง เริ่มที่ 1 และเพิ่มขึ้นทุกครั้งที่เล่นอีกครั้ง                                                                                          |
| `at`     | เวลาที่เกิด เป็นเวลาสากล UTC (เวลาไทยคือ UTC+7)                                                                                            |
| `color`  | `1` = ดำ, `2` = ขาว, `null` = เซิร์ฟเวอร์                                                                                                |
| `env`    | บันทึกจากที่ไหน: `production` (เว็บจริง), `preview` (Preview ของบรานช์), `development` หรือ `local` ข้อมูลที่บันทึกก่อนมีฟิลด์นี้จะไม่มี ซึ่งมาจากเว็บจริงทั้งหมด |

#### ฟิลด์ของเหตุการณ์ `move`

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

#### เอกสารใน `gamesV2`

| ฟิลด์                                  | ความหมาย                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| `roomId`, `game`, `code`             | รหัสประจำห้องและลำดับเกม พร้อมรหัสสั้นที่อาจใช้ซ้ำ                                                              |
| `minutes`                            | เวลาคิดต่อคน `0` = ไม่จับเวลา                                                                            |
| `moves`, `labels`                    | ลำดับตาเดินสุดท้าย เป็นเลขช่องและเป็นชื่อช่อง ไม่รวมตาที่ถูกย้อน                                                    |
| `plies`                              | จำนวนตา                                                                                              |
| `winner`                             | `1` = ดำ, `2` = ขาว, `0` = เสมอ                                                                      |
| `reason`                             | `five` เรียงห้า, `draw` เสมอ, `resign` ยอมแพ้, `time` หมดเวลา ในเกม 3–8 คนใช้ `last` เมื่อคู่แข่งคนสุดท้ายถอนตัว |
| `mode`, `players`, `by`              | เฉพาะเกม 3–8 คน: `'multi'` จำนวนผู้เล่น และที่นั่งของผู้วางหมากแต่ละตา (`winner` จึงเป็นเลขที่นั่ง 1–8)              |
| `startedAt`, `endedAt`, `durationMs` | เวลาเริ่ม เวลาจบ และความยาวของเกม                                                                      |

#### ตัวอย่าง

ดู log จริงของเกมหนึ่งได้ในส่วนภาษาอังกฤษ หัวข้อ [Example](#example) เกมนั้นบันทึกไว้ก่อนจะมีเหตุการณ์ `start` และฟิลด์ `roomId` กับ `env` เกมใหม่มีครบทั้งสามอย่าง

บรรทัดที่ 4 อ่านได้ว่า ดำวางหมากตัวที่ 5 ที่ G9 หลังคิด 5.6 วินาที เปิดคำแนะนำไว้และเลือกเวลาคิด 30 วินาที ก่อนหน้านั้นเปลี่ยนเวลาคิด 2 ครั้งและกดหยุดคิด 1 ครั้ง ผู้เล่นวางก่อนที่การค้นจะเสร็จ และเลือกตาแนะนำอันดับ 3 ขณะที่อันดับแรกคือ H9

#### สิ่งที่ควรรู้ก่อนวิเคราะห์

- **ข้อมูล `advice` ส่งมาจากเบราว์เซอร์** เซิร์ฟเวอร์เก็บเฉพาะค่าที่รูปแบบถูกต้อง แต่ตรวจไม่ได้ว่าเป็นความจริง ส่วนค่าอื่นทั้งหมด (`thinkMs`, `clock`, ตาเดิน, ผลเกม) เซิร์ฟเวอร์เป็นผู้ตัดสิน
- **`rank: null` มีสองสาเหตุ:** ผู้เล่นไม่ทำตามรายการ หรือวางก่อนที่รายการจะขึ้น ใช้ `advice.shown` แยกได้
- **`advice.done` เป็น `true` ได้ก่อนครบเวลา** เมื่อการค้นจบเร็วเพราะเจอผลบังคับหรือถึงความลึกสูงสุด
- **การย้อนตาแก้เกม แต่ไม่แก้ log** เหตุการณ์ `move` ของตาที่ถูกย้อนยังอยู่ใน `events` มีเพียง `gamesV2.moves` ที่แสดงเกมสุดท้าย
- **คำขอเวลานอกที่ไม่มี `pause_accept`, `pause_decline` หรือ `pause_cancel` ตามมา คือคำขอที่หมดอายุโดยไม่มีคนตอบ** (5 วินาที) การหมดอายุไม่มีเหตุการณ์ของตัวเอง
- **`thinkMs` ของตาที่เดินหลังเวลานอก นับเฉพาะเวลาหลังเกมเดินต่อ** ไม่รวมเวลาที่คิดไปก่อนหน้า
- ใช้ `finish` นับเกมจบที่บันทึกได้ ตรวจข้อมูลที่อาจตกหล่นเมื่อเทียบกับสรุปเกม
- **คำแนะนำเป็นของแต่ละคน** ผู้เล่นแต่ละฝ่ายเปิดปิดเอง ใช้ `color` กรองเพื่อดูทีละฝ่าย
- วัดพื้นที่ที่ใช้จริงรวมดัชนีและบันทึก ขนาดขึ้นกับความยาวเกมและการใช้คำแนะนำ

#### การดูข้อมูล

กรอง `env: 'production'` เมื่อต้องการเฉพาะข้อมูล Production ตรวจที่มาของรายการที่ไม่มี `env` ก่อนนำมารวม

ข้อมูลจากห้อง 3–8 คนมี `mode: 'multi'` ส่วนข้อมูลห้อง 2 คนไม่มี `mode` ตัวอย่างคำสั่งในส่วนภาษาอังกฤษกรองเอาเฉพาะเกม 2 คน (`mode: { $exists: false }`) ถ้าจะดูเกม 3–8 คนให้ใช้ `mode: 'multi'` ซึ่ง `color` และ `winner` เป็นเลขที่นั่ง 1–8

เลือกฐานข้อมูลที่ต้องการใน Atlas หรือ `mongosh` ดูตัวอย่างการใช้ `events` และ `gamesV2` ในส่วนภาษาอังกฤษ

ส่งออกเฉพาะข้อมูลที่ต้องใช้วิเคราะห์ จำกัดสิทธิ์เข้าถึงไฟล์ และปฏิบัติตามนโยบายอายุข้อมูล

### API

ส่ง token ประจำที่นั่งในส่วนหัว `Authorization: Bearer <token>`

เมื่อสร้างห้อง ให้กำหนดเวลาคิดต่อคนใน `minutes` เป็น `0` (ไม่จับเวลา), `3`, `5` หรือ `10` นาที หากไม่ระบุค่า ห้อง 2 คนจะมีเวลาคนละ 5 นาที ส่วนห้อง 3–8 คนจะไม่จับเวลา

ในสถานะห้อง `ready` เป็นรายการผู้ที่กดพร้อมแล้ว ใช้เลขสีหมากในห้อง 2 คน (1 ดำ 2 ขาว) หรือเลขที่นั่งในห้อง 3–8 คน ส่วน `joined` ระบุว่ามีผู้เล่นนั่งแล้วหรือยัง ห้อง 2 คนเรียงค่าบูลีนตาม `[ดำ, ขาว]` ห้อง 3–8 คนใช้ `joined[seat]` โดยเริ่มที่ที่นั่ง 1

เฉพาะผู้เล่นที่มีที่นั่งส่ง `{ ready: boolean, game: number }` ไปที่ `/ready` ได้ ใช้ `true` เพื่อยืนยันหรือ `false` เพื่อยกเลิก ระหว่างรอเกมแรกให้ส่ง `game` เท่ากับ `room.game` หลังเกมจบในห้อง 3–8 คนให้ส่ง `room.game + 1` สำหรับเกมถัดไป ห้อง 2 คนใช้ `/rematch` เพื่อขอหรือตอบรับการเล่นอีกครั้ง หากต้องการยกเลิกคำขอของตัวเอง ให้ส่ง `ready: false` และ `game` เท่ากับ `room.game + 1` ไปที่ `/ready`

| Method | Path                        | ทำอะไร                                                                                                                                          |
| ------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/rooms`                | สร้างห้อง `{ first, minutes }` → `{ code, token, color }`                                                                                         |
| POST   | `/api/rooms/:code/join`     | เข้าห้อง → `{ token, color }` หรือ `{ spectator: true }`                                                                                           |
| GET    | `/api/rooms/:code`          | สถานะห้อง (ใช้ polling)                                                                                                                           |
| POST   | `/api/rooms/:code/ready`    | ยืนยันหรือยกเลิกความพร้อมสำหรับเกมแรก หรือยกเลิกคำขอเล่นอีกครั้งของตัวเอง                                                                                    |
| POST   | `/api/rooms/:code/move`     | วางหมากด้วย `{ cell, advice? }`                                                                                                                  |
| POST   | `/api/rooms/:code/undo`     | `{ action: request / accept / decline / cancel }`                                                                                               |
| POST   | `/api/rooms/:code/resign`   | ยอมแพ้                                                                                                                                           |
| POST   | `/api/rooms/:code/pause`    | เวลานอก: `{ action: request / accept / decline / cancel, seconds }`                                                                             |
| POST   | `/api/rooms/:code/rematch`  | ขอเล่นอีกครั้ง                                                                                                                                      |
| POST   | `/api/multi`                | สร้างห้อง 3–8 คนด้วย `{ players, minutes? }` → `{ code, token, seat }`                                                                             |
| POST   | `/api/multi/:code/join`     | รับที่นั่งว่างถัดไป (`{ token, seat }`) หรือเป็นผู้ชมเมื่อห้องเต็มหรือเกมเริ่มแล้ว (`{ spectator: true }`)                                                         |
| GET    | `/api/multi/:code`          | สถานะห้อง และนับว่าผู้เล่นออนไลน์อยู่                                                                                                                    |
| POST   | `/api/multi/:code/ready`    | ยืนยันหรือยกเลิกความพร้อมสำหรับเกมแรกหรือเกมถัดไป                                                                                                       |
| POST   | `/api/multi/:code/start`    | เริ่มก่อนห้องเต็มเมื่อมีผู้เล่นอย่างน้อย 3 คนและทุกคนพร้อม ผู้เล่น 1 เป็นผู้เริ่ม หากออฟไลน์ครบ 30 วินาที ผู้เล่นคนอื่นเริ่มแทนได้                                                |
| POST   | `/api/multi/:code/move`     | วางหมากด้วย `{ cell, advice? }`                                                                                                                  |
| POST   | `/api/multi/:code/leave`    | ออกจากเกมปัจจุบัน                                                                                                                                  |
| POST   | `/api/multi/:code/new-game` | หลังเกมจบ ยืนยันความพร้อมสำหรับเกมถัดไปเฉพาะผู้ส่งคำขอ เกมใหม่เริ่มเมื่อทุกคนพร้อม                                                                              |
| POST   | `/api/vision/read`          | `{ image, previous?, expectedMode }` ส่ง data URL กระดานเดิมถ้ามี และ `mock` หรือ `gemini` ตามที่แจ้งผู้ใช้ หากโหมดเปลี่ยนจะได้ 409 จำกัดภูมิภาค 451 หมดเวลา 504 |
| GET    | `/api/health`               | แสดงการตั้งค่า `env`, `store`, `vision` และ `visionRestricted` ถ้ามี โดยไม่ทดสอบการเชื่อมต่อฐานข้อมูลหรือโมเดลจริง                                           |

### ที่มาของเนื้อหา

ทฤษฎีอ้างอิงจากสไลด์ Game playing (บทที่ 6) ประกอบตำรา _Artificial Intelligence: A Modern Approach_ ของ Russell & Norvig ฉบับที่ 2 (ชุดสไลด์ที่วิชาลิงก์ไว้ ในฉบับที่ 4 ปัจจุบันเนื้อหาเดียวกันอยู่บทที่ 5 Adversarial Search and Games) ส่วนการอ่านกระดานจากรูปใช้โครงของ lab Neuro-Symbolic ในวิชา (LLM + Z3) ตามแนว Logic-LM (Pan et al., 2023) และคำนวณ homography ตาม Hartley & Zisserman (2004) รายละเอียดอยู่ในหน้า `/references` เว็บนี้ทำเพื่อการศึกษา ไม่ใช่เชิงพาณิชย์
