// Pressing the shutter clicks and buzzes where the device allows it: the
// click is muted by an iPhone's silent switch (elsewhere it follows the media
// volume), and the buzz uses the Vibration API (Android) or the tap iPhones
// give when a switch control flips (Safari 18 and later).

/** Browsers allow only a few of these, so the page keeps one. */
let audio: AudioContext | null = null;

/** One of the two sounds of a shutter: noise around a pitch, which dies away. */
interface Burst {
  /** seconds from now */
  after: number;
  /** in Hz */
  pitch: number;
  /** in seconds */
  length: number;
}

/** The sound of a shutter that opens and closes. */
const CHK_CHK: readonly Burst[] = [
  { after: 0, pitch: 3200, length: 0.05 },
  { after: 0.07, pitch: 2200, length: 0.08 },
];
const VOLUME = 0.5;
/** How narrow the band of noise is around the pitch. */
const SHARPNESS = 1.2;
/** How fast the noise dies away: with this power of the time that is left. */
const FADE = 3;
const BUZZ_MS = 30;

/** So many seconds of noise that dies away. */
function noise(context: AudioContext, seconds: number): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** FADE;
  return buffer;
}

/** Plays one of the two sounds. */
function play(context: AudioContext, { after, pitch, length }: Burst): void {
  const source = context.createBufferSource();
  source.buffer = noise(context, length);
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = pitch;
  filter.Q.value = SHARPNESS;
  const gain = context.createGain();
  gain.gain.value = VOLUME;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(context.currentTime + after);
}

/**
 * A short "chk-chk", made on the spot from two bursts of filtered noise. On
 * iPhones the page first asks to be treated as ambient sound, which the
 * silent switch mutes. Web pages cannot read whether other phones are on
 * silent, so there the click follows the media volume.
 */
function shutterSound(): void {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'ambient';
  audio ??= new AudioContext();
  if (audio.state === 'suspended') void audio.resume().catch(() => {});
  for (const burst of CHK_CHK) play(audio, burst);
}

/**
 * A short buzz where the device can: the Vibration API (Android), otherwise
 * the haptic tap an iPhone gives when a switch control flips (Safari 18+, a
 * widely used workaround, since Safari has no Vibration API).
 */
function shutterBuzz(): void {
  if (typeof navigator.vibrate === 'function' && navigator.vibrate(BUZZ_MS)) return;
  const label = document.createElement('label');
  label.ariaHidden = 'true';
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.appendChild(input);
  document.head.appendChild(label);
  try {
    label.click();
  } finally {
    label.remove();
  }
}

/** Optional feedback must never prevent the photo. */
export function shutterFeedback(): void {
  for (const signal of [shutterSound, shutterBuzz]) {
    try {
      signal();
    } catch {
      // The device may have no sound or block vibration.
    }
  }
}
