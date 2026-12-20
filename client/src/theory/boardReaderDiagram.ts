// Copy and step sequence for the board reader architecture diagram.
/** A text as [Thai, English]. */
export type TH_EN = [string, string];
/** The boxes of the diagram. */
export type ArchId =
  | 'picture'
  | 'shrink'
  | 'post'
  | 'point'
  | 'gate1'
  | 'homography'
  | 'gate2'
  | 'gate3'
  | 'feedback'
  | 'result'
  | 'confirm'
  | 'reread'
  | 'engine'
  | 'move';
/** Color family of a box: the model, the symbolic checks, the person, the feedback loop, or neither. */
type ArchTone = 'neural' | 'sym' | 'person' | 'loop' | 'plain';
/** A gate's verdict during the play-through. */
export type ArchMark = 'pass' | 'fail' | 'warn';
/** Where a box's work runs. */
type ArchWhere = 'browser' | 'server' | 'google';
export type IconName =
  | 'picture'
  | 'shrink'
  | 'send'
  | 'eye'
  | 'braces'
  | 'grid'
  | 'target'
  | 'scale'
  | 'loop'
  | 'person'
  | 'tree'
  | 'star'
  | 'crop'
  | 'browser'
  | 'server'
  | 'key';

/** What the diagram shows for one box. */
interface ArchNodeInfo {
  /** step number, for the boxes on the main path */
  n?: number;
  tone: ArchTone;
  icon: IconName;
  where: ArchWhere;
  title: TH_EN;
  /** one line under the title */
  sub: TH_EN;
  /** the explanation shown in the bubble */
  detail: TH_EN;
  /** the source file that does this step */
  code?: string;
}

