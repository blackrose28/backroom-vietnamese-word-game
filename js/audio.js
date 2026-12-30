// Synthesized soundscape — no audio files needed.
// Everything is generated with WebAudio after the player's first tap
// (browsers refuse to start audio before a user gesture).

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.heartbeatTimer = 0;
    this.nearestDistance = Infinity;
    this.ambientTimer = 0;
    this.stage = "level0";
    this.chantTimer = 0;
  }

  start() {
    // iOS Safari: declare playback audio so the silent switch does not mute
    // WebAudio (supported iOS 17+; harmless elsewhere).
    try {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
    } catch { /* older Safari */ }
    if (this.ctx) {
      this.unlock();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    this.master.connect(this.ctx.destination);
    this.#hum();
    this.#drone();
    this.unlock();
  }

  // iOS Safari unlock: resume + play a silent buffer inside a user gesture.
  // Safe to call on every tap; no-op once running.
  unlock() {
    if (!this.ctx) return;
    if (this.ctx.state !== "running") this.ctx.resume();
    try {
      const buffer = this.ctx.createBuffer(1, 1, this.ctx.sampleRate);
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch { /* ignore */ }
  }

  // Stage flavour: Level 0 drips and whispers; the Odyssey 9 gets
  // radio chirps, hull creaks, and the Keis chanting when near.
  setStage(stageId) {
    this.stage = stageId;
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.9;
  }

  // Fluorescent light hum: mains buzz + a faint high whine.
  #hum() {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.0025;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    for (const freq of [120, 240, 360]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = freq === 120 ? 1 : 0.35;
      osc.connect(g).connect(filter);
      osc.start();
    }
    const whine = ctx.createOscillator();
    whine.type = "sine";
    whine.frequency.value = 7200;
    const whineGain = ctx.createGain();
    whineGain.gain.value = 0.0002;
    whine.connect(whineGain).connect(filter);
    whine.start();
    filter.connect(gain).connect(this.master);
    // Slow, uneven flicker in the hum volume.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.13;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.001;
    lfo.connect(lfoGain).connect(gain.gain);
    lfo.start();
  }

  // Low uneasy drone underneath everything.
  #drone() {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.value = 0.008;
    for (const freq of [55, 55.7, 110.4]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
    }
    gain.connect(this.master);
  }

  #blip({ freq, endFreq, type = "sine", duration = 0.3, gain = 0.1, delay = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  #noise({ duration = 0.4, gain = 0.08, filterFreq = 800, type = "lowpass", delay = 0 }) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t0);
  }

  // Distant drip somewhere in the maze.
  drip() {
    this.#blip({ freq: 1400, endFreq: 700, duration: 0.18, gain: 0.03 });
    this.#blip({ freq: 1100, endFreq: 600, duration: 0.15, gain: 0.015, delay: 0.28 });
  }

  // Far-off metallic clank.
  clank() {
    for (const [freq, gain] of [[320, 0.04], [517, 0.03], [891, 0.02]]) {
      this.#blip({ freq, type: "triangle", duration: 0.7, gain });
    }
    this.#noise({ duration: 0.08, gain: 0.02, filterFreq: 3000, type: "highpass" });
  }

  // Breathy whisper — filtered noise swelling and fading.
  whisper() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const duration = 1.6;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(1600, ctx.currentTime + duration * 0.6);
    filter.frequency.linearRampToValueAtTime(700, ctx.currentTime + duration);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.035, ctx.currentTime + duration * 0.4);
    g.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);
    src.connect(filter).connect(g).connect(this.master);
    src.start();
  }

  // The Keis chant: three whispery metallic ticks — "keis, keis,
  // keis" — louder and quicker the nearer they are. No voices,
  // just synthesized ticks through a bandpass, like keys chattering.
  keisChant(intensity = 0.5) {
    if (!this.ctx) return;
    for (let i = 0; i < 3; i++) {
      const delay = i * 0.21;
      this.#noise({ duration: 0.13, gain: 0.05 * intensity, filterFreq: 2400, type: "bandpass", delay });
      this.#blip({ freq: 1900 + Math.random() * 500, endFreq: 1300, type: "triangle", duration: 0.11, gain: 0.028 * intensity, delay });
    }
  }

  // A fake radio call: static burst and two beeps, like a voice
  // almost coming through. It is never really the crew.
  radioChirp() {
    this.#noise({ duration: 0.35, gain: 0.035, filterFreq: 3200, type: "highpass" });
    this.#blip({ freq: 1240, duration: 0.09, gain: 0.03, delay: 0.12 });
    this.#blip({ freq: 880, duration: 0.12, gain: 0.026, delay: 0.3 });
    this.#noise({ duration: 0.22, gain: 0.02, filterFreq: 2800, type: "highpass", delay: 0.45 });
  }

  // The ship's hull groaning somewhere far away.
  creak() {
    this.#blip({ freq: 96, endFreq: 61, type: "sawtooth", duration: 1.5, gain: 0.035 });
    this.#blip({ freq: 143, endFreq: 92, type: "triangle", duration: 1.2, gain: 0.02, delay: 0.15 });
  }

  growl() {
    this.#blip({ freq: 82, endFreq: 58, type: "sawtooth", duration: 0.9, gain: 0.06 });
    this.#noise({ duration: 0.9, gain: 0.03, filterFreq: 300 });
  }

  // Catch stinger: dissonant hit + screech.
  stinger() {
    for (const freq of [196, 208, 466, 932]) {
      this.#blip({ freq, type: "sawtooth", duration: 0.8, gain: 0.05 });
    }
    this.#blip({ freq: 2400, endFreq: 900, type: "sawtooth", duration: 0.5, gain: 0.04 });
    this.#noise({ duration: 0.5, gain: 0.08, filterFreq: 2500, type: "highpass" });
  }

  // Muffled footstep on damp carpet; alternate feet slightly.
  footstep(running = false) {
    this.stepFoot = !this.stepFoot;
    const base = this.stepFoot ? 1 : 0.88;
    this.#noise({ duration: 0.11, gain: running ? 0.11 : 0.085, filterFreq: 420 * base });
    this.#blip({ freq: 74 * base, endFreq: 48 * base, duration: 0.1, gain: running ? 0.1 : 0.075 });
  }

  keyPickup() {
    this.#blip({ freq: 880, duration: 0.15, gain: 0.06 });
    this.#blip({ freq: 1318, duration: 0.25, gain: 0.06, delay: 0.12 });
  }

  correct() {
    for (const [i, freq] of [523, 659, 784].entries()) {
      this.#blip({ freq, type: "triangle", duration: 0.35, gain: 0.07, delay: i * 0.1 });
    }
  }

  wrong() {
    this.#blip({ freq: 220, endFreq: 174, type: "triangle", duration: 0.35, gain: 0.06 });
  }

  win() {
    for (const [i, freq] of [523, 659, 784, 1046].entries()) {
      this.#blip({ freq, type: "triangle", duration: 0.6, gain: 0.08, delay: i * 0.16 });
    }
  }

  #heartbeat(intensity) {
    // lub-dub
    this.#blip({ freq: 118, endFreq: 72, type: "triangle", duration: 0.17, gain: 0.3 * intensity });
    this.#blip({ freq: 236, endFreq: 150, duration: 0.12, gain: 0.12 * intensity });
    this.#blip({ freq: 104, endFreq: 66, type: "triangle", duration: 0.15, gain: 0.23 * intensity, delay: 0.17 });
    this.#blip({ freq: 208, endFreq: 140, duration: 0.1, gain: 0.09 * intensity, delay: 0.17 });
  }

  // Called every frame by the game loop.
  update(dt, nearestDistance) {
    if (!this.ctx) return;
    this.nearestDistance = nearestDistance;

    // Random distant events.
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 4 + Math.random() * 9;
      const roll = Math.random();
      if (this.stage === "odyssey") {
        if (roll < 0.35) this.radioChirp();
        else if (roll < 0.6) this.clank();
        else if (roll < 0.85) this.creak();
        else this.whisper();
      } else if (roll < 0.4) this.drip();
      else if (roll < 0.65) this.clank();
      else if (roll < 0.85) this.whisper();
      else this.growl();
    }

    // On the Odyssey 9, the Keis chant when they are close.
    if (this.stage === "odyssey" && nearestDistance < 16) {
      this.chantTimer -= dt;
      const closeness = 1 - Math.max(0, nearestDistance) / 16;
      if (this.chantTimer <= 0) {
        this.chantTimer = 2.6 - closeness * 1.5; // 2.6s far -> 1.1s near
        this.keisChant(0.35 + closeness * 0.85);
      }
    } else {
      this.chantTimer = 0;
    }

    // Heartbeat speeds up as the nearest entity closes in.
    if (nearestDistance < 20) {
      this.heartbeatTimer -= dt;
      const closeness = 1 - Math.max(0, nearestDistance) / 20; // 0 far, 1 touching
      const interval = 1.0 - closeness * 0.62; // 1.0s -> 0.38s
      if (this.heartbeatTimer <= 0) {
        this.heartbeatTimer = interval;
        this.#heartbeat(0.45 + closeness * 0.75);
      }
    } else {
      this.heartbeatTimer = 0;
    }
  }
}
