# Gomoku · หมากห้าตัว

[English](#english) · [ภาษาไทย](#ภาษาไทย)

---

## English

Five in a row (Gomoku) on a 15×15 board: a board to play on with a friend, an α–β + Eval engine that estimates where to play next, reading a board from a screenshot (neuro-symbolic), and a handbook that explains how it works.
The site is bilingual (Thai / English) and supports dark mode.

### Pages

| Page | Content |
| --- | --- |
| `/play` | Two players on one device: choose who moves first, clock, undo, tap-twice-to-confirm, and optional next-move advice during play |
| `/analyze` | Where should I play next: set up a board (or import it from a screenshot or a camera photo), get advice with a heatmap, and view a 2-ply sub-tree with its pruned branches |
| `/theory` | How the AI chooses a move, from scratch: game trees, minimax and α–β with a step-through tree, then why the full tree is out of reach, limiting candidate moves, cutoff + Eval, move ordering, iterative deepening; and (section 10) how a board is read from a picture the neuro-symbolic way, with an architecture diagram and a step-through demo that uses the stand-in model |
| `/patterns` | Pattern library: open four, open three, split three, and the 4-3 / 4-4 / 3-3 forks |
| `/manual` | User manual |
| `/references` | Sources |
| `/room/:code` | Online room (needs the backend, see Deploying to Vercel) |

### Rules

- A 15×15 board; stones go on the line intersections. Black moves first.
- Five in a row (horizontal, vertical or diagonal) wins and ends the game at once. A single move that makes more than five also wins.
- If the board fills up with no five, the game is a draw.

### Getting started

Requires Node.js 22 or newer.

```bash
npm install
npm run dev          # frontend  http://localhost:5173
npm test             # unit tests for the rules, the AI (engine, picture reading) and the server
npm run typecheck
npm run build
```

### Screens and input

- **Every screen size:** checked against every Apple screen from the first iPhone (320×480 points) to the iPhone 18 Pro Max, iPhone Duo (inner and outer screens, also with its side menu open), every iPad, Macs, iMac, Studio Display, Pro Display XDR (3008×1692), HomeView (1:1) and Vision Pro, in portrait and landscape: no page scrolls sideways and the whole board fits on the screen.
- **Landscape:** on landscape screens that are short or under 860 points wide, the board sits on the left as large as the height allows, and the rest beside it scrolls on its own. The menu's real height is measured (`--nav-h`), so boards are sized to the room actually left under it.
- **Safe areas:** content stays clear of notches, the Dynamic Island, the home bar and side menus on every edge.
- **Hover:** with a mouse, a trackpad, or an Apple Pencil hovering over an iPad, buttons respond and the board shows a faint stone in the colour to move. Hover effects switch on only once such a pointer is seen, so taps on phones never leave one stuck.
- **120 Hz and up:** animations use transform and opacity, which the browser runs at the screen's own rate; the board is not redrawn on clock ticks; the engine runs in a Web Worker. Measured on a 120 Hz MacBook Pro: 118–120 fps while playing and while the engine searches. Safari on iPhone keeps web pages at 60 Hz by default, which a page cannot change. With "Reduce motion" on, animations are switched off except the thinking bar.

### Project layout (monorepo, npm workspaces)

```
ai/       ALL THE AI LOGIC (no UI, no network code) — see ai/README.md
  game-playing/engine.ts      minimax, α–β, cutoff + Eval, move ordering, iterative deepening
  neuro-symbolic/             reading a board from a picture: prompt, gates, feedback loop
shared/   rules.ts            the rules: checkWin, isValidMove (used by client and server)
          room.ts             types of the online-room API
client/   Vite + React + TypeScript (the website)
  src/ai-worker/              runs the engine in a Web Worker so the page does not freeze
  src/vision/                 shrinks screenshots and calls the server to read them
  src/components/             board, advice, sub-tree, picture import and camera, theory demos
  src/pages/                  the pages
  src/online/                 room API calls and the online on/off flag
server/   Express + TypeScript
  src/game.ts                 all room logic as pure functions
  src/store.ts                room storage: MongoDB if MONGODB_URI is set, otherwise in memory
  src/rooms.ts                room routes
  src/vision.ts               board-reading route: calls the vision model (Gemini)
  scripts/bundle.mjs          bundles the server into one file for Vercel
  scripts/vision-eval.ts      the board-reading experiment
  api/index.js                Vercel entry point (imports the bundle)
experiments/vision/           screenshots + right answers for the experiment
```

### Deploying to Vercel

The site is two Vercel projects made from this one repo. The first is enough for everything except online play and reading boards from pictures.

| Project | Root Directory | What it is | Needed for |
| --- | --- | --- | --- |
| Frontend | `client` | the website | everything |
| Backend | `server` | the room API and picture reading | online play, reading boards from pictures |

In the examples below the frontend ends up at `https://my-gomoku.vercel.app` and the backend at `https://my-gomoku-api.vercel.app`. Use your own addresses.

#### Part 1: the website (no database needed)

1. Push the repo to GitHub.
2. On Vercel: **Add New → Project** and pick this repo.
3. Set **Root Directory** to `client` and **Framework Preset** to **Vite**.
4. Leave everything else alone, add no environment variables, and press **Deploy**.

That is all. The site works, and the Play page shows online play as "Coming soon".

#### Part 2: switching online play on

Do the steps in this order. Turning online play on before the backend exists gives a "Create room" button that fails.

**Step 1. Create the database (MongoDB Atlas)**

1. Create a free **M0** cluster. Any name is fine.
2. **Database Access:** create a user and keep its password.
3. **Network Access:** add `0.0.0.0/0`. Vercel's addresses change all the time, so a fixed list does not work.
4. **Connect → Drivers:** copy the connection string, which starts with `mongodb+srv://`, and put the real password in place of `<db_password>`.

Do not create a database or collection by hand. The server creates everything the first time it is used.

**Step 2. Create the backend project**

1. On Vercel: **Add New → Project** and pick the **same repo** again.
2. Set **Root Directory** to `server` and **Framework Preset** to **Other**.
3. Add the environment variables (the third is optional):

   | Name | Value | Type |
   | --- | --- | --- |
   | `MONGODB_URI` | the connection string from Step 1 | Secret |
   | `CLIENT_ORIGIN` | `https://my-gomoku.vercel.app` (the **frontend's** address) | Config |
   | `GEMINI_API_KEY` | optional: turns on reading boards from pictures | Secret |

4. Press **Deploy**.

**Step 3. Check the backend**

Open `https://my-gomoku-api.vercel.app/api/health` in a browser. You should see:

```json
{"ok":true,"store":"mongodb","vision":"gemini","visionModels":["gemini-robotics-er-2-preview","gemini-3.5-flash-lite","gemini-3.1-flash-lite"]}
```

If you see `"store":"memory"`, the `MONGODB_URI` variable did not arrive. Fix that before going on. `"vision":"off"` only means `GEMINI_API_KEY` is not set: everything else works, and the picture card stays hidden.

**Step 4. Tell the frontend about the backend**

In the **frontend** project: **Settings → Environment Variables**, add two variables, both of type **Config**:

| Name | Value |
| --- | --- |
| `VITE_API_URL` | `https://my-gomoku-api.vercel.app` (the **backend's** address) |
| `VITE_ONLINE` | `true` |

Vercel warns that `VITE_` values are visible in the browser. For these two that is fine: one is a public address and the other is the word `true`.

**Step 5. Redeploy the frontend**

**Deployments →** the `⋯` menu of the latest one **→ Redeploy**, with the environment set to Production. Without this step nothing changes, because `VITE_` values are fixed into the site when it is built.

Open the Play page: the "Create room" form is there.

#### Rules for the addresses

Most problems come from the two address variables. Each one holds the **other** project's address.

- Start with `https://`.
- No `/` at the end, and no `/api`.
- Use the project's short, permanent address (shown under **Domains** on the project's Overview page), not the long address with a random code that every deployment also gets. Those stop matching on the next deployment.

#### After the first deployment

- **A new commit:** just push. Vercel rebuilds and publishes both projects by itself, at the same addresses. Nothing to do on Vercel.
- **A changed environment variable:** redeploy that project. For the frontend this is always needed; for the backend a redeploy is also the reliable way to pick the change up.
- **A changed database password:** update `MONGODB_URI` in the backend project and redeploy it.
- **Switching online play off again:** remove `VITE_ONLINE` from the frontend project and redeploy.

#### If something goes wrong

| What you see | Likely cause |
| --- | --- |
| The Play page still says "Coming soon" | the frontend was not redeployed after Step 4, or `VITE_ONLINE` is not exactly `true` |
| "Create room" says it cannot reach the server | `VITE_API_URL` is wrong, or the backend is not deployed |
| The browser console shows a CORS error | `CLIENT_ORIGIN` does not match the frontend's address character for character |
| Creating a room hangs for a long time, then fails | Atlas Network Access lacks `0.0.0.0/0`, or the password inside `MONGODB_URI` is wrong |
| `/api/health` shows `"store":"memory"` | `MONGODB_URI` is missing from the backend project |
| Online play works on the main address but not on a preview link | preview addresses are not in `CLIENT_ORIGIN`; add them, separated by commas, if you need them |
| "Import a board from a picture" does not appear on "Next move" | `/api/health` shows `"vision":"off"`: `GEMINI_API_KEY` is missing from the backend project, or the backend was not redeployed after adding it |
| Reading a picture says every model is busy or out of quota | Gemini is crowded, or the free daily quota is used up. Wait and try again, or add another model to `GEMINI_MODELS` |
| Reading a picture says it took too long | the request ran past Vercel's 60-second limit (`maxDuration` in `server/vercel.json`); try again |

#### How the backend build works

Nothing to configure, but for the curious: Vercel cannot run the server's TypeScript directly, because it imports `.ts` files and the `shared/` folder. So the `vercel-build` script (`server/scripts/bundle.mjs`) first packs the server into one file, `server/dist/app.cjs`, and `server/api/index.js` loads it. `server/vercel.json` runs the function in Singapore (`sin1`) to sit next to the database; change the region there if your cluster is somewhere else. To run the same bundle on your machine: `cd server && npm run bundle && npm start` (http://localhost:3001).

### Reading a board from a picture (neuro-symbolic)

On "Next move", "Import a board from a picture" takes a screenshot of a 15×15 black-and-white board (choose, drop or paste it), or a photo taken with the camera ("Open the camera": the back camera on a phone, any webcam on a computer). A vision model points at the four corners of the grid and at every stone; exact geometry (a homography) puts each stone on its intersection; the geometry and the rules of the game check the answer and send any problems back for another try; and the person confirms the board before the engine looks for the best move. The grid worked out from the corners is drawn over the picture, and the picture can be read a second time, cropped to the board ("Crop to the board and read again"), with every difference between the two readings marked. How it works, and how it maps to the course's neuro-symbolic lab: [`ai/README.md`](ai/README.md).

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
- **Why it points instead of writing the board:** asked to write 15 rows of `.` `X` `O`, models have to count lines and put stones one or two lines off. Pointing at positions is what they do well, and the counting is done by exact arithmetic. With `gemini-3.5-flash-lite`, this took a real screenshot from 8 wrong points to none in most runs, and a 28-stone photo from 34–37 wrong points to 0–4. The mistakes left are mostly missed stones: the stone-count rule catches them only when the counts become impossible, so the zoomed second reading and the person's check still matter. A stone more than 0.45 of a square from every intersection is rejected and one more than 0.35 away is marked for checking; both values come from measurements on real pictures (correct stones were up to 0.48 away, wrong ones 0.51 and more). The answer shape is also sent as a JSON schema (structured output), so the model cannot write broken JSON; a model that refuses that option is asked again without it.
- **Set up:** get a key at https://aistudio.google.com/apikey and add `GEMINI_API_KEY=...` to `server/.env` locally, and to the backend project on Vercel (Settings → Environment Variables, type **Secret**), then redeploy the backend. The card appears on its own once the server reports it is set up; nothing is needed on the frontend project, which finds the backend through the same `VITE_API_URL` as online play. Never put the key in a `VITE_` variable: those are sent to every browser. Without a key the card is hidden.
- **Without a key:** run the API with `VISION_MOCK=true` (the `api-mock` entry in `.claude/launch.json`) to try every step with a stand-in model.
- **Camera:** it starts on the main back lens. Asked for "a back camera", iPhones give a virtual camera made of several lenses ("Back Dual Wide Camera" and the like) that often starts on the ultra-wide lens, whose curved edges spoil the grid geometry, so once the camera names are known the view moves to the plain main lens. When the device has several cameras (front and back, several back lenses, sometimes several front ones), a "Camera" list shows every camera the browser reports, by the names the device gives them (main lens first, marked as recommended, each with a short note such as "several lenses in one" or "extra wide, curved edges"); the choice is kept until the page is closed. Some phones show browsers fewer lenses than their camera app has. On a Mac, an iPhone nearby with Continuity Camera turned on appears in the list by itself (the list refreshes when cameras come and go), and so does Desk View when macOS and the browser offer it. A Mac names an iPhone camera after the phone ("Pat Camera", not "iPhone Camera"); it is recognised by its Desk View partner of the same name. macOS may offer Desk View while the browser does not pass it on to web pages; the card then explains the way round: copy a screenshot of the Desk View app's window (⌘⇧4, Space, Control-click) and paste it with ⌘V. A web page cannot turn these on itself, and through Continuity Camera macOS, not the page, decides which iPhone lens is used. A zoom slider appears when the camera can zoom (on an iPhone's multi-lens camera, zooming also moves between lenses), and a "Flash on" button when the browser can switch the camera's light on; the light stays on until it is switched off or the camera closes. Web pages can only switch the light on or off: its brightness and beam width are kept for native apps. Two options stay off until the user ticks them: "Adjust exposure" (a slider from darker to brighter than the camera's automatic choice, shown only when the browser can change it, for example Chrome on Android) and "Night mode", which works in every browser: the photo is made from the frames of about one second (at most 30, spread evenly), averaged to remove noise and then brightened (at most 3×), so the device must be held still. Gathering for a fixed time keeps the light collected the same at any frame rate. Real long exposures are not available to web pages in most browsers. The camera tries to move to more detail, up to 4K, then to a higher frame rate that keeps that detail, up to 120 fps, as far as the browser allows (detail comes first; a try counts only if it really improves, and anything that would lower the resolution is undone); the format in use is shown under the picture, e.g. "3840×2160 · 60 fps". The photo sent to be read is still shrunk to 1280 px, but the second reading ("Crop to the board and read again") cuts the board out of the full-size photo. Pressing the shutter makes a short click, generated in the page, and a short buzz: on iPhones the page asks to be treated as ambient sound, so the silent switch mutes the click (other phones do not tell web pages whether they are on silent, so there it follows the media volume); the buzz uses the Vibration API on Android and, on iPhones, the haptic tap of a switch control (Safari 18 and later; a widely used workaround that a future iOS could stop). The lens aperture cannot be set from a web page: phones with a variable aperture (such as the iPhone 18 Pro) offer that only to native apps. The live view stays in the browser; only the photo taken is sent, like an uploaded picture, and the camera switches off right after the photo, on "Close the camera", or when the card is hidden. Browsers only allow the camera on `https://` addresses and on `localhost`; elsewhere (such as testing on a phone through the computer's `http://` network address) the button opens the phone's own camera app instead. Photos read less reliably than screenshots: keep the whole board in view and shoot from straight above.
- **Where pictures go:** in the browser the picture stays in the page's memory until the page is closed or reloaded. The server holds it in memory only while the request runs: it is not written to disk, the database or the logs. When a reading fails, the server prints one line to the hosting log (Vercel → Logs) with the status and the reason, never the picture. It is sent to Google to be read. On Gemini's free tier, Google may use what is sent to improve its products and people may review it (the paid tier does not), so the card asks users not to send pictures with personal information. Gemini's terms also require users to be 18 or older.
- **Experiment:** put screenshots and their right answers in `experiments/vision/` and run `npm run vision:eval`; add `-- --max-calls=6` to cap how many times the model is called (see the README there).

### Online mode

Online play is off by default, because it needs the backend and a database. With no configuration, `/play` shows a "Coming soon" card and `/room/:code` redirects to `/play`. It switches on when the website is built with `VITE_ONLINE=true`.

What it offers once enabled:

- Create a room and send the 5-character code or the link to a friend. A third visitor becomes a spectator.
- The room creator chooses who moves first (me / my friend / random) and the thinking time.
- The server decides everything: whose turn it is, whether a point is free, who won and whose clock ran out.
- A player may ask to take back the move they just played; the opponent has to accept.
- A rematch needs both players to agree, and swaps colours.
- A player may ask for a time-out of 5 to 60 seconds. The opponent has 5 seconds to answer, and play simply goes on meanwhile. If they agree, both clocks stop, the board is hidden from everyone (spectators included) and a countdown is shown; then play resumes by itself. No answer, or a refusal, changes nothing.
- Players see how many spectators are watching.
- Next-move advice is available in a room: it is computed on the player's own device and shown on their own turns only; the opponent does not see it.
- No login: each browser keeps its room token in `localStorage`.
- It polls once a second, and rooms idle for 24 hours are deleted.

**Trying it locally**

1. Create `client/.env.local` containing `VITE_ONLINE=true`.
2. Run `npm run dev` and `npm run dev:server` (API on http://localhost:3000) side by side.
3. Without `server/.env` the server keeps rooms in memory, which is enough for a trial.
4. Use two browsers (or a normal and a private window): two tabs of the same browser share one token.

To put online play on the internet, follow [Deploying to Vercel](#deploying-to-vercel), Part 2.

### Logging

Online games are logged so that play can be analysed later. Local games (two players on one device) and the "Next move" page run entirely in the browser, never reach the server, and are not logged. The one exception is importing a board from a picture: the picture goes to the server to be read, and that is not logged either.

**What is never stored:** names, accounts, e-mail addresses, IP addresses, user agents or device details, and player tokens. A log entry is tied only to a random 5-character room code. The site says so on the `/manual#privacy` section and under the "Create room" button.

**Where:** two collections in the `gomoku` database, written by `server/src/log.ts` through `server/src/store.ts`.

| Collection | One document per | Deleted automatically |
| --- | --- | --- |
| `events` | thing that happened, in time order | never |
| `games` | finished game | never |
| `rooms` | room in play (live state, not a log) | 24 hours after the last change |

**When it is written:** right after the room change is saved, inside the same request. A rejected action (wrong turn, occupied point) is not logged. If a log write fails, the error is printed and the game carries on: logging never blocks play.

#### Event types

| `type` | When | `color` | Extra fields |
| --- | --- | --- | --- |
| `create` | a room is created | the creator's colour | `minutes`, `first` (`me` / `opponent` / `random`) |
| `join` | the second player sits down; the game and the clock start | the joiner's colour | |
| `move` | a stone is placed (every stone, without exception) | the mover | `ply`, `cell`, `label`, `thinkMs`, `clock`, `advice`, `adviceBest` |
| `undo_request` | a player asks to take back their last move | the asker | `ply` |
| `undo_accept` | the opponent agrees; one move is rewound | the one who answered | `ply` (before rewinding) |
| `undo_decline` | the opponent refuses | the one who answered | `ply` |
| `undo_cancel` | the asker withdraws the request | the asker | `ply` |
| `pause_request` | a player asks for a time-out | the asker | `ply`, `seconds` |
| `pause_accept` | the opponent agrees; the clocks stop for `seconds` | the one who answered | `ply`, `seconds` |
| `pause_decline` | the opponent refuses | the one who answered | `ply`, `seconds` |
| `pause_cancel` | the asker withdraws the request | the asker | `ply`, `seconds` |
| `resign` | a player resigns | the one who resigned | `ply` |
| `timeout` | the server finds that a clock has run out | the side that ran out | `ply` |
| `rematch_request` | the first player asks for another game | the asker | `ply` |
| `rematch_start` | the second player agrees; colours swap | the one who agreed | `game` is already the new game number |
| `finish` | a game ends, for any reason (exactly one per game) | `null` (written by the server) | `ply`, `winner`, `reason`, `clock` |

#### Fields common to every event

| Field | Meaning |
| --- | --- |
| `type` | one of the types above |
| `code` | room code, such as `JARZ5` |
| `game` | game number inside the room; starts at 1 and goes up on each rematch |
| `at` | when it happened, as a UTC date (Thailand is UTC+7) |
| `color` | `1` = black, `2` = white, `null` = the server |

#### Fields of a `move` event

| Field | Meaning |
| --- | --- |
| `ply` | number of stones on the board after this move (1 = the first stone) |
| `cell` | the point as a number 0–224: `row × 15 + column`, counted from the top-left |
| `label` | the same point as a board label: column `A`–`O`, row `1`–`15` from the bottom (`H8` is the centre) |
| `thinkMs` | time from the start of this player's turn to the move, in ms, measured by the server |
| `clock` | ms left for `[black, white]` after the move |
| `advice.on` | was "Show next-move advice" switched on |
| `advice.timeMs` | the thinking time selected at the moment of the move (the latest choice) |
| `advice.rank` | rank of the played point among the suggestions on screen (1 = the top one); `null` if it was not among them |
| `advice.shown` | how many suggestions were on screen; `0` means the player moved before any appeared |
| `advice.depth` | search depth the suggestions came from |
| `advice.best` | the top suggestion, as a cell number |
| `advice.score` | engine score of the top suggestion (40000 and above mean a forced line was found) |
| `advice.changes` | how many times the player changed the thinking time since their previous move |
| `advice.stops` | how many times the player pressed "Stop" since their previous move |
| `advice.done` | had the latest search run its full time when the stone was placed |
| `adviceBest` | `advice.best` as a board label, such as `H9` |

When advice is off, `advice.on` is `false` and every other `advice` field is `null`.

#### A `games` document

| Field | Meaning |
| --- | --- |
| `code`, `game` | which room and which game in it (unique together) |
| `minutes` | thinking time per player; `0` = no clock |
| `moves`, `labels` | the final move list, as cell numbers and as labels; moves that were taken back are not in it |
| `plies` | number of moves |
| `winner` | `1` = black, `2` = white, `0` = draw |
| `reason` | `five`, `time`, `resign` or `draw` |
| `startedAt`, `endedAt`, `durationMs` | when the game started and ended, and its length |

#### Example

```json
{"type":"create","code":"JARZ5","game":1,"at":"2026-11-13T18:19:52.268Z","color":1,"minutes":5,"first":"me"}
{"type":"join","code":"JARZ5","game":1,"at":"2026-11-13T18:19:54.704Z","color":2}
{"type":"move","code":"JARZ5","game":1,"at":"2026-11-13T18:19:56.539Z","color":1,"ply":1,"cell":112,"label":"H8","thinkMs":1835,"clock":[298165,300000],"advice":{"on":false,"timeMs":null,"rank":null,"shown":null,"depth":null,"best":null,"score":null,"changes":null,"stops":null,"done":null},"adviceBest":null}
{"type":"move","code":"JARZ5","game":1,"at":"2026-11-13T18:20:07.622Z","color":1,"ply":5,"cell":96,"label":"G9","thinkMs":5566,"clock":[288589,298493],"advice":{"on":true,"timeMs":30000,"rank":3,"shown":14,"depth":8,"best":97,"score":247,"changes":2,"stops":1,"done":false},"adviceBest":"H9"}
{"type":"resign","code":"JARZ5","game":1,"at":"2026-11-13T18:20:42.000Z","color":1,"ply":7}
{"type":"finish","code":"JARZ5","game":1,"at":"2026-11-13T18:20:42.000Z","color":null,"ply":7,"winner":2,"reason":"resign","clock":[283044,269660]}
```

The fourth line reads: Black placed the 5th stone on G9 after 5.6 s. Advice was on with 30 s selected; the player had changed the time twice and pressed Stop once, moved before the search finished, and picked the 3rd suggestion while the top one was H9.

#### Things to know before analysing

- **The `advice` block is reported by the browser.** The server keeps only well-formed values but cannot check that they are true. Everything else (`thinkMs`, `clock`, the moves, the result) is decided by the server.
- **`rank: null` has two causes:** the player ignored the list, or moved before it appeared. `advice.shown` tells them apart.
- **`advice.done` can be `true` before the time is up**, when the search ends early because it found a forced result or reached its depth limit.
- **Undo rewrites the game, not the log.** The `move` event of a move that was taken back stays in `events`; only `games.moves` reflects the final game.
- **A time-out request with no `pause_accept`, `pause_decline` or `pause_cancel` after it lapsed unanswered** (5 seconds). Lapsing writes no event of its own.
- **`thinkMs` after a time-out counts only the time since play resumed,** not the thinking done before it.
- **Count games with `finish`,** not `resign` or `timeout`: every finished game has exactly one. A game still in progress, or abandoned, has none.
- **Advice is per player.** Each player switches it on for themselves; filter by `color` to follow one side.
- **Size.** A `move` event is about 400 bytes, so a 40-move game is roughly 20 KB. The free 512 MB cluster holds on the order of 25,000 games.

#### Looking at the data

In Atlas: Data Explorer → `gomoku` → `events` or `games`. The Aggregations tab, or `mongosh`, runs queries such as:

```js
// How often is advice used?
db.events.aggregate([{ $match: { type: 'move' } }, { $group: { _id: '$advice.on', moves: { $sum: 1 } } }])

// When advice is on, which rank do players pick?
db.events.aggregate([
  { $match: { type: 'move', 'advice.on': true } },
  { $group: { _id: '$advice.rank', moves: { $sum: 1 } } },
  { $sort: { _id: 1 } },
])

// Per thinking time: how often is the top suggestion followed, and how often do players wait for it?
db.events.aggregate([
  { $match: { type: 'move', 'advice.on': true } },
  { $group: {
      _id: '$advice.timeMs',
      moves: { $sum: 1 },
      followedTop: { $sum: { $cond: [{ $eq: ['$advice.rank', 1] }, 1, 0] } },
      waited: { $sum: { $cond: ['$advice.done', 1, 0] } },
      avgThinkMs: { $avg: '$thinkMs' },
  } },
  { $sort: { _id: 1 } },
])

// Who wins, and how do games end?
db.games.aggregate([{ $group: { _id: { winner: '$winner', reason: '$reason' }, games: { $sum: 1 } } }])

// Replay one game, event by event
db.events.find({ code: 'JARZ5', game: 1 }).sort({ at: 1 })
```

To export for Python or a spreadsheet, use Atlas's export button on a collection, or `mongoexport --uri "$MONGODB_URI" --db gomoku --collection events --out events.json`. To start over, drop the `events` and `games` collections; they are recreated on the next game.

### API

The token goes in the `Authorization: Bearer <token>` header.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/rooms` | Create a room `{ first, minutes }` → `{ code, token, color }` |
| POST | `/api/rooms/:code/join` | Join → `{ token, color }` or `{ spectator: true }` |
| GET | `/api/rooms/:code` | Room state (polled) |
| POST | `/api/rooms/:code/move` | `{ cell }` |
| POST | `/api/rooms/:code/undo` | `{ action: request / accept / decline / cancel }` |
| POST | `/api/rooms/:code/resign` | Resign |
| POST | `/api/rooms/:code/pause` | Time-out: `{ action: request / accept / decline / cancel, seconds }` |
| POST | `/api/rooms/:code/rematch` | Ask for a rematch |
| POST | `/api/vision/read` | Read a board from a picture: `{ image, previous? }` (a data URL, and optionally the board from an earlier reading to compare with) → the board, the corners and stones found, every try and what each gate found |
| GET | `/api/health` | Check that the API is up, and whether picture reading is set up |

### Sources

The theory is based on the Game playing (Chapter 6) lecture slides for Russell & Norvig's *Artificial Intelligence: A Modern Approach*, 2nd edition (the slide set the course links; in the current 4th edition the same material is Chapter 5, Adversarial Search and Games). Reading a board from a picture follows the structure of the course's neuro-symbolic lab (LLM + Z3), after Logic-LM (Pan et al., 2023); the homography follows Hartley & Zisserman (2004). See the `/references` page for details. This site is educational and non-commercial.

---

## ภาษาไทย

เกมหมากห้าตัวบนกระดาน 15×15: กระดานสำหรับเล่นกับเพื่อน ตัวคำนวณ α–β + Eval ที่ประเมินว่าตาต่อไปควรวางตรงไหน การอ่านกระดานจากรูปแคปจอ (neuro-symbolic) และคู่มือที่อธิบายวิธีทำงานของมัน
เว็บมีสองภาษา (ไทย / อังกฤษ) และรองรับโหมดมืด

### หน้าในเว็บ

| หน้า | เนื้อหา |
| --- | --- |
| `/play` | เล่นสองคนบนเครื่องเดียว: เลือกผู้เดินก่อน นาฬิกา ย้อนตา แตะสองครั้งเพื่อยืนยัน และเปิดคำแนะนำตาต่อไประหว่างเล่นได้ |
| `/analyze` | ตาต่อไปควรวางตรงไหน: จัดกระดานเอง (หรือนำเข้าจากรูปแคปจอหรือรูปจากกล้อง) รับคำแนะนำพร้อม heatmap และดู tree ย่อย 2 ชั้นพร้อมกิ่งที่ถูกตัด |
| `/theory` | AI เลือกตาเดินอย่างไร เริ่มจากศูนย์: game tree, minimax และ α–β พร้อมต้นไม้ที่กดดูทีละขั้น แล้วต่อด้วยเหตุผลที่ค้นทั้งต้นไม่ได้, จำกัดตาที่พิจารณา, cutoff + Eval, move ordering, iterative deepening และ (ข้อ 10) การอ่านกระดานจากรูปด้วยวิธี neuro-symbolic พร้อมแผนภาพสถาปัตยกรรมและเดโมทีละขั้นที่ใช้โมเดลจำลอง |
| `/patterns` | คลังรูปแบบหมาก: สี่เปิด สามเปิด สามแยก และ fork 4-3 / 4-4 / 3-3 |
| `/manual` | คู่มือการใช้งาน |
| `/references` | แหล่งอ้างอิง |
| `/room/:code` | ห้องออนไลน์ (ต้องมี backend ดูหัวข้อวิธี deploy) |

### กติกา

- กระดาน 15×15 วางหมากบนจุดตัดของเส้น หมากดำเดินก่อน
- เรียงได้ 5 ตัวติดกัน (แนวนอน แนวตั้ง แนวทแยง) ชนะและจบเกมทันที เรียงเกิน 5 ในตาเดียวก็นับว่าชนะ
- กระดานเต็มโดยไม่มีใครเรียงได้ ถือว่าเสมอ

### เริ่มใช้งาน

ต้องใช้ Node.js 22 ขึ้นไป

```bash
npm install
npm run dev          # frontend  http://localhost:5173
npm test             # unit test ของกติกา ส่วน AI (ตัวคำนวณ การอ่านรูป) และ server
npm run typecheck
npm run build
```

### หน้าจอและการควบคุม

- **ทุกขนาดหน้าจอ:** ตรวจกับหน้าจอ Apple ทุกรุ่น ตั้งแต่ iPhone รุ่นแรก (320×480 point) ถึง iPhone 18 Pro Max, iPhone Duo (จอในและจอนอก รวมตอนเปิดเมนูด้านข้าง), iPad ทุกรุ่น, Mac, iMac, Studio Display, Pro Display XDR (3008×1692), HomeView (1:1) และ Vision Pro ทั้งแนวตั้งและแนวนอน ไม่มีหน้าไหนล้นจอด้านข้าง และเห็นกระดานเต็มทั้งกระดาน
- **แนวนอน:** บนจอแนวนอนที่เตี้ยหรือกว้างไม่ถึง 860 point กระดานอยู่ซ้ายใหญ่เท่าความสูงจอ ส่วนอื่นอยู่ขวาและเลื่อนแยกได้ ระบบวัดความสูงจริงของเมนู (`--nav-h`) เพื่อคำนวณขนาดกระดานจากพื้นที่ที่เหลือจริง
- **ขอบจอ:** เนื้อหาไม่ถูกรอยบาก Dynamic Island แถบโฮม หรือเมนูด้านข้างบังทุกด้าน
- **การชี้ (hover):** เมื่อใช้เมาส์ แทร็กแพด หรือยก Apple Pencil ลอยเหนือ iPad ปุ่มต่าง ๆ จะตอบสนอง และกระดานแสดงหมากจาง ๆ สีของฝ่ายที่กำลังจะเดิน เอฟเฟกต์จะเปิดเมื่อพบอุปกรณ์แบบนี้เท่านั้น การแตะบนมือถือจึงไม่ทิ้งเอฟเฟกต์ค้าง
- **จอ 120 Hz ขึ้นไป:** แอนิเมชันใช้ transform และ opacity ซึ่งเบราว์เซอร์วาดตามรอบจอเอง กระดานไม่ถูกวาดใหม่ทุกครั้งที่นาฬิกาเดิน และ engine คิดใน Web Worker วัดบน MacBook Pro 120 Hz ได้ 118–120 fps ทั้งตอนเล่นและตอน engine คิด Safari บน iPhone ตั้งให้หน้าเว็บวาดที่ 60 Hz เป็นค่าเริ่มต้น ซึ่งหน้าเว็บเปลี่ยนไม่ได้ ถ้าเปิด "ลดการเคลื่อนไหว" แอนิเมชันจะปิด ยกเว้นแถบเวลาคิด

### โครงโปรเจกต์ (monorepo, npm workspaces)

```
ai/       โค้ด AI ทั้งหมด (ไม่มีหน้าจอ ไม่มีโค้ดเครือข่าย) ดู ai/README.md
  game-playing/engine.ts      minimax, α–β, cutoff + Eval, move ordering, iterative deepening
  neuro-symbolic/             อ่านกระดานจากรูป: คำสั่งให้โมเดล ด่านตรวจ และการส่งเหตุผลกลับ
shared/   rules.ts            กติกา: checkWin, isValidMove (ใช้ทั้ง client และ server)
          room.ts             type ของ API ห้องออนไลน์
client/   Vite + React + TypeScript (ตัวเว็บ)
  src/ai-worker/              รันตัวคำนวณใน Web Worker หน้าเว็บจะได้ไม่ค้าง
  src/vision/                 ย่อรูปแคปจอ แล้วส่งให้ server อ่าน
  src/components/             กระดาน คำแนะนำ tree ย่อย การนำเข้ารูปและกล้อง demo ในหน้าทฤษฎี
  src/pages/                  หน้าต่าง ๆ
  src/online/                 เรียก API ห้อง และสวิตช์เปิดปิดโหมดออนไลน์
server/   Express + TypeScript
  src/game.ts                 ตรรกะของห้องทั้งหมด เขียนเป็น pure function
  src/store.ts                ที่เก็บห้อง: MongoDB ถ้าตั้ง MONGODB_URI ไม่อย่างนั้นเก็บในหน่วยความจำ
  src/rooms.ts                route ของห้อง
  src/vision.ts               route อ่านกระดานจากรูป: เรียกโมเดล (Gemini)
  scripts/bundle.mjs          รวม server เป็นไฟล์เดียวสำหรับ Vercel
  scripts/vision-eval.ts      การทดลองอ่านกระดาน
  api/index.js                จุดเข้าของ Vercel (โหลดไฟล์ที่รวมแล้ว)
experiments/vision/           รูปแคปจอพร้อมเฉลยสำหรับการทดลอง
```

### วิธี deploy บน Vercel

เว็บนี้คือ Vercel 2 project ที่สร้างจาก repo เดียวกัน project แรกอย่างเดียวก็ใช้ได้ทุกอย่าง ยกเว้นการเล่นออนไลน์และการอ่านกระดานจากรูป

| Project | Root Directory | คืออะไร | จำเป็นสำหรับ |
| --- | --- | --- | --- |
| Frontend | `client` | ตัวเว็บ | ทุกอย่าง |
| Backend | `server` | API ของห้องออนไลน์และการอ่านรูป | การเล่นออนไลน์ การอ่านกระดานจากรูป |

ตัวอย่างด้านล่างสมมติว่า frontend อยู่ที่ `https://my-gomoku.vercel.app` และ backend อยู่ที่ `https://my-gomoku-api.vercel.app` ให้ใช้ที่อยู่จริงของคุณแทน

#### ส่วนที่ 1: ตัวเว็บ (ไม่ต้องมีฐานข้อมูล)

1. Push repo ขึ้น GitHub
2. ใน Vercel กด **Add New → Project** แล้วเลือก repo นี้
3. ตั้ง **Root Directory** เป็น `client` และ **Framework Preset** เป็น **Vite**
4. ที่เหลือไม่ต้องแก้ ไม่ต้องใส่ Environment Variables แล้วกด **Deploy**

เสร็จแล้ว เว็บใช้งานได้ โดยหน้า "เล่น" จะแสดงการเล่นออนไลน์เป็น "เร็ว ๆ นี้"

#### ส่วนที่ 2: เปิดการเล่นออนไลน์

ทำตามลำดับนี้ ถ้าเปิดโหมดออนไลน์ก่อน backend พร้อม ปุ่ม "สร้างห้อง" จะขึ้นมาแต่กดแล้วใช้ไม่ได้

**ขั้นที่ 1 สร้างฐานข้อมูล (MongoDB Atlas)**

1. สร้าง cluster ฟรีแบบ **M0** ตั้งชื่ออะไรก็ได้
2. เมนู **Database Access:** สร้าง user หนึ่งคน แล้วเก็บรหัสผ่านไว้
3. เมนู **Network Access:** เพิ่ม `0.0.0.0/0` เพราะ IP ของ Vercel เปลี่ยนตลอด จะระบุเป็นรายการตายตัวไม่ได้
4. กด **Connect → Drivers:** copy connection string ที่ขึ้นต้นด้วย `mongodb+srv://` แล้วแทน `<db_password>` ด้วยรหัสผ่านจริง

ไม่ต้องสร้าง database หรือ collection เอง server จะสร้างให้ทั้งหมดตอนถูกใช้ครั้งแรก

**ขั้นที่ 2 สร้าง project backend**

1. ใน Vercel กด **Add New → Project** แล้วเลือก **repo เดิม**อีกครั้ง
2. ตั้ง **Root Directory** เป็น `server` และ **Framework Preset** เป็น **Other**
3. ใส่ Environment Variables (ตัวที่สามไม่บังคับ):

   | ชื่อ | ค่า | ประเภท |
   | --- | --- | --- |
   | `MONGODB_URI` | connection string จากขั้นที่ 1 | Secret |
   | `CLIENT_ORIGIN` | `https://my-gomoku.vercel.app` (ที่อยู่ของ **frontend**) | Config |
   | `GEMINI_API_KEY` | ไม่บังคับ: เปิดการอ่านกระดานจากรูป | Secret |

4. กด **Deploy**

**ขั้นที่ 3 ตรวจ backend**

เปิด `https://my-gomoku-api.vercel.app/api/health` ในเบราว์เซอร์ ต้องเห็น:

```json
{"ok":true,"store":"mongodb","vision":"gemini","visionModels":["gemini-robotics-er-2-preview","gemini-3.5-flash-lite","gemini-3.1-flash-lite"]}
```

ถ้าเห็น `"store":"memory"` แปลว่าตัวแปร `MONGODB_URI` ไปไม่ถึง ให้แก้ก่อนทำขั้นต่อไป ส่วน `"vision":"off"` แปลว่าแค่ยังไม่ได้ตั้ง `GEMINI_API_KEY` อย่างอื่นใช้ได้ตามปกติ แต่การ์ดอ่านรูปจะถูกซ่อน

**ขั้นที่ 4 บอก frontend ว่า backend อยู่ที่ไหน**

ที่ project **frontend** เข้า **Settings → Environment Variables** แล้วเพิ่ม 2 ตัว เลือกประเภท **Config** ทั้งคู่:

| ชื่อ | ค่า |
| --- | --- |
| `VITE_API_URL` | `https://my-gomoku-api.vercel.app` (ที่อยู่ของ **backend**) |
| `VITE_ONLINE` | `true` |

Vercel จะเตือนว่าค่าที่ขึ้นต้นด้วย `VITE_` มองเห็นได้จากเบราว์เซอร์ สำหรับสองตัวนี้ไม่เป็นไร ตัวหนึ่งเป็นที่อยู่สาธารณะ อีกตัวเป็นแค่คำว่า `true`

**ขั้นที่ 5 Redeploy frontend**

เข้า **Deployments →** กด `⋯` ที่รายการล่าสุด **→ Redeploy** โดยเลือก environment เป็น Production ถ้าข้ามขั้นนี้ เว็บจะไม่เปลี่ยน เพราะค่า `VITE_` ถูกฝังลงในเว็บตอน build

เปิดหน้า "เล่น" จะเห็นฟอร์ม "สร้างห้อง"

#### กติกาของที่อยู่ (URL)

ปัญหาส่วนใหญ่มาจากตัวแปรที่อยู่สองตัวนี้ จำง่าย ๆ ว่าแต่ละตัวเก็บที่อยู่ของ**อีก project หนึ่ง**

- ขึ้นต้นด้วย `https://`
- ไม่มี `/` ปิดท้าย และไม่มี `/api`
- ใช้ที่อยู่หลักแบบสั้นของ project (ดูได้ที่ช่อง **Domains** ในหน้า Overview) ไม่ใช่ที่อยู่ยาวที่มีรหัสสุ่ม ซึ่ง Vercel สร้างให้ทุกครั้งที่ deploy เพราะที่อยู่แบบนั้นจะใช้ไม่ได้ตั้งแต่ deploy รอบถัดไป

#### หลัง deploy ครั้งแรก

- **มี commit ใหม่:** push อย่างเดียวพอ Vercel จะ build และขึ้นเว็บให้ทั้งสอง project เอง ที่อยู่เดิม ไม่ต้องไปทำอะไรที่ Vercel
- **แก้ Environment Variables:** ต้อง Redeploy project นั้น ฝั่ง frontend ต้องทำทุกครั้ง ส่วนฝั่ง backend การ Redeploy ก็เป็นวิธีที่แน่นอนที่สุดให้ค่าใหม่มีผล
- **เปลี่ยนรหัสผ่านฐานข้อมูล:** แก้ `MONGODB_URI` ที่ project backend แล้ว Redeploy
- **ปิดการเล่นออนไลน์:** ลบ `VITE_ONLINE` ออกจาก project frontend แล้ว Redeploy

#### ถ้ามีปัญหา

| อาการ | สาเหตุที่น่าจะเป็น |
| --- | --- |
| หน้า "เล่น" ยังขึ้น "เร็ว ๆ นี้" | ยังไม่ได้ Redeploy frontend หลังขั้นที่ 4 หรือค่า `VITE_ONLINE` ไม่ใช่ `true` พอดี |
| กด "สร้างห้อง" แล้วขึ้นว่าติดต่อ server ไม่ได้ | `VITE_API_URL` ผิด หรือยังไม่ได้ deploy backend |
| console ของเบราว์เซอร์ขึ้น CORS error | `CLIENT_ORIGIN` ไม่ตรงกับที่อยู่ของ frontend ทุกตัวอักษร |
| กดสร้างห้องแล้วค้างนาน จากนั้นล้มเหลว | Network Access ของ Atlas ไม่มี `0.0.0.0/0` หรือรหัสผ่านใน `MONGODB_URI` ผิด |
| `/api/health` ขึ้น `"store":"memory"` | project backend ไม่มีตัวแปร `MONGODB_URI` |
| เล่นออนไลน์ได้ที่ที่อยู่หลัก แต่ไม่ได้ที่ลิงก์ preview | ที่อยู่ของ preview ไม่อยู่ใน `CLIENT_ORIGIN` ถ้าต้องใช้ ให้เพิ่มโดยคั่นด้วยจุลภาค |
| หน้า "ตาต่อไป" ไม่มีการ์ด "นำเข้ากระดานจากรูป" | `/api/health` ขึ้น `"vision":"off"`: project backend ไม่มี `GEMINI_API_KEY` หรือยังไม่ได้ Redeploy backend หลังใส่ |
| อ่านรูปแล้วขึ้นว่าโมเดลไม่ว่างทุกตัวหรือโควตาหมด | Gemini มีคนใช้เยอะ หรือโควตาฟรีรายวันหมด รอแล้วลองใหม่ หรือเพิ่มโมเดลใน `GEMINI_MODELS` |
| อ่านรูปแล้วขึ้นว่าใช้เวลานานเกินไป | คำขอเกินเวลา 60 วินาทีของ Vercel (`maxDuration` ใน `server/vercel.json`) ลองใหม่อีกครั้ง |

#### backend ถูก build อย่างไร

ไม่ต้องตั้งค่าอะไร แต่อธิบายไว้สำหรับคนที่สงสัย: Vercel รัน TypeScript ของ server ตรง ๆ ไม่ได้ เพราะโค้ด import ไฟล์ `.ts` และโฟลเดอร์ `shared/` สคริปต์ `vercel-build` (`server/scripts/bundle.mjs`) จึงรวม server เป็นไฟล์เดียว `server/dist/app.cjs` ก่อน แล้ว `server/api/index.js` โหลดไฟล์นั้น ส่วน `server/vercel.json` ตั้งให้ฟังก์ชันรันที่สิงคโปร์ (`sin1`) เพื่ออยู่ใกล้ฐานข้อมูล ถ้า cluster ของคุณอยู่ที่อื่น ให้แก้ region ในไฟล์นั้น ถ้าอยากรันไฟล์ที่รวมแล้วบนเครื่อง: `cd server && npm run bundle && npm start` (http://localhost:3001)

### อ่านกระดานจากรูป (neuro-symbolic)

ในหน้า "ตาต่อไป" การ์ด "นำเข้ากระดานจากรูป" รับรูปแคปจอกระดานหมากดำ-ขาว 15×15 (เลือกไฟล์ ลากมาวาง หรือวางจากคลิปบอร์ด) หรือรูปที่ถ่ายด้วยกล้อง ("เปิดกล้อง": กล้องหลังบนมือถือ หรือ webcam บนคอมพิวเตอร์) โมเดลระบุตำแหน่งมุมทั้งสี่ของตารางและหมากแต่ละเม็ด เรขาคณิต (homography) วางหมากลงจุดตัด เรขาคณิตและกติกาของเกมตรวจคำตอบ ถ้าผิดจะส่งเหตุผลกลับให้ระบุใหม่ แล้วให้คนยืนยันกระดานก่อนให้ engine หาตาที่ดีที่สุด ตารางที่คำนวณจากมุมจะถูกวาดทับบนรูป และอ่านซ้ำแบบตัดเฉพาะกระดานได้ โดยจุดที่สองรอบไม่ตรงกันจะถูกวงไว้ รายละเอียดและการเทียบกับ lab Neuro-Symbolic ของวิชา: [`ai/README.md`](ai/README.md)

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

- **โมเดล:** Google Gemini เรียกจาก server ลอง `gemini-robotics-er-2-preview` ก่อน แล้วใช้ `gemini-3.5-flash-lite` และ `gemini-3.1-flash-lite` เป็นตัวสำรอง ตัวแรกเป็นโมเดลที่ทำมาเพื่อหาตำแหน่งของสิ่งต่าง ๆ ในรูป เมื่อทดสอบกับรูปถ่ายจริง 28 หมาก วางหมากถูกทุกเม็ด ขณะที่ `gemini-3.5-flash-lite` ผิด 3 จุด ตัวแรกใช้ฟรีได้วันละ 20 ครั้งต่อ project เกินจากนั้นตัวสำรองจะตอบแทน และเป็นรุ่น preview ที่ Google อาจเปลี่ยนหรือเลิกให้บริการ ถ้าหายไป (404) ตัวสำรองจะทำงานแทน ถ้าโมเดลไม่ว่าง (503) ถูกจำกัดการเรียกหรือโควตาหมด (429) หรือไม่มีโมเดลนั้นแล้ว (404) จะลองตัวถัดไป ถ้าไม่ว่างทุกตัว server จะรอ 1.5 วินาทีแล้ววนอีกรอบ จากนั้นบอกหน้าเว็บให้ลองใหม่ภายหลัง โมเดลที่ไม่ตอบภายใน 25 วินาทีนับว่าไม่ว่าง ถ้า key ผิดหรือคำขอผิด (400/401/403) จะหยุดทันที แต่ 400 จะถามซ้ำหนึ่งครั้งโดยไม่ส่ง schema ของคำตอบก่อน เผื่อปัญหาอยู่ที่ตัวเลือกนั้น หน้าเว็บแสดงว่าแต่ละครั้งโมเดลไหนตอบ และการทดลองก็บันทึกไว้ ถ้าจะเปลี่ยนรายการ: `GEMINI_MODELS=gemini-robotics-er-2-preview,gemini-3.5-flash` (คั่นด้วยจุลภาค ตัวแรกลองก่อน)
- **ทำไมให้ระบุตำแหน่งแทนการเขียนกระดาน:** ถ้าให้เขียนเป็นตัวอักษร 15 แถว โมเดลต้องนับเส้นเองและมักเลื่อนไป 1–2 เส้น การระบุตำแหน่งเป็นสิ่งที่โมเดลทำได้ดี ส่วนการนับให้โค้ดคำนวณ เมื่อทดสอบกับ `gemini-3.5-flash-lite` รูปแคปจอจริงจากผิด 8 จุดเหลือ 0 ในการทดสอบส่วนใหญ่ และรูปถ่าย 28 หมากจากผิด 34–37 จุดเหลือ 0–4 จุด ข้อผิดพลาดที่เหลือส่วนใหญ่คือหาหมากไม่ครบ ซึ่งกฎจำนวนหมากจับได้เฉพาะเมื่อจำนวนกลายเป็นไปไม่ได้ การอ่านซ้ำแบบซูมและการตรวจของคนจึงยังสำคัญ หมากที่ห่างจุดตัดทุกจุดเกิน 0.45 ช่องจะถูกปฏิเสธ และที่ห่างเกิน 0.35 ช่องจะถูกวงให้ตรวจ ค่าทั้งสองมาจากการวัดกับรูปจริง (หมากที่ถูกห่างได้ถึง 0.48 ช่อง ที่ผิดเริ่มที่ 0.51) รูปแบบคำตอบยังถูกส่งเป็น JSON schema (structured output) ทำให้โมเดลเขียน JSON ผิดไม่ได้ ถ้าโมเดลไหนไม่รองรับ จะถามซ้ำโดยไม่ส่ง schema
- **การตั้งค่า:** ขอ key ที่ https://aistudio.google.com/apikey แล้วใส่ `GEMINI_API_KEY=...` ใน `server/.env` บนเครื่อง และใน project backend บน Vercel (Settings → Environment Variables ประเภท **Secret**) แล้ว Redeploy backend การ์ดจะขึ้นเองเมื่อ server รายงานว่าพร้อม ไม่ต้องตั้งอะไรที่ project frontend เพราะใช้ `VITE_API_URL` ตัวเดียวกับการเล่นออนไลน์ในการหา backend ห้ามใส่ key ในตัวแปร `VITE_` เพราะตัวแปรเหล่านั้นถูกส่งไปทุกเบราว์เซอร์ ถ้าไม่มี key การ์ดจะถูกซ่อน
- **ไม่มี key:** รัน API ด้วย `VISION_MOCK=true` (รายการ `api-mock` ใน `.claude/launch.json`) เพื่อลองทุกขั้นด้วยโมเดลจำลอง
- **กล้อง:** เริ่มที่เลนส์หลักด้านหลัง เมื่อขอ "กล้องหลัง" iPhone จะให้กล้องเสมือนที่รวมหลายเลนส์ (เช่น "กล้องคู่ด้านหลังมุมกว้าง") ซึ่งมักเริ่มที่เลนส์อัลตร้าไวด์ ขอบภาพโค้งทำให้การคำนวณตารางคลาดเคลื่อน พอรู้ชื่อกล้องแล้วจึงสลับไปเลนส์หลักให้เอง ถ้าเครื่องมีหลายกล้อง (กล้องหน้าและหลัง กล้องหลังหลายเลนส์ บางเครื่องมีกล้องหน้าหลายตัว) จะมีรายการ "กล้อง" แสดงทุกกล้องที่เบราว์เซอร์รายงาน ตามชื่อที่อุปกรณ์ตั้ง (เลนส์หลักอยู่บนสุดพร้อมคำว่าแนะนำ และแต่ละตัวมีคำอธิบายสั้น ๆ เช่น "รวมหลายเลนส์" หรือ "มุมกว้างพิเศษ ขอบภาพโค้ง") กล้องที่เลือกจะถูกจำไว้จนกว่าจะปิดหน้าเว็บ บางรุ่นให้เบราว์เซอร์เห็นเลนส์น้อยกว่าแอปกล้องของเครื่อง บน Mac ถ้ามี iPhone อยู่ใกล้และเปิด Continuity Camera ไว้ กล้อง iPhone จะขึ้นในรายการเอง (รายการอัปเดตเมื่อกล้องเพิ่มหรือหายไป) และ Desk View ก็ขึ้นด้วยถ้า macOS และเบราว์เซอร์ส่งมาให้ Mac ตั้งชื่อกล้อง iPhone ตามชื่อเครื่อง (เช่น "Pat Camera" ไม่ใช่ "iPhone Camera") ระบบจึงจำจากกล้อง Desk View ที่มีชื่อเดียวกัน บางครั้ง macOS มี Desk View แต่เบราว์เซอร์ไม่ส่งต่อให้หน้าเว็บ การ์ดจะบอกวิธีอ้อม: แคปหน้าต่างแอป Desk View (⌘⇧4, Space, กด Control ค้างแล้วคลิก) แล้ววางด้วย ⌘V หน้าเว็บสั่งเปิดสิ่งเหล่านี้เองไม่ได้ และเมื่อใช้ผ่าน Continuity Camera macOS เป็นผู้เลือกเลนส์ของ iPhone ไม่ใช่หน้าเว็บ ถ้ากล้องซูมได้จะมีแถบปรับซูม (กล้องรวมหลายเลนส์ของ iPhone จะสลับเลนส์ตามระดับซูมด้วย) และถ้าเบราว์เซอร์เปิดไฟของกล้องได้จะมีปุ่ม "เปิดแฟลช" ไฟจะติดค้างจนกว่าจะปิดหรือปิดกล้อง หน้าเว็บสั่งไฟได้แค่เปิดหรือปิด ส่วนระดับความสว่างและความกว้างของลำแสงสงวนไว้ให้แอปของเครื่อง มีตัวเลือก 2 อย่างที่ปิดไว้จนกว่าผู้ใช้จะติ๊กเปิด: "ปรับแสงเอง" (แถบปรับให้มืดหรือสว่างกว่าที่กล้องเลือกอัตโนมัติ ขึ้นเฉพาะเมื่อเบราว์เซอร์ปรับได้ เช่น Chrome บน Android) และ "โหมดกลางคืน" ซึ่งใช้ได้ทุกเบราว์เซอร์: รูปจะทำจากทุกเฟรมในเวลาราว 1 วินาที (สูงสุด 30 เฟรม กระจายเท่า ๆ กัน) เฉลี่ยกันเพื่อลดจุดรบกวนแล้วปรับให้สว่างขึ้น (ไม่เกิน 3 เท่า) จึงต้องถือให้นิ่ง การเก็บภาพตามเวลาทำให้ได้แสงเท่ากันไม่ว่า fps เท่าไร การเปิดหน้ากล้องค้างนานจริง ๆ (long exposure) หน้าเว็บส่วนใหญ่ทำไม่ได้ กล้องจะพยายามขยับไปความละเอียดที่สูงขึ้นถึง 4K แล้วจึงขยับ fps ให้สูงขึ้นถึง 120 fps โดยยังคงความละเอียดนั้น เท่าที่เบราว์เซอร์ยอมให้ (ความละเอียดมาก่อน นับเฉพาะครั้งที่ดีขึ้นจริง และอะไรที่ทำให้ความละเอียดลดลงจะถูกย้อนกลับ) รูปแบบที่ใช้อยู่แสดงใต้ภาพ เช่น "3840×2160 · 60 fps" รูปที่ส่งให้โมเดลยังถูกย่อเหลือ 1280 px แต่การอ่านรอบสอง ("ตัดเฉพาะกระดานแล้วอ่านใหม่") จะตัดกระดานจากรูปขนาดเต็ม ตอนกดชัตเตอร์จะมีเสียงสั้น ๆ ที่สร้างในหน้าเว็บ และสั่นสั้น ๆ บน iPhone หน้าเว็บขอให้นับเป็นเสียงแบบ ambient สวิตช์ปิดเสียงจึงปิดเสียงชัตเตอร์ได้ (มือถืออื่นไม่บอกหน้าเว็บว่าเปิดโหมดเงียบอยู่หรือไม่ เสียงจึงตามระดับเสียงสื่อ) การสั่นใช้ Vibration API บน Android ส่วนบน iPhone ใช้การสั่นตอนสลับสวิตช์ (Safari 18 ขึ้นไป เป็นวิธีอ้อมที่ใช้กันทั่วไป iOS รุ่นหน้าอาจปิดได้) ส่วนรูรับแสงของเลนส์หน้าเว็บปรับไม่ได้ มือถือที่ปรับรูรับแสงได้ (เช่น iPhone 18 Pro) เปิดให้เฉพาะแอปของเครื่อง ภาพจากกล้องอยู่ในเบราว์เซอร์เท่านั้น ส่งเฉพาะรูปที่กดถ่ายเหมือนรูปที่อัปโหลด และกล้องปิดทันทีหลังถ่าย เมื่อกด "ปิดกล้อง" หรือเมื่อซ่อนการ์ด เบราว์เซอร์อนุญาตให้ใช้กล้องเฉพาะที่อยู่ `https://` และ `localhost` ที่อื่น (เช่น ทดสอบบนมือถือผ่านที่อยู่ `http://` ของคอมพิวเตอร์ในวงแลน) ปุ่มจะเปิดแอปกล้องของมือถือแทน รูปถ่ายอ่านได้แม่นน้อยกว่ารูปแคปจอ ให้กระดานอยู่ในภาพครบและถ่ายตรงจากด้านบน
- **รูปไปอยู่ที่ไหน:** ในเบราว์เซอร์ รูปอยู่ในหน่วยความจำของหน้าเว็บจนกว่าจะปิดหรือรีเฟรชหน้า server ถือรูปไว้ในหน่วยความจำเฉพาะระหว่างที่คำขอทำงาน ไม่เขียนลงดิสก์ ฐานข้อมูล หรือ log เมื่ออ่านไม่สำเร็จ server จะพิมพ์หนึ่งบรรทัดลง log ของโฮสต์ (Vercel → Logs) บอกสถานะและสาเหตุ โดยไม่มีรูป รูปถูกส่งไปให้ Google อ่าน ใน Gemini แบบฟรี Google อาจนำสิ่งที่ส่งไปปรับปรุงผลิตภัณฑ์และให้คนตรวจดูได้ (แบบเสียเงินไม่นำไปใช้) การ์ดจึงขอให้ผู้ใช้ไม่ส่งรูปที่มีข้อมูลส่วนตัว และเงื่อนไขของ Gemini กำหนดให้ผู้ใช้อายุ 18 ปีขึ้นไป
- **การทดลอง:** ใส่รูปแคปจอพร้อมเฉลยใน `experiments/vision/` แล้วรัน `npm run vision:eval` เพิ่ม `-- --max-calls=6` เพื่อจำกัดจำนวนครั้งที่เรียกโมเดล (ดู README ในโฟลเดอร์นั้น)

### โหมดออนไลน์

การเล่นออนไลน์ปิดไว้เป็นค่าเริ่มต้น เพราะต้องมี backend และฐานข้อมูล ถ้าไม่ตั้งค่าอะไร หน้า `/play` จะแสดงการ์ด "เร็ว ๆ นี้" และ `/room/:code` จะพากลับไป `/play` จะเปิดได้เมื่อ build ตัวเว็บด้วย `VITE_ONLINE=true`

สิ่งที่มีเมื่อเปิดใช้:

- สร้างห้องแล้วส่งรหัส 5 ตัวหรือลิงก์ให้เพื่อน คนที่สามที่เปิดลิงก์จะเป็นคนดู
- คนสร้างห้องเลือกผู้เดินก่อน (ฉัน / เพื่อน / สุ่ม) และเวลาคิด
- server เป็นผู้ตัดสินทุกอย่าง: ตาใคร ช่องว่างไหม ใครชนะ และใครหมดเวลา
- ขอย้อนตาได้เฉพาะตาที่เพิ่งเดิน และอีกฝ่ายต้องยอมรับ
- ขอเล่นอีกครั้งได้ โดยต้องตอบรับทั้งสองฝ่าย แล้วสลับสีหมาก
- ขอเวลานอกได้ 5 ถึง 60 วินาที อีกฝ่ายมีเวลาตอบ 5 วินาที ระหว่างนั้นเกมเดินต่อตามปกติ ถ้าตกลง นาฬิกาทั้งสองฝ่ายจะหยุด กระดานจะถูกซ่อนจากทุกคน (รวมผู้ชม) และมีตัวนับถอยหลัง จากนั้นเกมเดินต่อเอง ถ้าไม่ตอบหรือปฏิเสธ ทุกอย่างเป็นไปตามเดิม
- ผู้เล่นเห็นจำนวนผู้ชมที่กำลังดูอยู่
- เปิดคำแนะนำตาต่อไปได้ในห้อง: คำนวณบนเครื่องของผู้เล่นเอง แสดงเฉพาะตาของตัวเอง อีกฝ่ายไม่เห็น
- ไม่ต้อง login: แต่ละเครื่องเก็บ token ของห้องไว้ใน `localStorage`
- ใช้ polling ทุก 1 วินาที และห้องที่เงียบเกิน 24 ชั่วโมงจะถูกลบ

**ลองบนเครื่อง**

1. สร้างไฟล์ `client/.env.local` ที่มีบรรทัด `VITE_ONLINE=true`
2. เปิด `npm run dev` และ `npm run dev:server` (API ที่ http://localhost:3000) คู่กัน
3. ถ้าไม่มี `server/.env` server จะเก็บห้องในหน่วยความจำ ซึ่งพอสำหรับทดลอง
4. ใช้สองเบราว์เซอร์ (หรือหน้าต่างปกติกับหน้าต่างไม่ระบุตัวตน) เพราะสองแท็บในเบราว์เซอร์เดียวกันจะถือ token เดียวกัน

ถ้าจะเปิดการเล่นออนไลน์บนเว็บจริง ทำตามหัวข้อ [วิธี deploy บน Vercel](#วิธี-deploy-บน-vercel) ส่วนที่ 2

### การเก็บ log

เกมออนไลน์ถูกบันทึกไว้เพื่อวิเคราะห์การเล่นภายหลัง ส่วนเกมบนเครื่องเดียว (สองคนบนจอเดียว) และหน้า "ตาต่อไป" ทำงานในเบราว์เซอร์ทั้งหมด ไม่ผ่าน server จึงไม่ถูกบันทึก ยกเว้นการนำเข้ากระดานจากรูป ซึ่งส่งรูปไปให้ server อ่าน และก็ไม่ถูกบันทึกเช่นกัน

**สิ่งที่ไม่เก็บเด็ดขาด:** ชื่อ บัญชีผู้ใช้ อีเมล IP address ข้อมูลเบราว์เซอร์หรืออุปกรณ์ และ token ของผู้เล่น รายการใน log ผูกกับรหัสห้องสุ่ม 5 ตัวเท่านั้น เว็บแจ้งเรื่องนี้ไว้ที่หัวข้อ `/manual#privacy` และใต้ปุ่ม "สร้างห้อง"

**เก็บที่ไหน:** สอง collection ในฐานข้อมูล `gomoku` เขียนโดย `server/src/log.ts` ผ่าน `server/src/store.ts`

| Collection | หนึ่งเอกสารต่อ | ถูกลบอัตโนมัติ |
| --- | --- | --- |
| `events` | หนึ่งเหตุการณ์ เรียงตามเวลา | ไม่ลบ |
| `games` | หนึ่งเกมที่จบ | ไม่ลบ |
| `rooms` | หนึ่งห้องที่กำลังเล่น (สถานะปัจจุบัน ไม่ใช่ log) | 24 ชั่วโมงหลังการเปลี่ยนแปลงครั้งสุดท้าย |

**เขียนตอนไหน:** ทันทีหลังบันทึกการเปลี่ยนแปลงของห้องสำเร็จ ภายในคำขอเดียวกัน การกระทำที่ถูกปฏิเสธ (เดินผิดตา วางช่องที่มีหมากแล้ว) ไม่ถูกบันทึก ถ้าเขียน log ไม่สำเร็จ ระบบจะพิมพ์ข้อผิดพลาดแล้วเล่นต่อได้ตามปกติ การเก็บ log ไม่ทำให้เกมสะดุด

#### ประเภทของเหตุการณ์

| `type` | เกิดเมื่อ | `color` | ฟิลด์เพิ่ม |
| --- | --- | --- | --- |
| `create` | สร้างห้อง | สีของผู้สร้าง | `minutes`, `first` (`me` / `opponent` / `random`) |
| `join` | ผู้เล่นคนที่สองเข้าห้อง เกมและนาฬิกาเริ่ม | สีของผู้เข้า | |
| `move` | วางหมาก (ทุกตา ไม่มีข้อยกเว้น) | ผู้วาง | `ply`, `cell`, `label`, `thinkMs`, `clock`, `advice`, `adviceBest` |
| `undo_request` | ขอย้อนตาล่าสุดของตัวเอง | ผู้ขอ | `ply` |
| `undo_accept` | อีกฝ่ายยอมรับ เกมย้อนหนึ่งตา | ผู้ตอบ | `ply` (ก่อนย้อน) |
| `undo_decline` | อีกฝ่ายปฏิเสธ | ผู้ตอบ | `ply` |
| `undo_cancel` | ผู้ขอยกเลิกคำขอเอง | ผู้ขอ | `ply` |
| `pause_request` | ขอเวลานอก | ผู้ขอ | `ply`, `seconds` |
| `pause_accept` | อีกฝ่ายตกลง นาฬิกาหยุดเป็นเวลา `seconds` วินาที | ผู้ตอบ | `ply`, `seconds` |
| `pause_decline` | อีกฝ่ายปฏิเสธ | ผู้ตอบ | `ply`, `seconds` |
| `pause_cancel` | ผู้ขอยกเลิกคำขอเอง | ผู้ขอ | `ply`, `seconds` |
| `resign` | ยอมแพ้ | ผู้ยอมแพ้ | `ply` |
| `timeout` | server พบว่านาฬิกาหมด | ฝ่ายที่หมดเวลา | `ply` |
| `rematch_request` | คนแรกขอเล่นอีกครั้ง | ผู้ขอ | `ply` |
| `rematch_start` | คนที่สองตอบรับ สลับสีหมาก | ผู้ตอบรับ | `game` เป็นเลขเกมใหม่แล้ว |
| `finish` | เกมจบ ไม่ว่าด้วยเหตุใด (หนึ่งรายการต่อเกมเสมอ) | `null` (server เป็นผู้บันทึก) | `ply`, `winner`, `reason`, `clock` |

#### ฟิลด์ที่มีในทุกเหตุการณ์

| ฟิลด์ | ความหมาย |
| --- | --- |
| `type` | ประเภทตามตารางข้างบน |
| `code` | รหัสห้อง เช่น `JARZ5` |
| `game` | เกมที่เท่าไรในห้อง เริ่มที่ 1 และเพิ่มขึ้นทุกครั้งที่เล่นอีกครั้ง |
| `at` | เวลาที่เกิด เป็นเวลาสากล UTC (เวลาไทยคือ UTC+7) |
| `color` | `1` = ดำ, `2` = ขาว, `null` = server |

#### ฟิลด์ของเหตุการณ์ `move`

| ฟิลด์ | ความหมาย |
| --- | --- |
| `ply` | จำนวนหมากบนกระดานหลังตานี้ (1 = หมากตัวแรก) |
| `cell` | ตำแหน่งเป็นเลข 0–224: `แถว × 15 + คอลัมน์` นับจากมุมซ้ายบน |
| `label` | ตำแหน่งเดียวกันเป็นชื่อช่อง: คอลัมน์ `A`–`O` แถว `1`–`15` นับจากล่าง (`H8` คือกลางกระดาน) |
| `thinkMs` | เวลาตั้งแต่เริ่มตาของผู้เล่นจนวาง หน่วยมิลลิวินาที วัดโดย server |
| `clock` | เวลาคงเหลือ `[ดำ, ขาว]` หลังวาง หน่วยมิลลิวินาที |
| `advice.on` | เปิด "แสดงคำแนะนำตาต่อไป" อยู่หรือไม่ |
| `advice.timeMs` | เวลาคิดที่เลือกอยู่ ณ ตอนวาง (ค่าล่าสุด) |
| `advice.rank` | อันดับของช่องที่วางในรายการแนะนำบนจอ (1 = อันดับแรก) เป็น `null` ถ้าไม่อยู่ในรายการ |
| `advice.shown` | จำนวนตาที่แนะนำบนจอ ถ้าเป็น `0` แปลว่าวางก่อนที่คำแนะนำจะขึ้น |
| `advice.depth` | ความลึกของการค้นที่ให้คำแนะนำชุดนั้น |
| `advice.best` | ตาที่แนะนำอันดับแรก เป็นเลขช่อง |
| `advice.score` | คะแนนของตาอันดับแรก (ตั้งแต่ 40000 ขึ้นไปแปลว่าเจอแนวบังคับ) |
| `advice.changes` | จำนวนครั้งที่เปลี่ยนเวลาคิด นับจากตาก่อนหน้าของผู้เล่นคนนั้น |
| `advice.stops` | จำนวนครั้งที่กด "หยุดคิด" นับจากตาก่อนหน้าของผู้เล่นคนนั้น |
| `advice.done` | ตอนวางหมาก การคิดรอบล่าสุดครบเวลาแล้วหรือยัง |
| `adviceBest` | `advice.best` ในรูปชื่อช่อง เช่น `H9` |

เมื่อปิดคำแนะนำ `advice.on` เป็น `false` และฟิลด์อื่นของ `advice` เป็น `null` ทั้งหมด

#### เอกสารใน `games`

| ฟิลด์ | ความหมาย |
| --- | --- |
| `code`, `game` | ห้องไหน และเกมที่เท่าไรในห้อง (คู่นี้ไม่ซ้ำกัน) |
| `minutes` | เวลาคิดต่อคน `0` = ไม่จับเวลา |
| `moves`, `labels` | ลำดับตาเดินสุดท้าย เป็นเลขช่องและเป็นชื่อช่อง ไม่รวมตาที่ถูกย้อน |
| `plies` | จำนวนตา |
| `winner` | `1` = ดำ, `2` = ขาว, `0` = เสมอ |
| `reason` | `five` (เรียงห้า), `time` (หมดเวลา), `resign` (ยอมแพ้) หรือ `draw` (เสมอ) |
| `startedAt`, `endedAt`, `durationMs` | เวลาเริ่ม เวลาจบ และความยาวของเกม |

ตัวอย่าง log จริงอยู่ในส่วนภาษาอังกฤษด้านบน (หัวข้อ Example)

#### สิ่งที่ควรรู้ก่อนวิเคราะห์

- **ข้อมูล `advice` ส่งมาจากเบราว์เซอร์** server เก็บเฉพาะค่าที่รูปแบบถูกต้อง แต่ตรวจไม่ได้ว่าเป็นความจริง ส่วนค่าอื่นทั้งหมด (`thinkMs`, `clock`, ตาเดิน, ผลเกม) server เป็นผู้ตัดสิน
- **`rank: null` มีสองสาเหตุ:** ผู้เล่นไม่ทำตามรายการ หรือวางก่อนที่รายการจะขึ้น ใช้ `advice.shown` แยกได้
- **`advice.done` เป็น `true` ได้ก่อนครบเวลา** เมื่อการค้นจบเร็วเพราะเจอผลบังคับหรือถึงความลึกสูงสุด
- **การย้อนตาแก้เกม แต่ไม่แก้ log** เหตุการณ์ `move` ของตาที่ถูกย้อนยังอยู่ใน `events` มีเพียง `games.moves` ที่แสดงเกมสุดท้าย
- **คำขอเวลานอกที่ไม่มี `pause_accept`, `pause_decline` หรือ `pause_cancel` ตามมา คือคำขอที่หมดอายุโดยไม่มีคนตอบ** (5 วินาที) การหมดอายุไม่มีเหตุการณ์ของตัวเอง
- **`thinkMs` ของตาที่เดินหลังเวลานอก นับเฉพาะเวลาหลังเกมเดินต่อ** ไม่รวมเวลาที่คิดไปก่อนหน้า
- **นับจำนวนเกมจาก `finish`** ไม่ใช่ `resign` หรือ `timeout` เพราะทุกเกมที่จบมีหนึ่งรายการเสมอ เกมที่ยังเล่นอยู่หรือถูกทิ้งกลางคันจะไม่มี
- **คำแนะนำเป็นของแต่ละคน** ผู้เล่นแต่ละฝ่ายเปิดปิดเอง ใช้ `color` กรองเพื่อดูทีละฝ่าย
- **ขนาด** เหตุการณ์ `move` ราว 400 ไบต์ เกม 40 ตาจึงราว 20 KB cluster ฟรี 512 MB เก็บได้ประมาณ 25,000 เกม

#### การดูข้อมูล

ใน Atlas: Data Explorer → `gomoku` → `events` หรือ `games` ตัวอย่างคำสั่งวิเคราะห์อยู่ในส่วนภาษาอังกฤษ (หัวข้อ Looking at the data) ใช้ได้ทั้งในแท็บ Aggregations และใน `mongosh`

ถ้าจะนำไปใช้กับ Python หรือสเปรดชีต ใช้ปุ่ม export ของ Atlas หรือคำสั่ง `mongoexport --uri "$MONGODB_URI" --db gomoku --collection events --out events.json` ถ้าต้องการเริ่มเก็บใหม่ ให้ลบ collection `events` และ `games` ระบบจะสร้างใหม่เองเมื่อมีเกมถัดไป

### API

token ส่งผ่าน header `Authorization: Bearer <token>`

| Method | Path | ทำอะไร |
| --- | --- | --- |
| POST | `/api/rooms` | สร้างห้อง `{ first, minutes }` → `{ code, token, color }` |
| POST | `/api/rooms/:code/join` | เข้าห้อง → `{ token, color }` หรือ `{ spectator: true }` |
| GET | `/api/rooms/:code` | สถานะห้อง (ใช้ polling) |
| POST | `/api/rooms/:code/move` | `{ cell }` |
| POST | `/api/rooms/:code/undo` | `{ action: request / accept / decline / cancel }` |
| POST | `/api/rooms/:code/resign` | ยอมแพ้ |
| POST | `/api/rooms/:code/pause` | เวลานอก: `{ action: request / accept / decline / cancel, seconds }` |
| POST | `/api/rooms/:code/rematch` | ขอเล่นอีกครั้ง |
| POST | `/api/vision/read` | อ่านกระดานจากรูป: `{ image, previous? }` (data URL และกระดานจากการอ่านครั้งก่อนเพื่อเทียบ ถ้ามี) → กระดาน มุมและหมากที่พบ ทุกครั้งที่อ่าน และผลของแต่ละด่าน |
| GET | `/api/health` | เช็คว่า API ทำงาน และตั้งค่าการอ่านรูปแล้วหรือยัง |

### ที่มาของเนื้อหา

ทฤษฎีอ้างอิงจากสไลด์ Game playing (บทที่ 6) ประกอบตำรา *Artificial Intelligence: A Modern Approach* ของ Russell & Norvig ฉบับที่ 2 (ชุดสไลด์ที่วิชาลิงก์ไว้ ในฉบับที่ 4 ปัจจุบันเนื้อหาเดียวกันอยู่บทที่ 5 Adversarial Search and Games) ส่วนการอ่านกระดานจากรูปใช้โครงของ lab Neuro-Symbolic ในวิชา (LLM + Z3) ตามแนว Logic-LM (Pan et al., 2023) และคำนวณ homography ตาม Hartley & Zisserman (2004) รายละเอียดอยู่ในหน้า `/references` เว็บนี้ทำเพื่อการศึกษา ไม่ใช่เชิงพาณิชย์
