import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import type { CreateFailure } from './useCreateRoom.ts';

export function CreateRoomButton({
  players,
  create,
  busy,
}: {
  players: number;
  create: () => Promise<void>;
  busy: boolean;
}) {
  const { t } = useLang();
  return (
    <button className="btn primary big" onClick={() => void create()} disabled={busy}>
      {busy ? t('common.creating') : t('multiplayer.createPlayerPlayerRoom', { players })}
    </button>
  );
}

const FAILURES: Record<CreateFailure, MessageKey> = {
  disabled: 'common.onlineRoomsAreUnavailable',
  network: 'common.couldNotReachServerCheck',
  other: 'common.couldntCreateRoomTryAgain',
};

export function CreateRoomFailure({ failed }: { failed: CreateFailure | null }) {
  const { t } = useLang();
  if (!failed) return null;
  return (
    <p className="notice small" role="alert">
      {t(FAILURES[failed])}
    </p>
  );
}
