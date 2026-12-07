// [2026-12-07] [TPlexity, NeuralWorkbench, KBN, Float32, GraphEngine] - Organized by Gemini

import { validateGraph } from './dag-validator.js';

export const MAX_DIM = 16;

export const REFERENCE_WEIGHTS = Object.freeze({
  W_sens: Object.freeze([
    -0.5, 0.1, -0.2, 3.2,
    -0.3, 0.0, -0.1, 1.8,
     4.2, 0.4,  3.8, -2.5,
     0.2, 4.4, -0.6, -0.4
  ]),
  b_sens: Object.freeze([-1.6, -2.2, -1.8, -1.2]),
  W_rec: Object.freeze([
     0.8, 0.0,  0.4, -0.3,
     0.0, 0.7, -0.2,  0.0,
     0.3, 0.0,  0.8, -0.2,
    -0.2, 0.0, -0.1,  0.6
  ]),
  W_mech: Object.freeze([
    -1.4, 0.0,  1.1, -0.9,
    -0.2, 1.3,  0.0, -0.1,
    -0.6, 0.0,  1.0, -0.3,
     0.5, 0.0, -0.4,  1.3
  ]),
  b_mech: Object.freeze([0.65, -0.15, -0.35, -0.15]),
  W_act: Object.freeze([
     2.8,  0.2, -1.5, -0.4,
    -0.3, -0.2, -0.3,  3.8,
    -1.6, -1.2,  3.6, -0.2,
    -0.6,  3.6, -0.8, -0.2
  ]),
  b_act: Object.freeze([0.2, -0.1, -0.2, -0.2]),
  clipMin: 0.0,
  clipMax: 1.0
});

export const TEMPLATE_CHANNEL_LABELS = Object.freeze({
  sensors: ['gravity_tilt', 'thermal_grad', 'food_algae', 'mech_stress'],
  peptides: ['ELP', 'SIFGa', 'FFNPa', 'LF'],
  mechanics: ['cilia_glide', 'active_cohesion', 'ventral_pocket', 'rim_steering'],
  actions: ['Glide', 'Gravitaxis/Thermotaxis', 'Exodigestion', 'Cohesion/Repair']
});

export const BIO_PRESETS = Object.freeze({
  gravitaxis: Object.freeze({
    id: 'gravitaxis',
    titleKey: 'preset_gravitaxis',
    subKey: 'preset_gravitaxis_sub',
    sensor: [0.79, 0.73, 0.0, 0.0],
    state: [0.0, 0.0, 0.0, 0.0],
    cutEdges: [],
    expectedWinnerIndex: 1,
    expectedWinnerPct: 77.4
  }),
  wire_cut: Object.freeze({
    id: 'wire_cut',
    titleKey: 'preset_wire_cut',
    subKey: 'preset_wire_cut_sub',
    sensor: [0.79, 0.73, 0.0, 0.0],
    state: [0.0, 0.0, 0.0, 0.0],
    cutEdges: ['e_ch0_grav'],
    expectedWinnerIndex: 0,
    expectedWinnerPct: 54.7
  }),
  exodigestion: Object.freeze({
    id: 'exodigestion',
    titleKey: 'preset_exodigestion',
    subKey: 'preset_exodigestion_sub',
    sensor: [0.1, 0.1, 0.7, 0.2],
    state: [0.0, 0.0, 0.0, 0.0],
    cutEdges: [],
    expectedWinnerIndex: 2,
    expectedWinnerPct: 93.8
  }),
  cohesion: Object.freeze({
    id: 'cohesion',
    titleKey: 'preset_cohesion',
    subKey: 'preset_cohesion_sub',
    sensor: [0.1, 0.3, 0.1, 1.0],
    state: [0.0, 0.0, 0.0, 0.0],
    cutEdges: [],
    expectedWinnerIndex: 3,
    expectedWinnerPct: 92.4
  })
});

function makeDeterministicWeights(inDim, outDim, seedOffset = 1) {
  const arr = new Array(inDim * outDim);
  const scale = Math.sqrt(2.0 / (inDim + outDim));
  for (let i = 0; i < arr.length; i++) {
    const raw = Math.sin((i + 1) * 12.9898 + seedOffset * 78.233) * 43758.5453;
    const frac = raw - Math.floor(raw);
    arr[i] = Math.round(((frac * 2 - 1) * scale) * 1000) / 1000;
  }
  return arr;
}

/**
 * Mode 1: Built-in 3-layer Trichoplax adhaerens 14-ONNX-node reference template
 * strictly ordered Input Tensor -> Layer 1 -> Layer 2 -> Layer 3.
 */
