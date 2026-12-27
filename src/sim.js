/**
 * Spatiotemporal Tau Pathology Simulator
 * Implements the Network Fisher-KPP equation (Paper Eq. 13) with RK4 integration
 * plus an Isotropic Cortical Spherical Diffusion comparator (68 cortical ROIs only).
 *
 *   dc_r / dt = -beta * sum_j (W_rj * mult_rj * (c_r - c_j))
 *               + alpha * c_r * (1 - c_r)
 *               - clearance_r * c_r
 */

import { NUM_ROIS, NUM_CORTICAL } from './graph.js';

/**
 * Four SuStaIn tau subtypes from Vogel et al. [23] (Paper Section II.F)
 */
export const SUBTYPES = {
  limbic: {
    id: 'limbic',
    name: 'Limbic-Predominant',
    shortName: 'Limbic',
    description: 'Classic Braak pathway starting in entorhinal cortex & hippocampus.',
    seeds: [
      { key: 'L_entorhinal', value: 0.42 },
      { key: 'R_entorhinal', value: 0.36 },
      { key: 'L_hippocampus', value: 0.24 },
      { key: 'R_hippocampus', value: 0.20 },
    ],
  },
  mtl_sparing: {
    id: 'mtl_sparing',
    name: 'MTL-Sparing',
    shortName: 'MTL-Sparing',
    description: 'Spreads from middle temporal & parietal cortices while sparing medial temporal lobe.',
    seeds: [
      { key: 'L_middletemporal', value: 0.40 },
      { key: 'R_middletemporal', value: 0.38 },
      { key: 'L_inferiorparietal', value: 0.22 },
      { key: 'R_inferiorparietal', value: 0.20 },
    ],
  },
  posterior: {
    id: 'posterior',
    name: 'Posterior',
    shortName: 'Posterior',
    description: 'Originates in fusiform & occipital regions, driving visuospatial spread.',
    seeds: [
      { key: 'L_fusiform', value: 0.40 },
      { key: 'R_fusiform', value: 0.38 },
      { key: 'L_lateraloccipital', value: 0.26 },
      { key: 'R_lateraloccipital', value: 0.24 },
    ],
  },
  lateral_temporal: {
    id: 'lateral_temporal',
    name: 'Lateral Temporal',
    shortName: 'Lat. Temporal',
    description: 'Asymmetric left inferior temporal epicenter with rapid hub spread.',
    seeds: [
      { key: 'L_inferiortemporal', value: 0.48 },
      { key: 'L_middletemporal', value: 0.32 },
      { key: 'L_bankssts', value: 0.26 },
    ],
  },
};

/**
 * Default visual-timescale parameters preserving paper's Aβ+ / Aβ− growth ratio (~3.3x).
 * Note: Visual simulation runs in accelerated years for interactive viewing.
 */
export const AMYLOID_PRESETS = {
  neg: { alpha: 0.085, beta: 0.14, label: 'Aβ− (Slow Growth)' },
  pos: { alpha: 0.28, beta: 0.16, label: 'Aβ+ (~3.3× Growth)' },
};

/**
 * @typedef {Object} SimMetrics
 * @property {number} timeYears
 * @property {number} meanTau
 * @property {number} maxTau
 * @property {number} corticalMean
 * @property {number} subcorticalMean
 * @property {[number, number, number]} braakMeans
 * @property {string} braakStage
 * @property {number} brainHealth      // 0..100
 * @property {number} infectedCount    // nodes with c >= 0.35
 * @property {number} criticalCount    // nodes with c >= 0.65
 */

export class TauSimulator {
  /**
   * @param {ReturnType<import('./graph.js').buildConnectome>} graph
   */
  constructor(graph) {
    this.graph = graph;
    this.N = graph.nodes.length;

    /** @type {Float64Array} */
    this.c = new Float64Array(this.N);
    /** @type {Float64Array} */
    this.clearance = new Float64Array(this.N);
    /** @type {Float64Array} */
    this.edgeMult = new Float64Array(graph.edges.length).fill(1.0);
    /** @type {Float64Array} */
    this.edgeFlux = new Float64Array(graph.edges.length);

    this.alpha = AMYLOID_PRESETS.pos.alpha;
    this.beta = AMYLOID_PRESETS.pos.beta;
    /** @type {'neg'|'pos'} */
    this.amyloid = 'pos';
    /** @type {'network'|'spherical'} */
    this.mode = 'network';
    this.timeYears = 0;

    // Pre-allocated RK4 scratch buffers (zero GC per step)
    this._k1 = new Float64Array(this.N);
    this._k2 = new Float64Array(this.N);
    this._k3 = new Float64Array(this.N);
    this._k4 = new Float64Array(this.N);
    this._tmp = new Float64Array(this.N);
  }

