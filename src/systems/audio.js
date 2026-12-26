const MUTE_KEY = "threeKingdomAudioMuted";

let audioCtx = null;
let noiseBuffer = null;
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

function getNoiseBuffer() {
  const ctx = getAudioContext();
  if (!ctx) return null;
  if (noiseBuffer) return noiseBuffer;

  const length = ctx.sampleRate * 1.2;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return noiseBuffer;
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

/** Heavy Chinese leather war drum: deep body thud + tight drumhead snap. */
export function playWarDrum(gainPeak = 0.16, startFreq = 118, delay = 0) {
  if (muted) return;
  const ctx = getAudioContext();
  const nb = getNoiseBuffer();
  if (!ctx) return;

  const now = ctx.currentTime + delay;

  // Deep drum body
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);

  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.28);

  // Leather skin transient slap
  if (nb) {
    const src = ctx.createBufferSource();
    src.buffer = nb;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(260, now);
    filter.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(gainPeak * 0.45, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.07);
  }
}

/** Resonant bronze war gong (敲鑼) with inharmonic metallic partials. */
export function playGong(gainPeak = 0.09, baseFreq = 185, delay = 0) {
  if (muted) return;
  const ctx = getAudioContext();
  const nb = getNoiseBuffer();
  if (!ctx) return;

  const ratios = [1, 1.41, 1.73, 2.24, 2.89];
  ratios.forEach((ratio, idx) => {
    const dur = 1.35 - idx * 0.14;
    const peak = gainPeak / (idx * 0.65 + 1);
    playTone(baseFreq * ratio, delay, dur, idx === 0 ? "triangle" : "sine", peak);
  });

  if (nb) {
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = nb;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.2, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(gainPeak * 0.55, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.3);
  }
}

/** Layered crowd battle cry ("殺——！") using formant-filtered noise + vocal swell. */
export function playBattleCry(gainPeak = 0.11, delay = 0) {
  if (muted) return;
  const ctx = getAudioContext();
  const nb = getNoiseBuffer();
  if (!ctx || !nb) return;

  // Staggered 3-voice crowd swell
  [0, 0.04, 0.085].forEach((offset, idx) => {
    const now = ctx.currentTime + delay + offset;
    const src = ctx.createBufferSource();
    src.buffer = nb;

    // Vocal formant 1 ("Ah / Sha" chest resonance)
    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(760 + idx * 55, now);
    f1.frequency.exponentialRampToValueAtTime(520 + idx * 40, now + 0.52);
    f1.Q.setValueAtTime(3.2, now);

    // Vocal formant 2 (bright shout edge)
    const f2 = ctx.createBiquadFilter();
    f2.type = "bandpass";
    f2.frequency.setValueAtTime(1320 + idx * 90, now);
    f2.frequency.exponentialRampToValueAtTime(980, now + 0.5);
    f2.Q.setValueAtTime(3.8, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak * 0.55, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    src.connect(f1);
    src.connect(f2);
    f1.connect(g);
    f2.connect(g);
    g.connect(ctx.destination);

    src.start(now);
    src.stop(now + 0.58);

    // Subtle low raspy vocal cord undertone
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(165 + idx * 14, now);
    osc.frequency.exponentialRampToValueAtTime(118 + idx * 8, now + 0.48);
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(gainPeak * 0.14, now + 0.07);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
    osc.connect(og);
    og.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  });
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
    drumPattern: null,
    gongSteps: null,
    crySteps: null,
    gain: 0.042
  },
  battle: {
    tempoMs: 250,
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
    // Driving war drum rhythm: heavy downbeats + double-tap war march
    drumPattern: [1, 0, 0.7, 0, 1, 0.55, 0.85, 0, 1, 0, 0.7, 0, 1, 0.6, 0.9, 0.5],
    gongSteps: new Set([0, 16]),
    crySteps: new Set([8, 24]),
    gain: 0.04
  },
  raid: {
    tempoMs: 220,
    melody: [
      659.25, 0, 880.0, 0, 659.25, 783.99, 880.0, 0,
      587.33, 0, 880.0, 0, 698.46, 659.25, 587.33, 0
    ],
    bass: [
      146.83, 146.83, 0, 146.83, 164.81, 0, 174.61, 0,
      146.83, 146.83, 0, 146.83, 130.81, 0, 146.83, 0
    ],
    drumPattern: [1, 0.6, 0, 0.8, 1, 0, 0.7, 0.5],
    gongSteps: new Set([0]),
    crySteps: new Set([8]),
    gain: 0.042
  },
  ambush: {
    tempoMs: 235,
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
    drumPattern: [1, 0.5, 0.85, 0, 1, 0.6, 0.9, 0.4],
    gongSteps: new Set([0, 16]),
    crySteps: new Set([4, 20]),
    gain: 0.042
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
    if (note) playPluck(note, currentMode === "peace" ? 0.72 : 0.34, track.gain);
    if (bass) playPluck(bass, 0.52, track.gain * 0.85, "sine");

    if (track.drumPattern) {
      const drumHit = track.drumPattern[idx % track.drumPattern.length];
      if (drumHit > 0) {
        playWarDrum(0.11 * drumHit, currentMode === "raid" ? 138 : 112);
      }
    }
    if (track.gongSteps?.has(idx)) {
      playGong(0.055, currentMode === "ambush" ? 155 : 185);
    }
    if (track.crySteps?.has(idx)) {
      playBattleCry(0.075);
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

/** Opening gong + war cry when battle starts! */
export function playBattleStartSound() {
  if (muted) return;
  playGong(0.1, 185, 0);
  playWarDrum(0.18, 125, 0.04);
  playBattleCry(0.11, 0.12);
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
  playGong(0.08, 220, 0);
  playTone(523.25, 0.0, 0.16, "triangle", 0.14);
  playTone(659.25, 0.11, 0.16, "triangle", 0.14);
  playTone(783.99, 0.22, 0.18, "triangle", 0.15);
  playTone(1046.5, 0.34, 0.42, "triangle", 0.18);
  playTone(523.25, 0.34, 0.42, "sine", 0.1);
}

/** Low solemn horn + drum on defeat or retreat. */
export function playDefeatSound() {
  if (muted) return;
  playGong(0.08, 145, 0);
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