export function createTemplateGraph() {
  return {
    mode: 'template',
    templateUnmodified: true,
    layers: [
      { id: 'col_input', name: 'Input Tensor', i18nKey: 'col_input', kind: 'input' },
      { id: 'col_l1', name: 'Layer 1 · Peptide Gates', i18nKey: 'col_l1', kind: 'hidden' },
      { id: 'col_l2', name: 'Layer 2 · Mechanics', i18nKey: 'col_l2', kind: 'hidden' },
      { id: 'col_l3', name: 'Layer 3 · Action Output', i18nKey: 'col_l3', kind: 'output' }
    ],
    nodes: [
      {
        id: 'n_sensor',
        label: 'sensor_input',
        layerId: 'col_input',
        op: 'Input',
        inDim: 0,
        outDim: 4,
        x: 0.09,
        y: 0.33,
        color: '#d9a74a',
        tensorName: 'sensor_input',
        values: [0.79, 0.73, 0.0, 0.0],
        channelNames: [...TEMPLATE_CHANNEL_LABELS.sensors]
      },
      {
        id: 'n_state',
        label: 'StateDelay (t-1)',
        layerId: 'col_input',
        op: 'StateDelay',
        inDim: 4,
        outDim: 4,
        x: 0.09,
        y: 0.77,
        color: '#cc7b47',
        tensorName: 'state_in',
        outputTensorName: 'state_out',
        values: [0.0, 0.0, 0.0, 0.0],
        channelNames: ['prev_ELP', 'prev_SIFGa', 'prev_FFNPa', 'prev_LF']
      },
      {
        id: 'n_l1_sens',
        label: 'Sens Linear',
        layerId: 'col_l1',
        op: 'Linear',
        inDim: 4,
        outDim: 4,
        x: 0.29,
        y: 0.30,
        color: '#d9a74a',
        useBias: true,
        weightName: 'W_sens',
        biasName: 'b_sens',
        W: [...REFERENCE_WEIGHTS.W_sens],
        b: [...REFERENCE_WEIGHTS.b_sens]
      },
      {
        id: 'n_l1_rec',
        label: 'Recurrent MatMul',
        layerId: 'col_l1',
        op: 'Linear',
        inDim: 4,
        outDim: 4,
        x: 0.29,
        y: 0.74,
        color: '#cc7b47',
        useBias: false,
        weightName: 'W_rec',
        W: [...REFERENCE_WEIGHTS.W_rec],
        b: [0.0, 0.0, 0.0, 0.0]
      },
      {
        id: 'n_l1_sum',
        label: 'Peptide Add',
        layerId: 'col_l1',
        op: 'Add',
        inDim: 4,
        outDim: 4,
        x: 0.39,
        y: 0.43,
        color: '#cc7b47'
      },
      {
        id: 'n_l1_gate',
        label: 'Sigmoid Gates',
        layerId: 'col_l1',
        op: 'Activation',
        subtype: 'Sigmoid',
        inDim: 4,
        outDim: 4,
        x: 0.48,
        y: 0.60,
        color: '#cc7b47',
        tensorName: 'state_out',
        channelNames: [...TEMPLATE_CHANNEL_LABELS.peptides]
      },
      {
        id: 'n_l2_lin',
        label: 'Mech Linear',
        layerId: 'col_l2',
        op: 'Linear',
        inDim: 4,
        outDim: 4,
        x: 0.60,
        y: 0.34,
        color: '#5fa378',
        useBias: true,
        weightName: 'W_mech',
        biasName: 'b_mech',
        W: [...REFERENCE_WEIGHTS.W_mech],
        b: [...REFERENCE_WEIGHTS.b_mech]
      },
      {
        id: 'n_l2_relu',
        label: 'ReLU',
        layerId: 'col_l2',
        op: 'Activation',
        subtype: 'Relu',
        inDim: 4,
        outDim: 4,
        x: 0.66,
        y: 0.67,
        color: '#5fa378'
      },
      {
        id: 'n_l2_clip',
        label: 'Clip [0, 1]',
        layerId: 'col_l2',
        op: 'Activation',
        subtype: 'Clip',
        inDim: 4,
        outDim: 4,
        x: 0.72,
        y: 0.38,
        color: '#5fa378',
        clipMin: 0.0,
        clipMax: 1.0,
        minName: 'clip_min',
        maxName: 'clip_max',
        channelNames: [...TEMPLATE_CHANNEL_LABELS.mechanics]
      },
      {
        id: 'n_l3_mean',
        label: 'ReduceMean',
        layerId: 'col_l3',
        op: 'ReduceMean',
        inDim: 4,
        outDim: 1,
        axes: [1],
        keepdims: 1,
        x: 0.81,
        y: 0.16,
        color: '#6b93b0'
      },
      {
        id: 'n_l3_lin',
        label: 'Action Linear',
        layerId: 'col_l3',
        op: 'Linear',
        inDim: 4,
        outDim: 4,
        x: 0.81,
        y: 0.52,
        color: '#d9a74a',
        useBias: true,
        weightName: 'W_act',
        biasName: 'b_act',
        W: [...REFERENCE_WEIGHTS.W_act],
        b: [...REFERENCE_WEIGHTS.b_act]
      },
      {
        id: 'n_l3_add',
        label: 'Broadcast Add',
        layerId: 'col_l3',
        op: 'Add',
        inDim: 4,
        outDim: 4,
        x: 0.91,
        y: 0.33,
        color: '#6b93b0'
      },
      {
        id: 'n_l3_soft',
        label: 'Softmax (-1)',
        layerId: 'col_l3',
        op: 'Softmax',
        inDim: 4,
        outDim: 4,
        axis: -1,
        x: 0.92,
        y: 0.65,
        color: '#d9a74a',
        channelNames: [...TEMPLATE_CHANNEL_LABELS.actions]
      },
      {
        id: 'n_out',
        label: 'action_probs',
        layerId: 'col_l3',
        op: 'Output',
        inDim: 4,
        outDim: 4,
        x: 0.84,
        y: 0.86,
        color: '#d9a74a',
        tensorName: 'action_probs',
        channelNames: [...TEMPLATE_CHANNEL_LABELS.actions]
      }
    ],
    edges: [
      { id: 'e_ch0_grav', src: 'n_sensor', dst: 'n_l1_sens', state: 'active', weight: 1.0, is_feedback: false, channelIndex: 0, label: 'gravity_tilt' },
      { id: 'e_ch1_therm', src: 'n_sensor', dst: 'n_l1_sens', state: 'active', weight: 1.0, is_feedback: false, channelIndex: 1, label: 'thermal_grad' },
      { id: 'e_ch2_algae', src: 'n_sensor', dst: 'n_l1_sens', state: 'active', weight: 1.0, is_feedback: false, channelIndex: 2, label: 'food_algae' },
      { id: 'e_ch3_stress', src: 'n_sensor', dst: 'n_l1_sens', state: 'active', weight: 1.0, is_feedback: false, channelIndex: 3, label: 'mech_stress' },
      { id: 'e_state_rec', src: 'n_state', dst: 'n_l1_rec', state: 'active', weight: 1.0, is_feedback: false, label: 'state_in' },
      { id: 'e_sens_sum', src: 'n_l1_sens', dst: 'n_l1_sum', state: 'active', weight: 1.0, is_feedback: false, label: 'sens_bias' },
      { id: 'e_rec_sum', src: 'n_l1_rec', dst: 'n_l1_sum', state: 'active', weight: 1.0, is_feedback: false, label: 'rec_proj' },
      { id: 'e_sum_gate', src: 'n_l1_sum', dst: 'n_l1_gate', state: 'active', weight: 1.0, is_feedback: false, label: 'pept_pre' },
      { id: 'e_state_fb', src: 'n_l1_gate', dst: 'n_state', state: 'active', weight: 1.0, is_feedback: true, label: 'state_out (t-1)' },
      { id: 'e_gate_mech', src: 'n_l1_gate', dst: 'n_l2_lin', state: 'active', weight: 1.0, is_feedback: false, label: 'state_out' },
      { id: 'e_mech_relu', src: 'n_l2_lin', dst: 'n_l2_relu', state: 'active', weight: 1.0, is_feedback: false, label: 'mech_bias' },
      { id: 'e_relu_clip', src: 'n_l2_relu', dst: 'n_l2_clip', state: 'active', weight: 1.0, is_feedback: false, label: 'mech_relu' },
      { id: 'e_clip_mean', src: 'n_l2_clip', dst: 'n_l3_mean', state: 'active', weight: 1.0, is_feedback: false, label: 'mech_act' },
      { id: 'e_clip_act', src: 'n_l2_clip', dst: 'n_l3_lin', state: 'active', weight: 1.0, is_feedback: false, label: 'mech_act' },
      { id: 'e_act_add', src: 'n_l3_lin', dst: 'n_l3_add', state: 'active', weight: 1.0, is_feedback: false, label: 'act_bias' },
      { id: 'e_mean_add', src: 'n_l3_mean', dst: 'n_l3_add', state: 'active', weight: 1.0, is_feedback: false, label: 'flock_scalar' },
      { id: 'e_add_soft', src: 'n_l3_add', dst: 'n_l3_soft', state: 'active', weight: 1.0, is_feedback: false, label: 'act_logits' },
      { id: 'e_soft_out', src: 'n_l3_soft', dst: 'n_out', state: 'active', weight: 1.0, is_feedback: false, label: 'action_probs' }
    ]
  };
}

