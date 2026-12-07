// [2026-12-07] [TPlexity, GGUF, DynamicCompiler, Alignment32] - Organized by Gemini

import { validateGraph } from '../core/dag-validator.js';
import { REFERENCE_WEIGHTS, createTemplateGraph, isUnmodifiedReferenceTemplate } from '../core/plex-model.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const GGUF_MAGIC = 0x46554747; // "GGUF" little-endian
const GGUF_VERSION = 3;
const GGUF_ALIGNMENT = 32;
const GGUF_TYPE_UINT32 = 4;
const GGUF_TYPE_STRING = 8;
const GGML_TYPE_F32 = 0;

const REF_TOPOLOGY_JSON = '{"layers":3,"nodes":14,"in":[1,4],"out":[1,4],"opset":17}';

function alignOffset(pos, align = GGUF_ALIGNMENT) {
  return pos + ((align - (pos % align)) % align);
}

class ByteWriter {
  constructor(initialSize = 2048) {
    this.buf = new Uint8Array(initialSize);
    this.view = new DataView(this.buf.buffer);
    this.pos = 0;
  }

  ensure(extra) {
    if (this.pos + extra <= this.buf.length) return;
    const next = new Uint8Array(Math.max(this.buf.length * 2, this.pos + extra));
    next.set(this.buf);
    this.buf = next;
    this.view = new DataView(this.buf.buffer);
  }

  writeU32(val) {
    this.ensure(4);
    this.view.setUint32(this.pos, val >>> 0, true);
    this.pos += 4;
  }

  writeU64(val) {
    this.ensure(8);
    this.view.setBigUint64(this.pos, BigInt(val), true);
    this.pos += 8;
  }

  writeString(str) {
    const bytes = encoder.encode(str);
    this.writeU64(bytes.length);
    this.ensure(bytes.length);
    this.buf.set(bytes, this.pos);
    this.pos += bytes.length;
  }

  writePadTo(targetOffset) {
    if (targetOffset <= this.pos) return;
    const pad = targetOffset - this.pos;
    this.ensure(pad);
    this.buf.fill(0, this.pos, targetOffset);
    this.pos = targetOffset;
  }

  writeF32Array(arr) {
    const byteLen = arr.length * 4;
    this.ensure(byteLen);
    for (let i = 0; i < arr.length; i++) {
      this.view.setFloat32(this.pos + i * 4, Math.fround(arr[i] ?? 0.0), true);
    }
    this.pos += byteLen;
  }

  toUint8Array() {
    return this.buf.slice(0, this.pos);
  }
}

function uniqueTensorName(base, used) {
  const clean = String(base || 'weight')
    .replace(/[^A-Za-z0-9_]/g, '_')
    .slice(0, 56);
  if (!used.has(clean)) {
    used.add(clean);
    return clean;
  }
  let idx = 2;
  while (used.has(`${clean}_${idx}`)) idx++;
  const res = `${clean}_${idx}`.slice(0, 64);
  used.add(res);
  return res;
}

/**
 * Dynamically compiles all Float32 weight/bias tensors and active topology JSON
 * of ANY valid graph (Template OR Custom Free-Mode NN) into a 32-byte-aligned GGUF v3 binary.
 */
