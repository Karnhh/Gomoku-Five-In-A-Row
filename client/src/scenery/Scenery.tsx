// The drawings behind the home page. The styles beside this file (scenery.css and others) give them their shape.
import { memo } from 'react';
import type { ReactNode } from 'react';
import type { Choice, Festival } from './calendar.ts';

/** So many small pieces, which the styles spread and move. */
function Particles({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => <i key={i} />);
}

/** The two festivals of the river share a scene. */
function River({ children }: { children: ReactNode }) {
  return (
    <div className="river-scene" aria-hidden="true">
      <div className="river-sun" />
      <div className="river-bank" />
      <div className="river-water" />
      {children}
    </div>
  );
}

/** The festivals that replace the whole scenery. */
const RIVERS: Partial<Record<Festival, ReactNode>> = {
  songkran: (
    <River>
      <div className="water-bowl" />
      <div className="golden-shower">
        <Particles count={5} />
      </div>
      <div className="splash">
        <Particles count={6} />
      </div>
    </River>
  ),
  'loy-krathong': (
    <River>
      <div className="river-floats">
        <Particles count={5} />
      </div>
    </River>
  ),
};

/** What the other festivals add to their season. */
const DECORATIONS: Partial<Record<Festival, ReactNode>> = {
  valentine: (
    <div className="festival-art" aria-hidden="true">
      <div className="bouquet" />
      <div className="paper-hearts">
        <Particles count={5} />
      </div>
    </div>
  ),
  'new-year': (
    <div className="bursts" aria-hidden="true">
      <Particles count={3} />
    </div>
  ),
  halloween: (
    <div className="festival-art" aria-hidden="true">
      <div className="mist" />
      <div className="pumpkins" />
      <div className="bats">
        <Particles count={3} />
      </div>
    </div>
  ),
  christmas: (
    <div className="festival-art" aria-hidden="true">
      <div className="fir" />
      <div className="garland" />
    </div>
  ),
  tanabata: (
    <div className="festival-art" aria-hidden="true">
      <div className="star-river" />
      <div className="wishes">
        <Particles count={3} />
      </div>
    </div>
  ),
  'chinese-new-year': (
    <div className="festival-art" aria-hidden="true">
      <div className="red-lanterns">
        <Particles count={3} />
      </div>
      <div className="cloud-scroll" />
    </div>
  ),
};

/** Lanterns, a wind chime and fireflies. */
const SummerNight = () => (
  <div className="night" aria-hidden="true">
    <div className="glow far" />
    <div className="glow near" />
    <div className="lantern near" />
    <div className="lantern far" />
    <Particles count={12} />
  </div>
);

/** How many pieces fall. */
const SNOWFLAKES = 18;
const SNOWFLAKES_AT_FESTIVALS = 14;
const LEAVES = 8;

interface Props {
  season: Choice;
  festival?: Festival;
}

/** The drawings of a season, of a festival, or of both. */
function SceneryOf({ season, festival }: Props) {
  if (season === 'minimal') return null;
  const river = festival && RIVERS[festival];
  if (river) return river;
  /** the season on its own, without a festival */
  const only = festival ? null : season;
  const hasSnow = season === 'winter' && festival !== 'chinese-new-year';
  return (
    <>
      <div className="scenery" aria-hidden="true" />
      <div className="spring" aria-hidden="true">
        {(only !== null || festival === 'halloween') && <div className="twig" />}
        {hasSnow && <Particles count={festival ? SNOWFLAKES_AT_FESTIVALS : SNOWFLAKES} />}
        {(only === 'spring' || only === 'autumn') && <Particles count={LEAVES} />}
        {only === 'summer' && <div className="furin" />}
        {only === 'autumn' && <div className="susuki" />}
      </div>
      {only === 'summer' && <SummerNight />}
      {festival && DECORATIONS[festival]}
    </>
  );
}

/** Drawn again only for another season or festival, not with every page. */
export const Scenery = memo(SceneryOf);