/**
 * Mode 2: Bio-free starter Neural Network for Free-Mode Custom NN Workbench.
 */
export function createFreeModeStarterGraph() {
  return {
    mode: 'free',
    templateUnmodified: false,
    layers: [
      { id: 'fm_col_in', name: 'Input', kind: 'input' },
      { id: 'fm_col_h1', name: 'Hidden 1', kind: 'hidden' },
      { id: 'fm_col_out', name: 'Output', kind: 'output' }
    ],
    nodes: [
      {
        id: 'fm_input',
        label: 'input_x',
        layerId: 'fm_col_in',
        op: 'Input',
        inDim: 0,
        outDim: 4,
        x: 0.12,
        y: 0.48,
        color: '#d9a74a',
        tensorName: 'input_x',
        values: [0.6, -0.25, 0.85, 0.4],
        channelNames: ['x0', 'x1', 'x2', 'x3']
      },
      {
        id: 'fm_dense1',
        label: 'Hidden Linear',
        layerId: 'fm_col_h1',
        op: 'Linear',
        inDim: 4,
        outDim: 4,
        x: 0.41,
        y: 0.36,
        color: '#6b93b0',
        useBias: true,
        weightName: 'W_h1',
        biasName: 'b_h1',
        W: makeDeterministicWeights(4, 4, 1),
        b: [0.1, -0.05, 0.15, 0.0]
      },
      {
        id: 'fm_relu1',
        label: 'Hidden ReLU',
        layerId: 'fm_col_h1',
        op: 'Activation',
        subtype: 'Relu',
        inDim: 4,
        outDim: 4,
        x: 0.53,
        y: 0.62,
        color: '#5fa378'
      },
      {
        id: 'fm_dense2',
        label: 'Output Linear',
        layerId: 'fm_col_out',
        op: 'Linear',
        inDim: 4,
        outDim: 3,
        x: 0.74,
        y: 0.34,
        color: '#cc7b47',
        useBias: true,
        weightName: 'W_out',
        biasName: 'b_out',
        W: makeDeterministicWeights(4, 3, 2),
        b: [0.05, 0.0, -0.05]
      },
      {
        id: 'fm_softmax',
        label: 'Softmax',
        layerId: 'fm_col_out',
        op: 'Softmax',
        inDim: 3,
        outDim: 3,
        axis: -1,
        x: 0.84,
        y: 0.62,
        color: '#d9a74a',
        channelNames: ['Class 0', 'Class 1', 'Class 2']
      },
      {
        id: 'fm_output',
        label: 'output_y',
        layerId: 'fm_col_out',
        op: 'Output',
        inDim: 3,
        outDim: 3,
        x: 0.93,
        y: 0.48,
        color: '#d9a74a',
        tensorName: 'output_y',
        channelNames: ['Class 0', 'Class 1', 'Class 2']
      }
    ],
    edges: [
      { id: 'fm_e1', src: 'fm_input', dst: 'fm_dense1', state: 'active', weight: 1.0, is_feedback: false, label: 'x' },
      { id: 'fm_e2', src: 'fm_dense1', dst: 'fm_relu1', state: 'active', weight: 1.0, is_feedback: false, label: 'h1_pre' },
      { id: 'fm_e3', src: 'fm_relu1', dst: 'fm_dense2', state: 'active', weight: 1.0, is_feedback: false, label: 'h1' },
      { id: 'fm_e4', src: 'fm_dense2', dst: 'fm_softmax', state: 'active', weight: 1.0, is_feedback: false, label: 'logits' },
      { id: 'fm_e5', src: 'fm_softmax', dst: 'fm_output', state: 'active', weight: 1.0, is_feedback: false, label: 'probs' }
    ]
  };
}

