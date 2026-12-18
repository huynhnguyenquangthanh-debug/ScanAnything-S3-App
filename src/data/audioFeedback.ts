let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => undefined);
  }
  return sharedCtx;
}

export function playToneBeep(frequencyHz = 880, durationMs = 70, volume = 0.08): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(frequencyHz, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.001, Math.min(0.25, volume)), now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.02);
  } catch {
    // Ignore autoplay or audio output restrictions
  }
}

export function playRssiGeigerBeep(rssi: number): void {
  // Stronger RSSI (-35 dBm) -> higher crisp pitch; weaker (-95 dBm) -> lower softer pitch.
  const clamped = Math.max(-95, Math.min(-35, rssi));
  const norm = (clamped - -95) / 60; // 0..1
  const freq = Math.round(420 + norm * 960);
  playToneBeep(freq, 55, 0.06 + norm * 0.06);
}

export function getRssiBeepIntervalMs(rssi: number): number {
  const clamped = Math.max(-95, Math.min(-35, rssi));
  const norm = (clamped - -95) / 60; // 0..1
  return Math.round(1450 - norm * 1180); // 1450ms far -> 270ms very close
}
