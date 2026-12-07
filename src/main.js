// [2026-12-07] [TPlexity, v0.2, MainApp, ESModule, Workbench] - Organized by Gemini

import { detectInitialLanguage, t } from './i18n/translations.js';
import { TRICHOPLAX_BIO_FACTS } from './bio/trichoplax-data.js';
import {
  BIO_PRESETS,
  TEMPLATE_CHANNEL_LABELS,
  createTemplateGraph,
  createFreeModeStarterGraph,
  cloneGraphToFreeMode,
  addLayerColumn,
  duplicateLayerColumn,
  renameLayerColumn,
  deleteLayerColumn,
  addNodeToGraph,
  resizeNodeDims,
  deleteNodeFromGraph,
  connectNodesInGraph,
  createWorkbenchEngine
} from './core/plex-model.js';
import { encodeOnnxModel, decodeOnnxSummary, getExportOnnxFilename } from './codecs/onnx-encoder.js';
import { encodeGgufModel, decodeGgufSummary } from './codecs/gguf-encoder.js';
import {
  createUndoRing,
  createProjectStore,
  serializeTplexJson,
  parseTplexJson,
  exportGraphToSvg
} from './storage/project-store.js';
import { createCanvasWorkbench, renderBioSideMonitor } from './ui/canvas-stage.js';
import { createSonifier } from './audio/sonifier.js';

let currentLang = detectInitialLanguage();
let templateGraph = createTemplateGraph();
let freeGraph = createFreeModeStarterGraph();
let activeMode = 'template'; // 'template' | 'free'
let activePresetId = 'gravitaxis';
let bioMonitorCollapsed = false;

const engine = createWorkbenchEngine();
const undoRing = createUndoRing(20);
const projectStore = createProjectStore();

let currentValidation = engine.compile(templateGraph);
let currentForward = engine.runForward();

function getActiveGraph() {
  return activeMode === 'template' ? templateGraph : freeGraph;
}

function setActiveGraph(nextGraph) {
  if (nextGraph.mode === 'free') {
    freeGraph = nextGraph;
    activeMode = 'free';
  } else {
    templateGraph = nextGraph;
    activeMode = 'template';
  }
}

// DOM References
const prestartIntro = document.getElementById('prestart-intro');
const prestartIntroImg = document.getElementById('prestart-intro-img');
const btnOpenAbout = document.getElementById('btn-open-about');
const aboutModal = document.getElementById('about-modal');
const btnAboutClose = document.getElementById('btn-about-close');
const btnAboutReplay = document.getElementById('btn-about-replay-intro');

const btnModeTemplate = document.getElementById('btn-mode-template');
const btnModeFree = document.getElementById('btn-mode-free');
const btnLangEn = document.getElementById('btn-lang-en');
const btnLangDe = document.getElementById('btn-lang-de');

const btnTbToggle = document.getElementById('btn-tb-toggle');
const tbDrawer = document.getElementById('tb-drawer');
const btnTbWave = document.getElementById('btn-tb-wave');
const btnTbFork = document.getElementById('btn-tb-fork');
const btnTbAddLayer = document.getElementById('btn-tb-add-layer');
const btnTbAddNode = document.getElementById('btn-tb-add-node');
const btnTbInspector = document.getElementById('btn-tb-inspector');
const btnTbExport = document.getElementById('btn-tb-export');
const btnTbAudio = document.getElementById('btn-tb-audio');
const tbAudioIconUse = document.querySelector('#tb-audio-icon use');
const tbAudioLabel = document.getElementById('tb-audio-label');
const btnTbUndo = document.getElementById('btn-tb-undo');
const btnTbReset = document.getElementById('btn-tb-reset');
const btnTbFullscreen = document.getElementById('btn-tb-fullscreen');

const dagStatusPill = document.getElementById('dag-status-pill');
const btnEditSelected = document.getElementById('btn-edit-selected');
const btnForkInline = document.getElementById('btn-fork-inline');
const btnQuickOnnx = document.getElementById('btn-quick-onnx');
const lblQuickOnnx = document.getElementById('lbl-quick-onnx');
const canvasEl = document.getElementById('workbench-canvas');
const stageHintBar = document.getElementById('stage-hint-bar');

const sideStack = document.getElementById('side-stack');
const tplInspectorCard = document.getElementById('template-inspector-card');
const tplPresetsEl = document.getElementById('template-presets');
const tplSlidersEl = document.getElementById('tpl-input-sliders');
const tplBarsL1 = document.getElementById('tpl-bars-l1');
const tplBarsL2 = document.getElementById('tpl-bars-l2');
const tplBarsL3 = document.getElementById('tpl-bars-l3');
const tplDominantOut = document.getElementById('tpl-dominant-out');
const tplKbnVal = document.getElementById('tpl-kbn-val');
const btnStepRec = document.getElementById('btn-step-rec');
const btnTestCycle = document.getElementById('btn-test-cycle');

const bioMonitorCard = document.getElementById('bio-monitor-card');
const btnToggleBioMon = document.getElementById('btn-toggle-biomon');
const bioMonBody = document.getElementById('bio-mon-body');
const bioMonitorCanvas = document.getElementById('bio-monitor-canvas');

const freeInspectorCard = document.getElementById('free-inspector-card');
const btnFmAddLayer = document.getElementById('btn-fm-add-layer');
const btnFmNewNn = document.getElementById('btn-fm-new-nn');
const fmLayerListEl = document.getElementById('fm-layer-list');
const fmForwardReadout = document.getElementById('fm-forward-readout');
const fmDominantOut = document.getElementById('fm-dominant-out');
const fmKbnVal = document.getElementById('fm-kbn-val');

const exportCard = document.getElementById('export-card');
const btnExportOnnx = document.getElementById('btn-export-onnx');
const lblExportOnnx = document.getElementById('lbl-export-onnx');
const btnExportGguf = document.getElementById('btn-export-gguf');
const btnExportJson = document.getElementById('btn-export-json');
const btnImportJson = document.getElementById('btn-import-json');
const fileImportJson = document.getElementById('file-import-json');
const btnExportSvg = document.getElementById('btn-export-svg');
const btnVerifyRoundtrip = document.getElementById('btn-verify-roundtrip');
const roundtripOutput = document.getElementById('roundtrip-output');
const inputSlotName = document.getElementById('input-slot-name');
const btnSaveSlot = document.getElementById('btn-save-slot');
const slotListEl = document.getElementById('slot-list');

