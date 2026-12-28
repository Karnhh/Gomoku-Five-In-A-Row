// The boxes of the board reader's diagram, in three lanes: the browser, the server and the person.
import type { ReactNode } from 'react';
import { cx } from '../cx.ts';
import { useLang } from '../i18n/index.tsx';
import { ArchIcon } from './ArchIcon.tsx';
import { ARCH, MARK_GLYPH } from './boardReaderDiagram.ts';
import type { ArchId, IconName } from './boardReaderDiagram.ts';
import { useDiagram } from './diagramContext.ts';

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
export function LinkBox({ id }: { id: 'post' | 'result' }) {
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

export function BrowserLane() {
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

export function ServerLane() {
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

export function PersonLane() {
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
