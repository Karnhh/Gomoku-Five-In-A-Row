// The search of the manual: it looks through the texts as they are on the page.
import { type CSSProperties, useLayoutEffect, useState } from 'react';
import { plainSpaces, withoutAccents } from '@gomoku/shared/text';
import { useLang } from '../i18n/index.tsx';
import { searchKey } from '../i18n/lai-sue-thai/spelling.ts';

/** Languages that are often typed without their marks, or in another order than they are written. */
const TYPED_AS: Partial<Record<string, (text: string) => string>> = {
  vi: withoutAccents,
  'th-x-laisue': searchKey,
};

/** A text as it is compared: small letters, without the marks that nobody types. */
function searchable(text: string, lang: string): string {
  const plain = plainSpaces(text).trim().toLowerCase();
  return TYPED_AS[lang]?.(plain) ?? plain;
}

/** A place in the manual that the search can lead to. */
interface Topic {
  id: string;
  label: string;
  /** the section it belongs to, for a heading inside one */
  section?: string;
  /** all its words, ready to compare */
  words: string;
}

/** A section and the headings inside it, each with the text up to the next heading. */
function topicsOf(id: string, label: string, lang: string): Topic[] {
  const topics: Topic[] = [{ id, label, words: '' }];
  for (const part of document.getElementById(id)?.children ?? []) {
    const text = part.textContent ?? '';
    if (part.tagName === 'H3') topics.push({ id: part.id, label: text, section: label, words: '' });
    topics[topics.length - 1].words += `${text} `;
  }
  return topics.map((topic) => ({ ...topic, words: searchable(topic.words, lang) }));
}

/** What the list shows of a topic. */
type Match = Pick<Topic, 'id' | 'label' | 'section'>;

/** Without a search the sections; with one, first the headings that name what was asked for. */
function useMatches(items: [string, string][], query: string): { isSearching: boolean; matches: Match[] } {
  const { lang } = useLang();
  const [topics, setTopics] = useState<Topic[]>([]);
  // Index the translated text after it renders. Typing only filters this small list.
  useLayoutEffect(() => {
    setTopics(items.flatMap(([id, label]) => topicsOf(id, label, lang)));
  }, [items, lang]);
  const term = searchable(query, lang);
  if (!term) return { isSearching: false, matches: items.map(([id, label]) => ({ id, label })) };
  const isNamed = ({ label }: Topic) => Number(searchable(label, lang).includes(term));
  const matches = topics.filter(({ words }) => words.includes(term)).sort((a, b) => isNamed(b) - isNamed(a));
  return { isSearching: true, matches };
}

/** The search field, and the topics that match or all sections. */
export function HelpSearch({ items }: { items: [string, string][] }) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const { isSearching, matches } = useMatches(items, query);
  const count = matches.length;
  const news = () =>
    count ? t('manual.matchingTopicMatchingTopics', { topics: count }) : t('manual.noMatchingTopics');
  return (
    <>
      <input
        type="search"
        className="help-search"
        value={query}
        placeholder={t('manual.searchHelp')}
        aria-label={t('manual.searchHelp')}
        onChange={(event) => setQuery(event.target.value)}
      />
      <nav
        className="toc"
        aria-label={t('manual.helpTopics')}
        style={{ '--rows': Math.max(1, Math.ceil(count / 2)) } as CSSProperties}
      >
        <span role="status" className={count ? 'sr-only' : undefined}>
          {isSearching && news()}
        </span>
        {matches.map(({ id, label, section }) => (
          <a href={`#${id}`} key={id}>
            {section && <small>{section} </small>}
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}
