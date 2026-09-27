// Ses motoru: tüm efektler ve müzik WebAudio ile anlık üretilir (harici dosya yok).
const Sound = (() => {
  let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
  let musicOn = true, musicTimer = null, nextBeat = 0, beatIndex = 0;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.22; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  const now = () => ctx.currentTime;

  function noise(t, dur, { type = 'bandpass', f0 = 1000, f1 = f0, q = 1, vol = 0.3, bus = sfxBus, attack = 0.005 } = {}) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const flt = ctx.createBiquadFilter(); flt.type = type; flt.Q.value = q;
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt); flt.connect(g); g.connect(bus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  function tone(t, dur, { type = 'sine', f0 = 440, f1 = f0, vol = 0.3, bus = sfxBus, attack = 0.005 } = {}) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(bus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  const sfx = {
    whoosh(p = 1) { const t = now(); noise(t, 0.16, { f0: 1800 * p, f1: 500 * p, q: 1.2, vol: 0.16 }); },
    hit(strength = 1) {
      const t = now();
      tone(t, 0.12 + 0.08 * strength, { f0: 170, f1: 45, vol: 0.55 * Math.min(1.3, strength) });
      noise(t, 0.09 + 0.05 * strength, { type: 'lowpass', f0: 3500, f1: 600, vol: 0.4 * strength });
      if (strength > 1.2) noise(t + 0.01, 0.25, { type: 'bandpass', f0: 900, f1: 200, q: 0.7, vol: 0.3 });
    },
    block() {
      const t = now();
      tone(t, 0.07, { type: 'square', f0: 1200, f1: 700, vol: 0.1 });
      noise(t, 0.08, { type: 'highpass', f0: 3000, f1: 2000, vol: 0.2 });
      tone(t, 0.1, { f0: 220, f1: 110, vol: 0.2 });
    },
    fireball() {
      const t = now();
      tone(t, 0.35, { type: 'sawtooth', f0: 180, f1: 700, vol: 0.12 });
      noise(t, 0.45, { f0: 600, f1: 2500, q: 2, vol: 0.25 });
    },
    explode() {
      const t = now();
      noise(t, 0.45, { type: 'lowpass', f0: 2500, f1: 120, vol: 0.5 });
      tone(t, 0.3, { f0: 120, f1: 40, vol: 0.4 });
    },
    jump() { tone(now(), 0.12, { type: 'triangle', f0: 260, f1: 520, vol: 0.08 }); },
    land() { const t = now(); noise(t, 0.08, { type: 'lowpass', f0: 700, f1: 200, vol: 0.15 }); },
    thud() {
      const t = now();
      tone(t, 0.35, { f0: 110, f1: 35, vol: 0.6 });
      noise(t, 0.3, { type: 'lowpass', f0: 900, f1: 100, vol: 0.4 });
    },
    special() {
      const t = now();
      tone(t, 0.25, { type: 'square', f0: 330, f1: 990, vol: 0.06 });
      tone(t + 0.05, 0.25, { type: 'square', f0: 495, f1: 1485, vol: 0.05 });
    },
    superFlash() {
      const t = now();
      tone(t, 0.9, { type: 'sawtooth', f0: 110, f1: 880, vol: 0.14, attack: 0.05 });
      tone(t, 0.9, { type: 'sawtooth', f0: 165, f1: 1320, vol: 0.1, attack: 0.05 });
      noise(t, 0.9, { f0: 400, f1: 6000, q: 3, vol: 0.2, attack: 0.1 });
    },
    ko() {
      const t = now();
      tone(t, 1.6, { f0: 90, f1: 28, vol: 0.8 });
      noise(t, 1.4, { type: 'lowpass', f0: 1800, f1: 60, vol: 0.5 });
    },
    select() { tone(now(), 0.08, { type: 'triangle', f0: 660, f1: 880, vol: 0.12 }); },
    tick() { tone(now(), 0.05, { type: 'square', f0: 880, vol: 0.05 }); },
    gong() {
      const t = now();
      [110, 164.8, 220, 277].forEach((f, i) => tone(t, 2.2, { f0: f, f1: f * 0.98, vol: 0.18 / (i + 1), attack: 0.01 }));
      noise(t, 0.3, { type: 'bandpass', f0: 500, f1: 300, vol: 0.2 });
    },
  };

  // --- Müzik: taiko davulları + pentatonik koto melodisi ---
  const scale = [0, 3, 5, 7, 10, 12, 15, 17];
  const BPM = 112, STEP = 60 / BPM / 2;
  function scheduleMusic() {
    if (!ctx || !musicOn) return;
    while (nextBeat < ctx.currentTime + 0.25) {
      const t = nextBeat, i = beatIndex % 32;
      if (i % 8 === 0 || i % 8 === 3 || i === 14 || i === 30) {
        tone(t, 0.45, { f0: 95, f1: 42, vol: 0.9, bus: musicBus });
        noise(t, 0.12, { type: 'lowpass', f0: 800, f1: 150, vol: 0.3, bus: musicBus });
      }
      if (i % 8 === 4) noise(t, 0.2, { type: 'bandpass', f0: 1800, f1: 900, q: 0.8, vol: 0.35, bus: musicBus });
      if (i % 2 === 1) noise(t, 0.04, { type: 'highpass', f0: 7000, vol: 0.08, bus: musicBus });
      if (i % 16 === 0) tone(t, STEP * 15, { type: 'sawtooth', f0: 55 * (i === 16 ? 0.89 : 1), vol: 0.07, bus: musicBus, attack: 0.3 });
      if (Math.random() < (i % 4 === 0 ? 0.7 : 0.28)) {
        const n = scale[(Math.random() * scale.length) | 0];
        const f = 220 * Math.pow(2, n / 12);
        tone(t, 0.5, { type: 'triangle', f0: f, f1: f * 0.995, vol: 0.14, bus: musicBus });
        tone(t, 0.25, { type: 'sine', f0: f * 2, vol: 0.05, bus: musicBus });
      }
      nextBeat += STEP; beatIndex++;
    }
  }

  function startMusic() {
    if (!ctx) return;
    if (musicTimer) return;
    nextBeat = ctx.currentTime + 0.1;
    musicTimer = setInterval(scheduleMusic, 60);
  }

  function toggleMusic() {
    musicOn = !musicOn;
    if (musicBus) musicBus.gain.setTargetAtTime(musicOn ? 0.22 : 0, ctx.currentTime, 0.1);
    if (musicOn && ctx) nextBeat = ctx.currentTime + 0.1;
    return musicOn;
  }

  // Spiker: tarayıcı Türkçe konuşma sentezini destekliyorsa kullanılır.
  function announce(text) {
    try {
      if (!('speechSynthesis' in window)) return;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'tr-TR'; u.rate = 0.95; u.pitch = 0.6; u.volume = 0.9;
      const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith('tr'));
      if (v) u.voice = v;
      speechSynthesis.speak(u);
    } catch (e) { /* spiker isteğe bağlı */ }
  }

  function play(name, arg) {
    if (!ctx || !sfx[name]) return;
    try { sfx[name](arg); } catch (e) { /* ses hatası oyunu durdurmasın */ }
  }

  return { init, play, startMusic, toggleMusic, announce, get musicOn() { return musicOn; } };
})();
