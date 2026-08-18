/**
 * app.js
 * Main application orchestration, state management, URL parameter persistence,
 * DOM control listeners, and live updates.
 */

// UI Elements
const sliderLayers = document.getElementById('slider-layers');
const valLayers = document.getElementById('val-layers');
const sliderBranches = document.getElementById('slider-branches');
const valBranches = document.getElementById('val-branches');
const checkVarBranches = document.getElementById('check-variable-branches');
const sliderStep = document.getElementById('slider-step');
const valStep = document.getElementById('val-step');
const sliderSampleCount = document.getElementById('slider-sample-count');
const valSampleCount = document.getElementById('val-sample-count');
const sliderRibbonWidth = document.getElementById('slider-ribbon-width');
const valRibbonWidth = document.getElementById('val-ribbon-width');
const sliderNodeRadius = document.getElementById('slider-node-radius');
const valNodeRadius = document.getElementById('val-node-radius');
const pickerHighlight = document.getElementById('picker-highlight');
const pickerLine = document.getElementById('picker-line');
const btnPrevStep = document.getElementById('btn-prev-step');
const btnNextStep = document.getElementById('btn-next-step');
const radioTraversal = document.querySelectorAll('input[name="traversal"]');
const btnResample = document.getElementById('btn-resample');
const btnCardResample = document.getElementById('btn-card-resample');
const btnDownloadAll = document.getElementById('btn-download-all');
const btnCopyUrl = document.getElementById('btn-copy-url');

// Dynamic color getters
function getHighlightColor() {
  return pickerHighlight ? pickerHighlight.value : '#cbd5e1';
}

function getLineColor() {
  return pickerLine ? pickerLine.value : '#8f959e';
}

// Global state
let treeData = {
  nodes: [],
  links: [],
  layers: 5,
  branches: 2,
  isVariableBranches: true,
  sampledSet: new Set([0]),
  traversalOrder: [],
  traversalMode: 'bfs',
  nodeRadius: 5.5,
  ribbonWidth: 8.5,
  seed: 420123
};

/**
 * Updates the step slider constraints and label
 */
function updateStepSlider(totalNodes) {
  if (!sliderStep) return;
  const currentVal = parseInt(sliderStep.value, 10);
  const maxStep = totalNodes;
  const clampedStep = Math.max(1, Math.min(currentVal, maxStep));

  sliderStep.max = maxStep;
  sliderStep.value = clampedStep;
  if (valStep) valStep.textContent = `${clampedStep}/${maxStep}`;

  if (btnPrevStep) btnPrevStep.disabled = clampedStep <= 1;
  if (btnNextStep) btnNextStep.disabled = clampedStep >= maxStep;
}

/**
 * Rebuilds the graph state based on sliders, checkboxes, or new seed
 */
function updateGraphState(resample = false) {
  const layers = sliderLayers ? parseInt(sliderLayers.value, 10) : 5;
  const branches = sliderBranches ? parseInt(sliderBranches.value, 10) : 2;
  const isVariableBranches = checkVarBranches ? checkVarBranches.checked : true;

  if (valLayers) valLayers.textContent = layers;
  if (valBranches) valBranches.textContent = branches;
  if (sliderBranches) sliderBranches.disabled = isVariableBranches;

  let currentSeed = treeData.seed || 420123;
  if (resample) {
    currentSeed = Math.floor(Math.random() * 899999) + 100000;
  }

  const {
    nodes,
    links,
    leafNodes,
    nodeRadius,
    ribbonWidth,
    yCoords
  } = generateTreeStructure(
    layers,
    branches,
    isVariableBranches,
    currentSeed,
    sliderNodeRadius ? parseFloat(sliderNodeRadius.value) : 5.5,
    sliderRibbonWidth ? parseFloat(sliderRibbonWidth.value) : 8.5
  );

  const selectedModeEl = document.querySelector('input[name="traversal"]:checked');
  const selectedMode = selectedModeEl ? selectedModeEl.value : 'bfs';
  const traversalOrder = computeTraversal(nodes, selectedMode);

  const requestedPaths = sliderSampleCount ? parseInt(sliderSampleCount.value, 10) : 2;
  const sampledIdsSet = sampleRootToLeafPaths(nodes, requestedPaths, currentSeed);

  treeData = {
    nodes,
    links,
    leaves: leafNodes,
    nodeRadius,
    ribbonWidth,
    yCoords,
    layers,
    branches,
    isVariableBranches,
    sampledSet: sampledIdsSet,
    traversalOrder,
    traversalMode: selectedMode,
    seed: currentSeed
  };

  updateStepSlider(nodes.length);
  renderAllMultiples();
  syncToUrl();
}

