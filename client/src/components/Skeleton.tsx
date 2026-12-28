// Skeleton screens: gray shapes in the place and size of content that is still on
// its way, with a soft sheen moving across them. The page keeps its final layout
// from the first frame, so nothing jumps when the real content arrives.
import type { CSSProperties } from 'react';

interface BoneProps {
  /** width and height take any CSS length; the default is a line of text */
  w?: number | string;
  h?: number | string;
  /** how round the corners are */
  r?: number;
  style?: CSSProperties;
}

/** One gray shape. */
const Bone = ({ w = '100%', h = 14, r, style }: BoneProps) => (
  <span className="skeleton" aria-hidden="true" style={{ width: w, height: h, borderRadius: r, ...style }} />
);

/** A title, two lines of text and a button. */
const CardSkeleton = ({ title, text }: { title: string; text: string }) => (
  <div className="card">
    <Bone w={title} h={20} />
    <Bone style={{ marginTop: 16 }} />
    <Bone w={text} style={{ marginTop: 10 }} />
    <Bone w={120} h={40} r={10} style={{ marginTop: 20 }} />
  </div>
);

/** A page still loading: the tag, the title, the intro and two cards, as most pages begin. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <main className="page" aria-busy="true" aria-label={label}>
      <Bone w={90} h={12} />
      <Bone w="min(420px, 80%)" h={36} r={10} style={{ marginTop: 14 }} />
      <Bone w="min(640px, 100%)" style={{ marginTop: 18 }} />
      <Bone w="min(520px, 85%)" style={{ marginTop: 10 }} />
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
          <Bone w="100%" h="auto" r={14} style={{ aspectRatio: '1 / 1' }} />
        </div>
        <aside className="play-side">
          {/* the room code row */}
          <Bone w={210} h={34} r={10} />
          <div className="players">
            <Bone h={64} r={14} />
            <Bone h={64} r={14} />
          </div>
          <div className="status" role="status">
            {message}
          </div>
          <div className="play-actions">
            <Bone h={40} r={10} />
            <Bone h={40} r={10} />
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
          <Bone w={150} h={12} />
          <Bone w={56} h={30} r={8} style={{ marginTop: 8 }} />
        </div>
        <div>
          <Bone w={130} h={12} />
          <Bone w={64} h={30} r={8} style={{ marginTop: 8 }} />
        </div>
      </div>
      <Bone w={220} h={44} r={10} />
      <Bone w="75%" h={12} />
      <Bone h={38} r={10} />
    </div>
  );
}
