// The user manual (/manual): how to use each page and what online games record (#privacy).
import { useLayoutEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { plainSpaces } from '@gomoku/shared/text';
import { Contents } from '../components/Studio.tsx';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { useLang } from '../i18n.tsx';

const searchable = (text: string) => plainSpaces(text).trim().toLowerCase();

/** Index the translated sections after they render. Typing only filters this small list. */
function HelpSearch({ items }: { items: [string, string][] }) {
  const { t } = useLang();
  const [query, setQuery] = useState('');
  const [sections, setSections] = useState<string[]>([]);
  useLayoutEffect(() => {
    setSections(items.map(([id]) => searchable(document.getElementById(id)?.textContent ?? '')));
  }, [items]);
  const term = searchable(query);
  const matches = term ? items.filter((_, i) => sections[i]?.includes(term)) : items;
  return (
    <>
      <input
        type="search"
        className="help-search"
        value={query}
        placeholder={t('ค้นหาในคู่มือ', 'Search help')}
        aria-label={t('ค้นหาในคู่มือ', 'Search help')}
        onChange={(e) => setQuery(e.target.value)}
      />
      <nav className="toc" aria-label={t('หัวข้อในคู่มือ', 'Help topics')}>
        <span role="status" className={matches.length ? 'sr-only' : undefined}>
          {term &&
            (matches.length
              ? t(
                  `พบ ${matches.length} หัวข้อ`,
                  `${matches.length} matching ${matches.length === 1 ? 'topic' : 'topics'}`,
                )
              : t('ไม่พบหัวข้อที่ตรงกัน', 'No matching topics'))}
        </span>
        {matches.map(([id, label]) => (
          <a href={'#' + id} key={id}>
            {label}
          </a>
        ))}
      </nav>
    </>
  );
}

/** The user manual. */
export default function Manual() {
  const { t } = useLang();
  const U = ({ th, en }: { th: string; en: string }) => <span className="ui">{t(th, en)}</span>;
  const toc: [string, string][] = [
    ['nav', t('1. การนำทางในเว็บ', '1. Getting around')],
    ['rules', t('2. กติกา', '2. Rules')],
    ['play', t('3. เล่นกับเพื่อน', '3. Play with a friend')],
    ['next', t('4. วิเคราะห์', '4. Analyze')],
    ['score', t('5. อ่านคะแนน', '5. Reading the score')],
    ['tree', t('6. ต้นไม้เกม', '6. Game tree')],
    ['other', t('7. หน้าอื่น ๆ', '7. Other pages')],
    ['privacy', t('8. ข้อมูลที่เว็บเก็บ', '8. What the site records')],
    ['faq', t('9. คำถามที่พบบ่อย', '9. FAQ')],
  ];
  return (
    <main className="page manual-page">
      <h1>{t('คู่มือการเล่น', 'Help center')}</h1>
      <HelpSearch items={toc} />
      <Contents items={toc} />

      <section className="t-section" id="nav">
        <h2>{t('1. การนำทางในเว็บ', '1. Getting around')}</h2>
        <p>
          {t(
            'กดชื่อ Gomoku เพื่อกลับหน้าแรก เมนูเล่นใช้เริ่มเกม เมนูวิเคราะห์ใช้จัดหมากหรืออ่านรูป ส่วนเรียนรู้รวมทฤษฎี รูปแบบหมาก คู่มือ และแหล่งอ้างอิง เปลี่ยนภาษาที่ไอคอนลูกโลก และเลือกธีมที่ไอคอนดวงอาทิตย์',
            'Select Gomoku to return home. Play starts a game, Analyze opens the board editor, and Learn brings together theory, patterns, help and references. Use the globe icon to change the language and the sun icon to choose a theme.',
          )}
        </p>
      </section>

      <section className="t-section" id="rules">
        <h2>{t('2. กติกา', '2. Rules')}</h2>
        <ul className="t-list">
          <li>
            {t(
              'กระดานมีเส้น 15×15 วางหมากบนจุดตัดของเส้น ไม่ใช่ในช่อง',
              'The board has 15×15 lines. Stones go on the intersections, not inside the squares.',
            )}
          </li>
          <li>
            {t(
              'หมากดำเดินก่อน แล้วสลับกันวางทีละตัว วางแล้วย้ายไม่ได้',
              'Black moves first, then the players alternate. A placed stone never moves.',
            )}
          </li>
          <li>
            {t(
              'ใครเรียงหมากสีตัวเองได้ 5 ตัวติดกันก่อน (แนวนอน แนวตั้ง หรือแนวทแยง) ชนะ และเกมจบทันที',
              'The first to line up five of their stones (horizontally, vertically or diagonally) wins, and the game ends at once.',
            )}
          </li>
          <li>
            {t('ถ้าตาเดียวทำให้เรียงได้เกิน 5 ตัว ก็นับว่าชนะ', 'If a single move makes a line longer than five, it still wins.')}
          </li>
          <li>{t('ถ้ากระดานเต็มโดยไม่มีใครเรียงได้ ถือว่าเสมอ', 'If the board fills up with no five, the game is a draw.')}</li>
        </ul>
        <p className="muted small">
          {t(
            'ตำแหน่งบนกระดานเรียกด้วยตัวอักษรคอลัมน์ A–O และเลขแถว 1–15 นับจากล่างขึ้นบน เช่น H8 คือจุดกลางกระดาน',
            'Points are named by a column letter A–O and a row number 1–15 counted from the bottom; H8 is the center.',
          )}
        </p>
      </section>

      <section className="t-section" id="play">
        <h2>{t('3. เล่นกับเพื่อน', '3. Play with a friend')}</h2>
        <p>
          {t(
            'เลือกจำนวนคน หรือเลือกออนไลน์ถ้าเปิดให้ใช้งาน กด “ตั้งค่าเกม” เพื่อปรับตัวเลือกก่อนเริ่ม',
            'Choose a player count or Online when available. Open Game settings to adjust the defaults before starting.',
          )}
        </p>

        <p>{t('เลือก “2 คน” เพื่อผลัดกันเล่นบนเครื่องเดียว', 'Choose “2 players” to take turns on the same screen.')}</p>
        <h3>{t('ก่อนเริ่มเกม', 'Before the game')}</h3>
        <ol className="steps">
          <li>
            <b>{t('ใครเดินก่อน', 'Who moves first')}</b>{' '}
            {t(
              'เลือกว่าผู้เล่น 1 หรือผู้เล่น 2 ถือหมากดำ หรือให้สุ่ม',
              'choose whether Player 1 or Player 2 takes black, or let it be random.',
            )}
          </li>
          <li>
            <b>{t('เวลาคิด', 'Thinking time')}</b>{' '}
            {t(
              'เวลารวมของแต่ละคนตลอดทั้งเกม: 3, 5 หรือ 10 นาที หรือไม่จับเวลา',
              'each player’s total time for the whole game: 3, 5 or 10 minutes, or no clock.',
            )}
          </li>
          <li>
            <b>{t('แตะสองครั้งเพื่อยืนยัน', 'Tap twice to confirm')}</b>{' '}
            {t('กันการแตะพลาด เหมาะกับมือถือ', 'guards against mis-taps; useful on a phone.')}
          </li>
          <li>
            <b>{t('ดูก่อนวาง', 'See before you place')}</b>{' '}
            {t(
              'เมื่อชี้เมาส์ หรือยก Apple Pencil ลอยเหนือกระดานบน iPad ที่รองรับ จะเห็นหมากจาง ๆ สีของฝ่ายที่กำลังจะเดินบนจุดนั้น ปุ่มต่าง ๆ ก็ตอบสนองเมื่อชี้เช่นกัน',
              'point a mouse, or hold an Apple Pencil just above the board on an iPad that supports hover, and a faint stone in the color to move shows on that point. Buttons respond to hovering too.',
            )}
          </li>
          <li>
            <b>{t('คำแนะนำตาต่อไป', 'Next-move advice')}</b> {t('ดูหัวข้อด้านล่าง', 'see below.')}
          </li>
          <li>
            {t('กด', 'Press')} <U th="เริ่มเกม" en="Start game" />
          </li>
        </ol>
        <h3>{t('ระหว่างเล่น', 'During the game')}</h3>
        <ul className="t-list">
          <li>
            <b>{t('วางหมาก', 'Placing a stone')}</b>{' '}
            {t(
              'แตะจุดตัดหนึ่งครั้งจะเห็นหมากโปร่งแสง แตะจุดเดิมอีกครั้งเพื่อวางจริง หรือแตะจุดอื่นเพื่อเปลี่ยนใจ',
              'tap an intersection once to see a faint stone, tap the same point again to place it, or tap elsewhere to change your mind.',
            )}
          </li>
          <li>
            <b>{t('นาฬิกา', 'Clock')}</b>{' '}
            {t(
              'เดินเฉพาะของฝ่ายที่ถึงตา ใครเวลาหมดก่อนแพ้ ตัวเลขเป็นสีแดงเมื่อเหลือไม่ถึง 30 วินาที',
              'only the side to move loses time. Whoever runs out loses. The digits turn red under 30 seconds.',
            )}
          </li>
          <li>
            <U th="ย้อนตา" en="Undo" />{' '}
            {t(
              'ถอยกลับหนึ่งตา ใช้ได้แม้เกมเพิ่งจบด้วยการเรียงห้า เวลาที่ใช้ไปไม่คืน',
              'takes back one move, even right after a five ends the game. Time already used is not returned.',
            )}
          </li>
          <li>
            <U th="ยอมแพ้" en="Resign" /> {t('ฝ่ายที่ถึงตาเป็นผู้ยอมแพ้', 'the side to move resigns.')}
          </li>
          <li>
            <U th="เกมใหม่" en="New game" /> {t('เริ่มใหม่ด้วยการตั้งค่าเดิม', 'starts again with the same settings.')} ·{' '}
            <U th="ตั้งค่า" en="Settings" /> {t('กลับไปหน้าตั้งค่า', 'goes back to the setup screen.')}
          </li>
          <li>
            {t(
              'เมื่อวางหมากแล้วและเกมยังไม่จบ เว็บจะถามก่อนออกจากเกมบนเครื่องนี้ รวมถึงเมื่อกดย้อนหน้า เลือก “เล่นต่อ” เพื่อรักษากระดานไว้ นาฬิกายังคงเดินระหว่างตัดสินใจ หากปิดหรือโหลดหน้าใหม่ เกมจะหายไป',
              'Once you have played a move in a local game, leaving before it ends asks for confirmation, including when you go back. Choose “Keep playing” to stay. The clock keeps running. Closing or reloading the page discards the game.',
            )}
          </li>
          <li>
            <b>{t('วิเคราะห์ตำแหน่งนี้', 'Analyze this position')}</b>{' '}
            {t('เปิดกระดานปัจจุบันในหน้า "วิเคราะห์"', 'opens the current board on the "Analyze" page.')}
          </li>
        </ul>
        <h3>{t('เล่นกับบอท', 'Play against the bot')}</h3>
        <p>
          {t(
            'เลือก “เล่น” → “กับบอท” แล้วเลือกระดับความยาก ค่าเริ่มต้นคือ “กลาง” บอทเลือกจากตาที่ระบบแนะนำสูงสุด 5 อันดับ ระดับ “ยากมาก” เลือกอันดับแรกทุกตา เลือกคนเดินก่อนได้ใน “ตั้งค่าเกม” ส่วน “ย้อนตา” จะพากลับไปก่อนตาล่าสุดของคุณ',
            'Choose Play → Vs. bot and pick a difficulty. Medium is the default. The bot chooses from up to five ranked moves and Very hard always plays the top move. Use Game settings to choose who moves first. Undo returns to the position before your last move.',
          )}
        </p>
        <h3>{t('คำแนะนำตาต่อไประหว่างเล่น', 'Next-move advice during play')}</h3>
        <p>
          {t(
            'ติ๊ก "แสดงคำแนะนำตาต่อไป" ในหน้าตั้งค่าหรือในแผงข้างกระดาน เปิดหรือปิดได้ทุกเมื่อ เมื่อเปิด กระดานจะแสดงวงกลมพร้อมอันดับ 1–5 สำหรับฝ่ายที่กำลังจะเดิน และเลือกเวลาคิดได้ตั้งแต่ 0.3 ถึง 30 วินาที',
            'Tick "Show next-move advice" on the setup screen or in the panel beside the board; it can be switched at any time. When on, the board shows circles ranked 1–5 for the side to move, and the thinking time can be set from 0.3 to 30 seconds.',
          )}
        </p>
        <p className="muted small">
          {t(
            'ทั้งสองคนเห็นคำแนะนำเดียวกัน เพราะใช้จอเดียวกัน และนาฬิกายังเดินระหว่างที่ตัวช่วยคิด',
            'Both players see the same advice, since they share a screen, and the clock keeps running while the advisor thinks.',
          )}
        </p>
        {ONLINE_ENABLED ? (
          <>
            <h3>{t('ห้องออนไลน์ 2 คน', 'Two-player online rooms')}</h3>
            <div className="callout note">
              {t(
                'ไปที่ “เล่น” → “ออนไลน์” สร้างห้อง แล้วส่งรหัส 5 ตัวหรือลิงก์ให้เพื่อน ทั้งคุณและเพื่อนต้องกด “พร้อมเล่น” เกมและนาฬิกาจึงจะเริ่ม หากเปลี่ยนใจ กด “ยกเลิก” ได้ก่อนเกมเริ่ม ผู้ชมไม่ต้องยืนยัน',
                'Go to Play → Online, create a room and send your friend the five-character code or link. The game and clock start when both of you tap “Ready”. Tap “Cancel” to undo your confirmation before the game starts. Spectators don’t need to confirm.',
              )}
            </div>
            <ul className="t-list">
              <li>
                {t(
                  'คำแนะนำจะแสดงเฉพาะตาของคุณบนเครื่องของคุณ จำนวนผู้ชมจะแสดงใต้รหัสห้อง',
                  'Only you see your move suggestions, on your own turns. The spectator count appears below the room code.',
                )}
              </li>
              <li>
                {t(
                  'กด “ขอเวลานอก” เพื่อหยุดนาฬิกา 5–60 วินาที เพื่อนมีเวลาตอบ 5 วินาที ระหว่างนั้นเกมยังเดินต่อ ถ้าเพื่อนตกลง นาฬิกาทั้งสองฝ่ายจะหยุดและกระดานจะซ่อนจนหมดเวลานอก',
                  'Tap “Ask for a time-out” to request a 5–60 second break. Your friend has 5 seconds to respond while play continues. If they agree, both clocks stop and the board stays hidden until the break ends.',
                )}
              </li>
              <li>
                {t(
                  'เมื่อทั้งคู่ตกลงเล่นอีกครั้ง เกมถัดไปจะเริ่มโดยสลับสีหมาก',
                  'When both of you agree to a rematch, the next game starts with colors swapped.',
                )}
              </li>
            </ul>
            <p className="muted small">
              {t(
                'เกมออนไลน์บันทึกตาเดิน เวลา และการใช้คำแนะนำเพื่อวิเคราะห์การเล่น',
                'Online games record moves, timing and use of suggestions for analysis.',
              )}
            </p>
          </>
        ) : (
          <div className="callout note">
            {t('ยังไม่เปิดให้เล่นออนไลน์ด้วยรหัสห้อง', 'Online rooms are currently unavailable.')}
          </div>
        )}

        <h3>{t('เล่น 3–8 คน', '3–8 players')}</h3>
        <p>
          {t(
            'ในหน้า "เล่น" กด "3–8 คน" แล้วเลือกจำนวนผู้เล่น 3 ถึง 8 คน ใช้กระดาน 15×15 เหมือนเดิม แต่ละคนมีหมากสีของตัวเอง: ผู้เล่น 1 ดำ 2 ขาว 3 แดง 4 น้ำเงิน 5 เขียว 6 ม่วง 7 ส้ม 8 ฟ้า เดินตามลำดับ 1, 2, 3, … แล้ววนกลับมาที่ 1 ใครเรียงสีของตัวเองครบห้าก่อนชนะ ถ้ากระดานเต็มโดยไม่มีใครเรียงห้าเป็นเสมอ',
            'On the "Play" page press "3–8 players" and choose 3 to 8 players. The board is the same 15×15; each player has a stone color: player 1 black, 2 white, 3 red, 4 blue, 5 green, 6 purple, 7 orange, 8 cyan. Players move in order 1, 2, 3, … and back to 1. The first to line up five of their own color wins; a full board with no five is a draw.',
          )}
        </p>
        <p>
          {t(
            'ก่อนเริ่มเกมหรือสร้างห้อง เลือกเวลาคิดต่อคน 3, 5 หรือ 10 นาที หรือไม่จับเวลา นาฬิกาเดินเฉพาะคนที่กำลังเดิน เมื่อหมดเวลา หมากเดิมจะอยู่บนกระดานและคนที่เหลือเล่นต่อ ถ้าเหลือคนเดียว คนนั้นชนะ',
            'Before starting a game or creating a room, choose 3, 5 or 10 minutes per player, or no clock. Only the current player’s clock runs. When time runs out, their stones stay and the remaining players play on. The last player remaining wins.',
          )}
        </p>
        <ul className="t-list">
          <li>
            <b>{t('เลขบนหมาก', 'Numbers on the stones')}</b>{' '}
            {t(
              'แสดงหมายเลขผู้เล่นบนหมากแต่ละเม็ด ช่วยแยกสีที่คล้ายกัน เปิดไว้เป็นค่าเริ่มต้น และเปลี่ยนได้ระหว่างเล่น',
              'shows each stone’s player number, which helps tell similar colors apart. On by default; it can be switched during play.',
            )}
          </li>
          <li>
            <b>{t('คำแนะนำตาต่อไป', 'Next-move advice')}</b>{' '}
            {t(
              'ใช้งานเหมือนเกมสองคน แต่ตัวช่วยคิดแบบระวังตัวที่สุด: ถือว่าผู้เล่นคนอื่นทุกคนร่วมมือกันเพื่อให้คนที่กำลังจะเดินแพ้ จึงคอยกันภัยจากทุกคน แม้คนที่ยังอีกหลายตากว่าจะถึงตา (อธิบายไว้ท้ายหน้าเล่น 3–8 คน)',
              'works as in a two-player game, but the advisor plays it safe: it assumes every other player teams up to make the player to move lose, so it watches for threats from everyone, even players whose turn is a while away (explained at the bottom of the 3–8 player page).',
            )}
          </li>
          <li>
            {t('บนเครื่องเดียวมีปุ่ม', 'On one device there are')} <U th="ย้อนตา" en="Undo" />
            {t(' ', ', ')}
            <U th="เกมใหม่" en="New game" /> {t('และ', 'and')} <U th="ตั้งค่า" en="Settings" />{' '}
            {t('เมื่อย้อนตา เวลาที่ใช้ไปจะไม่คืนให้', 'Undo keeps the time already spent.')}
          </li>
        </ul>
        {ONLINE_ENABLED && (
          <>
            <div className="callout note">
              {t(
                'เลือก “คนละเครื่อง (ออนไลน์)” สร้างห้อง แล้วส่งรหัสหรือลิงก์ให้เพื่อน เกมเริ่มอัตโนมัติเมื่อคนครบและทุกคนรวมถึงผู้สร้างห้องกด “พร้อมเล่น” หากเปลี่ยนใจ กด “ยกเลิก” ได้ก่อนเกมเริ่ม ผู้ที่เข้ามาเมื่อห้องเต็มหรือเกมเริ่มแล้วจะเป็นผู้ชม',
                'Choose “Separate devices (online)”, create a room and share the code or link. Play starts automatically when the room is full and everyone, including the host, has tapped “Ready”. Tap “Cancel” to undo your confirmation before the game starts. Anyone joining a full room or a game in progress watches as a spectator.',
              )}
            </div>
            <ul className="t-list">
              <li>
                {t(
                  'ถ้าห้องยังไม่เต็ม ผู้สร้างห้องเริ่มก่อนได้เมื่อมีผู้เล่นอย่างน้อย 3 คนและทุกคนในห้องกดพร้อมแล้ว หากผู้สร้างห้องออฟไลน์ครบ 30 วินาที ผู้เล่นคนอื่นกดเริ่มแทนได้ภายใต้เงื่อนไขเดียวกัน',
                  'If seats are still open, the host can start early with at least 3 players once every seated player is ready. After the host has been offline for 30 seconds, another player can start under the same conditions.',
                )}
              </li>
              <li>
                {t(
                  'ห้องนี้ไม่มีการย้อนตาหรือเวลานอก คำแนะนำจะแสดงเฉพาะตาของคุณบนเครื่องของคุณ',
                  'There are no take-backs or time-outs. Only you see your suggestions, on your own turns.',
                )}
              </li>
              <li>
                {t(
                  'ในห้องที่ไม่จับเวลา ถ้าคุณออฟไลน์ครบ 30 วินาทีและคนอื่นรอตาคุณมาแล้ว 15 วินาที ระบบจะข้ามตานั้น เมื่อเชื่อมต่อใหม่คุณยังเล่นต่อได้',
                  'In an untimed room, if you’re offline for 30 seconds and your turn has been waiting for 15 seconds, you miss that turn. Reconnect to keep playing.',
                )}
              </li>
              <li>
                {t(
                  'กด “ถอนตัวจากเกมนี้” เพื่อหยุดเล่นและอยู่ดูต่อในห้อง หมากของคุณจะยังอยู่บนกระดานและระบบจะข้ามตาของคุณ ถ้าเหลือผู้เล่นคนเดียว คนนั้นชนะ',
                  'Select “Withdraw from game” to stop playing and stay in the room to watch. Your stones stay on the board and your turns are skipped. If only one player remains, they win.',
                )}
              </li>
              <li>
                {t(
                  'เมื่อจบเกม ทุกคนต้องกด “พร้อมเล่นเกมถัดไป” จึงจะเริ่มเกมใหม่ ผู้เล่นที่เดินก่อนจะเลื่อนไปหนึ่งที่นั่ง',
                  'After the game ends, everyone must tap “Ready for next game” to play again. The next seat in turn order goes first.',
                )}
              </li>
            </ul>
          </>
        )}
      </section>

      <section className="t-section" id="next">
        <h2>{t('4. วิเคราะห์', '4. Analyze')}</h2>
        <p>
          {t(
            'เมนู "วิเคราะห์" ใช้จัดกระดานตามเกมที่เล่นอยู่ (ที่นี่หรือที่อื่น) แล้วให้ตัวช่วยประเมินว่าควรวางตรงไหน หน้านี้เริ่มจากกระดานว่าง',
            'The "Analyze" menu lets you set up the board from a game you are playing (here or elsewhere) and ask the advisor where to play. It starts with an empty board.',
          )}
        </p>
        <p>
          {t(
            'เปิด “เครื่องมือกระดาน” เพื่อล้างกระดาน โหลดตัวอย่าง หรือคัดลอกตำแหน่งเป็นข้อความ',
            'Open “Board tools” to clear the board, load a sample or copy the position as text.',
          )}
        </p>
        <ol className="steps">
          <li>
            <b>{t('แนะนำให้', 'Advice for')}</b>{' '}
            {t(
              'เลือก ดำ หรือ ขาว เพื่อรับคำแนะนำเฉพาะตาของฝ่ายนั้น หรือ "ทั้งสองฝ่าย" เพื่อรับคำแนะนำทุกตา',
              'pick Black or White to get advice on that side’s turns only, or "Both sides" to get advice on every move.',
            )}
          </li>
          <li>
            <b>{t('จัดหมาก', 'Set up')}</b>{' '}
            {t(
              '"สลับสี" วางดำกับขาวสลับกันตามลำดับการเดิน ถ้าจะจัดกระดานเองให้เลือกสีหมากหรือ "ลบ" แล้วระบบจะนับจำนวนหมากเพื่อดูว่าถึงตาใคร "ย้อน" ยกเลิกการแก้ไขครั้งล่าสุด',
              '"Alternate" places Black and White in turn. To set up freely pick a color or "Erase"; the side to move is then worked out from the stone count. "Undo" takes back the last change.',
            )}
          </li>
          <li>{t('คลิกหมากที่วางแล้วเพื่อลบ', 'Click a stone to remove it.')}</li>
          <li>
            <b>{t('เวลาคิด', 'Time limit')}</b>{' '}
            {t(
              'เปิด “ตั้งค่าคำแนะนำ” เพื่อปรับเวลา ยิ่งนาน ตัวช่วยยิ่งมองล่วงหน้าได้ลึก แถบความคืบหน้าแสดงเวลาที่ใช้ไป กด "หยุดคิด" เพื่อใช้คำตอบล่าสุดได้',
              'open “Suggestion settings” to adjust the time. A longer search can look further ahead. The progress bar shows the time used; "Stop" keeps the latest answer.',
            )}
          </li>
          <li>
            {t('กด', 'Press')} <U th="วางหมากที่…" en="Play…" />{' '}
            {t('หรือคลิกแถวในรายการเพื่อเดินตานั้น', 'or click a row in the list to play that move.')}
          </li>
        </ol>
        <ul className="t-list">
          <li>
            <b>{t('แสดงอันดับบนกระดาน', 'Show move rankings')}</b>{' '}
            {t(
              'วงกลมบนกระดาน สีเข้มคือคะแนนสูง ตัวเลขคือ 5 อันดับแรก รายการใน “แนวเดินที่คาดไว้” มีตาอื่นให้ลองด้วย ปิดได้ด้วยช่องติ๊ก "แสดงอันดับบนกระดาน"',
              'the circles on the board. Darker means a higher score; the numbers are the top five, and the list under “Predicted lines” has more moves to try. The "Show move rankings" checkbox hides them.',
            )}
          </li>
          <li>
            <b>{t('เมื่อไม่ใช่ตาคุณ', 'When it is not your turn')}</b>{' '}
            {t(
              'วางตาที่อีกฝ่ายเดินจริง หรือกดให้ระบบเดินแทนด้วยตาที่แนะนำ',
              'place the opponent’s real move, or let the engine play its suggested move for them.',
            )}
          </li>
          <li>
            <b>{t('นำเข้ากระดานจากรูป', 'Import a board from a picture')}</b>{' '}
            {t(
              'เปิดแท็บ “อ่านรูป” เลือกรูป ลากมาวาง วางจากคลิปบอร์ด หรือเปิดกล้อง ให้เห็นครบสี่มุมของกระดาน 15 × 15 จากนั้นตรวจผู้รับรูปแล้วกด “อ่านกระดาน” หากปิดบริการอยู่ คุณยังวางหมากเองได้',
              'In Photo, choose, drop or paste a picture, or open the camera. Include all four corners of the 15 × 15 board. Check who will receive the picture, then select “Read the board”. You can place stones manually if the service is off.',
            )}
            <details>
              <summary>{t('การใช้กล้องและตรวจผล', 'Camera tips and checking the result')}</summary>
              <p>
                {t(
                  'อนุญาตให้ใช้กล้องแล้วถ่ายจากด้านบน เลือกเลนส์ ซูม เปิดไฟ หรือปรับแสงได้ตามที่อุปกรณ์รองรับ หากใช้โหมดกลางคืนให้ถือกล้องนิ่งประมาณ 1 วินาที',
                  'Allow camera access and shoot from above. Lens, zoom, torch and exposure controls depend on your device. Hold still for about a second in night mode.',
                )}
              </p>
              <p>
                {t(
                  'ตรวจว่าเส้นสีฟ้าทับตารางจริง และดูจุดที่วงสีส้มก่อนกด “ใช้กระดานนี้” คุณแก้จุดที่อ่านผิดได้ หรือครอบเฉพาะกระดานแล้วส่งรูปไปอ่านอีกครั้ง',
                  'Check that the blue grid lines up with the board and review the orange rings before choosing “Use this board”. You can correct mistakes or crop and send the board for another reading.',
                )}
              </p>
            </details>
          </li>
          <li>
            <U th="สลับฝ่ายเดิน" en="Swap turn" />{' '}
            {t('ใช้เมื่อระบบเข้าใจผิดว่าถึงตาใคร', 'use it when the side to move is wrong.')} · <U th="ตัวอย่าง" en="Sample" />{' '}
            {t('โหลดตำแหน่งตัวอย่าง', 'loads a sample position.')}
          </li>
        </ul>
      </section>

      <section className="t-section" id="score">
        <h2>{t('5. อ่านคะแนน', '5. Reading the score')}</h2>
        <ul className="t-list">
          <li>
            {t(
              'คะแนนคิดจากมุมมองของฝ่ายที่กำลังจะเดิน ยิ่งมากยิ่งดีสำหรับฝ่ายนั้น',
              'The score is from the point of view of the side to move: higher is better for that side.',
            )}
          </li>
          <li>
            {t(
              'ค่าบวกคือได้เปรียบ ค่าลบคือเสียเปรียบ ถ้าทุกตาติดลบ ตาที่ติดลบน้อยที่สุดคือตาที่ดีที่สุด',
              'Positive means ahead, negative means behind. If every move is negative, the least negative one is best.',
            )}
          </li>
          <li>
            <b className="mono">WIN</b> / <b className="mono">LOSS</b>{' '}
            {t(
              'คือค้นเจอการบังคับชนะหรือแพ้ภายในความลึกที่ค้น',
              'mean a forced win or loss was found within the searched depth.',
            )}
          </li>
          <li>
            {t(
              'ตัวเลขไม่มีหน่วย ใช้เทียบว่าตาไหนดีกว่ากันเท่านั้น',
              'The number has no unit; it only ranks moves against each other.',
            )}
          </li>
          <li>
            {t(
              'บรรทัดใต้คะแนนบอกความลึกที่ค้นได้ จำนวน node ที่ค้น จำนวนกิ่งที่ถูกตัด และเวลาที่ใช้',
              'The line under the score gives the depth reached, nodes searched, branches pruned and time used.',
            )}
          </li>
        </ul>
        <div className="callout note">
          {t(
            'คำแนะนำเป็นการประเมิน ไม่ใช่คำตอบที่พิสูจน์แล้ว ตัวช่วยค้นได้ลึกจำกัดและดูเฉพาะตาที่อยู่ใกล้หมากเดิม รายละเอียดอยู่ในหน้าทฤษฎี',
            'The advice is an estimate, not a proven answer. The advisor searches to a limited depth and only considers moves near existing stones. The Theory page explains why.',
          )}
        </div>
      </section>

      <section className="t-section" id="tree">
        <h2>{t('6. ต้นไม้เกม', '6. Game tree')}</h2>
        <p>
          {t(
            'ในหน้า "วิเคราะห์" กดแท็บ "ต้นไม้เกม" เพื่อดู game tree 2 ชั้นจากตำแหน่งปัจจุบัน',
            'On the "Analyze" page, the "Game tree" tab shows a 2-ply game tree from the current position.',
          )}
        </p>
        <ul className="t-list">
          <li>
            {t(
              'สามเหลี่ยมชี้ขึ้นคือ MAX (ฝ่ายที่กำลังจะเดิน) สามเหลี่ยมชี้ลงคือ MIN (อีกฝ่าย) สี่เหลี่ยมคือใบที่ให้คะแนนด้วย Eval',
              'An upward triangle is MAX (the side to move), a downward triangle is MIN (the opponent), and a box is a leaf scored by Eval.',
            )}
          </li>
          <li>
            {t(
              'กล่องเส้นประที่เขียนว่า "ตัด" คือกิ่งที่ α–β ตัดทิ้ง ไม่ต้องประเมิน',
              'A dashed box marked "cut" is a branch α–β pruned without evaluating.',
            )}
          </li>
          <li>{t('เส้นหนาคือแนวที่ดีที่สุดของทั้งสองฝ่าย', 'The thick line is best play for both sides.')}</li>
          <li>
            {t(
              'คลิก node เพื่อดูตาเดินบนกระดานเป็นหมากมีหมายเลข แล้วกด "เดินตามนี้แล้วขยายต่อ" เพื่อสร้าง tree ใหม่จากจุดนั้น',
              'Click a node to preview its moves as numbered stones, then "Follow and expand" to grow a new tree from there.',
            )}
          </li>
          <li>
            {t(
              '"ตาที่พิจารณาต่อ node" กำหนดจำนวนกิ่งต่อ node ตั้งแต่ 3 ถึง 6',
              '"Moves per node" sets how many branches each node has, from 3 to 6.',
            )}
          </li>
        </ul>
      </section>

      <section className="t-section" id="other">
        <h2>{t('7. หน้าอื่น ๆ', '7. Other pages')}</h2>
        <ul className="t-list">
          <li>
            <Link className="inline-link" to="/patterns">
              {t('รูปแบบหมาก', 'Patterns')}
            </Link>{' '}
            {t(
              'คลังรูปแบบที่ควรรู้ เช่น สี่เปิด สามเปิด และ fork กด "ลองบนกระดานวิเคราะห์" เพื่อเปิดรูปแบบนั้นในหน้า "วิเคราะห์"',
              'the shapes worth knowing, such as the open four, open three and forks. "Try on the analysis board" opens a shape on the "Analyze" page.',
            )}
          </li>
          <li>
            <Link className="inline-link" to="/theory">
              {t('ทฤษฎี', 'Theory')}
            </Link>{' '}
            {t('อธิบายวิธีที่ตัวช่วยคิด มี demo ที่กดรันได้จริง', 'explains how the advisor thinks, with demos that really run.')}
          </li>
          <li>
            <Link className="inline-link" to="/references">
              {t('อ้างอิง', 'References')}
            </Link>{' '}
            {t('แหล่งที่มาของเนื้อหา', 'where the content comes from.')}
          </li>
          <li>
            {t(
              'กดปุ่มลูกโลกมุมขวาบนเพื่อเลือกภาษา เว็บจะจำภาษาที่เลือกไว้',
              'Use the globe button at the top right to choose a language; the choice is remembered.',
            )}
          </li>
          <li>
            {t(
              'กดปุ่มธีมเพื่อเลือกกระดาษ (สว่าง) ถ่าน (มืด) หรือเปลี่ยนตามระบบ',
              'Use the theme button to choose Paper (light), Charcoal (dark) or System to follow your device.',
            )}
          </li>
        </ul>
      </section>

      <section className="t-section" id="privacy">
        <h2>{t('8. ข้อมูลที่เว็บเก็บ', '8. What the site records')}</h2>
        <p>
          {t(
            'เกมบนเครื่องนี้และการคำนวณตาแนะนำทำในเบราว์เซอร์ เมื่อเล่นออนไลน์ เว็บจะบันทึกข้อมูลเกมเพื่อให้เล่นต่อได้และวิเคราะห์การเล่น ส่วนการอ่านรูปจะส่งข้อมูลเมื่อคุณสั่งอ่าน',
            'Local games and move suggestions run in your browser. Online play records game data to keep the game running and analyze play. Pictures are sent when you request a reading.',
          )}
        </p>
        <h3>{t('สิ่งที่บันทึก (เฉพาะเกมออนไลน์)', 'What is recorded (online games only)')}</h3>
        <ul className="t-list">
          <li>
            {t(
              'การวางหมากทุกตา: ช่องที่วาง สีหมาก (หรือหมายเลขผู้เล่นในเกม 3–8 คน) ลำดับตา เวลาที่ใช้คิด เวลาที่เหลือบนนาฬิกา และเวลาที่เกิดขึ้น',
              'Every stone placed: the point, the color (or the player number in a 3–8 player game), the move number, the time spent thinking, the time left on the clocks, and when it happened.',
            )}
          </li>
          <li>
            {t(
              'การใช้คำแนะนำตาต่อไป: เปิดหรือปิด เวลาคิดที่เลือก สิ่งที่ตัวช่วยแสดงอยู่ (ตาที่แนะนำอันดับ 1 คะแนน ความลึกที่ค้น จำนวนตาที่แสดง และค้นครบเวลาหรือยัง) อันดับของตาที่เลือกวาง จำนวนครั้งที่เปลี่ยนเวลาคิด และจำนวนครั้งที่กดหยุดคิด',
              'Use of next-move advice: on or off, the thinking time chosen, what the advisor was showing (its top suggestion, score and search depth, how many suggestions were on screen, and whether it had finished), the rank of the move played, how many times the thinking time was changed and how many times Stop was pressed.',
            )}
          </li>
          <li>
            {t(
              'ระบบบันทึกการสร้างห้อง การเข้าห้อง การเริ่มเกม คำขอและคำตอบเรื่องย้อนตาหรือเวลานอก การยอมแพ้ การหมดเวลา และการขอเล่นอีกครั้ง ผลเกมระบุผู้ชนะ วิธีชนะ ตาเดินทั้งหมด เวลาเริ่มและเวลาจบ ห้อง 3–8 คนยังบันทึกการออกจากเกม การข้ามตา และการเริ่มเกมถัดไป แต่ละรายการระบุว่ามาจากเว็บจริงหรือเว็บทดสอบ',
              'The event log covers room creation, joining, game starts, undo and time-out requests and responses, resignations, expired clocks and rematch requests. Results include who won and how, every move and the start and end times. Rooms for 3–8 players also record players leaving a game, skipped turns and new games. Each record identifies the live or test site.',
            )}
          </li>
          <li>
            {t(
              'บันทึกเวลาคิดต่อคนทั้งสองโหมด ห้อง 2 คนบันทึกวิธีเลือกคนเดินก่อน และห้อง 3–8 คนบันทึกจำนวนผู้เล่น',
              'Both room types record time per player. Two-player rooms also record how the first player is chosen. Rooms for 3–8 players record the player count.',
            )}
          </li>
        </ul>
        <h3>{t('ข้อมูลห้องและประวัติ', 'Room data and game history')}</h3>
        <p>
          {t(
            'เซิร์ฟเวอร์เก็บสถานะความพร้อมไว้ในห้องโดยไม่บันทึกการกดแต่ละครั้งลงในประวัติ ข้อมูลห้องยังมีรหัสห้อง สถานะเกม เวลาเชื่อมต่อล่าสุด และข้อมูลยืนยันที่นั่งเพื่อให้คุณกลับเข้าเล่นได้ ห้องจะเริ่มเข้าเกณฑ์ลบหลังอัปเดตครั้งสุดท้าย 24 ชั่วโมง การลบจริงอาจช้ากว่านั้น',
            'The server keeps readiness in the room without logging each tap. It also stores the room code, game state, last connection times and seat credentials so you can rejoin. Rooms become eligible for deletion 24 hours after their last update. Removal can take longer.',
          )}
        </p>
        <p>
          {t(
            'ประวัติเหตุการณ์และผลเกมที่ใช้วิเคราะห์แยกจากห้องและไม่ได้ตั้งเวลาลบอัตโนมัติ แม้ไม่ต้องสมัครบัญชี รหัสห้องและเวลาเล่นอาจเชื่อมโยงกับผู้เล่นได้ อย่าเผยแพร่ลิงก์ห้องที่ต้องการให้เฉพาะเพื่อนเข้า',
            'Event logs and game summaries are kept separately for analysis and have no automatic expiry. No account is required, but a room code and timestamps may link play to an individual. Share a private game link only with invited players.',
          )}
        </p>
        <h3>{t('รูปกระดาน', 'Board pictures')}</h3>
        <p>
          {t(
            'เมื่อเปิดแท็บอ่านรูป เว็บจะตรวจว่าบริการพร้อมหรือไม่ รูปที่เลือกหรือถ่ายจะเตรียมในเครื่อง เมื่อกดอ่านหรือครอบแล้วอ่านซ้ำ รูปจะส่งไปยังเซิร์ฟเวอร์ของเว็บ ในโหมดจำลองจะได้กระดานตัวอย่าง ในโหมด Gemini เซิร์ฟเวอร์จะส่งรูปต่อไปยัง Google และอาจลองหลายครั้ง',
            'Opening Photo checks service availability. Your picture is prepared on this device. Reading or rereading a crop sends the picture to our server. Mock mode returns a sample board. Gemini mode forwards the picture to Google and may retry.',
          )}
        </p>
        <p>
          {t(
            'ฐานข้อมูลเกมไม่เก็บรูป Google อาจใช้รูปเพื่อปรับปรุงบริการและให้คนตรวจดูได้ตามเงื่อนไขที่ใช้ กรุณาเลือกภาพที่มีเฉพาะกระดานและไม่มีข้อมูลส่วนตัว',
            'Pictures are not saved in the game database. Depending on the service terms, Google may use them to improve its services and people may review them. Only send pictures of the board without personal information.',
          )}{' '}
          <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">
            {t('เงื่อนไขของ Google', 'Google’s terms')}
          </a>
        </p>
        <h3>{t('เบราว์เซอร์และการเชื่อมต่อ', 'Browser storage and connections')}</h3>
        <p>
          {t(
            'เบราว์เซอร์จะพยายามจำภาษา ธีม และสิทธิ์เข้าเล่นในแต่ละห้อง เมื่อกด “ออกจากห้อง” ระบบจะยกเลิกความพร้อมหรือคำขอเล่นอีกครั้งของคุณ คุณยังกลับมาที่นั่งเดิมได้ด้วยรหัสห้องในเบราว์เซอร์นี้ หากใช้เครื่องร่วมกัน ให้เลือก “ลบสิทธิ์กลับเข้าเล่นบนเครื่องนี้” ก่อนยืนยันและปิดแท็บอื่นที่เปิดห้องนี้ไว้ด้วย เมื่อลบสิทธิ์หรือล้างข้อมูลเว็บไซต์แล้ว รหัสห้องอย่างเดียวจะใช้กลับมาเป็นผู้เล่นคนเดิมไม่ได้',
            'Your browser tries to remember your language, theme and seat in each room. “Leave room” cancels your readiness or pending rematch request. Your seat stays reserved so you can return with the room code in the same browser. On a shared device, select “Remove my saved access on this device” before confirming and close other tabs for that room. After removing access or clearing site data, the room code alone won’t restore your seat.',
          )}
        </p>
        <p>
          {t(
            'เซิร์ฟเวอร์ใช้ค่าที่แปลงจาก IP ในหน่วยความจำเพื่อจำกัดจำนวนคำขอ ประวัติเกมไม่บันทึก IP โดยตรง ผู้ให้บริการโฮสต์และฐานข้อมูลอาจประมวลผลข้อมูลการเชื่อมต่อตามนโยบายของตน',
            'The server uses a value derived from your IP address in memory to limit requests. Game history omits raw IP addresses. Hosting and database providers may process connection data under their own policies.',
          )}
        </p>
        {!ONLINE_ENABLED && (
          <div className="callout note">
            {t(
              'โหมดออนไลน์ปิดอยู่ เว็บยังจำภาษาและธีมบนอุปกรณ์นี้ได้',
              'Online play is off. This device can still remember your language and theme.',
            )}
          </div>
        )}
      </section>

      <section className="t-section" id="faq">
        <h2>{t('9. คำถามที่พบบ่อย', '9. FAQ')}</h2>
        <h3>{t('ทำไมคะแนนของตำแหน่งเดิมเปลี่ยนไปมา', 'Why does the score of the same position change?')}</h3>
        <p>
          {t(
            'คะแนนขึ้นกับความลึกที่ค้นได้ ความลึกคี่มักให้คะแนนสูงกว่าความลึกคู่ ควรเทียบคะแนนจากการคิดรอบเดียวกันเท่านั้น ส่วนอันดับของตามักคงเดิม',
            'The score depends on the depth reached, and odd depths tend to score higher than even ones. Only compare scores from the same run; the ranking of moves is usually stable.',
          )}
        </p>
        <h3>{t('ทำไมตัวช่วยไม่แนะนำตาที่อยู่ไกลจากหมาก', 'Why does the advisor never suggest a far-away move?')}</h3>
        <p>
          {t(
            'ตัวช่วยพิจารณาเฉพาะจุดที่ห่างจากหมากเดิมไม่เกิน 2 ช่อง เพื่อให้คิดได้ทันเวลา',
            'It only considers points within 2 steps of an existing stone, so that it can answer in time.',
          )}
        </p>
        <h3>{t('ให้คิดนานขึ้นแล้วทำไมลึกขึ้นนิดเดียว', 'Why does much more time give only a little more depth?')}</h3>
        <p>
          {t(
            'แต่ละชั้นที่ลึกขึ้นต้องค้นมากกว่าชั้นก่อนหลายเท่า เวลาเพิ่มสิบเท่าจึงมักได้เพิ่มแค่ 1–2 ชั้น',
            'Each extra ply costs several times more than the one before, so ten times the time usually buys only 1–2 plies.',
          )}
        </p>
        <h3>{t('ปิดหน้าเว็บแล้วเกมหายไหม', 'Is my game kept if I close the page?')}</h3>
        <p>
          {t(
            'หาย เกมบนเครื่องเดียวไม่ถูกบันทึก ถ้ารีเฟรชหรือปิดหน้าต้องเริ่มใหม่',
            'No. A local game is not saved; refreshing or closing the page starts over.',
          )}
        </p>
        <div className="hero-actions">
          <Link to="/play" className="btn primary">
            {t('เริ่มเล่น', 'Start playing')}
          </Link>
          <Link to="/analyze" className="btn">
            {t('ไปหน้าวิเคราะห์', 'Go to Analyze')}
          </Link>
        </div>
      </section>
    </main>
  );
}
