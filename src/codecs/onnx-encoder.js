// [2026-12-07] [TPlexity, ONNX, DynamicCompiler, Protobuf3, Opset17] - Organized by Gemini

import { validateGraph } from '../core/dag-validator.js';
import { REFERENCE_WEIGHTS, createTemplateGraph, isUnmodifiedReferenceTemplate } from '../core/plex-model.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function pushVarint(out, n) {
  let v = BigInt.asUintN(64, BigInt(n));
  while (v >= 0x80n) {
    out.push(Number((v & 0x7fn) | 0x80n));
    v >>= 7n;
  }
  out.push(Number(v));
}

function pushTag(out, field, wireType) {
  pushVarint(out, (field << 3) | wireType);
}

function pushIntField(out, field, val) {
  pushTag(out, field, 0);
  pushVarint(out, val);
}

function pushBytesField(out, field, bytes) {
  pushTag(out, field, 2);
  pushVarint(out, bytes.length);
  for (let i = 0; i < bytes.length; i++) out.push(bytes[i]);
}

function pushStringField(out, field, str) {
  pushBytesField(out, field, encoder.encode(str));
}

function pushPackedIntField(out, field, arr) {
  const buf = [];
  for (let i = 0; i < arr.length; i++) pushVarint(buf, arr[i]);
  pushBytesField(out, field, buf);
}

function encodeFloat32Raw(values) {
  const bytes = new Uint8Array(values.length * 4);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < values.length; i++) {
    view.setFloat32(i * 4, Math.fround(values[i] ?? 0.0), true);
  }
  return bytes;
}

function encodeTensorProto(name, dims, values) {
  const out = [];
  if (dims.length > 0) pushPackedIntField(out, 1, dims);
  pushIntField(out, 2, 1); // TensorProto.FLOAT = 1
  pushStringField(out, 8, name);
  pushBytesField(out, 9, encodeFloat32Raw(values));
  return out;
}

function encodeValueInfoProto(name, dims) {
  const shape = [];
  for (let i = 0; i < dims.length; i++) {
    const dim = [];
    pushIntField(dim, 1, dims[i]);
    pushBytesField(shape, 1, dim);
  }
  const tensorType = [];
  pushIntField(tensorType, 1, 1); // elem_type = FLOAT (1)
  pushBytesField(tensorType, 2, shape);

  const typeProto = [];
  pushBytesField(typeProto, 1, tensorType);

  const out = [];
  pushStringField(out, 1, name);
  pushBytesField(out, 2, typeProto);
  return out;
}

function encodeAttrInt(name, val) {
  const out = [];
  pushStringField(out, 1, name);
  pushIntField(out, 3, val);
  pushIntField(out, 20, 2); // AttributeType.INT = 2
  return out;
}

function encodeAttrInts(name, vals) {
  const out = [];
  pushStringField(out, 1, name);
  pushPackedIntField(out, 8, vals);
  pushIntField(out, 20, 7); // AttributeType.INTS = 7
  return out;
}

function encodeNodeProto(opType, inputs, outputs, name, attrs = []) {
  const out = [];
  for (let i = 0; i < inputs.length; i++) pushStringField(out, 1, inputs[i]);
  for (let i = 0; i < outputs.length; i++) pushStringField(out, 2, outputs[i]);
  pushStringField(out, 3, name);
  pushStringField(out, 4, opType);
  for (let i = 0; i < attrs.length; i++) pushBytesField(out, 5, attrs[i]);
  return out;
}

function encodeMetadataProp(key, value) {
  const prop = [];
  pushStringField(prop, 1, key);
  pushStringField(prop, 2, value);
  return prop;
}

function sanitizeId(raw, fallback) {
  const s = String(raw || fallback).replace(/[^A-Za-z0-9_]/g, '_');
  return /^[A-Za-z_]/.test(s) ? s : `t_${s}`;
}

export function getExportOnnxFilename(graph) {
  return isUnmodifiedReferenceTemplate(graph) ? 'Plex.ONNX' : 'PlexInV.onnx';
}

