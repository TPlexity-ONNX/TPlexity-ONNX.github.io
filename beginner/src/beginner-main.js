// [2026-12-07] [TPlexity, Beginner, MainApp, ESModule, i18n] - Organized by Gemini

import { detectBeginnerLanguage, tb } from './i18n.js';

const W0 = {
  W_sens: new Float32Array([-0.5, 0.1, -0.2, 3.2, -0.3, 0.0, -0.1, 1.8, 4.2, 0.4, 3.8, -2.5, 0.2, 4.4, -0.6, -0.4]),
  b_sens: new Float32Array([-1.6, -2.2, -1.8, -1.2]),
  W_rec: new Float32Array([0.8, 0.0, 0.4, -0.3, 0.0, 0.7, -0.2, 0.0, 0.3, 0.0, 0.8, -0.2, -0.2, 0.0, -0.1, 0.6]),
  W_mech: new Float32Array([-1.4, 0.0, 1.1, -0.9, -0.2, 1.3, 0.0, -0.1, -0.6, 0.0, 1.0, -0.3, 0.5, 0.0, -0.4, 1.3]),
  b_mech: new Float32Array([0.65, -0.15, -0.35, -0.15]),
  W_act: new Float32Array([2.8, 0.2, -1.5, -0.4, -0.3, -0.2, -0.3, 3.8, -1.6, -1.2, 3.6, -0.2, -0.6, 3.6, -0.8, -0.2]),
  b_act: new Float32Array([0.2, -0.1, -0.2, -0.2])
};

const L1_COLORS = ['#cc7b47', '#b85d5d', '#5fa378', '#d9a74a'];
const L2_COLORS = ['#6b93b0', '#b85d5d', '#5fa378', '#d9a74a'];
const L3_COLORS = ['#98a196', '#d9a74a', '#5fa378', '#b85d5d'];
const SENS_COLORS = ['#d9a74a', '#6b93b0', '#5fa378', '#b85d5d'];

const PRESETS = [
  { id: 'nav', tk: 'p_nav_t', sk: 'p_nav_s', s: [0.79, 0.73, 0, 0], cut: [] },
  { id: 'cut', tk: 'p_cut_t', sk: 'p_cut_s', s: [0.79, 0.73, 0, 0], cut: ['e0'] },
  { id: 'eat', tk: 'p_eat_t', sk: 'p_eat_s', s: [0.1, 0.1, 0.7, 0.2], cut: [] },
  { id: 'def', tk: 'p_def_t', sk: 'p_def_s', s: [0.1, 0.3, 0.1, 1.0], cut: [] }
];

let lang = detectBeginnerLanguage();

function makeGraph() {
  return {
    nodes: [
      { id: 'n0', x: 0.10, y: 0.14, si: 'NONE', so: '[1,1]', c: '#d9a74a' },
      { id: 'n1', x: 0.10, y: 0.37, si: 'NONE', so: '[1,1]', c: '#6b93b0' },
      { id: 'n2', x: 0.10, y: 0.60, si: 'NONE', so: '[1,1]', c: '#5fa378' },
      { id: 'n3', x: 0.10, y: 0.83, si: 'NONE', so: '[1,1]', c: '#b85d5d' },
      { id: 'nb', x: 0.26, y: 0.48, si: 'ANY', so: '[1,4]', c: '#e6e2d6' },
      { id: 'ni', x: 0.41, y: 0.84, si: 'NONE', so: '[1,4]', c: '#cc7b47' },
      { id: 'np', x: 0.48, y: 0.46, si: '[1,4]', so: '[1,4]', c: '#cc7b47' },
      { id: 'no', x: 0.55, y: 0.84, si: '[1,4]', so: '[1,4]', c: '#cc7b47' },
      { id: 'nm', x: 0.69, y: 0.50, si: '[1,4]', so: '[1,4]', c: '#5fa378' },
      { id: 'nf', x: 0.72, y: 0.22, si: '[1,4]', so: '[1,1]', c: '#6b93b0' },
      { id: 'na', x: 0.90, y: 0.48, si: 'ANY', so: '[1,4]', c: '#d9a74a' }
    ],
    edges: [
      { id: 'e0', s: 'n0', d: 'nb', st: 'active', fb: false, m: 'grav' },
      { id: 'e1', s: 'n1', d: 'nb', st: 'active', fb: false, m: 'therm' },
      { id: 'e2', s: 'n2', d: 'nb', st: 'active', fb: false, m: 'algae' },
      { id: 'e3', s: 'n3', d: 'nb', st: 'active', fb: false, m: 'stress' },
      { id: 'eb', s: 'nb', d: 'np', st: 'active', fb: false, m: 'all_sens' },
      { id: 'er', s: 'ni', d: 'np', st: 'active', fb: false, m: 'rec' },
      { id: 'eo', s: 'np', d: 'no', st: 'active', fb: false },
      { id: 'ef', s: 'no', d: 'ni', st: 'active', fb: true },
      { id: 'em', s: 'np', d: 'nm', st: 'active', fb: false, m: 'mech' },
      { id: 'ek', s: 'nm', d: 'nf', st: 'active', fb: false, m: 'flock' },
      { id: 'ea', s: 'nm', d: 'na', st: 'active', fb: false, m: 'act' },
      { id: 'el', s: 'nf', d: 'na', st: 'active', fb: false, m: 'flock' }
    ]
  };
}

const nodeText = (id, suffix) => tb(lang, `${id}_${suffix}`);

