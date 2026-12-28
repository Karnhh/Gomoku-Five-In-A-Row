# `ai/` — all the AI logic of the project

Everything in this folder is the "brain" of the project. It has **no user interface and no network code**: the website (`client/`) and the server (`server/`) only call into it. Each part can be tested on its own (`npm test`).

ทุกอย่างในโฟลเดอร์นี้คือ "สมอง" ของโปรเจกต์ **ไม่มีหน้าจอและไม่มีโค้ดเครือข่าย** เว็บ (`client/`) และ server (`server/`) แค่เรียกใช้ และแต่ละส่วนทดสอบแยกได้ (`npm test`)

```
ai/
├── game-playing/              Game Playing (course topic 9)
│   ├── engine.ts              search() for two players: what the website and the server import
│   ├── multi.ts               searchMulti() for 3–8 players: paranoid α–β (everyone else plays as one team)
│   ├── alphaBeta.ts           minimax with α–β pruning, for both
│   ├── deepening.ts           iterative deepening, the time limit, the options and the result
│   ├── position.ts            a two-player position: evaluation function, candidate moves, move ordering
│   ├── windows.ts             the 572 lines of five on the board, and their weights
│   ├── tree.ts                the sub-tree shown on the page
│   └── engine.test.ts, multi.test.ts
└── neuro-symbolic/            Neuro-Symbolic AI
    ├── reader.ts              NEURAL side: the prompt (point at the grid's corners and every stone), gate 1 (answer shape)
    ├── geometry.ts            SYMBOLIC side: homography from the corners, stones onto intersections, gate 2
    ├── checks.ts              SYMBOLIC side: gate 3 (rules of the game), comparing two readings
    ├── pipeline.ts            the loop: point → check → feedback → point again (at most 3 tries)
    ├── mock.ts                a stand-in model for trying the pipeline without an API key
    ├── index.ts
    └── neuro-symbolic.test.ts
```

The rules of the game themselves (five in a row, legal moves) are in `shared/rules.ts`, because the online server uses them too, as the referee.

---

## 1. Game playing — `game-playing/`

Finds the best move for the side to move. Used by the Analyze page, the bot and the advice in games, run in a Web Worker (`client/src/ai-worker/`) so the page does not freeze.

