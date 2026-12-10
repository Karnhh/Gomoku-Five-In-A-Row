// The live camera for "Import a board from a picture": shows what the camera
// sees, takes one photo and hands it over as a JPEG, exactly like an uploaded
// picture. The video itself never leaves the browser; only the photo the
// person takes is sent to be read. The camera is switched off as soon as this
// view closes (photo taken, closed, or the card hidden).
//
// When the device has several cameras (front and back, several back lenses,
// sometimes several front ones), every camera the browser reports can be
// chosen from a list. Browsers only name the cameras after permission is
// given, so the list appears once the first camera is running.
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.tsx';

/** False on old browsers, and on plain-http addresses other than localhost, where browsers hide the camera API. */
export const canUseLiveCamera = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

type Facing = 'back' | 'front' | 'unknown';
interface Camera { id: string; label: string; facing: Facing }

/** The camera chosen last, kept while the page is open (not stored anywhere). */
let lastChoice: string | null = null;

function facingOf(device: MediaDeviceInfo): Facing {
  const modes = (device as InputDeviceInfo).getCapabilities?.().facingMode ?? [];
  if (modes.includes('environment')) return 'back';
  if (modes.includes('user')) return 'front';
  const label = device.label.toLowerCase();
  if (/back|rear|environment|world|หลัง/.test(label)) return 'back';
  if (/front|user|face|selfie|หน้า/.test(label)) return 'front';
  return 'unknown';
}

/** Every camera the browser reports: back ones first, then front ones, each in the browser's order. */
async function listCameras(): Promise<Camera[]> {
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
  const order: Record<Facing, number> = { back: 0, front: 1, unknown: 2 };
  return devices
    .filter((d) => d.kind === 'videoinput' && d.deviceId)
    .map((d) => ({ id: d.deviceId, label: d.label, facing: facingOf(d) }))
    .map((c, i) => ({ ...c, i }))
    .sort((a, b) => order[a.facing] - order[b.facing] || a.i - b.i)
    .map(({ id, label, facing }) => ({ id, label, facing }));
}

export default function CameraCapture({ onPhoto, onClose }: { onPhoto: (photo: Blob) => void; onClose: () => void }) {
  const { t } = useLang();
  const videoRef = useRef<HTMLVideoElement>(null);
  /** the camera asked for; null = let the browser pick a back camera */
  const [wanted, setWanted] = useState<string | null>(lastChoice);
  /** the camera actually running */
  const [active, setActive] = useState<string | null>(null);
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setReady(false);
    setProblem(null);
    const size = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const video: MediaTrackConstraints = wanted
      ? { deviceId: { exact: wanted }, ...size }
      : { facingMode: { ideal: 'environment' }, ...size }; // the back camera of a phone, to point at a board
    navigator.mediaDevices
      .getUserMedia({ video, audio: false })
      .then(async (s) => {
        if (cancelled) { s.getTracks().forEach((track) => track.stop()); return; }
        stream = s;
        const el = videoRef.current;
        if (el) {
          el.srcObject = s;
          await el.play().catch(() => {});
        }
        setReady(true);
        setActive(s.getVideoTracks()[0]?.getSettings().deviceId ?? wanted);
        const found = await listCameras();
        if (!cancelled) setCameras(found);
      })
      .catch((e: DOMException) => {
        if (cancelled) return;
        // a remembered camera that is gone (unplugged, another device): fall back to the default one
        if (wanted && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
          lastChoice = null;
          setWanted(null);
          return;
        }
        setProblem(e.name);
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [wanted]);

  function choose(id: string) {
    lastChoice = id;
    setWanted(id);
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

  /** "Back camera · Back Ultra Wide Camera": the side, then the name the device gives (or a number). */
  const nameOf = (c: Camera, i: number) => {
    const side = c.facing === 'back' ? t('กล้องหลัง', 'Back camera') : c.facing === 'front' ? t('กล้องหน้า', 'Front camera') : t('กล้อง', 'Camera');
    return c.label ? `${side} · ${c.label}` : `${side} ${i + 1}`;
  };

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
      <div className="widget-controls">
        {!problem && (
          <button className="btn primary" onClick={snap} disabled={!ready}>{ready ? t('ถ่ายรูป', 'Take the photo') : t('กำลังเปิดกล้อง…', 'Opening the camera…')}</button>
        )}
        <button className="btn" onClick={onClose}>{t('ปิดกล้อง', 'Close the camera')}</button>
      </div>
    </div>
  );
}
