// The live camera for "Import a board from a picture": shows what the camera
// sees, takes one photo and hands it over as a JPEG, exactly like an uploaded
// picture. The video itself never leaves the browser; only the photo the
// person takes is sent to be read. The camera is switched off as soon as this
// view closes (photo taken, closed, or the card hidden).
//
// Every camera the browser reports can be chosen from a list: front and back,
// each back lens, several front cameras, and on a Mac the iPhone (Continuity
// Camera) and Desk View when macOS offers them. Browsers only name cameras
// after permission is given, so the list appears once the first camera runs,
// and it refreshes by itself when a camera comes or goes (an iPhone nearby).
//
// Asked for "a back camera", iPhones give a virtual camera that switches
// between lenses by itself (e.g. "Back Dual Wide Camera"), which often starts
// on the ultra-wide lens: wide, with curved edges that spoil the grid geometry.
// So once the names are known, the view moves to the main back lens.
//
// Zoom and the flash light are offered only when the browser says the camera
// supports them.
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.tsx';

/** False on old browsers, and on plain-http addresses other than localhost, where browsers hide the camera API. */
export const canUseLiveCamera = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

type Facing = 'back' | 'front' | 'unknown';
/**
 * What a camera is, from its name: Desk View, an iPhone used from a Mac, a
 * computer's built-in camera, some other added camera, or one lens of a phone
 * (several lenses in one, extra wide, zoomed).
 */
type Kind = 'desk' | 'iphone' | 'builtin' | 'external' | 'multi' | 'ultra' | 'tele' | null;
interface Camera { id: string; label: string; facing: Facing; kind: Kind; main: boolean }

/** Camera features some browsers report beyond the standard set. */
interface ExtraCapabilities { zoom?: { min: number; max: number; step?: number }; torch?: boolean }
interface Zoom { min: number; max: number; step: number; value: number }

/** The camera chosen last, kept while the page is open (not stored anywhere). */
let lastChoice: string | null = null;

/** A Mac (not an iPad, which also says "Macintosh" but has a touch screen). */
const onMac = () => typeof navigator !== 'undefined' && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints <= 1;

function facingOf(device: MediaDeviceInfo): Facing {
  const modes = (device as InputDeviceInfo).getCapabilities?.().facingMode ?? [];
  if (modes.includes('environment')) return 'back';
  if (modes.includes('user')) return 'front';
  const label = device.label.toLowerCase();
  if (/back|rear|environment|world|หลัง/.test(label)) return 'back';
  if (/front|user|face|selfie|หน้า/.test(label)) return 'front';
  return 'unknown';
}

/** Names as macOS, iOS and Android give them, in English and Thai. */
function kindOf(label: string): Kind {
  const l = label.toLowerCase();
  if (/desk ?view|โต๊ะ/.test(l)) return 'desk';
  if (/iphone/.test(l)) return 'iphone';
  if (/dual|triple|คู่|สามตัว|สามเลนส์/.test(l)) return 'multi';
  if (/ultra ?wide|อัลตร้าไวด์|อัลตราไวด์/.test(l)) return 'ultra';
  if (/tele|เทเล/.test(l)) return 'tele';
  return null;
}

/**
 * The main back camera: the plain one. Phones name their other lenses by
 * adding words to its name ("Back Camera" → "Back Ultra Wide Camera"), so among
 * the back cameras without such words the shortest name wins; on a tie (names
 * like "camera2 0, facing back") the browser's order decides.
 */
function mainBack(cameras: Omit<Camera, 'main'>[]): string | null {
  let best: Omit<Camera, 'main'> | null = null;
  for (const c of cameras) {
    if (c.facing !== 'back' || !c.label || c.kind) continue;
    if (!best || c.label.length < best.label.length) best = c;
  }
  return best?.id ?? null;
}

const BUILT_IN = /facetime|macbook|imac|built-?in|integrated|studio display/i;

/**
 * Cameras whose name says nothing about their side. On a Mac an iPhone camera
 * is named after the phone ("Pat Camera", not "iPhone Camera"), but it comes
 * with a Desk View partner of the same name ("Pat Desk View Camera"); that
 * pair is how it is recognised. Built-in cameras are recognised by name.
 */
