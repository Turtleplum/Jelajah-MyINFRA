/* Chiptune music for battle.html and tpata.html, made with WebAudio (no audio files).
   Two tracks: "town" (the TPATA Land theme, calm) and "battle" (fast, minor key, with drums).
   MUSIC.track("battle") switches at once. Music starts on the first tap / key press (browser autoplay rule).
   On/off is remembered on this device in localStorage "tpata-music" and shared by both games. */
(function () {
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  const TRACKS = {
    town: {
      eighth: 60 / 112 / 2,
      mel: [76,0,79,0,81,79,76,0, 74,0,76,0,72,0,0,0, 76,0,79,0,84,81,79,0, 81,0,79,0,76,0,0,0,
            77,0,81,0,84,81,77,0, 76,0,79,0,76,72,74,0, 72,0,74,76,79,0,76,74, 72,0,0,0,67,0,71,0],
      roots: [48, 43, 48, 41, 41, 48, 43, 48],                 // C G C F F C G C
      step(M, i, b, root, t, E) {
        if (this.mel[i]) M.blip(midi(this.mel[i]), t, E * 1.7, "square", .045);
        if (b % 2 === 0) M.blip(midi(root + [0, 12, 7, 12][b / 2]), t, E * 1.6, "triangle", .11);
        if (b === 2 || b === 6) M.blip(midi(root + 28), t, E * .9, "square", .012);   // soft off-beat chord blip
      }
    },
    battle: {
      eighth: 60 / 152 / 2,
      mel: [69,0,72,69,76,0,74,72, 71,0,72,74,72,71,69,0, 65,0,69,72,77,76,74,72, 74,0,71,67,74,0,76,0,
            81,0,79,76,77,0,76,74, 76,0,72,69,72,74,76,0, 77,76,74,72,74,72,71,69, 68,0,71,0,76,0,0,0],
      roots: [45, 45, 41, 43, 45, 45, 41, 40],                 // Am Am F G Am Am F E
      step(M, i, b, root, t, E) {
        if (this.mel[i]) M.blip(midi(this.mel[i]), t, E * 1.3, "square", .05);
        M.blip(midi(root + (b % 2 ? 12 : 0) - 12), t, E * .9, "triangle", .13);      // driving octave bass on every eighth
        if (b === 0 || b === 4) M.kick(t);
        if (b === 2 || b === 6) M.noise(t, .09, .07, 1800);                          // snare
        M.noise(t, .025, .018, 7000);                                                // hi-hat
      }
    }
  };
  const M = window.MUSIC = {
    on: (() => { try { return JSON.parse(localStorage.getItem("tpata-music")) !== false; } catch { return true; } })(),
    ac: null, out: null, timer: null, step: 0, next: 0, cur: "town", onchange: null,
    blip(freq, t, dur, type, vol) {
      const o = M.ac.createOscillator(), g = M.ac.createGain();
      o.type = type; o.frequency.value = freq; o.connect(g); g.connect(M.out);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
      o.start(t); o.stop(t + dur + .02);
    },
    kick(t) {
      const o = M.ac.createOscillator(), g = M.ac.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12);
      g.gain.setValueAtTime(.32, t); g.gain.exponentialRampToValueAtTime(.001, t + .14);
      o.connect(g); g.connect(M.out); o.start(t); o.stop(t + .16);
    },
    noise(t, dur, vol, hp) {
      if (!M.nbuf) { const n = M.ac.sampleRate * .2 | 0; M.nbuf = M.ac.createBuffer(1, n, M.ac.sampleRate); const d = M.nbuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
      const s = M.ac.createBufferSource(), f = M.ac.createBiquadFilter(), g = M.ac.createGain();
      s.buffer = M.nbuf; f.type = "highpass"; f.frequency.value = hp;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      s.connect(f); f.connect(g); g.connect(M.out); s.start(t); s.stop(t + dur + .02);
    },
    schedule() {
      const tr = TRACKS[M.cur];
      while (M.next < M.ac.currentTime + .15) {
        const i = M.step % tr.mel.length, b = i % 8;
        tr.step(M, i, b, tr.roots[Math.floor(i / 8)], M.next, tr.eighth);
        M.next += tr.eighth; M.step++;
      }
    },
    start() {
      if (!M.on) return;
      try {
        if (!M.ac) { M.ac = new (window.AudioContext || window.webkitAudioContext)(); M.out = M.ac.createGain(); M.out.gain.value = .9; M.out.connect(M.ac.destination); }
        M.ac.resume();
        if (!M.timer) { M.next = M.ac.currentTime + .05; M.timer = setInterval(M.schedule, 30); }
      } catch {}
    },
    stop() { clearInterval(M.timer); M.timer = null; if (M.ac) M.ac.suspend(); },
    set(on) {
      M.on = on; try { localStorage.setItem("tpata-music", JSON.stringify(on)); } catch {}
      on ? M.start() : M.stop(); if (M.onchange) M.onchange();
    },
    // switch tune ("town" / "battle"); restarts from the top of the new tune
    track(name) {
      if (!TRACKS[name] || name === M.cur) return;
      M.cur = name; M.step = 0;
      if (M.ac) M.next = Math.max(M.next, M.ac.currentTime + .05);
    }
  };
  ["pointerdown", "keydown"].forEach(ev => addEventListener(ev, () => { if (M.on && !M.timer) M.start(); }, { passive: true }));
  document.addEventListener("visibilitychange", () => { if (document.hidden) M.stop(); else if (M.on && M.ac) M.start(); });
})();
