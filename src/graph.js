/**
 * Synthetic 82-ROI Desikan-Killiany Connectome Generator
 * 68 cortical ROIs (34 L + 34 R) + 14 subcortical ROIs (7 L + 7 R).
 * Purely synthetic seeded coordinates and weights (zero ADNI/HCP patient data).
 */

export const NUM_ROIS = 82;
export const NUM_CORTICAL = 68;

/** @typedef {'Frontal'|'Parietal'|'Temporal'|'Occipital'|'Limbic'|'Subcortical'} Lobe */

/**
 * @typedef {Object} BrainNode
 * @property {number} id
 * @property {string} key
 * @property {string} name
 * @property {'L'|'R'} hemi
 * @property {Lobe} lobe
 * @property {boolean} isSubcortical
 * @property {1|2|3} braakTier  // 1: Braak I-II, 2: Braak III-IV, 3: Braak V-VI
 * @property {[number, number, number]} pos  // [x: L-/R+, y: Inf-/Sup+, z: Post-/Ant+]
 * @property {number} theta  // polar angle on cortical sphere
 * @property {number} phi    // azimuthal angle on cortical sphere
 */

/**
 * @typedef {Object} BrainEdge
 * @property {number} id
 * @property {number} u
 * @property {number} v
 * @property {number} weight           // normalized edge weight
 * @property {boolean} isSubcortical   // involves a subcortical node (assumed fallback)
 * @property {boolean} isCommissural   // cross-hemisphere bridge
 */

/**
 * Deterministic Mulberry32 PRNG
 * @param {number} seed
 */
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Right-hemisphere canonical Desikan-Killiany region templates (x > 0).
 * Left hemisphere is mirrored with -x and tiny seeded natural asymmetry.
 * Coordinates are shaped into a recognizable human cerebrum:
 *   x in [0.08, 0.88] (width ~1.76),
 *   y in [-0.62, 0.78] (height ~1.40),
 *   z in [-1.10, 1.05] (anterior-posterior length ~2.15).
 *
 * @type {Array<{key:string, label:string, lobe:Lobe, braak:1|2|3, sub?:boolean, pos:[number,number,number]}>}
 */