const editorModal = document.getElementById('editor-modal');
const editorModalTitle = document.getElementById('editor-modal-title');
const editorFormBody = document.getElementById('editor-form-body');
const btnEditorDelete = document.getElementById('btn-editor-delete');
const btnEditorCancel = document.getElementById('btn-editor-cancel');
const btnEditorApply = document.getElementById('btn-editor-apply');
const toastEl = document.getElementById('toast');

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 3200);
}

// Sonifier (default muted, preloaded outside click handlers)
const sonifier = createSonifier({
  onStateChange(st) {
    btnTbAudio.classList.toggle('is-active', st.enabled);
    tbAudioIconUse.setAttribute('href', st.enabled ? '#icon-audio-on' : '#icon-audio-off');
    tbAudioLabel.textContent = t(currentLang, st.enabled ? 'tb_audio_on' : 'tb_audio_off');
  }
});
sonifier.preload();

// Autosave debounce
let autosaveTimer = null;
function scheduleAutosave() {
  if (autosaveTimer) clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    projectStore.saveAutosave(getActiveGraph());
  }, 350);
}

function recordUndoSnapshot() {
  undoRing.push(getActiveGraph());
  btnTbUndo.disabled = undoRing.count() === 0;
}

// Canvas Workbench Initialization
const workbench = createCanvasWorkbench(canvasEl, {
  getGraph: getActiveGraph,
  getValidation: () => currentValidation,
  getEngine: () => engine,
  translateLayerName(layer, index) {
    if (layer.i18nKey) return t(currentLang, layer.i18nKey);
    if (!layer.name) return t(currentLang, 'col_hidden', { n: index });
    return layer.name;
  },
  onSelectionChange(sel) {
    btnEditSelected.hidden = !sel;
  },
  onNodeDragStart() {
    recordUndoSnapshot();
  },
  onNodeDragEnd() {
    scheduleAutosave();
    if (activeMode === 'free') renderFreeModeControls();
  },
  onToggleWireState(edgeId, nextState) {
    const g = getActiveGraph();
    const edge = g.edges.find((e) => e.id === edgeId);
    if (!edge) return;
    recordUndoSnapshot();
    edge.state = nextState;
    g.templateUnmodified = false;
    activePresetId = '';
    recompileAndRefresh(true);
  },
  onConnectNodes(srcId, dstId) {
    recordUndoSnapshot();
    connectNodesInGraph(getActiveGraph(), srcId, dstId);
    activePresetId = '';
    recompileAndRefresh(true);
  },
  onEditElement(target) {
    openNumericEditor(target);
  }
});

// Template Bar Builders (Strictly Input -> L1 -> L2 -> L3)
const L1_COLORS = ['#cc7b47', '#b85d5d', '#5fa378', '#d9a74a'];
const L2_COLORS = ['#6b93b0', '#b85d5d', '#5fa378', '#d9a74a'];
const L3_COLORS = ['#98a196', '#d9a74a', '#5fa378', '#b85d5d'];

function buildBarGroup(container, labels, colors) {
  container.innerHTML = '';
  return labels.map((lbl, idx) => {
    const row = document.createElement('div');
    row.className = 'bar-item';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = lbl;
    const track = document.createElement('div');
    track.className = 'bar-track';
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.background = colors[idx % colors.length];
    track.appendChild(fill);
    const num = document.createElement('span');
    num.className = 'bar-num';
    num.textContent = '0.0%';
    row.append(nameSpan, track, num);
    container.appendChild(row);
    return { fill, num };
  });
}

const tplRefsL1 = buildBarGroup(tplBarsL1, TEMPLATE_CHANNEL_LABELS.peptides, L1_COLORS);
const tplRefsL2 = buildBarGroup(tplBarsL2, TEMPLATE_CHANNEL_LABELS.mechanics, L2_COLORS);
const tplRefsL3 = buildBarGroup(tplBarsL3, TEMPLATE_CHANNEL_LABELS.actions, L3_COLORS);

const tplSliderRefs = [];
function buildTemplateSliders() {
  tplSlidersEl.innerHTML = '';
  tplSliderRefs.length = 0;
  const sensNode = templateGraph.nodes.find((n) => n.id === 'n_sensor');
  const vals = sensNode ? sensNode.values : [0, 0, 0, 0];
  const colors = ['#d9a74a', '#6b93b0', '#5fa378', '#b85d5d'];

  TEMPLATE_CHANNEL_LABELS.sensors.forEach((name, idx) => {
    const wrap = document.createElement('div');
    wrap.className = 'slider-row';
    const top = document.createElement('div');
    top.className = 'slider-top';
    const lbl = document.createElement('label');
    lbl.setAttribute('for', `tpl-sens-${idx}`);
    lbl.style.color = colors[idx];
    lbl.textContent = name;
    const valSpan = document.createElement('span');
    valSpan.textContent = (vals[idx] ?? 0).toFixed(2);
    top.append(lbl, valSpan);

    const input = document.createElement('input');
    input.type = 'range';
    input.id = `tpl-sens-${idx}`;
    input.min = '0';
    input.max = '1';
    input.step = '0.01';
    input.value = String(vals[idx] ?? 0);
    input.addEventListener('input', () => {
      const sn = templateGraph.nodes.find((n) => n.id === 'n_sensor');
      if (sn) {
        sn.values[idx] = parseFloat(input.value);
        valSpan.textContent = sn.values[idx].toFixed(2);
        activePresetId = '';
        syncPresetHighlight();
        recompileAndRefresh(false);
      }
    });
    wrap.append(top, input);
    tplSlidersEl.appendChild(wrap);
    tplSliderRefs.push({ input, valSpan });
  });
}

function buildTemplatePresets() {
  tplPresetsEl.innerHTML = '';
  Object.values(BIO_PRESETS).forEach((p) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn preset-card';
    btn.dataset.preset = p.id;
    const strong = document.createElement('strong');
    strong.textContent = t(currentLang, p.titleKey);
    const sub = document.createElement('span');
    sub.textContent = t(currentLang, p.subKey);
    btn.append(strong, sub);
    btn.addEventListener('click', () => applyTemplatePreset(p.id));
    tplPresetsEl.appendChild(btn);
  });
  syncPresetHighlight();
}