function encodeReferencePlexOnnx() {
  const w = REFERENCE_WEIGHTS;
  const nodes = [
    encodeNodeProto('MatMul', ['sensor_input', 'W_sens'], ['sens_proj'], 'l1_sens_matmul'),
    encodeNodeProto('Add', ['sens_proj', 'b_sens'], ['sens_bias'], 'l1_sens_bias'),
    encodeNodeProto('MatMul', ['state_in', 'W_rec'], ['rec_proj'], 'l1_rec_matmul'),
    encodeNodeProto('Add', ['sens_bias', 'rec_proj'], ['pept_pre'], 'l1_pept_sum'),
    encodeNodeProto('Sigmoid', ['pept_pre'], ['state_out'], 'l1_pept_sigmoid'),
    encodeNodeProto('MatMul', ['state_out', 'W_mech'], ['mech_proj'], 'l2_mech_matmul'),
    encodeNodeProto('Add', ['mech_proj', 'b_mech'], ['mech_bias'], 'l2_mech_bias'),
    encodeNodeProto('Relu', ['mech_bias'], ['mech_relu'], 'l2_mech_relu'),
    encodeNodeProto('Clip', ['mech_relu', 'clip_min', 'clip_max'], ['mech_act'], 'l2_mech_clip'),
    encodeNodeProto('ReduceMean', ['mech_act'], ['flock_scalar'], 'l3_flock_mean', [
      encodeAttrInts('axes', [1]),
      encodeAttrInt('keepdims', 1)
    ]),
    encodeNodeProto('MatMul', ['mech_act', 'W_act'], ['act_proj'], 'l3_act_matmul'),
    encodeNodeProto('Add', ['act_proj', 'b_act'], ['act_bias'], 'l3_act_bias'),
    encodeNodeProto('Add', ['act_bias', 'flock_scalar'], ['act_logits'], 'l3_flock_add'),
    encodeNodeProto('Softmax', ['act_logits'], ['action_probs'], 'l3_act_softmax', [
      encodeAttrInt('axis', -1)
    ])
  ];

  const initializers = [
    encodeTensorProto('W_sens', [4, 4], w.W_sens),
    encodeTensorProto('b_sens', [1, 4], w.b_sens),
    encodeTensorProto('W_rec', [4, 4], w.W_rec),
    encodeTensorProto('W_mech', [4, 4], w.W_mech),
    encodeTensorProto('b_mech', [1, 4], w.b_mech),
    encodeTensorProto('W_act', [4, 4], w.W_act),
    encodeTensorProto('b_act', [1, 4], w.b_act),
    encodeTensorProto('clip_min', [], [w.clipMin]),
    encodeTensorProto('clip_max', [], [w.clipMax])
  ];

  const graphProto = [];
  for (let i = 0; i < nodes.length; i++) pushBytesField(graphProto, 1, nodes[i]);
  pushStringField(graphProto, 2, 'TPlexity_Tplax_Core_Graph');
  for (let i = 0; i < initializers.length; i++) pushBytesField(graphProto, 5, initializers[i]);
  pushBytesField(graphProto, 11, encodeValueInfoProto('sensor_input', [1, 4]));
  pushBytesField(graphProto, 11, encodeValueInfoProto('state_in', [1, 4]));
  pushBytesField(graphProto, 12, encodeValueInfoProto('action_probs', [1, 4]));
  pushBytesField(graphProto, 12, encodeValueInfoProto('state_out', [1, 4]));

  const opsetImport = [];
  pushIntField(opsetImport, 2, 17);

  const model = [];
  pushIntField(model, 1, 8); // ir_version = 8
  pushStringField(model, 2, 'TPlexity-ONNX-GM');
  pushStringField(model, 3, '1.0.0');
  pushStringField(model, 4, 'io.github.tplexity-onnx');
  pushIntField(model, 5, 1);
  // 36-byte doc_string preserves exact 1,585-byte reference size with 3 metadata_props
  pushStringField(model, 6, 'Trichoplax ONNX core (IR 8/Opset 17)');
  pushBytesField(model, 7, graphProto);
  pushBytesField(model, 8, opsetImport);
  pushBytesField(model, 14, encodeMetadataProp('project', 'TPlexity ONNX - GM'));
  pushBytesField(model, 14, encodeMetadataProp('author', 'Michael Barlozewski'));
  pushBytesField(model, 14, encodeMetadataProp('mode', 'template'));

  return new Uint8Array(model);
}