const HEMISPHERE_TEMPLATE = [
  // --- FRONTAL (11) ---
  { key: 'frontalpole', label: 'Frontal Pole', lobe: 'Frontal', braak: 3, pos: [0.22, -0.02, 1.02] },
  { key: 'superiorfrontal', label: 'Superior Frontal', lobe: 'Frontal', braak: 3, pos: [0.22, 0.56, 0.54] },
  { key: 'rostralmiddlefrontal', label: 'Rostral Middle Frontal', lobe: 'Frontal', braak: 3, pos: [0.46, 0.24, 0.82] },
  { key: 'caudalmiddlefrontal', label: 'Caudal Middle Frontal', lobe: 'Frontal', braak: 3, pos: [0.54, 0.48, 0.30] },
  { key: 'parsorbitalis', label: 'Pars Orbitalis', lobe: 'Frontal', braak: 3, pos: [0.56, -0.10, 0.72] },
  { key: 'parstriangularis', label: 'Pars Triangularis', lobe: 'Frontal', braak: 3, pos: [0.66, 0.08, 0.54] },
  { key: 'parsopercularis', label: 'Pars Opercularis', lobe: 'Frontal', braak: 3, pos: [0.68, 0.22, 0.30] },
  { key: 'lateralorbitofrontal', label: 'Lateral Orbitofrontal', lobe: 'Frontal', braak: 3, pos: [0.38, -0.22, 0.66] },
  { key: 'medialorbitofrontal', label: 'Medial Orbitofrontal', lobe: 'Frontal', braak: 3, pos: [0.14, -0.20, 0.72] },
  { key: 'precentral', label: 'Precentral Gyrus', lobe: 'Frontal', braak: 3, pos: [0.60, 0.54, 0.02] },
  { key: 'paracentral', label: 'Paracentral Lobule', lobe: 'Frontal', braak: 3, pos: [0.15, 0.72, -0.14] },

  // --- PARIETAL (5) ---
  { key: 'postcentral', label: 'Postcentral Gyrus', lobe: 'Parietal', braak: 3, pos: [0.62, 0.56, -0.24] },
  { key: 'supramarginal', label: 'Supramarginal Gyrus', lobe: 'Parietal', braak: 3, pos: [0.76, 0.28, -0.40] },
  { key: 'superiorparietal', label: 'Superior Parietal', lobe: 'Parietal', braak: 3, pos: [0.36, 0.66, -0.62] },
  { key: 'inferiorparietal', label: 'Inferior Parietal', lobe: 'Parietal', braak: 3, pos: [0.64, 0.34, -0.72] },
  { key: 'precuneus', label: 'Precuneus', lobe: 'Parietal', braak: 2, pos: [0.16, 0.48, -0.66] },

  // --- TEMPORAL (9) ---
  { key: 'temporalpole', label: 'Temporal Pole', lobe: 'Temporal', braak: 2, pos: [0.46, -0.44, 0.34] },
  { key: 'entorhinal', label: 'Entorhinal Cortex', lobe: 'Temporal', braak: 1, pos: [0.28, -0.44, -0.02] },
  { key: 'parahippocampal', label: 'Parahippocampal', lobe: 'Temporal', braak: 2, pos: [0.30, -0.38, -0.34] },
  { key: 'fusiform', label: 'Fusiform Gyrus', lobe: 'Temporal', braak: 2, pos: [0.48, -0.42, -0.52] },
  { key: 'inferiortemporal', label: 'Inferior Temporal', lobe: 'Temporal', braak: 2, pos: [0.70, -0.34, -0.26] },
  { key: 'middletemporal', label: 'Middle Temporal', lobe: 'Temporal', braak: 2, pos: [0.82, -0.14, -0.22] },
  { key: 'superiortemporal', label: 'Superior Temporal', lobe: 'Temporal', braak: 3, pos: [0.78, 0.04, -0.10] },
  { key: 'transversetemporal', label: 'Transverse Temporal', lobe: 'Temporal', braak: 3, pos: [0.62, 0.06, -0.22] },
  { key: 'bankssts', label: 'Banks of STS', lobe: 'Temporal', braak: 2, pos: [0.72, 0.02, -0.48] },

  // --- OCCIPITAL (4) ---
  { key: 'lateraloccipital', label: 'Lateral Occipital', lobe: 'Occipital', braak: 3, pos: [0.48, -0.08, -0.98] },
  { key: 'lingual', label: 'Lingual Gyrus', lobe: 'Occipital', braak: 3, pos: [0.22, -0.22, -0.84] },
  { key: 'cuneus', label: 'Cuneus', lobe: 'Occipital', braak: 3, pos: [0.16, 0.14, -0.98] },
  { key: 'pericalcarine', label: 'Pericalcarine', lobe: 'Occipital', braak: 3, pos: [0.18, -0.04, -0.92] },

  // --- LIMBIC / CINGULATE & INSULA (5) ---
  { key: 'rostralanteriorcingulate', label: 'Rostral Ant. Cingulate', lobe: 'Limbic', braak: 2, pos: [0.12, 0.16, 0.56] },
  { key: 'caudalanteriorcingulate', label: 'Caudal Ant. Cingulate', lobe: 'Limbic', braak: 2, pos: [0.12, 0.34, 0.24] },
  { key: 'posteriorcingulate', label: 'Posterior Cingulate', lobe: 'Limbic', braak: 2, pos: [0.13, 0.30, -0.26] },
  { key: 'isthmuscingulate', label: 'Isthmus Cingulate', lobe: 'Limbic', braak: 2, pos: [0.14, 0.12, -0.50] },
  { key: 'insula', label: 'Insula', lobe: 'Limbic', braak: 2, pos: [0.50, 0.06, 0.10] },

  // --- SUBCORTICAL (7) ---
  { key: 'thalamus', label: 'Thalamus', lobe: 'Subcortical', braak: 2, sub: true, pos: [0.18, 0.04, -0.14] },
  { key: 'caudate', label: 'Caudate', lobe: 'Subcortical', braak: 3, sub: true, pos: [0.20, 0.18, 0.18] },
  { key: 'putamen', label: 'Putamen', lobe: 'Subcortical', braak: 3, sub: true, pos: [0.34, 0.06, 0.08] },
  { key: 'pallidum', label: 'Pallidum', lobe: 'Subcortical', braak: 3, sub: true, pos: [0.26, 0.00, 0.04] },
  { key: 'hippocampus', label: 'Hippocampus', lobe: 'Subcortical', braak: 1, sub: true, pos: [0.32, -0.24, -0.20] },
  { key: 'amygdala', label: 'Amygdala', lobe: 'Subcortical', braak: 1, sub: true, pos: [0.30, -0.26, 0.04] },
  { key: 'accumbens', label: 'Nucleus Accumbens', lobe: 'Subcortical', braak: 2, sub: true, pos: [0.15, -0.08, 0.24] },
];

