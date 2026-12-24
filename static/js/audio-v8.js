/**
 * VALKYR GT-01 — Procedural Web Audio V8 Engine & Luxury Ambient Synthesizer
 */
export const cinemaAudio = {
  ctx: null,
  masterGain: null,
  engineGain: null,
  musicGain: null,
  osc1: null,
  osc2: null,
  oscSub: null,
  turboOsc: null,
  turboGain: null,
  engineFilter: null,
  musicTimer: null,
  beatStep: 0,
  lastGear: 5,
  soundOn: true,
  musicOn: true,
  studioMusicOn: false,
  inCinema: false,
  cinemaPaused: false,
  volume: 0.72,
  tracks: [],
  trackIdx: 0,
  initialized: false,
  restartMusicTimer: null,
  triggerStep: null
};

export function initCinemaAudio() {
  if (cinemaAudio.initialized) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  const ctx = new AudioCtx();
  cinemaAudio.ctx = ctx;

  const master = ctx.createGain();
  master.gain.value = 0.0;
  master.connect(ctx.destination);
  cinemaAudio.masterGain = master;

  const engGain = ctx.createGain();
  engGain.gain.value = 0.28;
  const engFilter = ctx.createBiquadFilter();
  engFilter.type = 'lowpass';
  engFilter.frequency.value = 380;
  engFilter.Q.value = 2.2;
  engFilter.connect(engGain);
  engGain.connect(master);

  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.value = 95;
  const o1g = ctx.createGain();
  o1g.gain.value = 0.28;
  o1.connect(o1g);
  o1g.connect(engFilter);

  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = 142;
  const o2g = ctx.createGain();
  o2g.gain.value = 0.22;
  o2.connect(o2g);
  o2g.connect(engFilter);

  const oSub = ctx.createOscillator();
  oSub.type = 'sine';
  oSub.frequency.value = 52;
  const oSubG = ctx.createGain();
  oSubG.gain.value = 0.42;
  oSub.connect(oSubG);
  oSubG.connect(engGain);

  const tOsc = ctx.createOscillator();
  tOsc.type = 'sine';
  tOsc.frequency.value = 1250;
  const tGain = ctx.createGain();
  tGain.gain.value = 0.008;
  tOsc.connect(tGain);
  tGain.connect(master);

  o1.start();
  o2.start();
  oSub.start();
  tOsc.start();

  cinemaAudio.engineGain = engGain;
  cinemaAudio.engineFilter = engFilter;
  cinemaAudio.osc1 = o1;
  cinemaAudio.osc2 = o2;
  cinemaAudio.oscSub = oSub;
  cinemaAudio.turboOsc = tOsc;
  cinemaAudio.turboGain = tGain;

  const musGain = ctx.createGain();
  musGain.gain.value = 0.65;
  const musFilter = ctx.createBiquadFilter();
  musFilter.type = 'lowpass';
  musFilter.frequency.value = 3400;
  musFilter.connect(musGain);
  musGain.connect(master);
  cinemaAudio.musicGain = musGain;

  const ambientTracks = [
    {
      name: 'Nocturne Drive',
      short: 'Nocturne',
      stepMs: 278,
      hasKick: true,
      padWave: 'triangle',
      chords: [
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [146.83, 174.61, 220.0, 261.63],
        [164.81, 196.0, 246.94, 293.66]
      ],
      bass: [55.0, 43.65, 36.71, 41.2]
    },
    {
      name: 'Glass Horizon',
      short: 'Horizon',
      stepMs: 390,
      hasKick: false,
      padWave: 'sine',
      chords: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [196.0, 246.94, 293.66, 392.0],
        [174.61, 220.0, 261.63, 349.23]
      ],
      bass: [65.41, 55.0, 49.0, 43.65]
    },
    {
      name: 'Graphite Pulse',
      short: 'Pulse',
      stepMs: 254,
      hasKick: true,
      padWave: 'sawtooth',
      chords: [
        [196.0, 233.08, 293.66, 349.23],
        [155.56, 196.0, 233.08, 293.66],
        [174.61, 220.0, 261.63, 329.63],
        [146.83, 174.61, 220.0, 261.63]
      ],
      bass: [49.0, 38.89, 43.65, 36.71]
    }
  ];

  cinemaAudio.tracks = ambientTracks;
  cinemaAudio.trackIdx = 0;

  function triggerStep() {
    const allowCinema = cinemaAudio.inCinema && !cinemaAudio.cinemaPaused && cinemaAudio.soundOn && cinemaAudio.musicOn;
    const allowStudio = !cinemaAudio.inCinema && cinemaAudio.studioMusicOn;
    if (!allowCinema && !allowStudio) return;

    const tr = ambientTracks[cinemaAudio.trackIdx];
    const now = ctx.currentTime;
    const step = cinemaAudio.beatStep % 32;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;

    if (beatInBar === 0) {
      tr.chords[bar].forEach((freq) => {
        const pOsc = ctx.createOscillator();
        pOsc.type = tr.padWave;
        pOsc.frequency.setValueAtTime(freq, now);
        const pG = ctx.createGain();
        pG.gain.setValueAtTime(0.0001, now);
        pG.gain.linearRampToValueAtTime(tr.padWave === 'sawtooth' ? 0.08 : 0.16, now + 0.25);
        pG.gain.exponentialRampToValueAtTime(0.0001, now + (tr.stepMs * 8) / 1000);
        pOsc.connect(pG);
        pG.connect(musFilter);
        pOsc.start(now);
        pOsc.stop(now + (tr.stepMs * 8.2) / 1000);
      });
    }

    if (tr.hasKick || beatInBar % 2 === 0) {
      const bOsc = ctx.createOscillator();
      bOsc.type = tr.hasKick ? 'sawtooth' : 'sine';
      bOsc.frequency.setValueAtTime(tr.bass[bar], now);
      const bF = ctx.createBiquadFilter();
      bF.type = 'lowpass';
      bF.frequency.setValueAtTime(beatInBar % 2 === 0 ? 520 : 320, now);
      const bG = ctx.createGain();
      bG.gain.setValueAtTime(tr.hasKick ? (beatInBar % 2 === 0 ? 0.34 : 0.2) : 0.24, now);
      bG.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
      bOsc.connect(bF);
      bF.connect(bG);
      bG.connect(musFilter);
      bOsc.start(now);
      bOsc.stop(now + 0.27);
    }

    if (tr.hasKick && beatInBar % 2 === 0) {
      const kOsc = ctx.createOscillator();
      kOsc.type = 'sine';
      kOsc.frequency.setValueAtTime(112, now);
      kOsc.frequency.exponentialRampToValueAtTime(38, now + 0.12);
      const kG = ctx.createGain();
      kG.gain.setValueAtTime(0.55, now);
      kG.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      kOsc.connect(kG);
      kG.connect(musGain);
      kOsc.start(now);
      kOsc.stop(now + 0.2);
    }

    cinemaAudio.beatStep += 1;
  }

  cinemaAudio.restartMusicTimer = () => {
    if (cinemaAudio.musicTimer) clearInterval(cinemaAudio.musicTimer);
    cinemaAudio.musicTimer = setInterval(triggerStep, ambientTracks[cinemaAudio.trackIdx].stepMs);
  };
  cinemaAudio.triggerStep = triggerStep;
  cinemaAudio.restartMusicTimer();
  cinemaAudio.initialized = true;
}

