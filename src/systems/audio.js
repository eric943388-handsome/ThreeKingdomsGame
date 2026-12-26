const MUTE_KEY = "threeKingdomAudioMuted";

let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;
let muted = readMutePref();

function readMutePref() {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(MUTE_KEY) === "1";
}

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
  if (muted) return;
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

function playPluck(freq, duration = 0.75, gainPeak = 0.045) {
  if (muted || !freq) return;
  playTone(freq, 0, duration, "triangle", gainPeak);
  playTone(freq * 2, 0, duration * 0.5, "sine", gainPeak * 0.28);
}

// D major pentatonic (D, E, F#, A, B) for warm ancient Chinese guzheng feel
const BGM_MELODY = [
  587.33, 0, 659.25, 739.99,
  880.0, 739.99, 659.25, 587.33,
  440.0, 0, 587.33, 659.25,
  587.33, 493.88, 440.0, 0,
  587.33, 739.99, 880.0, 987.77,
  880.0, 739.99, 659.25, 0,
  739.99, 659.25, 587.33, 493.88,
  440.0, 0, 587.33, 0
];

const BGM_BASS = [
  146.83, 0, 0, 0, 220.0, 0, 0, 0,
  110.0, 0, 0, 0, 146.83, 0, 0, 0,
  146.83, 0, 0, 0, 196.0, 0, 0, 0,
  110.0, 0, 0, 0, 146.83, 0, 0, 0
];

export function isAudioMuted() {
  return muted;
}

export function startBgm() {
  if (muted || bgmTimer !== null || typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  bgmTimer = window.setInterval(() => {
    if (muted) return;
    const idx = bgmStep % BGM_MELODY.length;
    const note = BGM_MELODY[idx];
    const bass = BGM_BASS[idx];
    if (note) playPluck(note, 0.72, 0.042);
    if (bass) playPluck(bass, 1.15, 0.036);
    bgmStep = (bgmStep + 1) % BGM_MELODY.length;
  }, 540);
}

export function stopBgm() {
  if (bgmTimer !== null && typeof window !== "undefined") {
    window.clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export function toggleAudioMute() {
  muted = !muted;
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  }
  if (muted) {
    stopBgm();
  } else {
    startBgm();
  }
  return muted;
}

/** Crisp war drum + blade impact sound on combat turn. */
export function playAttackSound() {
  if (muted) return;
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
  if (muted) return;
  playTone(523.25, 0.0, 0.16, "triangle", 0.14);
  playTone(659.25, 0.11, 0.16, "triangle", 0.14);
  playTone(783.99, 0.22, 0.18, "triangle", 0.15);
  playTone(1046.5, 0.34, 0.42, "triangle", 0.18);
  playTone(523.25, 0.34, 0.42, "sine", 0.1);
}

/** Low solemn horn + drum on defeat or retreat. */
export function playDefeatSound() {
  if (muted) return;
  playTone(196.0, 0.0, 0.24, "sawtooth", 0.08);
  playTone(155.56, 0.2, 0.26, "sawtooth", 0.08);
  playTone(130.81, 0.42, 0.48, "sawtooth", 0.09);
}

/** Tiered gacha / recruit sound effects: item, normal, elite, strategist. */
export function playRecruitSound(tier = "item") {
  if (muted) return;
  if (tier === "strategist") {
    [587.33, 739.99, 880.0, 1174.66, 1318.51].forEach((freq, i) => {
      playTone(freq, i * 0.075, 0.38, "sine", 0.11);
    });
    return;
  }

  if (tier === "elite") {
    [440.0, 587.33, 739.99, 880.0].forEach((freq, i) => {
      playTone(freq, i * 0.065, 0.22, "triangle", 0.12);
    });
    playTone(1174.66, 0.28, 0.48, "triangle", 0.16);
    playTone(587.33, 0.28, 0.48, "sine", 0.11);
    return;
  }

  if (tier === "normal") {
    playTone(440.0, 0.0, 0.14, "triangle", 0.12);
    playTone(587.33, 0.1, 0.22, "triangle", 0.14);
    return;
  }

  // item
  playTone(880.0, 0.0, 0.09, "sine", 0.08);
  playTone(1174.66, 0.07, 0.14, "sine", 0.08);
}