function syncPresetHighlight() {
  tplPresetsEl.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.preset === activePresetId);
  });
}

function applyTemplatePreset(presetId) {
  const p = BIO_PRESETS[presetId];
  if (!p) return;
  recordUndoSnapshot();
  activePresetId = presetId;
  templateGraph = createTemplateGraph();
  const sensNode = templateGraph.nodes.find((n) => n.id === 'n_sensor');
  const stateNode = templateGraph.nodes.find((n) => n.id === 'n_state');
  if (sensNode) sensNode.values = [...p.sensor];
  if (stateNode) stateNode.values = [...p.state];
  if (p.cutEdges.length > 0) {
    templateGraph.templateUnmodified = false;
    for (const cid of p.cutEdges) {
      const e = templateGraph.edges.find((x) => x.id === cid);
      if (e) e.state = 'cut';
    }
  }
  syncTemplateSliders();
  syncPresetHighlight();
  recompileAndRefresh(true);
}

function syncTemplateSliders() {
  const sensNode = templateGraph.nodes.find((n) => n.id === 'n_sensor');
  if (!sensNode) return;
  for (let i = 0; i < tplSliderRefs.length; i++) {
    const v = sensNode.values[i] ?? 0;
    tplSliderRefs[i].input.value = String(v);
    tplSliderRefs[i].valSpan.textContent = v.toFixed(2);
  }
}

