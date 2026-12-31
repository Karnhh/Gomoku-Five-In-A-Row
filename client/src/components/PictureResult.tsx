// What came out of reading a picture: the board to confirm, and how the reading went.
import type { Attempt, BoardFromPicture } from '@gomoku/ai/neuro-symbolic';
import { BLACK } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { countStones } from '../data/positions.ts';
import { useLang } from '../i18n/index.tsx';
import { isEnglish } from '../i18n/languages.ts';
import Board from './Board.tsx';
import { useColorName } from './useColorName.ts';

/** The board the person confirmed, handed to the analysis page. */
export interface ImportedBoard {
  board: number[];
  /** whose move it is, as worked out by the rules check */
  toMove: Player;
  /** points to keep marked for checking */
  suspects: number[];
}

interface Props {
  result: BoardFromPicture;
  busy: boolean;
  /** this was the reading of the picture cut down to the board */
  zoomed: boolean;
  onUse: (board: ImportedBoard) => void;
  /** cut the picture down to the board and read it again */
  onCrop: () => void;
}

/** The board that was read, or that none was, and the details of the reading. */
export function PictureResult(props: Props) {
  const { t } = useLang();
  const { result, zoomed } = props;
  return (
    <div className="ns-result">
      {result.board ? (
        <BoardToConfirm {...props} board={result.board} />
      ) : (
        <p className="notice">{t('photo.boardCouldNotBeReadFromThis')}</p>
      )}
      <ReadingDetails result={result} zoomed={zoomed} />
    </div>
  );
}

/** The board with the points to check, and the buttons that take it over or read it again. */
function BoardToConfirm({ board, result, busy, zoomed, onUse, onCrop }: Props & { board: number[] }) {
  const { t, rich } = useLang();
  const colorName = useColorName();
  const { suspects, winner, toMove, disagreements, reading } = result;
  const canCrop = !zoomed && !!reading.corners;
  return (
    <div className="ns-final">
      <div className="ns-final-board">
        <Board
          board={board}
          marks={suspects.map((cell) => ({ cell, kind: 'suspect' }))}
          coords
          label={t('common.boardAsRead')}
        />
      </div>
      <div className="ns-final-info">
        <p>
          {rich('photo.blackWhite', countStones(board))}
          {t('common.separator')}
          {winner
            ? t('photo.alreadyHasFive', { color: colorName(winner) })
            : t('common.colorToMove', { color: colorName(toMove ?? BLACK) })}
        </p>
        {disagreements !== null && (
          <p className="small">
            {disagreements === 0
              ? t('photo.theyAgreeOnEveryPoint')
              : t('photo.theyDisagreeOnPointPoints', { points: disagreements })}
          </p>
        )}
        {suspects.length > 0 && (
          <div className="callout small">{t('photo.pointPointsToCheckOrange', { points: suspects.length })}</div>
        )}
        <p className="muted small">{t('photo.checksOnlyCatchAnswersThat')}</p>
        <div className="widget-controls">
          <button
            className="btn primary"
            disabled={busy}
            onClick={() => onUse({ board, toMove: toMove ?? BLACK, suspects })}
          >
            {t('photo.useThisBoard')}
          </button>
          {canCrop && (
            <button className="btn" onClick={onCrop} disabled={busy}>
              {t('photo.cropToBoardAndRead')}
            </button>
          )}
        </div>
        {canCrop && <p className="muted small">{t('photo.sendsCroppedBoardForAnother')}</p>}
      </div>
    </div>
  );
}

/** Which try passed and which gates stopped the earlier ones. */
function ReadingDetails({ result, zoomed }: { result: BoardFromPicture; zoomed: boolean }) {
  const { t, num, list, lang } = useLang();
  const { attempts } = result.reading;

  const summary = () => {
    const tries = attempts.length;
    if (!result.board) return t('photo.readingDetailsNoValidReading', { tries });
    if (tries === 1) return t('photo.readingDetailsPassedAll3');
    const failed = new Set(attempts.map(({ failedGate }) => failedGate).filter((gate) => gate !== null));
    return t('photo.readingDetailsPassedOnTry', { tries, gates: list([...failed].map((gate) => num(gate))) });
  };

  return (
    <details className="ns-more" open={!result.board}>
      <summary>{summary()}</summary>
      <div className="ns-reading">
        <b>{zoomed ? t('photo.readingPictureCroppedToBoard') : t('photo.readingPicture')}</b>
        {!isEnglish(lang) && <p className="muted small">{t('photo.reasonsInEnglish')}</p>}
        <ol className="ns-attempts">
          {attempts.map((attempt, i) => (
            <AttemptItem key={i} attempt={attempt} number={i + 1} />
          ))}
        </ol>
      </div>
    </details>
  );
}

/** What stopped an answer of the model. */
const GATES = {
  1: 'photo.failedGate1AnswerFormat',
  2: 'photo.failedGate2PositionsOn',
  3: 'photo.failedGate3BreaksRules',
} as const;

/** One answer of the model, and what the gates made of it. */
function AttemptItem({ attempt, number }: { attempt: Attempt; number: number }) {
  const { t, rich } = useLang();
  const { failedGate, model, errors, feedback, raw } = attempt;
  return (
    <li className={failedGate ? 'fail' : 'pass'}>
      <span className="ns-gate">
        {t('photo.try', { try: number })}
        {t('common.separator')}
        {failedGate ? t(GATES[failedGate]) : t('photo.passedAll3Gates')}
      </span>
      {model && <span className="muted small">{rich('photo.answeredBy', { model: <code>{model}</code> })}</span>}
      {errors.length > 0 && (
        <ul className="ns-errors" lang="en" dir="ltr">
          {errors.map((error, i) => (
            <li key={i}>{error}</li>
          ))}
        </ul>
      )}
      {feedback && <span className="muted small">{t('photo.reasonsWereSentBackFor')}</span>}
      <details>
        <summary className="muted small">{t('photo.rawModelAnswer')}</summary>
        <pre className="code small">{raw}</pre>
      </details>
    </li>
  );
}