export function updateCinemaAudioLevels() {
  if (!cinemaAudio.initialized || !cinemaAudio.ctx) return;
  const now = cinemaAudio.ctx.currentTime;
  const inCinema = cinemaAudio.inCinema && !cinemaAudio.cinemaPaused && cinemaAudio.soundOn;
  const inStudio = !cinemaAudio.inCinema && cinemaAudio.studioMusicOn;
  cinemaAudio.masterGain.gain.setTargetAtTime(inCinema || inStudio ? cinemaAudio.volume : 0.0, now, 0.08);
  cinemaAudio.engineGain.gain.setTargetAtTime(inCinema ? 0.26 : 0.0, now, 0.08);
  cinemaAudio.musicGain.gain.setTargetAtTime((inCinema && cinemaAudio.musicOn) || inStudio ? 0.65 : 0.0, now, 0.08);
}

export function updateEngineSound(rpm, gear) {
  if (!cinemaAudio.initialized || !cinemaAudio.ctx || !cinemaAudio.soundOn || cinemaAudio.cinemaPaused) return;
  const now = cinemaAudio.ctx.currentTime;
  const ratio = Math.max(0, Math.min(1, (rpm - 3500) / 5300));
  const baseFreq = 58 + ratio * 125;

  if (gear !== cinemaAudio.lastGear) {
    cinemaAudio.lastGear = gear;
    cinemaAudio.engineGain.gain.cancelScheduledValues(now);
    cinemaAudio.engineGain.gain.setValueAtTime(0.06, now);
    cinemaAudio.engineGain.gain.linearRampToValueAtTime(0.26, now + 0.12);
  }

  cinemaAudio.osc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
  cinemaAudio.osc2.frequency.setTargetAtTime(baseFreq * 1.498, now, 0.06);
  cinemaAudio.oscSub.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.06);
  cinemaAudio.engineFilter.frequency.setTargetAtTime(260 + ratio * 520, now, 0.08);
  cinemaAudio.turboOsc.frequency.setTargetAtTime(1150 + ratio * 1050, now, 0.08);
  cinemaAudio.turboGain.gain.setTargetAtTime(0.004 + ratio * 0.014, now, 0.08);
}

