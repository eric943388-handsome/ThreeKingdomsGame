let audioCtx = null;

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, startOffset, duration, type = "triangle", gainPeak = 0.14) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Crisp war drum + blade impact sound on combat turn. */
export function playAttackSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(140, now);
  osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);

  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.2);

  playTone(420, 0.02, 0.09, "triangle", 0.06);
}

/** Triumphant pentatonic fanfare on battle victory. */
export function playVictorySound() {
  playTone(523.25, 0.0, 0.16, "triangle", 0.14); // C5
  playTone(659.25, 0.11, 0.16, "triangle", 0.14); // E5
  playTone(783.99, 0.22, 0.18, "triangle", 0.15); // G5
  playTone(1046.5, 0.34, 0.42, "triangle", 0.18); // C6
  playTone(523.25, 0.34, 0.42, "sine", 0.1);
}

/** Low solemn horn + drum on defeat or retreat. */
export function playDefeatSound() {
  playTone(196.0, 0.0, 0.24, "sawtooth", 0.08); // G3
  playTone(155.56, 0.2, 0.26, "sawtooth", 0.08); // Eb3
  playTone(130.81, 0.42, 0.48, "sawtooth", 0.09); // C3
}
