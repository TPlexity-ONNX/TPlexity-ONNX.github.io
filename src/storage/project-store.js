// [2026-12-07] [TPlexity, IndexedDB, UndoRing, SVGExport, JSONProject] - Organized by Gemini

import { cloneGraph } from '../core/plex-model.js';

/**
 * Fixed-capacity 20-step Undo Ring Buffer.
 */
export function createUndoRing(capacity = 20) {
  const ring = new Array(capacity);
  let head = 0;
  let size = 0;

  return {
    push(graph) {
      ring[head] = JSON.stringify(graph);
      head = (head + 1) % capacity;
      if (size < capacity) size += 1;
    },
    pop() {
      if (size === 0) return null;
      head = (head - 1 + capacity) % capacity;
      size -= 1;
      const snap = ring[head];
      ring[head] = undefined;
      return JSON.parse(snap);
    },
    count: () => size,
    clear() {
      ring.fill(undefined);
      head = 0;
      size = 0;
    }
  };
}

/**
 * IndexedDB project persistence with autosave & named local slots.
 */
export function createProjectStore() {
  const DB_NAME = 'TPlexityWorkbenchV02';
  const STORE_NAME = 'projects';
  const memFallback = new Map();
  let dbPromise = null;

  function openDb() {
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function putRecord(id, graph, isAutosave = false) {
    const record = {
      id,
      isAutosave,
      updatedAt: Date.now(),
      mode: graph.mode,
      graph: cloneGraph(graph)
    };
    const db = await openDb();
    if (!db) {
      memFallback.set(id, record);
      return true;
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => {
          memFallback.set(id, record);
          resolve(false);
        };
      } catch {
        memFallback.set(id, record);
        resolve(false);
      }
    });
  }

  async function getRecord(id) {
    const db = await openDb();
    if (!db) return memFallback.get(id) || null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(memFallback.get(id) || null);
      } catch {
        resolve(memFallback.get(id) || null);
      }
    });
  }

  async function deleteRecord(id) {
    const db = await openDb();
    memFallback.delete(id);
    if (!db) return true;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function listSlots() {
    const db = await openDb();
    if (!db) {
      return [...memFallback.values()]
        .filter((r) => !r.isAutosave)
        .sort((a, b) => b.updatedAt - a.updatedAt);
    }
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).getAll();
        req.onsuccess = () => {
          const all = (req.result || [])
            .filter((r) => !r.isAutosave)
            .sort((a, b) => b.updatedAt - a.updatedAt);
          resolve(all);
        };
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  return {
    saveAutosave: (graph) => putRecord('__autosave__', graph, true),
    loadAutosave: () => getRecord('__autosave__'),
    saveSlot: (name, graph) => putRecord(`slot::${name.trim()}`, { ...graph, slotName: name.trim() }, false),
    loadSlot: (id) => getRecord(id),
    deleteSlot: (id) => deleteRecord(id),
    listSlots
  };
}

export function serializeTplexJson(graph) {
  return JSON.stringify(
    {
      format: 'tplexity-project',
      version: '0.2.0',
      exportedAt: new Date().toISOString(),
      graph
    },
    null,
    2
  );
}

export function parseTplexJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const g = parsed?.graph || parsed;
  if (!g || !Array.isArray(g.layers) || !Array.isArray(g.nodes) || !Array.isArray(g.edges)) {
    throw new Error('Invalid .tplex.json schema');
  }
  return g;
}

function escapeXml(s) {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Generates a clean, self-contained vector .svg snapshot of the active neural graph.
 */
export function exportGraphToSvg(graph, engine) {
  const W = 1280;
  const H = 720;
  const padX = 72;
  const padTop = 68;
  const padBot = 58;
  const layers = graph.layers || [];
  const colCount = Math.max(1, layers.length);

  const lines = [];
  lines.push('<?xml version="1.0" encoding="UTF-8"?>');
  lines.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">`);
  lines.push(`<rect width="${W}" height="${H}" fill="#0f1210"/>`);

  // Layer Columns
  for (let i = 0; i < colCount; i++) {
    const l = layers[i];
    const x0 = Math.round((0.02 + (i / colCount) * 0.96) * W);
    const cw = Math.round((0.96 / colCount - 0.012) * W);
    lines.push(
      `<rect x="${x0}" y="18" width="${cw}" height="${H - 36}" rx="12" fill="#161b18" fill-opacity="0.68" stroke="#2a342d" stroke-width="1.2"/>`
    );
    lines.push(
      `<text x="${x0 + cw / 2}" y="42" text-anchor="middle" font-family="ui-monospace, monospace" font-size="13" font-weight="700" fill="#d9a74a">${escapeXml(l.name)}</text>`
    );
  }

  const posOf = (n) => ({
    x: Math.round(padX + n.x * (W - padX * 2)),
    y: Math.round(padTop + n.y * (H - padTop - padBot))
  });
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));

  // Wires
  for (const e of graph.edges) {
    const s = nodeMap.get(e.src);
    const d = nodeMap.get(e.dst);
    if (!s || !d) continue;
    const p0 = posOf(s);
    const p1 = posOf(d);
    const chOffset = typeof e.channelIndex === 'number' ? (e.channelIndex - 1.5) * 14 : 0;
    const cy = Math.round((p0.y + p1.y) * 0.5 + (e.is_feedback ? 64 : chOffset * 1.6));
    const cx = Math.round((p0.x + p1.x) * 0.5);
    const stroke =
      e.state === 'cut'
        ? '#b85d5d'
        : e.state === 'paused'
          ? '#98a196'
          : e.is_feedback
            ? '#cc7b47'
            : s.color || '#5fa378';
    const dash = e.state !== 'active' || e.is_feedback ? ' stroke-dasharray="6 5"' : '';
    lines.push(
      `<path d="M ${p0.x} ${p0.y + chOffset * 0.5} Q ${cx} ${cy} ${p1.x} ${p1.y}" fill="none" stroke="${stroke}" stroke-width="2.2"${dash}/>`
    );
  }

  // Nodes
  for (const n of graph.nodes) {
    const p = posOf(n);
    const out = engine ? engine.getNodeOutput(n.id) : null;
    const peak = out && out.length > 0 ? out[0].toFixed(2) : '';
    lines.push(
      `<circle cx="${p.x}" cy="${p.y}" r="22" fill="#131915" stroke="${n.color || '#d9a74a'}" stroke-width="2.4"/>`
    );
    lines.push(
      `<text x="${p.x}" y="${p.y + 4}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" font-weight="700" fill="#e6e2d6">${escapeXml(peak)}</text>`
    );
    lines.push(
      `<text x="${p.x}" y="${p.y + 36}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#e6e2d6">${escapeXml(n.label)}</text>`
    );
    const opTag = n.op === 'Activation' ? `${n.subtype} [1,${n.outDim}]` : `${n.op} [1,${n.outDim}]`;
    lines.push(
      `<text x="${p.x}" y="${p.y + 50}" text-anchor="middle" font-family="ui-monospace, monospace" font-size="10" fill="#98a196">${escapeXml(opTag)}</text>`
    );
  }

  lines.push(
    `<text x="${W - 24}" y="${H - 18}" text-anchor="end" font-family="ui-monospace, monospace" font-size="11" fill="#98a196">TPlexity ONNX - GM v0.2 · Opset 17</text>`
  );
  lines.push('</svg>');
  return lines.join('\n');
}
