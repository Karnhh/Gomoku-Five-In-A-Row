// The analysis page (/analyze): set up or import a position, and see the engine's
// suggestions, heatmap and the top of its game tree. A position can come in the URL
// (?b=H8.I9&w=G8&t=1), which is how the pattern library opens its examples.
import { useSearchParams } from 'react-router-dom';
import { positionInLink } from '../analysis/position.ts';
import { SidePanel } from '../analysis/SidePanel.tsx';
import { useAnalysis } from '../analysis/useAnalysis.ts';
import { Workspace } from '../analysis/Workspace.tsx';
import { useLang } from '../i18n/index.tsx';

/** The analysis page. It starts from an empty board, unless a position was passed in the link. */
export default function Analyze() {
  const { t } = useLang();
  const [params] = useSearchParams();
  const analysis = useAnalysis(() => positionInLink(params));
  const { suspects } = analysis.position;
  return (
    <main className="page analyze-page">
      <h1>{t('analyze.analyzeBoard')}</h1>
      {suspects.length > 0 && (
        <div className="callout small">
          {t('analyze.thisBoardCameFromPicture', { points: suspects.length })}
          <button className="btn sm" onClick={analysis.markAllChecked}>
            {t('analyze.allChecked')}
          </button>
        </div>
      )}
      <div className="analyze-layout">
        <Workspace analysis={analysis} />
        <SidePanel analysis={analysis} />
      </div>
    </main>
  );
}
