const MUTE_KEY = "threeKingdomAudioMuted";

let audioCtx = null;
let noiseBuffer = null;
let currentMode = "peace";
let bgmStarted = false;
let bgmPlaying = false;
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

const boundLoopTracks = new WeakSet();

function bindBgmLoop(track, isBattleTrack) {
  if (!track || boundLoopTracks.has(track)) return;
  boundLoopTracks.add(track);
  track.loop = true;

  const isCurrentlyActive = () => {
    const useBattle = currentMode === "battle" || currentMode === "raid" || currentMode === "ambush";
    return !muted && bgmStarted && useBattle === isBattleTrack;
  };

  const restartTrack = () => {
    if (!isCurrentlyActive()) return;
    track.currentTime = 0;
    const p = track.play();
    if (p && typeof p.catch === "function") {
      p.then(() => { bgmPlaying = true; }).catch(() => { bgmPlaying = false; });
    }
  };

  track.addEventListener("ended", restartTrack);
  track.addEventListener("timeupdate", () => {
    if (
      isCurrentlyActive() &&
      Number.isFinite(track.duration) &&
      track.duration > 1 &&
      track.currentTime >= track.duration - 0.25
    ) {
      restartTrack();
    }
  });
}

function getBgmTracks() {
  if (typeof document === "undefined") return { peace: null, battle: null };
  const peace = document.getElementById("bgmPeace");
  const battle = document.getElementById("bgmBattle");
  bindBgmLoop(peace, false);
  bindBgmLoop(battle, true);
  return { peace, battle };
}

function syncBgmPlayback() {
  const { peace, battle } = getBgmTracks();
  if (!peace && !battle) return;

  if (muted || !bgmStarted) {
    peace?.pause();
    battle?.pause();
    bgmPlaying = false;
    return;
  }

  const useBattle = currentMode === "battle" || currentMode === "raid" || currentMode === "ambush";
  const active = useBattle ? battle : peace;
  const inactive = useBattle ? peace : battle;

  if (inactive) {
    inactive.pause();
  }
  if (active) {
    active.loop = true;
    active.volume = 0.48;
    active.playbackRate = currentMode === "raid" || currentMode === "ambush" ? 1.06 : 1.0;
    if (
      active.ended ||
      (Number.isFinite(active.duration) && active.duration > 1 && active.currentTime >= active.duration - 0.25)
    ) {
      active.currentTime = 0;
    }
    if (active.paused) {
      const playPromise = active.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            bgmPlaying = true;
          })
          .catch(() => {
            bgmPlaying = false;
          });
      } else {
        bgmPlaying = true;
      }
    } else {
      bgmPlaying = true;
    }
  }
}

export function isAudioMuted() {
  return muted;
}

export function isAudioUnlocked() {
  if (muted) return true;
  const ctxReady = !audioCtx || audioCtx.state === "running";
  return ctxReady && bgmPlaying;
}

export function unlockAudio() {
  getAudioContext();
  if (!bgmStarted) {
    bgmStarted = true;
  }
  syncBgmPlayback();
  return isAudioUnlocked();
}

export function startBgm(mode = currentMode) {
  currentMode = mode || "peace";
  bgmStarted = true;
  syncBgmPlayback();
}

export function setBgmMode(mode) {
  const next = mode || "peace";
  if (next === currentMode) return;
  currentMode = next;
  if (bgmStarted) {
    syncBgmPlayback();
  }
}

export function stopBgm() {
  bgmStarted = false;
  syncBgmPlayback();
}

export function toggleAudioMute() {
  muted = !muted;
  if (typeof localStorage !== "undefined") {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  }
  if (!muted) {
    bgmStarted = true;
  }
  syncBgmPlayback();
  return muted;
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

/** Heavy Chinese leather war drum: deep body thud + tight drumhead snap. */
export function playWarDrum(gainPeak = 0.16, startFreq = 118, delay = 0) {
  if (muted) return;
  const ctx = getAudioContext();
  const nb = getNoiseBuffer();
  if (!ctx) return;

  const now = ctx.currentTime + delay;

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

  [0, 0.04, 0.085].forEach((offset, idx) => {
    const now = ctx.currentTime + delay + offset;
    const src = ctx.createBufferSource();
    src.buffer = nb;

    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(760 + idx * 55, now);
    f1.frequency.exponentialRampToValueAtTime(520 + idx * 40, now + 0.52);
    f1.Q.setValueAtTime(3.2, now);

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
  });
}

/** Opening gong + war cry when battle starts! */
export function playBattleStartSound() {
  if (muted) return;
  playGong(0.1, 185, 0);
  playWarDrum(0.18, 125, 0.04);
  playBattleCry(0.1, 0.12);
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

/** Crisp, subtle UI tap sound for general button presses. */
export function playButtonClickSound() {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.075, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/** Bright metallic coin clink sound when purchasing items. */
export function playCoinSound() {
  if (muted) return;
  playTone(987.77, 0.0, 0.08, "sine", 0.11);
  playTone(1318.51, 0.055, 0.24, "sine", 0.12);
  playTone(2637.02, 0.055, 0.16, "triangle", 0.03);
}
