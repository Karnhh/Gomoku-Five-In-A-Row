import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RoomPath } from './roomKinds.ts';
import { ApiError, roomProblem } from './roomTransport.ts';
import { saveToken } from './seat.ts';

/** Why creating a room failed; turned into words when shown, so it follows the language. */
export type CreateFailure = 'network' | 'disabled' | 'other';

function failureOf(error: unknown): CreateFailure {
  if (roomProblem(error) === 'disabled') return 'disabled';
  return error instanceof ApiError && error.status === 0 ? 'network' : 'other';
}

/** Ask the server for a room, remember the seat in it and go there. */
export function useCreateRoom(path: RoomPath, request: () => Promise<{ code: string; token: string }>) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<CreateFailure | null>(null);

  async function create() {
    setBusy(true);
    setFailed(null);
    try {
      const { code, token } = await request();
      saveToken(code, token);
      void navigate(path + code);
    } catch (e) {
      setFailed(failureOf(e));
      setBusy(false);
    }
  }
  return { create, busy, failed };
}
