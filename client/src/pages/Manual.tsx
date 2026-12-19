// The user manual (/manual): how to use each page, and what online games record (#privacy).
import { Link } from 'react-router-dom';
import { ONLINE_ENABLED } from '../online/flag.ts';
import { useLang } from '../i18n.tsx';

/** The user manual. */
export default function Manual() {
  const { t } = useLang();
  const U = ({ th, en }: { th: string; en: string }) => <span className="ui">{t(th, en)}</span>;
  const toc: [string, string][] = [
    ['nav', t('1. การนำทางในเว็บ', '1. Getting around')],
    ['rules', t('2. กติกา', '2. Rules')],
    ['play', t('3. เล่นกับเพื่อน', '3. Play with a friend')],
    ['next', t('4. ตาต่อไป', '4. Next move')],
    ['score', t('5. อ่านคะแนน', '5. Reading the score')],
    ['tree', t('6. ต้นไม้เกม', '6. Game tree')],
    ['other', t('7. หน้าอื่น ๆ', '7. Other pages')],
    ['privacy', t('8. ข้อมูลที่เว็บเก็บ', '8. What the site records')],
    ['faq', t('9. คำถามที่พบบ่อย', '9. FAQ')],
  ];
  return (
    <main className="page manual-page">
      <span className="tag">{t('คู่มือการใช้งาน', 'User manual')}</span>
      <h1>{t('วิธีใช้เว็บนี้', 'How to use this site')}</h1>
      <p className="muted intro">
        {t(
          'เว็บนี้มีสองส่วนหลัก: กระดานสำหรับเล่นหมากห้าตัวกับเพื่อน และตัวช่วยที่ประเมินว่าตาต่อไปควรวางตรงไหน',
          'This site has two main parts: a board for playing five in a row with a friend, and an advisor that estimates where to play next.',
        )}
      </p>
      <nav className="toc">
        {toc.map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>

      <section className="t-section" id="nav">
        <h2>{t('1. การนำทางในเว็บ', '1. Getting around')}</h2>
        <p>
          {t(
            'แถบเมนูอยู่ด้านบนของทุกหน้าและติดอยู่กับจอเมื่อเลื่อนลง บนจอแคบเมนูจะอยู่แถวที่สอง ใต้ชื่อเว็บ',
            'The menu bar sits at the top of every page and stays in view as you scroll. On a narrow screen the menu is on a second row, under the site name.',
          )}
        </p>
        <ul className="t-list">
          <li>
            <b>{t('กลับหน้าแรก', 'Back to the home page')}</b>{' '}
            {t(
              'กดเมนู "หน้าแรก" หรือกดชื่อเว็บและรูปหมากดำ-ขาวที่มุมซ้ายบน',
              'press the "Home" menu item, or the site name and the black-and-white stones at the top left.',
            )}
          </li>
          <li>
            <U th="เล่น" en="Play" />{' '}
            {t('กระดานสำหรับเล่นกับเพื่อน สองคน หรือ 3–8 คน', 'the board for playing with friends: two players, or 3–8.')}
          </li>
          <li>
            <U th="ทฤษฎี" en="Theory" /> {t('อธิบายวิธีคิดของตัวช่วย', 'how the advisor thinks.')}
          </li>
          <li>
            <U th="รูปแบบหมาก" en="Patterns" /> {t('คลังรูปแบบที่ควรรู้', 'the shapes worth knowing.')}
          </li>
          <li>
            <U th="ตาต่อไป" en="Next move" /> {t('จัดกระดานแล้วขอคำแนะนำ', 'set up a board and ask for advice.')}
          </li>
          <li>
            <b>TH / EN</b> {t('มุมขวาบน สลับภาษาไทยกับอังกฤษ', 'at the top right, switches between Thai and English.')}
          </li>
          <li>
            <b>{t('ท้ายหน้า', 'Page footer')}</b>{' '}
            {t(
              'มีลิงก์ไป "คู่มือการใช้งาน" (หน้านี้) และ "แหล่งอ้างอิง"',
              'has links to the "User manual" (this page) and the "References".',
            )}
          </li>
          <li>{t('เมนูของหน้าที่เปิดอยู่จะมีพื้นหลังเด่นกว่าเมนูอื่น', 'The menu item of the current page is highlighted.')}</li>
          <li>
            {t(
              'แถบหัวข้อใต้ชื่อหน้านี้และหน้าทฤษฎีกดเพื่อกระโดดไปหัวข้อนั้นได้ และปุ่มย้อนกลับของเบราว์เซอร์ใช้ได้ตามปกติ',
              'The list of sections under the title of this page and of the Theory page jumps to each section, and the browser’s back button works as usual.',
            )}
          </li>
        </ul>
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
            'เมนู "เล่น" ใช้เล่นสองคนบนเครื่องเดียว ผลัดกันแตะกระดาน',
            'The "Play" menu is for two players on one device, taking turns on the same screen.',
          )}
        </p>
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
            <b>{t('วิเคราะห์ตำแหน่งนี้', 'Analyze this position')}</b>{' '}
            {t('เปิดกระดานปัจจุบันในหน้า "ตาต่อไป"', 'opens the current board on the "Next move" page.')}
          </li>
        </ul>
        <h3>{t('คำแนะนำตาต่อไประหว่างเล่น', 'Next-move advice during play')}</h3>
        <p>
          {t(
            'ติ๊ก "แสดงคำแนะนำตาต่อไป" ในหน้าตั้งค่าหรือในแผงข้างกระดาน เปิดหรือปิดได้ทุกเมื่อ เมื่อเปิด กระดานจะแสดงวงกลมสีม่วงพร้อมอันดับ 1–5 สำหรับฝ่ายที่กำลังจะเดิน และเลือกเวลาคิดได้ตั้งแต่ 0.3 ถึง 30 วินาที',
            'Tick "Show next-move advice" on the setup screen or in the panel beside the board; it can be switched at any time. When on, the board shows purple circles ranked 1–5 for the side to move, and the thinking time can be set from 0.3 to 30 seconds.',
          )}
        </p>
        <p className="muted small">
          {t(
            'ทั้งสองคนเห็นคำแนะนำเดียวกัน เพราะใช้จอเดียวกัน และนาฬิกายังเดินระหว่างที่ตัวช่วยคิด',
            'Both players see the same advice, since they share a screen, and the clock keeps running while the advisor thinks.',
          )}
        </p>
        <div className="callout note">
          {ONLINE_ENABLED
            ? t(
                'เล่นออนไลน์: สร้างห้องจากหน้า "เล่น" แล้วส่งรหัส 5 ตัวหรือลิงก์ให้เพื่อน ในห้องออนไลน์เปิดคำแนะนำตาต่อไปได้เช่นกัน โดยจะแสดงเฉพาะตาของคุณและเฉพาะบนเครื่องของคุณ เพื่อนไม่เห็น ระหว่างเล่นกด "ขอเวลานอก" เพื่อขอหยุดนาฬิกา 5 ถึง 60 วินาทีได้ เพื่อนมีเวลา 5 วินาทีในการตอบและเกมเดินต่อระหว่างนั้น ถ้าเพื่อนตกลง นาฬิกาทั้งสองฝ่ายจะหยุดและกระดานจะถูกซ่อนจนหมดเวลา ถ้ามีผู้ชม จะเห็นจำนวนผู้ชมใต้รหัสห้อง เกมออนไลน์ถูกบันทึกแบบไม่ระบุตัวตนเพื่อการวิเคราะห์ (ตาเดิน เวลาที่ใช้ และการใช้คำแนะนำ)',
                'Online: create a room from the "Play" page and send the 5-character code or the link to your friend. Next-move advice works in an online room too: it shows on your turns only and on your device only, so your friend does not see it. During play, "Ask for a time-out" requests a stop of 5 to 60 seconds: your friend has 5 seconds to answer while play goes on, and if they agree both clocks stop and the board is hidden until the time is up. If anyone is watching, the number of spectators is shown under the room code. Online games are logged anonymously for analysis (moves, time taken and use of advice).',
              )
            : t(
                'การเล่นออนไลน์จากคนละเครื่องด้วยรหัสห้องยังไม่เปิดให้ใช้',
                'Playing online from two devices with a room code is not open yet.',
              )}
        </div>

        <h3>{t('เล่น 3–8 คน', '3–8 players')}</h3>
        <p>
          {t(
            'ในหน้า "เล่น" กด "เล่นหลายคน →" แล้วเลือกจำนวนผู้เล่น 3 ถึง 8 คน ใช้กระดาน 15×15 เหมือนเดิม แต่ละคนมีหมากสีของตัวเอง: ผู้เล่น 1 ดำ 2 ขาว 3 แดง 4 น้ำเงิน 5 เขียว 6 ม่วง 7 ส้ม 8 ฟ้า เดินตามลำดับ 1, 2, 3, … แล้ววนกลับมาที่ 1 ใครเรียงสีของตัวเองครบห้าก่อนชนะ ถ้ากระดานเต็มโดยไม่มีใครเรียงห้าเป็นเสมอ',
            'On the "Play" page press "Play with 3–8 →" and choose 3 to 8 players. The board is the same 15×15; each player has a stone color: player 1 black, 2 white, 3 red, 4 blue, 5 green, 6 purple, 7 orange, 8 cyan. Players move in order 1, 2, 3, … and back to 1. The first to line up five of their own color wins; a full board with no five is a draw.',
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
            {t('เหมือนเกมสองคน แต่ไม่มีนาฬิกา', 'as in a two-player game, but no clock.')}
          </li>
        </ul>
        {ONLINE_ENABLED && (
          <div className="callout note">
            {t(
              'เล่นคนละเครื่อง: ในการ์ด "คนละเครื่อง (ออนไลน์)" กดปุ่มสร้างห้อง แล้วส่งรหัสหรือลิงก์ให้เพื่อน ทุกคนเล่นจากเครื่องของตัวเอง เกมเริ่มเองเมื่อครบทุกที่นั่ง หรือผู้เล่น 1 (คนสร้างห้อง) กดเริ่มก่อนได้เมื่อมีอย่างน้อย 3 คน (ห้องตั้งแต่ 4 คนขึ้นไป) ถ้าผู้เล่น 1 หลุดไปเกิน 30 วินาที ใครในห้องก็กดเริ่มได้ กด "ออกจากเกมนี้" เพื่อออก: หมากของคุณยังอยู่บนกระดานแต่จะไม่ได้เดินอีก และถ้าเหลือผู้เล่นคนเดียว คนนั้นชนะ ผู้เล่นที่หลุดการเชื่อมต่อเกิน 30 วินาทีจะถูกข้ามตาเมื่อตานั้นรอมาแล้ว 15 วินาที และกลับมาเล่นต่อได้เมื่อเชื่อมต่อใหม่ จบเกมแล้วใครก็กด "เริ่มเกมใหม่" ได้ และคนเดินก่อนจะวนไปทีละที่นั่ง คนที่เข้าห้องหลังเกมเริ่มหรือหลังห้องเต็มจะเป็นผู้ชม ห้องหลายคนไม่มีนาฬิกา ไม่มีการย้อนตาและเวลานอก คำแนะนำตาต่อไปแสดงเฉพาะตาของคุณและเฉพาะบนเครื่องของคุณ',
              'Separate devices: in the "Separate devices (online)" card press the create button, then send the code or the link to your friends; everyone plays on their own device. The game starts by itself when every seat is taken, or player 1 (who created the room) can start it early once at least 3 are in (rooms of 4 or more). If player 1 has been away for 30 seconds, anyone in the room can start it. "Leave this game" takes you out: your stones stay on the board but you move no more, and if one player is left, they win. A player who has been disconnected for 30 seconds loses their turn once it has waited 15 seconds, and can carry on when they are back. After a game anyone can press "New game", and the first mover moves round one seat. Anyone who opens the room after the game has started or once it is full watches as a spectator. Rooms for 3–8 players have no clocks, no take-backs and no time-outs. Next-move advice shows on your turns only and on your device only.',
            )}
          </div>
        )}
      </section>

      <section className="t-section" id="next">
        <h2>{t('4. ตาต่อไป', '4. Next move')}</h2>
        <p>
          {t(
            'เมนู "ตาต่อไป" ใช้จัดกระดานตามเกมที่เล่นอยู่ (ที่นี่หรือที่อื่น) แล้วให้ตัวช่วยประเมินว่าควรวางตรงไหน หน้านี้เริ่มจากกระดานว่าง',
            'The "Next move" menu lets you set up the board from a game you are playing (here or elsewhere) and ask the advisor where to play. It starts with an empty board.',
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
              '"สลับสี" วางดำกับขาวสลับกันตามลำดับการเดิน ถ้าจะจัดกระดานเองให้เลือกสีหมากหรือ "ลบ" แล้วระบบจะนับจำนวนหมากเพื่อดูว่าถึงตาใคร "ย้อนการแก้ไข" ยกเลิกการแก้ไขครั้งล่าสุด',
              '"Alternate" places Black and White in turn. To set up freely pick a color or "Erase"; the side to move is then worked out from the stone count. "Undo edit" takes back the last change.',
            )}
          </li>
          <li>{t('คลิกหมากที่วางแล้วเพื่อลบ', 'Click a stone to remove it.')}</li>
          <li>
            <b>{t('เวลาคิด', 'Time limit')}</b>{' '}
            {t(
              'ยิ่งนาน ตัวช่วยยิ่งมองล่วงหน้าได้ลึก แถบสีม่วงแสดงเวลาที่ใช้ไป กด "หยุดคิด" เพื่อใช้คำตอบล่าสุดได้',
              'the longer, the deeper the advisor looks ahead. The purple bar shows the time used; "Stop" keeps the latest answer.',
            )}
          </li>
          <li>
            {t('กด', 'Press')} <U th="ลงตาที่แนะนำ" en="Play the suggested move" />{' '}
            {t('หรือคลิกแถวในรายการเพื่อเดินตานั้น', 'or click a row in the list to play that move.')}
          </li>
        </ol>
        <ul className="t-list">
          <li>
            <b>{t('สีบนกระดาน (heatmap)', 'Board heatmap')}</b>{' '}
            {t(
              'วงกลมสีม่วงบนกระดาน สีเข้มคือคะแนนสูง ตัวเลขคือ 5 อันดับแรก รายการในแท็บ "คำแนะนำ" มีตาอื่นให้ลองด้วย ปิดได้ด้วยช่องติ๊ก "สีบนกระดาน"',
              'the purple circles on the board. Darker means a higher score; the numbers are the top five, and the list in the "Suggestions" tab has more moves to try. The "Board heatmap" checkbox hides them.',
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
              'เปิดการ์ดด้านบนกระดาน แล้วเลือกรูป ลากมาวาง วางจากคลิปบอร์ด (Ctrl/Cmd + V) หรือกด "เปิดกล้อง" แล้วถ่ายรูปกระดานหรือหน้าจอ (เบราว์เซอร์จะขออนุญาตใช้กล้องครั้งแรก ถ้าเครื่องมีหลายกล้อง เช่น กล้องหน้า กล้องหลังหลายเลนส์ กล้อง iPhone หรือ Desk View บน Mac เลือกได้จากรายการ "กล้อง" ถ้ากล้องรองรับ จะมีแถบปรับซูมและปุ่ม "เปิดแฟลช" ติ๊ก "ปรับแสงเอง" เพื่อปรับให้ภาพมืดหรือสว่างขึ้น (เฉพาะเบราว์เซอร์ที่รองรับ) หรือ "โหมดกลางคืน" เมื่อถ่ายในที่มืด ระบบจะรวมหลายเฟรมให้ภาพสว่างและเนียนขึ้น ต้องถือนิ่งราว 1 วินาที ตอนกดถ่ายจะมีเสียงชัตเตอร์ (ไม่มีเสียงถ้า iPhone เปิดสวิตช์ปิดเสียง) และสั่นถ้าเครื่องรองรับ ให้กระดานอยู่ในภาพครบและถ่ายตรงจากด้านบน) รูปต้องเป็นกระดานหมากดำ-ขาว 15×15 กด "อ่านกระดาน" แล้วดูผลของแต่ละด่าน เส้นสีฟ้าบนรูปคือตารางที่คำนวณจากมุมที่โมเดลระบุ ถ้าไม่ทับเส้นกระดานจริง แปลว่าโมเดลระบุมุมผิด ถ้ามีวงสีส้ม แปลว่าควรตรวจจุดนั้นกับรูป กด "ตัดเฉพาะกระดานแล้วอ่านใหม่" เพื่อให้อ่านอีกรอบจากรูปที่ตัดเฉพาะกระดานได้ กด "ใช้กระดานนี้" แล้วแตะแก้ได้ การ์ดนี้ขึ้นเฉพาะเมื่อ server ตั้งค่าโมเดลไว้แล้ว',
              'open the card above the board, then choose, drop or paste (Ctrl/Cmd + V) a screenshot of a 15×15 black-and-white board, or press "Open the camera" and photograph the board or a screen (the browser asks for camera permission the first time; if the device has several cameras, such as front and back, several back lenses, or an iPhone or Desk View on a Mac, pick one from the "Camera" list; a zoom slider and a "Flash on" button appear when the camera supports them; tick "Adjust exposure" to make the picture darker or brighter (where the browser allows it), or "Night mode" in the dark, which combines several frames into a brighter, cleaner photo (hold still for about a second); the shutter clicks (silent when an iPhone is switched to silent) and buzzes where the device can; keep the whole board in view and shoot from straight above). Press "Read the board" and see what each gate found. The blue lines over the picture are the grid worked out from the corners the model pointed at; if they miss the real lines, the corners are wrong. Orange rings mark points to compare with the picture. "Crop to the board and read again" reads it once more from the board cut out of the picture. Press "Use this board" and tap to fix any point. The card only appears when the server has a model set up.',
            )}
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
            'ในหน้า "ตาต่อไป" กดแท็บ "ต้นไม้เกม" เพื่อดู game tree 2 ชั้นจากตำแหน่งปัจจุบัน',
            'On the "Next move" page, the "Game tree" tab shows a 2-ply game tree from the current position.',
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
          <li>{t('เส้นหนาสีม่วงคือแนวที่ดีที่สุดของทั้งสองฝ่าย', 'The thick purple line is best play for both sides.')}</li>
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
              'คลังรูปแบบที่ควรรู้ เช่น สี่เปิด สามเปิด และ fork กด "ลองบนกระดานวิเคราะห์" เพื่อเปิดรูปแบบนั้นในหน้า "ตาต่อไป"',
              'the shapes worth knowing, such as the open four, open three and forks. "Try on the analysis board" opens a shape on the "Next move" page.',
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
            <b>TH / EN</b>{' '}
            {t(
              'ปุ่มมุมขวาบนสลับภาษา เว็บจะจำภาษาที่เลือกไว้',
              'the top-right buttons switch language; the choice is remembered.',
            )}
          </li>
          <li>{t('โหมดมืดเปลี่ยนตามการตั้งค่าของเครื่องโดยอัตโนมัติ', 'Dark mode follows your device setting automatically.')}</li>
        </ul>
      </section>

      <section className="t-section" id="privacy">
        <h2>{t('8. ข้อมูลที่เว็บเก็บ', '8. What the site records')}</h2>
        <p>
          {t(
            'เว็บนี้เก็บ log เฉพาะการเล่นเกมออนไลน์ เพื่อดูสถิติว่าเกมถูกเล่นอย่างไร ไม่มีการเก็บข้อมูลส่วนตัว',
            'This site keeps a log of online games only, to see how the game is played. It does not store personal data.',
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
              'เหตุการณ์ในห้อง: สร้างห้อง เข้าห้อง ขอย้อนตาและคำตอบ ขอเวลานอกและคำตอบ ยอมแพ้ หมดเวลา ขอเล่นอีกครั้ง และผลของเกม (ใครชนะ ชนะแบบไหน ตาเดินทั้งหมด เวลาเริ่มและเวลาจบ) ส่วนห้อง 3–8 คนบันทึกการเริ่มเกม การออกจากเกม การข้ามตาผู้เล่นที่หลุด และการเริ่มเกมใหม่ด้วย แต่ละรายการระบุด้วยว่ามาจากเว็บจริงหรือเว็บทดสอบ',
              'Room events: creating and joining, undo requests and answers, time-out requests and answers, resignation, running out of time, rematch requests and the result (who won and how, all the moves, and when the game started and ended); in 3–8 player rooms also the start of a game, leaving a game, turns passed for a disconnected player, and new games. Each record also says whether it came from the real site or a test copy.',
            )}
          </li>
          <li>
            {t(
              'การตั้งค่าห้อง: เวลาคิดต่อคนและใครเดินก่อน หรือจำนวนผู้เล่นของห้อง 3–8 คน',
              'Room settings: thinking time per player and who moves first, or the number of players in a 3–8 player room.',
            )}
          </li>
        </ul>
        <h3>{t('ระหว่างที่ห้องยังอยู่', 'While a room exists')}</h3>
        <p>
          {t(
            'ห้องออนไลน์เก็บไว้บนเซิร์ฟเวอร์จนไม่มีการเล่นครบ 24 ชั่วโมงแล้วจึงถูกลบ ห้องเก็บตัวเกมเอง (ตาเดิน นาฬิกา สถานะ) เวลาที่ผู้เล่นแต่ละคนเชื่อมต่อล่าสุด (สำหรับจุดสถานะออนไลน์) และรหัสยืนยันที่นั่งกับรหัสของผู้ชมในรูปที่ถูกแปลงแบบย้อนกลับไม่ได้ (SHA-256) เพื่อรู้ว่าใครถือที่นั่งไหนและมีผู้ชมกี่คน เว็บไม่เก็บรหัสเหล่านี้ในรูปเดิม และไม่มีส่วนใดของข้อมูลนี้ถูกเขียนลง log เว็บนี้ไม่มีรหัสผ่านให้เก็บ',
            'An online room is kept on the server until it has gone 24 hours without play, then it is deleted. It holds the game itself (moves, clocks, status), when each player last checked in (for the online dot), and the seat keys and spectator keys in a form that cannot be turned back (SHA-256), only to know who holds which seat and how many are watching. The keys themselves are never stored, and none of this goes into the log. The site has no passwords to store.',
          )}
        </p>
        <h3>{t('สิ่งที่ไม่บันทึก', 'What is not recorded')}</h3>
        <ul className="t-list">
          <li>
            {t(
              'ชื่อ อีเมล หรือบัญชีผู้ใช้ เว็บนี้ไม่มีระบบสมัครสมาชิก',
              'Names, e-mail addresses or accounts. The site has no sign-up.',
            )}
          </li>
          <li>
            {t(
              'IP address และข้อมูลอุปกรณ์หรือเบราว์เซอร์ (เพื่อกันการใช้งานในทางที่ผิด เซิร์ฟเวอร์นับจำนวนคำขอต่อการเชื่อมต่อเป็นเวลาไม่กี่นาที โดยใช้ IP ที่ถูกแปลงจนย้อนกลับไม่ได้และอยู่ในหน่วยความจำเท่านั้น ไม่ถูกเขียนลง log หรือฐานข้อมูล)',
              'IP addresses, and device or browser details. (To stop abuse, the server counts requests per connection for a few minutes, using a scrambled form of the IP address that exists only in memory; it is never written to the log or the database.)',
            )}
          </li>
          <li>
            {t(
              'เกมที่เล่นบนเครื่องเดียว (สองคนหรือ 3–8 คน) และการใช้หน้า "ตาต่อไป" ทำงานในเบราว์เซอร์ของคุณเท่านั้น ไม่ได้ส่งออกไปที่ใด ยกเว้นเมื่อคุณนำเข้ากระดานจากรูป: รูปจะถูกส่งไปให้ผู้ให้บริการโมเดล (Google Gemini) อ่าน ถ้าใช้กล้อง ภาพจากกล้องอยู่ในเบราว์เซอร์เท่านั้น จะส่งเฉพาะรูปที่กดถ่าย และกล้องปิดทันทีหลังถ่ายหรือปิดการ์ด เว็บนี้ไม่เก็บและไม่บันทึกรูป แต่ผู้ให้บริการอาจนำไปปรับปรุงบริการและให้คนตรวจดูได้ จึงไม่ควรส่งรูปที่มีข้อมูลส่วนตัว',
              'Games played on one device (two players or 3–8), and use of the "Next move" page. Both run only in your browser and nothing is sent anywhere, except when you import a board from a picture: the picture is sent to the model provider (Google Gemini) to be read. With the camera, the live view stays in your browser, only the photo you take is sent, and the camera switches off as soon as the photo is taken or the card is closed. This site does not store or log it, but the provider may use it to improve its service and people may review it, so do not send pictures with personal information.',
            )}
          </li>
        </ul>
        <h3>{t('สิ่งที่เก็บในเบราว์เซอร์ของคุณ', 'What is kept in your browser')}</h3>
        <ul className="t-list">
          <li>{t('ภาษาที่เลือก (ไทยหรืออังกฤษ)', 'The language you chose (Thai or English).')}</li>
          <li>
            {t(
              'รหัสยืนยันที่นั่งของห้องออนไลน์ที่คุณเข้า เพื่อให้รีเฟรชหน้าแล้วเล่นต่อได้ รหัสนี้สุ่มขึ้นใหม่ทุกห้องและไม่ผูกกับตัวคุณ',
              'A seat key for each online room you join, so a refresh keeps your seat. It is random for every room and is not tied to you.',
            )}
          </li>
        </ul>
        <p className="muted small">
          {t(
            'log ผูกกับรหัสห้องแบบสุ่มเท่านั้น จึงระบุตัวผู้เล่นไม่ได้ ห้องที่ไม่มีการเล่นจะถูกลบใน 24 ชั่วโมง ส่วน log ถูกเก็บไว้เพื่อการวิเคราะห์ ผู้ให้บริการโฮสต์เว็บและฐานข้อมูลประมวลผล IP เพื่อรับส่งข้อมูลตามปกติของอินเทอร์เน็ต แต่เว็บนี้ไม่ได้บันทึก IP ลงใน log ของตัวเอง',
            'The log is tied only to a random room code, so it cannot identify a player. Idle rooms are deleted after 24 hours; the log is kept for analysis. The hosting and database providers handle IP addresses to deliver traffic, as on any website, but this site does not write IP addresses into its own log.',
          )}
        </p>
        {!ONLINE_ENABLED && (
          <div className="callout note">
            {t(
              'ตอนนี้โหมดออนไลน์ยังไม่เปิด จึงยังไม่มีการบันทึกใด ๆ',
              'Online play is not open yet, so nothing is being recorded at the moment.',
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
            {t('ไปหน้าตาต่อไป', 'Go to Next move')}
          </Link>
        </div>
      </section>
    </main>
  );
}
