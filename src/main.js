/**
 * BRUMINA: TauSpread — Application Bootstrap & Main Loop
 */

import { buildConnectome } from './graph.js';
import { TauSimulator } from './sim.js';
import { DefenseGame } from './game.js';
import { BrainRenderer } from './render.js';
import { SoundEngine } from './audio.js';
import { AppUI } from './ui.js';

const viewportEl = /** @type {HTMLElement} */ (document.getElementById('viewport'));

// 1. Build deterministic 82-ROI synthetic brain connectome & Fisher-KPP simulator
const graph = buildConnectome(202604);
const sim = new TauSimulator(graph);
sim.setAmyloid('pos');
sim.applySubtype('limbic');

// 2. Initialize Playable-Character Game Engine & Procedural Web Audio Synth
const game = new DefenseGame(sim, { persist: true });
const sound = new SoundEngine();

// 3. Initialize touch-first 3D Three.js World Renderer
/** @type {AppUI} */
let ui;
const renderer = new BrainRenderer(viewportEl, graph, {
  onNodeTap: (nodeId) => ui?.handleNodeTap(nodeId),
  onNodeHover: (nodeId, x, y) => ui?.handleNodeHover(nodeId, x, y),
});

// 4. Mount UI Controller
ui = new AppUI({ graph, sim, game, renderer, sound });

// Debug / verification hook
/** @type {any} */ (window).__BRUMINA__ = { graph, sim, game, renderer, sound, ui };

// 5. Main animation loop (auto-pauses when browser tab is hidden)
let lastTime = performance.now();
let loopTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden) {
    lastTime = now;
    return;
  }

  const dtSec = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (ui.activeMode === 'explore') {
    if (ui.explorePlaying) {
      sim.step(dtSec * ui.exploreSpeed);
      if (sim.timeYears >= 26) {
        loopTimer += dtSec;
        if (loopTimer > 2.0) {
          loopTimer = 0;
          sim.applySubtype(ui.currentSubtype);
          ui.chart.clear();
        }
      }
    }
    renderer.render(sim, null, dtSec);
  } else {
    game.tick(dtSec);
    renderer.render(sim, game, dtSec);
  }

  const metrics = sim.getMetrics();
  ui.updateHUD(metrics, dtSec);
}

requestAnimationFrame(animate);