export function encodeGgufModel(graph = null) {
  const activeGraph = graph || createTemplateGraph();
  const val = validateGraph(activeGraph);
  if (!val.valid) {
    throw new Error('GGUF compilation blocked: invalid DAG or tensor shape mismatch');
  }

  let tensorSpecs = [];
  let topologyJson = REF_TOPOLOGY_JSON;
  let modelName = 'PlexInV_Tplax_Core';

  if (isUnmodifiedReferenceTemplate(activeGraph)) {
    const w = REFERENCE_WEIGHTS;
    tensorSpecs = [
      { name: 'W_sens', dims: [4, 4], data: Float32Array.from(w.W_sens) },
      { name: 'b_sens', dims: [1, 4], data: Float32Array.from(w.b_sens) },
      { name: 'W_rec', dims: [4, 4], data: Float32Array.from(w.W_rec) },
      { name: 'W_mech', dims: [4, 4], data: Float32Array.from(w.W_mech) },
      { name: 'b_mech', dims: [1, 4], data: Float32Array.from(w.b_mech) },
      { name: 'W_act', dims: [4, 4], data: Float32Array.from(w.W_act) },
      { name: 'b_act', dims: [1, 4], data: Float32Array.from(w.b_act) }
    ];
  } else {
    modelName = activeGraph.mode === 'template' ? 'PlexInV_Tplax_Modified' : 'PlexInV_Custom_NN';
    const usedNames = new Set();
    const nodeMap = new Map(activeGraph.nodes.map((n) => [n.id, n]));

    for (const id of val.topoOrder) {
      const n = nodeMap.get(id);
      if (!n) continue;
      if (n.op === 'Linear') {
        const inEdges = val.incomingActive.get(n.id) || [];
        const hasChannelEdges = inEdges.some((e) => typeof e.channelIndex === 'number');
        const wCopy = new Float32Array(n.inDim * n.outDim);
        for (let r = 0; r < n.inDim; r++) {
          let mult = 1.0;
          if (hasChannelEdges) {
            mult = 0.0;
            for (const e of inEdges) {
              if (e.state !== 'active') continue;
              if (typeof e.channelIndex === 'number') {
                if (e.channelIndex === r) mult += Math.fround(e.weight ?? 1.0);
              } else {
                mult += Math.fround(e.weight ?? 1.0);
              }
            }
          }
          for (let c = 0; c < n.outDim; c++) {
            wCopy[r * n.outDim + c] = Math.fround((n.W?.[r * n.outDim + c] ?? 0.0) * mult);
          }
        }
        tensorSpecs.push({
          name: uniqueTensorName(n.weightName || `${n.id}.weight`, usedNames),
          dims: [n.inDim, n.outDim],
          data: wCopy
        });
        if (n.useBias !== false) {
          const bCopy = Float32Array.from({ length: n.outDim }, (_, i) => Math.fround(n.b?.[i] ?? 0.0));
          tensorSpecs.push({
            name: uniqueTensorName(n.biasName || `${n.id}.bias`, usedNames),
            dims: [1, n.outDim],
            data: bCopy
          });
        }
      } else if (n.op === 'Activation' && n.subtype === 'Clip') {
        tensorSpecs.push({
          name: uniqueTensorName(`${n.id}.clip_bounds`, usedNames),
          dims: [1, 2],
          data: new Float32Array([Math.fround(n.clipMin ?? 0.0), Math.fround(n.clipMax ?? 1.0)])
        });
      }
    }

    if (tensorSpecs.length === 0) {
      const firstIn = activeGraph.nodes.find((n) => n.op === 'Input') || activeGraph.nodes[0];
      const vec = firstIn?.values || [0.0];
      tensorSpecs.push({
        name: 'input_seed',
        dims: [1, vec.length],
        data: Float32Array.from(vec, (v) => Math.fround(v))
      });
    }

    topologyJson = JSON.stringify({
      mode: activeGraph.mode,
      layers: activeGraph.layers.map((l) => ({ id: l.id, name: l.name, kind: l.kind })),
      nodes: activeGraph.nodes.map((n) => ({
        id: n.id,
        label: n.label,
        layerId: n.layerId,
        op: n.op,
        subtype: n.subtype || null,
        inDim: n.inDim,
        outDim: n.outDim
      })),
      edges: val.activeEdges.map((e) => ({
        src: e.src,
        dst: e.dst,
        weight: Math.fround(e.weight ?? 1.0),
        is_feedback: Boolean(e.is_feedback)
      }))
    });
  }

  const kvs = [
    { key: 'general.architecture', type: GGUF_TYPE_STRING, value: 'tplexity_graph' },
    { key: 'general.name', type: GGUF_TYPE_STRING, value: modelName },
    { key: 'general.author', type: GGUF_TYPE_STRING, value: 'Michael Barlozewski' },
    { key: 'general.alignment', type: GGUF_TYPE_UINT32, value: GGUF_ALIGNMENT },
    { key: 'tplexity.opset_version', type: GGUF_TYPE_UINT32, value: 17 },
    { key: 'tplexity.topology_json', type: GGUF_TYPE_STRING, value: topologyJson }
  ];

  let relOffset = 0;
  const tensorOffsets = [];
  for (let i = 0; i < tensorSpecs.length; i++) {
    tensorOffsets.push(relOffset);
    relOffset = alignOffset(relOffset + tensorSpecs[i].data.length * 4, GGUF_ALIGNMENT);
  }

  const w = new ByteWriter(2048);
  w.writeU32(GGUF_MAGIC);
  w.writeU32(GGUF_VERSION);
  w.writeU64(tensorSpecs.length);
  w.writeU64(kvs.length);

  for (let i = 0; i < kvs.length; i++) {
    const kv = kvs[i];
    w.writeString(kv.key);
    w.writeU32(kv.type);
    if (kv.type === GGUF_TYPE_UINT32) w.writeU32(kv.value);
    else w.writeString(kv.value);
  }

  for (let i = 0; i < tensorSpecs.length; i++) {
    const t = tensorSpecs[i];
    w.writeString(t.name);
    w.writeU32(t.dims.length);
    for (let d = 0; d < t.dims.length; d++) w.writeU64(t.dims[d]);
    w.writeU32(GGML_TYPE_F32);
    w.writeU64(tensorOffsets[i]);
  }

  const dataStart = alignOffset(w.pos, GGUF_ALIGNMENT);
  w.writePadTo(dataStart);

  for (let i = 0; i < tensorSpecs.length; i++) {
    const targetPos = dataStart + tensorOffsets[i];
    w.writePadTo(targetPos);
    w.writeF32Array(tensorSpecs[i].data);
    const slotEnd = alignOffset(w.pos, GGUF_ALIGNMENT);
    w.writePadTo(slotEnd);
  }

  return w.toUint8Array();
}

