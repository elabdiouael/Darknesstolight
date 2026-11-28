// Ambiance sonore douce générée en WebAudio (0 fichier externe, 0 réseau):
//  - "rain": pluie douce filtrée (bruit rose + filtre passe-bande modulé)
//  - "wind": brise légère du désert (double filtre lent)
//  - "sanctuary": bourdon harmonique très doux (quinte juste, respiration lente)
export type AmbientSound = "off" | "rain" | "wind" | "sanctuary";
export const AMBIENT_SOUNDS: AmbientSound[] = ["off", "rain", "wind", "sanctuary"];

interface RunningGraph {
  ctx: AudioContext;
  master: GainNode;
  stop: () => void;
}

let active: RunningGraph | null = null;
let activeMode: AmbientSound = "off";

const createNoiseBuffer = (ctx: AudioContext, pink: boolean) => {
  const len = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (!pink) {
        out[i] = white * 0.4;
      } else {
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
        b6 = white * 0.115926;
      }
    }
  }
  return buf;
};

export const stopAmbient = () => {
  if (!active) return;
  const g = active;
  active = null;
  activeMode = "off";
  try {
    const now = g.ctx.currentTime;
    g.master.gain.cancelScheduledValues(now);
    g.master.gain.setValueAtTime(g.master.gain.value, now);
    g.master.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    setTimeout(() => {
      try {
        g.stop();
        void g.ctx.close();
      } catch { /* ignore */ }
    }, 520);
  } catch { /* ignore */ }
};

export const setAmbient = (mode: AmbientSound, volume: number) => {
  const clamped = Math.max(0.02, Math.min(1, volume));
  if (mode === "off") {
    stopAmbient();
    return;
  }
  if (active && activeMode === mode) {
    try {
      const now = active.ctx.currentTime;
      active.master.gain.setTargetAtTime(clamped * 0.32, now, 0.12);
    } catch { /* ignore */ }
    return;
  }
  stopAmbient();
  try {
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(clamped * 0.32, ctx.currentTime + 0.9);
    master.connect(ctx.destination);

    const stops: (() => void)[] = [];

    if (mode === "rain") {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, true);
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 1350;

      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 240;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.09;
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain).connect(lp.frequency);

      src.connect(hp).connect(lp).connect(master);
      src.start();
      lfo.start();
      stops.push(() => { src.stop(); lfo.stop(); });
    } else if (mode === "wind") {
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, true);
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 420;
      bp.Q.value = 2.6;

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = 210;
      lfo.connect(lfoGain).connect(bp.frequency);

      src.connect(bp).connect(master);
      src.start();
      lfo.start();
      stops.push(() => { src.stop(); lfo.stop(); });
    } else if (mode === "sanctuary") {
      // Soft harmonic sanctuary pad (D3 + A3 + D4 with slow breath LFO)
      const freqs = [146.83, 220.0, 293.66];
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 480;
      lp.connect(master);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.125; // 8s breath
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain).connect(lp.frequency);
      lfo.start();
      stops.push(() => lfo.stop());

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        g.gain.value = idx === 0 ? 0.22 : idx === 1 ? 0.11 : 0.06;
        osc.connect(g).connect(lp);
        osc.start();
        stops.push(() => osc.stop());
      });
    }

    active = { ctx, master, stop: () => stops.forEach((fn) => { try { fn(); } catch { /* ignore */ } }) };
    activeMode = mode;
  } catch { /* audio blocked */ }
};
