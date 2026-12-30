// The sources page (/references): books, papers and software the site is built on.
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from '../components/ExternalLink.tsx';
import { sup } from '../components/Sup.tsx';
import { useLang } from '../i18n/index.tsx';
import { languageFor } from '../i18n/languages.ts';
import openFonts from '../i18n/open-fonts/fonts.json';
import { useLanguageNames } from '../i18n/useLanguageNames.ts';
import { LOOKED_UP } from '../references/wordSources.ts';

/** The list of sources. */
export default function References() {
  const { t } = useLang();
  return (
    <main className="page refs-page">
      <span className="tag">{t('common.references')}</span>
      <h1>{t('references.sources')}</h1>
      <p className="muted intro">{t('references.coreTheoryComesFromTextbook')}</p>
      <PrimarySources />
      <OwnWork />
      <FontsAndSoftware />

      <div className="callout note">{t('references.thisSiteIsNotAffiliated')}</div>

      <div className="hero-actions">
        <Link to="/theory" className="btn">
          {t('references.backToTheory')}
        </Link>
      </div>
    </main>
  );
}

/** A source, and what it is a source for. It keeps the direction of its own title, so its full stop stays at its end. */
const Reference = ({ note, children }: { note: ReactNode; children: ReactNode }) => (
  <li>
    <p className="cite">
      <bdi>{children}</bdi>
    </p>
    <p className="muted small">{note}</p>
  </li>
);

/** Books, course materials and papers. */
const PrimarySources = () => (
  <section className="refs-block">
    <Textbooks />
    <CourseMaterials />
    <NeuroSymbolicPapers />
    <FiveInRowPapers />
  </section>
);

/** What the theory pages follow. */
function Textbooks() {
  const { t, rich } = useLang();
  return (
    <>
      <h2>{t('references.primarySources')}</h2>
      <ol className="refs-list">
        <Reference note={sup(t('references.sourceForKindOfGame'))}>
          Russell, S. <i>Game playing</i> (Chapter 6) [Lecture slides].{' '}
          {rich('references.slidesAccompanying', { book: <i>Artificial Intelligence: A Modern Approach</i> })}{' '}
          <ExternalLink to="http://aima.eecs.berkeley.edu/slides-pdf/">aima.eecs.berkeley.edu/slides-pdf</ExternalLink>
        </Reference>
        <Reference note={t('references.editionSlidesAboveFollowSo')}>
          Russell, S., &amp; Norvig, P. (2003). <i>Artificial Intelligence: A Modern Approach</i> (2nd ed.), Chapter 6.
          Prentice Hall.
        </Reference>
        <Reference
          note={rich('references.currentEditionOneShownOn', {
            site: <ExternalLink to="https://aima.cs.berkeley.edu/">aima.cs.berkeley.edu</ExternalLink>,
          })}
        >
          Russell, S., &amp; Norvig, P. (2020). <i>Artificial Intelligence: A Modern Approach</i> (4th ed.), Chapter 5:
          Adversarial Search and Games. Pearson.
        </Reference>
      </ol>
    </>
  );
}

/** What the course gave. */
function CourseMaterials() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('references.courseMaterials')}</h3>
      <ol className="refs-list" start={4}>
        <Reference note={t('references.setsProjectsScopeTopics4')}>
          Sinthupinyo, S. (2026). <i>2110477 Artificial Intelligence (1/2026)</i> [Course website]. Chulalongkorn
          University.{' '}
          <ExternalLink to="https://sites.google.com/view/ssukree/courses/2110477-artificial-intelligence-12026">
            {t('references.coursePage')}
          </ExternalLink>
        </Reference>
        <Reference note={t('references.sourceForStructureOfBoard')}>
          <i>{t('references.neuroSymbolicAiLabLlm')}</i> [Colab notebook]. 2110477 Artificial Intelligence (1/2026),
          Chulalongkorn University.
        </Reference>
      </ol>
    </>
  );
}

/** What the reading of pictures is built on. */
function NeuroSymbolicPapers() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('references.neuroSymbolicAi')}</h3>
      <ol className="refs-list" start={6}>
        <Reference note={t('references.ideaBehindReadingBoardFrom')}>
          Pan, L., Albalak, A., Wang, X., &amp; Wang, W. Y. (2023). Logic-LM: Empowering Large Language Models with
          Symbolic Solvers for Faithful Logical Reasoning. <i>Findings of EMNLP 2023</i>.
        </Reference>
        <Reference note={t('references.sourceForComputingHomographyFrom')}>
          Hartley, R., &amp; Zisserman, A. (2004). <i>Multiple View Geometry in Computer Vision</i> (2nd ed.), Chapter
          4. Cambridge University Press.
        </Reference>
      </ol>
    </>
  );
}

/** What is known about the game itself. */
function FiveInRowPapers() {
  const { t } = useLang();
  return (
    <>
      <h3>{t('references.furtherReadingOnFiveIn')}</h3>
      <ol className="refs-list" start={8}>
        <Reference note={t('references.sourceForStatementThatFirst')}>
          Allis, L. V., van den Herik, H. J., &amp; Huntjens, M. P. H. (1996). Go-Moku solved by new search techniques.{' '}
          <i>Computational Intelligence, 12</i>(1), 7–23.
        </Reference>
        <Reference note={sup(t('references.sourceForGameTreeSize'))}>
          Allis, L. V. (1994). <i>Searching for Solutions in Games and Artificial Intelligence</i> [PhD thesis].
          University of Limburg.
        </Reference>
      </ol>
    </>
  );
}

