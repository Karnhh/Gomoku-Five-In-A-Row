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
export const canUseLiveCamera = () => typeof navigator !== 'undefined' && Boolean(navigator.mediaDevices?.getUserMedia);

/** Which way a camera looks. */
type Facing = 'back' | 'front' | 'unknown';
/**
 * What a camera is, from its name: Desk View, an iPhone used from a Mac, a
 * computer's built-in camera, some other added camera, or one lens of a phone
 * (several lenses in one, extra wide, zoomed).
 */
type Kind = 'desk' | 'iphone' | 'builtin' | 'external' | 'multi' | 'ultra' | 'tele';

/** A camera as its name describes it. */
interface NamedCamera {
  id: string;
  label: string;
  facing: Facing;
  /** null: nothing special */
  kind: Kind | null;
}
/** A camera in the list. */
export interface Camera extends NamedCamera {
  /** the plain back lens, the best one for a board */
  main: boolean;
}

/** A Mac (not an iPad, which also says "Macintosh" but has a touch screen). */
export const onMac = () =>
  typeof navigator !== 'undefined' && /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints <= 1;

/** Words for the side of a camera, tried in this order. "face" is not the FaceTime camera of a Mac. */
const SIDES: readonly (readonly [RegExp, Facing])[] = [
  [/back|rear|environment|world|bakre|rück|hint|tyln|tył|หลัง|背面|後|posterior|후면|\bsau\b|задн|тыл|πίσω/, 'back'],
  [
    /front|user|\bface\b|selfie|främre|vord|vorn|przedni|przód|หน้า|前|anterior|frontale|전면|trước|фронт|передн|μπροστ/,
    'front',
  ],
];

/**
 * Names as macOS, iOS and Android give them, in English, Thai, Vietnamese, Japanese, Korean, Cantonese,
 * German, Swedish, Polish, Italian, Greek and Russian (the phones of Udmurt readers speak it).
 */
const KINDS: readonly (readonly [RegExp, Kind])[] = [
  [
    /desk ?view|โต๊ะ|デスクビュー|桌上視角|schreibtisch|bordsvisning|panoramica scrivania|blatu|데스크 ?뷰|обзор.? стола|προβολή γραφείου/,
    'desk',
  ],
  [/iphone/, 'iphone'],
  [
    /dual|triple|dubbel|trippel|podwójn|potrójn|คู่|สามตัว|สามเลนส์|デュアル|トリプル|雙|三鏡|듀얼|트리플|doppi|tripl[aoi]\b|kép|двойн|тройн|διπλ|τριπλ/,
    'multi',
  ],
  [
    /ultra[ -]?(wide|weit|vid)|อัลตร้าไวด์|อัลตราไวด์|超広角|超廣角|ultraszerok|ultra-?grandangol|울트라 ?와이드|초광각|(cực|siêu) rộng|(сверх|ультра) ?широк|υπερευρ/,
    'ultra',
  ],
  [/tele|เทเล|望遠|遠攝|長焦|망원/, 'tele'],
];

/** The meaning of the first pattern that the name has. */
const meaningOf = <T>(name: string, patterns: readonly (readonly [RegExp, T])[]): T | undefined =>
  patterns.find(([pattern]) => pattern.test(name))?.[1];

/** Which way it looks, by what the browser tells or else by its name. */
function facingOf(device: MediaDeviceInfo): Facing {
  const modes = (device as InputDeviceInfo).getCapabilities?.().facingMode ?? [];
  if (modes.includes('environment')) return 'back';
  if (modes.includes('user')) return 'front';
  return meaningOf(device.label.toLowerCase(), SIDES) ?? 'unknown';
}

/**
 * The main back camera: the plain one. Phones name their other lenses by
 * adding words to its name ("Back Camera" → "Back Ultra Wide Camera"), so among
 * the back cameras without such words the shortest name wins; on a tie (names
 * like "camera2 0, facing back") the browser's order decides.
 */
function mainBack(cameras: readonly NamedCamera[]): string | undefined {
  const plain = cameras.filter((camera) => camera.facing === 'back' && camera.label && !camera.kind);
  return plain.sort((a, b) => a.label.length - b.label.length)[0]?.id;
}

/** The cameras inside a computer or its screen. */
const BUILT_IN = /facetime|macbook|imac|built-?in|integrated|studio display/i;
/** What is left out of a name to find the owner's. */
const CAMERA_WORDS = /[ck]amera|กล้อง|カメラ|相機|카메라|камера|κάμερα|[()]/gi;

/**
 * Cameras whose name says nothing about their side. On a Mac an iPhone camera
 * is named after the phone ("Pat Camera", not "iPhone Camera"), but it comes
 * with a Desk View partner of the same name ("Pat Desk View Camera"); that
 * pair is how it is recognized. Built-in cameras are recognized by name.
 */
function nameTheRest(cameras: readonly NamedCamera[]): NamedCamera[] {
  const desks = cameras.filter(({ kind }) => kind === 'desk').map(({ label }) => label.toLowerCase());
  const kindOf = ({ label }: NamedCamera): Kind | null => {
    if (BUILT_IN.test(label)) return 'builtin';
    const owner = label.replace(CAMERA_WORDS, '').trim().toLowerCase();
    if (owner && desks.some((desk) => desk.includes(owner))) return 'iphone';
    return onMac() ? 'external' : null;
  };
  return cameras.map((camera) => {
    const isKnown = camera.kind || camera.facing !== 'unknown' || !camera.label;
    return isKnown ? camera : { ...camera, kind: kindOf(camera) };
  });
}

/** The order of the list; cameras that fit nothing come last. */
const ORDER: readonly ((camera: Camera) => boolean)[] = [
  ({ main }) => main,
  // made for a board lying on a desk
  ({ kind }) => kind === 'desk',
  ({ facing }) => facing === 'back',
  ({ kind }) => kind === 'iphone',
  ({ kind }) => kind === 'external',
  ({ facing }) => facing === 'front',
  ({ kind }) => kind === 'builtin',
];

/** The place of a camera in that order. */
function rank(camera: Camera): number {
  const place = ORDER.findIndex((fits) => fits(camera));
  return place < 0 ? ORDER.length : place;
}

/** Every camera the browser reports, the best ones for a board first; equal ones in the browser's order. */
export async function listCameras(): Promise<Camera[]> {
  const devices = await navigator.mediaDevices.enumerateDevices().catch((): MediaDeviceInfo[] => []);
  const cameras = nameTheRest(
    devices
      .filter(({ kind, deviceId }) => kind === 'videoinput' && deviceId)
      .map((device) => ({
        id: device.deviceId,
        label: device.label,
        facing: facingOf(device),
        kind: meaningOf(device.label.toLowerCase(), KINDS) ?? null,
      })),
  );
  const main = mainBack(cameras);
  return cameras.map((camera) => ({ ...camera, main: camera.id === main })).sort((a, b) => rank(a) - rank(b));
}
