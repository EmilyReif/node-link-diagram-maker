/**
 * renderers.js
 * Specialized SVG drawing engines for each of the five small multiples:
 * 1. Everything (All ribbons + selected nodes)
 * 2. Only the First Node (Root node highlighted in darker fill)
 * 3. A Sample of Paths (Sampled root-to-leaf paths highlighted)
 * 4. Up to the Current Step (Direct path from root to current step tip)
 * 5. Only Decision Points (All nodes highlighted, no edges)
 */

const COLOR_NODE_FILL_UNSELECTED = '#FFFFFF';

/**
 * Diagram 1: Everything
 * - All nodes same uniform radius, thin border, gray highlight fill
 * - All lines thin dark gray over translucent flat highlighter ribbon group
 */
function renderDiagramEverything(svgId, treeData, highlightColor, lineColor) {
  const svg = prepareSvgCanvas(svgId);
  if (!svg) return;
  const { nodes, links, nodeRadius, ribbonWidth } = treeData;

  const ribbonGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  ribbonGroup.setAttribute('opacity', '0.65');
  const lineGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  links.forEach(link => {
    const s = nodes[link.source];
    const t = nodes[link.target];

    ribbonGroup.appendChild(
      createSvgLine(s.x, s.y, t.x, t.y, highlightColor, ribbonWidth, 1.0)
    );
    lineGroup.appendChild(
      createSvgLine(s.x, s.y, t.x, t.y, lineColor, 0.85)
    );
  });

  nodes.forEach(node => {
    nodeGroup.appendChild(
      createSvgCircle(node.x, node.y, nodeRadius, highlightColor, lineColor, 1.0)
    );
  });

  svg.appendChild(ribbonGroup);
  svg.appendChild(lineGroup);
  svg.appendChild(nodeGroup);
}

/**
 * Diagram 2: Only the First Node
 * - All nodes same uniform radius (no resizing!)
 * - Root node has thin border + darker slate gray line fill (#8f959e / lineColor)
 * - All other nodes have thin border + white fill (#FFFFFF)
 * - All lines thin dark gray
 */
function renderDiagramFirstNode(svgId, treeData, highlightColor, lineColor) {
  const svg = prepareSvgCanvas(svgId);
  if (!svg) return;
  const { nodes, links, nodeRadius } = treeData;

  const lineGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  links.forEach(link => {
    const s = nodes[link.source];
    const t = nodes[link.target];
    lineGroup.appendChild(
      createSvgLine(s.x, s.y, t.x, t.y, lineColor, 0.85)
    );
  });

  nodes.forEach(node => {
    const isFirst = (node.id === 0);
    if (isFirst) {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, lineColor, lineColor, 1.0)
      );
    } else {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, COLOR_NODE_FILL_UNSELECTED, lineColor, 1.0)
      );
    }
  });

  svg.appendChild(lineGroup);
  svg.appendChild(nodeGroup);
}

/**
 * Diagram 3: A sample of paths through the tree
 * - All nodes same uniform radius + thin border
 * - Nodes on sampled path get gray highlight fill; unselected get white fill
 * - Sampled path links backed by flat translucent wide ribbon group
 */
function renderDiagramSamplePaths(svgId, treeData, highlightColor, lineColor) {
  const svg = prepareSvgCanvas(svgId);
  if (!svg) return;
  const { nodes, links, nodeRadius, ribbonWidth, sampledSet } = treeData;

  const ribbonGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  ribbonGroup.setAttribute('opacity', '0.65');
  const lineGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  links.forEach(link => {
    const s = nodes[link.source];
    const t = nodes[link.target];
    const isInSamplePath = sampledSet.has(link.source) && sampledSet.has(link.target);

    if (isInSamplePath) {
      ribbonGroup.appendChild(
        createSvgLine(s.x, s.y, t.x, t.y, highlightColor, ribbonWidth, 1.0)
      );
    }
    lineGroup.appendChild(
      createSvgLine(s.x, s.y, t.x, t.y, lineColor, 0.85)
    );
  });

  nodes.forEach(node => {
    const isSampled = sampledSet.has(node.id);
    if (isSampled) {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, highlightColor, lineColor, 1.0)
      );
    } else {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, COLOR_NODE_FILL_UNSELECTED, lineColor, 1.0)
      );
    }
  });

  svg.appendChild(ribbonGroup);
  svg.appendChild(lineGroup);
  svg.appendChild(nodeGroup);
}

/**
 * Diagram 4: Up to the Current Step
 * - Direct single path from root node down to active step node
 * - All nodes same uniform radius + thin border
 * - Direct path nodes get highlight fill; unselected get white fill
 * - Active step tip node gets darker slate gray line fill (lineColor)
 * - Direct path links backed by flat translucent wide ribbon group
 */
function renderDiagramUpToStep(svgId, treeData, highlightColor, lineColor, stepCount) {
  const svg = prepareSvgCanvas(svgId);
  if (!svg) return;
  const { nodes, links, nodeRadius, ribbonWidth, traversalOrder } = treeData;

  const activeNodeId = traversalOrder[stepCount - 1] ?? 0;

  const directPathNodeIds = new Set();
  let curr = nodes[activeNodeId];
  while (curr != null) {
    directPathNodeIds.add(curr.id);
    curr = curr.parentId !== null ? nodes[curr.parentId] : null;
  }

  const ribbonGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  ribbonGroup.setAttribute('opacity', '0.65');
  const lineGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  links.forEach(link => {
    const s = nodes[link.source];
    const t = nodes[link.target];
    const isDirectPath = directPathNodeIds.has(link.source) && directPathNodeIds.has(link.target);

    if (isDirectPath) {
      ribbonGroup.appendChild(
        createSvgLine(s.x, s.y, t.x, t.y, highlightColor, ribbonWidth, 1.0)
      );
    }
    lineGroup.appendChild(
      createSvgLine(s.x, s.y, t.x, t.y, lineColor, 0.85)
    );
  });

  nodes.forEach(node => {
    const isOnDirectPath = directPathNodeIds.has(node.id);
    const isCurrentTip = (node.id === activeNodeId);

    if (isCurrentTip) {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, lineColor, lineColor, 1.0)
      );
    } else if (isOnDirectPath) {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, highlightColor, lineColor, 1.0)
      );
    } else {
      nodeGroup.appendChild(
        createSvgCircle(node.x, node.y, nodeRadius, COLOR_NODE_FILL_UNSELECTED, lineColor, 1.0)
      );
    }
  });

  svg.appendChild(ribbonGroup);
  svg.appendChild(lineGroup);
  svg.appendChild(nodeGroup);
}

/**
 * Diagram 5: Only Decision Points
 * - All nodes same uniform radius + thin border
 * - All nodes get highlight fill (#cbd5e1 / highlightColor)
 * - Edges are completely hidden (no lines or ribbons drawn)
 */
function renderDiagramDecisionPoints(svgId, treeData, highlightColor, lineColor) {
  const svg = prepareSvgCanvas(svgId);
  if (!svg) return;
  const { nodes, nodeRadius } = treeData;

  const nodeGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

  nodes.forEach(node => {
    nodeGroup.appendChild(
      createSvgCircle(node.x, node.y, nodeRadius, highlightColor, lineColor, 1.0)
    );
  });

  svg.appendChild(nodeGroup);
}

