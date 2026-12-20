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

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useLang } from '../i18n.tsx';
import { ARCH, PLAY, WHERE, playState } from './boardReaderDiagram.ts';
import type { ArchId, ArchMark, IconName, TH_EN } from './boardReaderDiagram.ts';

const ICON: Record<IconName, ReactNode> = {
  picture: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-5 3 3 3-3 5 5" />
    </>
  ),
  shrink: <path d="M4 14h6v6M20 10h-6V4M10 14l-6 6M14 10l6-6" />,
  send: <path d="M12 4v15M6.5 13.5 12 19l5.5-5.5" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  braces: (
    <path d="M9 4H8a2 2 0 0 0-2 2v3.5A2.5 2.5 0 0 1 3.5 12 2.5 2.5 0 0 1 6 14.5V18a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3.5a2.5 2.5 0 0 0 2.5 2.5 2.5 2.5 0 0 0-2.5 2.5V18a2 2 0 0 1-2 2h-1" />
  ),
  grid: (
    <>
      <path d="M7 5h10l4 14H3L7 5Z" />
      <path d="M5 12h14M10.3 5 9 19M13.7 5 15 19" />
    </>
  ),
  target: (
    <>
      <path d="M3 8h18M3 16h18M8 3v18M16 3v18" opacity="0.4" />
      <circle cx="16" cy="16" r="3.2" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M8 20h8M5 7h14" />
      <path d="m5 7-3 6a3 3 0 0 0 6 0L5 7ZM19 7l-3 6a3 3 0 0 0 6 0l-3-6Z" />
    </>
  ),
  loop: (
    <>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v5h-5" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  tree: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5.5" cy="18" r="2" />
      <circle cx="12" cy="18" r="2" />
      <circle cx="18.5" cy="18" r="2" />
      <path d="M12 7v9M11 8.7 6.5 16M13 8.7l4.5 7.3" />
    </>
  ),
  star: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m12 7.8 1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4L12 7.8Z" />
    </>
  ),
  crop: (
    <>
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M2 6h14a2 2 0 0 1 2 2v14" />
    </>
  ),
  browser: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9h18M6.5 6.5h.01M9 6.5h.01" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="3.5" width="16" height="7" rx="2" />
      <rect x="4" y="13.5" width="16" height="7" rx="2" />
      <path d="M8 7h.01M8 17h.01" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M17 6l2 2M15 8l2 2" />
    </>
  ),
};

/** One of the line icons above, at the size of its container. */
function Icon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICON[name]}
    </svg>
  );
}

const MARK_GLYPH: Record<ArchMark, string> = { pass: '✓', fail: '✕', warn: '!' };