function validate(g) {
  const map = new Map();
  const deg = new Map();
  const adj = new Map();
  g.nodes.forEach((n) => {
    map.set(n.id, n);
    deg.set(n.id, 0);
    adj.set(n.id, []);
  });
  let cuts = 0;
  let pauses = 0;
  const errs = [];
  for (const e of g.edges) {
    if (e.st === 'cut') {
      cuts++;
      continue;
    }
    if (e.st === 'paused') {
      pauses++;
      continue;
    }
    const sn = map.get(e.s);
    const dn = map.get(e.d);
    if (!sn || !dn) continue;
    if (!e.fb) {
      if (dn.si !== 'ANY' && dn.si !== 'NONE' && sn.so !== dn.si) {
        errs.push(tb(lang, 'insp_shape_err', { src: nodeText(sn.id, 'l'), dst: nodeText(dn.id, 'l') }));
      }
      adj.get(e.s).push(e.d);
      deg.set(e.d, deg.get(e.d) + 1);
    }
  }
  const q = [];
  deg.forEach((v, k) => {
    if (v === 0) q.push(k);
  });
  let h = 0;
  while (h < q.length) {
    const u = q[h++];
    for (const v of adj.get(u)) {
      const nd = deg.get(v) - 1;
      deg.set(v, nd);
      if (nd === 0) q.push(v);
    }
  }
  const cyc = [];
  if (q.length < g.nodes.length) {
    deg.forEach((v, k) => {
      if (v > 0) cyc.push(k);
    });
    errs.push(tb(lang, 'insp_loop_err'));
  }
  return { ok: errs.length === 0, cyc, errs, cuts, pauses };
}

// Zero-allocation KBN engine
const sp = new Float32Array(4);
const rp = new Float32Array(4);
const pOut = new Float32Array(4);
const mp = new Float32Array(4);
const mOut = new Float32Array(4);
const ap = new Float32Array(4);
const lg = new Float32Array(4);
const pr = new Float32Array(4);
const eWs = new Float32Array(16);
const eWr = new Float32Array(16);
const eWm = new Float32Array(16);
const eWa = new Float32Array(16);

function dot4(v, m, col) {
  let s = 0;
  let c = 0;
  for (let i = 0; i < 4; i++) {
    const x = Math.fround(v[i] * m[i * 4 + col]);
    const t = s + x;
    c += Math.abs(s) >= Math.abs(x) ? (s - t) + x : (x - t) + s;
    s = t;
  }
  return Math.fround(s + c);
}

function runNet(sensVec, stVec, edges) {
  eWs.set(W0.W_sens);
  eWr.set(W0.W_rec);
  eWm.set(W0.W_mech);
  eWa.set(W0.W_act);
  let fg = 1;
  for (const e of edges) {
    if (e.st === 'active') continue;
    if (e.m === 'grav') for (let c = 0; c < 4; c++) eWs[c] = 0;
    else if (e.m === 'therm') for (let c = 0; c < 4; c++) eWs[4 + c] = 0;
    else if (e.m === 'algae') for (let c = 0; c < 4; c++) eWs[8 + c] = 0;
    else if (e.m === 'stress') for (let c = 0; c < 4; c++) eWs[12 + c] = 0;
    else if (e.m === 'all_sens') eWs.fill(0);
    else if (e.m === 'rec') eWr.fill(0);
    else if (e.m === 'mech') eWm.fill(0);
    else if (e.m === 'flock') fg = 0;
    else if (e.m === 'act') eWa.fill(0);
  }
  for (let j = 0; j < 4; j++) {
    sp[j] = dot4(sensVec, eWs, j);
    rp[j] = dot4(stVec, eWr, j);
    pOut[j] = Math.fround(1 / (1 + Math.exp(-(sp[j] + W0.b_sens[j] + rp[j]))));
  }
  let ms = 0;
  let mc = 0;
  for (let j = 0; j < 4; j++) {
    mp[j] = dot4(pOut, eWm, j);
    const r = mp[j] + W0.b_mech[j];
    const v = r <= 0 ? 0 : r >= 1 ? 1 : r;
    mOut[j] = Math.fround(v);
    const t = ms + v;
    mc += Math.abs(ms) >= Math.abs(v) ? (ms - t) + v : (v - t) + ms;
    ms = t;
  }
  const fm = Math.fround((ms + mc) * 0.25 * fg);
  let mx = -Infinity;
  for (let j = 0; j < 4; j++) {
    ap[j] = dot4(mOut, eWa, j);
    lg[j] = Math.fround(ap[j] + W0.b_act[j] + fm);
    if (lg[j] > mx) mx = lg[j];
  }
  let es = 0;
  for (let j = 0; j < 4; j++) {
    pr[j] = Math.exp(lg[j] - mx);
    es += pr[j];
  }
  let wi = 0;
  let wp = -1;
  for (let j = 0; j < 4; j++) {
    pr[j] /= es;
    if (pr[j] > wp) {
      wp = pr[j];
      wi = j;
    }
  }
  return { p: pOut, m: mOut, pr, wi, pct: Math.round(wp * 1000) / 10 };
}