/**
 * Renders all five small-multiple SVGs
 */
function renderAllMultiples() {
  const currentStep = sliderStep ? parseInt(sliderStep.value, 10) : 1;
  const hl = getHighlightColor();
  const lc = getLineColor();

  renderDiagramEverything('svg-everything', treeData, hl, lc);
  renderDiagramFirstNode('svg-first-node', treeData, hl, lc);
  renderDiagramSamplePaths('svg-sample-paths', treeData, hl, lc);
  renderDiagramUpToStep('svg-current-step', treeData, hl, lc, currentStep);
  renderDiagramDecisionPoints('svg-decision-points', treeData, hl, lc);
}

/**
 * Updates URL search params with the exact seed and diagram configuration
 */
function syncToUrl() {
  const params = new URLSearchParams();
  params.set('seed', treeData.seed);
  params.set('layers', treeData.layers);
  params.set('branches', treeData.branches);
  params.set('var', treeData.isVariableBranches ? '1' : '0');
  if (sliderSampleCount) params.set('paths', sliderSampleCount.value);
  if (sliderStep) params.set('step', sliderStep.value);
  params.set('order', treeData.traversalMode);
  if (pickerHighlight) params.set('hl', pickerHighlight.value.replace('#', ''));
  if (pickerLine) params.set('lc', pickerLine.value.replace('#', ''));
  if (sliderRibbonWidth) params.set('hw', sliderRibbonWidth.value);
  if (sliderNodeRadius) params.set('nr', sliderNodeRadius.value);

  const newUrl = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, '', newUrl);
}

/**
 * Reads URL search params on initial page load
 */
function loadFromUrl() {
  const params = new URLSearchParams(window.location.search);
  let hasUrlSeed = false;

  if (params.has('seed')) {
    treeData.seed = parseInt(params.get('seed'), 10);
    hasUrlSeed = true;
  }
  if (params.has('layers') && sliderLayers) {
    sliderLayers.value = params.get('layers');
    if (valLayers) valLayers.textContent = sliderLayers.value;
  }
  if (params.has('branches') && sliderBranches) {
    sliderBranches.value = params.get('branches');
    if (valBranches) valBranches.textContent = sliderBranches.value;
  }
  if (params.has('var') && checkVarBranches) {
    checkVarBranches.checked = (params.get('var') === '1' || params.get('var') === 'true');
    if (sliderBranches) sliderBranches.disabled = checkVarBranches.checked;
  }
  if (params.has('paths') && sliderSampleCount) {
    sliderSampleCount.value = params.get('paths');
    if (valSampleCount) valSampleCount.textContent = sliderSampleCount.value;
  }
  if (params.has('step') && sliderStep) {
    sliderStep.value = params.get('step');
  }
  if (params.has('order')) {
    const val = params.get('order');
    const rad = document.querySelector(`input[name="traversal"][value="${val}"]`);
    if (rad) rad.checked = true;
  }
  if (params.has('hl') && pickerHighlight) {
    pickerHighlight.value = '#' + params.get('hl');
  }
  if (params.has('lc') && pickerLine) {
    pickerLine.value = '#' + params.get('lc');
  }
  if (params.has('hw') && sliderRibbonWidth) {
    sliderRibbonWidth.value = params.get('hw');
    if (valRibbonWidth) valRibbonWidth.textContent = sliderRibbonWidth.value + 'px';
  }
  if (params.has('nr') && sliderNodeRadius) {
    sliderNodeRadius.value = params.get('nr');
    if (valNodeRadius) valNodeRadius.textContent = sliderNodeRadius.value + 'px';
  }

  return hasUrlSeed;
}

// Event Listeners for Sliders & Checkboxes
if (sliderLayers) {
  sliderLayers.addEventListener('input', () => updateGraphState(false));
}

if (sliderBranches) {
  sliderBranches.addEventListener('input', () => updateGraphState(false));
}

if (checkVarBranches) {
  checkVarBranches.addEventListener('change', () => updateGraphState(true));
}

