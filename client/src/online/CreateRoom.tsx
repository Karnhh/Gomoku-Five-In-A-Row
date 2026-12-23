import { useLang } from '../i18n/index.tsx';
import type { CreateFailure } from './useCreateRoom.ts';

export function CreateRoomButton({ players, create, busy }: { players: number; create: () => void; busy: boolean }) {
  const { t } = useLang();
  return (
    <button className="btn primary big" onClick={create} disabled={busy}>
      {busy ? t('common.creating') : t('multiplayer.createPlayerPlayerRoom', { players })}
    </button>
  );
}

export function CreateRoomFailure({ failed }: { failed: CreateFailure | null }) {
  const { t } = useLang();
  if (!failed) return null;
  return (
    <p className="notice small" role="alert">
      {failed === 'disabled'
        ? t('common.onlineRoomsAreUnavailable')
        : failed === 'network'
          ? t('common.couldNotReachServerCheck')
          : t('common.couldntCreateRoomTryAgain')}
    </p>
  );
}