function nameTheRest<T extends { label: string; facing: Facing; kind: Kind }>(cameras: T[]): T[] {
  const desks = cameras.filter((c) => c.kind === 'desk').map((c) => c.label.toLowerCase());
  return cameras.map((c) => {
    if (c.kind || c.facing !== 'unknown' || !c.label) return c;
    if (BUILT_IN.test(c.label)) return { ...c, kind: 'builtin' };
    const base = c.label.replace(/camera|กล้อง/gi, '').trim().toLowerCase();
    if (base && desks.some((d) => d.includes(base))) return { ...c, kind: 'iphone' };
    return onMac() ? { ...c, kind: 'external' } : c;
  });
}

/**
 * Every camera the browser reports, in this order: the main back lens, Desk
 * View (made for a board lying on a desk), other back lenses, an iPhone used
 * from a Mac, other added cameras, front cameras, built-in cameras, the rest;
 * each group in the browser's order.
 */
async function listCameras(): Promise<Camera[]> {
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
  const found = nameTheRest(devices
    .filter((d) => d.kind === 'videoinput' && d.deviceId)
    .map((d) => ({ id: d.deviceId, label: d.label, facing: facingOf(d), kind: kindOf(d.label) })));
  const main = mainBack(found);
  const rank = (c: Camera) =>
    c.main ? 0 : c.kind === 'desk' ? 1 : c.facing === 'back' ? 2 : c.kind === 'iphone' ? 3 : c.kind === 'external' ? 4
      : c.facing === 'front' ? 5 : c.kind === 'builtin' ? 6 : 7;
  return found
    .map((c, i) => ({ ...c, main: c.id === main, i }))
    .sort((a, b) => rank(a) - rank(b) || a.i - b.i)
    .map(({ i: _i, ...c }) => c);
}

