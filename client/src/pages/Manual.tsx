// The user manual (/manual): how to use each page and what online games record (#privacy).
import { Contents } from '../components/Studio.tsx';
import { useLang } from '../i18n/index.tsx';
import { HelpSearch } from '../manual/HelpSearch.tsx';
import {
  AnalyzeHelp,
  GameModes,
  GettingAround,
  OtherPages,
  Privacy,
  Questions,
  Rules,
  Scores,
  TreeHelp,
} from '../manual/ManualSections.tsx';

/** The user manual. */
export default function Manual() {
  const { t } = useLang();
  const toc: [string, string][] = [
    ['nav', t('manual.gettingAround')],
    ['rules', t('manual.rules')],
    ['play', t('manual.gameModes')],
    ['next', t('manual.analyze')],
    ['score', t('manual.readingScore')],
    ['tree', t('manual.gameTree')],
    ['other', t('manual.otherPages')],
    ['privacy', t('manual.whatSiteRecords')],
    ['faq', t('manual.faq')],
  ];
  return (
    <main className="page manual-page">
      <h1>{t('manual.helpCenter')}</h1>
      <HelpSearch items={toc} />
      <Contents items={toc} />
      <GettingAround />
      <Rules />
      <GameModes />
      <AnalyzeHelp />
      <Scores />
      <TreeHelp />
      <OtherPages />
      <Privacy />
      <Questions />
    </main>
  );
}
