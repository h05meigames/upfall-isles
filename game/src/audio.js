// All of the game's sound is synthesised in the browser: no files, no network. A quiet
// ambient pad starts with the first input, and short one-shot tones answer mining, building,
// shards, flips, landings, wins and losses. M mutes everything.

const NOTES = { c: 523.25, d: 587.33, e: 659.25, g: 783.99, a: 880.0, c2: 1046.5, e2: 1318.5, g2: 1568.0 };

export function createAudio() {
  let ctx = null;
  let master = null;
  let ambient = null;
  let muted = false;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    startAmbient();
    return true;
  }

  /** A low two-note pad and a bandpassed breath of wind: the isles are never silent. */
  function startAmbient() {
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 4);
    bus.connect(master);
    ambient = bus;

    for (const [freq, detune, level] of [[98, 0, 0.5], [147, 6, 0.28], [196, 0, 0.16]]) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const gain = ctx.createGain();
      gain.gain.value = level;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      osc.connect(gain).connect(filter).connect(bus);
      osc.start();

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.05 + freq / 6000;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = level * 0.55;
      lfo.connect(lfoGain).connect(gain.gain);
      lfo.start();
    }

    const noise = ctx.createBufferSource();
    noise.buffer = makeNoise(6);
    noise.loop = true;
    const wind = ctx.createBiquadFilter();
    wind.type = 'bandpass';
    wind.frequency.value = 650;
    wind.Q.value = 0.6;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.05;
    noise.connect(wind).connect(windGain).connect(bus);
    noise.start();
  }

  function makeNoise(seconds) {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      // Brown-ish noise reads as wind and thumps better than white.
      last = (last + (Math.random() * 2 - 1) * 0.08) * 0.985;
      data[i] = last;
    }
    return buffer;
  }

  function tone({ type = 'triangle', from, to = from, dur = 0.18, gain = 0.2, delay = 0, filter = 0 }) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    const level = ctx.createGain();
    level.gain.setValueAtTime(0.0001, t);
    level.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.3));
    level.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (filter > 0) {
      const low = ctx.createBiquadFilter();
      low.type = 'lowpass';
      low.frequency.value = filter;
      node = node.connect(low);
    }
    node.connect(level).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noiseHit({ dur = 0.09, gain = 0.18, freq = 900, q = 1, delay = 0 }) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = makeNoise(Math.max(0.12, dur));
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(freq, t);
    band.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.4), t + dur);
    band.Q.value = q;
    const level = ctx.createGain();
    level.gain.setValueAtTime(gain, t);
    level.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(band).connect(level).connect(master);
    src.start(t);
  }

  const api = {
    ensure,
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.05);
      return muted;
    },
    dig(pitch = 1) {
      noiseHit({ freq: 1100 * pitch, dur: 0.08, gain: 0.16, q: 1.1 });
      tone({ type: 'triangle', from: 240 * pitch, to: 150 * pitch, dur: 0.07, gain: 0.05 });
    },
    place() {
      noiseHit({ freq: 420, dur: 0.07, gain: 0.14, q: 0.8 });
      tone({ type: 'square', from: 150, to: 96, dur: 0.1, gain: 0.06, filter: 700 });
    },
    gem() {
      [NOTES.c, NOTES.e, NOTES.g, NOTES.c2].forEach((f, i) =>
        tone({ type: 'triangle', from: f, dur: 0.3, gain: 0.11, delay: i * 0.06 }),
      );
      noiseHit({ freq: 4200, dur: 0.25, gain: 0.05, q: 2 });
    },
    flip(up) {
      tone({ type: 'sine', from: up ? 180 : 520, to: up ? 720 : 150, dur: 0.4, gain: 0.14 });
      noiseHit({ freq: up ? 300 : 1600, dur: 0.32, gain: 0.1, q: 1.6 });
    },
    land(impact) {
      const hard = Math.min(1, impact / 26);
      noiseHit({ freq: 220 + hard * 160, dur: 0.12 + hard * 0.1, gain: 0.1 + hard * 0.12, q: 0.7 });
      tone({ type: 'sine', from: 120, to: 44, dur: 0.22, gain: 0.08 + hard * 0.1 });
    },
    win() {
      [NOTES.c, NOTES.e, NOTES.g, NOTES.c2, NOTES.e2, NOTES.g2].forEach((f, i) =>
        tone({ type: 'triangle', from: f, dur: 0.7, gain: 0.1, delay: i * 0.1 }),
      );
      tone({ type: 'sine', from: 196, to: 392, dur: 1.6, gain: 0.09, delay: 0.2 });
    },
    lose() {
      tone({ type: 'sawtooth', from: 320, to: 46, dur: 1.1, gain: 0.11, filter: 900 });
      noiseHit({ freq: 260, dur: 0.9, gain: 0.09, q: 0.5 });
    },
    warning() {
      tone({ type: 'square', from: 880, to: 660, dur: 0.12, gain: 0.05, filter: 2000 });
    },
  };
  return api;
}