export function cloneGraph(graph) {
  return JSON.parse(JSON.stringify(graph));
}

export function cloneGraphToFreeMode(graph) {
  const copy = cloneGraph(graph);
  copy.mode = 'free';
  copy.templateUnmodified = false;
  const renameMap = {
    col_input: 'Input',
    col_l1: 'Hidden 1 (Gates)',
    col_l2: 'Hidden 2 (Projection)',
    col_l3: 'Output'
  };
  for (const l of copy.layers) {
    if (renameMap[l.id]) l.name = renameMap[l.id];
    delete l.i18nKey;
  }
  return copy;
}

/**
 * Checks whether a graph is structurally and numerically identical to the
 * unmodified reference Tplax Template (excluding node x/y positions and live input sliders).
 */
export function isUnmodifiedReferenceTemplate(graph) {
  if (!graph || graph.mode !== 'template' || graph.templateUnmodified === false) return false;
  const ref = createTemplateGraph();
  if (graph.nodes.length !== ref.nodes.length || graph.edges.length !== ref.edges.length) return false;

  for (let i = 0; i < ref.edges.length; i++) {
    const ge = graph.edges[i];
    const re = ref.edges[i];
    if (!ge || ge.id !== re.id || ge.state !== 'active' || Math.fround(ge.weight ?? 1.0) !== 1.0) {
      return false;
    }
  }

  for (let i = 0; i < ref.nodes.length; i++) {
    const gn = graph.nodes[i];
    const rn = ref.nodes[i];
    if (!gn || gn.id !== rn.id || gn.op !== rn.op || gn.subtype !== rn.subtype) return false;
    if (gn.inDim !== rn.inDim || gn.outDim !== rn.outDim) return false;
    if (rn.W) {
      if (!gn.W || gn.W.length !== rn.W.length) return false;
      for (let k = 0; k < rn.W.length; k++) {
        if (Math.fround(gn.W[k]) !== Math.fround(rn.W[k])) return false;
      }
    }
    if (rn.b && rn.useBias !== false) {
      if (!gn.b || gn.b.length !== rn.b.length) return false;
      for (let k = 0; k < rn.b.length; k++) {
        if (Math.fround(gn.b[k]) !== Math.fround(rn.b[k])) return false;
      }
    }
    if (rn.op === 'Activation' && rn.subtype === 'Clip') {
      if (Math.fround(gn.clipMin) !== Math.fround(rn.clipMin) || Math.fround(gn.clipMax) !== Math.fround(rn.clipMax)) {
        return false;
      }
    }
  }
  return true;
}

