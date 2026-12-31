// Making a room, from the button to its page.
import { useState } from 'react';
import type { RoomPath } from './roomKinds.ts';
import { ApiError, NO_CONNECTION, roomProblem } from './roomTransport.ts';
import { saveToken } from './seat.ts';
import { useNavigateFromHere } from './useNavigateFromHere.ts';

/** Why creating a room failed; turned into words when shown, so it follows the language. */
export type CreateFailure = 'network' | 'disabled' | 'other';

/** The reason behind an error. */
function failureOf(error: unknown): CreateFailure {
  if (roomProblem(error) === 'disabled') return 'disabled';
  return error instanceof ApiError && error.status === NO_CONNECTION ? 'network' : 'other';
}

/** Ask the server for a room, remember the seat in it and go there. */
export function useCreateRoom(path: RoomPath, request: () => Promise<{ code: string; token: string }>) {
  const navigate = useNavigateFromHere();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<CreateFailure | null>(null);

  async function create() {
    setBusy(true);
    setFailed(null);
    try {
      const { code, token } = await request();
      saveToken(code, token);
      navigate(path + code);
    } catch (error) {
      setFailed(failureOf(error));
      setBusy(false);
    }
  }
  return { create, busy, failed };
}
