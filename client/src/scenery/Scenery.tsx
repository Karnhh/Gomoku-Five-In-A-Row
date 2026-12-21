import { memo } from 'react';
import { type Choice, type Festival } from './calendar.ts';

function Particles({ count }: { count: number }) {
  return Array.from({ length: count }, (_, i) => <i key={i} />);
}

function River({ songkran }: { songkran: boolean }) {
  return (
    <div className="river-scene" aria-hidden="true">
      <div className="river-sun" />
      <div className="river-bank" />
      <div className="river-water" />
      {songkran ? (
        <div className="water-bowl" />
      ) : (
        <div className="river-floats">
          <Particles count={5} />
        </div>
      )}
      {songkran && (
        <>
          <div className="golden-shower">
            <Particles count={5} />
          </div>
          <div className="splash">
            <Particles count={6} />
          </div>
        </>
      )}
    </div>
  );
}

function FestivalArt({ festival }: { festival: Festival }) {
  switch (festival) {
    case 'valentine':
      return (
        <div className="festival-art" aria-hidden="true">
          <div className="bouquet" />
          <div className="paper-hearts">
            <Particles count={5} />
          </div>
        </div>
      );
    case 'new-year':
      return (
        <div className="bursts" aria-hidden="true">
          <Particles count={3} />
        </div>
      );
    case 'halloween':
      return (
        <div className="festival-art" aria-hidden="true">
          <div className="mist" />
          <div className="pumpkins" />
          <div className="bats">
            <Particles count={3} />
          </div>
        </div>
      );
    case 'christmas':
      return (
        <div className="festival-art" aria-hidden="true">
          <div className="fir" />
          <div className="garland" />
        </div>
      );
    case 'tanabata':
      return (
        <div className="festival-art" aria-hidden="true">
          <div className="star-river" />
          <div className="wishes">
            <Particles count={3} />
          </div>
        </div>
      );
    case 'chinese-new-year':
      return (
        <div className="festival-art" aria-hidden="true">
          <div className="red-lanterns">
            <Particles count={3} />
          </div>
          <div className="cloud-scroll" />
        </div>
      );
    default:
      return null;
  }
}

export const Scenery = memo(function Scenery({ season, festival }: { season: Choice; festival?: Festival }) {
  if (season === 'minimal') return null;
  if (festival === 'loy-krathong' || festival === 'songkran') return <River songkran={festival === 'songkran'} />;
  const summer = !festival && season === 'summer';
  const winter = season === 'winter' && festival !== 'chinese-new-year';
  const leaves = !festival && (season === 'spring' || season === 'autumn');
  return (
    <>
      <div className="scenery" aria-hidden="true" />
      <div className="spring" aria-hidden="true">
        {(!festival || festival === 'halloween') && <div className="twig" />}
        {winter && <Particles count={festival ? 14 : 18} />}
        {leaves && <Particles count={8} />}
        {summer && <div className="furin" />}
        {!festival && season === 'autumn' && <div className="susuki" />}
      </div>
      {summer && (
        <div className="night" aria-hidden="true">
          <div className="glow far" />
          <div className="glow near" />
          <div className="lantern near" />
          <div className="lantern far" />
          <Particles count={12} />
        </div>
      )}
      {festival && <FestivalArt festival={festival} />}
    </>
  );
});