/**
 * Independent GGUF v3 binary decoder verifying magic, 32-byte alignment,
 * metadata KVs, parsed topology_json, and decoded Float32 tensor arrays.
 */
export function decodeGgufSummary(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let pos = 0;

  const readU32 = () => {
    const v = view.getUint32(pos, true);
    pos += 4;
    return v;
  };
  const readU64 = () => {
    const v = Number(view.getBigUint64(pos, true));
    pos += 8;
    return v;
  };
  const readString = () => {
    const len = readU64();
    const s = decoder.decode(bytes.subarray(pos, pos + len));
    pos += len;
    return s;
  };

  const magic = decoder.decode(bytes.subarray(0, 4));
  pos = 4;
  const version = readU32();
  const tensorCount = readU64();
  const kvCount = readU64();

  const metadata = {};
  for (let i = 0; i < kvCount; i++) {
    const key = readString();
    const type = readU32();
    if (type === GGUF_TYPE_UINT32) metadata[key] = readU32();
    else if (type === GGUF_TYPE_STRING) metadata[key] = readString();
    else throw new Error(`Unsupported GGUF metadata type ${type} for ${key}`);
  }

  const alignment = metadata['general.alignment'] ?? 32;
  const rawTensors = [];
  for (let i = 0; i < tensorCount; i++) {
    const name = readString();
    const nDims = readU32();
    const dims = [];
    for (let d = 0; d < nDims; d++) dims.push(readU64());
    const ggmlType = readU32();
    const relOffset = readU64();
    rawTensors.push({ name, dims, ggmlType, relOffset });
  }

  const dataStart = alignOffset(pos, alignment);
  let allOffsetsAligned = dataStart % alignment === 0;
  const tensors = rawTensors.map((t) => {
    if (t.relOffset % alignment !== 0) allOffsetsAligned = false;
    const elemCount = t.dims.reduce((acc, d) => acc * d, 1);
    const values = [];
    const base = dataStart + t.relOffset;
    for (let k = 0; k < elemCount; k++) {
      values.push(view.getFloat32(base + k * 4, true));
    }
    return { ...t, values };
  });

  let parsedTopology = null;
  if (typeof metadata['tplexity.topology_json'] === 'string') {
    try {
      parsedTopology = JSON.parse(metadata['tplexity.topology_json']);
    } catch {
      parsedTopology = null;
    }
  }

  return {
    byteLength: bytes.length,
    magic,
    version,
    tensorCount,
    kvCount,
    alignment,
    dataStart,
    alignedOk: allOffsetsAligned,
    firstWeight: tensors[0]?.values?.[0] ?? null,
    tensors,
    metadata,
    parsedTopology
  };
}