/** What was made for this site, and where its words were looked up. */
function OwnWork() {
  const { t, rich } = useLang();
  return (
    <section className="refs-block">
      <h2>{t('references.originalToThisSite')}</h2>
      <ul className="t-list">
        <li>{t('references.allExplanationsWereRewrittenIn')}</li>
        <li>{t('references.lineOfFiveCountingEvaluation')}</li>
        <li>{t('references.candidateLimitingWithin2Steps')}</li>
        <li>{sup(t('references.estimateOfTimeNeededTo'))}</li>
        <li>{t('references.neuroSymbolicBoardReadingPrompt')}</li>
        <li>{t('references.boardReadingResultsInSection')}</li>
        <li>{t('references.boardDiagramsPatternExamplesAnd')}</li>
        <li>{t('references.figureOf572LinesIs')}</li>
        <li>
          {rich('references.wordsInHieroglyphs', {
            dictionary: (
              <ExternalLink to="https://en.wiktionary.org/wiki/Category:Egyptian_lemmas">Wiktionary</ExternalLink>
            ),
          })}
        </li>
        <li>
          {rich('references.lettersOfLaiSueThai', {
            source: (
              <ExternalLink to="https://th.wikisource.org/wiki/ประชุมจารึกสยาม/ภาคที่_1/หลักที่_1">Wikisource</ExternalLink>
            ),
          })}
        </li>
        <WordSources />
      </ul>
    </section>
  );
}

/** The languages whose words were looked up, each with its sources. */
function WordSources() {
  const { rich, lang } = useLang();
  const names = useLanguageNames();
  /** A language in the words of the page. On its own page that is its own name, which nobody has to translate. */
  const nameOf = (code: string, latin: string) =>
    code.split('-')[0] === lang.split('-')[0] ? languageFor(lang).name : (names.of(code) ?? latin);
  return LOOKED_UP.map(([code, latin, ...sources]) => (
    <li key={code}>
      {rich('references.wordsCheckedAgainst', {
        language: nameOf(code, latin),
        dataset: sources.map(({ name, url }, i) => (
          <Fragment key={url}>
            {i > 0 && ', '}
            <ExternalLink to={url}>{name}</ExternalLink>
          </Fragment>
        )),
      })}
    </li>
  ));
}

/** Names from left to right on every page. An element around them would let Safari end the line before the dot. */
const MODELS =
  'Google Gemini API (\u2066gemini-robotics-er-2-preview, gemini-3.5-flash-lite, gemini-3.1-flash-lite\u2069)';

/** The scripts that a font of the Noto Sans family from a package shows. */
// prettier-ignore
const NOTO_SANS = [
  'Armenian', 'Bengali', 'Brahmi', 'Canadian Aboriginal', 'Cypriot', 'Deseret', 'Ethiopic', 'Glagolitic', 'Gothic',
  'Gujarati', 'Gurmukhi', 'Javanese', 'Kannada', 'Malayalam', 'Manichaean', 'Nandinagari', 'Newa', 'Ol Chiki',
  'Old Turkic', 'Oriya', 'Sharada', 'Siddham', 'Sinhala', 'Sundanese', 'Syloti Nagri', 'Symbols 2', 'Telugu', 'Thaana',
  'Tifinagh', 'Tirhuta',
];
/** The same for the Noto Serif family. */
const NOTO_SERIF = ['Georgian', 'Khojki'];
/** The names of all these fonts, as a text. */
const NOTO_FONTS = [
  ...NOTO_SANS.map((script) => `Noto Sans ${script}`),
  ...NOTO_SERIF.map((script) => `Noto Serif ${script}`),
].join(', ');

/** What others have made and the site uses, with its licenses. */
function FontsAndSoftware() {
  const { t } = useLang();
  return (
    <section className="refs-block">
      <h2>{t('references.fontsAndSoftware')}</h2>
      <ul className="t-list">
        <li>
          IBM Plex Sans, IBM Plex Sans Thai, IBM Plex Sans Devanagari, IBM Plex Mono (IBM Corp.)&nbsp;· SIL Open Font
          License 1.1&nbsp;· {t('references.fontFilesFromFontsourceServed')}
        </li>
        <li>
          {NOTO_FONTS} (The Noto Project Authors)&nbsp;· SIL Open Font License 1.1&nbsp;·{' '}
          {t('references.fontFilesFromFontsourceServed')}
        </li>
        <li>
          Noto Sans Egyptian Hieroglyphs (The Noto Project Authors)&nbsp;· SIL Open Font License 1.1&nbsp;·{' '}
          {t('references.onlySignsUsedHere')}
        </li>
        <li>
          Noto Sans Cuneiform (The Noto Project Authors)&nbsp;· SIL Open Font License 1.1&nbsp;·{' '}
          {t('references.onlySignsUsedHere')}
        </li>
        {openFonts.map(({ name, by }) => (
          <li key={name}>
            {name} ({by})&nbsp;· SIL Open Font License 1.1&nbsp;· {t('references.onlySignsUsedHere')}
          </li>
        ))}
        <li>React, React Router, Vite, TypeScript, Express, MongoDB Node.js driver&nbsp;· MIT / Apache-2.0 License</li>
        {import.meta.env.PROD && (
          <li>
            <a className="inline-link" href="/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noreferrer">
              {t('references.licensesForBrowserAppAnd')}
            </a>
          </li>
        )}
        <li>
          {MODELS}&nbsp;· {t('references.modelsThatReadBoardPictures')}
        </li>
      </ul>
    </section>
  );
}
