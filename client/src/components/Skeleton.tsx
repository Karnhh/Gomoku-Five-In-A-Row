// Skeleton screens: gray shapes in the place and size of content that is still on
// its way, with a soft sheen moving across them. The page keeps its final layout
// from the first frame, so nothing jumps when the real content arrives.
import type { CSSProperties } from 'react';

interface BoneProps {
  /** width and height take any CSS length; the default is a line of text */
  width?: number | string;
  height?: number | string;
  /** how round the corners are, in px */
  radius?: number;
  style?: CSSProperties;
}

/** The height of a line of text. */
const LINE_PX = 14;

/** One gray shape. */
const Bone = ({ width = '100%', height = LINE_PX, radius, style }: BoneProps) => (
  <span className="skeleton" aria-hidden="true" style={{ width, height, borderRadius: radius, ...style }} />
);

/** A title, two lines of text and a button. */
const CardSkeleton = ({ title, text }: { title: string; text: string }) => (
  <div className="card">
    <Bone width={title} height={20} />
    <Bone style={{ marginTop: 16 }} />
    <Bone width={text} style={{ marginTop: 10 }} />
    <Bone width={120} height={40} radius={10} style={{ marginTop: 20 }} />
  </div>
);

/** A page still loading: the tag, the title, the intro and two cards, as most pages begin. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <main className="page" aria-busy="true" aria-label={label}>
      <Bone width={90} height={12} />
      <Bone width="min(420px, 80%)" height={36} radius={10} style={{ marginTop: 14 }} />
      <Bone width="min(640px, 100%)" style={{ marginTop: 18 }} />
      <Bone width="min(520px, 85%)" style={{ marginTop: 10 }} />
      <div className="skeleton-cards">
        <CardSkeleton title="60%" text="80%" />
        <CardSkeleton title="55%" text="70%" />
      </div>
    </main>
  );
}

/**
 * A game screen still loading (an online room before the server answers): the board and the
 * side panel in their real places. `message` stays readable, e.g. "Entering the room…".
 */
export function PlaySkeleton({ message }: { message: string }) {
  return (
    <main className="page play-page" aria-busy="true">
      <div className="play-layout">
        <div className="play-board">
          <Bone width="100%" height="auto" radius={14} style={{ aspectRatio: '1 / 1' }} />
        </div>
        <aside className="play-side">
          {/* the room code row */}
          <Bone width={210} height={34} radius={10} />
          <div className="players">
            <Bone height={64} radius={14} />
            <Bone height={64} radius={14} />
          </div>
          <div className="status" role="status">
            {message}
          </div>
          <div className="play-actions">
            <Bone height={40} radius={10} />
            <Bone height={40} radius={10} />
          </div>
        </aside>
      </div>
    </main>
  );
}

/** The suggestion area of the advice panel while the engine works out its first answer. */
export function ResultSkeleton() {
  return (
    <div className="result-skeleton" aria-hidden="true">
      <div className="best-row">
        <div>
          <Bone width={150} height={12} />
          <Bone width={56} height={30} radius={8} style={{ marginTop: 8 }} />
        </div>
        <div>
          <Bone width={130} height={12} />
          <Bone width={64} height={30} radius={8} style={{ marginTop: 8 }} />
        </div>
      </div>
      <Bone width={220} height={44} radius={10} />
      <Bone width="75%" height={12} />
      <Bone height={38} radius={10} />
    </div>
  );
}