// Spec-compliant binary codecs (Plex.ONNX 1,585 B & PlexInV.gguf 1,024 B)
const te = new TextEncoder();
function encOnnx() {
  const vi = (o, n) => {
    let v = BigInt.asUintN(64, BigInt(n));
    while (v >= 0x80n) {
      o.push(Number((v & 0x7fn) | 0x80n));
      v >>= 7n;
    }
    o.push(Number(v));
  };
  const tg = (o, f, w) => vi(o, (f << 3) | w);
  const ifd = (o, f, n) => { tg(o, f, 0); vi(o, n); };
  const bfd = (o, f, b) => { tg(o, f, 2); vi(o, b.length); for (let i = 0; i < b.length; i++) o.push(b[i]); };
  const sfd = (o, f, s) => bfd(o, f, te.encode(s));
  const pfd = (o, f, a) => { const b = []; a.forEach((x) => vi(b, x)); bfd(o, f, b); };
  const fraw = (a) => { const u = new Uint8Array(a.length * 4), dv = new DataView(u.buffer); for (let i = 0; i < a.length; i++) dv.setFloat32(i * 4, a[i], true); return u; };
  const tp = (n, d, a) => { const b = []; if (d.length) pfd(b, 1, d); ifd(b, 2, 1); sfd(b, 8, n); bfd(b, 9, fraw(a)); return b; };
  const vip = (n, d) => { const sh = []; d.forEach((x) => { const dm = []; ifd(dm, 1, x); bfd(sh, 1, dm); }); const tt = []; ifd(tt, 1, 1); bfd(tt, 2, sh); const t2 = []; bfd(t2, 1, tt); const o = []; sfd(o, 1, n); bfd(o, 2, t2); return o; };
  const ai = (n, v) => { const o = []; sfd(o, 1, n); ifd(o, 3, v); ifd(o, 20, 2); return o; };
  const ais = (n, v) => { const o = []; sfd(o, 1, n); pfd(o, 8, v); ifd(o, 20, 7); return o; };
  const nd = (op, ins, outs, nm, at = []) => { const o = []; ins.forEach((x) => sfd(o, 1, x)); outs.forEach((x) => sfd(o, 2, x)); sfd(o, 3, nm); sfd(o, 4, op); at.forEach((a) => bfd(o, 5, a)); return o; };
  const g = [];
  [
    nd('MatMul', ['sensor_input', 'W_sens'], ['sens_proj'], 'l1_sens_matmul'),
    nd('Add', ['sens_proj', 'b_sens'], ['sens_bias'], 'l1_sens_bias'),
    nd('MatMul', ['state_in', 'W_rec'], ['rec_proj'], 'l1_rec_matmul'),
    nd('Add', ['sens_bias', 'rec_proj'], ['pept_pre'], 'l1_pept_sum'),
    nd('Sigmoid', ['pept_pre'], ['state_out'], 'l1_pept_sigmoid'),
    nd('MatMul', ['state_out', 'W_mech'], ['mech_proj'], 'l2_mech_matmul'),
    nd('Add', ['mech_proj', 'b_mech'], ['mech_bias'], 'l2_mech_bias'),
    nd('Relu', ['mech_bias'], ['mech_relu'], 'l2_mech_relu'),
    nd('Clip', ['mech_relu', 'clip_min', 'clip_max'], ['mech_act'], 'l2_mech_clip'),
    nd('ReduceMean', ['mech_act'], ['flock_scalar'], 'l3_flock_mean', [ais('axes', [1]), ai('keepdims', 1)]),
    nd('MatMul', ['mech_act', 'W_act'], ['act_proj'], 'l3_act_matmul'),
    nd('Add', ['act_proj', 'b_act'], ['act_bias'], 'l3_act_bias'),
    nd('Add', ['act_bias', 'flock_scalar'], ['act_logits'], 'l3_flock_add'),
    nd('Softmax', ['act_logits'], ['action_probs'], 'l3_act_softmax', [ai('axis', -1)])
  ].forEach((x) => bfd(g, 1, x));
  sfd(g, 2, 'TPlexity_Tplax_Core_Graph');
  [
    tp('W_sens', [4, 4], eWs), tp('b_sens', [1, 4], W0.b_sens), tp('W_rec', [4, 4], eWr),
    tp('W_mech', [4, 4], eWm), tp('b_mech', [1, 4], W0.b_mech), tp('W_act', [4, 4], eWa),
    tp('b_act', [1, 4], W0.b_act), tp('clip_min', [], [0]), tp('clip_max', [], [1])
  ].forEach((x) => bfd(g, 5, x));
  bfd(g, 11, vip('sensor_input', [1, 4])); bfd(g, 11, vip('state_in', [1, 4]));
  bfd(g, 12, vip('action_probs', [1, 4])); bfd(g, 12, vip('state_out', [1, 4]));
  const oi = []; ifd(oi, 2, 17);
  const p1 = []; sfd(p1, 1, 'project'); sfd(p1, 2, 'TPlexity ONNX - GM');
  const p2 = []; sfd(p2, 1, 'author'); sfd(p2, 2, 'Michael Barlozewski');
  const m = [];
  ifd(m, 1, 8); sfd(m, 2, 'TPlexity-ONNX-GM'); sfd(m, 3, '1.0.0'); sfd(m, 4, 'io.github.tplexity-onnx');
  ifd(m, 5, 1); sfd(m, 6, 'Trichoplax adhaerens bio-tensor core (IR 8 / Opset 17)');
  bfd(m, 7, g); bfd(m, 8, oi); bfd(m, 14, p1); bfd(m, 14, p2);
  return new Uint8Array(m);
}

function encGguf() {
  const al = (p) => p + ((32 - (p % 32)) % 32);
  const ts = [
    ['W_sens', [4, 4], eWs], ['b_sens', [1, 4], W0.b_sens], ['W_rec', [4, 4], eWr],
    ['W_mech', [4, 4], eWm], ['b_mech', [1, 4], W0.b_mech], ['W_act', [4, 4], eWa], ['b_act', [1, 4], W0.b_act]
  ];
  const kvs = [
    ['general.architecture', 8, 'tplexity_graph'], ['general.name', 8, 'PlexInV_Tplax_Core'],
    ['general.author', 8, 'Michael Barlozewski'], ['general.alignment', 4, 32],
    ['tplexity.opset_version', 4, 17], ['tplexity.topology_json', 8, '{"layers":3,"nodes":14,"in":[1,4],"out":[1,4],"opset":17}']
  ];
  const buf = new Uint8Array(1024);
  const dv = new DataView(buf.buffer);
  let p = 0;
  const u32 = (v) => { dv.setUint32(p, v >>> 0, true); p += 4; };
  const u64 = (v) => { dv.setBigUint64(p, BigInt(v), true); p += 8; };
  const str = (s) => { const b = te.encode(s); u64(b.length); buf.set(b, p); p += b.length; };
  u32(0x46554747); u32(3); u64(7); u64(6);
  for (const [k, t, v] of kvs) { str(k); u32(t); if (t === 4) u32(v); else str(v); }
  let ro = 0;
  const offs = ts.map((x) => { const o = ro; ro = al(ro + x[2].length * 4); return o; });
  ts.forEach((x, i) => { str(x[0]); u32(2); u64(x[1][0]); u64(x[1][1]); u32(0); u64(offs[i]); });
  const ds = al(p);
  p = ds;
  ts.forEach((x, i) => {
    p = ds + offs[i];
    for (let k = 0; k < x[2].length; k++) { dv.setFloat32(p, x[2][k], true); p += 4; }
  });
  return buf;
}

