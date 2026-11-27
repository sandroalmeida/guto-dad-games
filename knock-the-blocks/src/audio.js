// Original eight-bar garage groove. All instruments are synthesized locally.
const note = (n) => 440 * 2 ** ((n - 69) / 12);
export class Soundtrack {
  constructor() {
    this.music = true;
    this.effects = true;
    this.beat = 0;
    this.active = true;
    this.mode = "setup";
    try {
      const s = JSON.parse(localStorage.getItem("ktb-audio") || "{}");
      this.music = s.music ?? true;
      this.effects = s.effects ?? true;
    } catch {}
  }
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const c = this.ctx;
      const master = c.createDynamicsCompressor();
      master.connect(c.destination);
      this.song = c.createGain();
      this.sfx = c.createGain();
      this.song.connect(master);
      this.sfx.connect(master);
      this.engine = c.createOscillator();
      this.engine.type = "sawtooth";
      this.motor = c.createGain();
      this.motor.gain.value = 0;
      this.filter = c.createBiquadFilter();
      this.filter.type = "lowpass";
      this.filter.frequency.value = 340;
      this.engine.connect(this.filter).connect(this.motor).connect(this.sfx);
      this.engine.start();
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.next = c.currentTime + 0.06;
      this.volume();
      this.timer = setInterval(() => this.schedule(), 70);
    }
    if (this.active && this.ctx.state === "suspended")
      this.ctx.resume().catch(() => {});
  }
  volume() {
    if (this.ctx) {
      this.song.gain.setTargetAtTime(
        this.music ? 0.33 : 0,
        this.ctx.currentTime,
        0.022,
      );
      this.sfx.gain.setTargetAtTime(
        this.effects ? 0.53 : 0,
        this.ctx.currentTime,
        0.022,
      );
    }
    try {
      localStorage.setItem(
        "ktb-audio",
        JSON.stringify({ music: this.music, effects: this.effects }),
      );
    } catch {}
  }
  tone(hz, time, len, amp, type = "sine", dest = this.sfx, end = hz) {
    if (!this.ctx) return;
    const c = this.ctx,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(hz, time);
    o.frequency.exponentialRampToValueAtTime(Math.max(16, end), time + len);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(amp, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len);
    o.connect(g).connect(dest);
    o.start(time);
    o.stop(time + len + 0.01);
    o.onended = () => {
      o.disconnect();
      g.disconnect();
    };
  }
  hiss(t, len, amp, frequency, dest) {
    const c = this.ctx,
      src = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    src.buffer = this.noise;
    f.type = "highpass";
    f.frequency.value = frequency;
    g.gain.setValueAtTime(amp, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(dest);
    src.start(t);
    src.stop(t + len);
    src.onended = () => {
      src.disconnect();
      f.disconnect();
      g.disconnect();
    };
  }
  schedule() {
    const c = this.ctx;
    if (!c || !this.active || c.state !== "running") return;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.02;
    while (this.next < c.currentTime + 0.18) {
      const t = this.next,
        i = this.beat % 8,
        bar = Math.floor(this.beat / 8) % 8;
      const root = [50, 50, 55, 55, 47, 52, 55, 57][bar],
        s = this.song;
      if (this.music) {
        if (i === 0 || i === 4 || i === 7)
          this.tone(96, t, 0.15, 0.37, "sine", s, 41);
        if (i === 2 || i === 6) {
          this.hiss(t, 0.115, 0.2, 1450, s);
          this.tone(176, t, 0.073, 0.14, "triangle", s, 99);
        }
        this.hiss(t, i % 2 ? 0.055 : 0.075, 0.045, 7100, s);
        if ([0, 3, 4, 6].includes(i))
          this.tone(
            note(root - 12 + (i === 3 ? 7 : i === 6 ? 10 : 0)),
            t,
            0.18,
            0.42,
            "triangle",
            s,
          );
        if (i === 1 || i === 5)
          for (const interval of [0, bar === 4 || bar === 5 ? 3 : 4, 7])
            this.tone(
              note(root + 12 + interval),
              t,
              0.12,
              0.073,
              "triangle",
              s,
            );
        const melody = [
          [12, 0, 16, 19],
          [21, 19, 16, 14],
          [12, 16, 19, 21],
          [19, 0, 16, 14],
          [15, 19, 22, 19],
          [19, 15, 12, 0],
          [16, 19, 21, 24],
          [19, 16, 14, 0],
        ][bar];
        if (i % 2 === 0 && melody[i / 2])
          this.tone(
            note(root + melody[i / 2]),
            t,
            0.22,
            this.mode === "drive" ? 0.052 : 0.098,
            "sine",
            s,
          );
      }
      this.next += i % 2 ? 0.223 : 0.267;
      this.beat++;
    }
  }
  play(kind, strength = 1) {
    if (!this.ctx || !this.effects || !this.active) return;
    const t = this.ctx.currentTime + 0.005,
      s = this.sfx;
    if (kind === "select") {
      this.tone(640, t, 0.06, 0.13, "sine", s, 850);
    }
    if (kind === "count" || kind === "go")
      this.tone(
        kind === "go" ? 920 : 460,
        t,
        kind === "go" ? 0.35 : 0.14,
        0.26,
        "triangle",
      );
    if (kind === "launch") {
      this.hiss(t, 0.27, 0.13, 1500, s);
      this.tone(260, t, 0.2, 0.08, "sine", s, 490);
    }
    if (kind === "land") {
      this.tone(119, t, 0.1, 0.15 * strength + 0.02, "sine", s, 51);
      this.hiss(t, 0.06, 0.045, 780, s);
    }
    if (kind === "slide") this.hiss(t, 0.135, 0.085, 2300, s);
    if (kind === "hit" || kind === "block") {
      const f = kind === "hit" ? 115 : 290 + Math.random() * 180;
      this.tone(f, t, 0.11, 0.26 * strength + 0.045, "triangle", s, f * 0.47);
      this.tone(f * 2.64, t, 0.06, 0.09 * strength + 0.024, "sine", s, f * 2.0);
      this.hiss(t, 0.045, 0.09 * strength, 750, s);
    }
    if (kind === "win")
      for (const [i, n] of [62, 66, 69, 74].entries())
        this.tone(note(n), t + i * 0.12, 0.35, 0.2, "triangle");
  }
  drive(speed, throttle, id) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const base = [53, 38, 33, 77][id] || 48;
    this.engine.frequency.setTargetAtTime(
      base + speed * (id === 3 ? 7 : 4.7),
      t,
      0.06,
    );
    this.motor.gain.setTargetAtTime(
      speed > 0.1 || throttle ? (throttle ? 0.084 : 0.035) : 0,
      t,
      0.06,
    );
    this.filter.frequency.setTargetAtTime(250 + speed * 32, t, 0.1);
  }
  quiet() {
    if (this.ctx)
      this.motor.gain.setTargetAtTime(0, this.ctx.currentTime, 0.045);
  }
  focus(active) {
    this.active = active;
    if (!this.ctx) return;
    if (active) this.ctx.resume().catch(() => {});
    else this.ctx.suspend().catch(() => {});
  }
}
