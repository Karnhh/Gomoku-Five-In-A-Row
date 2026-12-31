# `ai/`: how the site thinks

Everything in this folder is the brain of the project: it chooses moves and reads boards from pictures. It has **no user interface and no network code**. The website (`client/`) and the server (`server/`) call it, and every part can be tested on its own (`npm test`).

ทุกอย่างในโฟลเดอร์นี้คือ "สมอง" ของโปรเจกต์ ทั้งการเลือกตาเดินและการอ่านกระดานจากรูป **ไม่มีหน้าจอและไม่มีโค้ดเครือข่าย** เว็บ (`client/`) และเซิร์ฟเวอร์ (`server/`) เป็นฝ่ายเรียกใช้ และทดสอบแต่ละส่วนแยกกันได้ (`npm test`)

| Part                                                   | Kind of AI                    | Runs in                      | Course                                   |
| ------------------------------------------------------ | ----------------------------- | ---------------------------- | ---------------------------------------- |
| [`game-playing/`](#1-game-playing--game-playing)       | search: minimax with α–β      | the browser, in a Web Worker | topic 9, Game Playing                    |
| [`neuro-symbolic/`](#2-neuro-symbolic--neuro-symbolic) | a vision model + exact checks | the server                   | the lab `lab_neurosymbolic_cc_act.ipynb` |

<details>
<summary><b>All files</b></summary>

```
ai/
├── game-playing/              Game Playing (course topic 9)
│   ├── engine.ts              search() for two players: what the website and the server import
│   ├── multi.ts               searchMulti() for 3–8 players: paranoid α–β (everyone else plays as one team)
│   ├── alphaBeta.ts           minimax with α–β pruning, for both
│   ├── deepening.ts           iterative deepening, the time limit, the options and the result
│   ├── position.ts            a position: evaluation function, candidate moves, move ordering
│   ├── bestCells.ts           picks the most promising points without sorting all of them
│   ├── windows.ts             the 572 lines of five on the board, and their weights
│   ├── tree.ts                the sub-tree shown on the page
│   └── engine.test.ts, multi.test.ts, sums.test.ts
└── neuro-symbolic/            Neuro-Symbolic AI
    ├── reader.ts              NEURAL side: the prompt, and gate 1 (shape of the answer)
    ├── geometry.ts            SYMBOLIC side: homography from the corners, stones onto intersections, gate 2
    ├── checks.ts              SYMBOLIC side: gate 3 (rules of the game), comparing two readings
    ├── pipeline.ts            the loop: point → check → feedback → point again (at most 3 tries)
    ├── mock.ts                a stand-in model for trying the pipeline without an API key
    ├── index.ts               what the rest of the project imports
    └── neuro-symbolic.test.ts
```

</details>

The rules of the game themselves (five in a row, legal moves) are in [`shared/rules.ts`](../shared/rules.ts), because the online server needs them too, as the referee.

---

## 1. Game playing — `game-playing/`

Finds the best move for the side to move. The Analyze page, the bot and the advice in games use it.

หาตาที่ดีที่สุดให้ฝ่ายที่กำลังจะเดิน ใช้ในหน้าวิเคราะห์ บอท และคำแนะนำระหว่างเกม

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  B["Position<br/>board + side to move"] --> C["Candidates<br/>within 2 steps of a stone,<br/>the best 14, then 10"]
  C --> S["α–β search<br/>negamax, best moves first"]
  S --> V["Evaluation<br/>lines with 1, 2, 3, 4 stones<br/>count 1, 12, 120, 1500"]
  V --> Q{"Time up,<br/>result forced or<br/>deepest level?"}
  Q -->|yes| R["Best move, its score<br/>and the expected line"]
  Q -.->|"no: one ply deeper,<br/>the best move so far first"| S
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef data fill:#e7f4ea,stroke:#15803d,color:#26221f
  class B plain
  class C,S,V sym
  class Q person
  class R data
```

| Idea                       | What it does here                                                                                                                                                                                                 | Where                                                                                                                         |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Minimax**                | Written as negamax: one function for both sides, and the sign of the score flips each ply                                                                                                                         | [`alphaBeta.ts`](game-playing/alphaBeta.ts)                                                                                   |
| **α–β pruning**            | `alpha >= beta` → the other moves of this node cannot matter. Switch it off with `alphaBeta: false` to compare                                                                                                    | [`alphaBeta.ts`](game-playing/alphaBeta.ts)                                                                                   |
| **Cutoff test**            | Stop at the depth of this round and evaluate instead                                                                                                                                                              | `depth === 0` in [`alphaBeta.ts`](game-playing/alphaBeta.ts)                                                                  |
| **Evaluation function**    | A weighted sum of features: lines of five that hold 1, 2, 3 or 4 stones of one side only, with the weights 1, 12, 120 and 1500. A four that can be completed, or two of them against you, decides without the sum | `Position.evaluate()` in [`position.ts`](game-playing/position.ts), `EVAL_WEIGHTS` in [`windows.ts`](game-playing/windows.ts) |
| **Fewer moves to look at** | Only empty points within 2 steps of a stone: the best 14 for the move itself, the best 10 further down                                                                                                            | `candidates()` in [`position.ts`](game-playing/position.ts), [`bestCells.ts`](game-playing/bestCells.ts)                      |
| **Move ordering**          | The most promising move first, since α–β cuts more when the good moves come early                                                                                                                                 | the same `candidates()`, with `order: 'best'`                                                                                 |
| **Iterative deepening**    | Depth 1, 2, 3 … until the time is up, the result is forced or the depth limit is reached. A round that was cut short is thrown away                                                                               | `deepen()` in [`deepening.ts`](game-playing/deepening.ts)                                                                     |
| **The tree on the page**   | The first 2 plies with the branches that were pruned                                                                                                                                                              | `buildTree()` in [`tree.ts`](game-playing/tree.ts)                                                                            |

**3–8 players** use `searchMulti()` in [`multi.ts`](game-playing/multi.ts). It takes all other players as one team against the player to move (the _paranoid_ assumption, Sturtevant & Korf, 2000). That makes two sides again, so the same α–β, move ordering, iterative deepening and time limit apply.

---

## 2. Neuro-symbolic — `neuro-symbolic/`

Reads a board from a screenshot or a camera photo, so that a game played somewhere else can be analyzed. The vision model points at what it sees, and exact code decides whether that can be true. The model never chooses a move.

อ่านกระดานจากรูปแคปจอหรือกล้อง เพื่อวิเคราะห์เกมที่เล่นที่อื่น โมเดลชี้ว่าเห็นอะไรอยู่ตรงไหน แล้วโค้ดที่คำนวณได้แน่นอนตัดสินว่าเป็นไปได้ไหม โมเดลไม่เคยเป็นฝ่ายเลือกตาเดิน

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  P["Picture"] --> M["Vision model<br/>4 corners of the grid and every stone"]
  M --> G1["Gate 1<br/>shape of the answer"]
  G1 -->|ok| H["Homography<br/>picture → intersections"]
  H --> G2["Gate 2<br/>geometry"]
  G2 -->|ok| G3["Gate 3<br/>rules of the game"]
  G3 -->|ok| C["A person checks the marked points"]
  C --> E["α–β engine finds the move"]
  G1 & G2 & G3 -.->|not ok| F["Feedback<br/>what was wrong,<br/>at most 3 tries"]
  F -.->|look again| M
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef neural fill:#ede4fd,stroke:#7c3aed,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef fail fill:#fde8e6,stroke:#b42318,color:#26221f,stroke-dasharray:4 3
  class P,E plain
  class M neural
  class G1,H,G2,G3 sym
  class C person
  class F fail
```

- **What gets marked:** stones a little off their intersection. The person can also have the picture read again, cut down to the board, and then the points where the two readings differ are marked too.
- **No stone at all** ends the reading at once. Most likely the picture shows no board, and asking again would tempt the model to make stones up (measured with a real model on a picture of two balls).
- **The model** is Google Gemini: `gemini-robotics-er-2-preview`, which is built for locating things in pictures, then `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite` when it is busy. The pipeline works with any model it is given.

### Why the model points instead of writing the board

At first the model wrote the board as 15 rows of `.` `X` `O`. That makes it count lines, which vision models do badly: on real pictures `gemini-3.5-flash-lite` put the stones one or two lines off, with 8 wrong points on a screenshot of 4 stones and 34–37 on a photo of 28. Pointing is what these models are good at. The same model, asked to point, got the screenshot right in most runs and 0–4 points wrong on the photo, mostly stones it missed.

Gate 3 catches a missed stone only when the numbers become impossible. The second reading and the person's check are there for the rest.

**ทำไมให้โมเดลระบุตำแหน่งแทนการเขียนกระดาน** เดิมให้โมเดลเขียนกระดานเป็นตัวอักษร 15 แถว ซึ่งบังคับให้นับเส้น และโมเดลนับพลาด (เลื่อนไป 1–2 เส้น) การชี้ตำแหน่งเป็นสิ่งที่โมเดลทำได้ดี ส่วนการนับให้ฝั่ง symbolic คำนวณแทน

### From the course lab to this project

The structure is that of the lab (LLM + Z3, after Logic-LM, Pan et al. 2023). What changes is the domain, a picture of a board instead of a legal story, and the model.

โครงเดียวกับ lab ของวิชา (LLM + Z3 ตามแนว Logic-LM) สิ่งที่เปลี่ยนคือโดเมน จากเรื่องเล่ากฎหมายเป็นรูปกระดาน และโมเดลที่ใช้

| Course lab (legal reasoning)                             | This project (board reading)                                                                                                      | Where                                                                                |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The LLM translates a story into facts                    | The model points at the four corners of the grid and every stone                                                                  | `READ_PROMPT` in [`reader.ts`](neuro-symbolic/reader.ts)                             |
| **Gate 1:** known predicates, right number of arguments  | **Gate 1:** valid JSON with four corners and two lists of `[y, x]`, all from 0 to 1000. The model also gets this as a JSON schema | `parseReading()`, `READ_FORMAT` in [`reader.ts`](neuro-symbolic/reader.ts)           |
| Facts become a formal model for the solver               | The corners fix a homography, which puts every stone on the nearest intersection                                                  | `pictureToGrid()`, `placeStones()` in [`geometry.ts`](neuro-symbolic/geometry.ts)    |
| (a story has no geometry)                                | **Gate 2:** the corners form a real board, and every stone is on the grid, close to an intersection and alone on it               | `placeStones()` in [`geometry.ts`](neuro-symbolic/geometry.ts)                       |
| **Gate 2:** Z3 proves TRUE or FALSE                      | **Gate 3:** black has as many stones as white or one more; at most one side has five, and that side moved last                    | `checkPosition()` in [`checks.ts`](neuro-symbolic/checks.ts)                         |
| **Gate 3:** find missing facts, send feedback            | The problems go back to the model, which points again                                                                             | `readWithFeedback()` in [`pipeline.ts`](neuro-symbolic/pipeline.ts)                  |
| Consistency test: the same question asked in another way | The picture cut down to the board must give the same board as the whole picture                                                   | `compareReadings()` in [`checks.ts`](neuro-symbolic/checks.ts)                       |
| Unsat core: which facts the proof used                   | Each error names the stone or the rule                                                                                            | [`geometry.ts`](neuro-symbolic/geometry.ts), [`checks.ts`](neuro-symbolic/checks.ts) |
| **Limit:** a made-up fact that fits passes every gate    | **Limit:** so does a stone on the wrong intersection if the position stays legal. That is what the person's check is for          | shown on the page                                                                    |

### Why both sides are needed · ทำไมต้องมีทั้งสองฝั่ง

- The engine cannot see a picture, and the model can. · ตัวคำนวณมองรูปไม่ได้ แต่โมเดลมองได้
- The model cannot promise that it is right. The rules can prove some answers wrong, and the engine, not the model, chooses the move. · โมเดลรับประกันไม่ได้ว่าอ่านถูก แต่กติกาพิสูจน์ได้ว่าคำตอบบางแบบผิดแน่ และผู้เลือกตาคือตัวคำนวณ ไม่ใช่โมเดล

> [!NOTE]
> Two things are left out because they are outside the course's project scope: training or fine-tuning a model, and writing the game in a logic language. The model is used as it is, through an API, like the LLM in the lab.

### Where the other pieces are

| What                                                                                                                | File                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Calls Gemini, and the next model when one is busy. The API key stays on the server                                  | [`server/src/gemini.ts`](../server/src/gemini.ts)                                                                                     |
| Shrinks the picture, and cuts the board out of it for the second reading                                            | [`client/src/vision/pictures.ts`](../client/src/vision/pictures.ts)                                                                   |
| The page: choosing a picture, the grid drawn over it, what each gate said, confirming the board                     | [`client/src/components/PictureImport.tsx`](../client/src/components/PictureImport.tsx)                                               |
| The camera: lenses, zoom, flash, exposure and night mode where the device has them. It is off again after the photo | [`client/src/components/CameraCapture.tsx`](../client/src/components/CameraCapture.tsx)                                               |
| The experiment for the report: accuracy with and without the checks                                                 | [`server/scripts/vision-eval.ts`](../server/scripts/vision-eval.ts), data in [`experiments/vision/`](../experiments/vision/README.md) |