/**
 * Named white-matter association tracts (synthetic structural highways)
 * expressed as pairs of intra-hemispheric keys with relative strength.
 */
const ANATOMICAL_TRACTS = [
  // Medial temporal & Braak I-IV propagation spine
  ['entorhinal', 'hippocampus', 1.35],
  ['entorhinal', 'amygdala', 1.20],
  ['entorhinal', 'parahippocampal', 1.30],
  ['entorhinal', 'temporalpole', 0.95],
  ['entorhinal', 'inferiortemporal', 0.90],
  ['hippocampus', 'parahippocampal', 1.25],
  ['hippocampus', 'amygdala', 1.15],
  ['hippocampus', 'isthmuscingulate', 0.95],
  ['hippocampus', 'thalamus', 0.85],
  ['parahippocampal', 'fusiform', 1.20],
  ['parahippocampal', 'isthmuscingulate', 1.05],
  ['parahippocampal', 'lingual', 0.95],
  ['fusiform', 'inferiortemporal', 1.15],
  ['fusiform', 'lateraloccipital', 1.10],
  ['fusiform', 'lingual', 1.05],
  ['inferiortemporal', 'middletemporal', 1.20],
  ['middletemporal', 'superiortemporal', 1.10],
  ['middletemporal', 'bankssts', 1.15],
  ['middletemporal', 'inferiorparietal', 1.00],
  ['bankssts', 'inferiorparietal', 1.10],
  ['bankssts', 'supramarginal', 1.05],
  // Cingulum & Default Mode Network highway
  ['isthmuscingulate', 'posteriorcingulate', 1.25],
  ['posteriorcingulate', 'precuneus', 1.30],
  ['posteriorcingulate', 'caudalanteriorcingulate', 1.10],
  ['caudalanteriorcingulate', 'rostralanteriorcingulate', 1.15],
  ['rostralanteriorcingulate', 'medialorbitofrontal', 1.05],
  ['rostralanteriorcingulate', 'superiorfrontal', 1.00],
  ['precuneus', 'superiorparietal', 1.10],
  ['precuneus', 'inferiorparietal', 1.00],
  ['precuneus', 'cuneus', 0.95],
  // Frontoparietal & Superior Longitudinal Fasciculus
  ['inferiorparietal', 'caudalmiddlefrontal', 0.90],
  ['supramarginal', 'parsopercularis', 0.95],
  ['superiorparietal', 'precentral', 0.95],
  ['superiorfrontal', 'rostralmiddlefrontal', 1.15],
  ['superiorfrontal', 'caudalmiddlefrontal', 1.10],
  ['superiorfrontal', 'frontalpole', 1.05],
  ['rostralmiddlefrontal', 'parsorbitalis', 1.00],
  ['parsopercularis', 'parstriangularis', 1.15],
  ['insula', 'superiortemporal', 1.00],
  ['insula', 'parsopercularis', 0.95],
  ['insula', 'putamen', 0.95],
  // Subcortical loops
  ['thalamus', 'caudate', 1.00],
  ['thalamus', 'putamen', 0.95],
  ['thalamus', 'pallidum', 0.95],
  ['thalamus', 'posteriorcingulate', 0.85],
  ['caudate', 'accumbens', 1.05],
  ['caudate', 'putamen', 1.05],
  ['putamen', 'pallidum', 1.15],
  ['accumbens', 'medialorbitofrontal', 0.90],
  ['accumbens', 'amygdala', 0.95],
];

/**
 * Euclidean distance between two 3D vectors
 * @param {[number,number,number]} a
 * @param {[number,number,number]} b
 */