// Resilient Web Audio sonifier using shared ../src/audio/plex-worklet.js with Oscillator fallback
let actx = null;
let wnode = null;
let fbOsc = null;
let wReady = false;
let sndOn = false;
const sndData = { active: false, pitch: 0.35, harm: 0.25, pulse: 0.5, wave: 0.0 };

function initAudioCtx() {
  const C = window.AudioContext;
  if (!C) return null;
  if (!actx || actx.state === 'closed') {
    actx = new C();
    wnode = null;
    fbOsc = null;
    wReady = false;
    actx.addEventListener('statechange', () => {
      if (actx && actx.state === 'closed') {
        sndOn = false;
        syncSoundBtn();
      }
    });
  }
  return actx;
}

function preloadAudio() {
  const c = initAudioCtx();
  if (!c || !window.isSecureContext || !c.audioWorklet) return;
  c.audioWorklet
    .addModule('../src/audio/plex-worklet.js')
    .then(() => { wReady = true; })
    .catch(() => { wReady = false; });
}

function pushAudio() {
  if (wnode) wnode.port.postMessage(sndData);
  if (fbOsc && actx && actx.state !== 'closed') {
    const now = actx.currentTime;
    fbOsc.osc.frequency.setTargetAtTime(116 + sndData.pitch * 92, now, 0.05);
    fbOsc.gn.gain.setTargetAtTime(sndData.active ? 0.05 : 0, now, 0.04);
  }
}

function toggleSound() {
  const c = initAudioCtx();
  if (!c) return;
  const rp = c.state !== 'running' ? c.resume() : Promise.resolve();
  sndOn = !sndOn;
  sndData.active = sndOn;
  if (wReady && typeof AudioWorkletNode !== 'undefined') {
    if (!wnode) {
      wnode = new AudioWorkletNode(c, 'tplexity-workbench-sonifier', {
        numberOfInputs: 0,
        numberOfOutputs: 1,
        outputChannelCount: [2]
      });
      wnode.connect(c.destination);
    }
  } else if (!fbOsc) {
    const osc = c.createOscillator();
    const gn = c.createGain();
    osc.type = 'sine';
    gn.gain.value = 0;
    osc.connect(gn);
    gn.connect(c.destination);
    osc.start();
    fbOsc = { osc, gn };
  }
  rp.then(pushAudio).catch(() => {});
  pushAudio();
  syncSoundBtn();
}

// App State & DOM
let graph = makeGraph();
let val = validate(graph);
let activeP = 'nav';
let liveRec = false;
const sens = new Float32Array(PRESETS[0].s);
const stIn = new Float32Array(4);
let res = runNet(sens, stIn, graph.edges);

const cv = document.getElementById('cv');
const ctx = cv.getContext('2d');
const shell = document.getElementById('shell');
const badge = document.getElementById('badge');
const inspect = document.getElementById('inspect');
const moodPill = document.getElementById('mood-pill');
const toastEl = document.getElementById('toast');
const presetsEl = document.getElementById('presets');
const slidersEl = document.getElementById('sliders');
const bOnnx = document.getElementById('b-onnx');
const bGguf = document.getElementById('b-gguf');
const bSnd = document.getElementById('b-snd');
const icSnd = document.querySelector('#ic-snd use');
const lSnd = document.getElementById('l-snd');
const intro = document.getElementById('intro');
const introImg = document.getElementById('intro-img');
const bLangEn = document.getElementById('b-lang-en');
const bLangDe = document.getElementById('b-lang-de');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, 3400);
}

function syncSoundBtn() {
  bSnd.classList.toggle('on', sndOn);
  icSnd.setAttribute('href', sndOn ? '#i-snd-on' : '#i-snd-off');
  lSnd.textContent = tb(lang, sndOn ? 'btn_sound_on' : 'btn_sound');
}

function makeBars(elId, keyPrefix, colors) {
  const el = document.getElementById(elId);
  el.innerHTML = '';
  return [0, 1, 2, 3].map((i) => {
    const r = document.createElement('div');
    r.className = 'b-row';
    const nameSpan = document.createElement('span');
    nameSpan.dataset.bKey = `${keyPrefix}_${i}`;
    nameSpan.textContent = tb(lang, `${keyPrefix}_${i}`);
    const trk = document.createElement('div');
    trk.className = 'b-trk';
    const fil = document.createElement('div');
    fil.className = 'b-fil';
    fil.style.background = colors[i];
    trk.appendChild(fil);
    const valSpan = document.createElement('span');
    valSpan.className = 'b-val';
    valSpan.textContent = '0 %';
    r.append(nameSpan, trk, valSpan);
    el.appendChild(r);
    return { n: nameSpan, f: fil, v: valSpan };
  });
}

const barsL1 = makeBars('bars-l1', 'l1', L1_COLORS);
const barsL2 = makeBars('bars-l2', 'l2', L2_COLORS);
const barsL3 = makeBars('bars-l3', 'l3', L3_COLORS);

document.querySelectorAll('.ltab').forEach((btn) =>
  btn.addEventListener('click', () => {
    document.querySelectorAll('.ltab').forEach((b) => b.classList.remove('on'));
    btn.classList.add('on');
    const m = btn.dataset.lt;
    document.getElementById('layer-l1').hidden = !(m === 'all' || m === 'l1');
    document.getElementById('layer-l2').hidden = !(m === 'all' || m === 'l2');
    document.getElementById('layer-l3').hidden = !(m === 'all' || m === 'l3');
  })
);

const pBtns = new Map();
function buildPresets() {
  presetsEl.innerHTML = '';
  pBtns.clear();
  PRESETS.forEach((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn p-btn';
    b.dataset.p = p.id;
    const st = document.createElement('strong');
    st.textContent = tb(lang, p.tk);
    const spn = document.createElement('span');
    spn.textContent = tb(lang, p.sk);
    b.append(st, spn);
    b.addEventListener('click', () => applyPreset(p.id));
    presetsEl.appendChild(b);
    pBtns.set(p.id, b);
  });
  syncPresetBtns();
}

