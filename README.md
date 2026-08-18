# Node-Link Tree Diagram Generator

A static, zero-dependency small-multiple node-link tree diagram generator designed for publication graphics, slide decks, and algorithmic visualizations.

## Features

- **Architectural Drafting Style**: Pure white background (`#FFFFFF`), fine gray structural wireframes (`#8f959e`), uniform geometric nodes, and translucent highlighter belts (`opacity: 0.65`).
- **Five Small Multiples**:
  - **Everything**: Highlights the full tree network.
  - **Only the First Node**: Highlights the root node with matching active step style.
  - **A Sample of Paths**: Highlights 1–10 random root-to-leaf paths (inline slider).
  - **Up to the Current Step**: Scrubbable step-by-step traversal (`◄` / `►`) in either **Layer-by-layer (BFS)** or **Path-first (DFS)** order, highlighting the direct root-to-step path and active tip node.
  - **Only Decision Points**: Highlights all decision point nodes with edges completely hidden.
- **Customizable & Deterministic**:
  - Tree layers (`1–5`), fixed or variable outgoing branches per node (`1–5`), live highlight/line color pickers, and live thickness/radius sliders.
  - **Mulberry32 PRNG & URL Sharing**: Diagram state locks to a deterministic seed synced live to `window.location.search`. Click **Copy Link** to share reproducible diagrams.
- **Publication SVG Export**: Direct one-click download for self-contained vector SVGs (`everything.svg`, `first-node.svg`, `sample-paths.svg`, `current-step.svg`, `decision-points.svg`) embedding pure white background panels.

## Quick Start

To view the demo, run a simple HTTP server from the project directory:

```bash
python3 -m http.server
```

Then open the app in your web browser:

```bash
open http://localhost:8000
```
