// The sources page (/references): books, papers and software the site is built on.
import { Fragment } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { sup } from '../components/Sup.tsx';
import { useLang } from '../i18n/index.tsx';
import { languageFor } from '../i18n/languages.ts';
import openFonts from '../i18n/open-fonts/fonts.json';
import { useLanguageNames } from '../i18n/useLanguageNames.ts';

interface WordSource {
  name: string;
  url: string;
}
const SMOL: WordSource = {
  name: 'SMOL (Google, CC BY 4.0)',
  url: 'https://huggingface.co/datasets/google/smol',
};
const FINEWEB: WordSource = {
  name: 'FineWeb-2 (Hugging Face, ODC-By 1.0)',
  url: 'https://huggingface.co/datasets/HuggingFaceFW/fineweb-2',
};
const GATITOS: WordSource = {
  name: 'GATITOS (Google, CC BY 4.0)',
  url: 'https://github.com/google-research/url-nlp',
};
const FLORES: WordSource = {
  name: 'FLORES-200 (Meta, CC BY-SA 4.0)',
  url: 'https://github.com/facebookresearch/flores',
};
const wikipedia = (code: string): WordSource => ({
  name: 'Wikipedia (CC BY-SA 4.0)',
  url: `https://${code}.wikipedia.org/`,
});
const wiktionary = (language: string): WordSource => ({
  name: 'Wiktionary',
  url: `https://en.wiktionary.org/wiki/Category:${language}_lemmas`,
});

/** Where the words of languages without a common spelling checker were looked up. */
const LOOKED_UP: readonly (readonly [code: string, latin: string, ...sources: WordSource[]])[] = [
  ['bci', 'Baoulé', SMOL],
  ['yua', 'Maayat’aan', SMOL],
  [
    'udm',
    'Udmurt',
    {
      name: 'uniparser-udmurt (T. Arkhangelskiy, MIT)',
      url: 'https://github.com/timarkh/uniparser-grammar-udm',
    },
  ],
  ['ti', 'Tigrinya', { name: 'TLMD (F. Gaim et al., CC BY 4.0)', url: 'https://doi.org/10.5281/zenodo.5139094' }],
  [
    'ne',
    'Nepali',
    {
      name: 'Language Resources, Nepali lexicon (Google, CC BY 4.0)',
      url: 'https://github.com/google/language-resources',
    },
  ],
  ['te', 'Telugu', SMOL, wikipedia('te')],
  ['tcy', 'Tulu', SMOL, wikipedia('tcy')],
  ['sat', 'Santali', SMOL, wikipedia('sat')],
  ['ace', 'Acehnese', SMOL, wikipedia('ace')],
  ['cy', 'Welsh', wikipedia('cy')],
  ['it', 'Italian', wikipedia('it')],
  ['sm', 'Gagana Sāmoa', FINEWEB, wikipedia('sm')],
  ['ur', 'Urdu', wikipedia('ur')],
  ['nl', 'Nederlands', wikipedia('nl')],
  [
    'fr',
    'Français',
    wikipedia('fr'),
    { name: 'WikiPron (Wiktionary, CC BY-SA 4.0)', url: 'https://github.com/CUNY-CL/wikipron' },
    {
      name: 'Sténographie Duployé (1912)',
      url: 'https://commons.wikimedia.org/wiki/File:Stenographie_Duploye-1912-carte.jpg',
    },
  ],
  ['eu', 'Euskara', wikipedia('eu')],
  [
    'kok',
    'Konknni',
    GATITOS,
    FINEWEB,
    wikipedia('gom'),
    {
      name: 'Introducing the Goyakanadi Alphabet (S. S. Basty, L2/20-264)',
      url: 'https://www.unicode.org/L2/L2020/20264-goyakanadi.pdf',
    },
  ],
  ['sr', 'Srpski', wikipedia('sr')],
  ['pa', 'Punjabi', SMOL, GATITOS, wikipedia('pa'), wikipedia('pnb')],
  ['bho', 'Bhojpuri', GATITOS, FINEWEB, wikipedia('bh')],
  [
    'eo',
    'Esperanto',
    wikipedia('eo'),
    { name: 'La Ŝava Alfabeto (J. W. Starling)', url: 'http://esperanto.us/sxava_alfabeto/' },
  ],
  [
    'az',
    'Azərbaycanca',
    wikipedia('az'),
    wikipedia('azb'),
    {
      name: 'Aşıġ Arti Oġlı Defteri (S. Atalan, 2024)',
      url: 'https://doi.org/10.12981/mahder.1513836',
    },
  ],
  ['bik', 'Bikol', GATITOS, FINEWEB, wikipedia('bcl')],
  [
    'nus',
    'Thok Nath',
    GATITOS,
    FINEWEB,
    { name: 'OLDI Seed (CC BY-SA 4.0)', url: 'https://huggingface.co/datasets/openlanguagedata/oldi_seed' },
    {
      name: 'Nuer-English Dictionary (R. Huffman, 1929)',
      url: 'https://archive.org/details/nuerenglishdicti00huffuoft',
    },
  ],
  ['ban', 'Basa Bali', GATITOS, FINEWEB, wikipedia('ban')],
  ['tet', 'Tetun', GATITOS, FINEWEB, wikipedia('tet')],
  ['tn', 'Setswana', SMOL, FINEWEB, wikipedia('tn')],
  ['dv', 'Dhivehi', SMOL, FINEWEB, wikipedia('dv')],
  ['ar', 'Arabic', SMOL, wikipedia('ar')],
  ['tum', 'Chitumbuka', SMOL, GATITOS, FINEWEB, wikipedia('tum')],
  ['cnh', 'Laiholh', GATITOS, FINEWEB],
  ['bo', 'Bod-yig', SMOL, GATITOS, wikipedia('bo')],
  [
    'dz',
    'Dzongkha',
    GATITOS,
    FINEWEB,
    wikipedia('dz'),
    {
      name: 'Guide to Official Dzongkha Romanization (G. van Driem, 1991)',
      url: 'https://web.archive.org/web/20150923221236/http://www.dzongkha.gov.bt/publications/publication_pdf/1191-1.pdf',
    },
  ],
  ['zgh-Tfng', 'Tamazight', FLORES, SMOL, wikipedia('zgh')],
  ['sux-Xsux', 'Sumerian', wiktionary('Sumerian')],
  ['akk-Xsux', 'Akkadian', wiktionary('Akkadian')],
];

/** Names from left to right on every page. An element around them would let Safari end the line before the dot. */
const MODELS =
  'Google Gemini API (\u2066gemini-robotics-er-2-preview, gemini-3.5-flash-lite, gemini-3.1-flash-lite\u2069)';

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
          {LOOKED_UP.map(([code, latin, ...sources]) => (
            <li key={code}>
              {rich('references.wordsCheckedAgainst', {
                language: nameOf(code, latin),
                dataset: sources.map(({ name, url }, i) => (
                  <Fragment key={url}>
                    {i > 0 && ', '}
                    <a href={url} target="_blank" rel="noreferrer">
                      {name}
                    </a>
                  </Fragment>
                )),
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
            Noto Sans Armenian, Noto Sans Ethiopic, Noto Sans Gurmukhi, Noto Sans Telugu, Noto Sans Kannada, Noto Sans
            Malayalam, Noto Sans Ol Chiki, Noto Sans Tifinagh, Noto Sans Thaana (The Noto Project Authors)&nbsp;· SIL
            Open Font License 1.1&nbsp;· {t('references.fontFilesFromFontsourceServed')}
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
            {MODELS}&nbsp;· {t('references.modelsThatReadBoardPictures')}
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