const sRefs = [0, 1, 2, 3].map((i) => {
  const r = document.createElement('div');
  r.className = 's-row';
  const hd = document.createElement('div');
  hd.className = 's-hd';
  const lbl = document.createElement('label');
  lbl.setAttribute('for', `sl${i}`);
  lbl.style.color = SENS_COLORS[i];
  lbl.textContent = tb(lang, `s${i}_lbl`);
  const sv = document.createElement('span');
  sv.textContent = '0 %';
  hd.append(lbl, sv);
  const inp = document.createElement('input');
  inp.id = `sl${i}`;
  inp.name = `sl${i}`;
  inp.type = 'range';
  inp.min = '0';
  inp.max = '1';
  inp.step = '0.01';
  inp.value = String(sens[i]);
  inp.addEventListener('input', () => {
    sens[i] = parseFloat(inp.value);
    sv.textContent = `${Math.round(sens[i] * 100)} %`;
    activeP = '';
    syncPresetBtns();
    update();
  });
  r.append(hd, inp);
  slidersEl.appendChild(r);
  return { lbl, inp, sv };
});

function syncPresetBtns() {
  pBtns.forEach((b, id) => b.classList.toggle('on', id === activeP));
}

function syncSliders() {
  for (let i = 0; i < 4; i++) {
    sRefs[i].inp.value = String(sens[i]);
    sRefs[i].sv.textContent = `${Math.round(sens[i] * 100)} %`;
  }
}

function applyPreset(id) {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) return;
  activeP = id;
  graph = makeGraph();
  const cs = new Set(p.cut);
  graph.edges.forEach((e) => {
    if (cs.has(e.id)) e.st = 'cut';
  });
  sens.set(p.s);
  stIn.fill(0);
  syncSliders();
  syncPresetBtns();
  update();
}

function setInspectText(text, cls = '') {
  inspect.className = cls ? `inspect ${cls}` : 'inspect';
  inspect.textContent = text;
}

function updateDefaultInspect() {
  if (!val.ok) {
    setInspectText(val.errs[0], 'err');
  } else if (val.cuts > 0 || val.pauses > 0) {
    setInspectText(tb(lang, 'insp_modified', { cuts: val.cuts, pauses: val.pauses }), 'warn');
  } else {
    setInspectText(tb(lang, 'insp_default'));
  }
}

function update() {
  val = validate(graph);
  res = runNet(sens, stIn, graph.edges);
  for (let i = 0; i < 4; i++) {
    const p = Math.round(res.p[i] * 1000) / 10;
    barsL1[i].f.style.width = `${p}%`;
    barsL1[i].v.textContent = `${Math.round(p)} %`;

    const m = Math.round(res.m[i] * 1000) / 10;
    barsL2[i].f.style.width = `${m}%`;
    barsL2[i].v.textContent = `${Math.round(m)} %`;

    const a = Math.round(res.pr[i] * 1000) / 10;
    barsL3[i].f.style.width = `${a}%`;
    barsL3[i].v.textContent = `${Math.round(a)} %`;
  }
  moodPill.textContent = `${tb(lang, `l3_${res.wi}`)} · ${Math.round(res.pct)} %`;
  if (!val.ok) {
    badge.className = 'badge err';
    badge.textContent = tb(lang, 'badge_loop');
  } else if (val.cuts > 0 || val.pauses > 0) {
    badge.className = 'badge warn';
    badge.textContent = tb(lang, 'badge_modified', { cuts: val.cuts, pauses: val.pauses });
  } else {
    badge.className = 'badge';
    badge.textContent = tb(lang, 'badge_ready');
  }
  bOnnx.disabled = !val.ok;
  bGguf.disabled = !val.ok;
  updateDefaultInspect();
  sndData.pitch = res.p[3];
  sndData.harm = res.p[1];
  sndData.pulse = 0.25 + res.m[0] * 0.65;
  if (sndOn) pushAudio();
}

// Live EN / DE Switching (synced with PRO via localStorage 'tplexity_lang')
function applyLanguage(nextLang) {
  lang = nextLang === 'de' ? 'de' : 'en';
  document.documentElement.lang = lang;
  document.title = tb(lang, 'page_title');
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', tb(lang, 'page_desc'));
  try {
    localStorage.setItem('tplexity_lang', lang);
  } catch {
    // ignore
  }
  bLangEn.classList.toggle('on', lang === 'en');
  bLangDe.classList.toggle('on', lang === 'de');

  document.querySelectorAll('[data-b-i18n]').forEach((el) => {
    el.textContent = tb(lang, el.dataset.bI18n);
  });
  document.querySelectorAll('[data-b-title]').forEach((el) => {
    el.title = tb(lang, el.dataset.bTitle);
  });

  for (let i = 0; i < 4; i++) {
    sRefs[i].lbl.textContent = tb(lang, `s${i}_lbl`);
    barsL1[i].n.textContent = tb(lang, `l1_${i}`);
    barsL2[i].n.textContent = tb(lang, `l2_${i}`);
    barsL3[i].n.textContent = tb(lang, `l3_${i}`);
  }

  buildPresets();
  syncSoundBtn();
  update();
}

bLangEn.addEventListener('click', () => applyLanguage('en'));
bLangDe.addEventListener('click', () => applyLanguage('de'));

// Canvas Interaction + 4-Column Visual Layer Frame + Organism
const ptrs = new Map();
let view = 'hybrid';
let tool = 'select';
let wSrc = null;
let hNode = null;
let hEdge = null;
let zoom = 1;
let panX = 0;
let panY = 0;
let pDist = 1;
let pZoom = 1;
let drag = null;
let moved = false;
let cw = 820;
let ch = 500;
let tSec = 0;