export const ARCH: Record<ArchId, ArchNodeInfo> = {
  picture: {
    tone: 'plain',
    icon: 'picture',
    where: 'browser',
    title: ['รูป', 'Picture'],
    sub: ['แคปจอ · วาง · กล้อง', 'screenshot · paste · camera'],
    detail: [
      'ลากรูปมาวาง วางจากคลิปบอร์ด เลือกไฟล์ หรือถ่ายด้วยกล้องในหน้า "ตาต่อไป" ภาพจากกล้องอยู่ในเบราว์เซอร์ ส่งเฉพาะรูปที่กดถ่าย',
      'Drop, paste or choose a picture, or take one with the camera on the "Next move" page. The live camera view stays in the browser; only the photo taken is sent.',
    ],
    code: 'client/src/components/PictureImport.tsx',
  },
  shrink: {
    tone: 'plain',
    icon: 'shrink',
    where: 'browser',
    title: ['ย่อรูป', 'Shrink'],
    sub: ['JPEG ≤ 1280 px', 'JPEG ≤ 1280 px'],
    detail: [
      'ย่อรูปเป็น JPEG ด้านยาวไม่เกิน 1280 px ให้ส่งได้เร็วและไม่เกินขนาดที่เซิร์ฟเวอร์รับ',
      'The picture becomes a JPEG at most 1280 px on its long side, so it uploads quickly and fits what the server accepts.',
    ],
    code: 'client/src/vision/api.ts',
  },
  post: {
    tone: 'plain',
    icon: 'send',
    where: 'browser',
    title: ['POST /api/vision/read', 'POST /api/vision/read'],
    sub: ['รูป + กระดานรอบก่อน (ถ้ามี)', 'picture + earlier board, if any'],
    detail: [
      'ส่งรูปไปที่เซิร์ฟเวอร์ พร้อมกระดานจากการอ่านรอบก่อนถ้ามี เซิร์ฟเวอร์เป็นที่เดียวที่มี API key ของโมเดล เบราว์เซอร์ไม่เคยเห็น key และรูปอยู่ในหน่วยความจำเฉพาะระหว่างอ่าน ไม่ถูกบันทึกลงดิสก์ ฐานข้อมูล หรือ log',
      'The picture goes to the server, with the board from an earlier reading if there is one. Only the server holds the model’s API key; browsers never see it. The picture stays in memory only while it is read: it is not written to disk, the database or the logs.',
    ],
    code: 'server/src/vision.ts',
  },
  point: {
    n: 1,
    tone: 'neural',
    icon: 'eye',
    where: 'google',
    title: ['ระบุตำแหน่ง', 'Point'],
    sub: ['มุม 4 มุม + หมากทุกเม็ด', '4 corners + every stone'],
    detail: [
      'ส่วน neural และเป็นส่วนเดียวที่ไม่มีอะไรรับประกันว่าถูก เซิร์ฟเวอร์ส่งรูปให้ Gemini ระบุตำแหน่งมุมทั้ง 4 ของตารางและหมากทุกเม็ด เป็นพิกัด [y, x] 0–1000 ตาม JSON schema ถ้ารุ่นแรกไม่ว่างใช้รุ่นถัดไป: robotics-er-2-preview → 3.5-flash-lite → 3.1-flash-lite',
      'The neural part, and the only part with no guarantee of being right. The server asks Gemini to point at the 4 grid corners and every stone as [y, x] from 0 to 1000, in a JSON schema. A busy model hands over to the next: robotics-er-2-preview → 3.5-flash-lite → 3.1-flash-lite.',
    ],
    code: 'ai/neuro-symbolic/reader.ts',
  },
  gate1: {
    n: 2,
    tone: 'sym',
    icon: 'braces',
    where: 'server',
    title: ['ด่าน 1', 'Gate 1'],
    sub: ['รูปแบบคำตอบ', 'answer format'],
    detail: [
      'คำตอบต้องเป็น JSON ที่มีมุมครบ 4 มุม รายการหมากดำและขาว และตัวเลขอยู่ในช่วง 0–1000',
      'The answer must be JSON with all 4 corners, a list of black and a list of white stones, and numbers from 0 to 1000.',
    ],
    code: 'ai/neuro-symbolic/reader.ts · parseReading',
  },
  homography: {
    n: 3,
    tone: 'sym',
    icon: 'grid',
    where: 'server',
    title: ['Homography', 'Homography'],
    sub: ['รูป → จุดตัด', 'picture → intersections'],
    detail: [
      'มุมทั้ง 4 กำหนดการแปลงมุมมองระหว่างรูปกับกระดานได้แบบเดียว จึงคำนวณได้ว่าแต่ละจุดในรูปตรงกับตำแหน่งไหนบนตาราง แล้ววางลงจุดตัดที่ใกล้ที่สุด รูปเอียงก็ใช้ได้ และโมเดลไม่ต้องนับเส้นเอง',
      'Four corners fix exactly one perspective mapping between picture and board, so every point in the picture maps to a place on the grid and goes to the nearest intersection. Tilted photos work, and the model never counts lines.',
    ],
    code: 'ai/neuro-symbolic/geometry.ts',
  },
  gate2: {
    n: 4,
    tone: 'sym',
    icon: 'target',
    where: 'server',
    title: ['ด่าน 2', 'Gate 2'],
    sub: ['เรขาคณิต', 'geometry'],
    detail: [
      'มุมต้องเป็นสี่เหลี่ยมจริง หมากต้องอยู่บนกระดาน ห่างจุดตัดไม่เกิน 0.45 ช่อง และไม่ซ้อนกัน ถ้าห่าง 0.35–0.45 ช่อง ยอมรับ แต่วงสีส้มไว้ให้คนตรวจ',
      'The corners must form a real board; every stone must be on it, within 0.45 of a square of an intersection, and alone there. From 0.35 to 0.45 it is accepted but ringed in orange for a person.',
    ],
    code: 'ai/neuro-symbolic/geometry.ts · placeStones',
  },
  gate3: {
    n: 5,
    tone: 'sym',
    icon: 'scale',
    where: 'server',
    title: ['ด่าน 3', 'Gate 3'],
    sub: ['กติกาของเกม', 'rules of the game'],
    detail: [
      'ดำเดินก่อนและผลัดกันเดิน ดำจึงมีเท่ากับขาวหรือมากกว่า 1 เม็ด มีห้าตัวได้ไม่เกินฝ่ายเดียว และต้องเป็นฝ่ายที่เดินล่าสุด',
      'Black moves first and players alternate, so black has as many stones as white or one more; at most one side has five in a row, and it must be the side that moved last.',
    ],
    code: 'ai/neuro-symbolic/checks.ts',
  },
  feedback: {
    n: 6,
    tone: 'loop',
    icon: 'loop',
    where: 'server',
    title: ['Feedback', 'Feedback'],
    sub: ['ส่งเหตุผลกลับ · ไม่เกิน 3 ครั้ง', 'reasons go back · 3 tries'],
    detail: [
      'ถ้าไม่ผ่านด่านไหน ข้อความที่บอกว่าผิดตรงไหนและผิดอย่างไรถูกส่งกลับให้โมเดลดูรูปใหม่ รวมไม่เกิน 3 ครั้ง ถ้าครบแล้วยังไม่ผ่าน หน้าเว็บแจ้งว่าอ่านไม่สำเร็จ',
      'When a gate fails, a message saying what is wrong and where goes back to the model, which looks again: 3 tries in all. If none passes, the page says the board could not be read.',
    ],
    code: 'ai/neuro-symbolic/pipeline.ts',
  },
  result: {
    tone: 'plain',
    icon: 'send',
    where: 'server',
    title: ['ผ่านครบ 3 ด่าน', 'All 3 gates passed'],
    sub: ['กระดาน + จุดที่ควรตรวจ', 'board + points to check'],
    detail: [
      'เซิร์ฟเวอร์ส่งกลับกระดาน จุดที่ควรตรวจ ตาของใคร และทุกครั้งที่ลองพร้อมผลของแต่ละด่าน',
      'The server sends back the board, the points to check, whose turn it is, and every try with what each gate found.',
    ],
  },
  confirm: {
    n: 8,
    tone: 'person',
    icon: 'person',
    where: 'browser',
    title: ['คนยืนยัน', 'A person confirms'],
    sub: ['ตรวจวงสีส้ม · แก้ได้', 'checks the rings · can fix'],
    detail: [
      'กระดานที่อ่านได้แสดงพร้อมวงสีส้มที่จุดควรตรวจ คนแก้ได้ก่อนกด "ใช้กระดานนี้" ฝั่ง symbolic พิสูจน์ได้ว่าคำตอบบางแบบผิดแน่ แต่พิสูจน์ไม่ได้ว่าถูก ขั้นนี้จึงจำเป็น',
      'The board is shown with orange rings on the points to check, and the person can fix it before "Use this board". The symbolic side can prove some answers wrong but never prove one right, so this step is needed.',
    ],
    code: 'client/src/components/PictureImport.tsx',
  },
  reread: {
    n: 7,
    tone: 'person',
    icon: 'crop',
    where: 'browser',
    title: ['อ่านซ้ำ', 'Read again'],
    sub: ['ไม่บังคับ · ตัดเฉพาะกระดาน', 'optional · cropped to the board'],
    detail: [
      '"ตัดเฉพาะกระดานแล้วอ่านใหม่" ตัดกระดานจากรูปเดิมตามมุมที่อ่านได้ กระดานจึงได้พิกเซลมากขึ้น แล้วส่งกลับไปอ่านพร้อมกระดานรอบแรก จุดที่สองรอบไม่ตรงกันถูกวงสีส้ม',
      '"Crop to the board and read again" cuts the board out of the original picture using the corners found, so it gets more pixels, and sends it to be read with the first board; points where the two readings differ get orange rings.',
    ],
    code: 'client/src/vision/api.ts · cropToBoard',
  },
  engine: {
    tone: 'plain',
    icon: 'tree',
    where: 'browser',
    title: ['Engine α–β', 'α–β engine'],
    sub: ['Web Worker · ข้อ 2–8', 'Web Worker · sections 2–8'],
    detail: [
      'Engine α–β จากข้อ 2–8 ค้นหาตาที่ดีที่สุดใน Web Worker หน้าเว็บจึงไม่ค้างระหว่างคิด',
      'The α–β engine from sections 2–8 searches for the best move in a Web Worker, so the page never freezes while it thinks.',
    ],
    code: 'ai/game-playing · client/src/ai-worker',
  },
  move: {
    tone: 'plain',
    icon: 'star',
    where: 'browser',
    title: ['ตาที่แนะนำ', 'Suggested move'],
    sub: ['เลือกโดย engine', 'chosen by the engine'],
    detail: [
      'ตาที่แนะนำมาจาก engine เท่านั้น โมเดลที่ดูรูปไม่ได้เลือกตาเดิน',
      'The suggested move comes from the engine alone; the model that reads the picture never picks a move.',
    ],
  },
};