function dist3(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  const dz = a[2] - b[2];
  return Math.hypot(dx, dy, dz);
}

/**
 * Build the deterministic 82-ROI synthetic brain graph.
 * Layout:
 *   indices 0..33  = Left cortical (34)
 *   indices 34..67 = Right cortical (34)
 *   indices 68..74 = Left subcortical (7)
 *   indices 75..81 = Right subcortical (7)
 * Keeping cortical nodes 0..67 makes cortical-only Spherical Harmonics clean!
 *
 * @param {number} [seed=202604]
 */
export function buildConnectome(seed = 202604) {
  const rng = createRng(seed);
  const corticalTemplates = HEMISPHERE_TEMPLATE.filter((t) => !t.sub);
  const subcorticalTemplates = HEMISPHERE_TEMPLATE.filter((t) => t.sub);

  /** @type {BrainNode[]} */
  const nodes = [];
  /** @type {Map<string, number>} */
  const keyToId = new Map();

  const addGroup = (templates, hemi, isSubcortical) => {
    const sign = hemi === 'L' ? -1 : 1;
    for (const t of templates) {
      const id = nodes.length;
      const jitterX = (rng() - 0.5) * 0.032;
      const jitterY = (rng() - 0.5) * 0.032;
      const jitterZ = (rng() - 0.5) * 0.032;
      const x = sign * t.pos[0] + jitterX;
      const y = t.pos[1] + jitterY;
      const z = t.pos[2] + jitterZ;

      const r = Math.hypot(x, y, z) || 1;
      const theta = Math.acos(Math.max(-1, Math.min(1, y / r)));
      const phi = Math.atan2(z, x);

      const fullKey = `${hemi}_${t.key}`;
      keyToId.set(fullKey, id);
      nodes.push({
        id,
        key: fullKey,
        name: `${hemi === 'L' ? 'Left' : 'Right'} ${t.label}`,
        hemi,
        lobe: t.lobe,
        isSubcortical,
        braakTier: t.braak,
        pos: [x, y, z],
        theta,
        phi,
      });
    }
  };

  addGroup(corticalTemplates, 'L', false);
  addGroup(corticalTemplates, 'R', false);
  addGroup(subcorticalTemplates, 'L', true);
  addGroup(subcorticalTemplates, 'R', true);

  // Build symmetric raw adjacency matrix Wraw
  const N = nodes.length;
  const Wraw = Array.from({ length: N }, () => new Float64Array(N));

  const addWeight = (i, j, w) => {
    if (i === j || i < 0 || j < 0) return;
    Wraw[i][j] = Math.max(Wraw[i][j], w);
    Wraw[j][i] = Math.max(Wraw[j][i], w);
  };

  // 1. Named anatomical white-matter tracts in each hemisphere
  for (const hemi of /** @type {const} */ (['L', 'R'])) {
    for (const [kA, kB, strength] of ANATOMICAL_TRACTS) {
      const i = keyToId.get(`${hemi}_${kA}`);
      const j = keyToId.get(`${hemi}_${kB}`);
      if (i !== undefined && j !== undefined) {
        const w = strength * (0.92 + rng() * 0.16);
        addWeight(i, j, w);
      }
    }
  }

  // 2. Intra-hemispheric k-nearest local fibers (distance-decaying)
  for (let i = 0; i < N; i++) {
    const candidates = [];
    for (let j = 0; j < N; j++) {
      if (i === j) continue;
      if (nodes[i].hemi !== nodes[j].hemi) continue;
      // Keep cortical-subcortical mostly along anatomical tracts
      if (nodes[i].isSubcortical !== nodes[j].isSubcortical && dist3(nodes[i].pos, nodes[j].pos) > 0.38) continue;
      candidates.push({ j, d: dist3(nodes[i].pos, nodes[j].pos) });
    }
    candidates.sort((a, b) => a.d - b.d);
    const kNear = nodes[i].isSubcortical ? 3 : 4;
    for (let k = 0; k < Math.min(kNear, candidates.length); k++) {
      const { j, d } = candidates[k];
      const sameLobeBoost = nodes[i].lobe === nodes[j].lobe ? 1.18 : 0.85;
      const w = Math.exp(-d * 2.15) * sameLobeBoost * (0.9 + rng() * 0.2);
      if (w > 0.16) addWeight(i, j, w);
    }
  }

  // 3. Inter-hemispheric commissural links (homologous L <-> R pairs via corpus callosum)
  for (const t of HEMISPHERE_TEMPLATE) {
    const i = keyToId.get(`L_${t.key}`);
    const j = keyToId.get(`R_${t.key}`);
    if (i !== undefined && j !== undefined) {
      // Medial / limbic / frontal / parietal callosal fibers are stronger
      const medialBonus = Math.abs(t.pos[0]) < 0.3 ? 0.52 : 0.32;
      addWeight(i, j, medialBonus * (0.9 + rng() * 0.2));
    }
  }

  // Normalize by mean weighted degree (matching Paper Section VI.A)
  let degreeSum = 0;
  for (let i = 0; i < N; i++) {
    let deg = 0;
    for (let j = 0; j < N; j++) deg += Wraw[i][j];
    degreeSum += deg;
  }
  const meanDegree = degreeSum / N || 1;

  /** @type {BrainEdge[]} */
  const edges = [];
  /** @type {Array<Array<{to:number, weight:number, edgeId:number}>>} */
  const adj = Array.from({ length: N }, () => []);
  const degrees = new Float64Array(N);

  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const raw = Wraw[i][j];
      if (raw > 0) {
        const weight = raw / meanDegree;
        const edgeId = edges.length;
        edges.push({
          id: edgeId,
          u: i,
          v: j,
          weight,
          isSubcortical: nodes[i].isSubcortical || nodes[j].isSubcortical,
          isCommissural: nodes[i].hemi !== nodes[j].hemi,
        });
        adj[i].push({ to: j, weight, edgeId });
        adj[j].push({ to: i, weight, edgeId });
        degrees[i] += weight;
        degrees[j] += weight;
      }
    }
  }

  // Precompute spherical angular kernel neighbors for the 68 cortical ROIs (for Spherical Harmonics mode)
  /** @type {Array<Array<{to:number, weight:number}>>} */
  const corticalSphereAdj = Array.from({ length: NUM_CORTICAL }, () => []);
  const unitVecs = nodes.slice(0, NUM_CORTICAL).map((n) => {
    const r = Math.hypot(n.pos[0], n.pos[1], n.pos[2]) || 1;
    return [n.pos[0] / r, n.pos[1] / r, n.pos[2] / r];
  });
  let sphDegSum = 0;
  const sphRaw = Array.from({ length: NUM_CORTICAL }, () => new Float64Array(NUM_CORTICAL));
  for (let i = 0; i < NUM_CORTICAL; i++) {
    for (let j = i + 1; j < NUM_CORTICAL; j++) {
      const dot = Math.max(-1, Math.min(1,
        unitVecs[i][0] * unitVecs[j][0] +
        unitVecs[i][1] * unitVecs[j][1] +
        unitVecs[i][2] * unitVecs[j][2]
      ));
      const ang = Math.acos(dot); // geodesic angle on S^2 in [0, pi]
      if (ang < 0.72) {
        const w = Math.exp(-(ang * ang) / (2 * 0.28 * 0.28));
        sphRaw[i][j] = w;
        sphRaw[j][i] = w;
      }
    }
  }
  for (let i = 0; i < NUM_CORTICAL; i++) {
    for (let j = 0; j < NUM_CORTICAL; j++) sphDegSum += sphRaw[i][j];
  }
  const sphMeanDeg = sphDegSum / NUM_CORTICAL || 1;
  for (let i = 0; i < NUM_CORTICAL; i++) {
    for (let j = 0; j < NUM_CORTICAL; j++) {
      if (sphRaw[i][j] > 0) {
        corticalSphereAdj[i].push({ to: j, weight: sphRaw[i][j] / sphMeanDeg });
      }
    }
  }

  // Helper lookup
  /** @param {string} key */
  const findId = (key) => {
    const id = keyToId.get(key);
    if (id === undefined) throw new Error(`Unknown ROI key: ${key}`);
    return id;
  };

  return {
    nodes,
    edges,
    adj,
    degrees,
    corticalSphereAdj,
    keyToId,
    findId,
    meanDegree,
  };
}