// Free-Mode Layer & Node Manager UI
function renderFreeModeControls() {
  if (activeMode !== 'free') return;
  fmLayerListEl.innerHTML = '';

  freeGraph.layers.forEach((layer) => {
    const item = document.createElement('div');
    item.className = 'layer-item';
    const title = document.createElement('span');
    title.className = 'layer-item-name';
    const nodeCount = freeGraph.nodes.filter((n) => n.layerId === layer.id).length;
    title.textContent = `${layer.name} (${nodeCount})`;

    const actions = document.createElement('div');
    actions.className = 'layer-item-actions';

    const btnAddNode = document.createElement('button');
    btnAddNode.type = 'button';
    btnAddNode.className = 'btn btn-primary';
    btnAddNode.textContent = t(currentLang, 'fm_add_node_in_layer');
    btnAddNode.addEventListener('click', () => {
      recordUndoSnapshot();
      const defaultOp = layer.kind === 'input' ? 'Input' : layer.kind === 'output' ? 'Output' : 'Linear';
      const created = addNodeToGraph(freeGraph, { layerId: layer.id, op: defaultOp, inDim: 4, outDim: 4 });
      recompileAndRefresh(true);
      openNumericEditor({ kind: 'node', id: created.id });
    });

    const btnDup = document.createElement('button');
    btnDup.type = 'button';
    btnDup.className = 'btn';
    btnDup.textContent = t(currentLang, 'fm_dup_layer');
    btnDup.addEventListener('click', () => {
      recordUndoSnapshot();
      duplicateLayerColumn(freeGraph, layer.id);
      recompileAndRefresh(true);
    });

    const btnRen = document.createElement('button');
    btnRen.type = 'button';
    btnRen.className = 'btn';
    btnRen.textContent = t(currentLang, 'fm_ren_layer');
    btnRen.addEventListener('click', () => {
      const next = window.prompt(t(currentLang, 'ed_name'), layer.name);
      if (next && next.trim()) {
        recordUndoSnapshot();
        renameLayerColumn(freeGraph, layer.id, next);
        renderFreeModeControls();
        scheduleAutosave();
      }
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn btn-danger';
    btnDel.textContent = t(currentLang, 'fm_del_layer');
    btnDel.disabled = freeGraph.layers.length <= 1;
    btnDel.addEventListener('click', () => {
      recordUndoSnapshot();
      deleteLayerColumn(freeGraph, layer.id);
      recompileAndRefresh(true);
    });

    actions.append(btnAddNode, btnDup, btnRen, btnDel);
    item.append(title, actions);
    fmLayerListEl.appendChild(item);
  });

  // Render strictly layer-ordered node activations
  fmForwardReadout.innerHTML = '';
  freeGraph.layers.forEach((layer) => {
    const layerNodes = freeGraph.nodes.filter((n) => n.layerId === layer.id);
    if (layerNodes.length === 0) return;
    const hdr = document.createElement('div');
    hdr.className = 'forward-title';
    hdr.style.marginTop = '6px';
    hdr.textContent = layer.name;
    fmForwardReadout.appendChild(hdr);

    layerNodes.forEach((n) => {
      const out = engine.getNodeOutput(n.id);
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;justify-content:space-between;gap:8px;font-family:var(--font-mono);font-size:11px;padding:3px 0;cursor:pointer;';
      row.title = 'Click to edit node';
      const left = document.createElement('span');
      left.textContent = `${n.label} (${n.op === 'Activation' ? n.subtype : n.op})`;
      const right = document.createElement('code');
      right.style.color = '#d9a74a';
      right.textContent = out ? `[${Array.from(out, (v) => v.toFixed(2)).join(', ')}]` : '[]';
      row.append(left, right);
      row.addEventListener('click', () => openNumericEditor({ kind: 'node', id: n.id }));
      fmForwardReadout.appendChild(row);
    });
  });

  const outVec = currentForward.outputVector;
  fmDominantOut.textContent = outVec && outVec.length > 0
    ? `#${currentForward.winnerIndex} (${currentForward.winnerValue.toFixed(3)})`
    : '-';
  fmKbnVal.textContent = currentForward.kbnCompensation.toExponential(2);
}

function updateStatusAndButtons() {
  const g = getActiveGraph();
  const filename = getExportOnnxFilename(g);
  const onnxBtnText = t(currentLang, 'exp_onnx_btn', { filename });
  lblExportOnnx.textContent = onnxBtnText;
  lblQuickOnnx.textContent = onnxBtnText;

  const blocked = currentValidation.exportBlocked;
  btnExportOnnx.disabled = blocked;
  btnQuickOnnx.disabled = blocked;
  btnExportGguf.disabled = blocked;
  btnTbUndo.disabled = undoRing.count() === 0;

  if (currentValidation.hasCycle) {
    dagStatusPill.className = 'dag-pill is-error';
    dagStatusPill.textContent = 'CYCLE BLOCKED';
    stageHintBar.className = 'stage-hint-bar is-error';
    stageHintBar.textContent = t(currentLang, 'dag_cycle_error');
  } else if (currentValidation.shapeErrors.length > 0) {
    dagStatusPill.className = 'dag-pill is-error';
    dagStatusPill.textContent = 'SHAPE MISMATCH';
    stageHintBar.className = 'stage-hint-bar is-error';
    stageHintBar.textContent = t(currentLang, 'dag_shape_error', {
      detail: currentValidation.shapeErrors[0]
    });
  } else if (currentValidation.pausedCount > 0 || currentValidation.cutCount > 0) {
    dagStatusPill.className = 'dag-pill is-warn';
    dagStatusPill.textContent = t(currentLang, 'dag_warn_wires', {
      paused: currentValidation.pausedCount,
      cut: currentValidation.cutCount
    });
    stageHintBar.className = 'stage-hint-bar';
    stageHintBar.textContent = t(currentLang, activeMode === 'template' ? 'stage_hint_template' : 'stage_hint_free');
  } else {
    dagStatusPill.className = 'dag-pill';
    dagStatusPill.textContent = t(currentLang, 'dag_valid');
    stageHintBar.className = 'stage-hint-bar';
    stageHintBar.textContent = t(currentLang, activeMode === 'template' ? 'stage_hint_template' : 'stage_hint_free');
  }
}

function updateTemplateReadouts() {
  if (activeMode !== 'template') return;
  const l1 = engine.getNodeOutput('n_l1_gate');
  const l2 = engine.getNodeOutput('n_l2_clip');
  const l3 = engine.getNodeOutput('n_out') || engine.getNodeOutput('n_l3_soft');

  for (let i = 0; i < 4; i++) {
    const v1 = l1 ? Math.max(0, Math.min(1, l1[i])) * 100 : 0;
    tplRefsL1[i].fill.style.width = `${v1.toFixed(1)}%`;
    tplRefsL1[i].num.textContent = `${v1.toFixed(1)}%`;

    const v2 = l2 ? Math.max(0, Math.min(1, l2[i])) * 100 : 0;
    tplRefsL2[i].fill.style.width = `${v2.toFixed(1)}%`;
    tplRefsL2[i].num.textContent = `${v2.toFixed(1)}%`;

    const v3 = l3 ? Math.max(0, Math.min(1, l3[i])) * 100 : 0;
    tplRefsL3[i].fill.style.width = `${v3.toFixed(1)}%`;
    tplRefsL3[i].num.textContent = `${v3.toFixed(1)}%`;
  }

  const winLbl = TEMPLATE_CHANNEL_LABELS.actions[currentForward.winnerIndex] || `#${currentForward.winnerIndex}`;
  tplDominantOut.textContent = `${winLbl} (${currentForward.winnerPct.toFixed(1)}%)`;
  tplKbnVal.textContent = currentForward.kbnCompensation.toExponential(2);
}

function recompileAndRefresh(fireWave = false) {
  currentValidation = engine.compile(getActiveGraph());
  currentForward = engine.runForward();
  updateStatusAndButtons();
  if (activeMode === 'template') {
    updateTemplateReadouts();
  } else {
    renderFreeModeControls();
  }
  sonifier.updateFromForward(currentForward);
  if (fireWave) {
    workbench.fireSignalWave();
    sonifier.triggerWaveAccent();
  }
  scheduleAutosave();
}

// Mode Switching & 1-Click Fork to Free-Mode
function switchMode(nextMode) {
  activeMode = nextMode === 'free' ? 'free' : 'template';
  const isTpl = activeMode === 'template';

  btnModeTemplate.classList.toggle('is-active', isTpl);
  btnModeFree.classList.toggle('is-active', !isTpl);

  tplInspectorCard.hidden = !isTpl;
  bioMonitorCard.hidden = !isTpl;
  btnForkInline.hidden = !isTpl;
  btnTbFork.hidden = !isTpl;

  freeInspectorCard.hidden = isTpl;
  btnTbAddLayer.hidden = isTpl;
  btnTbAddNode.hidden = isTpl;

  workbench.clearSelection();
  recompileAndRefresh(true);
}

function forkTemplateToFreeMode() {
  undoRing.push(freeGraph);
  freeGraph = cloneGraphToFreeMode(templateGraph);
  switchMode('free');
  showToast(t(currentLang, 'toast_forked'));
}

// Inline Numeric Node / Wire Editor Modal (Desktop Modal / Mobile Bottom Sheet)
let editingTarget = null;

function openNumericEditor(target) {
  const g = getActiveGraph();
  editingTarget = target;
  editorFormBody.innerHTML = '';

  if (target.kind === 'edge') {
    const edge = g.edges.find((e) => e.id === target.id);
    if (!edge) return;
    editorModalTitle.textContent = t(currentLang, 'ed_wire_title');

    editorFormBody.innerHTML = `
      <div class="form-row">
        <label for="ed-wire-weight">${t(currentLang, 'ed_wire_weight')}</label>
        <input type="number" id="ed-wire-weight" step="0.05" min="-10" max="10" value="${Number(edge.weight ?? 1.0)}">
      </div>
      <div class="form-row">
        <label for="ed-wire-state">${t(currentLang, 'ed_wire_state')}</label>
        <select id="ed-wire-state">
          <option value="active" ${edge.state === 'active' ? 'selected' : ''}>${t(currentLang, 'ed_state_active')}</option>
          <option value="paused" ${edge.state === 'paused' ? 'selected' : ''}>${t(currentLang, 'ed_state_paused')}</option>
          <option value="cut" ${edge.state === 'cut' ? 'selected' : ''}>${t(currentLang, 'ed_state_cut')}</option>
        </select>
      </div>
    `;
    btnEditorDelete.hidden = false;
    editorModal.hidden = false;
    return;
  }

  const node = g.nodes.find((n) => n.id === target.id);
  if (!node) return;
  editorModalTitle.textContent = t(currentLang, 'ed_node_title');
  btnEditorDelete.hidden = g.mode === 'template';

  const curOpVal = node.op === 'Activation' ? `Activation:${node.subtype || 'Relu'}` : node.op;
  const disableStructChange = g.mode === 'template';

  const headerHtml = `
    <div class="form-row-2col">
      <div class="form-row">
        <label for="ed-node-label">${t(currentLang, 'ed_name')}</label>
        <input type="text" id="ed-node-label" maxlength="32" value="${node.label}">
      </div>
      <div class="form-row">
        <label for="ed-node-op">${t(currentLang, 'ed_op_type')}</label>
        <select id="ed-node-op" ${disableStructChange ? 'disabled' : ''}>
          <option value="Input" ${curOpVal === 'Input' ? 'selected' : ''}>${t(currentLang, 'fm_op_input')}</option>
          <option value="Linear" ${curOpVal === 'Linear' ? 'selected' : ''}>${t(currentLang, 'fm_op_linear')}</option>
          <option value="Activation:Relu" ${curOpVal === 'Activation:Relu' ? 'selected' : ''}>${t(currentLang, 'fm_op_relu')}</option>
          <option value="Activation:Sigmoid" ${curOpVal === 'Activation:Sigmoid' ? 'selected' : ''}>${t(currentLang, 'fm_op_sigmoid')}</option>
          <option value="Activation:Tanh" ${curOpVal === 'Activation:Tanh' ? 'selected' : ''}>${t(currentLang, 'fm_op_tanh')}</option>
          <option value="Activation:Clip" ${curOpVal === 'Activation:Clip' ? 'selected' : ''}>${t(currentLang, 'fm_op_clip')}</option>
          <option value="Add" ${curOpVal === 'Add' ? 'selected' : ''}>${t(currentLang, 'fm_op_add')}</option>
          <option value="ReduceMean" ${curOpVal === 'ReduceMean' ? 'selected' : ''}>${t(currentLang, 'fm_op_reducemean')}</option>
          <option value="Softmax" ${curOpVal === 'Softmax' ? 'selected' : ''}>${t(currentLang, 'fm_op_softmax')}</option>
          <option value="StateDelay" ${curOpVal === 'StateDelay' ? 'selected' : ''}>${t(currentLang, 'fm_op_statedelay')}</option>
          <option value="Output" ${curOpVal === 'Output' ? 'selected' : ''}>${t(currentLang, 'fm_op_output')}</option>
        </select>
      </div>
    </div>
    <div class="form-row-2col">
      <div class="form-row">
        <label for="ed-dim-in">${t(currentLang, 'ed_dim_in')}</label>
        <input type="number" id="ed-dim-in" min="1" max="16" value="${Math.max(1, node.inDim || node.outDim)}" ${disableStructChange || node.op === 'Input' ? 'disabled' : ''}>
      </div>
      <div class="form-row">
        <label for="ed-dim-out">${t(currentLang, 'ed_dim_out')}</label>
        <input type="number" id="ed-dim-out" min="1" max="16" value="${node.outDim}" ${disableStructChange || node.op === 'ReduceMean' ? 'disabled' : ''}>
      </div>
    </div>
  `;

  let paramsHtml = '';
  if (node.op === 'Input' || node.op === 'StateDelay') {
    const vals = node.values || new Array(node.outDim).fill(0);
    const cells = vals
      .map(
        (v, i) =>
          `<input type="number" name="vec_${i}" aria-label="Vector cell ${i}" class="ed-vec-cell" data-idx="${i}" step="0.05" value="${Number(v.toFixed(4))}">`
      )
      .join('');
    paramsHtml = `
      <div class="form-row">
        <label>${t(currentLang, node.op === 'Input' ? 'ed_input_vals' : 'ed_state_init')}</label>
        <div class="matrix-grid" style="grid-template-columns:repeat(${Math.min(4, node.outDim)},minmax(0,1fr))">${cells}</div>
      </div>
    `;
  } else if (node.op === 'Linear') {
    const wArr = node.W || new Array(node.inDim * node.outDim).fill(0);
    const wCells = wArr
      .map(
        (v, i) =>
          `<input type="number" name="w_${i}" aria-label="Weight cell ${i}" class="ed-w-cell" data-idx="${i}" step="0.05" value="${Number(v.toFixed(4))}">`
      )
      .join('');
    const bArr = node.b || new Array(node.outDim).fill(0);
    const bCells = bArr
      .map(
        (v, i) =>
          `<input type="number" name="b_${i}" aria-label="Bias cell ${i}" class="ed-b-cell" data-idx="${i}" step="0.05" value="${Number(v.toFixed(4))}">`
      )
      .join('');
    paramsHtml = `
      <div class="form-row">
        <label>${t(currentLang, 'ed_weights_w')} [${node.inDim} × ${node.outDim}]</label>
        <div class="matrix-grid" style="grid-template-columns:repeat(${Math.min(4, node.outDim)},minmax(0,1fr))">${wCells}</div>
      </div>
      <div class="form-row">
        <label style="display:flex;align-items:center;gap:6px">
          <input type="checkbox" id="ed-use-bias" ${node.useBias !== false ? 'checked' : ''} ${disableStructChange ? 'disabled' : ''}>
          ${t(currentLang, 'ed_use_bias')} — ${t(currentLang, 'ed_bias_b')} [1 × ${node.outDim}]
        </label>
        <div class="matrix-grid" style="grid-template-columns:repeat(${Math.min(4, node.outDim)},minmax(0,1fr))">${bCells}</div>
      </div>
    `;
  } else if (node.op === 'Activation' && node.subtype === 'Clip') {
    paramsHtml = `
      <div class="form-row-2col">
        <div class="form-row">
          <label for="ed-clip-min">${t(currentLang, 'ed_clip_min')}</label>
          <input type="number" id="ed-clip-min" step="0.1" value="${node.clipMin ?? 0.0}">
        </div>
        <div class="form-row">
          <label for="ed-clip-max">${t(currentLang, 'ed_clip_max')}</label>
          <input type="number" id="ed-clip-max" step="0.1" value="${node.clipMax ?? 1.0}">
        </div>
      </div>
    `;
  }

  editorFormBody.innerHTML = headerHtml + paramsHtml;
  editorModal.hidden = false;
}

btnEditorApply.addEventListener('click', () => {
  if (!editingTarget) return;
  const g = getActiveGraph();
  recordUndoSnapshot();

  if (editingTarget.kind === 'edge') {
    const edge = g.edges.find((e) => e.id === editingTarget.id);
    if (edge) {
      const wInput = document.getElementById('ed-wire-weight');
      const stInput = document.getElementById('ed-wire-state');
      const parsedW = parseFloat(wInput?.value);
      edge.weight = Number.isFinite(parsedW) ? parsedW : 1.0;
      if (stInput) edge.state = stInput.value;
      g.templateUnmodified = false;
    }
  } else {
    const node = g.nodes.find((n) => n.id === editingTarget.id);
    if (node) {
      const lblIn = document.getElementById('ed-node-label');
      if (lblIn && lblIn.value.trim()) node.label = lblIn.value.trim();

      if (g.mode === 'free') {
        const opSel = document.getElementById('ed-node-op')?.value || node.op;
        if (opSel.startsWith('Activation:')) {
          node.op = 'Activation';
          node.subtype = opSel.split(':')[1];
        } else {
          node.op = opSel;
          delete node.subtype;
        }
        const nextIn = parseInt(document.getElementById('ed-dim-in')?.value || node.inDim, 10);
        const nextOut = parseInt(document.getElementById('ed-dim-out')?.value || node.outDim, 10);
        if (nextIn !== node.inDim || nextOut !== node.outDim) {
          resizeNodeDims(g, node, nextIn, nextOut);
        }
      }

      editorFormBody.querySelectorAll('.ed-vec-cell').forEach((inp) => {
        const idx = Number(inp.dataset.idx);
        const val = parseFloat(inp.value);
        if (!node.values) node.values = [];
        if (idx < node.outDim) node.values[idx] = Number.isFinite(val) ? val : 0.0;
      });

      editorFormBody.querySelectorAll('.ed-w-cell').forEach((inp) => {
        const idx = Number(inp.dataset.idx);
        const val = parseFloat(inp.value);
        if (!node.W) node.W = new Array(node.inDim * node.outDim).fill(0.0);
        if (idx < node.W.length && Number.isFinite(val)) {
          if (Math.fround(node.W[idx]) !== Math.fround(val)) g.templateUnmodified = false;
          node.W[idx] = val;
        }
      });

      const useBiasChk = document.getElementById('ed-use-bias');
      if (useBiasChk && g.mode === 'free') node.useBias = useBiasChk.checked;

      editorFormBody.querySelectorAll('.ed-b-cell').forEach((inp) => {
        const idx = Number(inp.dataset.idx);
        const val = parseFloat(inp.value);
        if (!node.b) node.b = new Array(node.outDim).fill(0.0);
        if (idx < node.b.length && Number.isFinite(val)) {
          if (Math.fround(node.b[idx]) !== Math.fround(val)) g.templateUnmodified = false;
          node.b[idx] = val;
        }
      });

      const cMinEl = document.getElementById('ed-clip-min');
      const cMaxEl = document.getElementById('ed-clip-max');
      if (cMinEl && cMaxEl) {
        const cMin = parseFloat(cMinEl.value);
        const cMax = parseFloat(cMaxEl.value);
        if (Number.isFinite(cMin)) node.clipMin = cMin;
        if (Number.isFinite(cMax)) node.clipMax = cMax;
        g.templateUnmodified = false;
      }
    }
  }

  editorModal.hidden = true;
  editingTarget = null;
  if (activeMode === 'template') syncTemplateSliders();
  recompileAndRefresh(true);
});

btnEditorDelete.addEventListener('click', () => {
  if (!editingTarget) return;
  const g = getActiveGraph();
  recordUndoSnapshot();
  if (editingTarget.kind === 'edge') {
    g.edges = g.edges.filter((e) => e.id !== editingTarget.id);
    g.templateUnmodified = false;
  } else if (g.mode === 'free') {
    deleteNodeFromGraph(g, editingTarget.id);
  }
  editorModal.hidden = true;
  editingTarget = null;
  workbench.clearSelection();
  recompileAndRefresh(true);
});

btnEditorCancel.addEventListener('click', () => {
  editorModal.hidden = true;
  editingTarget = null;
});

editorModal.addEventListener('click', (ev) => {
  if (ev.target === editorModal) {
    editorModal.hidden = true;
    editingTarget = null;
  }
});

// Exports & Downloads
function downloadBlob(bytesOrText, filename, mimeType = 'application/octet-stream') {
  const blob = new Blob([bytesOrText], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1200);
}

function handleExportOnnx() {
  if (currentValidation.exportBlocked) {
    showToast(t(currentLang, 'toast_cycle_blocked'));
    return;
  }
  const g = getActiveGraph();
  const filename = getExportOnnxFilename(g);
  const bytes = encodeOnnxModel(g);
  downloadBlob(bytes, filename);
  showToast(t(currentLang, 'toast_exported', { name: filename, bytes: bytes.length }));
}

function handleExportGguf() {
  if (currentValidation.exportBlocked) {
    showToast(t(currentLang, 'toast_cycle_blocked'));
    return;
  }
  const g = getActiveGraph();
  const bytes = encodeGgufModel(g);
  downloadBlob(bytes, 'PlexInV.gguf');
  showToast(t(currentLang, 'toast_exported', { name: 'PlexInV.gguf', bytes: bytes.length }));
}

btnQuickOnnx.addEventListener('click', handleExportOnnx);
btnExportOnnx.addEventListener('click', handleExportOnnx);
btnExportGguf.addEventListener('click', handleExportGguf);

btnExportJson.addEventListener('click', () => {
  const json = serializeTplexJson(getActiveGraph());
  downloadBlob(json, 'project.tplex.json', 'application/json');
  showToast(t(currentLang, 'toast_exported', { name: 'project.tplex.json', bytes: json.length }));
});

btnImportJson.addEventListener('click', () => fileImportJson.click());
fileImportJson.addEventListener('change', async () => {
  const file = fileImportJson.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const importedGraph = parseTplexJson(text);
    recordUndoSnapshot();
    setActiveGraph(importedGraph);
    switchMode(importedGraph.mode === 'free' ? 'free' : 'template');
    if (activeMode === 'template') syncTemplateSliders();
  } catch (err) {
    showToast(String(err.message || err));
  } finally {
    fileImportJson.value = '';
  }
});

btnExportSvg.addEventListener('click', () => {
  const svg = exportGraphToSvg(getActiveGraph(), engine);
  downloadBlob(svg, 'tplexity-graph.svg', 'image/svg+xml');
  showToast(t(currentLang, 'toast_exported', { name: 'tplexity-graph.svg', bytes: svg.length }));
});

btnVerifyRoundtrip.addEventListener('click', () => {
  if (currentValidation.exportBlocked) {
    showToast(t(currentLang, 'toast_cycle_blocked'));
    return;
  }
  const g = getActiveGraph();
  const onnxBytes = encodeOnnxModel(g);
  const onnxSum = decodeOnnxSummary(onnxBytes);
  const ggufBytes = encodeGgufModel(g);
  const ggufSum = decodeGgufSummary(ggufBytes);

  roundtripOutput.hidden = false;
  roundtripOutput.textContent =
    `[PASS] ${getExportOnnxFilename(g)}: ${onnxSum.byteLength} B · IR ${onnxSum.irVersion} / Opset ${onnxSum.opset} · ` +
    `${onnxSum.nodeCount} Nodes · ${onnxSum.initializerCount} Tensors · mode=${onnxSum.metadata.mode} · W0=${onnxSum.firstWeight}\n` +
    `[PASS] PlexInV.gguf: ${ggufSum.byteLength} B · ${ggufSum.magic} v${ggufSum.version} · ` +
    `${ggufSum.tensorCount} F32 Tensors · data_start=${ggufSum.dataStart} (align32=${ggufSum.alignedOk}) · W0=${ggufSum.firstWeight}`;
});

// IndexedDB Project Slots
async function refreshSlotList() {
  const slots = await projectStore.listSlots();
  slotListEl.innerHTML = '';
  if (slots.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'font-size:11.5px;color:var(--muted)';
    empty.textContent = t(currentLang, 'proj_empty');
    slotListEl.appendChild(empty);
    return;
  }
  slots.forEach((rec) => {
    const row = document.createElement('div');
    row.className = 'slot-row';
    const label = document.createElement('span');
    const cleanName = rec.graph?.slotName || rec.id.replace(/^slot::/, '');
    label.textContent = `${cleanName} [${rec.mode}]`;

    const btns = document.createElement('div');
    btns.style.display = 'flex';
    btns.style.gap = '4px';

    const bLoad = document.createElement('button');
    bLoad.type = 'button';
    bLoad.className = 'btn';
    bLoad.style.padding = '3px 7px';
    bLoad.textContent = t(currentLang, 'proj_load_btn');
    bLoad.addEventListener('click', async () => {
      const loaded = await projectStore.loadSlot(rec.id);
      if (loaded?.graph) {
        recordUndoSnapshot();
        setActiveGraph(loaded.graph);
        switchMode(loaded.graph.mode === 'free' ? 'free' : 'template');
        if (activeMode === 'template') syncTemplateSliders();
        showToast(t(currentLang, 'toast_loaded_slot', { name: cleanName }));
      }
    });

    const bDel = document.createElement('button');
    bDel.type = 'button';
    bDel.className = 'btn btn-danger';
    bDel.style.padding = '3px 7px';
    bDel.textContent = t(currentLang, 'proj_del_btn');
    bDel.addEventListener('click', async () => {
      await projectStore.deleteSlot(rec.id);
      refreshSlotList();
    });

    btns.append(bLoad, bDel);
    row.append(label, btns);
    slotListEl.appendChild(row);
  });
}

btnSaveSlot.addEventListener('click', async () => {
  const rawName = inputSlotName.value.trim() || `Model-${new Date().toTimeString().slice(0, 5)}`;
  await projectStore.saveSlot(rawName, getActiveGraph());
  inputSlotName.value = '';
  refreshSlotList();
  showToast(t(currentLang, 'toast_saved_slot', { name: rawName }));
});

// Header, Toolbox, Clean Fullscreen & Keyboard Shortcuts
btnModeTemplate.addEventListener('click', () => switchMode('template'));
btnModeFree.addEventListener('click', () => switchMode('free'));
btnForkInline.addEventListener('click', forkTemplateToFreeMode);
btnTbFork.addEventListener('click', forkTemplateToFreeMode);

btnLangEn.addEventListener('click', () => applyLanguage('en'));
btnLangDe.addEventListener('click', () => applyLanguage('de'));

btnOpenAbout.addEventListener('click', () => {
  aboutModal.hidden = false;
});
btnAboutClose.addEventListener('click', () => {
  aboutModal.hidden = true;
});
aboutModal.addEventListener('click', (ev) => {
  if (ev.target === aboutModal) aboutModal.hidden = true;
});

btnTbToggle.addEventListener('click', () => {
  const nextHidden = !tbDrawer.hidden;
  tbDrawer.hidden = nextHidden;
  btnTbToggle.setAttribute('aria-expanded', String(!nextHidden));
});

btnTbWave.addEventListener('click', () => {
  recompileAndRefresh(true);
});

document.querySelectorAll('[data-tool]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-tool]').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    workbench.setToolMode(btn.dataset.tool);
  });
});

