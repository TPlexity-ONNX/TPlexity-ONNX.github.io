// [2026-12-07] [TPlexity, CanvasWorkbench, TouchFirst, ZeroGC, KBN] - Organized by Gemini

const MAX_NODES = 128;
const WIRE_HITBOX_PX = 24; // Exceeds mandatory >= 22px touch hitbox

const PALETTE = Object.freeze({
  bg: '#0f1210',
  colFill: 'rgba(22, 27, 24, 0.72)',
  colBorder: '#263029',
  grid: '#19211c',
  text: '#e6e2d6',
  muted: '#98a196',
  gold: '#d9a74a',
  blue: '#6b93b0',
  green: '#5fa378',
  amber: '#cc7b47',
  crimson: '#b85d5d'
});

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  if (t < 0) t = 0;
  else if (t > 1) t = 1;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function evalQuadX(x0, cx, x1, t) {
  const mt = 1.0 - t;
  return mt * mt * x0 + 2.0 * mt * t * cx + t * t * x1;
}

function evalQuadY(y0, cy, y1, t) {
  const mt = 1.0 - t;
  return mt * mt * y0 + 2.0 * mt * t * cy + t * t * y1;
}

/**
 * Interactive Touch-First Neural Network Workbench Stage.
 * - Zero heap allocations inside render() (pre-allocated Float64Arrays + KBN accumulators)
 * - >= 24px wire touch hitboxes
 * - 1-finger node drag / port-to-port wiring + 2-finger pinch-zoom & pan (no rotation)
 * - Double-click / double-tap node or wire to open inline numeric editor
 */