function resize() {
  const r = cv.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
  cw = Math.max(300, r.width || 820);
  ch = Math.max(300, r.height || 500);
  cv.width = Math.round(cw * dpr);
  cv.height = Math.round(ch * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

const toW = (sx, sy) => ({
  x: (sx - cw * 0.5 - panX) / zoom + cw * 0.5,
  y: (sy - ch * 0.5 - panY) / zoom + ch * 0.5
});
const nPos = (n) => {
  const px = Math.min(64, cw * 0.08);
  return { x: px + n.x * (cw - px * 2), y: 52 + n.y * (ch - 98) };
};
const eGeo = (s, d, e) => {
  const p0 = nPos(s);
  const p1 = nPos(d);
  return { p0, p1, cp: { x: (p0.x + p1.x) * 0.5, y: (p0.y + p1.y) * 0.5 + (e.fb ? 46 : 0) } };
};
const qPt = (a, b, c, t) => {
  const m = 1 - t;
  return { x: m * m * a.x + 2 * m * t * b.x + t * t * c.x, y: m * m * a.y + 2 * m * t * b.y + t * t * c.y };
};
const dSeg = (px, py, x1, y1, x2, y2) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l = dx * dx + dy * dy;
  if (!l) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / l));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
};

function hitN(wx, wy) {
  const rad = Math.max(19, Math.min(25, cw * 0.03));
  for (let i = graph.nodes.length - 1; i >= 0; i--) {
    const p = nPos(graph.nodes[i]);
    if (Math.hypot(wx - p.x, wy - p.y) <= rad + 6) return graph.nodes[i];
  }
  return null;
}

function hitE(wx, wy) {
  const nm = new Map(graph.nodes.map((n) => [n.id, n]));
  for (let i = graph.edges.length - 1; i >= 0; i--) {
    const e = graph.edges[i];
    const s = nm.get(e.s);
    const d = nm.get(e.d);
    if (!s || !d) continue;
    const g = eGeo(s, d, e);
    let md = 999;
    for (let k = 0; k < 10; k++) {
      const a = qPt(g.p0, g.cp, g.p1, k / 10);
      const b = qPt(g.p0, g.cp, g.p1, (k + 1) / 10);
      md = Math.min(md, dSeg(wx, wy, a.x, a.y, b.x, b.y));
    }
    if (md <= 22) return e;
  }
  return null;
}

function edgeLabel(e) {
  return `${nodeText(e.s, 'l')} -> ${nodeText(e.d, 'l')}`;
}

cv.addEventListener('pointerdown', (ev) => {
  cv.setPointerCapture(ev.pointerId);
  const r = cv.getBoundingClientRect();
  const sx = ev.clientX - r.left;
  const sy = ev.clientY - r.top;
  ptrs.set(ev.pointerId, { x: sx, y: sy });
  moved = false;
  if (ptrs.size === 2) {
    const a = [...ptrs.values()];
    pDist = Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y) || 1;
    pZoom = zoom;
    drag = null;
    return;
  }
  const w = toW(sx, sy);
  const n = hitN(w.x, w.y);
  drag = n && tool === 'select' ? { t: 'n', id: n.id, sx, sy, ox: n.x, oy: n.y } : { t: 'p', sx, sy, ox: panX, oy: panY };
});

cv.addEventListener('pointermove', (ev) => {
  const r = cv.getBoundingClientRect();
  const sx = ev.clientX - r.left;
  const sy = ev.clientY - r.top;
  if (ptrs.has(ev.pointerId)) ptrs.set(ev.pointerId, { x: sx, y: sy });
  if (ptrs.size === 2) {
    const a = [...ptrs.values()];
    zoom = Math.max(0.55, Math.min(2.3, pZoom * (Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y) / pDist)));
    moved = true;
    return;
  }
  if (drag) {
    const dx = sx - drag.sx;
    const dy = sy - drag.sy;
    if (Math.hypot(dx, dy) > 5) moved = true;
    if (moved && drag.t === 'n') {
      const n = graph.nodes.find((x) => x.id === drag.id);
      if (n) {
        const px = Math.min(64, cw * 0.08);
        n.x = Math.max(0.04, Math.min(0.96, drag.ox + dx / (Math.max(120, cw - px * 2) * zoom)));
        n.y = Math.max(0.06, Math.min(0.95, drag.oy + dy / (Math.max(120, ch - 98) * zoom)));
      }
    } else if (moved && drag.t === 'p') {
      panX = drag.ox + dx;
      panY = drag.oy + dy;
    }
    return;
  }
  const w = toW(sx, sy);
  const n = hitN(w.x, w.y);
  const e = n ? null : hitE(w.x, w.y);
  hNode = n ? n.id : null;
  hEdge = e ? e.id : null;
  cv.style.cursor = n || e ? 'pointer' : tool === 'select' ? 'grab' : 'crosshair';
  if (n) {
    setInspectText(`${nodeText(n.id, 'l')}: ${nodeText(n.id, 'i')}`);
  } else if (e) {
    const stLbl = tb(lang, e.st === 'active' ? 'state_active' : e.st === 'cut' ? 'state_cut' : 'state_paused');
    setInspectText(tb(lang, 'wire_hover', { name: edgeLabel(e), state: stLbl }));
  } else {
    updateDefaultInspect();
  }
});

function up(ev) {
  const p = ptrs.get(ev.pointerId);
  ptrs.delete(ev.pointerId);
  if (ptrs.size === 0) {
    if (!moved && p) {
      const w = toW(p.x, p.y);
      const n = hitN(w.x, w.y);
      const e = n ? null : hitE(w.x, w.y);
      if (tool === 'wire') {
        if (!n) wSrc = null;
        else if (!wSrc) {
          wSrc = n.id;
          setInspectText(tb(lang, 'wire_connect_pick', { name: nodeText(n.id, 'l') }));
        } else {
          if (wSrc !== n.id && !graph.edges.some((x) => x.s === wSrc && x.d === n.id && x.st === 'active')) {
            graph.edges.push({ id: `ec${Date.now()}`, s: wSrc, d: n.id, st: 'active', fb: false });
            activeP = '';
            syncPresetBtns();
            update();
          }
          wSrc = null;
        }
      } else if (e) {
        if (tool === 'cut') e.st = e.st === 'cut' ? 'active' : 'cut';
        else if (tool === 'pause') e.st = e.st === 'paused' ? 'active' : 'paused';
        else e.st = e.st === 'active' ? 'cut' : e.st === 'cut' ? 'paused' : 'active';
        activeP = '';
        syncPresetBtns();
        update();
      } else if (n) {
        setInspectText(`${nodeText(n.id, 'l')}: ${nodeText(n.id, 'i')}`);
      }
    }
    drag = null;
  }
}

cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    zoom = Math.max(0.55, Math.min(2.3, zoom * (ev.deltaY < 0 ? 1.08 : 0.92)));
  },
  { passive: false }
);

function drawLayerColumns() {
  const cols = [
    { x0: 0.02, x1: 0.34, t: tb(lang, 'col_in'), c: 'rgba(217,167,74,0.045)', tx: '#d9a74a' },
    { x0: 0.36, x1: 0.58, t: tb(lang, 'col_l1'), c: 'rgba(204,123,71,0.05)', tx: '#cc7b47' },
    { x0: 0.60, x1: 0.80, t: tb(lang, 'col_l2'), c: 'rgba(95,163,120,0.05)', tx: '#5fa378' },
    { x0: 0.82, x1: 0.98, t: tb(lang, 'col_l3'), c: 'rgba(217,167,74,0.055)', tx: '#d9a74a' }
  ];
  ctx.save();
  for (const col of cols) {
    const x = col.x0 * cw;
    const w = (col.x1 - col.x0) * cw;
    ctx.fillStyle = col.c;
    ctx.strokeStyle = 'rgba(42,52,45,0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(x, 10, w, ch - 20, 10);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 10.5px system-ui,sans-serif';
    ctx.fillStyle = col.tx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(col.t, x + w * 0.5, 19);
  }
  ctx.restore();
}

