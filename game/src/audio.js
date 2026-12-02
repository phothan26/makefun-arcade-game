// Synthesised sound with WebAudio only — no audio files, no network.
// Bubble blips on pearl pickup (pitch climbs with the combo), a low thud
// on damage, a whoosh on dash, a gentle arpeggio on wave clear, and a soft
// ambient drone underneath. Everything is guarded so the game plays fine
// even when audio is unavailable, and M toggles mute.

export function createAudio() {
  const audio = {
    ctx: null,
    master: null,
    muted: false,
    droneNodes: null,
  };

  function ensure() {
    if (audio.ctx) return audio.ctx;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      audio.ctx = new Ctor();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);
      startDrone();
    } catch {
      audio.ctx = null;
    }
    return audio.ctx;
  }

  // A quiet low drone: two detuned sines through a slow-breathing gain.
  function startDrone() {
    try {
      const ctx = audio.ctx;
      const gain = ctx.createGain();
      gain.gain.value = 0.035;
      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.value = 55;
      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.value = 55.7;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.08;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.015;
      lfo.connect(lfoGain);
      lfoGain.connect(gain.gain);
      oscA.connect(gain);
      oscB.connect(gain);
      gain.connect(audio.master);
      oscA.start();
      oscB.start();
      lfo.start();
      audio.droneNodes = { gain };
    } catch {
      // Silence is fine; the game must never depend on sound.
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    const ctx = audio.ctx;
    if (!ctx || audio.muted) return;
    try {
      const t0 = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(audio.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // A failed blip must never break the game.
    }
  }

  return {
    // Call on the first user gesture so the browser allows audio.
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      audio.muted = !audio.muted;
      if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
      return audio.muted;
    },
    get muted() {
      return audio.muted;
    },
    pickup(combo) {
      ensure();
      // Pitch rises a semitone-ish step with each combo level.
      const base = 520 * Math.pow(1.059, Math.min(combo, 5) - 1);
      tone(base, 0.16, 'sine', 0.28);
      tone(base * 1.5, 0.22, 'sine', 0.16, 0.05);
    },
    golden() {
      ensure();
      [660, 830, 990, 1320].forEach((f, i) => tone(f, 0.3, 'triangle', 0.2, i * 0.06));
    },
    damage() {
      ensure();
      tone(140, 0.3, 'sine', 0.5, 0, 55);
      tone(90, 0.25, 'triangle', 0.3, 0.02, 48);
    },
    dash() {
      ensure();
      tone(320, 0.35, 'sawtooth', 0.1, 0, 980);
    },
    waveClear() {
      ensure();
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, 'triangle', 0.18, i * 0.09));
    },
    gameOver() {
      ensure();
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.16, i * 0.14));
    },
  };
}
