// The sources page (/references): books, papers and software the site is built on.
import { Link } from 'react-router-dom';
import { sup } from '../components/Sup.tsx';
import { useLang } from '../i18n.tsx';

/** The list of sources. */
export default function References() {
  const { t } = useLang();
  return (
    <main className="page refs-page">
      <span className="tag">{t('อ้างอิง', 'References')}</span>
      <h1>{t('แหล่งที่มาของเนื้อหา', 'Sources')}</h1>
      <p className="muted intro">
        {t(
          'เนื้อหาทฤษฎีหลักมาจากสไลด์ประกอบตำราและสื่อการสอนของวิชาด้านล่าง เว็บนี้ทำขึ้นเพื่อการศึกษา ไม่ใช่เชิงพาณิชย์',
          'The core theory comes from the textbook slides and course materials listed below. This site was made for educational, non-commercial purposes.',
        )}
      </p>

      <section className="refs-block">
        <h2>{t('แหล่งข้อมูลหลัก', 'Primary sources')}</h2>
        <ol className="refs-list">
          <li>
            <p className="cite">
              Russell, S. <i>Game playing</i> (Chapter 6) [Lecture slides]. {t('สไลด์ประกอบตำรา', 'Slides accompanying')}{' '}
              <i>Artificial Intelligence: A Modern Approach</i> (2nd ed.).{' '}
              <a href="http://aima.eecs.berkeley.edu/slides-pdf/" target="_blank" rel="noreferrer">
                aima.eecs.berkeley.edu/slides-pdf
              </a>
            </p>
            <p className="muted small">
              {sup(
                t(
                  'ใช้เป็นแหล่งของ: ประเภทของเกม (สองคน ไม่มีการสุ่ม เห็นข้อมูลครบ), แนวคิดและคุณสมบัติของ minimax (หาคำตอบได้เมื่อ tree จำกัด, ดีที่สุดเมื่อคู่แข่งเล่นดีที่สุด, เวลา O(bᵐ), หน่วยความจำ O(bm)), ต้นไม้ตัวอย่าง 2 ply ค่า 3, 12, 8 / 2, 4, 6 / 14, 5, 2 และการตัดกิ่งในต้นไม้นั้น, ความหมายของ α และ β, คุณสมบัติ O(b^(m/2)) เมื่อเรียงลำดับสมบูรณ์แบบ, ตัวอย่างงบเวลา 100 วินาที × 10⁴ node/วินาที, cutoff test, evaluation function แบบผลรวมถ่วงน้ำหนัก, ข้อสังเกตว่าค่าที่แน่นอนของ Eval ไม่สำคัญ และ quiescence search',
                  'Source for: the kind of game (two players, deterministic, perfect information); the idea and properties of minimax (complete if the tree is finite, optimal against an optimal opponent, O(bᵐ) time, O(bm) space); the 2-ply example tree 3, 12, 8 / 2, 4, 6 / 14, 5, 2 and the pruning in it; the meaning of α and β; the O(b^(m/2)) property with perfect ordering; the 100 s × 10⁴ nodes/s budget example; cutoff tests; weighted-sum evaluation functions; the remark that exact Eval values do not matter; and quiescence search.',
                ),
              )}
            </p>
          </li>
          <li>
            <p className="cite">
              Russell, S., &amp; Norvig, P. (2003). <i>Artificial Intelligence: A Modern Approach</i> (2nd ed.), Chapter
              6. Prentice Hall.
            </p>
            <p className="muted small">
              {t(
                'ฉบับของตำราที่ชุดสไลด์ข้างต้นใช้ เลขบทในเว็บนี้ (บทที่ 6) จึงเป็นเลขบทของฉบับที่ 2',
                'The edition the slides above follow, so the chapter number used on this site (Chapter 6) is the 2nd edition’s.',
              )}
            </p>
          </li>
          <li>
            <p className="cite">
              Russell, S., &amp; Norvig, P. (2020). <i>Artificial Intelligence: A Modern Approach</i> (4th ed.), Chapter
              5: Adversarial Search and Games. Pearson.
            </p>
            <p className="muted small">
              {t(
                'ฉบับปัจจุบัน ซึ่งเป็นฉบับที่เว็บไซต์ของตำราแสดงอยู่ เนื้อหา game playing ย้ายมาอยู่บทที่ 5 ระบุไว้เพื่อให้หาเนื้อหาเดียวกันในฉบับใหม่ได้ เว็บไซต์ของตำรา: ',
                'The current edition, the one shown on the book’s website, where game playing moved to Chapter 5. Listed so the same material can be found in the new edition. Book website: ',
              )}
              <a href="https://aima.cs.berkeley.edu/" target="_blank" rel="noreferrer">
                aima.cs.berkeley.edu
              </a>
            </p>
          </li>
        </ol>
        <h3>{t('สื่อการสอนของวิชา', 'Course materials')}</h3>
        <ol className="refs-list" start={4}>
          <li>
            <p className="cite">
              Sinthupinyo, S. (2026). <i>2110477 Artificial Intelligence (1/2026)</i> [Course website]. Chulalongkorn
              University.{' '}
              <a
                href="https://sites.google.com/view/ssukree/courses/2110477-artificial-intelligence-12026"
                target="_blank"
                rel="noreferrer"
              >
                {t('หน้าวิชา', 'Course page')}
              </a>
            </p>
            <p className="muted small">
              {t(
                'กำหนดขอบเขตของโปรเจกต์ (หัวข้อ 4–9 และ Neuro-Symbolic AI) และลิงก์ไปยังตำราและชุดสไลด์ข้างต้น notebook ของหัวข้อ Game Playing ในวิชา (Tic Tac Toe ที่ค้นด้วย minimax ทั้งต้น และ Connect Four ที่ใช้ α–β กับ depth limit และ utility จากจำนวนหมากในช่องที่ยังไม่ถูกขวาง) ครอบคลุมแนวคิดเดียวกับข้อ 2–6 ของหน้าทฤษฎี โค้ดของเว็บนี้เขียนขึ้นเองแยกจาก notebook เหล่านั้น',
                'Sets the project’s scope (topics 4–9 and neuro-symbolic AI) and links the textbook and slides above. The course’s game-playing notebooks (Tic Tac Toe, searched with full minimax, and Connect Four, with α–β, a depth limit and a utility from the stones in windows not yet blocked) cover the same ideas as sections 2–6 of the Theory page. This site’s code was written separately from them.',
              )}
            </p>
          </li>
          <li>
            <p className="cite">
              <i>{t('ปฏิบัติการ Neuro-Symbolic AI: LLM ร่วมกับ Z3', 'Neuro-Symbolic AI lab: an LLM together with Z3')}</i>{' '}
              [Colab notebook]. 2110477 Artificial Intelligence (1/2026), Chulalongkorn University.
            </p>
            <p className="muted small">
              {t(
                'ที่มาของโครงสร้างการอ่านกระดานจากรูปในหน้าทฤษฎีข้อ 10: ให้โมเดลแปล → ตรวจเป็นด่าน → ส่ง feedback กลับ, การทดสอบความสม่ำเสมอ, ตารางว่าความผิดพลาดของโมเดลแบบไหนตรวจจับได้หรือไม่ได้ และข้อจำกัดที่ข้อเท็จจริงซึ่งแต่งขึ้นแต่ไม่ขัดกับกฎผ่านทุกด่าน',
                'Source for the structure of the board reading in section 10 of the Theory page: the model translates, gates check, feedback goes back; the consistency test; the table of which model mistakes can and cannot be caught; and the limit that a made-up fact that breaks no rule passes every gate.',
              )}
            </p>
          </li>
        </ol>
        <h3>Neuro-Symbolic AI</h3>
        <ol className="refs-list" start={6}>
          <li>
            <p className="cite">
              Pan, L., Albalak, A., Wang, X., &amp; Wang, W. Y. (2023). Logic-LM: Empowering Large Language Models with
              Symbolic Solvers for Faithful Logical Reasoning. <i>Findings of EMNLP 2023</i>.
            </p>
            <p className="muted small">
              {t(
                'แนวคิดของการอ่านกระดานจากรูป: ให้โมเดลแปลข้อมูลเป็นรูปแบบที่ตรวจได้ แล้วให้ฝั่ง symbolic ตรวจและส่ง feedback กลับ',
                'The idea behind reading a board from a picture: the model translates into a form that can be checked, and the symbolic side checks it and sends feedback.',
              )}
            </p>
          </li>
          <li>
            <p className="cite">
              Hartley, R., &amp; Zisserman, A. (2004). <i>Multiple View Geometry in Computer Vision</i> (2nd ed.),
              Chapter 4. Cambridge University Press.
            </p>
            <p className="muted small">
              {t(
                'ที่มาของการคำนวณ homography จากจุดคู่กัน 4 คู่ (มุมทั้ง 4 ของตาราง) ซึ่งใช้แปลงตำแหน่งในรูปเป็นตำแหน่งบนกระดาน',
                'Source for computing a homography from 4 point pairs (the 4 grid corners), used to turn positions in the picture into positions on the board.',
              )}
            </p>
          </li>
        </ol>
        <h3>{t('อ่านเพิ่มเติมเกี่ยวกับหมากห้าตัว', 'Further reading on five in a row')}</h3>
        <ol className="refs-list" start={8}>
          <li>
            <p className="cite">
              Allis, L. V., van den Herik, H. J., &amp; Huntjens, M. P. H. (1996). Go-Moku solved by new search
              techniques. <i>Computational Intelligence, 12</i>(1), 7–23.
            </p>
            <p className="muted small">
              {t(
                'ที่มาของข้อความว่าฝ่ายเดินก่อนชนะได้บนกระดาน 15×15 เมื่อไม่มีกติกาเสริม',
                'Source for the statement that the first player wins on a 15×15 board without extra rules.',
              )}
            </p>
          </li>
          <li>
            <p className="cite">
              Allis, L. V. (1994). <i>Searching for Solutions in Games and Artificial Intelligence</i> [PhD thesis].
              University of Limburg.
            </p>
            <p className="muted small">
              {sup(t('ที่มาของค่าประมาณขนาด game tree ราว 10⁷⁰', 'Source for the game-tree size estimate of about 10⁷⁰.'))}
            </p>
          </li>
        </ol>
      </section>

      <section className="refs-block">
        <h2>{t('ส่วนที่ทำขึ้นเองในเว็บนี้', 'Original to this site')}</h2>
        <ul className="t-list">
          <li>
            {t(
              'คำอธิบายทั้งหมดเรียบเรียงใหม่ทั้งภาษาไทยและอังกฤษ ไม่ได้คัดลอกข้อความหรือรูปจากสไลด์ ต้นไม้ตัวอย่างในหน้าทฤษฎีใช้ตัวเลขชุดเดียวกับสไลด์ แต่วาดใหม่และเขียนคำอธิบายทีละขั้นเอง',
              'All explanations were rewritten in Thai and English; no text or images were copied from the slides. The example tree on the Theory page uses the same numbers as the slides, but it was redrawn and its step-by-step commentary is this site’s own.',
            )}
          </li>
          <li>
            {t(
              'ฟังก์ชัน Eval แบบนับแนว 5 ช่อง และน้ำหนัก 1, 12, 120, 1500',
              'The line-of-five counting evaluation function and its weights 1, 12, 120, 1500.',
            )}
          </li>
          <li>
            {t(
              'การจำกัดตาที่พิจารณา (ห่างหมากไม่เกิน 2 ช่อง) คะแนนแบบเร็วสำหรับ move ordering, iterative deepening และการเขียนโค้ดในรูป negamax ซึ่งไม่ได้อยู่ในสไลด์บทที่ 6',
              'Candidate limiting (within 2 steps of a stone), the quick score for move ordering, iterative deepening, and writing the search in negamax form, none of which are in the Chapter 6 slides.',
            )}
          </li>
          <li>
            {sup(
              t(
                'การประมาณเวลาที่ต้องใช้ค้นทั้งต้น (ราว 10⁵⁷ ปี) คำนวณจากขนาด game tree 10⁷⁰ และความเร็วของตัวคำนวณในเว็บนี้ ราว 10⁵ node ต่อวินาที',
                'The estimate of the time needed to search the whole tree (about 10⁵⁷ years), computed from a game-tree size of 10⁷⁰ and this site’s engine speed of about 10⁵ nodes per second.',
              ),
            )}
          </li>
          <li>
            {t(
              'การอ่านกระดานจากรูปด้วยวิธี neuro-symbolic: คำสั่งที่ให้โมเดลระบุตำแหน่งมุมกระดานและหมาก การคำนวณตำแหน่งด้วย homography ด่านตรวจเรขาคณิตและกติกาของเกม และการเทียบผลอ่านสองรอบ ออกแบบตามโครงของ lab Neuro-Symbolic ในวิชา',
              "The neuro-symbolic board reading: the prompt that has the model point at the grid corners and the stones, placing them with a homography, the geometry and rules checks, and the comparison of two readings, designed after the structure of the course's neuro-symbolic lab.",
            )}
          </li>
          <li>
            {t(
              'ผลทดลองการอ่านรูปในหน้าทฤษฎีข้อ 10 (จำนวนจุดที่อ่านผิดของแต่ละวิธีและแต่ละโมเดล) มาจากการทดลองของเว็บนี้เอง กับรูปแคปจอและรูปถ่ายจำนวนน้อย',
              'The board-reading results in section 10 of the Theory page (points read wrong by each method and model) come from this site’s own tests, on a small number of screenshots and photos.',
            )}
          </li>
          <li>
            {t(
              'กระดาน แผนภาพ ตัวอย่างรูปแบบหมาก และ demo ทุกชิ้น',
              'The board, the diagrams, the pattern examples and every demo.',
            )}
          </li>
          <li>
            {t(
              'ตัวเลข 572 แนวคำนวณด้วยโปรแกรมในเว็บนี้และมี unit test ตรวจสอบ ส่วน 549,946 คือจำนวน node ของ game tree ทั้งต้นของ Tic-Tac-Toe ซึ่งหน้าทฤษฎีใช้เปรียบเทียบ',
              'The figure of 572 lines is computed by this site’s code and checked by a unit test; 549,946 is the number of nodes in the whole Tic-Tac-Toe game tree, which the Theory page uses for comparison.',
            )}
          </li>
        </ul>
      </section>

      <section className="refs-block">
        <h2>{t('ฟอนต์และซอฟต์แวร์', 'Fonts and software')}</h2>
        <ul className="t-list">
          <li>
            IBM Plex Sans Thai, IBM Plex Mono (IBM Corp.) · SIL Open Font License 1.1 ·{' '}
            {t('ไฟล์ฟอนต์จาก Fontsource เก็บไว้บนเว็บนี้เอง', 'font files from Fontsource, served by this site')}
          </li>
          <li>React, React Router, Vite, TypeScript, Express, MongoDB Node.js driver · MIT / Apache-2.0 License</li>
          {import.meta.env.PROD && (
            <li>
              <a className="inline-link" href="/THIRD_PARTY_NOTICES.txt" target="_blank" rel="noreferrer">
                {t('ใบอนุญาตซอฟต์แวร์และฟอนต์ที่ใช้บนหน้าเว็บ', 'Licenses for the browser app and fonts')}
              </a>
            </li>
          )}
          <li>
            Google Gemini API (gemini-robotics-er-2-preview, gemini-3.5-flash-lite, gemini-3.1-flash-lite) ·{' '}
            {t(
              'โมเดลที่ใช้อ่านรูปกระดาน ใช้ตามที่เป็น ไม่ได้ train เพิ่ม',
              'the models that read board pictures, used as they are, not trained further',
            )}
          </li>
        </ul>
      </section>

      <div className="callout note">
        {t(
          'เว็บนี้ไม่มีส่วนเกี่ยวข้องกับผู้เขียนตำราหรือสำนักพิมพ์ ลิขสิทธิ์ของสไลด์และตำราเป็นของผู้เขียนและสำนักพิมพ์ หากมีข้อผิดพลาดในการอธิบาย เป็นความผิดพลาดของเว็บนี้เอง',
          'This site is not affiliated with the textbook’s authors or publisher. Copyright in the slides and the textbook belongs to their authors and publisher. Any errors in the explanations are this site’s own.',
        )}
      </div>

      <div className="hero-actions">
        <Link to="/theory" className="btn">
          {t('← กลับไปหน้าทฤษฎี', '← Back to the theory')}
        </Link>
      </div>
    </main>
  );
}