/** The architecture diagram of the board reader, with its "watch it work" play-through. */
export function NeuroArchitecture() {
  const { t, lang } = useLang();
  const tt = (x: TH_EN) => t(x[0], x[1]);
  const last = PLAY.length - 1;
  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [picked, setPicked] = useState<ArchId | null>(null);
  const [hover, setHover] = useState<ArchId | null>(null);
  const figRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const spots = useRef(new Map<ArchId, HTMLElement>());
  const spot = (id: ArchId) => (el: HTMLElement | null) => {
    if (el) spots.current.set(id, el);
    else spots.current.delete(id);
  };

  // one step about every 1.3 s; the timer is the only thing that re-renders during play
  useEffect(() => {
    if (!playing) return;
    if (step >= last) {
      setPlaying(false);
      return;
    }
    const id = window.setTimeout(() => setStep((s) => Math.min(s + 1, last)), step < 0 ? 30 : (PLAY[step].ms ?? 1300));
    return () => window.clearTimeout(id);
  }, [playing, step, last]);

  // stop when the diagram leaves the screen
  useEffect(() => {
    const fig = figRef.current;
    if (!playing || !fig || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setPlaying(false);
    });
    io.observe(fig);
    return () => io.disconnect();
  }, [playing]);

  const at = step >= 0 ? PLAY[step].at : null;
  const { marks, results, tries } = useMemo(() => playState(step), [step]);
  const focus = playing ? null : (hover ?? picked);
  const panel = focus
    ? { id: focus, text: ARCH[focus].detail, mark: marks[focus], key: `f-${focus}` }
    : at
      ? { id: at, text: PLAY[step].say, mark: PLAY[step].mark, key: `s-${step}` }
      : null;
  const panelId = panel?.id ?? null;
  const panelKey = panel?.key ?? null;

  // Place the ring on the current box and the bubble next to the box it talks about.
  // One transform each per change, animated by the GPU; nothing runs per frame here.
  // It also runs when only the bubble's text changes (panelKey), since that changes its size.
  useLayoutEffect(() => {
    const fig = figRef.current;
    const ring = ringRef.current;
    const bubble = bubbleRef.current;
    if (!fig || !ring || !bubble) return;
    if (!at) delete ring.dataset.placed;
    if (!panelId) delete bubble.dataset.placed;
    const place = () => {
      // positions are measured from inside the diagram's border, where absolute children start
      const f = fig.getBoundingClientRect();
      const ox = f.left + fig.clientLeft;
      const oy = f.top + fig.clientTop;
      const fw = fig.clientWidth;
      const fh = fig.clientHeight;
      const ringAt = at && spots.current.get(at);
      if (ringAt) {
        // the ring is drawn 46 px wide and scaled to sit 4 px outside the icon it marks,
        // inside the box's own padding, so it never covers the box's text
        const r = ringAt.getBoundingClientRect();
        ring.dataset.round = ringAt.closest('.link, .loop') ? '1' : '';
        ring.style.transform = `translate3d(${r.left - ox + r.width / 2}px, ${r.top - oy + r.height / 2}px, 0) scale(${(r.width + 8) / 46})`;
      }
      const boxEl = panelId && spots.current.get(panelId)?.closest('.anode');
      if (boxEl) {
        const r = boxEl.getBoundingClientRect();
        const w = bubble.offsetWidth;
        const h = bubble.offsetHeight;
        const cx = r.left - ox + r.width / 2;
        const x = Math.max(8, Math.min(cx - w / 2, fw - w - 8));
        const below = r.bottom - oy + 12;
        const side = below + h <= fh ? 'below' : 'above';
        const y = side === 'below' ? below : r.top - oy - h - 12;
        bubble.dataset.side = side;
        bubble.style.setProperty('--tip', `${Math.max(16, Math.min(cx - x, w - 16))}px`);
        bubble.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    };
    // first appearance: put it in place without flying in from the corner
    const fresh = [ring, bubble].filter((el) => (el === ring ? at : panelId) && !el.dataset.placed);
    for (const el of fresh) el.style.transition = 'none';
    place();
    for (const el of fresh) {
      void el.offsetWidth;
      el.style.transition = '';
      el.dataset.placed = '1';
    }
    const ro = new ResizeObserver(place);
    ro.observe(fig);
    return () => ro.disconnect();
  }, [at, panelId, panelKey, lang]);

  const pick = (id: ArchId) => {
    setPlaying(false);
    setPicked(picked === id ? null : id);
  };
  const hoverProps = (id: ArchId) => ({
    onPointerEnter: (e: { pointerType: string }) => {
      if (e.pointerType !== 'touch') setHover(id);
    },
    onPointerLeave: () => setHover(null),
  });
  const cls = (id: ArchId) =>
    [marks[id] && `m-${marks[id]}`, at === id && 'is-active', (hover ?? picked) === id && 'is-picked']
      .filter(Boolean)
      .join(' ');

  const box = (id: ArchId, extra = '') => {
    const a = ARCH[id];
    const m = marks[id];
    return (
      <button
        type="button"
        className={`anode ${a.tone} ${extra} ${cls(id)}`}
        aria-pressed={picked === id}
        onClick={() => pick(id)}
        {...hoverProps(id)}
      >
        <span className="anode-icon" ref={spot(id)}>
          <Icon name={a.icon} />
        </span>
        <span className="anode-text">
          <span className="anode-title">
            {a.n !== undefined && <span className="anode-n">{a.n}</span>}
            {tt(a.title)}
          </span>
          <span className="anode-sub">{tt(a.sub)}</span>
        </span>
        <span className="anode-mark" aria-hidden="true">
          {m ? MARK_GLYPH[m] : ''}
        </span>
      </button>
    );
  };
  const link = (id: 'post' | 'result') => (
    <div className="arch-link">
      <button
        type="button"
        className={`anode link ${cls(id)}`}
        aria-pressed={picked === id}
        onClick={() => pick(id)}
        {...hoverProps(id)}
      >
        <span className="anode-icon" ref={spot(id)}>
          <Icon name="send" />
        </span>
        <span className="anode-text">
          <span className={`anode-title${id === 'post' ? ' mono' : ''}`}>{tt(ARCH[id].title)}</span>
          <span className="anode-sub">{tt(ARCH[id].sub)}</span>
        </span>
      </button>
    </div>
  );
  const arrow = (
    <svg className="arch-arrow" viewBox="0 0 24 12" aria-hidden="true">
      <path d="M1 6h21M17 1.5l5 4.5-5 4.5" />
    </svg>
  );

  const toggle = () => {
    setPicked(null);
    if (step >= last) {
      setStep(-1);
      setPlaying(true);
    } else setPlaying(!playing);
  };

  return (
    <figure
      className="widget arch"
      ref={figRef}
      aria-label={t('แผนภาพสถาปัตยกรรมของการอ่านกระดานจากรูป', 'Architecture diagram of reading a board from a picture')}
    >
      <div className="arch-bar">
        <button type="button" className="btn primary" onClick={toggle}>
          <svg className="arch-btn-icon fill" viewBox="0 0 24 24" aria-hidden="true">
            {playing ? <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /> : <path d="M8 5.5v13l10.5-6.5z" />}
          </svg>
          {playing
            ? t('หยุด', 'Pause')
            : step >= last
              ? t('ดูอีกครั้ง', 'Watch again')
              : step >= 0
                ? t('เล่นต่อ', 'Resume')
                : t('ดูการทำงาน', 'Watch it work')}
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPlaying(false);
            setPicked(null);
            setStep((s) => Math.min(s + 1, last));
          }}
          disabled={step >= last}
        >
          {t('ทีละขั้น', 'Step')}
          <svg className="arch-btn-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M5 12h13M13 6l6 6-6 6" />
          </svg>
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            setPlaying(false);
            setPicked(null);
            setStep(-1);
          }}
          disabled={step < 0}
        >
          {t('เริ่มใหม่', 'Reset')}
        </button>
        <span
          className="arch-tries"
          aria-label={t(`ลองครั้งที่ ${Math.max(tries, 0)} จาก 3`, `Try ${Math.max(tries, 0)} of 3`)}
        >
          {t('ครั้งที่', 'Try')}
          {[1, 2, 3].map((k) => (
            <i key={k} className={`arch-try ${results[k - 1] ?? (tries === k ? 'now' : '')}`} />
          ))}
        </span>
      </div>
      <p className="muted small arch-hint">
        {t(
          'วางเมาส์หรือแตะกล่องเพื่อดูรายละเอียด หรือกด "ดูการทำงาน" เพื่อดูรูปหนึ่งรูปเดินผ่านระบบ ตามการลอง 3 ครั้งแบบเดียวกับเดโมด้านล่าง',
          'Point at or tap a box for its details, or press "Watch it work" to follow one picture through the system, over the same 3 tries as the demo below.',
        )}
      </p>

      <div className="arch-lane">
        <div className="arch-lane-head">
          <span className="lane-icon">
            <Icon name="browser" />
          </span>
          <b>{t('เบราว์เซอร์', 'Browser')}</b>
          <code className="arch-tag">client/src/vision</code>
        </div>
        <div className="arch-row">
          {box('picture')}
          {arrow}
          {box('shrink')}
        </div>
      </div>

      {link('post')}

      <div className="arch-lane">
        <div className="arch-lane-head">
          <span className="lane-icon">
            <Icon name="server" />
          </span>
          <b>{t('เซิร์ฟเวอร์', 'Server')}</b>
          <span>Express · Vercel</span>
          <code className="arch-tag">ai/neuro-symbolic</code>
          <span className="arch-tag key">
            <Icon name="key" />
            {t('API key อยู่ที่นี่ที่เดียว', 'the API key lives only here')}
          </span>
        </div>
        <div className="arch-server">
          <div className="arch-group neural">
            <div className="arch-group-head">Neural · Google Gemini</div>
            {box('point')}
          </div>
          {arrow}
          <div className="arch-group sym">
            <div className="arch-group-head">Symbolic · TypeScript</div>
            <div className="arch-chain">
              {box('gate1', 'col')}
              {arrow}
              {box('homography', 'col')}
              {arrow}
              {box('gate2', 'col')}
              {arrow}
              {box('gate3', 'col')}
            </div>
          </div>
        </div>
        <div className={`arch-back${at === 'feedback' ? ' on' : ''}`} aria-hidden="true" />
        <div className="arch-loop-row">{box('feedback')}</div>
      </div>

      {link('result')}

      <div className="arch-lane">
        <div className="arch-lane-head">
          <span className="lane-icon">
            <Icon name="browser" />
          </span>
          <b>{t('เบราว์เซอร์', 'Browser')}</b>
        </div>
        <div className="arch-row">
          {box('confirm')}
          {arrow}
          {box('engine')}
          {arrow}
          {box('move')}
        </div>
        <div className="arch-row arch-option-row">{box('reread', 'option')}</div>
      </div>

      <div className={`arch-bubble${panel ? ' on' : ''}`} ref={bubbleRef} aria-hidden="true">
        {panel && (
          <div className="arch-bubble-body" key={`${panel.key}-${lang}`}>
            <div className="arch-bubble-head">
              <span className={`anode-icon small ${ARCH[panel.id].tone}`}>
                <Icon name={ARCH[panel.id].icon} />
              </span>
              <b>
                {ARCH[panel.id].n !== undefined && `${ARCH[panel.id].n}. `}
                {tt(ARCH[panel.id].title)}
              </b>
              {panel.mark && <span className={`arch-verdict ${panel.mark}`}>{MARK_GLYPH[panel.mark]}</span>}
              <span className="arch-where">{tt(WHERE[ARCH[panel.id].where])}</span>
            </div>
            <p>{tt(panel.text)}</p>
            {focus && ARCH[focus].code && <code className="arch-tag">{ARCH[focus].code}</code>}
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">
        {panel ? `${tt(ARCH[panel.id].title)}: ${tt(panel.text)}` : ''}
      </p>

      <span
        className={`arch-ring${at ? ' on' : ''}${at && PLAY[step].mark ? ` ${PLAY[step].mark}` : ''}`}
        ref={ringRef}
        aria-hidden="true"
      />

      <figcaption className="muted small">
        {t(
          'ตัวเลขตรงกับขั้นตอนด้านล่าง สีแดงอ่อนคือส่วน neural ซึ่งเป็นส่วนเดียวที่ไม่มีอะไรรับประกันว่าถูก ทุกคำตอบจากส่วนนี้จึงต้องผ่านส่วน symbolic สีเขียวอมฟ้าก่อนถึงมือคน',
          'Numbers match the steps below. The warm red tone marks the neural part, the only one with no guarantee of being right, so every answer from it must pass the teal symbolic part before a person sees it.',
        )}
      </figcaption>
    </figure>
  );
}
