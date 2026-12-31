// Copy and step sequence for the board reader architecture diagram.
import type { MessageKey } from '../i18n/index.tsx';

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
/** The sign of each verdict. */
export const MARK_GLYPH: Record<ArchMark, string> = { pass: '✓', fail: '✕', warn: '!' };
/** Where a box's work runs. */
type ArchWhere = 'browser' | 'server' | 'google';
/** The drawings in ArchIcon.tsx. */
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
  /** place on the main path, for the boxes that are on it */
  number?: number;
  tone: ArchTone;
  icon: IconName;
  where: ArchWhere;
  title: MessageKey;
  /** one line under the title */
  sub: MessageKey;
  /** the explanation shown in the bubble */
  detail: MessageKey;
  /** the source file that does this step */
  code?: string;
}

/** Every box of the diagram. */
export const ARCH: Record<ArchId, ArchNodeInfo> = {
  picture: {
    tone: 'plain',
    icon: 'picture',
    where: 'browser',
    title: 'boardReader.picture',
    sub: 'boardReader.screenshotPasteCamera',
    detail: 'boardReader.dropPasteOrChoosePicture',
    code: 'client/src/components/PictureImport.tsx',
  },
  shrink: {
    tone: 'plain',
    icon: 'shrink',
    where: 'browser',
    title: 'boardReader.shrink',
    sub: 'boardReader.jpeg1280Px',
    detail: 'boardReader.pictureBecomesJpegAtMost',
    code: 'client/src/vision/pictures.ts',
  },
  post: {
    tone: 'plain',
    icon: 'send',
    where: 'browser',
    title: 'boardReader.postApiVisionRead',
    sub: 'boardReader.pictureEarlierBoardIfAny',
    detail: 'boardReader.pictureGoesToServerWith',
    code: 'server/src/vision.ts',
  },
  point: {
    number: 1,
    tone: 'neural',
    icon: 'eye',
    where: 'google',
    title: 'boardReader.point',
    sub: 'boardReader.fourCornersAndStones',
    detail: 'boardReader.neuralPartAndOnlyPart',
    code: 'ai/neuro-symbolic/reader.ts',
  },
  gate1: {
    number: 2,
    tone: 'sym',
    icon: 'braces',
    where: 'server',
    title: 'common.gate1',
    sub: 'boardReader.answerFormat',
    detail: 'boardReader.answerMustBeJsonWith',
    code: 'ai/neuro-symbolic/reader.ts · parseReading',
  },
  homography: {
    number: 3,
    tone: 'sym',
    icon: 'grid',
    where: 'server',
    title: 'boardReader.homography',
    sub: 'boardReader.pictureIntersections',
    detail: 'boardReader.fourCornersFixExactlyOne',
    code: 'ai/neuro-symbolic/geometry.ts',
  },
  gate2: {
    number: 4,
    tone: 'sym',
    icon: 'target',
    where: 'server',
    title: 'boardReader.gate2',
    sub: 'boardReader.geometry',
    detail: 'boardReader.cornersMustFormRealBoard',
    code: 'ai/neuro-symbolic/geometry.ts · placeStones',
  },
  gate3: {
    number: 5,
    tone: 'sym',
    icon: 'scale',
    where: 'server',
    title: 'boardReader.gate3',
    sub: 'boardReader.rulesOfGame',
    detail: 'boardReader.blackMovesFirstAndPlayers',
    code: 'ai/neuro-symbolic/checks.ts',
  },
  feedback: {
    number: 6,
    tone: 'loop',
    icon: 'loop',
    where: 'server',
    title: 'boardReader.feedback',
    sub: 'boardReader.reasonsGoBack3Tries',
    detail: 'boardReader.whenGateFailsMessageSaying',
    code: 'ai/neuro-symbolic/pipeline.ts',
  },
  result: {
    tone: 'plain',
    icon: 'send',
    where: 'server',
    title: 'boardReader.all3GatesPassed',
    sub: 'boardReader.boardPointsToCheck',
    detail: 'boardReader.serverSendsBackBoardPoints',
  },
  confirm: {
    number: 8,
    tone: 'person',
    icon: 'person',
    where: 'browser',
    title: 'common.personConfirms',
    sub: 'boardReader.checksRingsCanFix',
    detail: 'boardReader.boardIsShownWithOrange',
    code: 'client/src/components/PictureImport.tsx',
  },
  reread: {
    number: 7,
    tone: 'person',
    icon: 'crop',
    where: 'browser',
    title: 'boardReader.readAgain',
    sub: 'boardReader.optionalCroppedToBoard',
    detail: 'boardReader.cropToBoardAndRead',
    code: 'client/src/vision/pictures.ts · cropToBoard',
  },
  engine: {
    tone: 'plain',
    icon: 'tree',
    where: 'browser',
    title: 'boardReader.alphaBetaEngine',
    sub: 'boardReader.webWorkerSections',
    detail: 'boardReader.alphaBetaEngineFromSections',
    code: 'ai/game-playing · client/src/ai-worker',
  },
  move: {
    tone: 'plain',
    icon: 'star',
    where: 'browser',
    title: 'boardReader.suggestedMove',
    sub: 'boardReader.chosenByEngine',
    detail: 'boardReader.suggestedMoveComesFromEngine',
  },
};