  /** Reset concentrations, interventions, and clock */
  reset() {
    this.c.fill(0);
    this.clearance.fill(0);
    this.edgeMult.fill(1.0);
    this.edgeFlux.fill(0);
    this.timeYears = 0;
  }

  /**
   * Apply a SuStaIn subtype preset
   * @param {keyof typeof SUBTYPES} subtypeId
   * @param {number} [scale=1.0]
   */
  applySubtype(subtypeId, scale = 1.0) {
    this.reset();
    const preset = SUBTYPES[subtypeId] || SUBTYPES.limbic;
    for (const s of preset.seeds) {
      const id = this.graph.findId(s.key);
      this.c[id] = Math.max(0, Math.min(1, s.value * scale));
    }
    this._updateEdgeFlux();
  }

  /**
   * Apply arbitrary seed array [{ key, value }]
   * @param {Array<{key:string, value:number}>} seeds
   * @param {number} [baseline=0.0]
   */
  applySeeds(seeds, baseline = 0.0) {
    this.reset();
    this.c.fill(baseline);
    for (const s of seeds) {
      const id = this.graph.findId(s.key);
      this.c[id] = Math.max(0, Math.min(1, s.value));
    }
    this._updateEdgeFlux();
  }

  /**
   * Set amyloid status preset
   * @param {'neg'|'pos'} status
   */
  setAmyloid(status) {
    this.amyloid = status;
    const p = AMYLOID_PRESETS[status];
    this.alpha = p.alpha;
    this.beta = p.beta;
  }

  /**
   * Inject tau into a specific ROI (Explore tap interaction)
   * @param {number} nodeId
   * @param {number} [amount=0.35]
   */
  injectTau(nodeId, amount = 0.35) {
    if (nodeId < 0 || nodeId >= this.N) return;
    this.c[nodeId] = Math.max(0, Math.min(1, this.c[nodeId] + amount));
    this._updateEdgeFlux();
  }

  /**
   * Compute right-hand side dc/dt into `out`
   * @param {Float64Array} state
   * @param {Float64Array} out
   */
  computeDerivative(state, out) {
    const { alpha, beta, clearance, edgeMult, mode } = this;

    if (mode === 'spherical') {
      // Paper Section IV.A: Continuous cortical surface diffusion on 68 cortical ROIs only.
      // Subcortical nodes (68..81) remain frozen (dc/dt = 0) to demonstrate the structural handicap.
      const sphAdj = this.graph.corticalSphereAdj;
      for (let i = 0; i < NUM_CORTICAL; i++) {
        const ci = state[i];
        let lap = 0;
        const nbrs = sphAdj[i];
        for (let k = 0; k < nbrs.length; k++) {
          lap += nbrs[k].weight * (ci - state[nbrs[k].to]);
        }
        // Pure isotropic diffusion + optional slight growth if alpha > 0?
        // In Paper Eq. (6), Spherical Harmonics is pure surface heat diffusion (no subcortical, no reaction),
        // keeping mass conserved on the 68-node cortical sphere!
        out[i] = -beta * 1.45 * lap - clearance[i] * ci;
      }
      for (let i = NUM_CORTICAL; i < this.N; i++) {
        out[i] = 0;
      }
      return;
    }

    // Network Fisher-KPP (Paper Eq. 13) over all 82 cortico-subcortical ROIs
    const adj = this.graph.adj;
    for (let i = 0; i < this.N; i++) {
      const ci = state[i];
      let lap = 0;
      const nbrs = adj[i];
      for (let k = 0; k < nbrs.length; k++) {
        const nb = nbrs[k];
        const wEff = nb.weight * edgeMult[nb.edgeId];
        lap += wEff * (ci - state[nb.to]);
      }
      out[i] = -beta * lap + alpha * ci * (1 - ci) - clearance[i] * ci;
    }
  }

