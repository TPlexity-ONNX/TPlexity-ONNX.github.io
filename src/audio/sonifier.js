// [2026-12-07] [TPlexity, WebAudio, Sonifier, LifecycleGuard] - Organized by Gemini

const WORKLET_URL = './src/audio/plex-worklet.js';

/**
 * Resilient Web Audio sonification controller (default muted):
 * - Preloads plex-worklet.js outside click handlers
 * - Resumes AudioContext synchronously on user gesture
 * - Recovers from suspended / interrupted / closed states
 * - Falls back cleanly to OscillatorNode + GainNode when !window.isSecureContext
 */
export function createSonifier({ onStateChange } = {}) {
  let ctx = null;
  let workletNode = null;
  let fallback = null;
  let workletReady = false;
  let preloadPromise = null;
  let enabled = false;
  let mode = 'idle';

  const payload = {
    active: false,
    pitch: 0.35,
    harm: 0.25,
    pulse: 0.5,
    wave: 0.0
  };

  function notify() {
    if (typeof onStateChange === 'function') {
      onStateChange({
        enabled,
        mode,
        state: ctx ? ctx.state : 'uninitialized'
      });
    }
  }

  function ensureCtx() {
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return null;
    if (!ctx || ctx.state === 'closed') {
      ctx = new AudioCtx();
      workletNode = null;
      fallback = null;
      workletReady = false;
      preloadPromise = null;

      ctx.addEventListener('statechange', () => {
        if (!ctx) return;
        if (ctx.state === 'closed') {
          enabled = false;
          workletNode = null;
          fallback = null;
          mode = 'idle';
        }
        notify();
      });
    }
    return ctx;
  }

  function preload() {
    const c = ensureCtx();
    if (!c) return Promise.resolve(false);
    if (!window.isSecureContext || !c.audioWorklet) {
      mode = 'fallback';
      notify();
      return Promise.resolve(false);
    }
    if (workletReady) return Promise.resolve(true);
    if (!preloadPromise) {
      preloadPromise = c.audioWorklet
        .addModule(WORKLET_URL)
        .then(() => {
          workletReady = true;
          mode = 'worklet';
          notify();
          return true;
        })
        .catch(() => {
          workletReady = false;
          mode = 'fallback';
          notify();
          return false;
        });
    }
    return preloadPromise;
  }

  function pushParams() {
    if (workletNode) {
      workletNode.port.postMessage(payload);
    }
    if (fallback && ctx && ctx.state !== 'closed') {
      const now = ctx.currentTime;
      const freq = 116 + payload.pitch * 96 + payload.wave * 44;
      const gain = payload.active ? 0.05 : 0.0;
      fallback.osc.frequency.setTargetAtTime(freq, now, 0.04);
      fallback.gain.gain.setTargetAtTime(gain, now, 0.035);
    }
  }

  function connectNodes() {
    const c = ensureCtx();
    if (!c) return;
    if (workletReady && typeof AudioWorkletNode !== 'undefined') {
      if (!workletNode) {
        workletNode = new AudioWorkletNode(c, 'tplexity-workbench-sonifier', {
          numberOfInputs: 0,
          numberOfOutputs: 1,
          outputChannelCount: [2]
        });
        workletNode.connect(c.destination);
      }
      mode = 'worklet';
      pushParams();
      return;
    }
    if (!fallback) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = 148;
      gain.gain.value = 0.0;
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start();
      fallback = { osc, gain };
    }
    mode = 'fallback';
    pushParams();
  }

  function toggle() {
    const c = ensureCtx();
    if (!c) return false;
    const resumeTask = c.state === 'suspended' || c.state === 'interrupted' ? c.resume() : Promise.resolve();
    enabled = !enabled;
    payload.active = enabled;
    connectNodes();
    resumeTask.then(pushParams).catch(() => {});
    pushParams();
    notify();
    return enabled;
  }

  function triggerWaveAccent() {
    payload.wave = 1.0;
    if (enabled) {
      pushParams();
      payload.wave = 0.25;
    }
  }

  function updateFromForward(forwardResult) {
    if (!forwardResult) return;
    const vec = forwardResult.outputVector;
    const maxVal = Math.max(0.0, Math.min(1.0, forwardResult.winnerValue || 0.35));
    let mean = 0.0;
    for (let i = 0; i < vec.length; i++) mean += Math.abs(vec[i]);
    mean = vec.length > 0 ? Math.min(1.0, mean / vec.length) : 0.3;

    payload.pitch = maxVal;
    payload.harm = mean;
    payload.pulse = 0.25 + maxVal * 0.65;
    if (enabled) pushParams();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && enabled && ctx) {
      if (ctx.state === 'suspended' || ctx.state === 'interrupted') {
        ctx.resume().catch(() => {});
      }
    }
  });

  return {
    preload,
    toggle,
    triggerWaveAccent,
    updateFromForward,
    isEnabled: () => enabled
  };
}