function drawCreature(t) {
  const coh = res.m[1];
  const cil = res.m[0];
  const pok = res.m[2];
  const ste = res.m[3];
  const cx = cw * 0.5 + (view === 'bio' ? Math.sin(t * 0.6) * 10 * cil : 0);
  const cy = ch * 0.52 + (view === 'bio' ? Math.cos(t * 0.5) * 8 * cil : 0);
  const R = Math.min(cw, ch) * (view === 'bio' ? 0.34 : 0.29) * (1 - coh * 0.24);

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    const wb = Math.sin(a * 3 + t * (1 + cil * 1.4)) * (0.045 - coh * 0.02) + Math.cos(a * 5 - t * 0.8) * 0.024;
    const px = cx + Math.cos(a) * R * (1 + wb) * 1.2;
    const py = cy + Math.sin(a) * R * (1 + wb) * 0.9;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const gr = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.25);
  gr.addColorStop(0, pok > 0.45 ? 'rgba(204,123,71,0.24)' : coh > 0.5 ? 'rgba(184,93,93,0.22)' : 'rgba(95,163,120,0.16)');
  gr.addColorStop(0.65, 'rgba(95,163,120,0.08)');
  gr.addColorStop(1, 'rgba(95,163,120,0.02)');
  ctx.fillStyle = gr;
  ctx.fill();
  ctx.lineWidth = view === 'bio' ? 2.5 : 1.7;
  ctx.strokeStyle = coh > 0.5 ? 'rgba(184,93,93,0.78)' : pok > 0.45 ? 'rgba(204,123,71,0.76)' : 'rgba(95,163,120,0.58)';
  ctx.stroke();

  ctx.beginPath();
  ctx.setLineDash([5, 6]);
  ctx.ellipse(cx, cy, R * 0.72, R * 0.56, 0, 0, Math.PI * 2);
  ctx.strokeStyle = pok > 0.4 ? 'rgba(217,167,74,0.8)' : 'rgba(204,123,71,0.32)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.setLineDash([]);

  if (pok > 0.35 || res.p[0] > 0.3) {
    const wp = (t * 0.5) % 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, R * (0.24 + wp * 0.78), R * (0.2 + wp * 0.62), 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(217,167,74,${(1 - wp) * 0.48})`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + t * (0.06 + ste * 0.14);
    const rx = cx + Math.cos(a) * R * 1.12;
    const ry = cy + Math.sin(a) * R * 0.84;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(a);
    ctx.fillStyle = sens[0] > 0.1 && graph.edges[0].st === 'active' ? 'rgba(217,167,74,0.92)' : 'rgba(217,167,74,0.3)';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(3.2, 0);
    ctx.lineTo(0, 4);
    ctx.lineTo(-3.2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawWires(t) {
  const nm = new Map(graph.nodes.map((n) => [n.id, n]));
  const cs = new Set(val.cyc);
  for (let i = 0; i < graph.edges.length; i++) {
    const e = graph.edges[i];
    const s = nm.get(e.s);
    const d = nm.get(e.d);
    if (!s || !d) continue;
    const g = eGeo(s, d, e);
    const hov = hEdge === e.id;
    const isC = cs.has(e.s) && cs.has(e.d) && !e.fb;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(g.p0.x, g.p0.y);
    ctx.quadraticCurveTo(g.cp.x, g.cp.y, g.p1.x, g.p1.y);
    if (e.st === 'cut') {
      ctx.strokeStyle = '#b85d5d';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = hov ? 3.2 : 2.1;
    } else if (e.st === 'paused') {
      ctx.strokeStyle = '#98a196';
      ctx.setLineDash([3, 4]);
      ctx.lineWidth = hov ? 3 : 1.9;
    } else if (isC) {
      ctx.strokeStyle = '#b85d5d';
      ctx.lineWidth = 3.2;
    } else if (e.fb) {
      ctx.strokeStyle = '#cc7b47';
      ctx.setLineDash([6, 5]);
      ctx.lineWidth = hov ? 3 : 2.1;
    } else {
      ctx.strokeStyle = hov ? '#d9a74a' : s.c;
      ctx.globalAlpha = hov ? 1 : 0.8;
      ctx.lineWidth = hov ? 3.2 : 2.2;
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;

    if (e.st === 'active' && !isC) {
      const pp = qPt(g.p0, g.cp, g.p1, (t * 0.55 + i * 0.17) % 1);
      ctx.beginPath();
      ctx.arc(pp.x, pp.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = e.fb ? '#cc7b47' : '#e6e2d6';
      ctx.fill();
    }
    if (e.st !== 'active' || e.fb) {
      const md = qPt(g.p0, g.cp, g.p1, 0.5);
      const tag = tb(lang, e.st === 'cut' ? 'tag_cut' : e.st === 'paused' ? 'tag_paused' : 'tag_delay');
      ctx.font = '700 9.5px system-ui,sans-serif';
      const tw = ctx.measureText(tag).width + 12;
      ctx.fillStyle = '#111613';
      ctx.strokeStyle = e.st === 'cut' ? '#b85d5d' : e.st === 'paused' ? '#98a196' : '#cc7b47';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(md.x - tw / 2, md.y - 9, tw, 18, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = e.st === 'cut' ? '#f0a4a4' : '#e6e2d6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, md.x, md.y);
    }
    ctx.restore();
  }

  const rad = Math.max(17, Math.min(22, cw * 0.026));
  for (const n of graph.nodes) {
    const p = nPos(n);
    const isC = cs.has(n.id);
    const sel = wSrc === n.id;
    const hov = hNode === n.id;
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
    ctx.fillStyle = isC ? '#2a1515' : '#131915';
    ctx.fill();
    ctx.lineWidth = hov || sel || isC ? 3 : 2;
    ctx.strokeStyle = isC ? '#b85d5d' : sel ? '#e6e2d6' : n.c;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, rad * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = isC ? '#b85d5d' : n.c;
    ctx.fill();
    ctx.font = '700 11px system-ui,sans-serif';
    ctx.fillStyle = '#e6e2d6';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(nodeText(n.id, 'l'), p.x, p.y + rad + 5);
    ctx.font = '600 9.5px system-ui,sans-serif';
    ctx.fillStyle = '#98a196';
    ctx.fillText(nodeText(n.id, 's'), p.x, p.y + rad + 18);
    ctx.restore();
  }
}

function render(dt) {
  tSec += Math.min(0.05, dt / 1000);
  ctx.fillStyle = '#0f1210';
  ctx.fillRect(0, 0, cw, ch);
  ctx.strokeStyle = '#1b231e';
  ctx.lineWidth = 1;
  for (let x = ((panX % 36) + 36) % 36; x < cw; x += 36) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ch);
    ctx.stroke();
  }
  for (let y = ((panY % 36) + 36) % 36; y < ch; y += 36) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(cw, y);
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(cw * 0.5 + panX, ch * 0.5 + panY);
  ctx.scale(zoom, zoom);
  ctx.translate(-cw * 0.5, -ch * 0.5);
  if (view !== 'bio') drawLayerColumns();
  if (view !== 'dag') drawCreature(tSec);
  if (view !== 'bio') drawWires(tSec);
  ctx.restore();
}

// Toolbar & Action Bindings
document.querySelectorAll('button[data-v]').forEach((b) =>
  b.addEventListener('click', () => {
    document.querySelectorAll('button[data-v]').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    view = b.dataset.v;
  })
);
document.querySelectorAll('button[data-t]').forEach((b) =>
  b.addEventListener('click', () => {
    document.querySelectorAll('button[data-t]').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    tool = b.dataset.t;
    wSrc = null;
  })
);
document.getElementById('b-cyc').addEventListener('click', () => {
  if (!graph.edges.some((e) => e.id === 'e_cyc')) {
    graph.edges.push({ id: 'e_cyc', s: 'nm', d: 'np', st: 'active', fb: false });
  }
  activeP = '';
  syncPresetBtns();
  update();
});
document.getElementById('b-rst').addEventListener('click', () => {
  zoom = 1;
  panX = 0;
  panY = 0;
  applyPreset('nav');
});
document.getElementById('b-full').addEventListener('click', () => {
  if (!document.fullscreenElement && shell.requestFullscreen) shell.requestFullscreen().catch(() => {});
  else if (document.exitFullscreen) document.exitFullscreen().catch(() => {});
});
document.getElementById('c-live').addEventListener('change', (ev) => {
  liveRec = ev.target.checked;
  if (!liveRec) {
    stIn.fill(0);
    update();
  }
});
bSnd.addEventListener('click', toggleSound);

function dl(bytes, name) {
  const u = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  const a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 1000);
}
bOnnx.addEventListener('click', () => {
  if (!val.ok) return;
  dl(encOnnx(), 'Plex.ONNX');
  showToast(tb(lang, 'toast_onnx'));
});
bGguf.addEventListener('click', () => {
  if (!val.ok) return;
  dl(encGguf(), 'PlexInV.gguf');
  showToast(tb(lang, 'toast_gguf'));
});

let iTimer = null;
function hideIntro() {
  if (iTimer) clearTimeout(iTimer);
  intro.hidden = true;
  try {
    sessionStorage.setItem('tp_beginner_seen', '1');
  } catch {
    // ignore
  }
}
function showIntro() {
  introImg.src = `../assets/svg/intro.svg?t=${Date.now()}`;
  intro.hidden = false;
  if (iTimer) clearTimeout(iTimer);
  iTimer = setTimeout(hideIntro, 3700);
}
document.getElementById('b-skip').addEventListener('click', hideIntro);
intro.addEventListener('click', hideIntro);
document.getElementById('b-intro').addEventListener('click', showIntro);
const red = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let seen = false;
try {
  seen = sessionStorage.getItem('tp_beginner_seen') === '1';
} catch {
  seen = false;
}
if (!red && !seen) {
  intro.hidden = false;
  iTimer = setTimeout(hideIntro, 3700);
}

preloadAudio();
resize();
window.addEventListener('resize', resize);
applyPreset('nav');
applyLanguage(lang);

let prev = performance.now();
let acc = 0;
function loop(ts) {
  const dt = ts - prev;
  prev = ts;
  if (liveRec) {
    acc += dt;
    if (acc >= 350) {
      acc = 0;
      stIn.set(res.p);
      update();
    }
  }
  render(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