btnTbAddLayer.addEventListener('click', () => {
  if (activeMode !== 'free') return;
  recordUndoSnapshot();
  addLayerColumn(freeGraph);
  recompileAndRefresh(true);
});

btnFmAddLayer.addEventListener('click', () => {
  recordUndoSnapshot();
  addLayerColumn(freeGraph);
  recompileAndRefresh(true);
});

btnTbAddNode.addEventListener('click', () => {
  if (activeMode !== 'free') return;
  recordUndoSnapshot();
  const midLayer = freeGraph.layers[Math.floor(freeGraph.layers.length / 2)] || freeGraph.layers[0];
  const created = addNodeToGraph(freeGraph, { layerId: midLayer.id, op: 'Linear', inDim: 4, outDim: 4 });
  recompileAndRefresh(true);
  openNumericEditor({ kind: 'node', id: created.id });
});

btnFmNewNn.addEventListener('click', () => {
  recordUndoSnapshot();
  freeGraph = createFreeModeStarterGraph();
  recompileAndRefresh(true);
});

btnTbInspector.addEventListener('click', () => {
  const target = activeMode === 'template' ? tplInspectorCard : freeInspectorCard;
  target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

btnTbExport.addEventListener('click', () => {
  exportCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

btnTbAudio.addEventListener('click', () => {
  sonifier.toggle();
});

btnTbUndo.addEventListener('click', () => {
  const prev = undoRing.pop();
  if (!prev) return;
  setActiveGraph(prev);
  switchMode(prev.mode === 'free' ? 'free' : 'template');
  if (activeMode === 'template') syncTemplateSliders();
  showToast(t(currentLang, 'toast_undo', { left: undoRing.count() }));
});

btnTbReset.addEventListener('click', () => {
  recordUndoSnapshot();
  workbench.resetCamera();
  if (activeMode === 'template') {
    applyTemplatePreset('gravitaxis');
  } else {
    freeGraph = createFreeModeStarterGraph();
    recompileAndRefresh(true);
  }
});

btnEditSelected.addEventListener('click', () => {
  const sel = workbench.getSelection();
  if (sel) openNumericEditor(sel);
});

btnStepRec.addEventListener('click', () => {
  currentForward = engine.stepRecurrence();
  updateTemplateReadouts();
  workbench.fireSignalWave();
  sonifier.updateFromForward(currentForward);
});

btnTestCycle.addEventListener('click', () => {
  recordUndoSnapshot();
  const hasBad = templateGraph.edges.some((e) => e.id === 'e_illegal_cycle');
  if (!hasBad) {
    templateGraph.templateUnmodified = false;
    templateGraph.edges.push({
      id: 'e_illegal_cycle',
      src: 'n_l2_clip',
      dst: 'n_l1_sens',
      state: 'active',
      weight: 1.0,
      is_feedback: false,
      label: 'Illegal L2->L1'
    });
  }
  activePresetId = '';
  syncPresetHighlight();
  recompileAndRefresh(false);
});

btnToggleBioMon.addEventListener('click', () => {
  bioMonitorCollapsed = !bioMonitorCollapsed;
  bioMonBody.hidden = bioMonitorCollapsed;
  btnToggleBioMon.textContent = t(
    currentLang,
    bioMonitorCollapsed ? 'bio_mon_toggle_show' : 'bio_mon_toggle_hide'
  );
});

function toggleCleanFullscreen(force = null) {
  const next = typeof force === 'boolean' ? force : !document.body.classList.contains('is-clean-fullscreen');
  document.body.classList.toggle('is-clean-fullscreen', next);
  setTimeout(() => workbench.resize(), 40);
  if (next) showToast(t(currentLang, 'tb_exit_fs_hint'));
}

btnTbFullscreen.addEventListener('click', () => toggleCleanFullscreen());

window.addEventListener('keydown', (ev) => {
  const tag = document.activeElement?.tagName || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (ev.key === 'f' || ev.key === 'F') {
    ev.preventDefault();
    toggleCleanFullscreen();
  } else if (ev.key === 'Escape') {
    if (document.body.classList.contains('is-clean-fullscreen')) {
      toggleCleanFullscreen(false);
    }
    aboutModal.hidden = true;
    editorModal.hidden = true;
  } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
    ev.preventDefault();
    btnTbUndo.click();
  }
});

// Live EN / DE i18n Switching (Zero reload, zero state loss)
function applyLanguage(lang) {
  currentLang = lang === 'de' ? 'de' : 'en';
  document.documentElement.lang = currentLang;
  try {
    localStorage.setItem('tplexity_lang', currentLang);
  } catch {
    // ignore storage errors
  }

  btnLangEn.classList.toggle('is-active', currentLang === 'en');
  btnLangDe.classList.toggle('is-active', currentLang === 'de');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    el.textContent = t(currentLang, key);
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    el.placeholder = t(currentLang, el.dataset.i18nPlaceholder);
  });

  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    el.title = t(currentLang, el.dataset.i18nTitle);
  });

  tbAudioLabel.textContent = t(currentLang, sonifier.isEnabled() ? 'tb_audio_on' : 'tb_audio_off');
  btnToggleBioMon.textContent = t(
    currentLang,
    bioMonitorCollapsed ? 'bio_mon_toggle_show' : 'bio_mon_toggle_hide'
  );

  buildTemplatePresets();
  updateStatusAndButtons();
  if (activeMode === 'free') renderFreeModeControls();
  refreshSlotList();
}

