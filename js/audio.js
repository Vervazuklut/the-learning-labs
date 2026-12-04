/* Ambient audio + gentle micro-SFX — synthesized live with Web Audio. Zero MB downloaded. */
window.Ambient = (function () {
  let ctx, master, current = 'off', nodes = [], timers = [], volume = 0.5;

  function ensure() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = volume;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        const res = ctx.resume();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function noiseBuffer(type) {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        else if (type === 'pink') {
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
        } else if (type === 'crackle') { d[i] = Math.random() < 0.0006 ? (Math.random() * 2 - 1) * 0.6 : 0; }
        else d[i] = w;
      }
    }
    return buf;
  }

  function loopNoise(type, gainVal, filters) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(type); src.loop = true;
    const g = ctx.createGain(); g.gain.value = 0;
    let node = src;
    (filters || []).forEach((f) => { const bq = ctx.createBiquadFilter(); bq.type = f[0]; bq.frequency.value = f[1]; if (f[2]) bq.Q.value = f[2]; node.connect(bq); node = bq; });
    node.connect(g); g.connect(master); src.start();
    g.gain.linearRampToValueAtTime(gainVal, ctx.currentTime + 1.5);
    nodes.push(src, g);
    return g;
  }

  function lofi() {
    const chords = [[261.63, 329.63, 392, 493.88], [220, 261.63, 329.63, 392], [174.61, 220, 261.63, 329.63], [196, 246.94, 293.66, 349.23]];
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.6;
    const bus = ctx.createGain(); bus.gain.value = 0.16; lp.connect(bus); bus.connect(master);
    nodes.push(lp, bus);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.3; const lfoG = ctx.createGain(); lfoG.gain.value = 3;
    lfo.connect(lfoG); lfo.start(); nodes.push(lfo, lfoG);
    let i = 0;
    const playChord = () => {
      if (!ctx || ctx.state === 'closed') return;
      const t = ctx.currentTime; const ch = chords[i++ % chords.length];
      ch.forEach((f, k) => {
        [f, f / 2].forEach((freq, oct) => {
          const o = ctx.createOscillator(); o.type = oct ? 'sine' : 'triangle'; o.frequency.value = freq; o.detune.value = (k - 1.5) * 4;
          lfoG.connect(o.detune);
          const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(oct ? 0.22 : 0.16, t + 1.2); g.gain.linearRampToValueAtTime(0.0001, t + 4.3);
          o.connect(g); g.connect(lp); o.start(t); o.stop(t + 4.5);
        });
      });
      const m = ctx.createOscillator(); m.type = 'sine'; m.frequency.value = ch[Math.floor(Math.random() * 4)] * 2;
      const mg = ctx.createGain(); const st = t + 1 + Math.random() * 1.5;
      mg.gain.setValueAtTime(0, st); mg.gain.linearRampToValueAtTime(0.12, st + 0.02); mg.gain.exponentialRampToValueAtTime(0.0001, st + 1.4);
      m.connect(mg); mg.connect(lp); m.start(st); m.stop(st + 1.5);
    };
    playChord(); timers.push(setInterval(playChord, 4000));
    loopNoise('crackle', 0.5, [['highpass', 1200]]);
    loopNoise('pink', 0.05, [['lowpass', 1800]]);
  }

  function stopAll() {
    timers.forEach(clearInterval); timers = [];
    const old = nodes; nodes = [];
    if (!ctx) return;
    old.forEach((n) => { try { if (n.gain) n.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); } catch (e) {} });
    setTimeout(() => old.forEach((n) => { try { n.stop && n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }), 500);
  }

  function play(kind) {
    current = (kind && typeof kind === 'string') ? kind : 'off';
    try { stopAll(); } catch (e) {}
    if (current === 'off') return;
    if (!ensure()) return;
    try {
      if (current === 'rain') { loopNoise('pink', 0.9, [['highpass', 500], ['lowpass', 7000]]); loopNoise('brown', 0.35, [['lowpass', 300]]); }
      else if (current === 'brown') loopNoise('brown', 0.9, [['lowpass', 600]]);
      else if (current === 'lofi') lofi();
    } catch (e) {}
  }

  function stop() {
    play('off');
  }

  function chime() {
    try {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const dest = master || ctx.destination;
      [659.25, 830.61, 987.77, 1318.5].forEach((f, i) => {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = ctx.createGain(); const s = t + i * 0.16;
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.25, s + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, s + 1.6);
        o.connect(g); g.connect(dest); o.start(s); o.stop(s + 1.7);
      });
    } catch (e) {}
  }

  function sfx(kind) {
    try {
      if (!ensure()) return;
      const t = ctx.currentTime;
      const dest = master || ctx.destination;
      const tone = (freq, dur, type, vol, delay) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type || 'sine';
        o.frequency.setValueAtTime(freq, t + (delay || 0));
        g.gain.setValueAtTime(0.0001, t + (delay || 0));
        g.gain.linearRampToValueAtTime(vol || 0.09, t + (delay || 0) + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (delay || 0) + dur);
        o.connect(g); g.connect(dest);
        o.start(t + (delay || 0)); o.stop(t + (delay || 0) + dur + 0.02);
      };
      if (kind === 'enter') { tone(440, 0.14, 'sine', 0.08, 0); tone(659.25, 0.2, 'sine', 0.09, 0.07); }
      else if (kind === 'pet') { tone(587.33, 0.12, 'triangle', 0.08, 0); tone(880, 0.18, 'triangle', 0.08, 0.06); }
      else if (kind === 'correct') { tone(523.25, 0.14, 'triangle', 0.09, 0); tone(659.25, 0.22, 'triangle', 0.1, 0.07); }
      else if (kind === 'wrong') { tone(220, 0.16, 'sine', 0.07, 0); tone(185, 0.2, 'sine', 0.07, 0.07); }
      else if (kind === 'click') { tone(660, 0.055, 'triangle', 0.05, 0); }
    } catch (e) {}
  }

  function setVolume(v) {
    const n = Number(v);
    volume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
    try {
      if (master && ctx) {
        if (master.gain.cancelScheduledValues) master.gain.cancelScheduledValues(ctx.currentTime);
        master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
        master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.08);
      }
    } catch (e) {}
  }

  return {
    play, stop, chime, sfx,
    get current() { return current; },
    setVolume,
    get volume() { return volume; }
  };
})();