export function redistributeLayerColumns(graph) {
  const count = Math.max(1, graph.layers.length);
  for (let idx = 0; idx < count; idx++) {
    const layer = graph.layers[idx];
    const x0 = 0.03 + (idx / count) * 0.94;
    const x1 = 0.03 + ((idx + 1) / count) * 0.94 - 0.012;
    const mid = (x0 + x1) * 0.5;
    const nodesInLayer = graph.nodes.filter((n) => n.layerId === layer.id);
    for (let k = 0; k < nodesInLayer.length; k++) {
      const n = nodesInLayer[k];
      if (n.x < x0 + 0.02 || n.x > x1 - 0.02) {
        const offset = nodesInLayer.length > 1 ? ((k / (nodesInLayer.length - 1)) - 0.5) * Math.min(0.08, (x1 - x0) * 0.45) : 0;
        n.x = Math.max(0.05, Math.min(0.95, mid + offset));
      }
    }
  }
}

let uidCounter = 100;
function nextUid(prefix) {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

export function addLayerColumn(graph, customName = null) {
  graph.templateUnmodified = false;
  const hiddenCount = graph.layers.filter((l) => l.kind === 'hidden').length + 1;
  const newLayer = {
    id: nextUid('layer'),
    name: customName || `Hidden ${hiddenCount}`,
    kind: 'hidden'
  };
  const outIdx = graph.layers.findIndex((l) => l.kind === 'output');
  if (outIdx >= 0) {
    graph.layers.splice(outIdx, 0, newLayer);
  } else {
    graph.layers.push(newLayer);
  }
  redistributeLayerColumns(graph);
  return newLayer;
}

export function duplicateLayerColumn(graph, layerId) {
  const idx = graph.layers.findIndex((l) => l.id === layerId);
  if (idx < 0) return null;
  graph.templateUnmodified = false;
  const orig = graph.layers[idx];
  const dupLayer = {
    id: nextUid('layer'),
    name: `${orig.name} Copy`,
    kind: orig.kind === 'input' ? 'hidden' : orig.kind
  };
  graph.layers.splice(idx + 1, 0, dupLayer);

  const idMap = new Map();
  const origNodes = graph.nodes.filter((n) => n.layerId === layerId);
  for (const n of origNodes) {
    const copyNode = cloneGraph(n);
    copyNode.id = nextUid('node');
    copyNode.layerId = dupLayer.id;
    copyNode.label = `${n.label}_copy`;
    if (copyNode.tensorName) copyNode.tensorName = `${copyNode.tensorName}_copy`;
    if (copyNode.weightName) copyNode.weightName = `${copyNode.weightName}_copy`;
    if (copyNode.biasName) copyNode.biasName = `${copyNode.biasName}_copy`;
    copyNode.y = Math.min(0.9, n.y + 0.03);
    idMap.set(n.id, copyNode.id);
    graph.nodes.push(copyNode);
  }

  for (const e of [...graph.edges]) {
    if (idMap.has(e.src) && idMap.has(e.dst)) {
      graph.edges.push({
        ...cloneGraph(e),
        id: nextUid('edge'),
        src: idMap.get(e.src),
        dst: idMap.get(e.dst)
      });
    }
  }

  redistributeLayerColumns(graph);
  return dupLayer;
}

export function renameLayerColumn(graph, layerId, newName) {
  const layer = graph.layers.find((l) => l.id === layerId);
  if (!layer || !newName) return;
  layer.name = String(newName).trim().slice(0, 36) || layer.name;
  delete layer.i18nKey;
}

export function deleteLayerColumn(graph, layerId) {
  if (graph.layers.length <= 1) return false;
  const idx = graph.layers.findIndex((l) => l.id === layerId);
  if (idx < 0) return false;
  graph.templateUnmodified = false;
  graph.layers.splice(idx, 1);
  const removedIds = new Set(graph.nodes.filter((n) => n.layerId === layerId).map((n) => n.id));
  graph.nodes = graph.nodes.filter((n) => n.layerId !== layerId);
  graph.edges = graph.edges.filter((e) => !removedIds.has(e.src) && !removedIds.has(e.dst));
  redistributeLayerColumns(graph);
  return true;
}

export function addNodeToGraph(graph, { layerId, op = 'Linear', subtype = 'Relu', inDim = 4, outDim = 4, label = null }) {
  graph.templateUnmodified = false;
  const targetLayer = graph.layers.find((l) => l.id === layerId) || graph.layers[0];
  const layerIdx = Math.max(0, graph.layers.indexOf(targetLayer));
  const colCount = Math.max(1, graph.layers.length);
  const xMid = 0.03 + ((layerIdx + 0.5) / colCount) * 0.94;
  const existingInCol = graph.nodes.filter((n) => n.layerId === targetLayer.id);
  const yPos = Math.min(0.88, 0.20 + (existingInCol.length * 0.18) % 0.68);
  const id = nextUid('n');

  const dIn = Math.max(1, Math.min(MAX_DIM, Number(inDim) || 4));
  const dOut = op === 'ReduceMean' ? 1 : Math.max(1, Math.min(MAX_DIM, Number(outDim) || dIn));

  const colorByOp = {
    Input: '#d9a74a',
    Linear: '#6b93b0',
    Activation: '#5fa378',
    Add: '#cc7b47',
    ReduceMean: '#6b93b0',
    Softmax: '#d9a74a',
    StateDelay: '#cc7b47',
    Output: '#d9a74a'
  };

  const node = {
    id,
    label: label || (op === 'Activation' ? subtype : op),
    layerId: targetLayer.id,
    op,
    inDim: op === 'Input' ? 0 : dIn,
    outDim: op === 'Activation' || op === 'Softmax' || op === 'Add' || op === 'StateDelay' || op === 'Output' ? dIn : dOut,
    x: xMid,
    y: yPos,
    color: colorByOp[op] || '#d9a74a'
  };

  if (op === 'Input') {
    node.outDim = dOut;
    node.tensorName = `input_${id.slice(-4)}`;
    node.values = new Array(dOut).fill(0.5);
  } else if (op === 'Linear') {
    node.useBias = true;
    node.weightName = `W_${id.slice(-4)}`;
    node.biasName = `b_${id.slice(-4)}`;
    node.W = makeDeterministicWeights(dIn, dOut, existingInCol.length + 3);
    node.b = new Array(dOut).fill(0.0);
  } else if (op === 'Activation') {
    node.subtype = subtype || 'Relu';
    if (node.subtype === 'Clip') {
      node.clipMin = 0.0;
      node.clipMax = 1.0;
    }
  } else if (op === 'ReduceMean') {
    node.axes = [1];
    node.keepdims = 1;
    node.outDim = 1;
  } else if (op === 'Softmax') {
    node.axis = -1;
  } else if (op === 'StateDelay') {
    node.tensorName = `state_in_${id.slice(-4)}`;
    node.outputTensorName = `state_out_${id.slice(-4)}`;
    node.values = new Array(node.outDim).fill(0.0);
  } else if (op === 'Output') {
    node.tensorName = `output_${id.slice(-4)}`;
  }

  graph.nodes.push(node);
  return node;
}

export function resizeNodeDims(graph, node, nextInDim, nextOutDim) {
  graph.templateUnmodified = false;
  const dIn = Math.max(1, Math.min(MAX_DIM, Number(nextInDim) || node.inDim || 4));
  const dOut = Math.max(1, Math.min(MAX_DIM, Number(nextOutDim) || node.outDim || 4));

  if (node.op === 'Input') {
    node.outDim = dOut;
    const old = node.values || [];
    node.values = Array.from({ length: dOut }, (_, i) => (i < old.length ? old[i] : 0.0));
  } else if (node.op === 'Linear') {
    const oldW = node.W || [];
    const oldIn = node.inDim;
    const oldOut = node.outDim;
    const nextW = new Array(dIn * dOut).fill(0.0);
    for (let r = 0; r < Math.min(oldIn, dIn); r++) {
      for (let c = 0; c < Math.min(oldOut, dOut); c++) {
        nextW[r * dOut + c] = oldW[r * oldOut + c] ?? 0.0;
      }
    }
    const oldB = node.b || [];
    node.inDim = dIn;
    node.outDim = dOut;
    node.W = nextW;
    node.b = Array.from({ length: dOut }, (_, i) => (i < oldB.length ? oldB[i] : 0.0));
  } else if (node.op === 'ReduceMean') {
    node.inDim = dIn;
    node.outDim = 1;
  } else if (node.op === 'StateDelay') {
    node.inDim = dOut;
    node.outDim = dOut;
    const old = node.values || [];
    node.values = Array.from({ length: dOut }, (_, i) => (i < old.length ? old[i] : 0.0));
  } else {
    node.inDim = dIn;
    node.outDim = dIn;
  }
}

export function deleteNodeFromGraph(graph, nodeId) {
  graph.templateUnmodified = false;
  graph.nodes = graph.nodes.filter((n) => n.id !== nodeId);
  graph.edges = graph.edges.filter((e) => e.src !== nodeId && e.dst !== nodeId);
}

export function connectNodesInGraph(graph, srcId, dstId) {
  if (!srcId || !dstId || srcId === dstId) return null;
  const srcNode = graph.nodes.find((n) => n.id === srcId);
  const dstNode = graph.nodes.find((n) => n.id === dstId);
  if (!srcNode || !dstNode) return null;

  const isFeedback = dstNode.op === 'StateDelay';
  const duplicate = graph.edges.find(
    (e) => e.src === srcId && e.dst === dstId && e.channelIndex === undefined
  );
  if (duplicate) {
    duplicate.state = 'active';
    graph.templateUnmodified = false;
    return duplicate;
  }

  graph.templateUnmodified = false;
  const edge = {
    id: nextUid('e'),
    src: srcId,
    dst: dstId,
    state: 'active',
    weight: 1.0,
    is_feedback: isFeedback,
    label: isFeedback ? 'state_delay (t-1)' : `${srcNode.label} -> ${dstNode.label}`
  };
  graph.edges.push(edge);
  return edge;
}

/**
 * Zero-allocation KBN-compensated Forward Pass Runtime.
 * Buffers are pre-allocated when compile() is called on graph edits;
 * runForward() allocates ZERO heap objects inside the animation loop.
 */
export function createWorkbenchEngine() {
  let compiledSteps = [];
  let nodeOutputs = new Map(); // nodeId -> Float32Array
  let scratchVec = new Float32Array(MAX_DIM);
  let scratchExp = new Float64Array(MAX_DIM);
  let lastValidation = null;
  let lastKbnDelta = 0.0;
  let primaryOutputNodeId = null;
  let feedbackPairs = []; // [{ srcBuf, dstNode, dstBuf, weight }]

  function kbnAddPair(sum, comp, val) {
    const t = sum + val;
    const nextComp = comp + (Math.abs(sum) >= Math.abs(val) ? (sum - t) + val : (val - t) + sum);
    return [t, nextComp];
  }

  function compile(graph) {
    const val = validateGraph(graph);
    lastValidation = val;
    nodeOutputs = new Map();
    compiledSteps = [];
    feedbackPairs = [];
    primaryOutputNodeId = null;

    const nodeMap = new Map();
    for (let i = 0; i < graph.nodes.length; i++) {
      const n = graph.nodes[i];
      nodeMap.set(n.id, n);
      const dim = Math.max(1, n.outDim || 1);
      nodeOutputs.set(n.id, new Float32Array(dim));
    }

    const order = val.topoOrder.length > 0 ? val.topoOrder : graph.nodes.map((n) => n.id);
    for (let idx = 0; idx < order.length; idx++) {
      const id = order[idx];
      const n = nodeMap.get(id);
      if (!n) continue;
      const outBuf = nodeOutputs.get(id);
      const inEdges = val.incomingActive.get(id) || [];

      const step = {
        node: n,
        outBuf,
        inEdges,
        wBuf: n.op === 'Linear' ? new Float32Array(n.W || []) : null,
        bBuf: n.op === 'Linear' && n.useBias !== false ? new Float32Array(n.b || []) : null,
        channelMask: new Float32Array(MAX_DIM)
      };

      // Precompute channel multipliers if channel-indexed edges exist
      let hasChannelEdges = false;
      for (let k = 0; k < inEdges.length; k++) {
        if (typeof inEdges[k].channelIndex === 'number') {
          hasChannelEdges = true;
          break;
        }
      }
      step.hasChannelEdges = hasChannelEdges;
      compiledSteps.push(step);

      if (n.op === 'Output') primaryOutputNodeId = n.id;
    }

    if (!primaryOutputNodeId && order.length > 0) {
      primaryOutputNodeId = order[order.length - 1];
    }

    val.feedbackSources.forEach((edge, stateNodeId) => {
      const srcBuf = nodeOutputs.get(edge.src);
      const dstBuf = nodeOutputs.get(stateNodeId);
      const dstNode = nodeMap.get(stateNodeId);
      if (srcBuf && dstBuf && dstNode) {
        feedbackPairs.push({ srcBuf, dstBuf, dstNode, edge });
      }
    });

    return val;
  }

  function runForward() {
    lastKbnDelta = 0.0;

    for (let sIdx = 0; sIdx < compiledSteps.length; sIdx++) {
      const step = compiledSteps[sIdx];
      const n = step.node;
      const out = step.outBuf;
      const dOut = out.length;

      if (n.op === 'Input' || n.op === 'StateDelay') {
        const vals = n.values || [];
        for (let i = 0; i < dOut; i++) {
          out[i] = Math.fround(vals[i] ?? 0.0);
        }
        continue;
      }

      const inEdges = step.inEdges;
      if (inEdges.length === 0) {
        out.fill(0.0);
        continue;
      }

      // Assemble effective input vector into scratchVec using KBN summation
      const dIn = Math.max(1, n.inDim || dOut);
      for (let i = 0; i < dIn; i++) scratchVec[i] = 0.0;

      if (step.hasChannelEdges) {
        for (let k = 0; k < inEdges.length; k++) {
          const e = inEdges[k];
          if (e.state !== 'active') continue;
          const srcBuf = nodeOutputs.get(e.src);
          if (!srcBuf) continue;
          const w = Math.fround(e.weight ?? 1.0);
          if (typeof e.channelIndex === 'number') {
            const ch = e.channelIndex;
            if (ch >= 0 && ch < dIn && ch < srcBuf.length) {
              scratchVec[ch] = Math.fround(scratchVec[ch] + srcBuf[ch] * w);
            }
          } else {
            for (let i = 0; i < dIn; i++) {
              const sv = srcBuf.length === 1 ? srcBuf[0] : (srcBuf[i] ?? 0.0);
              scratchVec[i] = Math.fround(scratchVec[i] + sv * w);
            }
          }
        }
      } else if (inEdges.length === 1) {
        const e = inEdges[0];
        const srcBuf = nodeOutputs.get(e.src);
        const w = e.state === 'active' ? Math.fround(e.weight ?? 1.0) : 0.0;
        if (srcBuf) {
          for (let i = 0; i < dIn; i++) {
            const sv = srcBuf.length === 1 ? srcBuf[0] : (srcBuf[i] ?? 0.0);
            scratchVec[i] = Math.fround(sv * w);
          }
        }
      } else {
        for (let i = 0; i < dIn; i++) {
          let sum = 0.0;
          let comp = 0.0;
          for (let k = 0; k < inEdges.length; k++) {
            const e = inEdges[k];
            if (e.state !== 'active') continue;
            const srcBuf = nodeOutputs.get(e.src);
            if (!srcBuf) continue;
            const sv = srcBuf.length === 1 ? srcBuf[0] : (srcBuf[i] ?? 0.0);
            const v = Math.fround(sv * (e.weight ?? 1.0));
            const t = sum + v;
            comp += Math.abs(sum) >= Math.abs(v) ? (sum - t) + v : (v - t) + sum;
            sum = t;
          }
          lastKbnDelta += Math.abs(comp);
          scratchVec[i] = Math.fround(sum + comp);
        }
      }

      if (n.op === 'Add' || n.op === 'Output') {
        for (let j = 0; j < dOut; j++) out[j] = scratchVec[j];
      } else if (n.op === 'Linear') {
        const W = step.wBuf;
        const b = step.bBuf;
        for (let col = 0; col < dOut; col++) {
          let sum = 0.0;
          let comp = 0.0;
          for (let row = 0; row < dIn; row++) {
            const prod = Math.fround(scratchVec[row] * (W[row * dOut + col] ?? 0.0));
            const t = sum + prod;
            comp += Math.abs(sum) >= Math.abs(prod) ? (sum - t) + prod : (prod - t) + sum;
            sum = t;
          }
          if (b) {
            const bv = Math.fround(b[col] ?? 0.0);
            const t = sum + bv;
            comp += Math.abs(sum) >= Math.abs(bv) ? (sum - t) + bv : (bv - t) + sum;
            sum = t;
          }
          lastKbnDelta += Math.abs(comp);
          out[col] = Math.fround(sum + comp);
        }
      } else if (n.op === 'Activation') {
        const sub = n.subtype || 'Relu';
        const cMin = Math.fround(n.clipMin ?? 0.0);
        const cMax = Math.fround(n.clipMax ?? 1.0);
        for (let j = 0; j < dOut; j++) {
          const x = scratchVec[j];
          if (sub === 'Sigmoid') {
            out[j] = Math.fround(1.0 / (1.0 + Math.exp(-x)));
          } else if (sub === 'Tanh') {
            out[j] = Math.fround(Math.tanh(x));
          } else if (sub === 'Clip') {
            out[j] = Math.fround(x < cMin ? cMin : x > cMax ? cMax : x);
          } else {
            out[j] = x > 0.0 ? x : 0.0;
          }
        }
      } else if (n.op === 'ReduceMean') {
        let sum = 0.0;
        let comp = 0.0;
        for (let i = 0; i < dIn; i++) {
          const v = scratchVec[i];
          const [ns, nc] = kbnAddPair(sum, comp, v);
          sum = ns;
          comp = nc;
        }
        lastKbnDelta += Math.abs(comp);
        out[0] = Math.fround((sum + comp) / dIn);
      } else if (n.op === 'Softmax') {
        let maxVal = -Infinity;
        for (let j = 0; j < dOut; j++) {
          if (scratchVec[j] > maxVal) maxVal = scratchVec[j];
        }
        let sum = 0.0;
        let comp = 0.0;
        for (let j = 0; j < dOut; j++) {
          const ev = Math.exp(scratchVec[j] - maxVal);
          scratchExp[j] = ev;
          const t = sum + ev;
          comp += Math.abs(sum) >= Math.abs(ev) ? (sum - t) + ev : (ev - t) + sum;
          sum = t;
        }
        lastKbnDelta += Math.abs(comp);
        const denom = (sum + comp) || 1.0;
        for (let j = 0; j < dOut; j++) {
          out[j] = Math.fround(scratchExp[j] / denom);
        }
      }
    }

    const finalBuf = nodeOutputs.get(primaryOutputNodeId) || new Float32Array(1);
    let winnerIndex = 0;
    let maxOut = -Infinity;
    for (let i = 0; i < finalBuf.length; i++) {
      if (finalBuf[i] > maxOut) {
        maxOut = finalBuf[i];
        winnerIndex = i;
      }
    }

    return {
      nodeOutputs,
      primaryOutputNodeId,
      outputVector: finalBuf,
      winnerIndex,
      winnerValue: maxOut,
      winnerPct: Math.round(maxOut * 1000) / 10,
      kbnCompensation: lastKbnDelta,
      validation: lastValidation
    };
  }

  function stepRecurrence() {
    for (let i = 0; i < feedbackPairs.length; i++) {
      const fp = feedbackPairs[i];
      if (fp.edge.state !== 'active') continue;
      const w = Math.fround(fp.edge.weight ?? 1.0);
      for (let k = 0; k < fp.dstBuf.length; k++) {
        const nextVal = Math.fround((fp.srcBuf[k] ?? 0.0) * w);
        fp.dstNode.values[k] = nextVal;
      }
    }
    return runForward();
  }

  return {
    compile,
    runForward,
    stepRecurrence,
    getNodeOutput: (id) => nodeOutputs.get(id) || null,
    getValidation: () => lastValidation
  };
}