  /**
   * Advance simulation by `dtYears` simulated years using fixed-substep RK4.
   * @param {number} dtYears
   * @param {number} [maxSubstep=0.05]
   */
  step(dtYears, maxSubstep = 0.05) {
    if (dtYears <= 0 || !Number.isFinite(dtYears)) return;
    const steps = Math.max(1, Math.ceil(dtYears / maxSubstep));
    const h = dtYears / steps;
    const { c, _k1, _k2, _k3, _k4, _tmp, N } = this;

    for (let s = 0; s < steps; s++) {
      this.computeDerivative(c, _k1);

      for (let i = 0; i < N; i++) {
        _tmp[i] = Math.max(0, Math.min(1, c[i] + 0.5 * h * _k1[i]));
      }
      this.computeDerivative(_tmp, _k2);

      for (let i = 0; i < N; i++) {
        _tmp[i] = Math.max(0, Math.min(1, c[i] + 0.5 * h * _k2[i]));
      }
      this.computeDerivative(_tmp, _k3);

      for (let i = 0; i < N; i++) {
        _tmp[i] = Math.max(0, Math.min(1, c[i] + h * _k3[i]));
      }
      this.computeDerivative(_tmp, _k4);

      for (let i = 0; i < N; i++) {
        const next = c[i] + (h / 6) * (_k1[i] + 2 * _k2[i] + 2 * _k3[i] + _k4[i]);
        c[i] = next < 0 ? 0 : next > 1 ? 1 : next;
      }
    }

    this.timeYears += dtYears;
    this._updateEdgeFlux();
  }

  /** Update instantaneous diffusive flux per edge for glowing tract animation */
  _updateEdgeFlux() {
    const { edges } = this.graph;
    const { c, edgeMult, edgeFlux, beta } = this;
    for (let e = 0; e < edges.length; e++) {
      const edge = edges[e];
      const diff = Math.abs(c[edge.u] - c[edge.v]);
      edgeFlux[e] = beta * edge.weight * edgeMult[e] * diff;
    }
  }

  /** @returns {SimMetrics} */
  getMetrics() {
    const { c, N } = this;
    const { nodes } = this.graph;
    let sumAll = 0;
    let maxTau = 0;
    let sumCort = 0;
    let sumSub = 0;
    const braakSum = [0, 0, 0];
    const braakCnt = [0, 0, 0];
    let infectedCount = 0;
    let criticalCount = 0;
    let weightedDamage = 0;

    for (let i = 0; i < N; i++) {
      const v = c[i];
      sumAll += v;
      if (v > maxTau) maxTau = v;
      if (i < NUM_CORTICAL) sumCort += v;
      else sumSub += v;

      const bt = nodes[i].braakTier - 1;
      braakSum[bt] += v;
      braakCnt[bt]++;

      if (v >= 0.35) infectedCount++;
      if (v >= 0.65) criticalCount++;
      // Smooth damage curve so early growth visibly moves the health bar
      weightedDamage += Math.min(1, v / 0.80);
    }

    const meanTau = sumAll / N;
    const corticalMean = sumCort / NUM_CORTICAL;
    const subcorticalMean = sumSub / (N - NUM_CORTICAL);
    /** @type {[number, number, number]} */
    const braakMeans = [
      braakSum[0] / (braakCnt[0] || 1),
      braakSum[1] / (braakCnt[1] || 1),
      braakSum[2] / (braakCnt[2] || 1),
    ];

    let braakStage = 'Preclinical';
    if (braakMeans[2] >= 0.38) braakStage = 'Braak V–VI';
    else if (braakMeans[1] >= 0.30) braakStage = 'Braak III–IV';
    else if (braakMeans[0] >= 0.22) braakStage = 'Braak I–II';

    const brainHealth = Math.max(0, Math.min(100, 100 * (1 - weightedDamage / N)));

    return {
      timeYears: this.timeYears,
      meanTau,
      maxTau,
      corticalMean,
      subcorticalMean,
      braakMeans,
      braakStage,
      brainHealth,
      infectedCount,
      criticalCount,
    };
  }
}

export { NUM_ROIS, NUM_CORTICAL };
