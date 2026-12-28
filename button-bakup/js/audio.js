"use strict";
/* Áudio e vibração */
/* =========================================================
   ÁUDIO — tudo gerado na hora (WebAudio), sem arquivos externos
   ========================================================= */
const sfx = (() => {
  let ac = null, master = null, musicTimer = null, step = 0, last = 0;
  function ensure() {
    if (ac) return ac;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    try { ac = new C(); master = ac.createGain(); master.connect(ac.destination); } catch (e) { ac = null; }
    return ac;
  }
  function unlock() { const a = ensure(); if (a && a.state === "suspended") a.resume(); }
  function tone(f, d, type, vol, delay, slide) {
    const a = ensure(); if (!a || S.sfx <= 0) return;
    const t = a.currentTime + (delay || 0), o = a.createOscillator(), g = a.createGain();
    o.type = type || "sine"; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * S.sfx), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
  }
  function noise(d, vol, delay, lp) {
    const a = ensure(); if (!a || S.sfx <= 0) return;
    const n = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, n, a.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(); s.buffer = buf;
    const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp || 1800;
    const g = a.createGain(); g.gain.value = vol * S.sfx;
    s.connect(f); f.connect(g); g.connect(master); s.start(a.currentTime + (delay || 0));
  }
  const api = {
    unlock,
    hit(i) { const now = performance.now(); if (now - last < 28) return; last = now; const v = clamp(i / 900, 0.05, 1); tone(180 + v * 260, 0.07, "triangle", 0.35 * v + 0.05, 0, -90); noise(0.04, 0.25 * v, 0, 2500); },
    wall(i) { const v = clamp(i / 900, 0.05, 1); tone(110, 0.06, "sine", 0.25 * v + 0.03, 0, -40); },
    post() { tone(880, 0.25, "triangle", 0.35, 0, -300); noise(0.05, 0.2, 0, 4000); },
    whistle() { tone(2300, 0.18, "sine", 0.3); tone(2500, 0.22, "sine", 0.3, 0.2); },
    click() { tone(520, 0.05, "square", 0.12); },
    goal() { noise(1.6, 0.5, 0, 1400); [392, 523, 659, 784].forEach((f, i) => tone(f, 0.28, "sawtooth", 0.16, i * 0.12)); tone(784, 0.7, "sawtooth", 0.18, 0.5); },
    save() { tone(300, 0.18, "square", 0.2, 0, -120); },
    miss() { tone(220, 0.35, "sawtooth", 0.18, 0, -120); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, "triangle", 0.25, i * 0.15)); },
    musicStart() {
      const a = ensure(); if (!a || musicTimer) return;
      const notes = [262, 330, 392, 330, 294, 370, 440, 370, 262, 330, 392, 523, 349, 440, 523, 440];
      const bass = [131, 131, 147, 147, 175, 175, 147, 147];
      musicTimer = setInterval(() => {
        if (!S.music || S.sfx <= 0 || document.hidden) return;
        const t = a.currentTime + 0.05;
        for (let i = 0; i < 8; i++) {
          const f = notes[(step + i) % notes.length];
          const o = a.createOscillator(), g = a.createGain(); o.type = "triangle"; o.frequency.value = f;
          const tt = t + i * 0.28; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.05 * S.sfx, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.26);
          o.connect(g); g.connect(master); o.start(tt); o.stop(tt + 0.3);
          if (i % 2 === 0) { const b = a.createOscillator(), bg = a.createGain(); b.type = "sine"; b.frequency.value = bass[((step + i) / 2 | 0) % bass.length]; bg.gain.setValueAtTime(0.0001, tt); bg.gain.exponentialRampToValueAtTime(0.07 * S.sfx, tt + 0.03); bg.gain.exponentialRampToValueAtTime(0.0001, tt + 0.5); b.connect(bg); bg.connect(master); b.start(tt); b.stop(tt + 0.55); }
        }
        step = (step + 8) % notes.length;
      }, 2240);
    },
    musicStop() { clearInterval(musicTimer); musicTimer = null; }
  };
  return api;
})();
function vibrate(p) { if (S.vib && navigator.vibrate) { try { navigator.vibrate(p); } catch (e) {} } }
