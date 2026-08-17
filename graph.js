/**
 * graph.js
 * Algorithmic core for node-link tree generation, coordinate calculation,
 * seeded PRNG, BFS/DFS traversal ordering, and path sampling.
 */

const CANVAS_WIDTH = 760;
const CANVAS_HEIGHT = 440;

/**
 * Mulberry32 PRNG function
 */
function createSeededRandom(seed) {
  let s = seed >>> 0;
  return function() {
    let t = (s += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Computes tree graph data deterministically using a seed.
 * Calculates balanced top-down coordinates centered over child subtrees.
 */
function generateTreeStructure(layers, branchFactor, isVariableBranches, seed = 420123, customNodeRadius, customRibbonWidth) {
  const rand = createSeededRandom(seed);
  const nodes = [];
  const links = [];

  const nodesByLayer = [];
  for (let l = 1; l <= layers; l++) {
    nodesByLayer[l] = [];
  }

  // Layer 1: Root Node
  const root = {
    id: 0,
    depth: 1,
    parentId: null,
    children: []
  };
  nodes.push(root);
  nodesByLayer[1].push(root);

  let nextId = 1;

  for (let l = 1; l < layers; l++) {
    for (const parent of nodesByLayer[l]) {
      const numChildren = isVariableBranches
        ? Math.floor(rand() * 5) + 1
        : branchFactor;

      for (let b = 0; b < numChildren; b++) {
        const childNode = {
          id: nextId++,
          depth: l + 1,
          parentId: parent.id,
          children: []
        };
        parent.children.push(childNode.id);
        nodes.push(childNode);
        nodesByLayer[l + 1].push(childNode);
        links.push({
          source: parent.id,
          target: childNode.id,
          sourceDepth: l,
          targetDepth: l + 1
        });
      }
    }
  }

  const paddingTop = 48;
  const paddingBottom = 48;
  const paddingLeft = 40;
  const paddingRight = 40;
  const usableWidth = CANVAS_WIDTH - paddingLeft - paddingRight;
  const usableHeight = CANVAS_HEIGHT - paddingTop - paddingBottom;

  const yCoords = {};
  for (let l = 1; l <= layers; l++) {
    if (layers === 1) {
      yCoords[l] = CANVAS_HEIGHT / 2;
    } else {
      yCoords[l] = paddingTop + ((l - 1) / (layers - 1)) * usableHeight;
    }
  }

  // Position leaves evenly across usable horizontal span
  const leafNodes = nodesByLayer[layers] || [];
  const numLeaves = leafNodes.length;
  leafNodes.forEach((leaf, idx) => {
    if (numLeaves <= 1) {
      leaf.x = CANVAS_WIDTH / 2;
    } else {
      leaf.x = paddingLeft + (idx / (numLeaves - 1)) * usableWidth;
    }
    leaf.y = yCoords[layers];
  });

  // Bottom-up centering: each parent sits at the exact average x of its children
  for (let l = layers - 1; l >= 1; l--) {
    (nodesByLayer[l] || []).forEach(node => {
      node.y = yCoords[l];
      if (node.children.length > 0) {
        const childXSum = node.children.reduce((sum, cid) => sum + nodes[cid].x, 0);
        node.x = childXSum / node.children.length;
      } else {
        node.x = CANVAS_WIDTH / 2;
      }
    });
  }

  let nodeRadius = customNodeRadius !== undefined ? customNodeRadius : 5.5;
  let ribbonWidth = customRibbonWidth !== undefined ? customRibbonWidth : 8.5;

  return {
    nodes,
    links,
    leafNodes,
    nodeRadius,
    ribbonWidth,
    yCoords,
    layers
  };
}

/**
 * Generates 1 to 10 random root-to-leaf paths deterministically using seed
 */
function sampleRootToLeafPaths(nodes, requestedCount = 2, seed = 420123) {
  if (nodes.length <= 1) {
    return new Set([0]);
  }

  const rand = createSeededRandom(seed);
  const leaves = nodes.filter(n => n.children.length === 0);
  const sampleCount = Math.min(leaves.length, requestedCount);

  // Deterministic Fisher-Yates shuffle of leaves using PRNG
  const shuffledLeaves = [...leaves];
  for (let i = shuffledLeaves.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [shuffledLeaves[i], shuffledLeaves[j]] = [shuffledLeaves[j], shuffledLeaves[i]];
  }

  const chosenLeaves = shuffledLeaves.slice(0, sampleCount);

  const sampledNodeIds = new Set();
  chosenLeaves.forEach(leaf => {
    let curr = leaf;
    while (curr != null) {
      sampledNodeIds.add(curr.id);
      curr = curr.parentId !== null ? nodes[curr.parentId] : null;
    }
  });

  return sampledNodeIds;
}

/**
 * Computes traversal order (Breadth-First or Depth-First)
 */
function computeTraversal(nodes, mode = 'bfs') {
  if (nodes.length === 0) return [];
  if (mode === 'bfs') {
    return nodes.map(n => n.id);
  }

  const dfsOrder = [];
  function traverse(nodeId) {
    dfsOrder.push(nodeId);
    const node = nodes[nodeId];
    node.children.forEach(cid => traverse(cid));
  }
  traverse(0);
  return dfsOrder;
}