export function cycleAmbientTrack() {
  initCinemaAudio();
  if (!cinemaAudio.tracks.length) return;
  cinemaAudio.trackIdx = (cinemaAudio.trackIdx + 1) % cinemaAudio.tracks.length;
  cinemaAudio.beatStep = 0;
  if (cinemaAudio.restartMusicTimer) cinemaAudio.restartMusicTimer();
  const tr = cinemaAudio.tracks[cinemaAudio.trackIdx];
  const ct = document.getElementById('cinemaTrackBtn');
  const st = document.getElementById('studioTrackNextBtn');
  if (ct) ct.textContent = `♪ ${tr.short}`;
  if (st) st.textContent = `Numera: ${tr.name}`;
}

export function playStudioRev() {
  initCinemaAudio();
  if (!cinemaAudio.ctx) return;
  if (cinemaAudio.ctx.state === 'suspended') cinemaAudio.ctx.resume().catch(() => {});
  const ctx = cinemaAudio.ctx;
  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, now);
  master.gain.linearRampToValueAtTime(0.16, now + 0.12);
  master.gain.exponentialRampToValueAtTime(0.001, now + 1.35);
  master.connect(ctx.destination);

  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(240, now);
  filt.frequency.exponentialRampToValueAtTime(1150, now + 0.45);
  filt.frequency.exponentialRampToValueAtTime(260, now + 1.3);
  filt.connect(master);

  const o1 = ctx.createOscillator();
  o1.type = 'sawtooth';
  o1.frequency.setValueAtTime(62, now);
  o1.frequency.exponentialRampToValueAtTime(215, now + 0.45);
  o1.frequency.exponentialRampToValueAtTime(64, now + 1.3);
  const o2 = ctx.createOscillator();
  o2.type = 'triangle';
  o2.frequency.setValueAtTime(93, now);
  o2.frequency.exponentialRampToValueAtTime(322, now + 0.45);
  o2.frequency.exponentialRampToValueAtTime(96, now + 1.3);
  o1.connect(filt);
  o2.connect(filt);
  o1.start(now);
  o2.start(now);
  o1.stop(now + 1.38);
  o2.stop(now + 1.38);

  const fill = document.getElementById('studioRpmFill');
  const txt = document.getElementById('studioRpmText');
  if (fill && txt) {
    const start = performance.now();
    function animRev(t) {
      const p = (t - start) / 1350;
      if (p >= 1) {
        fill.style.width = '14%';
        txt.textContent = '1.100 o/min';
        return;
      }
      const curve = p < 0.36 ? p / 0.36 : Math.max(0, 1 - (p - 0.36) / 0.64);
      const rpm = Math.round(1100 + curve * 7700);
      fill.style.width = `${14 + curve * 86}%`;
      txt.textContent = `${rpm.toLocaleString('sr-RS')} o/min`;
      requestAnimationFrame(animRev);
    }
    requestAnimationFrame(animRev);
  }
}
