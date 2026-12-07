// [2026-12-07] [TPlexity, DAG, Kahn, ShapeValidator, O_VE] - Organized by Gemini

/**
 * Validates any Template or Free-Mode neural network graph in O(V + E) time:
 * 1) Filters active | paused | cut edges
 * 2) Checks tensor shape compatibility ([1, D] & [1, 1] broadcast on Add)
 * 3) Runs Kahn's topological sort with StateDelay temporal feedback port handling
 * 4) Identifies illegal cycle nodes and isolated nodes
 */
export function validateGraph(graph) {
  const nodes = graph?.nodes ?? [];
  const edges = graph?.edges ?? [];
  const nodeCount = nodes.length;

  const nodeMap = new Map();
  const inDegree = new Map();
  const adj = new Map();
  const incidentActive = new Map();
  const incomingActive = new Map();
  const feedbackSources = new Map(); // stateDelayNodeId -> edge

  for (let i = 0; i < nodeCount; i++) {
    const n = nodes[i];
    nodeMap.set(n.id, n);
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
    incidentActive.set(n.id, 0);
    incomingActive.set(n.id, []);
  }

  let activeCount = 0;
  let pausedCount = 0;
  let cutCount = 0;
  const shapeErrors = [];
  const activeEdges = [];

  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    if (!e) continue;
    if (e.state === 'paused') {
      pausedCount++;
      continue;
    }
    if (e.state === 'cut') {
      cutCount++;
      continue;
    }

    const src = nodeMap.get(e.src);
    const dst = nodeMap.get(e.dst);
    if (!src || !dst) {
      shapeErrors.push(`${e.src} -> ${e.dst} (missing node)`);
      continue;
    }

    activeCount++;
    activeEdges.push(e);
    incidentActive.set(src.id, incidentActive.get(src.id) + 1);
    incidentActive.set(dst.id, incidentActive.get(dst.id) + 1);

    const isTemporalFeedback = Boolean(e.is_feedback && dst.op === 'StateDelay');
    if (isTemporalFeedback) {
      if (src.outDim !== dst.outDim) {
        shapeErrors.push(`${src.label} [1,${src.outDim}] -> ${dst.label} [1,${dst.outDim}]`);
      }
      feedbackSources.set(dst.id, e);
      continue;
    }

    if (dst.op === 'Input') {
      shapeErrors.push(`${src.label} -> ${dst.label} (Input cannot take upstream wire)`);
      continue;
    }

    if (dst.op === 'StateDelay' && !e.is_feedback) {
      // Direct wire into StateDelay acts as temporal feedback port if dimensions match
      if (src.outDim !== dst.outDim) {
        shapeErrors.push(`${src.label} [1,${src.outDim}] -> ${dst.label} [1,${dst.outDim}]`);
      }
      feedbackSources.set(dst.id, e);
      continue;
    }

    // Shape checks for combinational ops
    if (dst.op === 'Add') {
      const okBroadcast = src.outDim === dst.outDim || src.outDim === 1;
      if (!okBroadcast) {
        shapeErrors.push(`${src.label} [1,${src.outDim}] -> ${dst.label} [1,${dst.outDim}]`);
      }
    } else {
      if (src.outDim !== dst.inDim) {
        shapeErrors.push(`${src.label} [1,${src.outDim}] != ${dst.label} in [1,${dst.inDim}]`);
      }
    }

    incomingActive.get(dst.id).push(e);
    adj.get(src.id).push(dst.id);
    inDegree.set(dst.id, inDegree.get(dst.id) + 1);
  }

  // Kahn's topological sort O(V + E) using cursor queue (zero shift() overhead)
  const queue = [];
  for (let i = 0; i < nodeCount; i++) {
    const id = nodes[i].id;
    if (inDegree.get(id) === 0) queue.push(id);
  }

  const topoOrder = [];
  let head = 0;
  while (head < queue.length) {
    const u = queue[head++];
    topoOrder.push(u);
    const neighbors = adj.get(u);
    for (let i = 0; i < neighbors.length; i++) {
      const v = neighbors[i];
      const nextDeg = inDegree.get(v) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  const cycleNodes = [];
  const hasCycle = topoOrder.length < nodeCount;
  if (hasCycle) {
    for (let i = 0; i < nodeCount; i++) {
      const id = nodes[i].id;
      if (inDegree.get(id) > 0) cycleNodes.push(id);
    }
  }

  const isolatedNodes = [];
  if (nodeCount > 1) {
    for (let i = 0; i < nodeCount; i++) {
      const n = nodes[i];
      if (incidentActive.get(n.id) === 0) isolatedNodes.push(n.id);
    }
  }

  const valid = !hasCycle && shapeErrors.length === 0;
  return {
    valid,
    exportBlocked: !valid,
    hasCycle,
    topoOrder,
    cycleNodes,
    shapeErrors,
    isolatedNodes,
    activeEdges,
    incomingActive,
    feedbackSources,
    activeCount,
    pausedCount,
    cutCount
  };
}
