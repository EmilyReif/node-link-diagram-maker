/**
 * svg.js
 * Utilities for creating crisp vector SVG elements and downloading self-contained XML files.
 */

/**
 * Helper to build an SVG `<line>` element
 */
function createSvgLine(x1, y1, x2, y2, strokeColor, strokeWidth, opacity = 1, linecap = 'round') {
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  line.setAttribute('x1', x1.toFixed(1));
  line.setAttribute('y1', y1.toFixed(1));
  line.setAttribute('x2', x2.toFixed(1));
  line.setAttribute('y2', y2.toFixed(1));
  line.setAttribute('stroke', strokeColor);
  line.setAttribute('stroke-width', strokeWidth);
  line.setAttribute('stroke-linecap', linecap);
  if (opacity < 1) {
    line.setAttribute('opacity', opacity);
  }
  return line;
}

/**
 * Helper to build an SVG `<circle>` element
 * Same uniform radius (r), thin border (1.0px), selected/unselected fill
 */
function createSvgCircle(x, y, r, fillColor, strokeColor, strokeWidth = 1.0, opacity = 1) {
  const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  circle.setAttribute('cx', x.toFixed(1));
  circle.setAttribute('cy', y.toFixed(1));
  circle.setAttribute('r', r.toFixed(1));
  circle.setAttribute('fill', fillColor);
  if (strokeColor !== 'none' && strokeWidth > 0) {
    circle.setAttribute('stroke', strokeColor);
    circle.setAttribute('stroke-width', strokeWidth);
  }
  if (opacity < 1) {
    circle.setAttribute('opacity', opacity);
  }
  return circle;
}

/**
 * Clears an SVG element and adds a pure white background rect
 */
function prepareSvgCanvas(svgId) {
  const svg = document.getElementById(svgId);
  if (!svg) return null;
  svg.replaceChildren();

  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('width', CANVAS_WIDTH);
  bg.setAttribute('height', CANVAS_HEIGHT);
  bg.setAttribute('fill', '#FFFFFF');
  svg.appendChild(bg);

  return svg;
}

/**
 * Serializes an SVG element and triggers download with a clean diagram filename
 */
function downloadSvgDiagram(svgElementId, diagramKey) {
  const svgEl = document.getElementById(svgElementId);
  if (!svgEl) return;

  const clone = svgEl.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('version', '1.1');

  const svgData = clone.outerHTML;
  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const filenameMap = {
    'everything': 'everything.svg',
    'first-node': 'first-node.svg',
    'sample-paths': 'sample-paths.svg',
    'current-step': 'current-step.svg',
    'decision-points': 'decision-points.svg'
  };
  const filename = filenameMap[diagramKey] || `${diagramKey}.svg`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(url), 300);
}
