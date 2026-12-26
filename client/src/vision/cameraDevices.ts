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

/** False on old browsers, and on plain-http addresses other than localhost, where browsers hide the camera API. */
export const canUseLiveCamera = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

type Facing = 'back' | 'front' | 'unknown';
/**
 * What a camera is, from its name: Desk View, an iPhone used from a Mac, a
 * computer's built-in camera, some other added camera, or one lens of a phone
 * (several lenses in one, extra wide, zoomed).
 */
type Kind = 'desk' | 'iphone' | 'builtin' | 'external' | 'multi' | 'ultra' | 'tele' | null;
export interface Camera {
  id: string;
  label: string;
  facing: Facing;
  kind: Kind;
  main: boolean;
}

/** A Mac (not an iPad, which also says "Macintosh" but has a touch screen). */
export const onMac = () =>
  typeof navigator !== 'undefined' && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints <= 1;

function facingOf(device: MediaDeviceInfo): Facing {
  const modes = (device as InputDeviceInfo).getCapabilities?.().facingMode ?? [];
  if (modes.includes('environment')) return 'back';
  if (modes.includes('user')) return 'front';
  const label = device.label.toLowerCase();
  if (
    /back|rear|environment|world|bakre|rück|hint|tyln|tył|หลัง|背面|後|posterior|후면|\bsau\b|задн|тыл|πίσω/.test(label)
  )
    return 'back';
  if (
    /front|user|\bface\b|selfie|främre|vord|vorn|przedni|przód|หน้า|前|anterior|frontale|전면|trước|фронт|передн|μπροστ/.test(
      label,
    )
  )
    return 'front'; // not the FaceTime camera of a Mac
  return 'unknown';
}

/** Names as macOS, iOS and Android give them, in English, Thai, Vietnamese, Japanese, Korean, Cantonese,
 * German, Swedish, Polish, Italian, Greek and Russian (the phones of Udmurt readers speak it). */
function kindOf(label: string): Kind {
  const l = label.toLowerCase();
  if (
    /desk ?view|โต๊ะ|デスクビュー|桌上視角|schreibtisch|bordsvisning|panoramica scrivania|blatu|데스크 ?뷰|обзор.? стола|προβολή γραφείου/.test(
      l,
    )
  )
    return 'desk';
  if (/iphone/.test(l)) return 'iphone';
  if (
    /dual|triple|dubbel|trippel|podwójn|potrójn|คู่|สามตัว|สามเลนส์|デュアル|トリプル|雙|三鏡|듀얼|트리플|doppi|tripl[aoi]\b|kép|двойн|тройн|διπλ|τριπλ/.test(
      l,
    )
  )
    return 'multi';
  const ultra =
    /ultra[ -]?(wide|weit|vid)|อัลตร้าไวด์|อัลตราไวด์|超広角|超廣角|ultraszerok|ultra-?grandangol|울트라 ?와이드|초광각|(cực|siêu) rộng|(сверх|ультра) ?широк|υπερευρ/;
  if (ultra.test(l)) return 'ultra';
  if (/tele|เทเล|望遠|遠攝|長焦|망원/.test(l)) return 'tele';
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
    const base = c.label
      .replace(/[ck]amera|กล้อง|カメラ|相機|카메라|камера|κάμερα|[()]/gi, '')
      .trim()
      .toLowerCase();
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
export async function listCameras(): Promise<Camera[]> {
  const devices = await navigator.mediaDevices.enumerateDevices().catch(() => [] as MediaDeviceInfo[]);
  const found = nameTheRest(
    devices
      .filter((d) => d.kind === 'videoinput' && d.deviceId)
      .map((d) => ({ id: d.deviceId, label: d.label, facing: facingOf(d), kind: kindOf(d.label) })),
  );
  const main = mainBack(found);
  return found.map((c) => ({ ...c, main: c.id === main })).sort((a, b) => rank(a) - rank(b));
}

function rank(camera: Camera): number {
  if (camera.main) return 0;
  if (camera.kind === 'desk') return 1;
  if (camera.facing === 'back') return 2;
  if (camera.kind === 'iphone') return 3;
  if (camera.kind === 'external') return 4;
  if (camera.facing === 'front') return 5;
  if (camera.kind === 'builtin') return 6;
  return 7;
}

/** Camera features some browsers report beyond the standard set. */
export interface ExtraCapabilities {
  zoom?: { min: number; max: number; step?: number };
  torch?: boolean;
  /** in EV steps around the automatic exposure */
  exposureCompensation?: { min: number; max: number; step?: number };
  frameRate?: { min: number; max: number };
  width?: { min: number; max: number };
  height?: { min: number; max: number };
}

/** Highest frame rate asked for: above this, cameras switch to slow-motion formats with less detail. */
const MAX_FPS = 120;
/** Most detail asked for: 4K. */
const MAX_W = 3840;
const MAX_H = 2160;

/**
 * Move the running camera to its best format: the most detail it offers, then
 * the highest frame rate that keeps it. Each try is checked, and anything that
 * leaves fewer pixels than the camera started with is undone.
 */
export async function bestFormat(track: MediaStreamTrack, caps: ExtraCapabilities): Promise<void> {
  const start = track.getSettings();
  const pixels = (s: MediaTrackSettings) => (s.width ?? 0) * (s.height ?? 0);
  const startSize = { width: { ideal: start.width }, height: { ideal: start.height } };
  const big = {
    width: { ideal: Math.min(MAX_W, caps.width?.max ?? 0) },
    height: { ideal: Math.min(MAX_H, caps.height?.max ?? 0) },
  };
  const fps = Math.min(MAX_FPS, caps.frameRate?.max ?? 0);
  const more = big.width.ideal * big.height.ideal > pixels(start);
  const faster = fps > (start.frameRate ?? 30) + 1;
  if (!more && !faster) return;
  const tries: MediaTrackConstraints[] = [
    ...(more ? [{ ...big, ...(faster ? { frameRate: { ideal: fps } } : {}) }] : []),
    ...(faster ? [{ ...startSize, frameRate: { ideal: fps } }] : []),
  ];
  // A try counts only if it really improved: more pixels, or as many pixels at a higher frame rate.
  // One that fails or brings nothing does not stop the next one.
  const improved = (s: MediaTrackSettings) =>
    pixels(s) > pixels(start) || (pixels(s) === pixels(start) && (s.frameRate ?? 0) > (start.frameRate ?? 0) + 1);
  for (const constraints of tries) {
    try {
      await track.applyConstraints(constraints);
      if (improved(track.getSettings())) return;
    } catch {
      // the camera refused this combination: try the next one
    }
  }
  try {
    await track.applyConstraints({ ...startSize, frameRate: { ideal: start.frameRate ?? 30 } });
  } catch {
    // keep whatever the camera gives
  }
}
