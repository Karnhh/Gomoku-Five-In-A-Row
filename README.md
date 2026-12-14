# Gomoku · หมากห้าตัว

[English](#english) · [ภาษาไทย](#ภาษาไทย)

---

## English

Five in a row (Gomoku) on a 15×15 board: a board to play on with a friend, an α–β + Eval engine that estimates where to play next, reading a board from a screenshot (neuro-symbolic), and a handbook that explains how it works.
The site is bilingual (Thai / English) and supports dark mode.

### Pages

| Page           | Content                                                                                                                                                                                                                                                                                                                                                                           |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/play`        | Two players on one device: choose who moves first, clock, undo, tap-twice-to-confirm, and optional next-move advice during play                                                                                                                                                                                                                                                   |
| `/multi`       | 3–8 players, on one device or each on their own (room code): the same 15×15 board, a stone colour per player (player numbers on the stones optional), tap-twice-to-confirm, and next-move advice from a paranoid α–β search                                                                                                                                                       |
| `/analyze`     | Where should I play next: set up a board (or import it from a screenshot or a camera photo), get advice with a heatmap, and view a 2-ply sub-tree with its pruned branches                                                                                                                                                                                                        |
| `/theory`      | How the AI chooses a move, from scratch: game trees, minimax and α–β with a step-through tree, then why the full tree is out of reach, limiting candidate moves, cutoff + Eval, move ordering, iterative deepening; and (section 10) how a board is read from a picture the neuro-symbolic way, with an architecture diagram and a step-through demo that uses the stand-in model |
| `/patterns`    | Pattern library: open four, open three, split three, and the 4-3 / 4-4 / 3-3 forks                                                                                                                                                                                                                                                                                                |
| `/manual`      | User manual                                                                                                                                                                                                                                                                                                                                                                       |
| `/references`  | Sources                                                                                                                                                                                                                                                                                                                                                                           |
| `/room/:code`  | Online room (needs the backend, see Deploying to Vercel)                                                                                                                                                                                                                                                                                                                          |
| `/multi/:code` | Online room for 3–8 players (needs the backend). A 3–8 player code opened at `/room/` (or a two-player code at `/multi/`) is sent to the right page                                                                                                                                                                                                                               |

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
npm run lint         # ESLint: code-quality rules for every package
npm run format       # Prettier: rewrites every file in the project's style (format:check only reports)
npm run build
```

Code style: Prettier formats every file (settings in `.prettierrc.json`, 120 columns, single quotes) and ESLint (`eslint.config.mjs`) checks the code with the TypeScript and React Hooks rules. Every file starts with a comment on what it is for, and everything a file exports has a `/** … */` comment, so editors show it on hover. Run `npm run format` and `npm run lint` before committing.

To try online play without touching the database, start the `api-memory` entry of `.claude/launch.json`: the API on port 3000 with `MONGODB_URI_DEV` blanked (rooms are kept in memory and vanish on restart) and the stand-in picture model. Two browser tabs on different ports (`dev` on 5173 and `dev2` on 5174) keep separate seat keys, so they act as two devices.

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
  game-playing/multi.ts       3–8 players: paranoid α–β (everyone else plays as one team)
  neuro-symbolic/             reading a board from a picture: prompt, gates, feedback loop
shared/   rules.ts            the rules: checkWin, isValidMove (used by client and server)
          multi.ts            turns and results of a 3–8 player game
          room.ts             types of the online-room API
          multiroom.ts        types of the 3–8 player room API
client/   Vite + React + TypeScript (the website)
  src/ai-worker/              runs the engine in a Web Worker so the page does not freeze
  src/vision/                 shrinks screenshots and calls the server to read them
  src/components/             board, advice, sub-tree, picture import and camera, theory demos
  src/pages/                  the pages
  src/online/                 room API calls and the online on/off flag
server/   Express + TypeScript
  src/game.ts                 all room logic as pure functions
  src/multigame.ts            3–8 player room logic as pure functions
  src/store.ts                room storage: MongoDB if MONGODB_URI (production) or MONGODB_URI_DEV (anything else) is set, otherwise in memory
  src/rooms.ts                room routes
  src/multirooms.ts           3–8 player room routes (/api/multi)
  src/http.ts                 helpers both room routers share (codes, tokens, errors)
  src/security.ts             security headers, rate limits, hashed seat tokens
  src/vision.ts               board-reading route: calls the vision model (Gemini)
  scripts/bundle.mjs          bundles the server into one file for Vercel
  scripts/vision-eval.ts      the board-reading experiment
  api/index.js                Vercel entry point (imports the bundle)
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

   | Name             | Value                                                       | Type   |
   | ---------------- | ----------------------------------------------------------- | ------ |
   | `MONGODB_URI`    | the connection string from Step 1                           | Secret |
   | `CLIENT_ORIGIN`  | `https://my-gomoku.vercel.app` (the **frontend's** address) | Config |
   | `GEMINI_API_KEY` | optional: turns on reading boards from pictures             | Secret |

4. Press **Deploy**.

**Step 3. Check the backend**

Open `https://my-gomoku-api.vercel.app/api/health` in a browser. You should see:

```json
{
  "ok": true,
  "store": "mongodb",
  "env": "production",
  "vision": "gemini",
  "visionModels": ["gemini-robotics-er-2-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
}
```

If you see `"store":"memory"`, the `MONGODB_URI` variable did not arrive. Fix that before going on. `"vision":"off"` only means `GEMINI_API_KEY` is not set: everything else works, and the picture card stays hidden.

**Step 4. Tell the frontend about the backend**

In the **frontend** project: **Settings → Environment Variables**, add two variables, both of type **Config**:

| Name           | Value                                                          |
| -------------- | -------------------------------------------------------------- |
| `VITE_API_URL` | `https://my-gomoku-api.vercel.app` (the **backend's** address) |
| `VITE_ONLINE`  | `true`                                                         |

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

#### Branches and previews

Only the production branch (`main`) updates the real site. Pushing any other branch, such as `feature/multiplayer`, makes Vercel build a **Preview** of both projects at addresses of their own (`<project>-git-<branch>-<account>.vercel.app`); the real site does not change until the branch is merged into `main`. Things to know:

- **Preview variables:** variables ticked for _Preview_ are used by previews too, but the database is the exception: only production reads `MONGODB_URI`. A preview backend (and a local run) reads `MONGODB_URI_DEV` instead, so preview data cannot reach the real database. Without `MONGODB_URI_DEV` a preview keeps rooms in memory, which loses them between requests, and `/api/health` says so. Every event and game record carries an `env` field (`production`, `preview`, `development` or `local`, from Vercel's `VERCEL_ENV`), so preview and local data can be filtered out: see "Looking at the data". `/api/health` shows the value too.
- **Online play and picture reading on a preview:** a preview frontend still points at the production backend (`VITE_API_URL`), which only accepts requests from the addresses in `CLIENT_ORIGIN`, so these two features fail there. To test them, give the branch its own values: in the frontend project, `VITE_API_URL` = the backend's branch address (Preview, that branch only); in the backend project, add the frontend's branch address to `CLIENT_ORIGIN` for Preview. Then redeploy both previews. Play on one device (two or 3–8 players), the theory and the advice on "Next move" need no backend and work on any preview.
- **Who can open a preview:** Vercel protects previews by default (Settings → Deployment Protection), so only people signed in to the Vercel team can open them until that is turned off.

#### If something goes wrong

| What you see                                                    | Likely cause                                                                                                                                  |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| The Play page still says "Coming soon"                          | the frontend was not redeployed after Step 4, or `VITE_ONLINE` is not exactly `true`                                                          |
| "Create room" says it cannot reach the server                   | `VITE_API_URL` is wrong, or the backend is not deployed                                                                                       |
| The browser console shows a CORS error                          | `CLIENT_ORIGIN` does not match the frontend's address character for character                                                                 |
| Creating a room hangs for a long time, then fails               | Atlas Network Access lacks `0.0.0.0/0`, or the password inside `MONGODB_URI` is wrong                                                         |
| `/api/health` shows `"store":"memory"`                          | `MONGODB_URI` is missing from the backend project                                                                                             |
| Online play works on the main address but not on a preview link | preview addresses are not in `CLIENT_ORIGIN`; add them, separated by commas, if you need them                                                 |
| "Import a board from a picture" does not appear on "Next move"  | `/api/health` shows `"vision":"off"`: `GEMINI_API_KEY` is missing from the backend project, or the backend was not redeployed after adding it |
| Reading a picture says every model is busy or out of quota      | Gemini is crowded, or the free daily quota is used up. Wait and try again, or add another model to `GEMINI_MODELS`                            |
| Reading a picture says it took too long                         | the request ran past Vercel's 60-second limit (`maxDuration` in `server/vercel.json`); try again                                              |

#### How the backend build works

Nothing to configure, but for the curious: Vercel cannot run the server's TypeScript directly, because it imports `.ts` files and the `shared/` folder. So the `vercel-build` script (`server/scripts/bundle.mjs`) first packs the server into one file, `server/dist/app.cjs`, and `server/api/index.js` loads it. `server/vercel.json` runs the function in Singapore (`sin1`) to sit next to the database; change the region there if your cluster is somewhere else. To run the same bundle on your machine: `cd server && npm run bundle && npm start` (http://localhost:3001).

### 3–8 players

"Play" → "3–8 players" (`/multi`), on one device or each on their own device. The same 15×15 board; players take turns in order 1, 2, …, n and back to 1; the first five in a row of one colour wins, and a full board is a draw. Players 1 and 2 keep black and white; 3–8 are red, blue, green, purple, orange and cyan. Each stone can carry its player number (on by default), so players can be told apart without relying on colour alone; with numbers on, the advice ranks are drawn as dashed rings so they never look like a stone.

- **Online, each on their own device:** "Separate devices (online)" creates a room for the chosen number of players and gives a code and link, as for two players. Players take seats 1, 2, … in the order they arrive, and the game starts by itself when every seat is taken; player 1, who created the room, can also start it as soon as at least 3 are in (the room then shrinks to them), and if player 1 has been away for 30 seconds anyone seated can. Anyone arriving later watches. To stay simple there are no clocks, no take-backs and no time-outs. A player may leave the game: their stones stay and their turns are skipped, and when one player is left they win. A player who has been disconnected for 30 seconds loses their turn once it has waited 15 seconds, one turn at a time, so one closed tab cannot stall everyone while someone who just stepped away (to send the code, say) gets a moment to come back; they carry on when they are back (making a move also counts as being online). When a game ends, anyone seated can start the next one, and the first move goes round one seat. The advice runs on each player's own device, as in two-player rooms.
- **Same code space:** the server never gives a 3–8 player room a code a two-player room uses, or the other way round, and each room page sends a code of the other kind to the right page.
- **The advice:** minimax and α–β assume two sides whose gains are each other's losses. With more players the helper makes the _paranoid_ assumption (Sturtevant & Korf, 2000): the player to move is MAX and every other player is one MIN team that only wants MAX to lose, so a five by anyone else counts as a loss. That brings the game back to two sides, so the same α–β, move ordering, iterative deepening and time limit apply. Eval counts, for each player, the windows of five that hold only that player's stones (the same weights as the two-player Eval), and scores MAX's lines minus those of the most dangerous other player. The cost is pessimism (real opponents each want to win and do not team up), and with n players one round of moves is n plies deep, so the more players, the fewer rounds the search sees.
- **Code:** rules in `shared/multi.ts`, search in `ai/game-playing/multi.ts` (both with tests), page in `client/src/pages/MultiPlay.tsx`. The engine worker runs the paranoid search when it is given more than two players.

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
- **Where it is offered:** on the free quota, the Gemini API terms allow serving end users only outside the EU/EEA, Switzerland and the UK, so on Vercel the server refuses picture reading (HTTP 451) to visitors from those countries, using the country Vercel's edge reports. Setting up a board by hand still works everywhere. If the Gemini project is on a paid plan, set `GEMINI_PAID=true` to offer it everywhere. Check the current [Gemini API Additional Terms](https://ai.google.dev/gemini-api/terms) before deploying.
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

### Security

The site has no accounts and no passwords; what it protects is who holds which seat, the database, and the picture-reading quota. Checked against the OWASP Top 10 and the DVWA list (brute force, injection, CSRF, file inclusion and upload, weak session IDs, XSS, weak cryptography).

- **Seats:** a seat is opened by a 128-bit random token (made with Node's `crypto` or the browser's `crypto.getRandomValues`). The database stores only its SHA-256 hash, and tokens are compared in constant time, so a copy of the database hands out no seats. Rooms created before this change keep working until they expire.
- **No cookies, so no CSRF:** the token travels in an `Authorization` header that another site cannot add, and CORS lets only the site itself read the API (the local development origins are refused on the real site).
- **Rate limits** (`server/src/security.ts`), per client:

  | What                                       | Limit                                                              |
  | ------------------------------------------ | ------------------------------------------------------------------ |
  | Any API request                            | 20,000 a minute (a flood guard: about 300 devices polling at once) |
  | Looking up a room code that does not exist | 120 a minute, then refused before the database is read             |
  | Creating rooms                             | 300 every 10 minutes                                               |
  | Reading a picture                          | 20 every 10 minutes                                                |

  A client is told apart by its IP address scrambled with a random key that exists only in the server's memory; the address is never logged or stored. A school network usually reaches the server from one address, so the limits are sized for a few hundred devices behind it. On Vercel each running instance counts on its own, so for a shared limit also turn on rate limiting in the project's Firewall settings.

- **Input:** room codes must be 5 characters of the code alphabet, cells whole numbers on the board, options one of the allowed values, and the advice block is rebuilt field by field. Database queries are built only from these checked values, so there is no NoSQL injection. Bodies are capped at 10 KB (8 MB for pictures), and a picture must really start like a PNG, JPEG or WebP file, not just claim to be one.
- **Output:** React escapes all text and the site never inserts HTML, evaluates code, or runs shell commands. Errors from the model service are written to the server log only; visitors see a plain message.
- **Headers:** the API sends `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`, a CSP that allows nothing, and HSTS on Vercel; it does not name its framework. The built site carries a Content Security Policy (scripts from the site only; data only to the site and its API) and `client/vercel.json` adds framing protection, `Permissions-Policy` (the camera for this site only), `Referrer-Policy`, `Cross-Origin-Opener-Policy` and HSTS.
- **Availability:** if MongoDB cannot be reached, requests fail with a 500 and the next one tries again; the server stays up. Spectator lists are capped at 100 per room, so they cannot grow a room without limit.
- **Dependencies:** `npm audit` reports no known vulnerabilities (mongodb 7.10, react-router 7.18, vite 6.4, esbuild 0.25, as of December 2026). New holes are found all the time: run `npm audit` before each release, or turn on Dependabot alerts on GitHub. Holes nobody knows about yet (zero-days) cannot be patched in advance; the policy, headers, checks and limits above are there so that one would be hard to use.
- **Secrets** live only in `server/.env` (never committed) and in Vercel's environment variables. If one has ever been shown somewhere else, change it in MongoDB Atlas or Google AI Studio and update Vercel.

### Logging

Online games are logged so that play can be analysed later. Local games (two players on one device) and the "Next move" page run entirely in the browser, never reach the server, and are not logged. The one exception is importing a board from a picture: the picture goes to the server to be read, and that is not logged either.

**What is never stored:** names, accounts, e-mail addresses, IP addresses, user agents or device details, and player tokens. A log entry is tied only to a random 5-character room code. The site says so on the `/manual#privacy` section and under the "Create room" button.

**Where:** two collections in the `gomoku` database, written by `server/src/log.ts` through `server/src/store.ts`.

| Collection | One document per                     | Deleted automatically          |
| ---------- | ------------------------------------ | ------------------------------ |
| `events`   | thing that happened, in time order   | never                          |
| `games`    | finished game                        | never                          |
| `rooms`    | room in play (live state, not a log) | 24 hours after the last change |

**When it is written:** right after the room change is saved, inside the same request. A rejected action (wrong turn, occupied point) is not logged. If a log write fails, the error is printed and the game carries on: logging never blocks play.

#### Event types

| `type`            | When                                                                                   | `color`                                       | Extra fields                                                       |
| ----------------- | -------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------ |
| `create`          | a room is created                                                                      | the creator's colour                          | `minutes`, `first` (`me` / `opponent` / `random`)                  |
| `join`            | the second player sits down; the game and the clock start                              | the joiner's colour                           |                                                                    |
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
| `rematch_start`   | the second player agrees; colours swap                                                 | the one who agreed                            | `game` is already the new game number                              |
| `finish`          | a game ends, for any reason (exactly one per game)                                     | `null` (written by the server)                | `ply`, `winner`, `reason`, `clock`                                 |
| `start`           | a 3–8 player game starts: all seats taken, or started early by player 1                | player 1 when started early, otherwise `null` | `players`                                                          |
| `leave`           | a player leaves a 3–8 player game                                                      | the one who left                              | `ply`                                                              |
| `skip`            | a turn passes because the player to move was offline for 30 s and the turn waited 15 s | the player skipped                            | `ply`                                                              |
| `new_game`        | a new 3–8 player game in the same room                                                 | the one who started it                        | `game` is already the new game number                              |

Events from 3–8 player rooms also carry `mode: 'multi'` and `players` (3–8), and their `color` is the player's seat (1–8). Two-player events have neither field.

#### Fields common to every event

| Field   | Meaning                                                                                                                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`  | one of the types above                                                                                                                                                                          |
| `code`  | room code, such as `JARZ5`                                                                                                                                                                      |
| `game`  | game number inside the room; starts at 1 and goes up on each rematch                                                                                                                            |
| `at`    | when it happened, as a UTC date (Thailand is UTC+7)                                                                                                                                             |
| `color` | `1` = black, `2` = white, `null` = the server                                                                                                                                                   |
| `env`   | where it was recorded: `production` (the real site), `preview` (a branch preview), `development` or `local`. Records made before this field existed have none; they all came from the real site |

#### Fields of a `move` event

| Field            | Meaning                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------- |
| `ply`            | number of stones on the board after this move (1 = the first stone)                                         |
| `cell`           | the point as a number 0–224: `row × 15 + column`, counted from the top-left                                 |
| `label`          | the same point as a board label: column `A`–`O`, row `1`–`15` from the bottom (`H8` is the centre)          |
| `thinkMs`        | time from the start of this player's turn to the move, in ms, measured by the server                        |
| `clock`          | ms left for `[black, white]` after the move                                                                 |
| `advice.on`      | was "Show next-move advice" switched on                                                                     |
| `advice.timeMs`  | the thinking time selected at the moment of the move (the latest choice)                                    |
| `advice.rank`    | rank of the played point among the suggestions on screen (1 = the top one); `null` if it was not among them |
| `advice.shown`   | how many suggestions were on screen; `0` means the player moved before any appeared                         |
| `advice.depth`   | search depth the suggestions came from                                                                      |
| `advice.best`    | the top suggestion, as a cell number                                                                        |
| `advice.score`   | engine score of the top suggestion (40000 and above mean a forced line was found)                           |
| `advice.changes` | how many times the player changed the thinking time since their previous move                               |
| `advice.stops`   | how many times the player pressed "Stop" since their previous move                                          |
| `advice.done`    | had the latest search run its full time when the stone was placed                                           |
| `adviceBest`     | `advice.best` as a board label, such as `H9`                                                                |

When advice is off, `advice.on` is `false` and every other `advice` field is `null`.

#### A `games` document

| Field                                | Meaning                                                                                                                    |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `code`, `game`                       | which room and which game in it (unique together)                                                                          |
| `minutes`                            | thinking time per player; `0` = no clock                                                                                   |
| `moves`, `labels`                    | the final move list, as cell numbers and as labels; moves that were taken back are not in it                               |
| `plies`                              | number of moves                                                                                                            |
| `winner`                             | `1` = black, `2` = white, `0` = draw                                                                                       |
| `reason`                             | `five`, `time`, `resign` or `draw`; `last` in a 3–8 player game that ended because everyone else left                      |
| `mode`, `players`, `by`              | 3–8 player games only: `'multi'`, the number of players, and the seat that placed each move (`winner` is then a seat, 1–8) |
| `startedAt`, `endedAt`, `durationMs` | when the game started and ended, and its length                                                                            |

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

Records written from a preview or a local run have `env` set to `preview`, `development` or `local`. To keep only the real site, start a query with `{ $match: { env: { $in: ['production', null] } } }` (`null` also matches records made before the field existed, which all came from the real site), or delete test data with `db.events.deleteMany({ env: { $in: ['preview', 'development', 'local'] } })` and the same on `games`.

Records of 3–8 player rooms carry `mode: 'multi'`; two-player records have no `mode`. The examples below look at two-player games only (`mode: { $exists: false }`); use `mode: 'multi'` for the others, where `color` and `winner` are seats 1–8 and there is no clock.

In Atlas: Data Explorer → `gomoku` → `events` or `games`. The Aggregations tab, or `mongosh`, runs queries such as:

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
db.games.aggregate([
  { $match: { mode: { $exists: false } } },
  { $group: { _id: { winner: '$winner', reason: '$reason' }, games: { $sum: 1 } } },
]);

// Replay one game, event by event
db.events.find({ code: 'JARZ5', game: 1 }).sort({ at: 1 });
```

To export for Python or a spreadsheet, use Atlas's export button on a collection, or `mongoexport --uri "$MONGODB_URI" --db gomoku --collection events --out events.json`. To start over, drop the `events` and `games` collections; they are recreated on the next game.

### API

The token goes in the `Authorization: Bearer <token>` header.

| Method | Path                        | Purpose                                                                                                                                                                                                          |
| ------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/rooms`                | Create a room `{ first, minutes }` → `{ code, token, color }`                                                                                                                                                    |
| POST   | `/api/rooms/:code/join`     | Join → `{ token, color }` or `{ spectator: true }`                                                                                                                                                               |
| GET    | `/api/rooms/:code`          | Room state (polled)                                                                                                                                                                                              |
| POST   | `/api/rooms/:code/move`     | `{ cell }`                                                                                                                                                                                                       |
| POST   | `/api/rooms/:code/undo`     | `{ action: request / accept / decline / cancel }`                                                                                                                                                                |
| POST   | `/api/rooms/:code/resign`   | Resign                                                                                                                                                                                                           |
| POST   | `/api/rooms/:code/pause`    | Time-out: `{ action: request / accept / decline / cancel, seconds }`                                                                                                                                             |
| POST   | `/api/rooms/:code/rematch`  | Ask for a rematch                                                                                                                                                                                                |
| POST   | `/api/multi`                | Create a 3–8 player room: `{ players }` → `{ code, token, seat }`                                                                                                                                                |
| POST   | `/api/multi/:code/join`     | Take the next free seat (`{ token, seat }`), or watch once the game has started (`{ spectator: true }`)                                                                                                          |
| GET    | `/api/multi/:code`          | Room state; also counts as being online                                                                                                                                                                          |
| POST   | `/api/multi/:code/start`    | Start before every seat is taken (at least 3 players): player 1, or anyone seated once player 1 has been away for 30 s                                                                                           |
| POST   | `/api/multi/:code/move`     | Place a stone: `{ cell, advice }`                                                                                                                                                                                |
| POST   | `/api/multi/:code/leave`    | Leave the current game                                                                                                                                                                                           |
| POST   | `/api/multi/:code/new-game` | Start the next game once this one is over                                                                                                                                                                        |
| POST   | `/api/vision/read`          | Read a board from a picture: `{ image, previous? }` (a data URL, and optionally the board from an earlier reading to compare with) → the board, the corners and stones found, every try and what each gate found |
| GET    | `/api/health`               | Check that the API is up, which environment it runs in (`env`), and whether picture reading is set up                                                                                                            |

### Sources

The theory is based on the Game playing (Chapter 6) lecture slides for Russell & Norvig's _Artificial Intelligence: A Modern Approach_, 2nd edition (the slide set the course links; in the current 4th edition the same material is Chapter 5, Adversarial Search and Games). Reading a board from a picture follows the structure of the course's neuro-symbolic lab (LLM + Z3), after Logic-LM (Pan et al., 2023); the homography follows Hartley & Zisserman (2004). See the `/references` page for details. This site is educational and non-commercial.

---

## ภาษาไทย

เกมหมากห้าตัวบนกระดาน 15×15: กระดานสำหรับเล่นกับเพื่อน ตัวคำนวณ α–β + Eval ที่ประเมินว่าตาต่อไปควรวางตรงไหน การอ่านกระดานจากรูปแคปจอ (neuro-symbolic) และคู่มือที่อธิบายวิธีทำงานของมัน
เว็บมีสองภาษา (ไทย / อังกฤษ) และรองรับโหมดมืด

### หน้าในเว็บ

| หน้า            | เนื้อหา                                                                                                                                                                                                                                                                 |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/play`        | เล่นสองคนบนเครื่องเดียว: เลือกผู้เดินก่อน นาฬิกา ย้อนตา แตะสองครั้งเพื่อยืนยัน และเปิดคำแนะนำตาต่อไประหว่างเล่นได้                                                                                                                                                                          |
| `/multi`       | เล่น 3–8 คน บนเครื่องเดียว หรือคนละเครื่องด้วยรหัสห้อง: กระดาน 15×15 เดิม หมากคนละสี (เลือกแสดงหมายเลขผู้เล่นบนหมากได้) แตะสองครั้งเพื่อยืนยัน และคำแนะนำตาต่อไปจากการค้นแบบ paranoid α–β                                                                                                      |
| `/analyze`     | ตาต่อไปควรวางตรงไหน: จัดกระดานเอง (หรือนำเข้าจากรูปแคปจอหรือรูปจากกล้อง) รับคำแนะนำพร้อม heatmap และดู tree ย่อย 2 ชั้นพร้อมกิ่งที่ถูกตัด                                                                                                                                                  |
| `/theory`      | AI เลือกตาเดินอย่างไร เริ่มจากศูนย์: game tree, minimax และ α–β พร้อมต้นไม้ที่กดดูทีละขั้น แล้วต่อด้วยเหตุผลที่ค้นทั้งต้นไม่ได้, จำกัดตาที่พิจารณา, cutoff + Eval, move ordering, iterative deepening และ (ข้อ 10) การอ่านกระดานจากรูปด้วยวิธี neuro-symbolic พร้อมแผนภาพสถาปัตยกรรมและเดโมทีละขั้นที่ใช้โมเดลจำลอง |
| `/patterns`    | คลังรูปแบบหมาก: สี่เปิด สามเปิด สามแยก และ fork 4-3 / 4-4 / 3-3                                                                                                                                                                                                             |
| `/manual`      | คู่มือการใช้งาน                                                                                                                                                                                                                                                           |
| `/references`  | แหล่งอ้างอิง                                                                                                                                                                                                                                                             |
| `/room/:code`  | ห้องออนไลน์ (ต้องมี backend ดูหัวข้อวิธี deploy)                                                                                                                                                                                                                               |
| `/multi/:code` | ห้องออนไลน์ 3–8 คน (ต้องมี backend) ถ้าเปิดรหัสห้อง 3–8 คนที่ `/room/` (หรือรหัสห้อง 2 คนที่ `/multi/`) ระบบจะพาไปหน้าที่ถูกต้องเอง                                                                                                                                                       |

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
npm run lint         # ESLint: ตรวจคุณภาพโค้ดทุกแพ็กเกจ
npm run format       # Prettier: จัดรูปแบบทุกไฟล์ตามสไตล์ของโปรเจกต์ (format:check แค่รายงาน)
npm run build
```

รูปแบบโค้ด: Prettier จัดรูปแบบทุกไฟล์ (ตั้งค่าใน `.prettierrc.json` กว้าง 120 ตัวอักษร ใช้ single quote) และ ESLint (`eslint.config.mjs`) ตรวจโค้ดด้วยกฎของ TypeScript และ React Hooks ทุกไฟล์ขึ้นต้นด้วยคอมเมนต์ว่าไฟล์นั้นมีไว้ทำอะไร และทุกอย่างที่ export มีคอมเมนต์ `/** … */` ให้ editor แสดงเมื่อชี้เมาส์ ก่อนคอมมิตให้รัน `npm run format` และ `npm run lint`

ถ้าจะลองเล่นออนไลน์โดยไม่แตะฐานข้อมูล ให้เปิดรายการ `api-memory` ใน `.claude/launch.json` คือ API ที่พอร์ต 3000 โดยล้างค่า `MONGODB_URI_DEV` (ห้องเก็บในหน่วยความจำ หายเมื่อรีสตาร์ท) และใช้โมเดลอ่านรูปจำลอง แท็บเบราว์เซอร์สองแท็บที่ต่างพอร์ตกัน (`dev` ที่ 5173 และ `dev2` ที่ 5174) เก็บกุญแจที่นั่งแยกกัน จึงใช้แทนสองเครื่องได้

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
  game-playing/multi.ts       3–8 คน: paranoid α–β (มองผู้เล่นคนอื่นทั้งหมดเป็นทีมเดียว)
  neuro-symbolic/             อ่านกระดานจากรูป: คำสั่งให้โมเดล ด่านตรวจ และการส่งเหตุผลกลับ
shared/   rules.ts            กติกา: checkWin, isValidMove (ใช้ทั้ง client และ server)
          multi.ts            ลำดับตาและผลแพ้ชนะของเกม 3–8 คน
          room.ts             type ของ API ห้องออนไลน์
          multiroom.ts        type ของ API ห้อง 3–8 คน
client/   Vite + React + TypeScript (ตัวเว็บ)
  src/ai-worker/              รันตัวคำนวณใน Web Worker หน้าเว็บจะได้ไม่ค้าง
  src/vision/                 ย่อรูปแคปจอ แล้วส่งให้ server อ่าน
  src/components/             กระดาน คำแนะนำ tree ย่อย การนำเข้ารูปและกล้อง demo ในหน้าทฤษฎี
  src/pages/                  หน้าต่าง ๆ
  src/online/                 เรียก API ห้อง และสวิตช์เปิดปิดโหมดออนไลน์
server/   Express + TypeScript
  src/game.ts                 ตรรกะของห้องทั้งหมด เขียนเป็น pure function
  src/multigame.ts            ตรรกะของห้อง 3–8 คน เขียนเป็น pure function
  src/store.ts                ที่เก็บห้อง: MongoDB ถ้าตั้ง MONGODB_URI (production) หรือ MONGODB_URI_DEV (ที่อื่นทั้งหมด) ไม่อย่างนั้นเก็บในหน่วยความจำ
  src/rooms.ts                route ของห้อง
  src/multirooms.ts           route ของห้อง 3–8 คน (/api/multi)
  src/http.ts                 ตัวช่วยที่ route ห้องทั้งสองแบบใช้ร่วมกัน (รหัสห้อง token การจัดการ error)
  src/security.ts             security header การจำกัดจำนวนคำขอ และการเก็บ token แบบ hash
  src/vision.ts               route อ่านกระดานจากรูป: เรียกโมเดล (Gemini)
  scripts/bundle.mjs          รวม server เป็นไฟล์เดียวสำหรับ Vercel
  scripts/vision-eval.ts      การทดลองอ่านกระดาน
  api/index.js                จุดเข้าของ Vercel (โหลดไฟล์ที่รวมแล้ว)
experiments/vision/           รูปแคปจอพร้อมเฉลยสำหรับการทดลอง
```

### วิธี deploy บน Vercel

เว็บนี้คือ Vercel 2 project ที่สร้างจาก repo เดียวกัน project แรกอย่างเดียวก็ใช้ได้ทุกอย่าง ยกเว้นการเล่นออนไลน์และการอ่านกระดานจากรูป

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

   | ชื่อ               | ค่า                                                   | ประเภท |
   | ---------------- | ---------------------------------------------------- | ------ |
   | `MONGODB_URI`    | connection string จากขั้นที่ 1                           | Secret |
   | `CLIENT_ORIGIN`  | `https://my-gomoku.vercel.app` (ที่อยู่ของ **frontend**) | Config |
   | `GEMINI_API_KEY` | ไม่บังคับ: เปิดการอ่านกระดานจากรูป                         | Secret |

4. กด **Deploy**

**ขั้นที่ 3 ตรวจ backend**

เปิด `https://my-gomoku-api.vercel.app/api/health` ในเบราว์เซอร์ ต้องเห็น:

```json
{
  "ok": true,
  "store": "mongodb",
  "env": "production",
  "vision": "gemini",
  "visionModels": ["gemini-robotics-er-2-preview", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]
}
```

ถ้าเห็น `"store":"memory"` แปลว่าตัวแปร `MONGODB_URI` ไปไม่ถึง ให้แก้ก่อนทำขั้นต่อไป ส่วน `"vision":"off"` แปลว่าแค่ยังไม่ได้ตั้ง `GEMINI_API_KEY` อย่างอื่นใช้ได้ตามปกติ แต่การ์ดอ่านรูปจะถูกซ่อน

**ขั้นที่ 4 บอก frontend ว่า backend อยู่ที่ไหน**

ที่ project **frontend** เข้า **Settings → Environment Variables** แล้วเพิ่ม 2 ตัว เลือกประเภท **Config** ทั้งคู่:

| ชื่อ             | ค่า                                                      |
| -------------- | ------------------------------------------------------- |
| `VITE_API_URL` | `https://my-gomoku-api.vercel.app` (ที่อยู่ของ **backend**) |
| `VITE_ONLINE`  | `true`                                                  |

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

#### branch และ Preview

เว็บจริงอัปเดตจาก branch production (`main`) เท่านั้น เมื่อ push branch อื่น เช่น `feature/multiplayer` Vercel จะ build **Preview** ของทั้งสอง project ไว้ที่ที่อยู่ของ branch นั้นเอง (`<project>-git-<branch>-<account>.vercel.app`) เว็บจริงไม่เปลี่ยนจนกว่าจะ merge branch เข้า `main` สิ่งที่ควรรู้:

- **ตัวแปรของ Preview:** ตัวแปรที่ติ๊ก _Preview_ ไว้จะถูกใช้ใน Preview ด้วย ยกเว้นฐานข้อมูล: มีแค่ production ที่อ่าน `MONGODB_URI` ส่วน backend ของ Preview (และการรันบนเครื่อง) อ่าน `MONGODB_URI_DEV` แทน ข้อมูลจาก Preview จึงไม่มีทางเข้าฐานข้อมูลจริง ถ้าไม่ได้ตั้ง `MONGODB_URI_DEV` Preview จะเก็บห้องในหน่วยความจำ ซึ่งหายระหว่างคำขอ และ `/api/health` จะบอกไว้ ทุกเหตุการณ์และทุกเกมที่บันทึกจึงมีฟิลด์ `env` (`production`, `preview`, `development` หรือ `local` มาจาก `VERCEL_ENV` ของ Vercel) ไว้กรองข้อมูลจาก Preview และจากเครื่องออก ดูหัวข้อการดูข้อมูล และ `/api/health` ก็แสดงค่านี้ด้วย
- **เล่นออนไลน์และอ่านรูปบน Preview:** หน้าเว็บของ Preview ยังชี้ไปที่ backend ตัวจริง (`VITE_API_URL`) ซึ่งรับคำขอเฉพาะจากที่อยู่ใน `CLIENT_ORIGIN` สองฟีเจอร์นี้จึงใช้ไม่ได้บน Preview ถ้าจะทดสอบ ให้ตั้งค่าแยกสำหรับ branch: project frontend ตั้ง `VITE_API_URL` = ที่อยู่ backend ของ branch (Preview เฉพาะ branch นั้น) และ project backend เพิ่มที่อยู่ frontend ของ branch ลงใน `CLIENT_ORIGIN` ของ Preview แล้ว Redeploy ทั้งสอง Preview ส่วนการเล่นบนเครื่องเดียว (ทั้ง 2 คนและ 3–8 คน) หน้าทฤษฎี และคำแนะนำในหน้า "ตาต่อไป" ไม่ต้องใช้ backend ใช้ได้ทุก Preview
- **ใครเปิด Preview ได้:** Vercel ล็อก Preview ไว้เป็นค่าเริ่มต้น (Settings → Deployment Protection) เปิดได้เฉพาะคนที่ล็อกอินทีม Vercel จนกว่าจะปิดการล็อกนั้น

#### ถ้ามีปัญหา

| อาการ                                   | สาเหตุที่น่าจะเป็น                                                                                            |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| หน้า "เล่น" ยังขึ้น "เร็ว ๆ นี้"                | ยังไม่ได้ Redeploy frontend หลังขั้นที่ 4 หรือค่า `VITE_ONLINE` ไม่ใช่ `true` พอดี                                    |
| กด "สร้างห้อง" แล้วขึ้นว่าติดต่อ server ไม่ได้    | `VITE_API_URL` ผิด หรือยังไม่ได้ deploy backend                                                               |
| console ของเบราว์เซอร์ขึ้น CORS error       | `CLIENT_ORIGIN` ไม่ตรงกับที่อยู่ของ frontend ทุกตัวอักษร                                                          |
| กดสร้างห้องแล้วค้างนาน จากนั้นล้มเหลว          | Network Access ของ Atlas ไม่มี `0.0.0.0/0` หรือรหัสผ่านใน `MONGODB_URI` ผิด                                    |
| `/api/health` ขึ้น `"store":"memory"`     | project backend ไม่มีตัวแปร `MONGODB_URI`                                                                   |
| เล่นออนไลน์ได้ที่ที่อยู่หลัก แต่ไม่ได้ที่ลิงก์ preview   | ที่อยู่ของ preview ไม่อยู่ใน `CLIENT_ORIGIN` ถ้าต้องใช้ ให้เพิ่มโดยคั่นด้วยจุลภาค                                         |
| หน้า "ตาต่อไป" ไม่มีการ์ด "นำเข้ากระดานจากรูป" | `/api/health` ขึ้น `"vision":"off"`: project backend ไม่มี `GEMINI_API_KEY` หรือยังไม่ได้ Redeploy backend หลังใส่ |
| อ่านรูปแล้วขึ้นว่าโมเดลไม่ว่างทุกตัวหรือโควตาหมด   | Gemini มีคนใช้เยอะ หรือโควตาฟรีรายวันหมด รอแล้วลองใหม่ หรือเพิ่มโมเดลใน `GEMINI_MODELS`                            |
| อ่านรูปแล้วขึ้นว่าใช้เวลานานเกินไป              | คำขอเกินเวลา 60 วินาทีของ Vercel (`maxDuration` ใน `server/vercel.json`) ลองใหม่อีกครั้ง                        |

#### backend ถูก build อย่างไร

ไม่ต้องตั้งค่าอะไร แต่อธิบายไว้สำหรับคนที่สงสัย: Vercel รัน TypeScript ของ server ตรง ๆ ไม่ได้ เพราะโค้ด import ไฟล์ `.ts` และโฟลเดอร์ `shared/` สคริปต์ `vercel-build` (`server/scripts/bundle.mjs`) จึงรวม server เป็นไฟล์เดียว `server/dist/app.cjs` ก่อน แล้ว `server/api/index.js` โหลดไฟล์นั้น ส่วน `server/vercel.json` ตั้งให้ฟังก์ชันรันที่สิงคโปร์ (`sin1`) เพื่ออยู่ใกล้ฐานข้อมูล ถ้า cluster ของคุณอยู่ที่อื่น ให้แก้ region ในไฟล์นั้น ถ้าอยากรันไฟล์ที่รวมแล้วบนเครื่อง: `cd server && npm run bundle && npm start` (http://localhost:3001)

### เล่น 3–8 คน

หน้า "เล่น" → "เล่น 3–8 คน" (`/multi`) บนเครื่องเดียวหรือคนละเครื่อง ใช้กระดาน 15×15 เดิม ผู้เล่นผลัดกันวางตามลำดับ 1, 2, …, n แล้ววนกลับมาที่ 1 ใครเรียงหมากสีของตัวเองได้ 5 ตัวติดกันก่อนชนะ ถ้ากระดานเต็มถือว่าเสมอ ผู้เล่น 1 และ 2 ยังเป็นดำและขาว ผู้เล่น 3–8 เป็นแดง น้ำเงิน เขียว ม่วง ส้ม และฟ้า หมากแต่ละเม็ดแสดงหมายเลขผู้เล่นได้ (เปิดไว้เป็นค่าเริ่มต้น) จะได้แยกผู้เล่นได้โดยไม่ต้องอาศัยสีอย่างเดียว และเมื่อเปิดหมายเลขไว้ อันดับคำแนะนำจะเป็นวงเส้นประ ไม่ดูเหมือนหมาก

- **ออนไลน์ คนละเครื่อง:** การ์ด "คนละเครื่อง (ออนไลน์)" สร้างห้องตามจำนวนผู้เล่นที่เลือก แล้วได้รหัสและลิงก์แบบเดียวกับห้อง 2 คน ผู้เล่นได้ที่นั่ง 1, 2, … ตามลำดับที่เข้าห้อง เกมเริ่มเองเมื่อครบทุกที่นั่ง หรือผู้เล่น 1 (คนสร้างห้อง) กดเริ่มได้เมื่อมีอย่างน้อย 3 คน (ห้องจะลดจำนวนลงเหลือเท่าที่มี) และถ้าผู้เล่น 1 หายไปเกิน 30 วินาที ใครในห้องก็กดเริ่มได้ ใครเข้ามาหลังจากนั้นจะเป็นผู้ชม เพื่อให้เรียบง่ายจึงไม่มีนาฬิกา ไม่มีขอย้อนตา และไม่มีเวลานอก ผู้เล่นออกจากเกมได้ หมากของเขาอยู่บนกระดานต่อและจะถูกข้ามตา ถ้าเหลือผู้เล่นคนเดียวคนนั้นชนะ ผู้เล่นที่หลุดการเชื่อมต่อเกิน 30 วินาทีจะถูกข้ามตาเมื่อตานั้นรอมาแล้ว 15 วินาที ทีละตา เกมจะได้ไม่ค้างเพราะใครปิดแท็บไป แต่คนที่แค่สลับไปแอปอื่น (เช่น ไปส่งรหัสห้อง) ยังมีเวลากลับมา และกลับมาเล่นต่อได้ (การเดินหมากก็นับว่าออนไลน์อยู่) เมื่อเกมจบ ใครในห้องก็เริ่มเกมใหม่ได้ และคนเดินก่อนจะเลื่อนไปทีละที่นั่ง คำแนะนำคำนวณบนเครื่องของแต่ละคน เหมือนห้อง 2 คน
- **รหัสห้องชุดเดียวกัน:** server ไม่ให้รหัสห้อง 3–8 คนซ้ำกับห้อง 2 คน และกลับกัน และหน้าห้องแต่ละแบบจะพารหัสของอีกแบบไปหน้าที่ถูกต้องเอง
- **ตัวช่วยคิด:** minimax และ α–β ใช้กับเกมสองฝ่ายที่ฝ่ายหนึ่งได้เท่ากับอีกฝ่ายเสีย เมื่อมีหลายคน ตัวช่วยใช้สมมติฐาน _paranoid_ (Sturtevant & Korf, 2000): ผู้ที่กำลังจะเดินเป็น MAX ส่วนผู้เล่นคนอื่นทั้งหมดเป็นทีม MIN ทีมเดียวที่ต้องการให้ MAX แพ้ การที่คนอื่นคนใดเรียงห้าได้จึงนับเป็นแพ้ เกมจึงกลับเป็นสองฝ่าย และใช้ α–β, move ordering, iterative deepening และการจำกัดเวลาชุดเดิมได้ Eval นับแนว 5 ช่องที่มีแต่หมากของผู้เล่นแต่ละคน (น้ำหนักเดียวกับ Eval สองคน) แล้วคิดคะแนนเป็นแนวของ MAX ลบแนวของคู่แข่งที่อันตรายที่สุด ข้อเสียคือมองแง่ร้ายเกินจริง (คู่แข่งจริงต่างคนต่างอยากชนะ ไม่ได้ร่วมมือกัน) และเมื่อมี n คน หนึ่งรอบมี n ply ยิ่งคนมาก การค้นยิ่งเห็นได้น้อยรอบ
- **โค้ด:** กติกาอยู่ใน `shared/multi.ts` การค้นอยู่ใน `ai/game-playing/multi.ts` (มี test ทั้งคู่) หน้าเว็บอยู่ใน `client/src/pages/MultiPlay.tsx` worker ของตัวคำนวณจะใช้การค้นแบบ paranoid เมื่อได้รับจำนวนผู้เล่นเกินสองคน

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
- **พื้นที่ที่ให้บริการ:** เมื่อใช้โควตาฟรี เงื่อนไข Gemini API อนุญาตให้ให้บริการผู้ใช้ได้เฉพาะนอก EU/EEA สวิตเซอร์แลนด์ และสหราชอาณาจักร บน Vercel server จึงปฏิเสธการอ่านรูป (HTTP 451) สำหรับผู้ใช้จากประเทศเหล่านั้น โดยใช้ประเทศที่ edge ของ Vercel ระบุ การตั้งกระดานเองยังใช้ได้ทุกที่ ถ้า project ของ Gemini เป็นแบบเสียเงิน ให้ตั้ง `GEMINI_PAID=true` เพื่อเปิดให้ทุกที่ ก่อน deploy ควรตรวจ [เงื่อนไขเพิ่มเติมของ Gemini API](https://ai.google.dev/gemini-api/terms) ฉบับปัจจุบัน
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

### ความปลอดภัย

เว็บนี้ไม่มีบัญชีผู้ใช้และไม่มีรหัสผ่าน สิ่งที่ต้องป้องกันคือใครถือที่นั่งไหน ฐานข้อมูล และโควตาการอ่านรูป ตรวจตาม OWASP Top 10 และรายการของ DVWA (brute force, injection, CSRF, file inclusion และ upload, session ID ที่เดาได้, XSS, การเข้ารหัสที่อ่อน)

- **ที่นั่ง:** เปิดด้วย token สุ่มขนาด 128 บิต (สร้างด้วย `crypto` ของ Node หรือ `crypto.getRandomValues` ของเบราว์เซอร์) ฐานข้อมูลเก็บเฉพาะค่า SHA-256 ของ token และเทียบค่าด้วยเวลาคงที่ ถ้าข้อมูลในฐานข้อมูลรั่ว ก็เอาไปนั่งแทนใครไม่ได้ ห้องที่สร้างก่อนการเปลี่ยนนี้ยังใช้ได้จนหมดอายุ
- **ไม่ใช้คุกกี้ จึงไม่มี CSRF:** token ส่งใน header `Authorization` ซึ่งเว็บอื่นใส่ให้ไม่ได้ และ CORS ให้เฉพาะเว็บนี้อ่าน API ได้ (origin ของเครื่องที่ใช้พัฒนาถูกปฏิเสธบนเว็บจริง)
- **จำกัดจำนวนคำขอ** (`server/src/security.ts`) ต่อหนึ่งผู้ใช้:

  | อะไร            | จำกัด                                                   |
  | --------------- | ------------------------------------------------------ |
  | คำขอใด ๆ ถึง API | 20,000 ครั้งต่อนาที (กันการถล่ม: ราว 300 อุปกรณ์ที่ดึงข้อมูลพร้อมกัน) |
  | ค้นรหัสห้องที่ไม่มีอยู่  | 120 ครั้งต่อนาที จากนั้นถูกปฏิเสธก่อนอ่านฐานข้อมูล                 |
  | สร้างห้อง         | 300 ครั้งทุก 10 นาที                                       |
  | อ่านรูป           | 20 ครั้งทุก 10 นาที                                        |

  แยกผู้ใช้ด้วย IP ที่ถูกผสมกับกุญแจสุ่มซึ่งอยู่ในหน่วยความจำของเซิร์ฟเวอร์เท่านั้น ไม่บันทึกและไม่เก็บ IP เครือข่ายของโรงเรียนมักออกอินเทอร์เน็ตด้วย IP เดียว ขีดจำกัดจึงตั้งไว้ให้รองรับได้หลายร้อยอุปกรณ์ บน Vercel แต่ละ instance นับแยกกัน ถ้าต้องการขีดจำกัดรวม ให้เปิด rate limiting ในหน้า Firewall ของโปรเจกต์ด้วย

- **ข้อมูลขาเข้า:** รหัสห้องต้องเป็นตัวอักษรของรหัสห้อง 5 ตัว ช่องต้องเป็นจำนวนเต็มบนกระดาน ตัวเลือกต้องเป็นค่าที่อนุญาต และข้อมูลคำแนะนำถูกสร้างใหม่ทีละช่อง คำสั่งฐานข้อมูลสร้างจากค่าที่ตรวจแล้วเท่านั้น จึงไม่มี NoSQL injection ขนาดคำขอจำกัด 10 KB (รูป 8 MB) และรูปต้องขึ้นต้นเหมือนไฟล์ PNG, JPEG หรือ WebP จริง ไม่ใช่แค่อ้างว่าเป็น
- **ข้อมูลขาออก:** React escape ข้อความทั้งหมด และเว็บไม่แทรก HTML ไม่รันโค้ดจากข้อความ และไม่เรียกคำสั่ง shell ข้อผิดพลาดจากบริการโมเดลบันทึกใน log ของเซิร์ฟเวอร์เท่านั้น ผู้ใช้เห็นข้อความทั่วไป
- **Header:** API ส่ง `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store`, CSP ที่ไม่อนุญาตอะไรเลย และ HSTS บน Vercel และไม่บอกชื่อ framework เว็บที่ build แล้วมี Content Security Policy (สคริปต์จากเว็บนี้เท่านั้น ส่งข้อมูลได้เฉพาะเว็บนี้และ API) และ `client/vercel.json` เพิ่มการกันฝังเว็บใน frame, `Permissions-Policy` (กล้องใช้ได้เฉพาะเว็บนี้), `Referrer-Policy`, `Cross-Origin-Opener-Policy` และ HSTS
- **ความพร้อมใช้งาน:** ถ้าติดต่อ MongoDB ไม่ได้ คำขอนั้นตอบ 500 และคำขอถัดไปจะลองเชื่อมต่อใหม่ เซิร์ฟเวอร์ไม่ล่ม รายชื่อผู้ชมจำกัด 100 คนต่อห้อง จึงทำให้ข้อมูลห้องโตไม่สิ้นสุดไม่ได้
- **Dependency:** `npm audit` ไม่พบช่องโหว่ที่รู้จัก (mongodb 7.10, react-router 7.18, vite 6.4, esbuild 0.25 ณ ธันวาคม 2026) ช่องโหว่ใหม่ถูกพบอยู่เสมอ ให้รัน `npm audit` ก่อนปล่อยทุกครั้ง หรือเปิด Dependabot alerts บน GitHub ส่วนช่องโหว่ที่ยังไม่มีใครรู้ (zero-day) แก้ล่วงหน้าไม่ได้ policy, header, การตรวจ และการจำกัดข้างต้นมีไว้ให้ใช้ช่องโหว่แบบนั้นได้ยาก
- **ความลับ** อยู่ใน `server/.env` (ไม่เคยคอมมิต) และตัวแปรของ Vercel เท่านั้น ถ้าค่าใดเคยถูกแสดงที่อื่น ให้เปลี่ยนใน MongoDB Atlas หรือ Google AI Studio แล้วอัปเดตใน Vercel

### การเก็บ log

เกมออนไลน์ถูกบันทึกไว้เพื่อวิเคราะห์การเล่นภายหลัง ส่วนเกมบนเครื่องเดียว (สองคนบนจอเดียว) และหน้า "ตาต่อไป" ทำงานในเบราว์เซอร์ทั้งหมด ไม่ผ่าน server จึงไม่ถูกบันทึก ยกเว้นการนำเข้ากระดานจากรูป ซึ่งส่งรูปไปให้ server อ่าน และก็ไม่ถูกบันทึกเช่นกัน

**สิ่งที่ไม่เก็บเด็ดขาด:** ชื่อ บัญชีผู้ใช้ อีเมล IP address ข้อมูลเบราว์เซอร์หรืออุปกรณ์ และ token ของผู้เล่น รายการใน log ผูกกับรหัสห้องสุ่ม 5 ตัวเท่านั้น เว็บแจ้งเรื่องนี้ไว้ที่หัวข้อ `/manual#privacy` และใต้ปุ่ม "สร้างห้อง"

**เก็บที่ไหน:** สอง collection ในฐานข้อมูล `gomoku` เขียนโดย `server/src/log.ts` ผ่าน `server/src/store.ts`

| Collection | หนึ่งเอกสารต่อ                          | ถูกลบอัตโนมัติ                      |
| ---------- | ------------------------------------ | ------------------------------- |
| `events`   | หนึ่งเหตุการณ์ เรียงตามเวลา               | ไม่ลบ                            |
| `games`    | หนึ่งเกมที่จบ                            | ไม่ลบ                            |
| `rooms`    | หนึ่งห้องที่กำลังเล่น (สถานะปัจจุบัน ไม่ใช่ log) | 24 ชั่วโมงหลังการเปลี่ยนแปลงครั้งสุดท้าย |

**เขียนตอนไหน:** ทันทีหลังบันทึกการเปลี่ยนแปลงของห้องสำเร็จ ภายในคำขอเดียวกัน การกระทำที่ถูกปฏิเสธ (เดินผิดตา วางช่องที่มีหมากแล้ว) ไม่ถูกบันทึก ถ้าเขียน log ไม่สำเร็จ ระบบจะพิมพ์ข้อผิดพลาดแล้วเล่นต่อได้ตามปกติ การเก็บ log ไม่ทำให้เกมสะดุด

#### ประเภทของเหตุการณ์

| `type`            | เกิดเมื่อ                                                         | `color`                        | ฟิลด์เพิ่ม                                                             |
| ----------------- | -------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| `create`          | สร้างห้อง                                                        | สีของผู้สร้าง                      | `minutes`, `first` (`me` / `opponent` / `random`)                  |
| `join`            | ผู้เล่นคนที่สองเข้าห้อง เกมและนาฬิกาเริ่ม                                | สีของผู้เข้า                       |                                                                    |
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
| `timeout`         | server พบว่านาฬิกาหมด                                            | ฝ่ายที่หมดเวลา                    | `ply`                                                              |
| `rematch_request` | คนแรกขอเล่นอีกครั้ง                                                | ผู้ขอ                            | `ply`                                                              |
| `rematch_start`   | คนที่สองตอบรับ สลับสีหมาก                                           | ผู้ตอบรับ                         | `game` เป็นเลขเกมใหม่แล้ว                                             |
| `finish`          | เกมจบ ไม่ว่าด้วยเหตุใด (หนึ่งรายการต่อเกมเสมอ)                        | `null` (server เป็นผู้บันทึก)       | `ply`, `winner`, `reason`, `clock`                                 |
| `start`           | เกม 3–8 คนเริ่ม: ครบทุกที่นั่ง หรือผู้เล่น 1 กดเริ่มก่อน                     | ผู้เล่น 1 ถ้ากดเริ่มก่อน นอกนั้น `null` | `players`                                                          |
| `leave`           | ผู้เล่นออกจากเกม 3–8 คน                                           | คนที่ออก                         | `ply`                                                              |
| `skip`            | ข้ามตาเพราะผู้ที่ถึงตาหลุดการเชื่อมต่อเกิน 30 วินาที และตานั้นรอมาแล้ว 15 วินาที | คนที่ถูกข้าม                       | `ply`                                                              |
| `new_game`        | เริ่มเกม 3–8 คนใหม่ในห้องเดิม                                       | คนที่กดเริ่ม                       | `game` เป็นหมายเลขเกมใหม่แล้ว                                         |

เหตุการณ์จากห้อง 3–8 คนมีฟิลด์ `mode: 'multi'` และ `players` (3–8) เพิ่ม และ `color` คือที่นั่งของผู้เล่น (1–8) เหตุการณ์ของห้อง 2 คนไม่มีสองฟิลด์นี้

#### ฟิลด์ที่มีในทุกเหตุการณ์

| ฟิลด์     | ความหมาย                                                                                                                                |
| ------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `type`  | ประเภทตามตารางข้างบน                                                                                                                     |
| `code`  | รหัสห้อง เช่น `JARZ5`                                                                                                                      |
| `game`  | เกมที่เท่าไรในห้อง เริ่มที่ 1 และเพิ่มขึ้นทุกครั้งที่เล่นอีกครั้ง                                                                                            |
| `at`    | เวลาที่เกิด เป็นเวลาสากล UTC (เวลาไทยคือ UTC+7)                                                                                              |
| `color` | `1` = ดำ, `2` = ขาว, `null` = server                                                                                                    |
| `env`   | บันทึกจากที่ไหน: `production` (เว็บจริง), `preview` (Preview ของ branch), `development` หรือ `local` ข้อมูลที่บันทึกก่อนมีฟิลด์นี้จะไม่มี ซึ่งมาจากเว็บจริงทั้งหมด |

#### ฟิลด์ของเหตุการณ์ `move`

| ฟิลด์              | ความหมาย                                                                      |
| ---------------- | ----------------------------------------------------------------------------- |
| `ply`            | จำนวนหมากบนกระดานหลังตานี้ (1 = หมากตัวแรก)                                       |
| `cell`           | ตำแหน่งเป็นเลข 0–224: `แถว × 15 + คอลัมน์` นับจากมุมซ้ายบน                           |
| `label`          | ตำแหน่งเดียวกันเป็นชื่อช่อง: คอลัมน์ `A`–`O` แถว `1`–`15` นับจากล่าง (`H8` คือกลางกระดาน) |
| `thinkMs`        | เวลาตั้งแต่เริ่มตาของผู้เล่นจนวาง หน่วยมิลลิวินาที วัดโดย server                            |
| `clock`          | เวลาคงเหลือ `[ดำ, ขาว]` หลังวาง หน่วยมิลลิวินาที                                     |
| `advice.on`      | เปิด "แสดงคำแนะนำตาต่อไป" อยู่หรือไม่                                               |
| `advice.timeMs`  | เวลาคิดที่เลือกอยู่ ณ ตอนวาง (ค่าล่าสุด)                                               |
| `advice.rank`    | อันดับของช่องที่วางในรายการแนะนำบนจอ (1 = อันดับแรก) เป็น `null` ถ้าไม่อยู่ในรายการ       |
| `advice.shown`   | จำนวนตาที่แนะนำบนจอ ถ้าเป็น `0` แปลว่าวางก่อนที่คำแนะนำจะขึ้น                           |
| `advice.depth`   | ความลึกของการค้นที่ให้คำแนะนำชุดนั้น                                                  |
| `advice.best`    | ตาที่แนะนำอันดับแรก เป็นเลขช่อง                                                     |
| `advice.score`   | คะแนนของตาอันดับแรก (ตั้งแต่ 40000 ขึ้นไปแปลว่าเจอแนวบังคับ)                            |
| `advice.changes` | จำนวนครั้งที่เปลี่ยนเวลาคิด นับจากตาก่อนหน้าของผู้เล่นคนนั้น                                 |
| `advice.stops`   | จำนวนครั้งที่กด "หยุดคิด" นับจากตาก่อนหน้าของผู้เล่นคนนั้น                                  |
| `advice.done`    | ตอนวางหมาก การคิดรอบล่าสุดครบเวลาแล้วหรือยัง                                        |
| `adviceBest`     | `advice.best` ในรูปชื่อช่อง เช่น `H9`                                              |

เมื่อปิดคำแนะนำ `advice.on` เป็น `false` และฟิลด์อื่นของ `advice` เป็น `null` ทั้งหมด

#### เอกสารใน `games`

| ฟิลด์                                  | ความหมาย                                                                                                        |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `code`, `game`                       | ห้องไหน และเกมที่เท่าไรในห้อง (คู่นี้ไม่ซ้ำกัน)                                                                             |
| `minutes`                            | เวลาคิดต่อคน `0` = ไม่จับเวลา                                                                                       |
| `moves`, `labels`                    | ลำดับตาเดินสุดท้าย เป็นเลขช่องและเป็นชื่อช่อง ไม่รวมตาที่ถูกย้อน                                                               |
| `plies`                              | จำนวนตา                                                                                                         |
| `winner`                             | `1` = ดำ, `2` = ขาว, `0` = เสมอ                                                                                 |
| `reason`                             | `five` (เรียงห้า), `time` (หมดเวลา), `resign` (ยอมแพ้) หรือ `draw` (เสมอ) และ `last` ในเกม 3–8 คนที่จบเพราะคนอื่นออกหมด |
| `mode`, `players`, `by`              | เฉพาะเกม 3–8 คน: `'multi'` จำนวนผู้เล่น และที่นั่งของผู้วางหมากแต่ละตา (`winner` จึงเป็นเลขที่นั่ง 1–8)                         |
| `startedAt`, `endedAt`, `durationMs` | เวลาเริ่ม เวลาจบ และความยาวของเกม                                                                                 |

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

ข้อมูลที่บันทึกจาก Preview หรือจากเครื่องจะมี `env` เป็น `preview`, `development` หรือ `local` ถ้าจะดูเฉพาะเว็บจริง ให้ขึ้นต้นคำสั่งด้วย `{ $match: { env: { $in: ['production', null] } } }` (`null` ครอบคลุมข้อมูลก่อนมีฟิลด์นี้ ซึ่งมาจากเว็บจริงทั้งหมด) หรือลบข้อมูลทดสอบด้วย `db.events.deleteMany({ env: { $in: ['preview', 'development', 'local'] } })` และทำแบบเดียวกันกับ `games`

ข้อมูลจากห้อง 3–8 คนมี `mode: 'multi'` ส่วนข้อมูลห้อง 2 คนไม่มี `mode` ตัวอย่างคำสั่งในส่วนภาษาอังกฤษกรองเอาเฉพาะเกม 2 คน (`mode: { $exists: false }`) ถ้าจะดูเกม 3–8 คนให้ใช้ `mode: 'multi'` ซึ่ง `color` และ `winner` เป็นเลขที่นั่ง 1–8 และไม่มีนาฬิกา

ใน Atlas: Data Explorer → `gomoku` → `events` หรือ `games` ตัวอย่างคำสั่งวิเคราะห์อยู่ในส่วนภาษาอังกฤษ (หัวข้อ Looking at the data) ใช้ได้ทั้งในแท็บ Aggregations และใน `mongosh`

ถ้าจะนำไปใช้กับ Python หรือสเปรดชีต ใช้ปุ่ม export ของ Atlas หรือคำสั่ง `mongoexport --uri "$MONGODB_URI" --db gomoku --collection events --out events.json` ถ้าต้องการเริ่มเก็บใหม่ ให้ลบ collection `events` และ `games` ระบบจะสร้างใหม่เองเมื่อมีเกมถัดไป

### API

token ส่งผ่าน header `Authorization: Bearer <token>`

| Method | Path                        | ทำอะไร                                                                                                                                |
| ------ | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/rooms`                | สร้างห้อง `{ first, minutes }` → `{ code, token, color }`                                                                               |
| POST   | `/api/rooms/:code/join`     | เข้าห้อง → `{ token, color }` หรือ `{ spectator: true }`                                                                                 |
| GET    | `/api/rooms/:code`          | สถานะห้อง (ใช้ polling)                                                                                                                 |
| POST   | `/api/rooms/:code/move`     | `{ cell }`                                                                                                                            |
| POST   | `/api/rooms/:code/undo`     | `{ action: request / accept / decline / cancel }`                                                                                     |
| POST   | `/api/rooms/:code/resign`   | ยอมแพ้                                                                                                                                 |
| POST   | `/api/rooms/:code/pause`    | เวลานอก: `{ action: request / accept / decline / cancel, seconds }`                                                                   |
| POST   | `/api/rooms/:code/rematch`  | ขอเล่นอีกครั้ง                                                                                                                            |
| POST   | `/api/multi`                | สร้างห้อง 3–8 คน: `{ players }` → `{ code, token, seat }`                                                                               |
| POST   | `/api/multi/:code/join`     | นั่งที่นั่งว่างถัดไป (`{ token, seat }`) หรือดูเกมถ้าเกมเริ่มแล้ว (`{ spectator: true }`)                                                           |
| GET    | `/api/multi/:code`          | สถานะห้อง และนับว่าผู้เล่นออนไลน์อยู่                                                                                                          |
| POST   | `/api/multi/:code/start`    | เริ่มเกมก่อนครบ (อย่างน้อย 3 คน): ผู้เล่น 1 หรือใครในห้องก็ได้ถ้าผู้เล่น 1 หายไปเกิน 30 วินาที                                                           |
| POST   | `/api/multi/:code/move`     | วางหมาก: `{ cell, advice }`                                                                                                           |
| POST   | `/api/multi/:code/leave`    | ออกจากเกมปัจจุบัน                                                                                                                        |
| POST   | `/api/multi/:code/new-game` | เริ่มเกมถัดไปเมื่อเกมนี้จบแล้ว                                                                                                                |
| POST   | `/api/vision/read`          | อ่านกระดานจากรูป: `{ image, previous? }` (data URL และกระดานจากการอ่านครั้งก่อนเพื่อเทียบ ถ้ามี) → กระดาน มุมและหมากที่พบ ทุกครั้งที่อ่าน และผลของแต่ละด่าน |
| GET    | `/api/health`               | เช็คว่า API ทำงาน รันอยู่ที่ environment ไหน (`env`) และตั้งค่าการอ่านรูปแล้วหรือยัง                                                                 |

### ที่มาของเนื้อหา

ทฤษฎีอ้างอิงจากสไลด์ Game playing (บทที่ 6) ประกอบตำรา _Artificial Intelligence: A Modern Approach_ ของ Russell & Norvig ฉบับที่ 2 (ชุดสไลด์ที่วิชาลิงก์ไว้ ในฉบับที่ 4 ปัจจุบันเนื้อหาเดียวกันอยู่บทที่ 5 Adversarial Search and Games) ส่วนการอ่านกระดานจากรูปใช้โครงของ lab Neuro-Symbolic ในวิชา (LLM + Z3) ตามแนว Logic-LM (Pan et al., 2023) และคำนวณ homography ตาม Hartley & Zisserman (2004) รายละเอียดอยู่ในหน้า `/references` เว็บนี้ทำเพื่อการศึกษา ไม่ใช่เชิงพาณิชย์
