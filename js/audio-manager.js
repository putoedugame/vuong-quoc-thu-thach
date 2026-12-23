/* =========================================================
   VQTT - Offline Web Audio API Synthesizer (BGM + All SFX)
   Zero external audio files required; works offline & file://
   ========================================================= */
window.VQTT = window.VQTT || {};

(function (ns) {
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let sfxGain = null;
  let musicTimer = null;
  let musicStep = 0;
  let isDucked = false;

  // Pleasant magical pentatonic adventure melody (MIDI notes)
  const MELODY = [
    72, 0, 76, 79, 81, 0, 79, 76,
    74, 0, 76, 79, 76, 0, 72, 0,
    72, 0, 76, 79, 84, 0, 81, 79,
    76, 74, 72, 74, 72, 0, 0, 0
  ];
  const BASS = [
    48, 0, 55, 0, 53, 0, 55, 0,
    50, 0, 55, 0, 48, 0, 55, 0,
    48, 0, 55, 0, 53, 0, 57, 0,
    50, 0, 55, 0, 48, 0, 0, 0
  ];

  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.9;
      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = ns.State.data.settings.music ? 0.16 : 0;
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = ns.State.data.settings.soundEffects ? 0.55 : 0;
      sfxGain.connect(masterGain);
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, gainVal, startDelay, targetBus, slideTo) {
    const c = ensureContext();
    if (!c || !freq) return;
    const now = c.currentTime + (startDelay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainVal || 0.25, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(targetBus || sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, filterFreq, gainVal, startDelay) {
    const c = ensureContext();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = filterFreq || 1200;
    flt.Q.value = 1.2;
    const g = c.createGain();
    const now = c.currentTime + (startDelay || 0);
    g.gain.setValueAtTime(gainVal || 0.25, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  const Audio = {
    unlock() {
      ensureContext();
      this.syncVolume();
      if (ns.State.data.settings.music && !musicTimer) {
        this.startMusic();
      }
    },

    syncVolume() {
      if (!ctx) return;
      const musicOn = !!ns.State.data.settings.music;
      const sfxOn = !!ns.State.data.settings.soundEffects;
      const targetMusic = musicOn ? (isDucked ? 0.05 : 0.16) : 0;
      musicGain.gain.setTargetAtTime(targetMusic, ctx.currentTime, 0.12);
      sfxGain.gain.setTargetAtTime(sfxOn ? 0.55 : 0, ctx.currentTime, 0.06);
    },

    duck(flag) {
      isDucked = !!flag;
      this.syncVolume();
    },

    startMusic() {
      if (musicTimer) return;
      musicTimer = setInterval(() => {
        if (!ns.State.data.settings.music || !ctx || ctx.state !== 'running') return;
        const m = MELODY[musicStep % MELODY.length];
        const b = BASS[musicStep % BASS.length];
        if (m) tone(midiToFreq(m), 0.24, 'triangle', 0.28, 0, musicGain);
        if (b) tone(midiToFreq(b), 0.36, 'sine', 0.22, 0, musicGain);
        musicStep++;
      }, 240);
    },

    toggleAll() {
      const s = ns.State.data.settings;
      const anyOn = s.music || s.soundEffects;
      s.music = !anyOn;
      s.soundEffects = !anyOn;
      ensureContext();
      this.syncVolume();
      if (s.music) this.startMusic();
      ns.State.save();
      return !anyOn;
    },

    play(name) {
      if (!ns.State.data.settings.soundEffects) return;
      ensureContext();
      if (!ctx) return;
      switch (name) {
        case 'click':
          tone(660, 0.07, 'triangle', 0.25, 0, sfxGain, 880);
          break;
        case 'panelOpen':
          tone(440, 0.11, 'sine', 0.2, 0, sfxGain, 660);
          tone(660, 0.14, 'triangle', 0.18, 0.06, sfxGain, 880);
          break;
        case 'panelClose':
          tone(520, 0.09, 'sine', 0.16, 0, sfxGain, 330);
          break;
        case 'shuffleTick':
          tone(760 + Math.random() * 240, 0.05, 'triangle', 0.18, 0);
          break;
        case 'woodCrack':
          noiseBurst(0.14, 700, 0.45, 0);
          noiseBurst(0.18, 420, 0.38, 0.11);
          tone(180, 0.14, 'sawtooth', 0.2, 0, sfxGain, 70);
          break;
        case 'fallWhistle':
          tone(860, 0.65, 'sine', 0.28, 0, sfxGain, 180);
          tone(160, 0.18, 'triangle', 0.25, 0.62, sfxGain, 75);
          break;
        case 'laser':
          tone(1280, 0.24, 'sawtooth', 0.22, 0, sfxGain, 260);
          tone(920, 0.18, 'square', 0.12, 0.02, sfxGain, 180);
          break;
        case 'chickenCluck':
          tone(540, 0.09, 'triangle', 0.26, 0, sfxGain, 780);
          tone(680, 0.09, 'triangle', 0.24, 0.09, sfxGain, 430);
          break;
        case 'shieldBounce':
          tone(360, 0.14, 'sine', 0.32, 0, sfxGain, 760);
          tone(620, 0.16, 'triangle', 0.26, 0.11, sfxGain, 420);
          break;
        case 'sprayMist':
          noiseBurst(0.32, 3400, 0.32, 0);
          noiseBurst(0.24, 2800, 0.22, 0.12);
          break;
        case 'bubblePop':
          [0, 0.08, 0.15, 0.23].forEach((d, i) => {
            tone(480 + i * 160, 0.09, 'sine', 0.24, d, sfxGain, 980 + i * 140);
          });
          break;
        case 'virusGrumble':
          tone(210, 0.18, 'sawtooth', 0.22, 0, sfxGain, 145);
          tone(175, 0.22, 'sawtooth', 0.22, 0.18, sfxGain, 115);
          break;
        case 'blackholePull':
          tone(480, 0.72, 'sine', 0.26, 0, sfxGain, 85);
          tone(720, 0.65, 'triangle', 0.18, 0.05, sfxGain, 110);
          break;
        case 'planetSparkle':
          [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.22, i * 0.07));
          break;
        case 'ufoBeam':
          tone(320, 0.55, 'sine', 0.22, 0, sfxGain, 640);
          tone(480, 0.55, 'triangle', 0.18, 0.06, sfxGain, 960);
          break;
        case 'cardFlip':
          tone(600, 0.09, 'triangle', 0.22, 0, sfxGain, 980);
          break;
        case 'ufoAbduct':
          tone(720, 0.18, 'sine', 0.24, 0, sfxGain, 480);
          tone(480, 0.35, 'sine', 0.26, 0.14, sfxGain, 1080);
          break;
        case 'correct':
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            tone(f, 0.26, 'triangle', 0.3, i * 0.08);
          });
          break;
        case 'wrong':
          // Friendly comical descending boing (not harsh!)
          tone(420, 0.2, 'triangle', 0.28, 0, sfxGain, 310);
          tone(320, 0.32, 'sine', 0.26, 0.16, sfxGain, 210);
          break;
        case 'victory':
          [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            const d = i < 4 ? i * 0.09 : 0.44 + (i - 4) * 0.11;
            tone(f, 0.34, 'triangle', 0.3, d);
          });
          break;
      }
    }
  };

  ns.Audio = Audio;
})(window.VQTT);
