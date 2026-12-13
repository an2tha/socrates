function buildTopicDag(rawSteps = []) {
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) {
    return { nodes: [], edges: [], steps: [] };
  }

  const normalized = rawSteps.map((step, idx) => ({
    ...step,
    id: step?.id || `step-${idx + 1}`,
    title: step?.title || `Step ${idx + 1}`,
  }));

  const validIds = new Set(normalized.map((s) => s.id));

  // Initial prereq normalization: filter to valid existing IDs, deduplicate, disallow self-loops.
  const prereqMap = new Map();
  normalized.forEach((step, idx) => {
    const rawPrereqs = Array.isArray(step.prereqIds) ? step.prereqIds : [];
    const cleaned = [];
    const seen = new Set();
    for (const pid of rawPrereqs) {
      if (typeof pid === 'string' && pid !== step.id && validIds.has(pid) && !seen.has(pid)) {
        seen.add(pid);
        cleaned.push(pid);
      }
    }
    if (cleaned.length === 0 && idx > 0) {
      cleaned.push(normalized[idx - 1].id);
    }
    prereqMap.set(step.id, cleaned);
  });

  // Break any cycles using DFS over dependency graph (step -> prereqs).
  // If following step -> prereq hits a node currently on the recursion stack, drop that prereq.
  const visited = new Set();
  const visiting = new Set();

  function breakCycles(stepId) {
    if (visited.has(stepId)) return;
    visiting.add(stepId);
    const prereqs = prereqMap.get(stepId) || [];
    const kept = [];
    for (const pid of prereqs) {
      if (visiting.has(pid)) {
        // Cycle detected: drop this edge
        continue;
      }
      breakCycles(pid);
      kept.push(pid);
    }
    prereqMap.set(stepId, kept);
    visiting.delete(stepId);
    visited.add(stepId);
  }

  for (const step of normalized) {
    breakCycles(step.id);
  }

  // Compute topological depth (longest path from any root).
  const depthMemo = new Map();
  function computeDepth(stepId) {
    if (depthMemo.has(stepId)) return depthMemo.get(stepId);
    const prereqs = prereqMap.get(stepId) || [];
    if (prereqs.length === 0) {
      depthMemo.set(stepId, 0);
      return 0;
    }
    let maxParent = 0;
    for (const pid of prereqs) {
      const d = computeDepth(pid);
      if (d > maxParent) maxParent = d;
    }
    const depth = maxParent + 1;
    depthMemo.set(stepId, depth);
    return depth;
  }

  const steps = normalized.map((step) => ({
    ...step,
    prereqIds: prereqMap.get(step.id) || [],
  }));

  const nodes = steps.map((step) => ({
    id: step.id,
    title: step.title,
    prereqIds: step.prereqIds,
    depth: computeDepth(step.id),
  }));

  const edges = [];
  for (const step of steps) {
    for (const pid of step.prereqIds) {
      edges.push({ from: pid, to: step.id });
    }
  }

  return { nodes, edges, steps };
}

function findMissingPrerequisite(rawSteps = [], checkpoints = {}, currentStepId) {
  if (!currentStepId || !Array.isArray(rawSteps) || rawSteps.length === 0) {
    return null;
  }

  const { steps } = buildTopicDag(rawSteps);
  const stepMap = new Map(steps.map((s) => [s.id, s]));
  const current = stepMap.get(currentStepId);
  if (!current) return null;

  // Collect all transitive prerequisites via BFS.
  const ancestors = new Set();
  const queue = [...(current.prereqIds || [])];
  while (queue.length > 0) {
    const pid = queue.shift();
    if (ancestors.has(pid) || pid === currentStepId) continue;
    const prereqStep = stepMap.get(pid);
    if (!prereqStep) continue;
    ancestors.add(pid);
    for (const nextPid of prereqStep.prereqIds || []) {
      if (!ancestors.has(nextPid)) {
        queue.push(nextPid);
      }
    }
  }

  if (ancestors.size === 0) return null;

  const cp = checkpoints || {};
  // Return the earliest unmastered prerequisite in curriculum order.
  for (const step of steps) {
    if (!ancestors.has(step.id)) continue;
    const requiresCheck = step.requiresCheck !== false;
    const isMastered = cp[step.id]?.verdict === 'strong';
    if (requiresCheck && !isMastered) {
      return step;
    }
  }

  return null;
}

function getDagStatus(rawSteps = [], checkpoints = {}, activeStepId = null) {
  const { nodes, edges, steps } = buildTopicDag(rawSteps);
  const stepMap = new Map(steps.map((s) => [s.id, s]));
  const cp = checkpoints || {};

  const isPrereqSatisfied = (pid) => {
    const step = stepMap.get(pid);
    if (!step) return true;
    if (step.requiresCheck === false) return true;
    return cp[pid]?.verdict === 'strong';
  };

  const statusNodes = nodes.map((node) => {
    const isMastered = cp[node.id]?.verdict === 'strong';
    let status;
    if (isMastered) {
      status = 'mastered';
    } else if (node.id === activeStepId) {
      status = 'current';
    } else if (node.prereqIds.every(isPrereqSatisfied)) {
      status = 'available';
    } else {
      status = 'locked';
    }
    return {
      id: node.id,
      title: node.title,
      prereqIds: node.prereqIds,
      status,
    };
  });

  return { nodes: statusNodes, edges };
}

module.exports = {
  buildTopicDag,
  findMissingPrerequisite,
  getDagStatus,
};
