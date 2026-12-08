# `ai/` — all the AI logic of the project

Everything in this folder is the "brain" of the project. It has **no user interface and no network code**: the website (`client/`) and the server (`server/`) only call into it. Each part can be tested on its own (`npm test`).

ทุกอย่างในโฟลเดอร์นี้คือ "สมอง" ของโปรเจกต์ **ไม่มีหน้าจอและไม่มีโค้ดเครือข่าย** เว็บ (`client/`) และ server (`server/`) แค่เรียกใช้ และแต่ละส่วนทดสอบแยกได้ (`npm test`)

```
ai/
├── game-playing/              Game Playing (course topic 9)
│   ├── engine.ts              minimax with α–β pruning, cutoff + evaluation function,
│   │                          move ordering, iterative deepening, the sub-tree builder
│   └── engine.test.ts
└── neuro-symbolic/            Neuro-Symbolic AI
    ├── reader.ts              NEURAL side: the prompt for the vision model, gate 1 (answer format)
    ├── checks.ts              SYMBOLIC side: gate 2 (rules of the game), gate 3 (two readings agree)
    ├── pipeline.ts            the loop: read → check → feedback → read again (at most 3 tries)
    ├── mock.ts                a stand-in model for trying the pipeline without an API key
    ├── index.ts
    └── neuro-symbolic.test.ts
```

The rules of the game themselves (five in a row, legal moves) are in `shared/rules.ts`, because the online server uses them too, as the referee.

---

## 1. Game playing — `game-playing/engine.ts`

Finds the best move for the side to move. Used by the "Next move" page and the advice in games, run in a Web Worker (`client/src/ai-worker/`) so the page does not freeze.

| Idea | Where in `engine.ts` |
| --- | --- |
| Minimax, written in negamax form (one function for both sides, the score's sign flips each ply) | `search()` → inner `negamax()` |
| α–β pruning (`alpha >= beta` → stop looking at this node's other moves) | `negamax()`; switch off with `alphaBeta: false` to compare |
| Cutoff test: stop at a depth limit | `depth === 0` in `negamax()` |
| Evaluation function: weighted sum of features (lines of five holding 1, 2, 3, 4 own stones; weights 1, 12, 120, 1500) | `Position.evaluate()`, `EVAL_WEIGHTS` |
| Limiting the moves considered: only points within 2 steps of a stone, best 10–14 | `Position.candidates()` |
| Move ordering: try the most promising moves first | `Position.quick()` + `order: 'best'` |
| Iterative deepening: depth 1, 2, 3 … until the time is up | the loop in `search()` |
| The 2-ply tree shown on the page, with pruned branches | `buildTree()` |

---

## 2. Neuro-symbolic — `neuro-symbolic/`

Reads a board from a screenshot or a camera photo so the engine can analyse a game played somewhere else.
It follows the structure of the course lab `lab_neurosymbolic_cc_act.ipynb` (LLM + Z3, after Logic-LM, Pan et al. 2023). What changes is the domain, a picture of a board instead of a legal story, and the model: Google Gemini (`gemini-3.5-flash-lite`, with `gemini-3.1-flash-lite` as a fallback when it is busy), which reads images. The pipeline does not depend on which model it is given.

อ่านกระดานจากรูปแคปจอหรือรูปจากกล้อง เพื่อให้ engine วิเคราะห์เกมที่เล่นที่อื่นได้ ใช้โครงเดียวกับ lab ของวิชา (LLM + Z3 ตามแนว Logic-LM) สิ่งที่เปลี่ยนคือโดเมน จากเรื่องเล่ากฎหมายเป็นรูปกระดาน และโมเดล ซึ่งใช้ Google Gemini ที่อ่านรูปได้ (มีตัวสำรองเมื่อโมเดลหลักไม่ว่าง) pipeline ไม่ขึ้นกับว่าใช้โมเดลไหน

```
 picture ──► [vision model reads it] ──► gate 1: answer format ──✗──┐
                    ▲                          │ ✓                  │
                    │                    gate 2: rules of the game ─✗┤
                    │                          │ ✓                  │
                    │                      accepted                 │
                    └──────── feedback: what was wrong ◄────────────┘   at most 3 tries

 then gate 3: the picture turned 90° is read the same way; points where the two
 readings disagree are marked for a person to check. After the person confirms,
 the game-playing engine finds the best move. The model never chooses a move.
```

| Course lab (legal reasoning) | This project (board reading) | File |
| --- | --- | --- |
| LLM translates a story into facts | the vision model writes the board as 15 rows of `.` `X` `O` | `reader.ts` → `READ_PROMPT` |
| Gate 1: syntax and signature (known predicates, right number of arguments) | Gate 1: valid JSON, 15 rows of 15 characters, only `.` `X` `O` | `reader.ts` → `parseReading()` |
| Gate 2: Z3 proves TRUE / FALSE | Gate 2: the reading must obey the rules: black has as many stones as white or one more; at most one side has five, and that side moved last | `checks.ts` → `checkPosition()` |
| Gate 3: find missing facts, send feedback | the problems found are sent back to the model, which reads again | `pipeline.ts` → `readWithFeedback()` |
| Consistency test (same question asked differently should give the same answer) | the same picture turned 90° must give the same board; disagreements are suspects | `checks.ts` → `compareReadings()` |
| Unsat core: which facts the proof used | each error names the rule that was broken | `checks.ts` |
| Limit: a hallucinated fact passes every gate | Limit: a stone read on the wrong point that still gives a legal position passes gates 1 and 2; gate 3 catches some of these, the rest need the person's check | shown on the page |

**Why each side is needed / ทำไมต้องมีทั้งสองฝั่ง**
- The engine cannot see a picture; the vision model can. / engine มองรูปไม่ได้ โมเดลมองได้
- The vision model gives no guarantee that what it writes is right; the rules can prove some readings wrong, and the engine, not the model, chooses the move. / โมเดลไม่รับประกันว่าอ่านถูก กติกาพิสูจน์ได้ว่าคำตอบบางแบบผิดแน่ และ engine เป็นผู้เลือกตา ไม่ใช่โมเดล

**Not used here, because it is outside the course's project scope:** training or fine-tuning a model (machine learning) and writing the game in a logic language. The vision model is used as it is, through an API, like the LLM in the lab.

### Where the other pieces are

| What | File |
| --- | --- |
| Calls Gemini, and falls back to the next model when one is busy (the API key stays on the server) | `server/src/vision.ts` |
| Shrinks the screenshot and makes the turned copy in the browser | `client/src/vision/api.ts` |
| The page: upload / paste, the gates' results, confirming the board | `client/src/components/PictureImport.tsx` |
| The camera: live view, one photo, camera off afterwards | `client/src/components/CameraCapture.tsx` |
| The experiment for the report: accuracy with and without the checks | `server/scripts/vision-eval.ts`, data in `experiments/vision/` |
