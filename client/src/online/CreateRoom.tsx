// What both lobbies show for making a room.
import { useLang } from '../i18n/index.tsx';
import type { MessageKey } from '../i18n/index.tsx';
import type { CreateFailure } from './useCreateRoom.ts';

/** The button that makes the room. */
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

/** What the page says when that fails. */
const FAILURES: Record<CreateFailure, MessageKey> = {
  disabled: 'common.onlineRoomsAreUnavailable',
  network: 'common.couldNotReachServerCheck',
  other: 'common.couldntCreateRoomTryAgain',
};

/** Why there is no room, if it failed. */
export function CreateRoomFailure({ failed }: { failed: CreateFailure | null }) {
  const { t } = useLang();
  if (!failed) return null;
  return (
    <p className="notice small" role="alert">
      {t(FAILURES[failed])}
    </p>
  );
}