/**
 * Dynamically compiles ANY valid active graph (Template OR Custom multi-layer Free-Mode NN)
 * into a spec-compliant ONNX Protobuf v3 binary (IR Version 8, ai.onnx Opset 17).
 */
export function encodeOnnxModel(graph = null) {
  const activeGraph = graph || createTemplateGraph();
  const val = validateGraph(activeGraph);
  if (!val.valid) {
    throw new Error(
      val.hasCycle
        ? 'ONNX compilation blocked: illegal cycle without StateDelay port'
        : `ONNX compilation blocked: ${val.shapeErrors.join('; ')}`
    );
  }

  if (isUnmodifiedReferenceTemplate(activeGraph)) {
    return encodeReferencePlexOnnx();
  }

  const nodeMap = new Map(activeGraph.nodes.map((n) => [n.id, n]));
  const isolatedSet = new Set(activeGraph.nodes.length > 1 ? val.isolatedNodes : []);
  const usedNames = new Set();

  function uniqueName(base) {
    const clean = sanitizeId(base, 'tensor');
    if (!usedNames.has(clean)) {
      usedNames.add(clean);
      return clean;
    }
    let idx = 2;
    while (usedNames.has(`${clean}_${idx}`)) idx++;
    const res = `${clean}_${idx}`;
    usedNames.add(res);
    return res;
  }

  const onnxNodes = [];
  const onnxInitializers = [];
  const onnxInputs = [];
  const onnxOutputs = [];
  const nodeTensorOut = new Map(); // nodeId -> emitted tensor name
  let lastEmittedNodeId = null;

  // Pre-reserve explicit output names for StateDelay feedback targets
  const feedbackTargetNames = new Map(); // srcNodeId -> desiredOutputTensorName
  val.feedbackSources.forEach((fbEdge, stateNodeId) => {
    const stNode = nodeMap.get(stateNodeId);
    if (!stNode || fbEdge.state !== 'active') return;
    const outName = uniqueName(stNode.outputTensorName || `${stNode.id}_out`);
    feedbackTargetNames.set(`${fbEdge.src}::${stateNodeId}`, {
      outName,
      dim: stNode.outDim,
      weight: Math.fround(fbEdge.weight ?? 1.0),
      srcId: fbEdge.src
    });
  });

  function resolveCombinedInput(n) {
    const inEdges = val.incomingActive.get(n.id) || [];
    const dIn = Math.max(1, n.inDim || n.outDim || 1);

    if (inEdges.length === 0) {
      const zeroName = uniqueName(`zero_${n.id}`);
      onnxInitializers.push(encodeTensorProto(zeroName, [1, dIn], new Array(dIn).fill(0.0)));
      return { tensorName: zeroName, channelMultipliers: null };
    }

    const hasChannelEdges = inEdges.some((e) => typeof e.channelIndex === 'number');
    if (hasChannelEdges && n.op === 'Linear') {
      // Fold per-channel multipliers directly into a copy of W rows; sum distinct source tensors if >1
      const chMult = new Array(dIn).fill(0.0);
      let primarySrcTensor = null;
      for (const e of inEdges) {
        if (e.state !== 'active') continue;
        const st = nodeTensorOut.get(e.src);
        if (st && !primarySrcTensor) primarySrcTensor = st;
        if (typeof e.channelIndex === 'number' && e.channelIndex >= 0 && e.channelIndex < dIn) {
          chMult[e.channelIndex] += Math.fround(e.weight ?? 1.0);
        } else {
          for (let i = 0; i < dIn; i++) chMult[i] += Math.fround(e.weight ?? 1.0);
        }
      }
      if (!primarySrcTensor) {
        const zeroName = uniqueName(`zero_${n.id}`);
        onnxInitializers.push(encodeTensorProto(zeroName, [1, dIn], new Array(dIn).fill(0.0)));
        return { tensorName: zeroName, channelMultipliers: null };
      }
      return { tensorName: primarySrcTensor, channelMultipliers: chMult };
    }

    const scaledInputs = [];
    for (let i = 0; i < inEdges.length; i++) {
      const e = inEdges[i];
      if (e.state !== 'active') continue;
      let srcT = nodeTensorOut.get(e.src);
      if (!srcT) continue;
      const w = Math.fround(e.weight ?? 1.0);
      if (w !== 1.0) {
        const scaleInit = uniqueName(`wscale_${e.id}`);
        const scaledOut = uniqueName(`scaled_${e.id}`);
        onnxInitializers.push(encodeTensorProto(scaleInit, [], [w]));
        onnxNodes.push(encodeNodeProto('Mul', [srcT, scaleInit], [scaledOut], uniqueName(`mul_${e.id}`)));
        srcT = scaledOut;
      }
      scaledInputs.push(srcT);
    }

    if (scaledInputs.length === 0) {
      const zeroName = uniqueName(`zero_${n.id}`);
      onnxInitializers.push(encodeTensorProto(zeroName, [1, dIn], new Array(dIn).fill(0.0)));
      return { tensorName: zeroName, channelMultipliers: null };
    }

    let acc = scaledInputs[0];
    for (let i = 1; i < scaledInputs.length; i++) {
      const sumOut = uniqueName(`${n.id}_acc_${i}`);
      onnxNodes.push(encodeNodeProto('Add', [acc, scaledInputs[i]], [sumOut], uniqueName(`add_${n.id}_${i}`)));
      acc = sumOut;
    }
    return { tensorName: acc, channelMultipliers: null };
  }

  for (let idx = 0; idx < val.topoOrder.length; idx++) {
    const nodeId = val.topoOrder[idx];
    if (isolatedSet.has(nodeId)) continue;
    const n = nodeMap.get(nodeId);
    if (!n) continue;

    if (n.op === 'Input') {
      const inName = uniqueName(n.tensorName || n.id);
      onnxInputs.push(encodeValueInfoProto(inName, [1, n.outDim]));
      nodeTensorOut.set(n.id, inName);
      lastEmittedNodeId = n.id;
      continue;
    }

    if (n.op === 'StateDelay') {
      const stInName = uniqueName(n.tensorName || `${n.id}_in`);
      onnxInputs.push(encodeValueInfoProto(stInName, [1, n.outDim]));
      nodeTensorOut.set(n.id, stInName);
      lastEmittedNodeId = n.id;
      continue;
    }

    const { tensorName: inT, channelMultipliers } = resolveCombinedInput(n);

    if (n.op === 'Linear') {
      const dIn = n.inDim;
      const dOut = n.outDim;
      const wVals = new Float32Array(dIn * dOut);
      for (let r = 0; r < dIn; r++) {
        const mult = channelMultipliers ? channelMultipliers[r] : 1.0;
        for (let c = 0; c < dOut; c++) {
          wVals[r * dOut + c] = Math.fround((n.W?.[r * dOut + c] ?? 0.0) * mult);
        }
      }
      const wName = uniqueName(n.weightName || `${n.id}_W`);
      onnxInitializers.push(encodeTensorProto(wName, [dIn, dOut], wVals));

      if (n.useBias !== false) {
        const mmOut = uniqueName(`${n.id}_mm`);
        onnxNodes.push(encodeNodeProto('MatMul', [inT, wName], [mmOut], uniqueName(`${n.id}_matmul`)));
        const bName = uniqueName(n.biasName || `${n.id}_b`);
        const bVals = Array.from({ length: dOut }, (_, i) => Math.fround(n.b?.[i] ?? 0.0));
        onnxInitializers.push(encodeTensorProto(bName, [1, dOut], bVals));
        const linOut = uniqueName(`${n.id}_out`);
        onnxNodes.push(encodeNodeProto('Add', [mmOut, bName], [linOut], uniqueName(`${n.id}_bias`)));
        nodeTensorOut.set(n.id, linOut);
      } else {
        const mmOut = uniqueName(`${n.id}_out`);
        onnxNodes.push(encodeNodeProto('MatMul', [inT, wName], [mmOut], uniqueName(`${n.id}_matmul`)));
        nodeTensorOut.set(n.id, mmOut);
      }
    } else if (n.op === 'Add') {
      nodeTensorOut.set(n.id, inT);
    } else if (n.op === 'Activation') {
      const sub = n.subtype || 'Relu';
      const outT = uniqueName(n.tensorName && !usedNames.has(sanitizeId(n.tensorName, '')) ? n.tensorName : `${n.id}_out`);
      if (sub === 'Clip') {
        const minName = uniqueName(n.minName || `${n.id}_min`);
        const maxName = uniqueName(n.maxName || `${n.id}_max`);
        onnxInitializers.push(encodeTensorProto(minName, [], [Math.fround(n.clipMin ?? 0.0)]));
        onnxInitializers.push(encodeTensorProto(maxName, [], [Math.fround(n.clipMax ?? 1.0)]));
        onnxNodes.push(encodeNodeProto('Clip', [inT, minName, maxName], [outT], uniqueName(`${n.id}_clip`)));
      } else {
        const opName = sub === 'Sigmoid' ? 'Sigmoid' : sub === 'Tanh' ? 'Tanh' : 'Relu';
        onnxNodes.push(encodeNodeProto(opName, [inT], [outT], uniqueName(`${n.id}_${opName.toLowerCase()}`)));
      }
      nodeTensorOut.set(n.id, outT);
    } else if (n.op === 'ReduceMean') {
      const outT = uniqueName(`${n.id}_mean`);
      onnxNodes.push(
        encodeNodeProto('ReduceMean', [inT], [outT], uniqueName(`${n.id}_reducemean`), [
          encodeAttrInts('axes', n.axes || [1]),
          encodeAttrInt('keepdims', n.keepdims ?? 1)
        ])
      );
      nodeTensorOut.set(n.id, outT);
    } else if (n.op === 'Softmax') {
      const outT = uniqueName(`${n.id}_prob`);
      onnxNodes.push(
        encodeNodeProto('Softmax', [inT], [outT], uniqueName(`${n.id}_softmax`), [
          encodeAttrInt('axis', n.axis ?? -1)
        ])
      );
      nodeTensorOut.set(n.id, outT);
    } else if (n.op === 'Output') {
      const desiredOut = uniqueName(n.tensorName || n.label || `${n.id}_out`);
      onnxNodes.push(encodeNodeProto('Identity', [inT], [desiredOut], uniqueName(`${n.id}_output`)));
      onnxOutputs.push(encodeValueInfoProto(desiredOut, [1, n.outDim]));
      nodeTensorOut.set(n.id, desiredOut);
    }

    lastEmittedNodeId = n.id;
  }

  // Emit StateDelay feedback outputs
  feedbackTargetNames.forEach((fb) => {
    let srcT = nodeTensorOut.get(fb.srcId);
    if (!srcT) return;
    if (fb.weight !== 1.0) {
      const scInit = uniqueName(`fb_scale_${fb.outName}`);
      onnxInitializers.push(encodeTensorProto(scInit, [], [fb.weight]));
      onnxNodes.push(encodeNodeProto('Mul', [srcT, scInit], [fb.outName], uniqueName(`fb_mul_${fb.outName}`)));
    } else if (srcT !== fb.outName) {
      onnxNodes.push(encodeNodeProto('Identity', [srcT], [fb.outName], uniqueName(`fb_id_${fb.outName}`)));
    }
    onnxOutputs.push(encodeValueInfoProto(fb.outName, [1, fb.dim]));
  });

  // Ensure at least one GraphProto.output even if user omitted an explicit Output block
  if (onnxOutputs.length === 0 && lastEmittedNodeId) {
    const sinkNode = nodeMap.get(lastEmittedNodeId);
    const sinkTensor = nodeTensorOut.get(lastEmittedNodeId);
    if (sinkNode && sinkTensor) {
      onnxOutputs.push(encodeValueInfoProto(sinkTensor, [1, sinkNode.outDim]));
    }
  }

  const graphProto = [];
  for (let i = 0; i < onnxNodes.length; i++) pushBytesField(graphProto, 1, onnxNodes[i]);
  pushStringField(
    graphProto,
    2,
    activeGraph.mode === 'template' ? 'TPlexity_Tplax_Modified_Graph' : 'TPlexity_Custom_NN_Graph'
  );
  for (let i = 0; i < onnxInitializers.length; i++) pushBytesField(graphProto, 5, onnxInitializers[i]);
  for (let i = 0; i < onnxInputs.length; i++) pushBytesField(graphProto, 11, onnxInputs[i]);
  for (let i = 0; i < onnxOutputs.length; i++) pushBytesField(graphProto, 12, onnxOutputs[i]);

  const opsetImport = [];
  pushIntField(opsetImport, 2, 17);

  const modeTag = activeGraph.mode === 'template' ? 'template' : 'custom';
  const model = [];
  pushIntField(model, 1, 8);
  pushStringField(model, 2, 'TPlexity-ONNX-GM');
  pushStringField(model, 3, '0.2.0');
  pushStringField(model, 4, 'io.github.tplexity-onnx');
  pushIntField(model, 5, 2);
  pushStringField(model, 6, 'TPlexity ONNX - GM dynamic Opset-17 neural graph');
  pushBytesField(model, 7, graphProto);
  pushBytesField(model, 8, opsetImport);
  pushBytesField(model, 14, encodeMetadataProp('project', 'TPlexity ONNX - GM'));
  pushBytesField(model, 14, encodeMetadataProp('author', 'Michael Barlozewski'));
  pushBytesField(model, 14, encodeMetadataProp('mode', modeTag));

  return new Uint8Array(model);
}

