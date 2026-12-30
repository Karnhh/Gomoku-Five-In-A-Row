// What a visitor sees when a page cannot be drawn. Nearly always its files did not arrive: the
// network is gone, or a newer version of the site has replaced them.
import { Component, type ReactNode } from 'react';
import { useLang } from '../i18n/index.tsx';
import { reloadIfReplaced } from '../newVersion.ts';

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

interface Props {
  /** The page being shown; opening another one clears the problem. */
  path: string;
  children: ReactNode;
}

/** Keeps the menu in place around a page that failed. */
export class PageBoundary extends Component<Props, { path: string; failed: boolean }> {
  override state = { path: this.props.path, failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps({ path }: Props, state: { path: string }) {
    return path === state.path ? null : { path, failed: false };
  }

  override componentDidCatch() {
    void reloadIfReplaced();
  }

  override render() {
    return this.state.failed ? <PageProblem /> : this.props.children;
  }
}
