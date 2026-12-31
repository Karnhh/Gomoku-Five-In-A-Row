# Lai Sue Thai words

The words used in [`th-x-laisue/`](th-x-laisue): Thai in the spelling of the Ram Khamhaeng Inscription of 1292. A correction here belongs in the texts too.

- The rules and most spellings come from the transcription of the inscription on [Wikisource](https://th.wikisource.org/wiki/ประชุมจารึกสยาม/ภาคที่_1/หลักที่_1). A word that is not in the inscription follows its rules.
- Modern ideas are put in plain Thai words instead of loans. Names, code and formulas that the Persian texts keep in Latin letters stay so here.
- Words are typed in ordinary Thai characters, in the order of today: เ before its consonant, ิ after it. The font moves ิ ี ึ ื ุ ู in front.

## Spelling

| Today                  | Here                | Example        |
| ---------------------- | ------------------- | -------------- |
| ◌ั before a consonant   | the consonant twice | วัน → วนน       |
| ◌ัว                     | วว                  | ตัว → ตวว       |
| เ◌ีย before a consonant | ย                   | เขียว → ขยว     |
| เ◌ีย at the end         | ◌ียย                 | เสีย → สียย      |
| เ◌ือ at the end         | เ◌ืออ                | เมื่อ → เมื่ออ     |
| เ◌ิ before a consonant  | เ◌ื                  | เดิน → เดืน      |
| ◌อ, ◌ือ at the end      | without อ           | ขอ → ข, มือ → มื |
| ◌็                      | left out            | เป็น → เปน      |
| a silent letter with ◌์ | left out            | พิมพ์ → พิม       |
| ๆ                      | the word twice      | ใกล้ ๆ → ใกล้ใกล้ |

## Marks in the texts

- U+200B stands between two words. A line may break there and nowhere else: a browser's own Thai dictionary does not know this spelling, so [`keepTogether`](../../../shared/text.ts) glues the letters inside a word.
- U+0E3A joins two consonants that are read together when ิ ี ึ ื ุ ู follows them, as in a dictionary: กฺลิ้ง. The vowel then goes in front of both. It is not drawn. The words below leave it out.
- Numbers in sentences use ๐–๙. Coordinates, clocks, scores and formulas (10⁷⁰, b = 3) keep 0–9, like the board.

## Modern ideas

| Idea                      | Words (today's spelling) | Literally                                                               |
| ------------------------- | ------------------------ | ----------------------------------------------------------------------- |
| board                     | ขดาน                     | board, plank; the word already in the inscription, for the stone throne |
| stone                     | หมาก                     | piece of a board game                                                   |
| bot                       | หุ่น                       | puppet, figure                                                          |
| online                    | ทางไกล                   | from far away                                                           |
| server                    | เครื่องกลาง                | the machine in the middle                                               |
| browser                   | เครื่องของท่าน              | your machine                                                            |
| site                      | เรือนนี้                    | this house                                                              |
| page                      | หน้า                      | face, page                                                              |
| room code                 | คำลับห้อง                  | the secret word of the room                                             |
| language                  | คำพูด                     | spoken words                                                            |
| time, clock               | ยาม                      | watch of the day or night                                               |
| model                     | ตัวอ่าน                    | the one that reads                                                      |
| engine, advisor           | ตัวคิด, ตัวช่วย              | the one that thinks, that helps                                         |
| Analyze                   | แยกดู                     | take apart and look                                                     |
| Theory                    | ทางคิด                    | way of thinking                                                         |
| Patterns                  | รูปหมาก                   | shapes of the stones                                                    |
| References                | ที่มา                      | where it comes from                                                     |
| rules                     | ข้อเล่น                    | the points of play                                                      |
| gate                      | ด่าน                      | checkpoint on a road                                                    |
| node, leaf, root, pruning | ปม, ใบ, ราก, ตัดกิ่ง        | knot, leaf, root, cutting branches                                      |
| game tree                 | ต้นไม้ตาเดิน                | the tree of moves                                                       |
| fork                      | ง่าม                      | fork of a branch                                                        |
| win                       | ชนะ                      | win                                                                     |
| lose                      | พ่าย                      | lose; in the inscription แพ้ means to defeat, the opposite of today      |
| draw                      | เสมอ                     | even                                                                    |
| not                       | บ่                        | not                                                                     |
| will                      | จัก                       | will                                                                    |
| spring, autumn            | ไม้ผลิ, ไม้ร่วง              | trees budding, leaves falling                                           |
| reason                    | เหตุ                      | cause                                                                   |
| AI                        | เครื่องคิด                  | the machine that thinks                                                 |
| neural side               | ฝ่ายเห็น                   | the side that sees                                                      |
| symbolic side             | ฝ่ายเหตุ                   | the side that reasons                                                   |
| neuro-symbolic            | เห็นแลเหตุ                 | seeing and reasoning                                                    |
| minimax                   | มากในน้อย                 | the most among the least                                                |
| negamax                   | กลับบวกลบ                 | turning plus and minus around                                           |
| quiescence search         | ค้นจนสงบ                  | searching until it is quiet                                             |
| homography                | เทียบมุม                   | matching corners                                                        |
| paranoid                  | ระแวง                    | suspicious of everyone                                                  |
| pixel                     | จุดสี                      | point of color                                                          |
| millisecond               | เสี้ยววินาที                 | a sliver of a second                                                    |

## Words spelled differently today

| Here    | Today  |
| ------- | ------ |
| กลบบ    | กลับ    |
| กนน     | กัน     |
| กบบ     | กับ     |
| ก่       | ก็      |
| ก่       | ก่อ     |
| ฃวา     | ขวา    |
| ข       | ขอ     |
| ขดดข้อง  | ขัดข้อง  |
| ข้นน     | ขั้น     |
| ฃึ้น      | ขึ้น     |
| ข้       | ข้อ     |
| คร้งง    | ครั้ง    |
| ฅวาม    | ความ   |
| คดด     | คัด     |
| คื       | คือ     |
| ฅุ้ม      | คุ้ม     |
| คู่มื      | คู่มือ    |
| จ       | จอ     |
| จกก     | จะ     |
| จบบ     | จับ     |
| ชดด     | ชัด     |
| ช่วว     | ชั่ว     |
| ช้นน     | ชั้น     |
| ชื่       | ชื่อ     |
| ช่อย     | ช่วย    |
| ดงง     | ดัง     |
| ตวนน    | ตะวัน   |
| ตดด     | ตัด     |
| ตวว     | ตัว     |
| ตววอย่าง | ตัวอย่าง |
| ต้งง     | ตั้ง     |
| ต่       | ต่อ     |
| ถนดด    | ถนัด    |
| ถดด     | ถัด     |
| เถืง     | ถึง     |
| ถื       | ถือ     |
| ทนน     | ทัน     |
| ทบบ     | ทับ     |
| ท่วว     | ทั่ว     |
| ทงง     | ทั้ง     |
| นกก     | นัก     |
| นบบ     | นับ     |
| ณ่งง     | นั่ง     |
| น่นน     | นั่น     |
| น้นน     | นั้น     |
| น้ำเงือน  | น้ำเงิน  |
| บงง     | บัง     |
| ปรบบ    | ปรับ    |
| ผลดด    | ผลัด    |
| พ       | พอ     |
| พกก     | พัก     |
| พนน     | พัน     |
| พิม      | พิมพ์    |
| พ่       | พ่อ     |
| มกก     | มัก     |
| มนน     | มัน     |
| มวว     | มัว     |
| ม่นน     | มั่น     |
| มื       | มือ     |
| ญงง     | ยัง     |
| ย่       | ย่อ     |
| ร       | รอ     |
| รวงง    | ระวัง   |
| รหว่าง   | ระหว่าง |
| รกก     | รัก     |
| รบบ     | รับ     |
| รบบรอง  | รับรอง  |
| ลบบ     | ลับ     |
| วดด     | วัด     |
| วนน     | วัน     |
| สกก     | สัก     |
| ส่งง     | สั่ง     |
| สื       | สือ     |
| หนกก    | หนัก    |
| ณื่ง      | หนึ่ง    |
| หรื      | หรือ    |
| หลกก    | หลัก    |
| หลงง    | หลัง    |
| หวงง    | หวัง    |
| หวว     | หัว     |
| องงกริด  | อังกฤษ  |
| เกืด     | เกิด    |
| เกืน     | เกิน    |
| เกบ     | เก็บ    |
| ขยน     | เขียน   |
| ขยว     | เขียว   |
| เฃ้า     | เข้า    |
| ฉยง     | เฉียง   |
| เดืน     | เดิน    |
| เดืม     | เดิม    |
| ดยว     | เดียว   |
| เตม     | เต็ม    |
| เต้า     | เต๋า    |
| เถืด     | เถิด    |
| ทยบ     | เทียบ   |
| เทจ     | เท็จ    |
| เท่าน้นน  | เท่านั้น  |
| ปรยบ    | เปรียบ  |
| ปล่ยน    | เปลี่ยน  |
| เปืด     | เปิด    |
| เปน     | เป็น    |
| เผื่ออ    | เผื่อ    |
| เพื่ง     | เพิ่ง    |
| เพื่ม     | เพิ่ม    |
| พยง     | เพียง   |
| เพื่ออ    | เพื่อ    |
| เมื่ออ    | เมื่อ    |
| เรื่ม     | เริ่ม    |
| รยก     | เรียก   |
| รยง     | เรียง   |
| รยน     | เรียน   |
| รยบ     | เรียบ   |
| เรว     | เร็ว    |
| เลืก     | เลิก    |
| เลก     | เล็ก    |
| เหล้น    | เล่น    |
| สียย     | เสีย    |
| ส่ยง     | เสี่ยง   |
| ส้ยว     | เสี้ยว   |
| เหนืออ   | เหนือ   |
| หล่ยม    | เหลี่ยม  |
| เหลืออ   | เหลือ   |
| เหน     | เห็น    |
| อยง     | เอียง   |
| แล่      | แล     |
| ใศ่      | ใส่     |
| ไอคุป    | ไอคุปต์  |

## Words spelled the same

กด กดาษ กทง กลาง กลาย กล้อง กว่า กว้าง กิน กิ่ง กี่ กุญแจ ก่อน ขณะ ขดาน ขวาง ของ ขอบ ขาด ขาย ขาว ขุน ขู่ ข้าง ข้าม คน คม ครบ ครู่ คร่าว คล้าย ควร คาด คำ คิด คี่ คืน คูณ คู่ ค่อย ค่า ค้น ค้า ค้าง งาน ง่าม ง่าย จด จน จบ จริง จาก จาง จารึก จำ จำนวน จีน จึ่ง จุด จ่าย ฉาย ชนะ ชวน ชี้ ชุด ช่อง ซึ่ง ซ้ำ ฐาน ดวง ดาว ดำ ดิน ดี ดึง ดู ด่าน ด้วย ด้าน ตกลง ตน ตรง ตรวจ ตลอด ตอน ตอบ ตา ตาม ตาราง ตำรา ตื้น ต่าง ต่ำ ต้น ต้อง ต้าน ถอน ถอย ถาม ถิ่น ถี่ ถูก ถ่าย ถ้วน ถ้า ทวี ทาง ทาย ทำ ทิ้ง ที ที่ ทุก ท่าน ท้าย นอก นอน นาที นาน นำ นิ่ง นี่ นี้ น่า น้อย น้ำ บท บน บวก บอก บาง บีบ บ่ บ้าน ปม ประ ปลอม ปลูก ปล่อย ปิด ปี ปุ่ม ผล ผลิ ผิด ผี ผู้ ผ่าน ฝ่าย พระ พร้อม พลาด พวก พา พิง พูด พ่าย พ้น ฟ้า มอง มา มาก มี มืด มุม ม่วง ยก ยอม ยาก ยาม ยาว ยิ่ง ย่อม ย้อน ย้าย รก รวม รอบ ระแวง ราก ราบ ราม ราว รีบ รุก รุม รูป รู้ ร่วง ร่าง ร้อน ร้าย ลง ลด ลบ ลอง ลอย ละ ลาก ลาย ลึก ลูก ล่วง ล่าง ล้อม ล้าง ล้าน วง วาง วาด วิ วิชา วินาที ว่า ว่าง ศพ สงกราน สงบ สม สมุด สว่าง สอง สอน สาม สาย สิบ สิ่ง สี สี่ สุด สุ่ม สูง สู้ ส่ง ส่วน ส้ม หน หนา หนาว หน่วย หน่อย หน้า หน้าตา หมด หมาก หมาย หยุด หลาย หลุด หลุม หา หาย หุ่น ห่าง ห้อง ห้า ห้าม อยาก อยู่ อย่า อย่าง อย่างไร ออก อาจ อิฐ อีก อื่น อุ่น อ่าน เก่า เขา เข้ม เคย เครื่อง เจอ เจ้า เช่น เช่า เดา เท่า เบื้อง เปลือง เฝ้า เพราะ เพื่อน เมือง เยซู เรา เรือน เรื่อง เรื่อย เลข เลย เลือก เลื่อน เล่ม เว้น เสมอ เส้น เหตุ เหมือน เหล่า เอง เอา แกว่ง แก่ แก้ แค่ แดง แตก แตะ แต่ แต่ง แต้ม แถบ แถม แถว แทน แทบ แท้ แน่ แบบ แปล แปลง แปะ แป้น แม่น แม้ แยก แย่ แรก แรง แลก แล้ว แหง โค้ง โดย โต โลก ใกล้ ใคร ใจ ใช่ ใช้ ใด ใต้ ใน ใบ ใหญ่ ใหม่ ให้ ไกล ไขว้ ได้ ไท ไป ไพ่ ไฟ ไม้ ไว้ ไหว