export default function CameraCapture({ onPhoto, onClose }: { onPhoto: (photo: Blob) => void; onClose: () => void }) {
  const { t, lang } = useLang();
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<MediaStreamTrack | null>(null);
  /** the camera asked for; null = let the browser pick a back camera */
  const [wanted, setWanted] = useState<string | null>(lastChoice);
  /** the camera actually running */
  const [active, setActive] = useState<string | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** null when this camera cannot zoom */
  const [zoom, setZoom] = useState<Zoom | null>(null);
  /** null when this camera has no light the browser can switch */
  const [torch, setTorch] = useState<boolean | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setReady(false);
    setProblem(null);
    setZoom(null);
    setTorch(null);
    const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const video: MediaTrackConstraints = wanted
      ? { deviceId: { exact: wanted }, ...size }
      : { facingMode: { ideal: 'environment' }, ...size }; // the back camera of a phone, to point at a board
    navigator.mediaDevices
      .getUserMedia({ video, audio: false })
      .then(async (s) => {
        if (cancelled) { s.getTracks().forEach((track) => track.stop()); return; }
        stream = s;
        const track = s.getVideoTracks()[0];
        trackRef.current = track ?? null;
        const el = videoRef.current;
        if (el) {
          el.srcObject = s;
          await el.play().catch(() => {});
        }
        setReady(true);
        const caps = (track?.getCapabilities?.() ?? {}) as ExtraCapabilities;
        const settings = (track?.getSettings() ?? {}) as MediaTrackSettings & { zoom?: number };
        if (caps.zoom && caps.zoom.max > caps.zoom.min) {
          setZoom({ min: caps.zoom.min, max: caps.zoom.max, step: caps.zoom.step || 0.1, value: settings.zoom ?? caps.zoom.min });
        }
        if (caps.torch) setTorch(false);
        const running = settings.deviceId ?? wanted;
        setActive(running);
        const found = await listCameras();
        if (cancelled) return;
        setCameras(found);
        // first opening, no camera chosen yet: move from the browser's pick to the main back lens
        const main = found.find((c) => c.main);
        if (!wanted && main && main.id !== running) choose(main.id);
      })
      .catch((e: DOMException) => {
        if (cancelled) return;
        // a remembered camera that is gone (unplugged, an iPhone walked away): fall back to the default one
        if (wanted && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
          lastChoice = null;
          setWanted(null);
          return;
        }
        setProblem(e.name);
      });
    return () => {
      cancelled = true;
      trackRef.current = null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [wanted]);

  // a camera came or went (an iPhone nearby, a webcam plugged in): refresh the list
  useEffect(() => {
    if (!ready) return;
    const refresh = () => { void listCameras().then(setCameras); };
    navigator.mediaDevices.addEventListener?.('devicechange', refresh);
    return () => navigator.mediaDevices.removeEventListener?.('devicechange', refresh);
  }, [ready]);

  function choose(id: string) {
    lastChoice = id;
    setWanted(id);
  }

  function changeZoom(value: number) {
    if (!zoom) return;
    setZoom({ ...zoom, value });
    void trackRef.current?.applyConstraints({ advanced: [{ zoom: value } as MediaTrackConstraintSet] }).catch(() => {});
  }

  function switchTorch() {
    const next = !torch;
    trackRef.current?.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      .then(() => setTorch(next))
      .catch(() => setTorch(null)); // the camera said it could, but it cannot: hide the button
  }

  function snap() {
    const el = videoRef.current;
    if (!el || !el.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = el.videoWidth;
    canvas.height = el.videoHeight;
    canvas.getContext('2d')?.drawImage(el, 0, 0);
    canvas.toBlob((photo) => { if (photo) onPhoto(photo); }, 'image/jpeg', 0.92);
  }

  const problemText = (name: string) =>
    name === 'NotAllowedError' || name === 'SecurityError'
      ? t('เบราว์เซอร์ไม่ได้รับอนุญาตให้ใช้กล้อง อนุญาตได้ที่ไอคอนข้างช่องที่อยู่เว็บ แล้วกดเปิดกล้องอีกครั้ง', 'The browser is not allowed to use the camera. Allow it from the icon next to the address bar, then open the camera again.')
      : name === 'NotFoundError' || name === 'OverconstrainedError'
        ? t('ไม่พบกล้องบนเครื่องนี้ ใช้ปุ่มเลือกรูปแทนได้', 'No camera was found on this device. Choose a picture instead.')
        : name === 'NotReadableError'
          ? t('กล้องถูกแอปอื่นใช้อยู่ ปิดแอปนั้นแล้วลองอีกครั้ง', 'Another app is using the camera. Close it and try again.')
          : t(`เปิดกล้องไม่ได้ (${name})`, `The camera could not be opened (${name}).`);

  /**
   * The name the device gives, with the side in front when the name does not
   * say it in the page's language, and a short note on what the camera is.
   */
  const nameOf = (c: Camera, i: number) => {
    const side = c.facing === 'back' ? t('กล้องหลัง', 'Back camera') : c.facing === 'front' ? t('กล้องหน้า', 'Front camera') : t('กล้อง', 'Camera');
    const saysSide = lang === 'th' ? /หน้า|หลัง/.test(c.label) : /front|back|rear|facing/i.test(c.label);
    const plain = c.facing === 'unknown';
    const name = !c.label ? `${side} ${i + 1}` : saysSide || plain ? c.label : `${side} · ${c.label}`;
    const note = c.main ? t('เลนส์หลัก แนะนำ', 'main lens, recommended')
      : c.kind === 'desk' ? t('มองโต๊ะจากด้านบน เหมาะกับกระดานบนโต๊ะ', 'looks down at the desk, good for a board on a table')
        : c.kind === 'iphone' ? t('กล้อง iPhone ผ่าน Continuity Camera', 'the iPhone camera, through Continuity Camera')
          : c.kind === 'external' ? t('iPhone หรือกล้องที่ต่อเพิ่ม', 'an iPhone or an added camera')
          : c.kind === 'builtin' ? t('กล้องในตัวเครื่อง', 'built-in camera')
          : c.kind === 'multi' ? t('รวมหลายเลนส์ เครื่องสลับเลนส์เอง', 'several lenses in one, the phone switches between them')
            : c.kind === 'ultra' ? t('มุมกว้างพิเศษ ขอบภาพโค้ง', 'extra wide, curved edges')
              : c.kind === 'tele' ? t('ซูม', 'zoomed in')
                : null;
    return note ? `${name} (${note})` : name;
  };

  const mac = onMac();
  /** no iPhone or other added camera is offered: explain how to add the iPhone */
  const onlyBuiltIn = !cameras.some((c) => c.kind === 'iphone' || c.kind === 'external');
  const hasDesk = cameras.some((c) => c.kind === 'desk');

  return (
    <div className="ns-camera">
      {problem ? (
        <p className="notice small">{problemText(problem)}</p>
      ) : (
        <>
          <video ref={videoRef} playsInline muted autoPlay aria-label={t('ภาพจากกล้อง', 'Camera view')} />
          <p className="muted small">
            {t(
              'ให้เห็นกระดานครบทั้ง 15 เส้น ถ่ายตรงจากด้านบนให้มากที่สุด แสงพอและไม่เบลอ ถ่ายหน้าจอได้เช่นกัน ภาพจากกล้องอยู่ในเบราว์เซอร์เท่านั้น จะส่งเฉพาะรูปที่กดถ่าย',
              'Get all 15 lines of the board in view, shoot as straight from above as you can, with enough light and no blur. Pointing it at a screen works too. The camera view stays in your browser; only the photo you take is sent.',
            )}
          </p>
        </>
      )}
      {!problem && cameras.length > 1 && (
        <label className="ns-camera-pick small">
          <span>{t('กล้อง', 'Camera')}</span>
          <select value={active ?? ''} onChange={(e) => choose(e.target.value)} disabled={!ready}>
            {!cameras.some((c) => c.id === active) && <option value="">{t('กล้องที่ใช้อยู่', 'Current camera')}</option>}
            {cameras.map((c, i) => <option key={c.id} value={c.id}>{nameOf(c, i)}</option>)}
          </select>
        </label>
      )}
      {!problem && zoom && (
        <label className="ns-camera-pick small">
          <span>{t('ซูม', 'Zoom')}</span>
          <input type="range" min={zoom.min} max={zoom.max} step={zoom.step} value={zoom.value} onChange={(e) => changeZoom(Number(e.target.value))} />
          <span className="mono">{zoom.value.toFixed(1)}×</span>
        </label>
      )}
      {!problem && ready && mac && onlyBuiltIn && (
        <p className="muted small">
          {t(
            'บน Mac ใช้กล้อง iPhone ได้: เปิด Continuity Camera ในการตั้งค่าของ iPhone ใช้ Apple ID เดียวกับ Mac เปิด Wi-Fi และ Bluetooth แล้ววาง iPhone ไว้ใกล้ ๆ กล้อง iPhone จะขึ้นในรายการนี้เอง ส่วน Desk View จะขึ้นด้วยถ้า macOS และเบราว์เซอร์ส่งมาให้',
            'On a Mac you can use the iPhone camera: turn on Continuity Camera in the iPhone\'s settings, use the same Apple ID as the Mac, turn on Wi-Fi and Bluetooth, and keep the iPhone close. It then appears in this list by itself; so does Desk View, if macOS and the browser offer it.',
          )}
        </p>
      )}
      {!problem && ready && mac && !hasDesk && (
        <p className="muted small">
          {t(
            'Desk View: เบราว์เซอร์นี้ไม่ส่ง Desk View มาเป็นกล้อง ใช้วิธีนี้แทนได้: เปิดแอป Desk View กด ⌘⇧4 แล้วกด Space กด Control ค้างไว้แล้วคลิกหน้าต่าง Desk View (รูปจะถูกคัดลอก) จากนั้นปิดกล้องแล้วกด ⌘V ในการ์ดนี้',
            'Desk View: this browser does not offer Desk View as a camera. Instead: open the Desk View app, press ⌘⇧4 then Space, hold Control and click the Desk View window (the picture is copied), then close the camera and press ⌘V on this card.',
          )}
        </p>
      )}
      <div className="widget-controls">
        {!problem && (
          <button className="btn primary" onClick={snap} disabled={!ready}>{ready ? t('ถ่ายรูป', 'Take the photo') : t('กำลังเปิดกล้อง…', 'Opening the camera…')}</button>
        )}
        {!problem && torch !== null && (
          <button className="btn" aria-pressed={torch} onClick={switchTorch} title={t('ไฟจะติดค้างจนกว่าจะปิดหรือปิดกล้อง', 'The light stays on until you switch it off or close the camera')}>
            {torch ? t('ปิดแฟลช', 'Flash off') : t('เปิดแฟลช', 'Flash on')}
          </button>
        )}
        <button className="btn" onClick={onClose}>{t('ปิดกล้อง', 'Close the camera')}</button>
      </div>
    </div>
  );
}