function readVarint(bytes, state) {
  let result = 0n;
  let shift = 0n;
  while (state.pos < bytes.length) {
    const b = BigInt(bytes[state.pos++]);
    result |= (b & 0x7fn) << shift;
    if ((b & 0x80n) === 0n) return result;
    shift += 7n;
  }
  throw new Error('Unexpected EOF while reading Protobuf varint');
}

function parseFields(bytes, start = 0, end = bytes.length) {
  const fields = [];
  const state = { pos: start };
  while (state.pos < end) {
    const tag = Number(readVarint(bytes, state));
    const fieldNo = tag >>> 3;
    const wire = tag & 0x07;
    if (wire === 0) {
      fields.push({ fieldNo, wire, value: readVarint(bytes, state) });
    } else if (wire === 2) {
      const len = Number(readVarint(bytes, state));
      const slice = bytes.subarray(state.pos, state.pos + len);
      state.pos += len;
      fields.push({ fieldNo, wire, value: slice });
    } else {
      throw new Error(`Unsupported wire type ${wire} on field ${fieldNo}`);
    }
  }
  return fields;
}

/**
 * Independent Protobuf v3 ONNX wire decoder inspecting all nodes, attributes,
 * inputs/outputs, metadata_props, and decoded Float32 initializer values.
 */