| Idea                                                                                                                  | Where                                                                  |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Minimax, written in negamax form (one function for both sides, the score's sign flips each ply)                       | `alphaBeta.ts`                                                         |
| α–β pruning (`alpha >= beta` → stop looking at this node's other moves)                                               | `alphaBeta.ts`; switch off with `alphaBeta: false` to compare          |
| Cutoff test: stop at a depth limit                                                                                    | `depth === 0` in `alphaBeta.ts`                                        |
| Evaluation function: weighted sum of features (lines of five holding 1, 2, 3, 4 own stones; weights 1, 12, 120, 1500) | `Position.evaluate()` in `position.ts`, `EVAL_WEIGHTS` in `windows.ts` |
| Limiting the moves considered: only points within 2 steps of a stone, best 10–14                                      | `SearchPosition.candidates()` in `position.ts`                         |
| Move ordering: try the most promising moves first                                                                     | `Position.quick()` in `position.ts` + `order: 'best'`                  |
| Iterative deepening: depth 1, 2, 3 … until the time is up                                                             | `deepen()` in `deepening.ts`                                           |
| The 2-ply tree shown on the page, with pruned branches                                                                | `buildTree()` in `tree.ts`                                             |

Games for 3–8 players use `multi.ts`. It takes every other player as one team against the player to move (the _paranoid_ assumption, Sturtevant & Korf, 2000), so the same α–β, move ordering, iterative deepening and time limit apply: `searchMulti()`.

---

## 2. Neuro-symbolic — `neuro-symbolic/`

Reads a board from a screenshot or a camera photo so the engine can analyze a game played somewhere else.
It follows the structure of the course lab `lab_neurosymbolic_cc_act.ipynb` (LLM + Z3, after Logic-LM, Pan et al. 2023). What changes is the domain, a picture of a board instead of a legal story, and the model: Google Gemini (`gemini-robotics-er-2-preview`, which is built for locating things in pictures, with `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` as fallbacks when it is busy). The pipeline does not depend on which model it is given.

อ่านกระดานจากรูปแคปจอหรือรูปจากกล้อง เพื่อให้ engine วิเคราะห์เกมที่เล่นที่อื่นได้ ใช้โครงเดียวกับ lab ของวิชา (LLM + Z3 ตามแนว Logic-LM) สิ่งที่เปลี่ยนคือโดเมน จากเรื่องเล่ากฎหมายเป็นรูปกระดาน และโมเดล ซึ่งใช้ Google Gemini ที่อ่านรูปได้ (มีตัวสำรองเมื่อโมเดลหลักไม่ว่าง) pipeline ไม่ขึ้นกับว่าใช้โมเดลไหน

```
 picture ──► [vision model points at the 4 grid corners and every stone] ──► gate 1: answer shape ──✗──┐
                    ▲                                                            │ ✓                 │
                    │              homography: corners fix the grid; each stone → nearest intersection │
                    │                                    gate 2: geometry ───────────────────────────✗┤
                    │                                                            │ ✓                 │
                    │                                    gate 3: rules of the game ──────────────────✗┤
                    │                                                            │ ✓                 │
                    │                                                        accepted                  │
                    └─────────────────── feedback: what was wrong ◄──────────────────────────────────┘
                                         at most 3 tries

 Stones a little off their intersection are marked for a person to check. The
 person may have the picture read again, cut down to the board; points where the
 two readings differ are marked too. After the person confirms, the
 game-playing engine finds the best move. The model never chooses a move.
```

An answer without a single stone ends the reading at once: most likely the picture shows no board, and asking again
would tempt the model to make stones up (measured with a real model on a picture of two balls).

**Why the model points instead of writing the board.** At first the model wrote the
board as 15 rows of `.` `X` `O`. That makes it count lines, which vision models do
badly: on real screenshots `gemini-3.5-flash-lite` put the stones one or two lines
off (8 wrong points on a 4-stone board, 34–37 on a 28-stone photo). Pointing is
what these models are good at; with the same model, the pointing answers put
every stone right on the screenshot in most runs and got 0–4 points wrong on the
photo, mostly missed stones. Gate 3 catches a missed stone when it makes the
counts impossible; the rest is left to the zoomed second reading and the
person's check. Counting is left to exact arithmetic on the symbolic side.

**ทำไมให้โมเดลระบุตำแหน่งแทนการเขียนกระดาน** เดิมให้โมเดลเขียนกระดานเป็นตัวอักษร 15 แถว ซึ่งบังคับให้นับเส้น และโมเดลนับพลาด (เลื่อนไป 1–2 เส้น) การระบุตำแหน่งเป็นสิ่งที่โมเดลทำได้ดี ส่วนการนับให้ฝั่ง symbolic คำนวณแทน

| Course lab (legal reasoning)                                                   | This project (board reading)                                                                                                                                                                                          | File                                               |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| LLM translates a story into facts                                              | the vision model points at the four grid corners and every stone, as positions in the picture                                                                                                                         | `reader.ts` → `READ_PROMPT`                        |
| Gate 1: syntax and signature (known predicates, right number of arguments)     | Gate 1: valid JSON with four corners and two lists of [y, x], numbers from 0 to 1000 (also sent as a JSON schema the model must follow)                                                                               | `reader.ts` → `parseReading()`, `READ_FORMAT`      |
| Facts are turned into a formal model for the solver                            | the corners fix a homography; every stone is mapped onto the grid and put on the nearest intersection                                                                                                                 | `geometry.ts` → `pictureToGrid()`, `placeStones()` |
| (no counterpart: a story has no geometry)                                      | Gate 2: the corners form a real board, every stone is on the grid, close to an intersection, and alone on it                                                                                                          | `geometry.ts` → `placeStones()`                    |
| Gate 2: Z3 proves TRUE / FALSE                                                 | Gate 3: the position must obey the rules: black has as many stones as white or one more; at most one side has five, and that side moved last                                                                          | `checks.ts` → `checkPosition()`                    |
| Gate 3: find missing facts, send feedback                                      | the problems found are sent back to the model, which points again                                                                                                                                                     | `pipeline.ts` → `readWithFeedback()`               |
| Consistency test (same question asked differently should give the same answer) | the picture cut down to the board must give the same board as the whole picture; differences are suspects                                                                                                             | `checks.ts` → `compareReadings()`                  |
| Unsat core: which facts the proof used                                         | each error names the stone or the rule involved                                                                                                                                                                       | `geometry.ts`, `checks.ts`                         |
| Limit: a hallucinated fact passes every gate                                   | Limit: a stone pointed at on the wrong intersection, in a still-legal position, passes every gate; stones far from an intersection and differences between two readings are marked, the rest needs the person's check | shown on the page                                  |

**Why each side is needed / ทำไมต้องมีทั้งสองฝั่ง**

- The engine cannot see a picture; the vision model can. / engine มองรูปไม่ได้ โมเดลมองได้
- The vision model gives no guarantee that what it writes is right; the rules can prove some readings wrong, and the engine, not the model, chooses the move. / โมเดลไม่รับประกันว่าอ่านถูก กติกาพิสูจน์ได้ว่าคำตอบบางแบบผิดแน่ และ engine เป็นผู้เลือกตา ไม่ใช่โมเดล

**Not used here, because it is outside the course's project scope:** training or fine-tuning a model (machine learning) and writing the game in a logic language. The vision model is used as it is, through an API, like the LLM in the lab.

### Where the other pieces are

| What                                                                                                                                                                                                                                                                                              | File                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Calls Gemini, and falls back to the next model when one is busy (the API key stays on the server)                                                                                                                                                                                                 | `server/src/vision.ts`                                         |
| Shrinks the picture, and cuts the board out of it for the zoomed second reading                                                                                                                                                                                                                   | `client/src/vision/api.ts`                                     |
| The page: upload / paste, the grid the model found drawn over the picture, the gates' results, confirming the board                                                                                                                                                                               | `client/src/components/PictureImport.tsx`                      |
| The camera: live view, choice of camera (front, back, each lens the device reports, an iPhone or Desk View on a Mac), zoom and flash when supported, opt-in exposure and night mode (frames averaged in the page), up to 4K and 120 fps, shutter click and buzz, one photo, camera off afterwards | `client/src/components/CameraCapture.tsx`                      |
| The experiment for the report: accuracy with and without the checks                                                                                                                                                                                                                               | `server/scripts/vision-eval.ts`, data in `experiments/vision/` |
