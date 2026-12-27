import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConnectome, NUM_ROIS, NUM_CORTICAL } from '../src/graph.js';
import { TauSimulator, SUBTYPES } from '../src/sim.js';

test('Connectome has 82 ROIs (68 cortical + 14 subcortical), symmetric edges, and is connected', () => {
  const g1 = buildConnectome(202604);
  const g2 = buildConnectome(202604);

  assert.equal(g1.nodes.length, NUM_ROIS);
  assert.equal(g1.nodes.filter((n) => !n.isSubcortical).length, NUM_CORTICAL);
  assert.equal(g1.nodes.filter((n) => n.isSubcortical).length, 14);
  assert.ok(g1.edges.length > 200, 'Expected rich connectome edges');

  // Deterministic across runs with same seed
  assert.equal(g1.edges.length, g2.edges.length);
  for (let i = 0; i < NUM_ROIS; i++) {
    assert.deepEqual(g1.nodes[i].pos, g2.nodes[i].pos);
  }

  // Verify symmetry via adjacency lists
  for (const e of g1.edges) {
    assert.ok(e.weight > 0);
    assert.notEqual(e.u, e.v);
    const hasUV = g1.adj[e.u].some((nb) => nb.to === e.v && Math.abs(nb.weight - e.weight) < 1e-12);
    const hasVU = g1.adj[e.v].some((nb) => nb.to === e.u && Math.abs(nb.weight - e.weight) < 1e-12);
    assert.ok(hasUV && hasVU, 'Adjacency must be symmetric');
  }

  // BFS connectivity check (single connected component)
  const visited = new Set([0]);
  const queue = [0];
  while (queue.length > 0) {
    const cur = queue.shift();
    for (const nb of g1.adj[cur]) {
      if (!visited.has(nb.to)) {
        visited.add(nb.to);
        queue.push(nb.to);
      }
    }
  }
  assert.equal(visited.size, NUM_ROIS, 'Connectome must be a single connected component');
});

test('Zero alpha and zero beta produces zero change (persistence)', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  sim.applySubtype('limbic');
  const before = Array.from(sim.c);

  sim.alpha = 0;
  sim.beta = 0;
  sim.step(10.0);

  for (let i = 0; i < NUM_ROIS; i++) {
    assert.equal(sim.c[i], before[i]);
  }
});

test('Pure diffusion (beta > 0, alpha = 0, clearance = 0) conserves total tau mass', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  sim.applySubtype('posterior');
  sim.alpha = 0;
  sim.beta = 0.35;

  const initialMass = sim.c.reduce((a, b) => a + b, 0);
  sim.step(15.0);
  const finalMass = sim.c.reduce((a, b) => a + b, 0);

  assert.ok(Math.abs(finalMass - initialMass) < 1e-6, `Mass drift too high: ${initialMass} vs ${finalMass}`);
  // Variance should strictly decrease under diffusion
  const maxVal = Math.max(...sim.c);
  assert.ok(maxVal < 0.35, 'Diffusion should smooth peak concentration');
});

test('Pure local logistic growth (alpha > 0, beta = 0) matches analytical logistic curve', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  sim.reset();
  const c0 = 0.12;
  sim.c.fill(c0);
  sim.alpha = 0.30;
  sim.beta = 0;

  const T = 8.0;
  sim.step(T);

  const expAt = Math.exp(sim.alpha * T);
  const exact = (c0 * expAt) / (1 - c0 + c0 * expAt);
  for (let i = 0; i < NUM_ROIS; i++) {
    assert.ok(Math.abs(sim.c[i] - exact) < 1e-5, `Expected ${exact}, got ${sim.c[i]}`);
  }
});

test('Concentrations stay strictly within [0, 1] under extreme parameters and clearance', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  sim.applySubtype('lateral_temporal');
  sim.alpha = 1.2;
  sim.beta = 1.5;
  sim.clearance[0] = 2.0;

  for (let step = 0; step < 60; step++) {
    sim.step(0.5);
    for (let i = 0; i < NUM_ROIS; i++) {
      assert.ok(Number.isFinite(sim.c[i]), 'No NaN/Infinity');
      assert.ok(sim.c[i] >= 0 && sim.c[i] <= 1, `Out of bounds: ${sim.c[i]}`);
    }
  }
});

test('Spherical mode diffuses cortical ROIs while freezing all 14 subcortical ROIs', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  sim.applySubtype('limbic');
  sim.mode = 'spherical';
  sim.alpha = 0.3;
  sim.beta = 0.25;

  const subBefore = Array.from(sim.c.slice(NUM_CORTICAL));
  const cortBefore = Array.from(sim.c.slice(0, NUM_CORTICAL));
  sim.step(6.0);

  for (let i = NUM_CORTICAL; i < NUM_ROIS; i++) {
    assert.equal(sim.c[i], subBefore[i - NUM_CORTICAL], 'Subcortical ROIs must stay frozen in spherical mode');
  }
  const cortDiff = sim.c.slice(0, NUM_CORTICAL).reduce((acc, v, idx) => acc + Math.abs(v - cortBefore[idx]), 0);
  assert.ok(cortDiff > 0.1, 'Cortical ROIs should diffuse in spherical mode');
});

test('All four SuStaIn subtype presets initialize valid seeds', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  for (const id of Object.keys(SUBTYPES)) {
    sim.applySubtype(/** @type {keyof typeof SUBTYPES} */ (id));
    const m = sim.getMetrics();
    assert.ok(m.maxTau >= 0.35, `Subtype ${id} should have strong epicenter seed`);
    assert.ok(m.brainHealth > 80 && m.brainHealth <= 100);
  }
});
