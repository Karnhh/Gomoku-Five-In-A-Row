// ── Architecture of the board reader: what runs where ──────────────────────
//
// Boxes with icons and short names; the details open in a panel below when a
// box is hovered, tapped or reached by the play-through. A press elsewhere or
// Escape closes them. "Watch it work" sends a ring through the pipeline along
// the same three tries as the stand-in model (gate 2 fails, then gate 3, then
// everything passes).
//
// Smooth on 60, 120 Hz or faster screens: React only renders when the step
// changes (about once a second); the ring itself moves by a CSS transition of
// `transform`, and every other effect animates only `transform` or `opacity`,
// which the GPU runs at the screen's own rate. The play-through pauses when the
// diagram scrolls out of view, and reduced-motion settings turn the movement
// into jumps (see the prefers-reduced-motion rule in styles.css).

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useDismissal } from '../components/useDismissal.ts';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import { ArchIcon } from './ArchIcon.tsx';
import { ARCH, MARK_GLYPH, PLAY, WHERE, playState } from './boardReaderDiagram.ts';
import type { ArchId, ArchMark } from './boardReaderDiagram.ts';
import { DiagramContext } from './diagramContext.ts';
import type { Diagram } from './diagramContext.ts';
import { BrowserLane, LinkBox, PersonLane, ServerLane } from './DiagramLanes.tsx';
import { DiagramOverlay, placeAtOnce } from './placeOverDiagram.ts';
import { usePlayThrough } from './usePlayThrough.ts';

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
  // the explanation lies over other boxes, so it must not stay when the reader turns to something else
  useDismissal({
    isOpen: highlighted !== null,
    isInside: (part) => part.closest('.anode') !== null,
    close(byKey) {
      setPicked(null);
      if (byKey) setHovered(null);
    },
    press: 'pointerup',
  });

  const diagram: Diagram = {
    at,
    marks,
    picked,
    highlighted,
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

/** The text for the box in focus, or for the step of the play-through; null before both. */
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

/** The tries of the play-through. */
const TRIES = [1, 2, 3];

/** The buttons of the play-through, and how its tries have ended. */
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
        {TRIES.map((number) => (
          <i key={number} className={cx('arch-try', results[number - 1] ?? (tries === number && 'now'))} />
        ))}
      </span>
    </div>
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

/** The explanation of a box: its name, where it runs, and its source file. */
function Bubble({ panel: { id, text, mark, code } }: { panel: Panel }) {
  const { t, num } = useLang();
  const { number, tone, icon, title, where } = ARCH[id];
  return (
    <div className="arch-bubble-body">
      <div className="arch-bubble-head">
        <span className={cx('anode-icon small', tone)}>
          <ArchIcon name={icon} />
        </span>
        <b>
          {number !== undefined && `${num(number)}. `}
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