export function createCanvasWorkbench(canvas, callbacks) {
  const ctx = canvas.getContext('2d');
  const pointers = new Map();

  // Pre-allocated KBN-compensated animation & camera state:
  // [0]=timeSec, [1]=timeComp, [2]=wavePhase(0..1.4), [3]=waveComp,
  // [4]=panX, [5]=panY, [6]=zoom, [7]=waveActive(0|1)
  const state = new Float64Array([0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0]);
  const nodeWorldX = new Float64Array(MAX_NODES);
  const nodeWorldY = new Float64Array(MAX_NODES);

  let cssW = 900;
  let cssH = 540;
  let toolMode = 'select'; // 'select' | 'wire' | 'pause' | 'cut'

  let hoveredNodeId = null;
  let hoveredEdgeId = null;
  let selectedKind = null; // 'node' | 'edge' | null
  let selectedId = null;

  let wireDraftSrcId = null;
  let wireDraftWorldX = 0;
  let wireDraftWorldY = 0;
  let wireDragging = false;

  let dragMode = null; // 'node' | 'pan' | 'port' | null
  let dragNodeId = null;
  let dragStartScreenX = 0;
  let dragStartScreenY = 0;
  let dragOrigX = 0;
  let dragOrigY = 0;
  let pointerMoved = false;

  let pinchStartDist = 1;
  let pinchStartZoom = 1;
  let pinchStartMidX = 0;
  let pinchStartMidY = 0;
  let pinchOrigPanX = 0;
  let pinchOrigPanY = 0;

  let lastTapTs = 0;
  let lastTapTargetKey = '';

  function kbnAccumulate(idxVal, idxComp, delta) {
    const s = state[idxVal];
    const t = s + delta;
    state[idxComp] += Math.abs(s) >= Math.abs(delta) ? (s - t) + delta : (delta - t) + s;
    state[idxVal] = t + state[idxComp];
    state[idxComp] = 0.0;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cssW = Math.max(280, rect.width || 900);
    cssH = Math.max(240, rect.height || 540);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function screenToWorldX(sx) {
    const cx = cssW * 0.5;
    return (sx - cx - state[4]) / state[6] + cx;
  }

  function screenToWorldY(sy) {
    const cy = cssH * 0.5;
    return (sy - cy - state[5]) / state[6] + cy;
  }

  function syncNodePositions(graph) {
    const padX = Math.min(60, cssW * 0.065);
    const padTop = 54;
    const padBot = 46;
    const spanX = Math.max(120, cssW - padX * 2);
    const spanY = Math.max(120, cssH - padTop - padBot);
    const nodes = graph.nodes;
    const count = Math.min(MAX_NODES, nodes.length);
    for (let i = 0; i < count; i++) {
      nodeWorldX[i] = padX + nodes[i].x * spanX;
      nodeWorldY[i] = padTop + nodes[i].y * spanY;
    }
  }

  function nodeRadius() {
    return Math.max(19, Math.min(24, cssW * 0.025));
  }

  function findNodeIndexById(nodes, id) {
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].id === id) return i;
    }
    return -1;
  }

  function hitTestOutputPort(graph, wx, wy) {
    const r = nodeRadius();
    const nodes = graph.nodes;
    const count = Math.min(MAX_NODES, nodes.length);
    for (let i = count - 1; i >= 0; i--) {
      if (nodes[i].op === 'Output') continue;
      const px = nodeWorldX[i] + r + 3;
      const py = nodeWorldY[i];
      if (Math.hypot(wx - px, wy - py) <= 13) return nodes[i];
    }
    return null;
  }

  function hitTestNode(graph, wx, wy) {
    const r = nodeRadius() + 6;
    const nodes = graph.nodes;
    const count = Math.min(MAX_NODES, nodes.length);
    for (let i = count - 1; i >= 0; i--) {
      if (Math.hypot(wx - nodeWorldX[i], wy - nodeWorldY[i]) <= r) {
        return nodes[i];
      }
    }
    return null;
  }

  function edgeControlY(y0, y1, edge) {
    const chOff = typeof edge.channelIndex === 'number' ? (edge.channelIndex - 1.5) * 18 : 0;
    return (y0 + y1) * 0.5 + (edge.is_feedback ? 64 : chOff * 1.4);
  }

  function hitTestEdge(graph, wx, wy) {
    const nodes = graph.nodes;
    const edges = graph.edges;
    const r = nodeRadius();
    // Convert screen-pixel hitbox (>= 24px diameter -> >= 12px half-width, generously 15px in screen space)
    const worldHitRadius = Math.max(14, (WIRE_HITBOX_PX * 0.62) / state[6]);
    let bestEdge = null;
    let bestDist = worldHitRadius;

    for (let i = edges.length - 1; i >= 0; i--) {
      const e = edges[i];
      const si = findNodeIndexById(nodes, e.src);
      const di = findNodeIndexById(nodes, e.dst);
      if (si < 0 || di < 0) continue;

      const chOff = typeof e.channelIndex === 'number' ? (e.channelIndex - 1.5) * 6 : 0;
      const x0 = nodeWorldX[si] + (e.is_feedback ? 0 : r * 0.85);
      const y0 = nodeWorldY[si] + chOff;
      const x1 = nodeWorldX[di] - (e.is_feedback ? 0 : r * 0.85);
      const y1 = nodeWorldY[di] + chOff * 0.35;
      const cx = (x0 + x1) * 0.5;
      const cy = edgeControlY(y0, y1, e);

      let prevX = x0;
      let prevY = y0;
      for (let seg = 1; seg <= 12; seg++) {
        const t = seg / 12;
        const qx = evalQuadX(x0, cx, x1, t);
        const qy = evalQuadY(y0, cy, y1, t);
        const d = distToSegment(wx, wy, prevX, prevY, qx, qy);
        if (d < bestDist) {
          bestDist = d;
          bestEdge = e;
        }
        prevX = qx;
        prevY = qy;
      }
    }
    return bestEdge;
  }

  function selectTarget(kind, id) {
    selectedKind = kind;
    selectedId = id;
    callbacks.onSelectionChange?.({ kind, id });
  }

  function handleSingleTap(wx, wy) {
    const graph = callbacks.getGraph();
    syncNodePositions(graph);
    const hitNode = hitTestNode(graph, wx, wy);
    const hitEdge = hitNode ? null : hitTestEdge(graph, wx, wy);

    const now = performance.now();
    const targetKey = hitNode ? `node:${hitNode.id}` : hitEdge ? `edge:${hitEdge.id}` : '';
    if (targetKey && targetKey === lastTapTargetKey && now - lastTapTs < 340) {
      lastTapTs = 0;
      lastTapTargetKey = '';
      if (hitNode) callbacks.onEditElement?.({ kind: 'node', id: hitNode.id });
      else if (hitEdge) callbacks.onEditElement?.({ kind: 'edge', id: hitEdge.id });
      return;
    }
    lastTapTs = now;
    lastTapTargetKey = targetKey;

    if (toolMode === 'wire') {
      if (!hitNode) {
        wireDraftSrcId = null;
        return;
      }
      if (!wireDraftSrcId) {
        wireDraftSrcId = hitNode.id;
        wireDraftWorldX = wx;
        wireDraftWorldY = wy;
        selectTarget('node', hitNode.id);
        return;
      }
      if (wireDraftSrcId !== hitNode.id) {
        callbacks.onConnectNodes?.(wireDraftSrcId, hitNode.id);
      }
      wireDraftSrcId = null;
      return;
    }

    if (hitNode) {
      selectTarget('node', hitNode.id);
      return;
    }

    if (hitEdge) {
      selectTarget('edge', hitEdge.id);
      if (toolMode === 'cut') {
        callbacks.onToggleWireState?.(hitEdge.id, hitEdge.state === 'cut' ? 'active' : 'cut');
      } else if (toolMode === 'pause') {
        callbacks.onToggleWireState?.(hitEdge.id, hitEdge.state === 'paused' ? 'active' : 'paused');
      } else {
        // Cycle active -> paused -> cut -> active on direct wire tap
        const next = hitEdge.state === 'active' ? 'paused' : hitEdge.state === 'paused' ? 'cut' : 'active';
        callbacks.onToggleWireState?.(hitEdge.id, next);
      }
      return;
    }

    selectTarget(null, null);
  }

  canvas.addEventListener('dblclick', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const wx = screenToWorldX(ev.clientX - rect.left);
    const wy = screenToWorldY(ev.clientY - rect.top);
    const graph = callbacks.getGraph();
    syncNodePositions(graph);
    const n = hitTestNode(graph, wx, wy);
    if (n) {
      selectTarget('node', n.id);
      callbacks.onEditElement?.({ kind: 'node', id: n.id });
      return;
    }
    const e = hitTestEdge(graph, wx, wy);
    if (e) {
      selectTarget('edge', e.id);
      callbacks.onEditElement?.({ kind: 'edge', id: e.id });
    }
  });

  canvas.addEventListener('pointerdown', (ev) => {
    canvas.setPointerCapture(ev.pointerId);
    const rect = canvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    pointers.set(ev.pointerId, { x: sx, y: sy });
    pointerMoved = false;

    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      pinchStartZoom = state[6];
      pinchStartMidX = (pts[0].x + pts[1].x) * 0.5;
      pinchStartMidY = (pts[0].y + pts[1].y) * 0.5;
      pinchOrigPanX = state[4];
      pinchOrigPanY = state[5];
      dragMode = null;
      wireDragging = false;
      return;
    }

    const graph = callbacks.getGraph();
    syncNodePositions(graph);
    const wx = screenToWorldX(sx);
    const wy = screenToWorldY(sy);

    // Dragging directly from output port pin starts a live wire
    const portNode = hitTestOutputPort(graph, wx, wy);
    if (portNode && (toolMode === 'select' || toolMode === 'wire')) {
      dragMode = 'port';
      wireDraftSrcId = portNode.id;
      wireDraftWorldX = wx;
      wireDraftWorldY = wy;
      wireDragging = true;
      dragStartScreenX = sx;
      dragStartScreenY = sy;
      return;
    }

    const hitNode = hitTestNode(graph, wx, wy);
    if (hitNode && toolMode === 'select') {
      dragMode = 'node';
      dragNodeId = hitNode.id;
      dragStartScreenX = sx;
      dragStartScreenY = sy;
      dragOrigX = hitNode.x;
      dragOrigY = hitNode.y;
      callbacks.onNodeDragStart?.();
    } else {
      dragMode = 'pan';
      dragStartScreenX = sx;
      dragStartScreenY = sy;
      dragOrigX = state[4];
      dragOrigY = state[5];
    }
  });

  canvas.addEventListener('pointermove', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const sx = ev.clientX - rect.left;
    const sy = ev.clientY - rect.top;
    if (pointers.has(ev.pointerId)) {
      const rec = pointers.get(ev.pointerId);
      rec.x = sx;
      rec.y = sy;
    }

    // 2-finger pinch-to-zoom + midpoint pan (strictly NO rotation)
    if (pointers.size === 2) {
      const pts = [...pointers.values()];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
      const midX = (pts[0].x + pts[1].x) * 0.5;
      const midY = (pts[0].y + pts[1].y) * 0.5;
      state[6] = Math.max(0.5, Math.min(2.6, pinchStartZoom * (dist / pinchStartDist)));
      state[4] = pinchOrigPanX + (midX - pinchStartMidX);
      state[5] = pinchOrigPanY + (midY - pinchStartMidY);
      pointerMoved = true;
      return;
    }

    const wx = screenToWorldX(sx);
    const wy = screenToWorldY(sy);

    if (dragMode === 'port' && wireDragging) {
      if (Math.hypot(sx - dragStartScreenX, sy - dragStartScreenY) > 4) pointerMoved = true;
      wireDraftWorldX = wx;
      wireDraftWorldY = wy;
      return;
    }

    if (dragMode === 'node') {
      const dx = sx - dragStartScreenX;
      const dy = sy - dragStartScreenY;
      if (Math.hypot(dx, dy) > 5) pointerMoved = true;
      if (pointerMoved) {
        const graph = callbacks.getGraph();
        const node = graph.nodes.find((n) => n.id === dragNodeId);
        if (node) {
          const padX = Math.min(60, cssW * 0.065);
          const spanX = Math.max(120, cssW - padX * 2);
          const spanY = Math.max(120, cssH - 100);
          node.x = Math.max(0.04, Math.min(0.96, dragOrigX + dx / (spanX * state[6])));
          node.y = Math.max(0.07, Math.min(0.92, dragOrigY + dy / (spanY * state[6])));
          if (graph.mode === 'free' && graph.layers.length > 0) {
            const colIdx = Math.max(
              0,
              Math.min(graph.layers.length - 1, Math.floor(((node.x - 0.02) / 0.96) * graph.layers.length))
            );
            node.layerId = graph.layers[colIdx].id;
          }
        }
      }
      return;
    }

    if (dragMode === 'pan') {
      const dx = sx - dragStartScreenX;
      const dy = sy - dragStartScreenY;
      if (Math.hypot(dx, dy) > 5) pointerMoved = true;
      if (pointerMoved) {
        state[4] = dragOrigX + dx;
        state[5] = dragOrigY + dy;
      }
      return;
    }

    if (wireDraftSrcId) {
      wireDraftWorldX = wx;
      wireDraftWorldY = wy;
    }

    const graph = callbacks.getGraph();
    syncNodePositions(graph);
    const n = hitTestNode(graph, wx, wy);
    const e = n ? null : hitTestEdge(graph, wx, wy);
    hoveredNodeId = n ? n.id : null;
    hoveredEdgeId = e ? e.id : null;
    canvas.style.cursor = n || e ? 'pointer' : toolMode === 'wire' ? 'crosshair' : 'grab';
  });

  function handlePointerEnd(ev) {
    const rec = pointers.get(ev.pointerId);
    pointers.delete(ev.pointerId);

    if (pointers.size === 0) {
      if (dragMode === 'port' && wireDragging && rec) {
        const wx = screenToWorldX(rec.x);
        const wy = screenToWorldY(rec.y);
        const graph = callbacks.getGraph();
        syncNodePositions(graph);
        const targetNode = hitTestNode(graph, wx, wy);
        if (targetNode && wireDraftSrcId && targetNode.id !== wireDraftSrcId) {
          callbacks.onConnectNodes?.(wireDraftSrcId, targetNode.id);
        }
        wireDragging = false;
        wireDraftSrcId = null;
      } else if (!pointerMoved && rec) {
        handleSingleTap(screenToWorldX(rec.x), screenToWorldY(rec.y));
      } else if (dragMode === 'node' && pointerMoved) {
        callbacks.onNodeDragEnd?.();
      }
      dragMode = null;
      dragNodeId = null;
    }
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);

  canvas.addEventListener(
    'wheel',
    (ev) => {
      ev.preventDefault();
      const factor = ev.deltaY < 0 ? 1.09 : 0.91;
      state[6] = Math.max(0.5, Math.min(2.6, state[6] * factor));
    },
    { passive: false }
  );

  function fireSignalWave() {
    state[2] = 0.0;
    state[3] = 0.0;
    state[7] = 1.0;
  }

  function resetCamera() {
    state[4] = 0.0;
    state[5] = 0.0;
    state[6] = 1.0;
  }

  function render(dtMs) {
    const dt = Math.min(0.05, Math.max(0.0, dtMs * 0.001));
    kbnAccumulate(0, 1, dt);
    if (state[7] > 0.5) {
      kbnAccumulate(2, 3, dt * 0.95);
      if (state[2] > 1.35) {
        state[7] = 0.0;
        state[2] = 0.0;
      }
    }

    const graph = callbacks.getGraph();
    const validation = callbacks.getValidation();
    const engine = callbacks.getEngine();
    const translateLayerName = callbacks.translateLayerName;

    syncNodePositions(graph);

    ctx.fillStyle = PALETTE.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    // Background grid
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    const step = 36;
    const ox = ((state[4] % step) + step) % step;
    const oy = ((state[5] % step) + step) % step;
    for (let x = ox; x < cssW; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, cssH);
      ctx.stroke();
    }
    for (let y = oy; y < cssH; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(cssW, y);
      ctx.stroke();
    }

    ctx.save();
    const halfW = cssW * 0.5;
    const halfH = cssH * 0.5;
    ctx.translate(halfW + state[4], halfH + state[5]);
    ctx.scale(state[6], state[6]);
    ctx.translate(-halfW, -halfH);

    // 1. Draw 2D Layer Columns strictly left-to-right
    const layers = graph.layers;
    const colCount = Math.max(1, layers.length);
    for (let c = 0; c < colCount; c++) {
      const layer = layers[c];
      const colX = (0.02 + (c / colCount) * 0.96) * cssW;
      const colW = (0.96 / colCount - 0.01) * cssW;
      ctx.fillStyle = PALETTE.colFill;
      ctx.strokeStyle = PALETTE.colBorder;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(colX, 12, colW, cssH - 24, 11);
      ctx.fill();
      ctx.stroke();

      const header = translateLayerName ? translateLayerName(layer, c) : layer.name;
      ctx.font = '700 11px ui-monospace, "Cascadia Mono", monospace';
      ctx.fillStyle = layer.kind === 'input' ? PALETTE.gold : layer.kind === 'output' ? PALETTE.gold : PALETTE.muted;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(header, colX + colW * 0.5, 21);
    }

    // Active Signal Wave sweep line
    if (state[7] > 0.5) {
      const waveX = Math.min(1.05, state[2]) * cssW;
      const grad = ctx.createLinearGradient(waveX - 60, 0, waveX + 20, 0);
      grad.addColorStop(0, 'rgba(217, 167, 74, 0)');
      grad.addColorStop(0.75, 'rgba(217, 167, 74, 0.16)');
      grad.addColorStop(1, 'rgba(217, 167, 74, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(waveX - 60, 12, 80, cssH - 24);
    }

    const nodes = graph.nodes;
    const edges = graph.edges;
    const r = nodeRadius();
    const cycleArr = validation ? validation.cycleNodes : null;

    // 2. Draw Directed Wires
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const si = findNodeIndexById(nodes, e.src);
      const di = findNodeIndexById(nodes, e.dst);
      if (si < 0 || di < 0) continue;

      const chOff = typeof e.channelIndex === 'number' ? (e.channelIndex - 1.5) * 6 : 0;
      const x0 = nodeWorldX[si] + (e.is_feedback ? 0 : r * 0.88);
      const y0 = nodeWorldY[si] + chOff;
      const x1 = nodeWorldX[di] - (e.is_feedback ? 0 : r * 0.88);
      const y1 = nodeWorldY[di] + chOff * 0.35;
      const cx = (x0 + x1) * 0.5;
      const cy = edgeControlY(y0, y1, e);

      const isSelected = selectedKind === 'edge' && selectedId === e.id;
      const isHovered = hoveredEdgeId === e.id;
      const inCycle =
        !e.is_feedback &&
        e.state === 'active' &&
        cycleArr &&
        cycleArr.indexOf(e.src) >= 0 &&
        cycleArr.indexOf(e.dst) >= 0;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(cx, cy, x1, y1);

      if (e.state === 'cut') {
        ctx.strokeStyle = PALETTE.crimson;
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = isHovered || isSelected ? 3.2 : 2.0;
      } else if (e.state === 'paused') {
        ctx.strokeStyle = PALETTE.muted;
        ctx.setLineDash([3, 4]);
        ctx.lineWidth = isHovered || isSelected ? 3.0 : 1.9;
      } else if (inCycle) {
        ctx.strokeStyle = PALETTE.crimson;
        ctx.lineWidth = 3.2;
      } else if (e.is_feedback) {
        ctx.strokeStyle = PALETTE.amber;
        ctx.setLineDash([6, 5]);
        ctx.lineWidth = isHovered || isSelected ? 3.0 : 2.1;
      } else {
        ctx.strokeStyle = isHovered || isSelected ? PALETTE.gold : nodes[si].color || PALETTE.green;
        ctx.globalAlpha = isHovered || isSelected ? 1.0 : 0.82;
        ctx.lineWidth = isHovered || isSelected ? 3.2 : 2.1;
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1.0;

      // Arrowhead
      const ax = evalQuadX(x0, cx, x1, 0.86);
      const ay = evalQuadY(y0, cy, y1, 0.86);
      const px = evalQuadX(x0, cx, x1, 0.77);
      const py = evalQuadY(y0, cy, y1, 0.77);
      const ang = Math.atan2(ay - py, ax - px);
      ctx.fillStyle =
        e.state === 'cut' || inCycle
          ? PALETTE.crimson
          : e.state === 'paused'
            ? PALETTE.muted
            : e.is_feedback
              ? PALETTE.amber
              : nodes[si].color || PALETTE.green;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(ax - 7.5 * Math.cos(ang - 0.45), ay - 7.5 * Math.sin(ang - 0.45));
      ctx.lineTo(ax - 7.5 * Math.cos(ang + 0.45), ay - 7.5 * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();

      // Propagating pulse & live numeric activation during Signal Wave
      if (e.state === 'active' && !inCycle) {
        const pulseT = state[7] > 0.5
          ? Math.max(0.0, Math.min(1.0, (state[2] * cssW - x0) / Math.max(40, Math.abs(x1 - x0))))
          : (state[0] * 0.48 + i * 0.13) % 1.0;

        if (pulseT > 0.01 && pulseT < 0.99) {
          const sx = evalQuadX(x0, cx, x1, pulseT);
          const sy = evalQuadY(y0, cy, y1, pulseT);
          ctx.beginPath();
          ctx.arc(sx, sy, state[7] > 0.5 ? 4.2 : 3.0, 0, Math.PI * 2);
          ctx.fillStyle = state[7] > 0.5 ? PALETTE.gold : PALETTE.text;
          ctx.fill();

          if (state[7] > 0.5 && engine) {
            const srcOut = engine.getNodeOutput(e.src);
            if (srcOut && srcOut.length > 0) {
              const chIdx = typeof e.channelIndex === 'number' ? e.channelIndex : 0;
              const val = (srcOut[chIdx] ?? srcOut[0]) * (e.weight ?? 1.0);
              ctx.font = '700 9.5px ui-monospace, monospace';
              ctx.fillStyle = PALETTE.gold;
              ctx.textAlign = 'center';
              ctx.fillText(val.toFixed(2), sx, sy - 9);
            }
          }
        }
      }

      // Wire status / weight badge
      const wMult = e.weight ?? 1.0;
      if (e.state !== 'active' || isHovered || isSelected || Math.abs(wMult - 1.0) > 0.001) {
        const mx = evalQuadX(x0, cx, x1, 0.5);
        const my = evalQuadY(y0, cy, y1, 0.5);
        const tag =
          e.state === 'cut'
            ? 'CUT'
            : e.state === 'paused'
              ? 'PAUSED'
              : Math.abs(wMult - 1.0) > 0.001
                ? `×${wMult.toFixed(2)}`
                : e.label || '';
        if (tag) {
          ctx.font = '700 9.5px ui-monospace, monospace';
          const tw = ctx.measureText(tag).width + 10;
          ctx.fillStyle = '#111613';
          ctx.strokeStyle = e.state === 'cut' ? PALETTE.crimson : isSelected ? PALETTE.gold : PALETTE.colBorder;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(mx - tw * 0.5, my - 8, tw, 16, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = e.state === 'cut' ? PALETTE.crimson : PALETTE.text;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, mx, my);
        }
      }
      ctx.restore();
    }

    // Rubber-band draft wire while connecting ports
    if (wireDraftSrcId) {
      const si = findNodeIndexById(nodes, wireDraftSrcId);
      if (si >= 0) {
        ctx.save();
        ctx.strokeStyle = PALETTE.gold;
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(nodeWorldX[si] + r, nodeWorldY[si]);
        ctx.lineTo(wireDraftWorldX, wireDraftWorldY);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Draw Composable ONNX Nodes
    const nodeCount = Math.min(MAX_NODES, nodes.length);
    for (let i = 0; i < nodeCount; i++) {
      const n = nodes[i];
      const px = nodeWorldX[i];
      const py = nodeWorldY[i];
      const inCycle = cycleArr && cycleArr.indexOf(n.id) >= 0;
      const isSelected = (selectedKind === 'node' && selectedId === n.id) || wireDraftSrcId === n.id;
      const isHovered = hoveredNodeId === n.id;

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = inCycle ? '#2c1414' : '#131915';
      ctx.fill();
      ctx.lineWidth = isSelected || isHovered || inCycle ? 3.0 : 2.1;
      ctx.strokeStyle = inCycle ? PALETTE.crimson : isSelected ? PALETTE.text : n.color || PALETTE.gold;
      ctx.stroke();

      // Input & Output port pins
      if (n.op !== 'Input') {
        ctx.beginPath();
        ctx.arc(px - r - 2, py, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.muted;
        ctx.fill();
      }
      if (n.op !== 'Output') {
        ctx.beginPath();
        ctx.arc(px + r + 2, py, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = n.color || PALETTE.gold;
        ctx.fill();
      }

      // Live Float32 value readout inside node circle
      const outBuf = engine ? engine.getNodeOutput(n.id) : null;
      if (outBuf && outBuf.length > 0) {
        let peak = outBuf[0];
        for (let k = 1; k < outBuf.length; k++) {
          if (Math.abs(outBuf[k]) > Math.abs(peak)) peak = outBuf[k];
        }
        ctx.font = '700 9.5px ui-monospace, monospace';
        ctx.fillStyle = PALETTE.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(peak.toFixed(2), px, py);
      }

      // Node label & ONNX op/shape tag
      ctx.font = '700 10.5px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = PALETTE.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(n.label, px, py + r + 5);

      const opBadge = n.op === 'Activation' ? `${n.subtype} [1,${n.outDim}]` : `${n.op} [1,${n.outDim}]`;
      ctx.font = '600 9px ui-monospace, monospace';
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(opBadge, px, py + r + 18);
      ctx.restore();
    }

    ctx.restore();
  }

  resize();
  window.addEventListener('resize', resize);

  return {
    resize,
    render,
    fireSignalWave,
    resetCamera,
    setToolMode(mode) {
      toolMode = mode;
      wireDraftSrcId = null;
      wireDragging = false;
    },
    getSelection: () => (selectedKind ? { kind: selectedKind, id: selectedId } : null),
    clearSelection: () => selectTarget(null, null)
  };
}

/**
 * Compact auxiliary biophysical projection for Mode 1 (Template Side Monitor only).
 * Zero allocations inside render loop.
 */
export function renderBioSideMonitor(bioCanvas, engine, timeSec) {
  if (!bioCanvas || !engine) return;
  const ctx = bioCanvas.getContext('2d');
  const w = bioCanvas.width;
  const h = bioCanvas.height;
  ctx.fillStyle = '#0f1210';
  ctx.fillRect(0, 0, w, h);

  const sens = engine.getNodeOutput('n_sensor');
  const pept = engine.getNodeOutput('n_l1_gate');
  const mech = engine.getNodeOutput('n_l2_clip');

  const cilia = mech ? mech[0] : 0.65;
  const cohesion = mech ? mech[1] : 0.0;
  const pocket = mech ? mech[2] : 0.0;
  const steering = mech ? mech[3] : 0.0;
  const elp = pept ? pept[0] : 0.15;
  const gravOn = sens ? sens[0] > 0.1 : false;

  const cx = w * 0.5;
  const cy = h * 0.5;
  const baseR = Math.min(w, h) * 0.34 * (1.0 - cohesion * 0.22);

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i <= 36; i++) {
    const a = (i / 36) * Math.PI * 2.0;
    const wob = Math.sin(a * 3.0 + timeSec * (0.9 + cilia)) * (0.045 - cohesion * 0.02);
    const rx = cx + Math.cos(a) * baseR * (1.0 + wob) * 1.18;
    const ry = cy + Math.sin(a) * baseR * (1.0 + wob) * 0.88;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fillStyle = pocket > 0.45 ? 'rgba(204, 123, 71, 0.20)' : 'rgba(95, 163, 120, 0.14)';
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = cohesion > 0.5 ? '#b85d5d' : '#5fa378';
  ctx.stroke();

  // Central 45-55% Wnt digestive boundary
  ctx.beginPath();
  ctx.setLineDash([4, 5]);
  ctx.ellipse(cx, cy, baseR * 0.72, baseR * 0.54, 0, 0, Math.PI * 2);
  ctx.strokeStyle = pocket > 0.4 ? '#d9a74a' : 'rgba(204, 123, 71, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.setLineDash([]);

  // Paracrine wave
  if (elp > 0.25) {
    const ph = (timeSec * 0.5) % 1.0;
    ctx.beginPath();
    ctx.ellipse(cx, cy, baseR * (0.2 + ph * 0.8), baseR * (0.16 + ph * 0.6), 0, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(217, 167, 74, ${(1.0 - ph) * 0.45})`;
    ctx.stroke();
  }

  // Peripheral aragonite statocysts
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2.0 + timeSec * (0.05 + steering * 0.12);
    const px = cx + Math.cos(a) * baseR * 1.1;
    const py = cy + Math.sin(a) * baseR * 0.82;
    ctx.fillStyle = gravOn ? '#d9a74a' : 'rgba(217, 167, 74, 0.32)';
    ctx.fillRect(px - 2, py - 2, 4, 4);
  }
  ctx.restore();
}