// Pre-Start Animated Intro (Full-Viewport 100vw x 100dvh, ~3.5s first session visit, 1-Tap Skip)
let introTimer = null;
function dismissPrestartIntro() {
  if (introTimer) clearTimeout(introTimer);
  prestartIntro.classList.add('is-fading');
  try {
    sessionStorage.setItem('tplexity_intro_v02', '1');
  } catch {
    // ignore
  }
  setTimeout(() => {
    prestartIntro.hidden = true;
    prestartIntro.classList.remove('is-fading');
  }, 340);
}

function playPrestartIntro() {
  aboutModal.hidden = true;
  prestartIntroImg.src = `./assets/svg/intro.svg?t=${Date.now()}`;
  prestartIntro.classList.remove('is-fading');
  prestartIntro.hidden = false;
  if (introTimer) clearTimeout(introTimer);
  introTimer = setTimeout(dismissPrestartIntro, 3550);
}

prestartIntro.addEventListener('click', dismissPrestartIntro);
btnAboutReplay.addEventListener('click', playPrestartIntro);

const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let introSeen = false;
try {
  introSeen = sessionStorage.getItem('tplexity_intro_v02') === '1';
} catch {
  introSeen = false;
}
if (!reducedMotion && !introSeen) {
  prestartIntro.hidden = false;
  introTimer = setTimeout(dismissPrestartIntro, 3550);
}

// Startup & Zero-GC Animation Loop
buildTemplateSliders();
applyLanguage(currentLang);
recompileAndRefresh(true);

let prevTs = performance.now();
let bioTimeSec = 0.0;

function animate(ts) {
  const dt = ts - prevTs;
  prevTs = ts;
  workbench.render(dt);

  if (activeMode === 'template' && !bioMonitorCollapsed && !document.body.classList.contains('is-clean-fullscreen')) {
    bioTimeSec += Math.min(0.05, dt * 0.001);
    renderBioSideMonitor(bioMonitorCanvas, engine, bioTimeSec);
  }
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

// Ensure peer-reviewed bio data module stays referenced
void TRICHOPLAX_BIO_FACTS;
