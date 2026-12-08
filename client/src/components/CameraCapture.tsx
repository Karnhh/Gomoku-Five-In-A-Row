// The live camera for "Import a board from a picture": shows what the camera
// sees, takes one photo and hands it over as a JPEG, exactly like an uploaded
// picture. The video itself never leaves the browser; only the photo the
// person takes is sent to be read. The camera is switched off as soon as this
// view closes (photo taken, closed, or the card hidden).
import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.tsx';

/** False on old browsers, and on plain-http addresses other than localhost, where browsers hide the camera API. */
export const canUseLiveCamera = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

type Facing = 'environment' | 'user';

export default function CameraCapture({ onPhoto, onClose }: { onPhoto: (photo: Blob) => void; onClose: () => void }) {
  const { t } = useLang();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [facing, setFacing] = useState<Facing>('environment'); // the back camera of a phone, to point at a board
  const [cameras, setCameras] = useState(0);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    setReady(false);
    setProblem(null);
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then(async (s) => {
        if (cancelled) { s.getTracks().forEach((track) => track.stop()); return; }
        stream = s;
        const video = videoRef.current;
        if (video) {
          video.srcObject = s;
          await video.play().catch(() => {});
        }
        setReady(true);
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        if (!cancelled) setCameras(devices.filter((d) => d.kind === 'videoinput').length);
      })
      .catch((e: DOMException) => {
        if (!cancelled) setProblem(e.name);
      });
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [facing]);

  function snap() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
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
      <div className="widget-controls">
        {!problem && (
          <button className="btn primary" onClick={snap} disabled={!ready}>{ready ? t('ถ่ายรูป', 'Take the photo') : t('กำลังเปิดกล้อง…', 'Opening the camera…')}</button>
        )}
        {!problem && cameras > 1 && (
          <button className="btn" onClick={() => setFacing(facing === 'environment' ? 'user' : 'environment')}>{t('สลับกล้อง', 'Switch camera')}</button>
        )}
        <button className="btn" onClick={onClose}>{t('ปิดกล้อง', 'Close the camera')}</button>
      </div>
    </div>
  );
}