export function decodeOnnxSummary(bytes) {
  const top = parseFields(bytes);
  let irVersion = 0;
  let producerName = '';
  let opset = 0;
  let graphBytes = null;
  const metadata = {};

  for (const f of top) {
    if (f.fieldNo === 1) irVersion = Number(f.value);
    else if (f.fieldNo === 2) producerName = decoder.decode(f.value);
    else if (f.fieldNo === 8) {
      for (const op of parseFields(f.value)) {
        if (op.fieldNo === 2) opset = Number(op.value);
      }
    } else if (f.fieldNo === 7) {
      graphBytes = f.value;
    } else if (f.fieldNo === 14) {
      let k = '';
      let v = '';
      for (const kv of parseFields(f.value)) {
        if (kv.fieldNo === 1) k = decoder.decode(kv.value);
        else if (kv.fieldNo === 2) v = decoder.decode(kv.value);
      }
      metadata[k] = v;
    }
  }

  let graphName = '';
  const nodes = [];
  const initializers = [];
  const inputs = [];
  const outputs = [];
  let reduceMeanAxes = null;
  let softmaxAxis = null;

  if (graphBytes) {
    for (const gf of parseFields(graphBytes)) {
      if (gf.fieldNo === 1) {
        let opType = '';
        let nodeName = '';
        const nodeInputs = [];
        const nodeOutputs = [];
        const attrs = [];
        for (const nf of parseFields(gf.value)) {
          if (nf.fieldNo === 1) nodeInputs.push(decoder.decode(nf.value));
          else if (nf.fieldNo === 2) nodeOutputs.push(decoder.decode(nf.value));
          else if (nf.fieldNo === 3) nodeName = decoder.decode(nf.value);
          else if (nf.fieldNo === 4) opType = decoder.decode(nf.value);
          else if (nf.fieldNo === 5) attrs.push(parseFields(nf.value));
        }
        if (opType === 'ReduceMean') {
          for (const attr of attrs) {
            let aName = '';
            let intsBytes = null;
            for (const af of attr) {
              if (af.fieldNo === 1) aName = decoder.decode(af.value);
              else if (af.fieldNo === 8) intsBytes = af.value;
            }
            if (aName === 'axes' && intsBytes) {
              const st = { pos: 0 };
              reduceMeanAxes = [];
              while (st.pos < intsBytes.length) {
                reduceMeanAxes.push(Number(readVarint(intsBytes, st)));
              }
            }
          }
        }
        if (opType === 'Softmax') {
          for (const attr of attrs) {
            let aName = '';
            let iVal = null;
            for (const af of attr) {
              if (af.fieldNo === 1) aName = decoder.decode(af.value);
              else if (af.fieldNo === 3) iVal = BigInt.asIntN(64, af.value);
            }
            if (aName === 'axis') softmaxAxis = iVal;
          }
        }
        nodes.push({ opType, nodeName, inputs: nodeInputs, outputs: nodeOutputs });
      } else if (gf.fieldNo === 2) {
        graphName = decoder.decode(gf.value);
      } else if (gf.fieldNo === 5) {
        let tName = '';
        let raw = null;
        const dims = [];
        for (const tf of parseFields(gf.value)) {
          if (tf.fieldNo === 1 && tf.wire === 2) {
            const st = { pos: 0 };
            while (st.pos < tf.value.length) dims.push(Number(readVarint(tf.value, st)));
          } else if (tf.fieldNo === 1 && tf.wire === 0) {
            dims.push(Number(tf.value));
          } else if (tf.fieldNo === 8) {
            tName = decoder.decode(tf.value);
          } else if (tf.fieldNo === 9) {
            raw = tf.value;
          }
        }
        const values = [];
        if (raw && raw.length >= 4) {
          const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
          for (let offset = 0; offset + 4 <= raw.byteLength; offset += 4) {
            values.push(dv.getFloat32(offset, true));
          }
        }
        initializers.push({
          name: tName,
          dims,
          byteLength: raw ? raw.length : 0,
          firstFloat: values[0] ?? null,
          values
        });
      } else if (gf.fieldNo === 11) {
        for (const vf of parseFields(gf.value)) {
          if (vf.fieldNo === 1) inputs.push(decoder.decode(vf.value));
        }
      } else if (gf.fieldNo === 12) {
        for (const vf of parseFields(gf.value)) {
          if (vf.fieldNo === 1) outputs.push(decoder.decode(vf.value));
        }
      }
    }
  }

  return {
    byteLength: bytes.length,
    irVersion,
    producerName,
    opset,
    graphName,
    nodeCount: nodes.length,
    nodes,
    initializerCount: initializers.length,
    initializers,
    inputs,
    outputs,
    reduceMeanAxes,
    softmaxAxis,
    firstWeight: initializers[0]?.firstFloat ?? null,
    metadata
  };
}
