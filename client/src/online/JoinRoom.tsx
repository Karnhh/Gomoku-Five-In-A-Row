// The field for a room code.
import { useId, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLang } from '../i18n/index.tsx';
import { codeInLink, readRoomCode } from './roomCode.ts';
import type { RoomPath } from './roomKinds.ts';
import { seatKey } from './seat.ts';

/**
 * Join a friend's room with its code or its link. `path` is where to look first; a code of the other
 * kind of room still finds it (roomLink.ts).
 */
export function JoinRoom({ path }: { path: RoomPath }) {
  const { t } = useLang();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const { code, problem } = readRoomCode(text);
  const problemId = useId();

  return (
    <form
      className="join-row"
      onSubmit={(event) => {
        event.preventDefault();
        if (!code) return;
        seatKey(code);
        void navigate(path + code);
      }}
    >
      <label className="field">
        <span className="field-label">{t('common.orEnterYourFriendsRoom')}</span>
        <input
          className="code-input mono"
          value={text}
          // of an invite link only the code stays, so the player can compare it with the friend's
          onChange={({ target }) => setText(codeInLink(target.value) ?? target.value)}
          placeholder="K7P2Q"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          aria-label={t('common.roomCode')}
          aria-invalid={!!problem}
          aria-describedby={problem ? problemId : undefined}
        />
      </label>
      <button className="btn" type="submit" disabled={!code}>
        {t('common.join')}
      </button>
      {problem && (
        <p className="notice small" id={problemId} role="alert">
          {problem === 'letters' ? t('common.roomCodesNeverContain') : t('common.enter5CharacterCode')}
        </p>
      )}
    </form>
  );
}
