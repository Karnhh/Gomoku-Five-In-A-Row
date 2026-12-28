// ── Architecture of the board reader: what runs where ──────────────────────
//
// Boxes with icons and short names; the details open in a panel below when a
// box is hovered, tapped or reached by the play-through. "Watch it work" sends
// a ring through the pipeline along the same three tries as the stand-in model
// (gate 2 fails, then gate 3, then everything passes).
//
// Smooth on 60, 120 Hz or faster screens: React only renders when the step
// changes (about once a second); the ring itself moves by a CSS transition of
// `transform`, and every other effect animates only `transform` or `opacity`,
// which the GPU runs at the screen's own rate. The play-through pauses when the
// diagram scrolls out of view, and reduced-motion settings turn the movement
// into jumps (see the prefers-reduced-motion rule in styles.css).

import { createContext, use, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import { ArchIcon } from './ArchIcon.tsx';
import { ARCH, PLAY, WHERE, playState } from './boardReaderDiagram.ts';
import type { ArchId, ArchMark, IconName } from './boardReaderDiagram.ts';
import { DiagramOverlay, placeAtOnce } from './placeOverDiagram.ts';
import { usePlayThrough } from './usePlayThrough.ts';

const MARK_GLYPH: Record<ArchMark, string> = { pass: '✓', fail: '✕', warn: '!' };

/** What the bubble says: about the box in focus, or about the step of the play-through. */
interface Panel {
  id: ArchId;
  text: MessageKey;
  mark?: ArchMark;
  /** the source file, for a box in focus */
  code?: string;
  /** another one for every text, so that it fades in */
  key: string;
}

/** What every box of the diagram has to know. */
interface Diagram {
  /** the box the play-through is at */
  at: ArchId | null;
  marks: Partial<Record<ArchId, ArchMark>>;
  picked: ArchId | null;
  /** hovered, or else picked */
  highlighted: ArchId | null;
  onPick: (id: ArchId) => void;
  onHover: (id: ArchId | null) => void;
  /** remembers where the icon of a box is */
  icon: (id: ArchId) => (element: HTMLElement | null) => void;
}

const DiagramContext = createContext<Diagram | null>(null);

function useDiagram(): Diagram {
  const diagram = use(DiagramContext);
  if (!diagram) throw new Error('Outside of the diagram');
  return diagram;
}

/** The architecture diagram of the board reader, with its "watch it work" play-through. */
export function NeuroArchitecture() {
  const { t } = useLang();
  const figure = useRef<HTMLElement>(null);
  const icons = useRef(new Map<ArchId, HTMLElement>());
  const play = usePlayThrough(figure);
  const [picked, setPicked] = useState<ArchId | null>(null);
  const [hovered, setHovered] = useState<ArchId | null>(null);
  const { step, isPlaying } = play;
  const at = step >= 0 ? PLAY[step].at : null;
  const { marks, results, tries } = useMemo(() => playState(step), [step]);
  const highlighted = hovered ?? picked;
  const panel = panelOf(isPlaying ? null : highlighted, marks, step);

  const diagram: Diagram = {
    ...{ at, marks, picked, highlighted },
    onPick(id) {
      play.pause();
      setPicked(picked === id ? null : id);
    },
    onHover: setHovered,
    icon: (id) => (element) => {
      if (element) icons.current.set(id, element);
      else icons.current.delete(id);
    },
  };

  return (
    <figure className="widget arch" ref={figure} aria-label={t('boardReader.architectureDiagramOfReadingBoard')}>
      <PlayBar play={play} onUse={() => setPicked(null)} tries={tries} results={results} />
      <p className="muted small arch-hint">{t('boardReader.pointAtOrTapBox')}</p>
      <DiagramContext value={diagram}>
        <BrowserLane />
        <LinkBox id="post" />
        <ServerLane />
        <LinkBox id="result" />
        <PersonLane />
      </DiagramContext>
      <Overlay figure={figure} icons={icons} at={at} mark={at ? PLAY[step].mark : undefined} panel={panel} />
      <figcaption className="muted small">{t('boardReader.numbersMatchStepsBelowWarm')}</figcaption>
    </figure>
  );
}

function panelOf(focus: ArchId | null, marks: Diagram['marks'], step: number): Panel | null {
  if (focus) {
    const { detail, code } = ARCH[focus];
    return { id: focus, text: detail, mark: marks[focus], code, key: `f-${focus}` };
  }
  if (step < 0) return null;
  const { at, say, mark } = PLAY[step];
  return { id: at, text: say, mark, key: `s-${step}` };
}

interface BarProps {
  play: ReturnType<typeof usePlayThrough>;
  /** any of the buttons was pressed */
  onUse: () => void;
  tries: number;
  results: readonly ('pass' | 'fail')[];
}

const TRIES = [1, 2, 3];

function PlayBar({ play, onUse, tries, results }: BarProps) {
  const { t } = useLang();
  const { step, isPlaying, isOver } = play;
  const press = (action: () => void) => () => {
    onUse();
    action();
  };
  const toggleName = () => {
    if (isPlaying) return t('boardReader.pause');
    if (isOver) return t('boardReader.watchAgain');
    return step < 0 ? t('boardReader.watchItWork') : t('boardReader.resume');
  };
  return (
    <div className="arch-bar">
      <button type="button" className="btn primary" onClick={press(play.toggle)}>
        <svg className="arch-btn-icon fill" viewBox="0 0 24 24" aria-hidden="true">
          {isPlaying ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l10.5-6.5z" />}
        </svg>
        {toggleName()}
      </button>
      <button type="button" className="btn" onClick={press(play.next)} disabled={isOver}>
        {t('boardReader.step')}
        <svg className="arch-btn-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 12h13M13 6l6 6-6 6" />
        </svg>
      </button>
      <button type="button" className="btn" onClick={press(play.reset)} disabled={step < 0}>
        {t('common.reset')}
      </button>
      <span className="arch-tries" aria-label={t('boardReader.tryOf3', { try: tries })}>
        {t('boardReader.try')}
        {TRIES.map((n) => (
          <i key={n} className={cx('arch-try', results[n - 1] ?? (tries === n && 'now'))} />
        ))}
      </span>
    </div>
  );
}

/** What a box and a box on a line have in common: it can be pointed at, tapped and reached by the ring. */
function useBox(id: ArchId) {
  const { at, marks, picked, highlighted, onPick, onHover, icon } = useDiagram();
  const mark = marks[id];
  return {
    mark,
    icon: icon(id),
    states: [mark && `m-${mark}`, at === id && 'is-active', highlighted === id && 'is-picked'],
    button: {
      type: 'button',
      'aria-pressed': picked === id,
      onClick: () => onPick(id),
      onPointerEnter: (event: { pointerType: string }) => {
        if (event.pointerType !== 'touch') onHover(id);
      },
      onPointerLeave: () => onHover(null),
    },
  } as const;
}

function Box({ id, look }: { id: ArchId; look?: 'col' | 'option' }) {
  const { t, num } = useLang();
  const { mark, icon, states, button } = useBox(id);
  const { n, tone, icon: name, title, sub } = ARCH[id];
  return (
    <button {...button} className={cx('anode', tone, look, ...states)}>
      <span className="anode-icon" ref={icon}>
        <ArchIcon name={name} />
      </span>
      <span className="anode-text">
        <span className="anode-title">
          {n !== undefined && <span className="anode-n">{num(n)}</span>}
          {t(title)}
        </span>
        <span className="anode-sub">{t(sub)}</span>
      </span>
      <span className="anode-mark" aria-hidden="true">
        {mark && MARK_GLYPH[mark]}
      </span>
    </button>
  );
}

/** What goes from one lane to the next. */
function LinkBox({ id }: { id: 'post' | 'result' }) {
  const { t } = useLang();
  const { icon, states, button } = useBox(id);
  return (
    <div className="arch-link">
      <button {...button} className={cx('anode link', ...states)}>
        <span className="anode-icon" ref={icon}>
          <ArchIcon name="send" />
        </span>
        <span className="anode-text">
          <span className={cx('anode-title', id === 'post' && 'mono')}>{t(ARCH[id].title)}</span>
          <span className="anode-sub">{t(ARCH[id].sub)}</span>
        </span>
      </button>
    </div>
  );
}

const Arrow = () => (
  <svg className="arch-arrow" viewBox="0 0 24 12" aria-hidden="true">
    <path d="M1 6h21M17 1.5l5 4.5-5 4.5" />
  </svg>
);

/** Everything that runs in one place. */
const Lane = ({ icon, head, children }: { icon: IconName; head: ReactNode; children: ReactNode }) => (
  <div className="arch-lane">
    <div className="arch-lane-head">
      <span className="lane-icon">
        <ArchIcon name={icon} />
      </span>
      {head}
    </div>
    {children}
  </div>
);

function BrowserLane() {
  const { t } = useLang();
  return (
    <Lane
      icon="browser"
      head={
        <>
          <b>{t('boardReader.browser')}</b>
          <code className="arch-tag">client/src/vision</code>
        </>
      }
    >
      <div className="arch-row">
        <Box id="picture" />
        <Arrow />
        <Box id="shrink" />
      </div>
    </Lane>
  );
}

function ServerLane() {
  const { t } = useLang();
  const { at } = useDiagram();
  return (
    <Lane
      icon="server"
      head={
        <>
          <b>{t('boardReader.server')}</b>
          <span>Express · Vercel</span>
          <code className="arch-tag">ai/neuro-symbolic</code>
          <span className="arch-tag key">
            <ArchIcon name="key" />
            {t('boardReader.apiKeyLivesOnlyHere')}
          </span>
        </>
      }
    >
      <div className="arch-server">
        <div className="arch-group neural">
          <div className="arch-group-head">
            {t('boardReader.neural')}
            {t('common.separator')}
            Google Gemini
          </div>
          <Box id="point" />
        </div>
        <Arrow />
        <div className="arch-group sym">
          <div className="arch-group-head">
            {t('boardReader.symbolic')}
            {t('common.separator')}
            TypeScript
          </div>
          <div className="arch-chain">
            <Box id="gate1" look="col" />
            <Arrow />
            <Box id="homography" look="col" />
            <Arrow />
            <Box id="gate2" look="col" />
            <Arrow />
            <Box id="gate3" look="col" />
          </div>
        </div>
      </div>
      <div className={cx('arch-back', at === 'feedback' && 'on')} aria-hidden="true" />
      <div className="arch-loop-row">
        <Box id="feedback" />
      </div>
    </Lane>
  );
}

function PersonLane() {
  const { t } = useLang();
  return (
    <Lane icon="browser" head={<b>{t('boardReader.browser')}</b>}>
      <div className="arch-row">
        <Box id="confirm" />
        <Arrow />
        <Box id="engine" />
        <Arrow />
        <Box id="move" />
      </div>
      <div className="arch-row arch-option-row">
        <Box id="reread" look="option" />
      </div>
    </Lane>
  );
}

interface OverlayProps {
  figure: { readonly current: HTMLElement | null };
  icons: { readonly current: ReadonlyMap<ArchId, HTMLElement> };
  /** the box the ring is on */
  at: ArchId | null;
  mark?: ArchMark;
  panel: Panel | null;
}

/** The ring of the play-through, and the bubble with the explanation. */
function Overlay({ figure, icons, at, mark, panel }: OverlayProps) {
  const { t, lang } = useLang();
  const ringRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const panelId = panel?.id;
  const panelKey = panel?.key;

  // It also runs when only the bubble's text changes (panelKey), since that changes its size.
  useLayoutEffect(() => {
    const [ring, bubble] = [ringRef.current, bubbleRef.current];
    if (!figure.current || !ring || !bubble) return;
    const overlay = new DiagramOverlay(figure.current);
    const icon = at && icons.current.get(at);
    const box = panelId && icons.current.get(panelId)?.closest('.anode');
    if (!icon) delete ring.dataset.placed;
    if (!box) delete bubble.dataset.placed;
    const place = () => {
      if (icon) overlay.placeRing(ring, icon);
      if (box) overlay.placeBubble(bubble, box);
    };
    placeAtOnce([...(icon ? [ring] : []), ...(box ? [bubble] : [])], place);
    const watch = new ResizeObserver(place);
    watch.observe(figure.current);
    return () => watch.disconnect();
  }, [figure, icons, at, panelId, panelKey, lang]);

  return (
    <>
      <div className={cx('arch-bubble', panel && 'on')} ref={bubbleRef} aria-hidden="true">
        {panel && <Bubble key={`${panel.key}-${lang}`} panel={panel} />}
      </div>
      <p className="sr-only" aria-live="polite">
        {panel && `${t(ARCH[panel.id].title)}: ${t(panel.text)}`}
      </p>
      <span className={cx('arch-ring', at && 'on', mark)} ref={ringRef} aria-hidden="true" />
    </>
  );
}

function Bubble({ panel: { id, text, mark, code } }: { panel: Panel }) {
  const { t, num } = useLang();
  const { n, tone, icon, title, where } = ARCH[id];
  return (
    <div className="arch-bubble-body">
      <div className="arch-bubble-head">
        <span className={cx('anode-icon small', tone)}>
          <ArchIcon name={icon} />
        </span>
        <b>
          {n !== undefined && `${num(n)}. `}
          {t(title)}
        </b>
        {mark && <span className={cx('arch-verdict', mark)}>{MARK_GLYPH[mark]}</span>}
        <span className="arch-where">{t(WHERE[where])}</span>
      </div>
      <p>{t(text)}</p>
      {code && <code className="arch-tag">{code}</code>}
    </div>
  );
}
