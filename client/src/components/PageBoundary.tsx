// What a visitor sees when a page cannot be drawn. Nearly always its files did not arrive: the network
// is gone, or was for a moment, or a newer version of the site has replaced them.
import { Component, type ReactNode } from 'react';
import { useLang } from '../i18n/index.tsx';
import { reloadForPage } from '../newVersion.ts';
import { PageSkeleton } from './Skeleton.tsx';

/** Says that the page did not arrive, with a button that tries again. */
export function PageProblem() {
  const { t } = useLang();
  return (
    <main className="page">
      <p className="intro" role="alert">
        {t('common.couldNotReachServerCheck')}
      </p>
      <button className="btn primary" onClick={() => location.reload()}>
        {t('common.tryAgain')}
      </button>
    </main>
  );
}

/** Stands for the page while it is on its way. */
export function PageLoading() {
  const { t } = useLang();
  return <PageSkeleton label={t('common.loading')} />;
}

interface Props {
  /** The page being shown; opening another one clears the problem. */
  path: string;
  children: ReactNode;
}

interface State {
  path: string;
  /** 'checking': it did not arrive, and reloading may help; 'lost': it does not */
  trouble: 'checking' | 'lost' | null;
}

/** Keeps the menu in place around a page that failed. */
export class PageBoundary extends Component<Props, State> {
  override state: State = { path: this.props.path, trouble: null };

  static getDerivedStateFromError(): Partial<State> {
    return { trouble: 'checking' };
  }

  static getDerivedStateFromProps({ path }: Props, state: State): State | null {
    return path === state.path ? null : { path, trouble: null };
  }

  override componentDidCatch() {
    const { path } = this.props;
    const isMissed = () => this.state.trouble === 'checking' && this.state.path === path;
    void reloadForPage(isMissed).then((isReloading) => {
      if (!isReloading && isMissed()) this.setState({ trouble: 'lost' });
    });
  }

  override render() {
    const { trouble } = this.state;
    if (trouble === null) return this.props.children;
    return trouble === 'lost' ? <PageProblem /> : <PageLoading />;
  }
}
