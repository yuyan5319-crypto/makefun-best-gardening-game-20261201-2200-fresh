// All sound is synthesised with WebAudio: no audio files, nothing fetched.
// A short blip for planting, a noise burst for water, a little arpeggio for
// a harvest, a coin ding for the shop. Muted until the first interaction
// (browsers block audio before a gesture) and toggleable with M.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    plant() { tone(520, 0.09, 'sine', 0.12); tone(780, 0.08, 'sine', 0.08, 0.05); },
    water() { noise(0.35, 0.14); tone(300, 0.2, 'sine', 0.04, 0.05); },
    harvest() { tone(660, 0.1, 'triangle', 0.14); tone(880, 0.1, 'triangle', 0.14, 0.07); tone(1320, 0.16, 'triangle', 0.12, 0.14); },
    coin() { tone(988, 0.08, 'square', 0.05); tone(1319, 0.14, 'square', 0.05, 0.06); },
    weed() { noise(0.12, 0.1); tone(180, 0.1, 'sawtooth', 0.05); },
    error() { tone(160, 0.14, 'sawtooth', 0.07); },
    day() { tone(392, 0.12, 'sine', 0.1); tone(523, 0.12, 'sine', 0.1, 0.1); tone(659, 0.2, 'sine', 0.1, 0.2); },
    season() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, i * 0.09)); },
  };
}
