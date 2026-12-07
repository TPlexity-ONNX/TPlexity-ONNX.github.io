// [2026-12-07] [TPlexity, AudioWorklet, O1, ZeroAllocation] - Organized by Gemini

const TWO_PI = Math.PI * 2.0;

class TPlexWorkbenchProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.phaseA = 0.0;
    this.phaseB = 0.0;
    this.phaseLfo = 0.0;

    this.targetActive = 0.0;
    this.targetPitch = 0.35;
    this.targetHarm = 0.25;
    this.targetPulse = 0.5;
    this.targetWave = 0.0;

    this.curActive = 0.0;
    this.curPitch = 0.35;
    this.curHarm = 0.25;
    this.curPulse = 0.5;
    this.curWave = 0.0;

    this.port.onmessage = (ev) => {
      const d = ev.data;
      if (!d) return;
      if (typeof d.active === 'boolean') this.targetActive = d.active ? 1.0 : 0.0;
      if (typeof d.pitch === 'number') this.targetPitch = d.pitch;
      if (typeof d.harm === 'number') this.targetHarm = d.harm;
      if (typeof d.pulse === 'number') this.targetPulse = d.pulse;
      if (typeof d.wave === 'number') this.targetWave = d.wave;
    };
  }

  process(_inputs, outputs) {
    const out = outputs[0];
    if (!out || out.length === 0) return true;
    const ch0 = out[0];
    const ch1 = out.length > 1 ? out[1] : null;
    const invSr = 1.0 / sampleRate;
    const k = 0.0018;

    for (let i = 0; i < ch0.length; i++) {
      this.curActive += (this.targetActive - this.curActive) * k;
      this.curPitch += (this.targetPitch - this.curPitch) * k;
      this.curHarm += (this.targetHarm - this.curHarm) * k;
      this.curPulse += (this.targetPulse - this.curPulse) * k;
      this.curWave += (this.targetWave - this.curWave) * 0.0008;
      if (this.targetWave > 0.001) this.targetWave *= 0.9992;

      if (this.curActive < 0.0004) {
        ch0[i] = 0.0;
        if (ch1) ch1[i] = 0.0;
        continue;
      }

      const fBase = 116.0 + this.curPitch * 96.0 + this.curWave * 44.0;
      const fHarm = fBase * (1.498 + this.curHarm * 0.25);
      const fLfo = 2.0 + this.curPulse * 6.5;

      this.phaseA += fBase * TWO_PI * invSr;
      if (this.phaseA >= TWO_PI) this.phaseA -= TWO_PI;

      this.phaseB += fHarm * TWO_PI * invSr;
      if (this.phaseB >= TWO_PI) this.phaseB -= TWO_PI;

      this.phaseLfo += fLfo * TWO_PI * invSr;
      if (this.phaseLfo >= TWO_PI) this.phaseLfo -= TWO_PI;

      const env = 0.72 + 0.28 * this.curPulse * Math.sin(this.phaseLfo);
      const s = (Math.sin(this.phaseA) * 0.66 + Math.sin(this.phaseB) * (0.16 + this.curHarm * 0.30)) * env * 0.095 * this.curActive;
      ch0[i] = s;
      if (ch1) ch1[i] = s;
    }
    return true;
  }
}

registerProcessor('tplexity-workbench-sonifier', TPlexWorkbenchProcessor);