/** The names of the places. */
export const WHERE: Record<ArchWhere, MessageKey> = {
  browser: 'boardReader.browser',
  server: 'boardReader.server',
  google: 'boardReader.googleGeminiCalledByServer',
};

/** One step of the play-through: the box the ring moves to, what it says there, and for how long. */
interface PlayStep {
  at: ArchId;
  /** verdict shown on that box */
  mark?: ArchMark;
  /** how long to stay on this step, if not as long as usual (usePlayThrough.ts) */
  ms?: number;
  say: MessageKey;
}

// Two steps that come in every try.
const GATE1_OK: PlayStep = {
  at: 'gate1',
  mark: 'pass',
  say: 'boardReader.gate1PassesWellFormed',
};
const HOMOGRAPHY: PlayStep = {
  at: 'homography',
  say: 'boardReader.homographyMapsEveryPointIn',
};

/** The same three tries as the stand-in model (ai/neuro-symbolic/mock.ts) and the step-through demo below. */
export const PLAY: PlayStep[] = [
  {
    at: 'picture',
    say: 'boardReader.itStartsWithPictureOf',
  },
  {
    at: 'shrink',
    say: 'boardReader.browserShrinksItToJpeg',
  },
  {
    at: 'post',
    say: 'boardReader.pictureGoesToServerOnly',
  },
  {
    at: 'point',
    say: 'boardReader.try1GeminiPointsAt',
  },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'fail',
    ms: 2000,
    say: 'boardReader.gate2FailsOneWhite',
  },
  {
    at: 'feedback',
    ms: 1700,
    say: 'boardReader.reasonGoesBackToModel',
  },
  { at: 'point', say: 'boardReader.try2ModelLooksAgain' },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'pass',
    say: 'boardReader.gate2PassesEveryStone',
  },
  {
    at: 'gate3',
    mark: 'fail',
    ms: 2000,
    say: 'boardReader.gate3Fails5Black',
  },
  {
    at: 'feedback',
    ms: 1700,
    say: 'boardReader.reasonGoesBackAgainBlack',
  },
  { at: 'point', say: 'boardReader.try3ModelFindsMissed' },
  GATE1_OK,
  HOMOGRAPHY,
  {
    at: 'gate2',
    mark: 'warn',
    ms: 1900,
    say: 'boardReader.gate2PassesButOne',
  },
  {
    at: 'gate3',
    mark: 'pass',
    say: 'boardReader.gate3Passes6Black',
  },
  {
    at: 'result',
    say: 'boardReader.all3GatesPassedServer',
  },
  {
    at: 'confirm',
    ms: 1800,
    say: 'boardReader.personChecksOrangeRingFixes',
  },
  {
    at: 'engine',
    say: 'boardReader.alphaBetaEngineSearchesFor',
  },
  {
    at: 'move',
    ms: 1800,
    say: 'boardReader.outComesSuggestedMoveModel',
  },
];

/** Gate marks and try results after `step` steps of the play-through. */
export function playState(step: number) {
  const marks: Partial<Record<ArchId, ArchMark>> = {};
  const results: ('pass' | 'fail')[] = [];
  let tries = 0;
  for (let i = 0; i <= step && i < PLAY.length; i++) {
    const { at, mark } = PLAY[i];
    if (at === 'point') {
      tries++;
      delete marks.gate1;
      delete marks.gate2;
      delete marks.gate3;
    }
    if (mark) marks[at] = mark;
    if (mark === 'fail') results[tries - 1] = 'fail';
    if (at === 'gate3' && mark === 'pass') results[tries - 1] = 'pass';
  }
  return { marks, results, tries };
}