if (sliderStep) {
  sliderStep.addEventListener('input', () => {
    if (valStep) valStep.textContent = `${sliderStep.value}/${sliderStep.max}`;
    renderDiagramUpToStep(
      'svg-current-step',
      treeData,
      getHighlightColor(),
      getLineColor(),
      parseInt(sliderStep.value, 10)
    );
    syncToUrl();
  });
}

if (btnPrevStep) {
  btnPrevStep.addEventListener('click', () => {
    let val = parseInt(sliderStep.value, 10);
    if (val > 1) {
      sliderStep.value = val - 1;
      sliderStep.dispatchEvent(new Event('input'));
    }
  });
}

if (btnNextStep) {
  btnNextStep.addEventListener('click', () => {
    let val = parseInt(sliderStep.value, 10);
    const maxVal = parseInt(sliderStep.max, 10);
    if (val < maxVal) {
      sliderStep.value = val + 1;
      sliderStep.dispatchEvent(new Event('input'));
    }
  });
}

if (radioTraversal) {
  radioTraversal.forEach(radio => {
    radio.addEventListener('change', () => updateGraphState(false));
  });
}

if (sliderSampleCount) {
  sliderSampleCount.addEventListener('input', () => {
    if (valSampleCount) {
      valSampleCount.textContent = sliderSampleCount.value;
    }
    const requestedPaths = parseInt(sliderSampleCount.value, 10);
    treeData.sampledSet = sampleRootToLeafPaths(treeData.nodes, requestedPaths, treeData.seed);
    renderDiagramSamplePaths('svg-sample-paths', treeData, getHighlightColor(), getLineColor());
    syncToUrl();
  });
}

if (sliderRibbonWidth) {
  sliderRibbonWidth.addEventListener('input', () => {
    if (valRibbonWidth) valRibbonWidth.textContent = `${sliderRibbonWidth.value}px`;
    treeData.ribbonWidth = parseFloat(sliderRibbonWidth.value);
    renderAllMultiples();
    syncToUrl();
  });
}

if (sliderNodeRadius) {
  sliderNodeRadius.addEventListener('input', () => {
    if (valNodeRadius) valNodeRadius.textContent = `${sliderNodeRadius.value}px`;
    treeData.nodeRadius = parseFloat(sliderNodeRadius.value);
    renderAllMultiples();
    syncToUrl();
  });
}

if (pickerHighlight) {
  pickerHighlight.addEventListener('input', () => {
    renderAllMultiples();
    syncToUrl();
  });
}

if (pickerLine) {
  pickerLine.addEventListener('input', () => {
    renderAllMultiples();
    syncToUrl();
  });
}

if (btnResample) {
  btnResample.addEventListener('click', () => updateGraphState(true));
}

if (btnCardResample) {
  btnCardResample.addEventListener('click', () => updateGraphState(true));
}

if (btnCopyUrl) {
  btnCopyUrl.addEventListener('click', () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      const origText = btnCopyUrl.textContent;
      btnCopyUrl.textContent = 'Copied URL';
      setTimeout(() => { btnCopyUrl.textContent = origText; }, 1500);
    });
  });
}

// Download Button Listeners
document.querySelectorAll('.btn-download').forEach(button => {
  button.addEventListener('click', () => {
    const key = button.getAttribute('data-diagram');
    const svgIdMap = {
      'everything': 'svg-everything',
      'first-node': 'svg-first-node',
      'sample-paths': 'svg-sample-paths',
      'current-step': 'svg-current-step',
      'decision-points': 'svg-decision-points'
    };
    downloadSvgDiagram(svgIdMap[key], key);
  });
});

if (btnDownloadAll) {
  btnDownloadAll.addEventListener('click', () => {
    downloadSvgDiagram('svg-everything', 'everything');
    setTimeout(() => downloadSvgDiagram('svg-first-node', 'first-node'), 150);
    setTimeout(() => downloadSvgDiagram('svg-sample-paths', 'sample-paths'), 300);
    setTimeout(() => downloadSvgDiagram('svg-current-step', 'current-step'), 450);
    setTimeout(() => downloadSvgDiagram('svg-decision-points', 'decision-points'), 600);
  });
}

// Initial Page Load
const hasUrlSeed = loadFromUrl();
updateGraphState(!hasUrlSeed);
