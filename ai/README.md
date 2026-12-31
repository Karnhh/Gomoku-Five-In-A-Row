# `ai/`: how the site thinks · เว็บคิดอย่างไร

[English](#english) · [ภาษาไทย](#ภาษาไทย)

## English

Everything in this folder is the brain of the project: it chooses moves and reads boards from pictures. It has **no user interface and no network code**. The website (`client/`) and the server (`server/`) call it, and every part can be tested on its own (`npm test`).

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

### 1. Game playing — `game-playing/`

Finds the best move for the side to move. The Analyze page, the bot and the advice in games use it.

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

### 2. Neuro-symbolic — `neuro-symbolic/`

Reads a board from a screenshot or a camera photo, so that a game played somewhere else can be analyzed. The vision model points at what it sees, and exact code decides whether that can be true. The model never chooses a move.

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

#### Why the model points instead of writing the board

At first the model wrote the board as 15 rows of `.` `X` `O`. That makes it count lines, which vision models do badly: on real pictures `gemini-3.5-flash-lite` put the stones one or two lines off, with 8 wrong points on a screenshot of 4 stones and 34–37 on a photo of 28. Pointing is what these models are good at. The same model, asked to point, got the screenshot right in most runs and 0–4 points wrong on the photo, mostly stones it missed.

Gate 3 catches a missed stone only when the numbers become impossible. The second reading and the person's check are there for the rest.

#### From the course lab to this project

The structure is that of the lab (LLM + Z3, after Logic-LM, Pan et al. 2023). What changes is the domain, a picture of a board instead of a legal story, and the model.

| Course lab (legal reasoning)                             | This project (board reading)                                                                                                                    | Where                                                                                |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| The LLM translates a story into facts                    | The model points at the four corners of the grid and every stone                                                                                | `READ_PROMPT` in [`reader.ts`](neuro-symbolic/reader.ts)                             |
| **Gate 1:** known predicates, right number of arguments  | **Gate 1:** valid JSON with four corners and two lists of `[y, x]`, all from 0 to 1000. The model also gets this as a JSON schema               | `parseReading()`, `READ_FORMAT` in [`reader.ts`](neuro-symbolic/reader.ts)           |
| Facts become a formal model for the solver               | The corners fix a homography, which puts every stone on the nearest intersection                                                                | `pictureToGrid()`, `placeStones()` in [`geometry.ts`](neuro-symbolic/geometry.ts)    |
| (a story has no geometry)                                | **Gate 2:** the corners form a real board, and every stone is on the grid, close to an intersection and alone on it                             | `placeStones()` in [`geometry.ts`](neuro-symbolic/geometry.ts)                       |
| **Gate 2:** Z3 proves TRUE or FALSE                      | **Gate 3:** black has as many stones as white, or exactly one more. If there is a five in a row, only one side has it, and that side moved last | `checkPosition()` in [`checks.ts`](neuro-symbolic/checks.ts)                         |
| **Gate 3:** find missing facts, send feedback            | The problems go back to the model, which points again                                                                                           | `readWithFeedback()` in [`pipeline.ts`](neuro-symbolic/pipeline.ts)                  |
| Consistency test: the same question asked in another way | The picture cut down to the board must give the same board as the whole picture                                                                 | `compareReadings()` in [`checks.ts`](neuro-symbolic/checks.ts)                       |
| Unsat core: which facts the proof used                   | Each error names the stone or the rule                                                                                                          | [`geometry.ts`](neuro-symbolic/geometry.ts), [`checks.ts`](neuro-symbolic/checks.ts) |
| **Limit:** a made-up fact that fits passes every gate    | **Limit:** so does a stone on the wrong intersection if the position stays legal. That is what the person's check is for                        | shown on the page                                                                    |

#### Why both sides are needed

- The engine cannot see a picture, and the model can.
- The model cannot promise that it is right. The rules can prove some answers wrong, and the engine, not the model, chooses the move.

> [!NOTE]
> Two things are left out because they are outside the course's project scope: training or fine-tuning a model, and writing the game in a logic language. The model is used as it is, through an API, like the LLM in the lab.

#### Where the other pieces are

| What                                                                                                                | File                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Calls Gemini, and the next model when one is busy. The API key stays on the server                                  | [`server/src/gemini.ts`](../server/src/gemini.ts)                                                                                     |
| Shrinks the picture, and cuts the board out of it for the second reading                                            | [`client/src/vision/pictures.ts`](../client/src/vision/pictures.ts)                                                                   |
| The page: choosing a picture, the grid drawn over it, what each gate said, confirming the board                     | [`client/src/components/PictureImport.tsx`](../client/src/components/PictureImport.tsx)                                               |
| The camera: lenses, zoom, flash, exposure and night mode where the device has them. It is off again after the photo | [`client/src/components/CameraCapture.tsx`](../client/src/components/CameraCapture.tsx)                                               |
| The experiment for the report: accuracy with and without the checks                                                 | [`server/scripts/vision-eval.ts`](../server/scripts/vision-eval.ts), data in [`experiments/vision/`](../experiments/vision/README.md) |

---

## ภาษาไทย

ทุกอย่างในโฟลเดอร์นี้คือสมองของโปรเจกต์: เลือกตาเดินและอ่านกระดานจากรูป **ไม่มีหน้าจอและไม่มีโค้ดเครือข่าย** เว็บ (`client/`) และเซิร์ฟเวอร์ (`server/`) เป็นฝ่ายเรียกใช้ และทดสอบแต่ละส่วนแยกกันได้ (`npm test`)

| ส่วน                                                      | ชนิดของ AI                   | ทำงานที่                  | วิชา                                  |
| -------------------------------------------------------- | --------------------------- | ----------------------- | ------------------------------------ |
| [`game-playing/`](#1-การเล่นเกม--game-playing)            | การค้น: minimax กับ α–β       | เบราว์เซอร์ ใน Web Worker | หัวข้อ 9, Game Playing                 |
| [`neuro-symbolic/`](#2-neuro-symbolic--neuro-symbolic-1) | โมเดลอ่านภาพ + การตรวจด้วยโค้ด | เซิร์ฟเวอร์                | lab `lab_neurosymbolic_cc_act.ipynb` |

<details>
<summary><b>ไฟล์ทั้งหมด</b></summary>

```
ai/
├── game-playing/              Game Playing (หัวข้อ 9 ของวิชา)
│   ├── engine.ts              search() สำหรับสองคน: ตัวที่เว็บและเซิร์ฟเวอร์ import
│   ├── multi.ts               searchMulti() สำหรับ 3–8 คน: paranoid α–β (คนอื่นทั้งหมดเป็นทีมเดียว)
│   ├── alphaBeta.ts           minimax กับ α–β pruning ใช้ทั้งสองแบบ
│   ├── deepening.ts           iterative deepening เวลาที่ให้คิด ตัวเลือก และผลลัพธ์
│   ├── position.ts            ตำแหน่งบนกระดาน: ฟังก์ชันประเมิน ตาที่น่าดู และลำดับการดู
│   ├── bestCells.ts           เลือกจุดที่น่าสนใจที่สุดโดยไม่ต้องเรียงทุกจุด
│   ├── windows.ts             แนวห้าช่องทั้ง 572 แนวบนกระดาน และน้ำหนัก
│   ├── tree.ts                ต้นไม้ย่อยที่แสดงบนหน้าเว็บ
│   └── engine.test.ts, multi.test.ts, sums.test.ts
└── neuro-symbolic/            Neuro-Symbolic AI
    ├── reader.ts              ฝั่ง NEURAL: คำสั่งให้โมเดล และด่าน 1 (รูปแบบคำตอบ)
    ├── geometry.ts            ฝั่ง SYMBOLIC: homography จากมุม วางหมากลงจุดตัด ด่าน 2
    ├── checks.ts              ฝั่ง SYMBOLIC: ด่าน 3 (กติกาของเกม) และเทียบการอ่านสองรอบ
    ├── pipeline.ts            วงรอบ: ชี้ → ตรวจ → ส่งเหตุผลกลับ → ชี้ใหม่ (ไม่เกิน 3 ครั้ง)
    ├── mock.ts                โมเดลจำลอง ใช้ลองทุกขั้นโดยไม่มี API key
    ├── index.ts               สิ่งที่ส่วนอื่นของโปรเจกต์ import
    └── neuro-symbolic.test.ts
```

</details>

กติกาของเกมเอง (เรียงห้า ตาที่เดินได้) อยู่ใน [`shared/rules.ts`](../shared/rules.ts) เพราะเซิร์ฟเวอร์ของห้องออนไลน์ก็ต้องใช้ในฐานะกรรมการ

### 1. การเล่นเกม — `game-playing/`

หาตาที่ดีที่สุดให้ฝ่ายที่กำลังจะเดิน ใช้ในหน้าวิเคราะห์ บอท และคำแนะนำระหว่างเกม

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  B["ตำแหน่ง<br/>กระดาน + ฝ่ายที่จะเดิน"] --> C["ตาที่น่าดู<br/>ห่างจากหมากไม่เกิน 2 ช่อง<br/>ตาแรก 14 จุด ชั้นถัดไป 10 จุด"]
  C --> S["การค้น α–β<br/>negamax ดูตาที่ดีก่อน"]
  S --> V["การประเมิน<br/>แนวที่มีหมาก 1, 2, 3, 4 ตัว<br/>นับ 1, 12, 120, 1500"]
  V --> Q{"หมดเวลา<br/>รู้ผลแน่แล้ว หรือ<br/>ถึงชั้นลึกสุด?"}
  Q -->|ใช่| R["ตาที่ดีที่สุด คะแนน<br/>และแนวเดินที่คาดไว้"]
  Q -.->|"ยัง: ลึกอีกหนึ่ง ply<br/>เริ่มจากตาที่ดีที่สุดตอนนี้"| S
  classDef plain fill:#fffdf6,stroke:#b8ad98,color:#26221f
  classDef sym fill:#e3f3f6,stroke:#0e7490,color:#26221f
  classDef person fill:#fdf1df,stroke:#b45309,color:#26221f
  classDef data fill:#e7f4ea,stroke:#15803d,color:#26221f
  class B plain
  class C,S,V sym
  class Q person
  class R data
```

| แนวคิด                   | ทำอะไรในโปรเจกต์นี้                                                                                                                                              | อยู่ที่                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Minimax**             | เขียนแบบ negamax: ฟังก์ชันเดียวใช้ทั้งสองฝ่าย และคะแนนกลับเครื่องหมายทุก ply                                                                                               | [`alphaBeta.ts`](game-playing/alphaBeta.ts)                                                                                   |
| **α–β pruning**         | `alpha >= beta` → ตาอื่นของโหนดนี้ไม่มีผลแล้ว ปิดได้ด้วย `alphaBeta: false` เพื่อเปรียบเทียบ                                                                                | [`alphaBeta.ts`](game-playing/alphaBeta.ts)                                                                                   |
| **Cutoff test**         | หยุดที่ความลึกของรอบนี้แล้วประเมินแทน                                                                                                                                 | `depth === 0` ใน [`alphaBeta.ts`](game-playing/alphaBeta.ts)                                                                  |
| **Evaluation function** | ผลรวมถ่วงน้ำหนัก: แนวห้าช่องที่มีหมาก 1, 2, 3 หรือ 4 ตัวของฝ่ายเดียว น้ำหนัก 1, 12, 120 และ 1500 ถ้ามีแนวสี่ตัวที่วางอีกเม็ดเดียวก็ครบห้า หรืออีกฝ่ายมีแนวแบบนี้สองแนว จะรู้ผลเลยโดยไม่ต้องดูผลรวม | `Position.evaluate()` ใน [`position.ts`](game-playing/position.ts), `EVAL_WEIGHTS` ใน [`windows.ts`](game-playing/windows.ts) |
| **ลดจำนวนตาที่ต้องดู**      | ดูเฉพาะจุดว่างที่ห่างจากหมากไม่เกิน 2 ช่อง: ตาแรกดู 14 จุดที่ดีที่สุด ชั้นที่ลึกลงไปดู 10 จุด                                                                                         | `candidates()` ใน [`position.ts`](game-playing/position.ts), [`bestCells.ts`](game-playing/bestCells.ts)                      |
| **Move ordering**       | ดูตาที่น่าสนใจที่สุดก่อน เพราะ α–β ตัดได้มากขึ้นเมื่อเจอตาดีเร็ว                                                                                                              | `candidates()` ตัวเดียวกัน ใช้ `order: 'best'`                                                                                    |
| **Iterative deepening** | ลึก 1, 2, 3 … จนหมดเวลา รู้ผลแน่แล้ว หรือถึงความลึกสูงสุด ถ้าหมดเวลากลางรอบ จะไม่ใช้ผลของรอบนั้น                                                                             | `deepen()` ใน [`deepening.ts`](game-playing/deepening.ts)                                                                     |
| **ต้นไม้บนหน้าเว็บ**        | 2 ply แรก พร้อมกิ่งที่ถูกตัด                                                                                                                                         | `buildTree()` ใน [`tree.ts`](game-playing/tree.ts)                                                                            |

**เกม 3–8 คน** ใช้ `searchMulti()` ใน [`multi.ts`](game-playing/multi.ts) ซึ่งถือว่าผู้เล่นคนอื่นทั้งหมดเป็นทีมเดียวที่สู้กับคนที่กำลังจะเดิน (สมมติฐาน _paranoid_, Sturtevant & Korf, 2000) เกมจึงกลับเป็นสองฝ่าย และใช้ α–β, move ordering, iterative deepening และการจำกัดเวลาชุดเดิมได้

### 2. Neuro-symbolic — `neuro-symbolic/`

อ่านกระดานจากรูปแคปจอหรือรูปถ่าย เพื่อวิเคราะห์เกมที่เล่นที่อื่น โมเดลอ่านภาพเป็นฝ่ายชี้ว่าเห็นอะไรอยู่ตรงไหน แล้วโค้ดคำนวณตรวจว่าเป็นไปได้จริงไหม โมเดลไม่เคยเป็นฝ่ายเลือกตาเดิน

```mermaid
%%{init: {'flowchart': {'wrappingWidth': 320, 'nodeSpacing': 40, 'rankSpacing': 40}}}%%
flowchart TB
  P["รูป"] --> M["โมเดลอ่านภาพ<br/>มุมตาราง 4 มุมและหมากทุกเม็ด"]
  M --> G1["ด่าน 1<br/>รูปแบบคำตอบ"]
  G1 -->|ผ่าน| H["Homography<br/>จุดในรูป → จุดตัด"]
  H --> G2["ด่าน 2<br/>เรขาคณิต"]
  G2 -->|ผ่าน| G3["ด่าน 3<br/>กติกาของเกม"]
  G3 -->|ผ่าน| C["คนตรวจจุดที่ถูกวงไว้"]
  C --> E["ตัวคำนวณ α–β หาตาเดิน"]
  G1 & G2 & G3 -.->|ไม่ผ่าน| F["Feedback<br/>บอกว่าผิดตรงไหน<br/>ไม่เกิน 3 ครั้ง"]
  F -.->|ดูใหม่| M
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

- **จุดที่ถูกวงให้ตรวจ:** หมากที่เยื้องจากจุดตัดเล็กน้อย ผู้ใช้สั่งอ่านซ้ำโดยตัดรูปให้เหลือเฉพาะกระดานได้ด้วย ถ้าสองรอบอ่านจุดไหนได้ไม่ตรงกัน จุดนั้นจะถูกวงเช่นกัน
- **ไม่มีหมากเลย** จบการอ่านทันที เพราะในรูปน่าจะไม่มีกระดาน และถ้าถามซ้ำ โมเดลอาจแต่งหมากขึ้นมาเอง (เคยวัดกับโมเดลจริงด้วยรูปลูกบอลสองลูก)
- **โมเดล** คือ Google Gemini: `gemini-robotics-er-2-preview` ซึ่งทำมาเพื่อหาตำแหน่งของสิ่งต่าง ๆ ในรูป แล้วจึงใช้ `gemini-3.5-flash-lite` และ `gemini-3.1-flash-lite` เมื่อตัวแรกไม่ว่าง ขั้นตอนทั้งหมดนี้ใช้กับโมเดลอื่นได้ด้วย

#### ทำไมให้โมเดลชี้ตำแหน่งแทนการเขียนกระดาน

ตอนแรกโมเดลเขียนกระดานเป็น `.` `X` `O` 15 แถว จึงต้องนับเส้นเอง ซึ่งโมเดลอ่านภาพทำได้ไม่ดี เมื่อลองกับรูปจริง `gemini-3.5-flash-lite` วางหมากเลื่อนไปหนึ่งถึงสองเส้น รูปแคปจอที่มี 4 หมากผิด 8 จุด และรูปถ่ายที่มี 28 หมากผิด 34–37 จุด สิ่งที่โมเดลแบบนี้ถนัดคือการชี้ตำแหน่ง พอให้โมเดลตัวเดิมชี้แทน รูปแคปจออ่านถูกเป็นส่วนใหญ่ ส่วนรูปถ่ายผิด 0–4 จุด ซึ่งมักเป็นหมากที่โมเดลมองข้าม

ถ้าโมเดลมองข้ามหมาก ด่าน 3 จะรู้ก็ต่อเมื่อจำนวนหมากที่เหลือผิดกติกา นอกนั้นต้องอาศัยการอ่านรอบสองและให้คนตรวจ

#### จาก lab ของวิชามาเป็นโปรเจกต์นี้

โครงเป็นของ lab (LLM + Z3 ตามแนว Logic-LM, Pan et al. 2023) สิ่งที่เปลี่ยนคือโดเมน จากเรื่องเล่าทางกฎหมายเป็นรูปกระดาน และโมเดลที่ใช้

| lab ของวิชา (การให้เหตุผลทางกฎหมาย)                 | โปรเจกต์นี้ (การอ่านกระดาน)                                                                                         | อยู่ที่                                                                                  |
| ------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| LLM แปลเรื่องเล่าเป็นข้อเท็จจริง                        | โมเดลชี้มุมตารางสี่มุมและหมากทุกเม็ด                                                                                    | `READ_PROMPT` ใน [`reader.ts`](neuro-symbolic/reader.ts)                             |
| **ด่าน 1:** predicate ที่รู้จัก จำนวนอาร์กิวเมนต์ถูกต้อง    | **ด่าน 1:** JSON ที่ถูกต้อง มีสี่มุมและรายการ `[y, x]` สองชุด ทุกค่าอยู่ระหว่าง 0 ถึง 1000 โมเดลได้ข้อกำหนดนี้เป็น JSON schema ด้วย   | `parseReading()`, `READ_FORMAT` ใน [`reader.ts`](neuro-symbolic/reader.ts)           |
| แปลงข้อเท็จจริงเป็นแบบจำลองทางตรรกะให้ solver         | ใช้มุมทั้งสี่คำนวณ homography แล้ววางหมากแต่ละเม็ดลงจุดตัดที่ใกล้ที่สุด                                                          | `pictureToGrid()`, `placeStones()` ใน [`geometry.ts`](neuro-symbolic/geometry.ts)    |
| (เรื่องเล่าไม่มีเรขาคณิต)                              | **ด่าน 2:** มุมทั้งสี่ต้องประกอบเป็นกระดานได้จริง หมากทุกเม็ดต้องอยู่บนตาราง ใกล้จุดตัด และไม่ซ้อนกัน                                | `placeStones()` ใน [`geometry.ts`](neuro-symbolic/geometry.ts)                       |
| **ด่าน 2:** Z3 พิสูจน์ว่า TRUE หรือ FALSE              | **ด่าน 3:** จำนวนหมากดำต้องเท่ากับหมากขาว หรือมากกว่าอยู่ 1 เม็ดพอดี ถ้ามีฝ่ายเรียงครบห้า ต้องมีแค่ฝ่ายเดียว และต้องเป็นฝ่ายที่เดินตาล่าสุด | `checkPosition()` ใน [`checks.ts`](neuro-symbolic/checks.ts)                         |
| **ด่าน 3:** หาข้อเท็จจริงที่ขาด แล้วส่ง feedback         | ปัญหาที่เจอส่งกลับไปให้โมเดลชี้ใหม่                                                                                      | `readWithFeedback()` ใน [`pipeline.ts`](neuro-symbolic/pipeline.ts)                  |
| ทดสอบความสอดคล้อง: ถามคำถามเดิมด้วยวิธีอื่น             | รูปที่ตัดเหลือเฉพาะกระดานต้องได้กระดานเดียวกับรูปเต็ม                                                                      | `compareReadings()` ใน [`checks.ts`](neuro-symbolic/checks.ts)                       |
| Unsat core: บอกว่าการพิสูจน์ใช้ข้อเท็จจริงข้อไหน          | ข้อผิดพลาดทุกข้อบอกว่าหมากเม็ดไหนหรือกติกาข้อไหน                                                                         | [`geometry.ts`](neuro-symbolic/geometry.ts), [`checks.ts`](neuro-symbolic/checks.ts) |
| **ข้อจำกัด:** ข้อเท็จจริงที่แต่งขึ้น ถ้าไม่ขัดกับข้ออื่นก็ผ่านทุกด่าน | **ข้อจำกัด:** หมากที่วางผิดจุดก็ผ่านได้ ถ้ากระดานยังถูกกติกา จึงต้องมีคนตรวจ                                                    | แสดงบนหน้าเว็บ                                                                         |

#### ทำไมต้องมีทั้งสองฝั่ง

- ตัวคำนวณมองรูปไม่ได้ แต่โมเดลมองได้
- โมเดลรับประกันไม่ได้ว่าอ่านถูก แต่กติกาพิสูจน์ได้ว่าคำตอบบางแบบผิดแน่ และผู้เลือกตาคือตัวคำนวณ ไม่ใช่โมเดล

> [!NOTE]
> มีสองอย่างที่ไม่ได้ทำเพราะอยู่นอกขอบเขตโปรเจกต์ของวิชา: การฝึกหรือ fine-tune โมเดล และการเขียนเกมด้วยภาษาตรรกะ โมเดลใช้ตามที่เป็นผ่าน API เหมือน LLM ใน lab

#### ส่วนอื่นอยู่ที่ไหน

| อะไร                                                              | ไฟล์                                                                                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| เรียก Gemini และโมเดลถัดไปเมื่อตัวหนึ่งไม่ว่าง API key อยู่บนเซิร์ฟเวอร์เท่านั้น   | [`server/src/gemini.ts`](../server/src/gemini.ts)                                                                                     |
| ย่อรูป และตัดเฉพาะกระดานสำหรับการอ่านรอบสอง                            | [`client/src/vision/pictures.ts`](../client/src/vision/pictures.ts)                                                                   |
| หน้าเว็บ: เลือกรูป ตารางที่วาดทับรูป ผลของแต่ละด่าน และการยืนยันกระดาน        | [`client/src/components/PictureImport.tsx`](../client/src/components/PictureImport.tsx)                                               |
| กล้อง: เลนส์ ซูม แฟลช ความสว่าง และโหมดกลางคืนถ้าเครื่องมี กล้องปิดเองหลังถ่าย | [`client/src/components/CameraCapture.tsx`](../client/src/components/CameraCapture.tsx)                                               |
| การทดลองสำหรับรายงาน: ความแม่นยำเมื่อมีและไม่มีการตรวจ                   | [`server/scripts/vision-eval.ts`](../server/scripts/vision-eval.ts) ข้อมูลอยู่ใน [`experiments/vision/`](../experiments/vision/README.md) |