export const WHERE: Record<ArchWhere, TH_EN> = {
  browser: ['เบราว์เซอร์', 'Browser'],
  server: ['เซิร์ฟเวอร์', 'Server'],
  google: ['Google Gemini · เรียกจากเซิร์ฟเวอร์', 'Google Gemini · called by the server'],
};

/** One step of the play-through: the box the ring moves to, what it says there, and for how long. */
interface PlayStep {
  at: ArchId;
  /** verdict shown on that box */
  mark?: ArchMark;
  /** how long to stay on this step (default 1.3 s) */
  ms?: number;
  say: TH_EN;
}

const GATE1_OK: PlayStep = {
  at: 'gate1',
  mark: 'pass',
  say: ['ด่าน 1 ผ่าน: เป็น JSON ครบทุกส่วน ตัวเลขอยู่ในช่วง', 'Gate 1 passes: well-formed JSON, every number in range.'],
};
const HOMOGRAPHY: PlayStep = {
  at: 'homography',
  say: [
    'Homography แปลงทุกจุดในรูปเป็นตำแหน่งบนตาราง แล้ววางลงจุดตัดที่ใกล้ที่สุด',
    'The homography maps every point in the picture onto the grid and puts it on the nearest intersection.',
  ],
};

/** The same three tries as the stand-in model (ai/neuro-symbolic/mock.ts) and the step-through demo below. */
export const PLAY: PlayStep[] = [
  {
    at: 'picture',
    say: [
      'เริ่มจากรูปกระดาน: แคปจอ วางจากคลิปบอร์ด หรือถ่ายด้วยกล้อง',
      'It starts with a picture of a board: a screenshot, a pasted image or a camera photo.',
    ],
  },
  {
    at: 'shrink',
    say: [
      'เบราว์เซอร์ย่อรูปเป็น JPEG ด้านยาวไม่เกิน 1280 px',
      'The browser shrinks it to a JPEG at most 1280 px on the long side.',
    ],
  },
  {
    at: 'post',
    say: [
      'ส่งรูปไปที่เซิร์ฟเวอร์ ซึ่งเป็นที่เดียวที่มี API key',
      'The picture goes to the server, the only place holding the API key.',
    ],
  },
  {
    at: 'point',
    say: [
      'ครั้งที่ 1: Gemini ระบุตำแหน่งมุมทั้ง 4 และหมากทุกเม็ดเป็นพิกัด [y, x]',
      'Try 1: Gemini points at the 4 corners and every stone as [y, x].',
    ],
  },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'fail',
    ms: 2000,
    say: [
      'ด่าน 2 ไม่ผ่าน: หมากขาวเม็ดหนึ่งถูกระบุตำแหน่งไว้กึ่งกลางระหว่างเส้น ห่างจุดตัด 0.5 ช่อง เกิน 0.45',
      'Gate 2 fails: one white stone was pointed at halfway between two lines, 0.5 of a square from any intersection (over 0.45).',
    ],
  },
  {
    at: 'feedback',
    ms: 1700,
    say: [
      'ส่งเหตุผลกลับให้โมเดล: บอกว่าเม็ดไหนผิดและผิดอย่างไร',
      'The reason goes back to the model: which stone is wrong, and how.',
    ],
  },
  { at: 'point', say: ['ครั้งที่ 2: โมเดลดูรูปใหม่และแก้เม็ดนั้น', 'Try 2: the model looks again and fixes that stone.'] },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'pass',
    say: ['ด่าน 2 ผ่าน: ทุกเม็ดอยู่ใกล้จุดตัดและไม่ซ้อนกัน', 'Gate 2 passes: every stone is near an intersection, one per point.'],
  },
  {
    at: 'gate3',
    mark: 'fail',
    ms: 2000,
    say: [
      'ด่าน 3 ไม่ผ่าน: ดำ 5 ขาว 6 เป็นไปไม่ได้ เพราะดำเดินก่อน แปลว่ามีหมากดำตกหล่น',
      'Gate 3 fails: 5 black and 6 white is impossible, since black moves first; a black stone was missed.',
    ],
  },
  {
    at: 'feedback',
    ms: 1700,
    say: [
      'ส่งเหตุผลกลับอีกครั้ง: จำนวนหมากดำกับขาวเป็นไปไม่ได้ แปลว่าน่าจะมีหมากตกหล่น',
      'The reason goes back again: the black and white counts are impossible, so a stone was probably missed.',
    ],
  },
  { at: 'point', say: ['ครั้งที่ 3: โมเดลหาหมากที่ตกหล่นเจอ', 'Try 3: the model finds the missed stone.'] },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'warn',
    ms: 1900,
    say: [
      'ด่าน 2 ผ่าน แต่มีหมากเม็ดหนึ่งห่างจุดตัด 0.40 ช่อง จึงวงสีส้มไว้ให้คนตรวจ',
      'Gate 2 passes, but one stone is 0.40 of a square off its intersection, so it gets an orange ring for a person.',
    ],
  },
  {
    at: 'gate3',
    mark: 'pass',
    say: ['ด่าน 3 ผ่าน: ดำ 6 ขาว 6 ถูกกติกา', 'Gate 3 passes: 6 black and 6 white fits the rules.'],
  },
  {
    at: 'result',
    say: [
      'ผ่านครบ 3 ด่าน เซิร์ฟเวอร์ส่งกระดานและจุดที่ควรตรวจกลับไป',
      'All 3 gates passed: the server sends back the board and the points to check.',
    ],
  },
  {
    at: 'confirm',
    ms: 1800,
    say: [
      'คนตรวจจุดที่วงสีส้ม แก้ได้ หรือกดอ่านซ้ำแบบตัดเฉพาะกระดาน แล้วกด "ใช้กระดานนี้"',
      'A person checks the orange ring, fixes anything wrong or reads again cropped to the board, then presses "Use this board".',
    ],
  },
  {
    at: 'engine',
    say: ['Engine α–β ใน Web Worker ค้นหาตาที่ดีที่สุด', 'The α–β engine searches for the best move in a Web Worker.'],
  },
  {
    at: 'move',
    ms: 1800,
    say: ['ได้ตาที่แนะนำ โมเดลไม่ได้เลือกตาเดินเลย', 'Out comes the suggested move; the model never picked it.'],
  },
];

/** Gate marks and try results after `step` steps of the play-through. */
export function playState(step: number) {
  const marks: Partial<Record<ArchId, ArchMark>> = {};
  const results: ('pass' | 'fail')[] = [];
  let tries = 0;
  for (let i = 0; i <= step && i < PLAY.length; i++) {
    const s = PLAY[i];
    if (s.at === 'point') {
      tries++;
      delete marks.gate1;
      delete marks.gate2;
      delete marks.gate3;
    }
    if (s.mark) marks[s.at] = s.mark;
    if (s.mark === 'fail') results[tries - 1] = 'fail';
    if (s.at === 'gate3' && s.mark === 'pass') results[tries - 1] = 'pass';
  }
  return { marks, results, tries };
}
