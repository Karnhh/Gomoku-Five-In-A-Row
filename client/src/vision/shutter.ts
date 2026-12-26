// Pressing the shutter clicks and buzzes where the device allows it: the
// click is muted by an iPhone's silent switch (elsewhere it follows the media
// volume), and the buzz uses the Vibration API (Android) or the tap iPhones
// give when a switch control flips (Safari 18 and later).
let audio: AudioContext | null = null;

/**
 * A short "chk-chk", made on the spot from two bursts of filtered noise. On
 * iPhones the page first asks to be treated as ambient sound, which the
 * silent switch mutes. Web pages cannot read whether other phones are on
 * silent, so there the click follows the media volume.
 */
function shutterSound(): void {
  try {
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = 'ambient';
    audio ??= new AudioContext();
    const ctx = audio;
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    const burst = (at: number, frequency: number, seconds: number) => {
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.value = 0.5;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(at);
    };
    burst(ctx.currentTime, 3200, 0.05);
    burst(ctx.currentTime + 0.07, 2200, 0.08);
  } catch {
    // no sound is fine
  }
}

/**
 * A short buzz where the device can: the Vibration API (Android), otherwise
 * the haptic tap an iPhone gives when a switch control flips (Safari 18+, a
 * widely used workaround, since Safari has no Vibration API).
 */
function shutterBuzz(): void {
  if (typeof navigator.vibrate === 'function' && navigator.vibrate(30)) return;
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
  shutterSound();
  try {
    shutterBuzz();
  } catch {
    // The device may block vibration.
  }
}
