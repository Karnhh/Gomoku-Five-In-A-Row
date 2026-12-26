// The sources page (/references): books, papers and software the site is built on.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { sup } from '../components/Sup.tsx';
import { useLang } from '../i18n/index.tsx';
import { languageFor } from '../i18n/languages.ts';
import { useLanguageNames } from '../i18n/useLanguageNames.ts';

/** One source. It keeps the direction of its own title, so its full stop stays at its end. */
function Source({ children }: { children: ReactNode }) {
  return (
    <p className="cite">
      <bdi>{children}</bdi>
    </p>
  );
}

/** The list of sources. */
export default function References() {
  const { t, rich, lang } = useLang();
  const names = useLanguageNames();
  /** A language in the words of the page. On its own page that is its own name, which nobody has to translate. */
  const nameOf = (code: string, latin: string) =>
    code.split('-')[0] === lang.split('-')[0] ? languageFor(lang).name : (names.of(code) ?? latin);
  return (
    <main className="page refs-page">
      <span className="tag">{t('common.references')}</span>
      <h1>{t('references.sources')}</h1>
      <p className="muted intro">{t('references.coreTheoryComesFromTextbook')}</p>

      <section className="refs-block">
        <h2>{t('references.primarySources')}</h2>
        <ol className="refs-list">
          <li>
            <Source>
              Russell, S. <i>Game playing</i> (Chapter 6) [Lecture slides].{' '}
              {rich('references.slidesAccompanying', { book: <i>Artificial Intelligence: A Modern Approach</i> })}{' '}
              <a href="http://aima.eecs.berkeley.edu/slides-pdf/" target="_blank" rel="noreferrer">
                aima.eecs.berkeley.edu/slides-pdf
              </a>
            </Source>
            <p className="muted small">{sup(t('references.sourceForKindOfGame'))}</p>
          </li>
          <li>
            <Source>
              Russell, S., &amp; Norvig, P. (2003). <i>Artificial Intelligence: A Modern Approach</i> (2nd ed.), Chapter
              6. Prentice Hall.
            </Source>
            <p className="muted small">{t('references.editionSlidesAboveFollowSo')}</p>
          </li>
          <li>
            <Source>
              Russell, S., &amp; Norvig, P. (2020). <i>Artificial Intelligence: A Modern Approach</i> (4th ed.), Chapter
              5: Adversarial Search and Games. Pearson.
            </Source>
            <p className="muted small">
              {rich('references.currentEditionOneShownOn', {
                site: (
                  <a href="https://aima.cs.berkeley.edu/" target="_blank" rel="noreferrer">
                    aima.cs.berkeley.edu
                  </a>
                ),
              })}
            </p>
          </li>
        </ol>
        <h3>{t('references.courseMaterials')}</h3>
        <ol className="refs-list" start={4}>
          <li>
            <Source>
              Sinthupinyo, S. (2026). <i>2110477 Artificial Intelligence (1/2026)</i> [Course website]. Chulalongkorn
              University.{' '}
              <a
                href="https://sites.google.com/view/ssukree/courses/2110477-artificial-intelligence-12026"
                target="_blank"
                rel="noreferrer"
              >
                {t('references.coursePage')}
              </a>
            </Source>
            <p className="muted small">{t('references.setsProjectsScopeTopics4')}</p>
          </li>
          <li>
            <Source>
              <i>{t('references.neuroSymbolicAiLabLlm')}</i> [Colab notebook]. 2110477 Artificial Intelligence (1/2026),
              Chulalongkorn University.
            </Source>
            <p className="muted small">{t('references.sourceForStructureOfBoard')}</p>
          </li>
        </ol>
        <h3>{t('references.neuroSymbolicAi')}</h3>
        <ol className="refs-list" start={6}>
          <li>
            <Source>
              Pan, L., Albalak, A., Wang, X., &amp; Wang, W. Y. (2023). Logic-LM: Empowering Large Language Models with
              Symbolic Solvers for Faithful Logical Reasoning. <i>Findings of EMNLP 2023</i>.
            </Source>
            <p className="muted small">{t('references.ideaBehindReadingBoardFrom')}</p>
          </li>
          <li>
            <Source>
              Hartley, R., &amp; Zisserman, A. (2004). <i>Multiple View Geometry in Computer Vision</i> (2nd ed.),
              Chapter 4. Cambridge University Press.
            </Source>
            <p className="muted small">{t('references.sourceForComputingHomographyFrom')}</p>
          </li>
        </ol>
        <h3>{t('references.furtherReadingOnFiveIn')}</h3>
        <ol className="refs-list" start={8}>
          <li>
            <Source>
              Allis, L. V., van den Herik, H. J., &amp; Huntjens, M. P. H. (1996). Go-Moku solved by new search
              techniques. <i>Computational Intelligence, 12</i>(1), 7–23.
            </Source>
            <p className="muted small">{t('references.sourceForStatementThatFirst')}</p>
          </li>
          <li>
            <Source>
              Allis, L. V. (1994). <i>Searching for Solutions in Games and Artificial Intelligence</i> [PhD thesis].
              University of Limburg.
            </Source>
            <p className="muted small">{sup(t('references.sourceForGameTreeSize'))}</p>
          </li>
        </ol>
      </section>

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
                <a href="https://en.wiktionary.org/wiki/Category:Egyptian_lemmas" target="_blank" rel="noreferrer">
                  Wiktionary
                </a>
              ),
            })}
          </li>
          <li>
            {rich('references.lettersOfLaiSueThai', {
              source: (
                <a href="https://th.wikisource.org/wiki/ประชุมจารึกสยาม/ภาคที่_1/หลักที่_1" target="_blank" rel="noreferrer">
                  Wikisource
                </a>
              ),
            })}
          </li>
          {(['bci', 'yua'] as const).map((code) => (
            <li key={code}>
              {rich('references.wordsCheckedAgainst', {
                language: nameOf(code, { bci: 'Baoulé', yua: 'Maayat’aan' }[code]),
                dataset: (
                  <a href="https://huggingface.co/datasets/google/smol" target="_blank" rel="noreferrer">
                    SMOL (Google, CC BY 4.0)
                  </a>
                ),
              })}
            </li>
          ))}
          <li>
            {rich('references.wordsCheckedAgainst', {
              language: nameOf('udm', 'Udmurt'),
              dataset: (
                <a href="https://github.com/timarkh/uniparser-grammar-udm" target="_blank" rel="noreferrer">
                  uniparser-udmurt (T. Arkhangelskiy, MIT)
                </a>
              ),
            })}
          </li>
          <li>
            {rich('references.wordsCheckedAgainst', {
              language: nameOf('ti', 'Tigrinya'),
              dataset: (
                <a href="https://doi.org/10.5281/zenodo.5139094" target="_blank" rel="noreferrer">
                  TLMD (F. Gaim et al., CC BY 4.0)
                </a>
              ),
            })}
          </li>
          <li>
            {rich('references.wordsCheckedAgainst', {
              language: nameOf('ne', 'Nepali'),
              dataset: (
                <a href="https://github.com/google/language-resources" target="_blank" rel="noreferrer">
                  Language Resources, Nepali lexicon (Google, CC BY 4.0)
                </a>
              ),
            })}
          </li>
          {(['te', 'sat', 'ace'] as const).map((code) => (
            <li key={code}>
              {rich('references.wordsCheckedAgainst', {
                language: nameOf(code, { te: 'Telugu', sat: 'Santali', ace: 'Acehnese' }[code]),
                dataset: (
                  <>
                    <a href="https://huggingface.co/datasets/google/smol" target="_blank" rel="noreferrer">
                      SMOL (Google, CC BY 4.0)
                    </a>
                    {', '}
                    <a href={`https://${code}.wikipedia.org/`} target="_blank" rel="noreferrer">
                      Wikipedia (CC BY-SA 4.0)
                    </a>
                  </>
                ),
              })}
            </li>
          ))}
          {(['Sumerian', 'Akkadian'] as const).map((name) => (
            <li key={name}>
              {rich('references.wordsCheckedAgainst', {
                language: nameOf(name === 'Sumerian' ? 'sux-Xsux' : 'akk-Xsux', name),
                dataset: (
                  <a href={`https://en.wiktionary.org/wiki/Category:${name}_lemmas`} target="_blank" rel="noreferrer">
                    Wiktionary
                  </a>
                ),
              })}
            </li>
          ))}
        </ul>
      </section>

      <section className="refs-block">
        <h2>{t('references.fontsAndSoftware')}</h2>
        <ul className="t-list">
          <li>
            IBM Plex Sans, IBM Plex Sans Thai, IBM Plex Sans Devanagari, IBM Plex Mono (IBM Corp.)&nbsp;· SIL Open Font
            License 1.1&nbsp;· {t('references.fontFilesFromFontsourceServed')}
          </li>
          <li>
            Noto Sans Ethiopic, Noto Sans Telugu, Noto Sans Ol Chiki (The Noto Project Authors)&nbsp;· SIL Open Font
            License 1.1&nbsp;· {t('references.fontFilesFromFontsourceServed')}
          </li>
          <li>
            Noto Sans Egyptian Hieroglyphs (The Noto Project Authors)&nbsp;· SIL Open Font License 1.1&nbsp;·{' '}
            {t('references.onlySignsUsedHere')}
          </li>
          <li>
            Noto Sans Cuneiform (The Noto Project Authors)&nbsp;· SIL Open Font License 1.1&nbsp;·{' '}
            {t('references.onlySignsUsedHere')}
          </li>
          <li>
            React, React Router, Vite, TypeScript, Express, MongoDB Node.js driver&nbsp;· MIT / Apache-2.0 License
          </li>
          {import.meta.env.PROD && (
            <li>
              <a className="inline-link" href="/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noreferrer">
                {t('references.licensesForBrowserAppAnd')}
              </a>
            </li>
          )}
          <li>
            Google Gemini API (gemini-robotics-er-2-preview, gemini-3.5-flash-lite, gemini-3.1-flash-lite)&nbsp;·{' '}
            {t('references.modelsThatReadBoardPictures')}
          </li>
        </ul>
      </section>

      <div className="callout note">{t('references.thisSiteIsNotAffiliated')}</div>

      <div className="hero-actions">
        <Link to="/theory" className="btn">
          {t('references.backToTheory')}
        </Link>
      </div>
    </main>
  );
}
