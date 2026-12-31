# Board-reading experiment · การทดลองอ่านกระดาน

[English](#english) · [ภาษาไทย](#ภาษาไทย)

## English

Measures how many points a vision model reads right from your own pictures, with and without the checks.

### Run it

1. Put pairs of files in this folder:

   | File                          | What it is                                                                   |
   | ----------------------------- | ---------------------------------------------------------------------------- |
   | `name.png`, `.jpg` or `.webp` | a screenshot of a 15 × 15 board                                              |
   | `name.txt`                    | the right answer: 15 lines of 15 characters, `.` empty, `X` black, `O` white |

   For the text file, set the board up on **Analyze** and press **Board tools → Copy as text**.

2. From the root of the repository:

   | Command                                | What it does                                             |
   | -------------------------------------- | -------------------------------------------------------- |
   | `npm run vision:eval -- --mock`        | tries the script with a stand-in model: no key, no quota |
   | `npm run vision:eval -- --max-calls=6` | asks the real model, with at most 6 requests in all      |
   | `npm run vision:eval`                  | asks the real model as often as it takes                 |

3. Read `results.json` or `results.csv` in this folder.

### How many requests a picture takes

A picture is read 1 to 3 times, since a reading that breaks a rule is sent back. One reading is one request when the first model answers. While models are busy it can be 6, because all 3 are asked, twice, and one more for a model that refuses the answer shape.

`--max-calls` counts every request that leaves. The summary shows readings (`answersFromTheModel`) and requests (`requestsSent`) apart.

### Good to know

- The script sends each file as it is, while the site first shrinks pictures to at most 1280 px. For results that match the site, use screenshots of about that size.
- `sample-mock.png` and `sample-mock.txt` are only for `--mock`: the stand-in model always "sees" that position. A real run skips them.

> [!WARNING]
> Screenshots of online games can show names and faces of players. Cut them out before you commit, or keep those files out of git.

---

## ภาษาไทย

วัดว่าโมเดลอ่านภาพอ่านกระดานในรูปของคุณเองถูกกี่จุด ทั้งแบบมีและไม่มีการตรวจ

### วิธีรัน

1. ใส่ไฟล์เป็นคู่ไว้ในโฟลเดอร์นี้:

   | ไฟล์                            | คืออะไร                                                  |
   | ------------------------------ | ------------------------------------------------------- |
   | `name.png`, `.jpg` หรือ `.webp` | รูปแคปจอของกระดาน 15 × 15                                |
   | `name.txt`                     | คำตอบที่ถูก: 15 บรรทัด บรรทัดละ 15 ตัว `.` ว่าง `X` ดำ `O` ขาว |

   ไฟล์ข้อความทำได้โดยจัดกระดานในหน้า **วิเคราะห์** แล้วกด **เครื่องมือกระดาน → คัดลอกเป็นข้อความ**

2. จากโฟลเดอร์หลักของ repo:

   | คำสั่ง                                   | ทำอะไร                                     |
   | -------------------------------------- | ------------------------------------------ |
   | `npm run vision:eval -- --mock`        | ลองสคริปต์ด้วยโมเดลจำลอง: ไม่ใช้ key ไม่เสียโควตา |
   | `npm run vision:eval -- --max-calls=6` | ถามโมเดลจริง รวมไม่เกิน 6 คำขอ                |
   | `npm run vision:eval`                  | ถามโมเดลจริงเท่าที่ต้องใช้                       |

3. อ่านผลใน `results.json` หรือ `results.csv` ในโฟลเดอร์นี้

### รูปหนึ่งรูปใช้กี่คำขอ

รูปหนึ่งถูกอ่าน 1 ถึง 3 ครั้ง เพราะผลที่ผิดกติกาจะถูกส่งกลับไปอ่านใหม่ อ่านหนึ่งครั้งคือหนึ่งคำขอถ้าโมเดลแรกตอบ ถ้าโมเดลไม่ว่างอาจเป็น 6 คำขอ เพราะถามทั้ง 3 ตัว ตัวละสองครั้ง และเพิ่มอีกหนึ่งคำขอถ้ามีโมเดลที่ไม่รับรูปแบบคำตอบที่กำหนด

`--max-calls` นับทุกคำขอที่ส่งออกไป สรุปผลแยกจำนวนครั้งที่อ่าน (`answersFromTheModel`) กับจำนวนคำขอ (`requestsSent`)

### ควรรู้

- สคริปต์ส่งไฟล์ตามที่เป็น ส่วนเว็บย่อรูปให้ไม่เกิน 1280 px ก่อน ถ้าอยากได้ผลตรงกับเว็บ ให้ใช้รูปแคปจอขนาดประมาณนั้น
- `sample-mock.png` และ `sample-mock.txt` ใช้กับ `--mock` เท่านั้น: โมเดลจำลอง “เห็น” ตำแหน่งนั้นเสมอ เมื่อรันจริงจะข้ามสองไฟล์นี้

> [!WARNING]
> รูปแคปจอของเกมออนไลน์อาจมีชื่อและหน้าของผู้เล่น ให้ตัดออกก่อนคอมมิต หรืออย่านำไฟล์เหล่านั้นเข้า git
