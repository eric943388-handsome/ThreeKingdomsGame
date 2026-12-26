const MUTE_KEY = "threeKingdomAudioMuted";

let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;
let currentMode = "peace";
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
  if (muted || !freq) return;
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

function playPluck(freq, duration = 0.75, gainPeak = 0.045, type = "triangle") {
  if (muted || !freq) return;
  playTone(freq, 0, duration, type, gainPeak);
  playTone(freq * 2, 0, duration * 0.45, "sine", gainPeak * 0.25);
}

function playWarDrum(gainPeak = 0.09, startFreq = 120) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}

const BGM_TRACKS = {
  peace: {
    tempoMs: 540,
    melody: [
      587.33, 0, 659.25, 739.99, 880.0, 739.99, 659.25, 587.33,
      440.0, 0, 587.33, 659.25, 587.33, 493.88, 440.0, 0,
      587.33, 739.99, 880.0, 987.77, 880.0, 739.99, 659.25, 0,
      739.99, 659.25, 587.33, 493.88, 440.0, 0, 587.33, 0
    ],
    bass: [
      146.83, 0, 0, 0, 220.0, 0, 0, 0,
      110.0, 0, 0, 0, 146.83, 0, 0, 0,
      146.83, 0, 0, 0, 196.0, 0, 0, 0,
      110.0, 0, 0, 0, 146.83, 0, 0, 0
    ],
    drumModulo: 0,
    gain: 0.042
  },
  battle: {
    tempoMs: 290,
    melody: [
      440.0, 587.33, 659.25, 587.33, 880.0, 0, 739.99, 659.25,
      587.33, 659.25, 739.99, 880.0, 987.77, 880.0, 739.99, 0,
      880.0, 987.77, 1174.66, 987.77, 880.0, 739.99, 659.25, 587.33,
      659.25, 739.99, 880.0, 659.25, 587.33, 0, 440.0, 0
    ],
    bass: [
      146.83, 0, 146.83, 0, 220.0, 0, 220.0, 0,
      164.81, 0, 164.81, 0, 220.0, 0, 196.0, 0,
      146.83, 0, 146.83, 0, 196.0, 0, 196.0, 0,
      110.0, 0, 146.83, 0, 220.0, 0, 146.83, 0
    ],
    drumModulo: 2,
    gain: 0.046
  },
  raid: {
    tempoMs: 230,
    melody: [
      659.25, 0, 880.0, 0, 659.25, 783.99, 880.0, 0,
      587.33, 0, 880.0, 0, 698.46, 659.25, 587.33, 0
    ],
    bass: [
      146.83, 146.83, 0, 146.83, 164.81, 0, 174.61, 0,
      146.83, 146.83, 0, 146.83, 130.81, 0, 146.83, 0
    ],
    drumModulo: 2,
    gain: 0.048
  },
  ambush: {
    tempoMs: 250,
    melody: [
      329.63, 0, 440.0, 493.88, 523.25, 493.88, 440.0, 0,
      392.0, 0, 440.0, 523.25, 587.33, 523.25, 493.88, 0,
      329.63, 440.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0,
      392.0, 349.23, 329.63, 0, 293.66, 0, 329.63, 0
    ],
    bass: [
      110.0, 0, 110.0, 0, 130.81, 0, 123.47, 0,
      98.0, 0, 110.0, 0, 146.83, 0, 123.47, 0,
      110.0, 0, 130.81, 0, 146.83, 0, 130.81, 0,
      98.0, 0, 87.31, 0, 82.41, 0, 110.0, 0
    ],
    drumModulo: 2,
    gain: 0.048
  }
};

export function isAudioMuted() {
  return muted;
}

export function startBgm(mode = currentMode) {
  currentMode = BGM_TRACKS[mode] ? mode : "peace";
  if (muted || typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  stopBgm();
  const track = BGM_TRACKS[currentMode];
  bgmStep = 0;

  bgmTimer = window.setInterval(() => {
    if (muted) return;
    const idx = bgmStep % track.melody.length;
    const note = track.melody[idx];
    const bass = track.bass[idx];
    if (note) playPluck(note, currentMode === "peace" ? 0.72 : 0.36, track.gain);
    if (bass) playPluck(bass, 0.55, track.gain * 0.85, "sine");
    if (track.drumModulo && idx % track.drumModulo === 0) {
      playWarDrum(currentMode === "ambush" ? 0.095 : 0.075, currentMode === "raid" ? 150 : 115);
    }
    bgmStep = (bgmStep + 1) % track.melody.length;
  }, track.tempoMs);
}

export function setBgmMode(mode) {
  const next = BGM_TRACKS[mode] ? mode : "peace";
  if (next === currentMode && bgmTimer !== null) return;
  currentMode = next;
  if (!muted && bgmTimer !== null) {
    startBgm(currentMode);
  }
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
    startBgm(currentMode);
  }
  return muted;
}

/** Crisp war drum + blade impact sound on combat turn. */
export function playAttackSound() {
  if (muted) return;
  playWarDrum(0.22, 140);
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

/** Dramatic betrayal/defection musical motif when a general or strategist leaves. */
export function playDefectionTheme() {
  if (muted) return;
  playTone(587.33, 0.0, 0.22, "sawtooth", 0.075);
  playTone(523.25, 0.16, 0.22, "sawtooth", 0.075);
  playTone(440.0, 0.32, 0.24, "sawtooth", 0.08);
  playTone(329.63, 0.5, 0.55, "sawtooth", 0.09);
  playWarDrum(0.16, 95);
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

  playTone(880.0, 0.0, 0.09, "sine", 0.08);
  playTone(1174.66, 0.07, 0.14, "sine", 0.08);
}
