import { KEIS_CHANT_MP3_BASE64 } from "./keis-chant-data.js";

// Synthesized soundscape — no audio files needed, except the Keis
// chant clip embedded as base64 in keis-chant-data.js.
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
    this.#wind();
    this.setStage(this.stage); // apply per-stage ambience levels
    this.unlock();
    this.#loadChant();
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
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // Level 922 is a bright white void: no fluorescent hum, just
    // soft wind moving up the stairwell and a faint low drone.
    const levels = {
      level0: { hum: 0.0025, drone: 0.008, wind: 0 },
      odyssey: { hum: 0.0025, drone: 0.008, wind: 0 },
      stairs: { hum: 0, drone: 0.003, wind: 0.02 },
    }[stageId] || { hum: 0.0025, drone: 0.008, wind: 0 };
    if (this.humGain) this.humGain.gain.linearRampToValueAtTime(levels.hum, t + 0.6);
    if (this.droneGain) this.droneGain.gain.linearRampToValueAtTime(levels.drone, t + 0.6);
    if (this.windGain) this.windGain.gain.linearRampToValueAtTime(levels.wind, t + 0.6);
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
    this.humGain = gain;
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
    this.droneGain = gain;
    for (const freq of [55, 55.7, 110.4]) {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
    }
    gain.connect(this.master);
  }

  // Soft wind for the stairwell: looped noise through a slowly
  // wandering bandpass. Silent unless the stage is "stairs".
  #wind() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      // Pinkish noise so it sounds like air, not static.
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 6;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 500;
    filter.Q.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 220;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    this.windGain = gain;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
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

  // The Keis chant, modelled on the viral black-box tape: a shouted
  // text-to-speech voice repeating "keis, keis, keis" buried under
  // heavy radio bandpass (300 Hz - 3.4 kHz), tape hiss and echo.
  // Formant synthesis: sawtooth voice through "ee" vowel formants,
  // a noise burst for the K and a hiss tail for the S, two detuned
  // voices in chorus. Louder the nearer they are.
  async #loadChant() {
    if (this.chantBuffer || this.chantLoading) return;
    this.chantLoading = true;
    try {
      const bin = atob(KEIS_CHANT_MP3_BASE64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      this.chantBuffer = await this.ctx.decodeAudioData(bytes.buffer);
    } catch { /* fall back to synthesized chant */ }
    this.chantLoading = false;
  }

  keisChant(intensity = 0.5) {
    if (!this.ctx) return;
    if (this.chantBuffer) {
      // The real clip, through a light radio bandpass + echo.
      const ctx = this.ctx;
      const src = ctx.createBufferSource();
      src.buffer = this.chantBuffer;
      const radio = ctx.createBiquadFilter();
      radio.type = "bandpass";
      radio.frequency.value = 1600;
      radio.Q.value = 0.35;
      const gain = ctx.createGain();
      gain.gain.value = 0.25 + 0.75 * intensity;
      src.connect(radio).connect(gain).connect(this.master);
      const echo = ctx.createDelay(0.5);
      echo.delayTime.value = 0.17;
      const echoGain = ctx.createGain();
      echoGain.gain.value = 0.22;
      radio.connect(echo).connect(echoGain).connect(gain);
      echoGain.connect(echo);
      src.start();
      return;
    }
    this.#loadChant();
    const ctx = this.ctx;
    const t0 = ctx.currentTime + 0.02;
    // Radio chain + echo shared by the whole chant.
    const radio = ctx.createBiquadFilter();
    radio.type = "bandpass";
    radio.frequency.value = 1400;
    radio.Q.value = 0.45;
    const out = ctx.createGain();
    out.gain.value = 0.5 * intensity;
    radio.connect(out).connect(this.master);
    const echo = ctx.createDelay(0.5);
    echo.delayTime.value = 0.17;
    const echoGain = ctx.createGain();
    echoGain.gain.value = 0.38;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = "lowpass";
    echoFilter.frequency.value = 2200;
    radio.connect(echo).connect(echoFilter).connect(echoGain).connect(echo);
    echoGain.connect(out);
    // Tape hiss under the chant.
    const hissLen = Math.floor(ctx.sampleRate * 1.1);
    const hissBuf = ctx.createBuffer(1, hissLen, ctx.sampleRate);
    const hd = hissBuf.getChannelData(0);
    for (let i = 0; i < hissLen; i++) hd[i] = Math.random() * 2 - 1;
    const hiss = ctx.createBufferSource();
    hiss.buffer = hissBuf;
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = "highpass";
    hissFilter.frequency.value = 3500;
    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.012 * intensity, t0);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
    hiss.connect(hissFilter).connect(hissGain).connect(this.master);
    hiss.start(t0);

    for (let i = 0; i < 3; i++) {
      this.#keisSyllable(radio, t0 + i * 0.27, 148 - i * 7);
    }
  }

  // One shouted "keis": K burst + "ee" vowel + S hiss.
  #keisSyllable(dest, t0, pitch) {
    const ctx = this.ctx;
    // K: short noise burst.
    const kBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
    const kd = kBuf.getChannelData(0);
    for (let i = 0; i < kd.length; i++) kd[i] = (Math.random() * 2 - 1) * (1 - i / kd.length);
    const kSrc = ctx.createBufferSource();
    kSrc.buffer = kBuf;
    const kFilter = ctx.createBiquadFilter();
    kFilter.type = "highpass";
    kFilter.frequency.value = 1800;
    const kGain = ctx.createGain();
    kGain.gain.value = 0.5;
    kSrc.connect(kFilter).connect(kGain).connect(dest);
    kSrc.start(t0);
    // Voiced "ee": two detuned sawtooths through vowel formants.
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t0 + 0.02);
    amp.gain.linearRampToValueAtTime(0.85, t0 + 0.05);
    amp.gain.setValueAtTime(0.85, t0 + 0.16);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
    amp.connect(dest);
    for (const [formant, q, g] of [[270, 6, 0.5], [2300, 9, 1], [3000, 10, 0.45]]) {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = formant;
      bp.Q.value = q;
      const fg = ctx.createGain();
      fg.gain.value = g;
      bp.connect(fg).connect(amp);
      for (const detune of [0, 9]) {
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(pitch, t0 + 0.02);
        osc.frequency.exponentialRampToValueAtTime(pitch * 0.9, t0 + 0.22);
        osc.detune.value = detune;
        osc.connect(bp);
        osc.start(t0 + 0.02);
        osc.stop(t0 + 0.26);
      }
    }
    // S: hiss tail.
    const sBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.1), ctx.sampleRate);
    const sd = sBuf.getChannelData(0);
    for (let i = 0; i < sd.length; i++) sd[i] = Math.random() * 2 - 1;
    const sSrc = ctx.createBufferSource();
    sSrc.buffer = sBuf;
    const sFilter = ctx.createBiquadFilter();
    sFilter.type = "bandpass";
    sFilter.frequency.value = 5200;
    sFilter.Q.value = 0.8;
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0001, t0 + 0.15);
    sGain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.19);
    sGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.27);
    sSrc.connect(sFilter).connect(sGain).connect(dest);
    sSrc.start(t0 + 0.15);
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
      if (this.stage === "stairs") {
        // Distant echoing clank somewhere far above or below.
        if (roll < 0.45) this.clank();
        else if (roll < 0.6) this.drip();
      } else if (this.stage === "odyssey") {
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
        this.chantTimer = 6.2 - closeness * 1.5; // 6.2s far -> 4.7s near (clip is 4.5s)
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
