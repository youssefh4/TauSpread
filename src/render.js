/**
 * BRUMINA: TauSpread — High-Detail 3D Brain Model & Inside-the-Brain World Renderer
 *
 * Explore / Welcome Mode (Outside the Brain):
 *  - Sculpted 3D human brain model: folded left & right cerebral hemispheres (gyri/sulci),
 *    foliated cerebellum, brainstem, and live 82-ROI Fisher-KPP connectome inside
 *  - Full OrbitControls + Spherical Harmonics mode
 *
 * Play Mode (DIVE INSIDE THE 3D BRAIN!):
 *  - Smooth 1.1s cinematic Dive-In transition piercing straight into the 3D brain interior
 *  - Bioluminescent folded interior cortical vault (BackSide) lit dynamically by BRUMINA's PointLight
 *  - 3rd-person over-the-shoulder flight camera right behind BRUMINA inside the 3D neural cavern
 *  - Towering golden Memory Shrine Light Beacons visible across the interior
 *  - Spiky 3D Crimson Tau Tangles, Autonomous Cyan Microglia Drones, Axon-Bridge Golden Orbs,
 *    3D Threat Compass Arrow, Plasma Jet Trail, Cleansing Laser Beam & Glymphatic Sleep Wave
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { NUM_ROIS } from './graph.js';

function createGlowTexture() {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0.0, 'rgba(255,255,255,1)');
    g.addColorStop(0.28, 'rgba(255,255,255,0.68)');
    g.addColorStop(0.62, 'rgba(255,255,255,0.18)');
    g.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Vivid BRUMINA neon color ramp: healthy teal -> bright amber -> poster orange -> hot coral-magenta
 * @param {number} u
 * @param {THREE.Color} out
 */
export function tauColor(u, out) {
  const t = Math.max(0, Math.min(1, u));
  if (t < 0.25) {
    const k = t / 0.25;
    out.setRGB(
      0.24 + (0.78 - 0.24) * k,
      0.93 + (0.95 - 0.93) * k,
      0.82 + (0.42 - 0.82) * k
    );
  } else if (t < 0.55) {
    const k = (t - 0.25) / 0.30;
    out.setRGB(1.0, 0.84 + (0.48 - 0.84) * k, 0.28 + (0.16 - 0.28) * k);
  } else {
    const k = (t - 0.55) / 0.45;
    out.setRGB(1.0, 0.48 + (0.16 - 0.48) * k, 0.16 + (0.37 - 0.16) * k);
  }
  return out;
}

/**
 * Sculpt one anatomically recognizable cerebral hemisphere with authentic 3D gyri & sulci folds!
 * @param {-1|1} sign  -1 = Left, +1 = Right
 * @param {number} [segW=48]
 * @param {number} [segH=36]
 */
function buildHemisphereGeometry(sign, segW = 48, segH = 36) {
  const geo = new THREE.SphereGeometry(1, segW, segH);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // Flatten the medial longitudinal fissure wall
    const isMedial = sign * x < 0;
    x *= isMedial ? 0.22 : 0.88;
    z *= 1.22;
    y *= 0.85;

    // Anatomical frontal taper, occipital curve & inferior temporal lobe bulge
    const frontTaper = z > 0 ? 1 - 0.15 * z * z : 1 - 0.09 * z * z;
    x *= frontTaper;
    if (y < 0.05 && z > -0.65 && z < 0.48 && !isMedial) {
      const lobeMask = Math.exp(-((z + 0.08) ** 2) * 3.0) * Math.max(0, 0.05 - y);
      x += sign * 0.13 * lobeMask;
      y -= 0.09 * lobeMask;
    }

    // Multi-frequency ridged gyri/sulci brain folds (domain-warped for organic convolutions!)
    const wx = x * 6.5 + Math.sin(z * 5.2 + y * 4.3) * 0.85;
    const wy = y * 6.8 + Math.cos(x * 5.5 - z * 4.8) * 0.85;
    const wz = z * 6.2 + Math.sin(y * 5.0 + x * 4.5) * 0.85;
    const ridge1 = 1 - Math.abs(Math.sin(wx + wy * 0.7) * Math.cos(wz - wx * 0.6));
    const ridge2 = 1 - Math.abs(Math.sin(wz * 1.45 - wy * 1.15));
    const foldDepth = isMedial ? 0.014 : 0.048;
    const fold = 1 + (ridge1 * 0.65 + ridge2 * 0.35 - 0.5) * foldDepth;

    x = x * fold + sign * 0.27;
    y = y * fold + 0.09;
    z = z * fold - 0.03;
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Sculpt the foliated cerebellum nestled beneath the occipital lobes */
function buildCerebellumGeometry(sign) {
  const geo = new THREE.SphereGeometry(0.32, 24, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * 1.15;
    let y = pos.getY(i) * 0.72;
    let z = pos.getZ(i) * 0.92;
    // Characteristic horizontal cerebellar folia ridges
    const folia = 1 + 0.045 * Math.sin(y * 42 + z * 8);
    pos.setXYZ(i, x * folia + sign * 0.26, y * folia - 0.48, z * folia - 0.68);
  }
  geo.computeVertexNormals();
  return geo;
}

export class BrainRenderer {
  /**
   * @param {HTMLElement} container
   * @param {ReturnType<import('./graph.js').buildConnectome>} graph
   * @param {{ onNodeTap?: (nodeId:number)=>void, onNodeHover?: (nodeId:number|null, x:number, y:number)=>void }} callbacks
   */
  constructor(container, graph, callbacks = {}) {
    this.container = container;
    this.graph = graph;
    this.callbacks = callbacks;
    this.disposed = false;
    this.webglAvailable = true;
    this.contextLost = false;

    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const isSmall = Math.min(window.innerWidth, window.innerHeight) < 720;
    const lowMem = /** @type {any} */ (navigator).deviceMemory && /** @type {any} */ (navigator).deviceMemory <= 4;
    /** @type {'auto'|'high'|'eco'} */
    this.qualitySetting = 'auto';
    this.isEco = Boolean(lowMem || (isTouch && isSmall));

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x110a29, 0.08);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.03, 45);
    const camScale = (w / Math.max(1, h)) < 0.85 ? 1.48 : 1.0;
    this.camera.position.set(2.45 * camScale, 1.05 * camScale, 2.35 * camScale);

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isEco,
        alpha: true,
        powerPreference: this.isEco ? 'low-power' : 'high-performance',
      });
    } catch {
      this.webglAvailable = false;
      this._showWebGLFallback();
      return;
    }

    this.renderer.setClearColor(0x000000, 0);
    this._applyQuality();
    this.renderer.setSize(w, h);
    this.renderer.domElement.className = 'brain-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D brain model');
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.contextLost = true;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.contextLost = false;
    });

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.8;
    this.controls.maxDistance = 8.4;
    this.controls.rotateSpeed = 0.72;
    this.controls.zoomSpeed = 0.85;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.55;
    this.controls.target.set(0, 0.02, 0);
    this.controls.addEventListener('start', () => { this.controls.autoRotate = false; });

    // Scene lighting + dynamic interior Hero PointLight
    const ambient = new THREE.AmbientLight(0xd8ccf5, 0.9);
    const key = new THREE.DirectionalLight(0xffffff, 1.25);
    key.position.set(3, 5, 4);
    const rim = new THREE.DirectionalLight(0xeb8a3c, 0.78);
    rim.position.set(-4, -2, -3);
    const fill = new THREE.PointLight(0x4fe0c4, 0.75, 10);
    fill.position.set(0, -2.2, 2.2);
    this.scene.add(ambient, key, rim, fill);

    this.heroLight = new THREE.PointLight(0x4fe0c4, 0, 2.2, 1.6);
    this.scene.add(this.heroLight);

    this.brainGroup = new THREE.Group();
    this.scene.add(this.brainGroup);

    this.glowTex = createGlowTexture();
    this._buildStarfield();
    this._buildSculptedBrainModel();
    this._buildSphericalOverlay();
    this._buildEdges();
    this._buildAxonHighways();
    this._buildInteriorSpores();
    this._buildNodes();
    this._buildSignalPackets();
    this._buildFirewalls();
    this._buildPlayableHero();
    this._buildWorldEntities();

    /** @type {Array<{mesh:THREE.Mesh, age:number, maxAge:number, maxScale:number}>} */
    this.shockwaves = [];
    /** @type {Array<{points:THREE.Points, velocities:Float32Array, age:number, maxAge:number}>} */
    this.bursts = [];

    this.selectedNodeId = -1;
    this.hoveredNodeId = -1;
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this._elapsed = 0;

    this._dummy = new THREE.Object3D();
    this._color = new THREE.Color();
    this._color2 = new THREE.Color();
    this._projVec = new THREE.Vector3();
    this._camTargetPos = new THREE.Vector3();
    this._camLookPos = new THREE.Vector3();
    this._diveStartPos = new THREE.Vector3(0.3, 0.55, 3.35);
    this._tmpVecA = new THREE.Vector3();
    this._tmpVecB = new THREE.Vector3();
    this._raycaster = new THREE.Raycaster();
    this._pointerNdc = new THREE.Vector2();

    this._bindPointerEvents();
    this._bindResize();
  }

  _showWebGLFallback() {
    const div = document.createElement('div');
    div.className = 'webgl-fallback';
    div.innerHTML = `<div class="fallback-card"><h3>3D Graphics Unavailable</h3><p>Please open in Chrome or Safari with WebGL enabled.</p></div>`;
    this.container.appendChild(div);
  }

  setQuality(tier) {
    this.qualitySetting = tier;
    if (tier === 'high') this.isEco = false;
    else if (tier === 'eco') this.isEco = true;
    else {
      const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const isSmall = Math.min(window.innerWidth, window.innerHeight) < 720;
      this.isEco = isTouch && isSmall;
    }
    this._applyQuality();
  }

  _applyQuality() {
    if (!this.renderer) return;
    const maxDpr = this.isEco ? 1.35 : 2.0;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    if (this.packetPoints) this.packetPoints.geometry.setDrawRange(0, this.isEco ? 80 : this.packetCount);
    if (this.starPoints) this.starPoints.visible = !this.isEco;
  }

  _buildStarfield() {
    const count = 150;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 4.6 + Math.random() * 9.0;
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      positions[i * 3] = r * Math.sin(theta) * Math.cos(phi);
      positions[i * 3 + 1] = r * Math.cos(theta);
      positions[i * 3 + 2] = r * Math.sin(theta) * Math.sin(phi);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.starPoints = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xb3a3cc, size: 0.055, map: this.glowTex,
      transparent: true, opacity: 0.44, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.scene.add(this.starPoints);
  }

  /** Build sculpted dual-hemisphere folded 3D Brain Model (exterior + bioluminescent interior vault!) */
  _buildSculptedBrainModel() {
    this.exteriorBrainGroup = new THREE.Group();
    this.interiorVaultGroup = new THREE.Group();
    this.interiorVaultGroup.visible = false;

    const segW = this.isEco ? 36 : 48;
    const segH = this.isEco ? 26 : 36;

    // Exterior translucent glowing cortical glass material
    this.extShellMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c3eb8,
      emissive: 0x26155d,
      emissiveIntensity: 0.65,
      roughness: 0.28,
      metalness: 0.08,
      clearcoat: 0.4,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.FrontSide,
    });

    const extWireMat = new THREE.MeshBasicMaterial({
      color: 0x9b82e0,
      wireframe: true,
      transparent: true,
      opacity: 0.065,
      depthWrite: false,
    });

    // Interior bioluminescent cathedral cortical vault (seen when YOU FLY INSIDE THE BRAIN!)
    this.intVaultMat = new THREE.MeshStandardMaterial({
      color: 0x3b2280,
      emissive: 0x1c0f4a,
      emissiveIntensity: 0.85,
      roughness: 0.52,
      metalness: 0.12,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.BackSide,
    });

    this.intVeinMat = new THREE.MeshBasicMaterial({
      color: 0x7b5ee0,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
      depthWrite: false,
      side: THREE.BackSide,
    });

    for (const sign of /** @type {const} */ ([-1, 1])) {
      const hemiGeo = buildHemisphereGeometry(sign, segW, segH);
      const extMesh = new THREE.Mesh(hemiGeo, this.extShellMat);
      const extWire = new THREE.Mesh(hemiGeo, extWireMat);
      extWire.scale.setScalar(1.006);
      this.exteriorBrainGroup.add(extMesh, extWire);

      // Slightly enlarged interior vault so the 82 hubs sit cleanly inside the glowing cavern!
      const intMesh = new THREE.Mesh(hemiGeo, this.intVaultMat);
      intMesh.scale.setScalar(1.06);
      const intVein = new THREE.Mesh(hemiGeo, this.intVeinMat);
      intVein.scale.setScalar(1.055);
      this.interiorVaultGroup.add(intMesh, intVein);

      // Cerebellum lobes
      const cerebGeo = buildCerebellumGeometry(sign);
      this.exteriorBrainGroup.add(new THREE.Mesh(cerebGeo, this.extShellMat));
      const intCereb = new THREE.Mesh(cerebGeo, this.intVaultMat);
      intCereb.scale.setScalar(1.05);
      this.interiorVaultGroup.add(intCereb);
    }

    // Subtle brainstem silhouette
    const stemGeo = new THREE.CylinderGeometry(0.14, 0.10, 0.56, 14);
    const stem = new THREE.Mesh(stemGeo, this.extShellMat);
    stem.position.set(0, -0.72, -0.34);
    stem.rotation.x = 0.22;
    this.exteriorBrainGroup.add(stem);

    this.brainGroup.add(this.exteriorBrainGroup, this.interiorVaultGroup);
  }

  _buildSphericalOverlay() {
    this.sphericalOverlay = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.18, 2),
      new THREE.MeshBasicMaterial({
        color: 0x4fe0c4, wireframe: true, transparent: true, opacity: 0.16, depthWrite: false,
      })
    );
    this.sphericalOverlay.visible = false;
    this.brainGroup.add(this.sphericalOverlay);
  }

  _buildEdges() {
    const { nodes, edges } = this.graph;
    const positions = new Float32Array(edges.length * 2 * 3);
    const colors = new Float32Array(edges.length * 2 * 3);
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const pU = nodes[e.u].pos;
      const pV = nodes[e.v].pos;
      positions[i * 6 + 0] = pU[0]; positions[i * 6 + 1] = pU[1]; positions[i * 6 + 2] = pU[2];
      positions[i * 6 + 3] = pV[0]; positions[i * 6 + 4] = pV[1]; positions[i * 6 + 5] = pV[2];
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.edgeColorAttr = new THREE.BufferAttribute(colors, 3);
    geo.setAttribute('color', this.edgeColorAttr);

    this.edgeLines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.brainGroup.add(this.edgeLines);
  }

  /** Build glowing 3D tubular white-matter axon highways (visible when flying INSIDE the brain!) */
  _buildAxonHighways() {
    const { nodes, edges } = this.graph;
    // Select the strongest ~96 anatomical tracts for 3D luminous tubes (1 draw call!)
    const sorted = edges
      .map((e, idx) => ({ e, idx }))
      .sort((a, b) => b.e.weight - a.e.weight)
      .slice(0, this.isEco ? 54 : 96);

    this.highwayEdges = sorted;
    const cylGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 1.0, 6, 1, true);
    const cylMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.axonTubes = new THREE.InstancedMesh(cylGeo, cylMat, sorted.length);
    this.axonTubes.visible = false;

    const up = new THREE.Vector3(0, 1, 0);
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    const mat4 = new THREE.Matrix4();

    for (let i = 0; i < sorted.length; i++) {
      const e = sorted[i].e;
      const pU = nodes[e.u].pos;
      const pV = nodes[e.v].pos;
      a.set(pU[0], pU[1], pU[2]);
      b.set(pV[0], pV[1], pV[2]);
      mid.addVectors(a, b).multiplyScalar(0.5);
      dir.subVectors(b, a);
      const len = dir.length() || 0.001;
      dir.normalize();
      quat.setFromUnitVectors(up, dir);
      scale.set(1, len, 1);
      mat4.compose(mid, quat, scale);
      this.axonTubes.setMatrixAt(i, mat4);
      this.axonTubes.setColorAt(i, new THREE.Color(0x5c4bb8));
    }
    this.axonTubes.instanceMatrix.needsUpdate = true;
    if (this.axonTubes.instanceColor) this.axonTubes.instanceColor.needsUpdate = true;
    this.brainGroup.add(this.axonTubes);
  }

  /** Build floating bioluminescent neurotransmitter spores inside the brain for rich 3D flight parallax */
  _buildInteriorSpores() {
    const count = this.isEco ? 48 : 96;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      // Uniform inside brain ellipsoid
      let x, y, z;
      do {
        x = (Math.random() * 2 - 1) * 0.85;
        y = (Math.random() * 2 - 1) * 0.62 + 0.06;
        z = (Math.random() * 2 - 1) * 1.02;
      } while ((x / 0.85) ** 2 + ((y - 0.06) / 0.62) ** 2 + (z / 1.02) ** 2 > 1);
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.interiorSpores = new THREE.Points(geo, new THREE.PointsMaterial({
      color: 0xb5f2e8,
      size: 0.026,
      map: this.glowTex,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    this.interiorSpores.visible = false;
    this.brainGroup.add(this.interiorSpores);
  }

  _buildNodes() {
    const { nodes } = this.graph;
    const N = nodes.length;

    const sphereGeo = new THREE.SphereGeometry(0.048, 16, 12);
    const sphereMat = new THREE.MeshLambertMaterial({
      color: 0xffffff, emissive: 0x2a1c55, emissiveIntensity: 0.6,
    });
    this.nodeMesh = new THREE.InstancedMesh(sphereGeo, sphereMat, N);
    this.nodeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    const haloPos = new Float32Array(N * 3);
    const haloCol = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      haloPos[i * 3 + 0] = nodes[i].pos[0];
      haloPos[i * 3 + 1] = nodes[i].pos[1];
      haloPos[i * 3 + 2] = nodes[i].pos[2];
    }
    const haloGeo = new THREE.BufferGeometry();
    haloGeo.setAttribute('position', new THREE.BufferAttribute(haloPos, 3));
    this.haloColorAttr = new THREE.BufferAttribute(haloCol, 3);
    haloGeo.setAttribute('color', this.haloColorAttr);

    this.haloMat = new THREE.PointsMaterial({
      size: 0.30, map: this.glowTex, vertexColors: true,
      transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending,
      depthWrite: false, sizeAttenuation: true,
    });
    this.nodeHalos = new THREE.Points(haloGeo, this.haloMat);

    const hitGeo = new THREE.SphereGeometry(0.11, 8, 6);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    this.hitMeshes = [];
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(hitGeo, hitMat);
      m.position.set(nodes[i].pos[0], nodes[i].pos[1], nodes[i].pos[2]);
      m.userData.nodeId = i;
      this.hitMeshes.push(m);
      this.brainGroup.add(m);
    }

    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.105, 28),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })
    );
    this.selectionRing.visible = false;

    this.brainGroup.add(this.nodeMesh, this.nodeHalos, this.selectionRing);
  }

  _buildSignalPackets() {
    this.packetCount = 160;
    const edgesLen = this.graph.edges.length;
    this.packetEdge = new Int32Array(this.packetCount);
    this.packetT = new Float32Array(this.packetCount);
    this.packetSpeed = new Float32Array(this.packetCount);
    for (let i = 0; i < this.packetCount; i++) {
      this.packetEdge[i] = i % edgesLen;
      this.packetT[i] = Math.random();
      this.packetSpeed[i] = 0.28 + Math.random() * 0.5;
    }

    const pos = new Float32Array(this.packetCount * 3);
    const col = new Float32Array(this.packetCount * 3);
    const geo = new THREE.BufferGeometry();
    this.packetPosAttr = new THREE.BufferAttribute(pos, 3);
    this.packetColAttr = new THREE.BufferAttribute(col, 3);
    geo.setAttribute('position', this.packetPosAttr);
    geo.setAttribute('color', this.packetColAttr);

    this.packetMat = new THREE.PointsMaterial({
      size: 0.08, map: this.glowTex, vertexColors: true,
      transparent: true, opacity: 0.94, blending: THREE.AdditiveBlending,
      depthWrite: false, sizeAttenuation: true,
    });
    this.packetPoints = new THREE.Points(geo, this.packetMat);
    this.brainGroup.add(this.packetPoints);
    if (this.isEco) geo.setDrawRange(0, 80);
  }

  _buildFirewalls() {
    this.firewallMesh = new THREE.InstancedMesh(
      new THREE.IcosahedronGeometry(0.105, 0),
      new THREE.MeshBasicMaterial({ color: 0xeb8a3c, wireframe: true, transparent: true, opacity: 0.9 }),
      NUM_ROIS
    );
    this.firewallMesh.count = 0;
    this.brainGroup.add(this.firewallMesh);
  }

  /** Build the Microscopic 3D Playable BRUMINA Hero flying INSIDE the brain! */
  _buildPlayableHero() {
    this.heroGroup = new THREE.Group();
    this.heroGroup.visible = false;

    const loader = new THREE.TextureLoader();
    const loadTex = (path) => {
      const tx = loader.load(path);
      tx.colorSpace = THREE.SRGBColorSpace;
      return tx;
    };
    this.heroTextures = {
      idle: loadTex('./public/mascot/idle.png'),
      happy: loadTex('./public/mascot/happy.png'),
      worried: loadTex('./public/mascot/worried.png'),
      celebrating: loadTex('./public/mascot/celebrating.png'),
      dumbbell: loadTex('./public/mascot/dumbbell.png'),
    };
    this._currentHeroMood = 'idle';

    // Scaled cleanly (~0.145) so the 3D brain interior feels HUGE around BRUMINA!
    this.heroSpriteMat = new THREE.SpriteMaterial({
      map: this.heroTextures.idle,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    this.heroSprite = new THREE.Sprite(this.heroSpriteMat);
    this.heroSprite.scale.set(0.145, 0.145, 1);
    this.heroSprite.position.set(0, 0.025, 0);

    // Spinning Dual Neon Hover-Disc beneath BRUMINA
    this.hoverRingMat1 = new THREE.MeshBasicMaterial({ color: 0x4fe0c4, transparent: true, opacity: 0.95 });
    this.hoverRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.006, 8, 28), this.hoverRingMat1);
    this.hoverRing1.rotation.x = Math.PI / 2;
    this.hoverRing1.position.y = -0.036;

    this.hoverRingMat2 = new THREE.MeshBasicMaterial({ color: 0xeb8a3c, transparent: true, opacity: 0.82 });
    this.hoverRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.004, 8, 28), this.hoverRingMat2);
    this.hoverRing2.rotation.x = Math.PI / 2;
    this.hoverRing2.position.y = -0.04;

    this.heroAuraMat = new THREE.SpriteMaterial({
      map: this.glowTex, color: 0x4fe0c4, transparent: true, opacity: 0.65,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.heroAura = new THREE.Sprite(this.heroAuraMat);
    this.heroAura.scale.set(0.24, 0.24, 1);

    this.heroGroup.add(this.heroAura, this.hoverRing1, this.hoverRing2, this.heroSprite);
    this.brainGroup.add(this.heroGroup);

    // 3D Threat Compass Arrow floating right ahead of BRUMINA inside the brain
    const coneGeo = new THREE.ConeGeometry(0.018, 0.052, 10);
    coneGeo.rotateX(Math.PI / 2);
    this.compassMat = new THREE.MeshBasicMaterial({ color: 0xff7a29, transparent: true, opacity: 0.96 });
    this.compassArrow = new THREE.Mesh(coneGeo, this.compassMat);
    this.compassArrow.visible = false;
    this.brainGroup.add(this.compassArrow);

    // Glowing Plasma Jet Trail behind BRUMINA
    this.trailCount = 24;
    this.trailPositions = new Float32Array(this.trailCount * 3);
    const trailColors = new Float32Array(this.trailCount * 3);
    const trailGeo = new THREE.BufferGeometry();
    this.trailPosAttr = new THREE.BufferAttribute(this.trailPositions, 3);
    this.trailColAttr = new THREE.BufferAttribute(trailColors, 3);
    trailGeo.setAttribute('position', this.trailPosAttr);
    trailGeo.setAttribute('color', this.trailColAttr);
    this.trailPoints = new THREE.Points(trailGeo, new THREE.PointsMaterial({
      size: 0.055, map: this.glowTex, vertexColors: true,
      transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.trailPoints.visible = false;
    this.brainGroup.add(this.trailPoints);

    // Live Auto-Targeting Cleansing Laser Beam
    const beamGeo = new THREE.BufferGeometry();
    this.heroBeamPosAttr = new THREE.BufferAttribute(new Float32Array(6), 3);
    beamGeo.setAttribute('position', this.heroBeamPosAttr);
    this.heroBeamMat = new THREE.LineBasicMaterial({
      color: 0x4fe0c4, transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending,
    });
    this.heroBeam = new THREE.Line(beamGeo, this.heroBeamMat);
    this.heroBeam.visible = false;
    this.brainGroup.add(this.heroBeam);
  }

  /** Build Memory Shrines (with tall vertical Light Beacons!), Spiky Tau Tangles, Microglia Drones, Orbs & Sleep Wave */
  _buildWorldEntities() {
    // 1. Living 3D Memory Shrines inside the brain + Towering Golden Light Pillars!
    this.memoryGroups = [];
    const cryGeo = new THREE.OctahedronGeometry(0.064, 0);
    const ringGeo = new THREE.TorusGeometry(0.098, 0.007, 8, 24);
    const pillarGeo = new THREE.CylinderGeometry(0.012, 0.036, 0.95, 10, 1, true);
    const aegisGeo = new THREE.SphereGeometry(0.125, 16, 12);

    for (let i = 0; i < 3; i++) {
      const grp = new THREE.Group();
      grp.visible = false;

      const mat = new THREE.MeshStandardMaterial({
        color: 0xffd147, emissive: 0xeb8a3c, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.45,
      });
      const crystal = new THREE.Mesh(cryGeo, mat);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd147, transparent: true, opacity: 0.88 });
      const ring = new THREE.Mesh(ringGeo, ringMat);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: 0xffd147, transparent: true, opacity: 0.22,
        side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 0.22;

      const haloMat = new THREE.SpriteMaterial({
        map: this.glowTex, color: 0xffd147, transparent: true, opacity: 0.78,
        blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(0.32, 0.32, 1);

      const aegis = new THREE.Mesh(aegisGeo, new THREE.MeshBasicMaterial({
        color: 0x4fe0c4, wireframe: true, transparent: true, opacity: 0.6,
      }));
      aegis.visible = false;

      grp.add(pillar, halo, crystal, ring, aegis);
      this.brainGroup.add(grp);
      this.memoryGroups.push({ grp, crystal, mat, ring, ringMat, pillar, pillarMat, halo, haloMat, aegis });
    }

    // 2. Spiky 3D Crimson Tau Tangles floating inside the chambers!
    this.tangleMeshes = [];
    const tgCoreGeo = new THREE.IcosahedronGeometry(0.055, 0);
    const tgSpikeGeo = new THREE.IcosahedronGeometry(0.082, 0);
    for (let i = 0; i < 6; i++) {
      const grp = new THREE.Group();
      grp.visible = false;
      const core = new THREE.Mesh(tgCoreGeo, new THREE.MeshStandardMaterial({
        color: 0xff2a5f, emissive: 0xb80f3c, emissiveIntensity: 0.9, roughness: 0.28,
      }));
      const spikes = new THREE.Mesh(tgSpikeGeo, new THREE.MeshBasicMaterial({
        color: 0xff7a29, wireframe: true, transparent: true, opacity: 0.95,
      }));
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: this.glowTex, color: 0xff2a5f, transparent: true, opacity: 0.82,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      halo.scale.set(0.28, 0.28, 1);
      grp.add(halo, core, spikes);
      this.brainGroup.add(grp);
      this.tangleMeshes.push({ grp, core, spikes });
    }

    // 3. Autonomous 3D Microglia Drones + mini beams
    this.droneMesh = new THREE.InstancedMesh(
      new THREE.OctahedronGeometry(0.036, 0),
      new THREE.MeshBasicMaterial({ color: 0x4fe0c4 }),
      12
    );
    this.droneMesh.count = 0;
    this.brainGroup.add(this.droneMesh);

    const dBeamGeo = new THREE.BufferGeometry();
    this.droneBeamPosAttr = new THREE.BufferAttribute(new Float32Array(12 * 2 * 3), 3);
    dBeamGeo.setAttribute('position', this.droneBeamPosAttr);
    this.droneBeams = new THREE.LineSegments(dBeamGeo, new THREE.LineBasicMaterial({
      color: 0x4fe0c4, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending,
    }));
    this.brainGroup.add(this.droneBeams);

    // 4. Collectible Golden Neuro-Orbs along axon highways
    this.orbMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.034, 12, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd147 }),
      10
    );
    this.orbMesh.count = 0;
    this.brainGroup.add(this.orbMesh);

    const orbGlowGeo = new THREE.BufferGeometry();
    this.orbGlowPosAttr = new THREE.BufferAttribute(new Float32Array(10 * 3), 3);
    orbGlowGeo.setAttribute('position', this.orbGlowPosAttr);
    this.orbGlows = new THREE.Points(orbGlowGeo, new THREE.PointsMaterial({
      size: 0.17, map: this.glowTex, color: 0xffc857,
      transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.brainGroup.add(this.orbGlows);

    // 5. Sweeping Glymphatic Deep Sleep Wave
    this.sleepWaveMat = new THREE.MeshBasicMaterial({
      color: 0x4fe0c4, wireframe: true, transparent: true, opacity: 0.0,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    this.sleepWaveMesh = new THREE.Mesh(new THREE.SphereGeometry(1.15, 22, 16), this.sleepWaveMat);
    this.sleepWaveMesh.visible = false;
    this.brainGroup.add(this.sleepWaveMesh);
  }

  spawnPulseEffect(pos, colorHex = 0x4fe0c4) {
    if (!this.webglAvailable || !pos) return;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 20, 14),
      new THREE.MeshBasicMaterial({
        color: colorHex, transparent: true, opacity: 0.65,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      })
    );
    mesh.position.set(pos[0], pos[1], pos[2]);
    this.brainGroup.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge: 0.6, maxScale: 7.5 });
    this._spawnSparkBurst(pos, 0xffc857, this.isEco ? 18 : 34, 0.95);
    this.triggerShake(0.028, 0.24);
  }

  spawnSmashEffect(pos) {
    if (!this.webglAvailable || !pos) return;
    this._spawnSparkBurst(pos, 0xff4d6d, this.isEco ? 14 : 26, 1.0);
    this._spawnSparkBurst(pos, 0x4fe0c4, this.isEco ? 10 : 18, 0.78);
    this.triggerShake(0.026, 0.20);
  }

  spawnOrbBurst(pos) {
    if (!this.webglAvailable || !pos) return;
    this._spawnSparkBurst(pos, 0xffd147, this.isEco ? 8 : 14, 0.55);
  }

  spawnPlacementEffect(nodeId, colorHex) {
    if (!this.webglAvailable || nodeId < 0 || nodeId >= this.graph.nodes.length) return;
    const p = this.graph.nodes[nodeId].pos;
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(0.05, 0.08, 24),
      new THREE.MeshBasicMaterial({
        color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    mesh.position.set(p[0], p[1], p[2]);
    mesh.lookAt(this.camera.position);
    this.brainGroup.add(mesh);
    this.shockwaves.push({ mesh, age: 0, maxAge: 0.45, maxScale: 3.0 });
  }

  _spawnSparkBurst(pos, colorHex, count, speedScale) {
    const arr = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = pos[0]; arr[i * 3 + 1] = pos[1]; arr[i * 3 + 2] = pos[2];
      const theta = Math.acos(2 * Math.random() - 1);
      const phi = Math.random() * Math.PI * 2;
      const spd = (0.45 + Math.random() * 0.9) * speedScale;
      vel[i * 3] = Math.sin(theta) * Math.cos(phi) * spd;
      vel[i * 3 + 1] = Math.cos(theta) * spd;
      vel[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * spd;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: colorHex, size: 0.068, map: this.glowTex,
      transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.brainGroup.add(pts);
    this.bursts.push({ points: pts, velocities: vel, age: 0, maxAge: 0.62 });
  }

  triggerShake(intensity = 0.025, duration = 0.22) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  projectPosToScreen(pos) {
    if (!this.webglAvailable || !pos) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    this._projVec.set(pos[0], pos[1], pos[2]).applyMatrix4(this.brainGroup.matrixWorld).project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return {
      x: rect.left + (this._projVec.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-this._projVec.y * 0.5 + 0.5) * rect.height,
    };
  }

  projectNodeToScreen(nodeId) {
    if (nodeId < 0 || nodeId >= this.graph.nodes.length) return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    return this.projectPosToScreen(this.graph.nodes[nodeId].pos);
  }

  setAutoRotate(enabled) {
    if (this.controls) this.controls.autoRotate = enabled;
  }

  resetCamera() {
    if (!this.camera || !this.controls) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const camScale = (w / Math.max(1, h)) < 0.85 ? 1.48 : 1.0;
    this.camera.fov = 45;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(2.45 * camScale, 1.05 * camScale, 2.35 * camScale);
    this.controls.target.set(0, 0.02, 0);
    this.controls.update();
  }

  /**
   * Synchronize all 3D visuals with simulation + inside-the-brain game state
   * @param {import('./sim.js').TauSimulator} sim
   * @param {import('./game.js').DefenseGame | null} game
   * @param {number} dtSec
   */
  render(sim, game, dtSec) {
    if (!this.webglAvailable || this.contextLost || this.disposed) return;

    this._elapsed += dtSec;
    const t = this._elapsed;
    const { nodes, edges } = this.graph;
    const c = sim.c;
    const isSpherical = !game && sim.mode === 'spherical';
    const isInside = Boolean(game && game.diveProgress > 0.35);

    this.sphericalOverlay.visible = isSpherical;
    if (isSpherical) this.sphericalOverlay.rotation.y = t * 0.08;

    // Toggle sculpted exterior brain model (outside) vs bioluminescent interior vault (inside!)
    this.exteriorBrainGroup.visible = !isSpherical && !isInside;
    this.interiorVaultGroup.visible = isInside;
    this.axonTubes.visible = isInside;
    this.interiorSpores.visible = isInside;
    if (isInside) {
      this.interiorSpores.rotation.y = Math.sin(t * 0.15) * 0.04;
      for (let i = 0; i < this.highwayEdges.length; i++) {
        const { e, idx } = this.highwayEdges[i];
        if (sim.edgeMult[idx] < 0.5) {
          this._color.setHex(0xeb8a3c);
        } else {
          const peak = Math.max(c[e.u], c[e.v]);
          if (peak > 0.12) tauColor(peak, this._color);
          else this._color.setHex(0x5f4ac2);
        }
        this.axonTubes.setColorAt(i, this._color);
      }
      if (this.axonTubes.instanceColor) this.axonTubes.instanceColor.needsUpdate = true;
    }
    this.haloMat.size = isInside ? 0.20 : 0.30;
    this.packetMat.size = isInside ? 0.048 : 0.08;

    // Update atmospheric fog depth (deeper dreamy cavern fog when inside!)
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = isInside ? 0.36 : 0.08;
    }

    // 1. Update 82 Neural Hubs + Halos
    const haloArr = this.haloColorAttr.array;
    for (let i = 0; i < NUM_ROIS; i++) {
      const node = nodes[i];
      const val = c[i];
      const frozenSub = isSpherical && node.isSubcortical;

      if (frozenSub) {
        this._color.setHex(0x3a2e63);
        haloArr[i * 3] = 0.08; haloArr[i * 3 + 1] = 0.06; haloArr[i * 3 + 2] = 0.16;
      } else {
        tauColor(val, this._color);
        const boost = 0.42 + val * 0.90;
        haloArr[i * 3 + 0] = Math.min(1, this._color.r * boost);
        haloArr[i * 3 + 1] = Math.min(1, this._color.g * boost);
        haloArr[i * 3 + 2] = Math.min(1, this._color.b * boost);
      }

      const baseScale = isInside ? 0.72 : 0.92;
      let scale = frozenSub ? 0.60 : (node.isSubcortical ? baseScale * 1.12 : baseScale) + val * 0.65;
      if (!frozenSub && val >= 0.55) scale += Math.sin(t * 7.5 + i) * 0.11 * val;
      if (!game && (i === this.selectedNodeId || i === this.hoveredNodeId)) scale *= 1.24;

      this._dummy.position.set(node.pos[0], node.pos[1], node.pos[2]);
      this._dummy.scale.setScalar(scale);
      this._dummy.rotation.set(0, 0, 0);
      this._dummy.updateMatrix();
      this.nodeMesh.setMatrixAt(i, this._dummy.matrix);
      this.nodeMesh.setColorAt(i, this._color);
    }
    this.nodeMesh.instanceMatrix.needsUpdate = true;
    if (this.nodeMesh.instanceColor) this.nodeMesh.instanceColor.needsUpdate = true;
    this.haloColorAttr.needsUpdate = true;

    if (!game && this.selectedNodeId >= 0 && this.selectedNodeId < NUM_ROIS) {
      const sp = nodes[this.selectedNodeId].pos;
      this.selectionRing.visible = true;
      this.selectionRing.position.set(sp[0], sp[1], sp[2]);
      this.selectionRing.lookAt(this.camera.position);
    } else {
      this.selectionRing.visible = false;
    }

    // 2. Update Glowing Axon Highways
    const eCol = this.edgeColorAttr.array;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      const blocked = sim.edgeMult[i] < 0.5;
      if (isSpherical && e.isSubcortical) {
        eCol[i * 6] = eCol[i * 6 + 1] = eCol[i * 6 + 2] = 0.03;
        eCol[i * 6 + 3] = eCol[i * 6 + 4] = eCol[i * 6 + 5] = 0.03;
        continue;
      }
      if (blocked) {
        eCol[i * 6] = 0.96; eCol[i * 6 + 1] = 0.48; eCol[i * 6 + 2] = 0.18;
        eCol[i * 6 + 3] = 0.96; eCol[i * 6 + 4] = 0.48; eCol[i * 6 + 5] = 0.18;
        continue;
      }
      const cu = c[e.u];
      const cv = c[e.v];
      const act = Math.max(cu, cv);
      const dim = (isInside ? 0.30 : 0.20) + act * 0.80;
      tauColor(cu, this._color);
      tauColor(cv, this._color2);
      const mix = Math.min(1, act * 1.45);
      eCol[i * 6 + 0] = (0.36 * (1 - mix) + this._color.r * mix) * dim;
      eCol[i * 6 + 1] = (0.30 * (1 - mix) + this._color.g * mix) * dim;
      eCol[i * 6 + 2] = (0.68 * (1 - mix) + this._color.b * mix) * dim;
      eCol[i * 6 + 3] = (0.36 * (1 - mix) + this._color2.r * mix) * dim;
      eCol[i * 6 + 4] = (0.30 * (1 - mix) + this._color2.g * mix) * dim;
      eCol[i * 6 + 5] = (0.68 * (1 - mix) + this._color2.b * mix) * dim;
    }
    this.edgeColorAttr.needsUpdate = true;

    // 3. Synaptic Signal Packets racing past you along axon pathways!
    const pPos = this.packetPosAttr.array;
    const pCol = this.packetColAttr.array;
    const activePackets = this.isEco ? 80 : this.packetCount;
    for (let i = 0; i < activePackets; i++) {
      const eIdx = this.packetEdge[i];
      const e = edges[eIdx];
      const cu = c[e.u];
      const cv = c[e.v];
      const blocked = sim.edgeMult[eIdx] < 0.5 || (isSpherical && e.isSubcortical);
      const flowSpeed = blocked ? 0.04 : this.packetSpeed[i] * (0.45 + Math.abs(cu - cv) * 2.5);
      this.packetT[i] += dtSec * flowSpeed;
      if (this.packetT[i] >= 1) {
        this.packetT[i] -= 1;
        this.packetEdge[i] = (eIdx + 17) % edges.length;
      }
      const frac = cu >= cv ? this.packetT[i] : 1 - this.packetT[i];
      const pU = nodes[e.u].pos;
      const pV = nodes[e.v].pos;
      pPos[i * 3 + 0] = pU[0] + (pV[0] - pU[0]) * frac;
      pPos[i * 3 + 1] = pU[1] + (pV[1] - pU[1]) * frac;
      pPos[i * 3 + 2] = pU[2] + (pV[2] - pU[2]) * frac;

      if (blocked) {
        pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0;
      } else {
        const peak = Math.max(cu, cv);
        tauColor(peak, this._color);
        const bright = 0.28 + peak * 0.95;
        pCol[i * 3 + 0] = this._color.r * bright;
        pCol[i * 3 + 1] = this._color.g * bright;
        pCol[i * 3 + 2] = this._color.b * bright;
      }
    }
    this.packetPosAttr.needsUpdate = true;
    this.packetColAttr.needsUpdate = true;

    // 4. Inside-the-Brain Playable Hero & 3rd-Person Over-the-Shoulder Camera
    if (game) {
      this._renderPlayInsideBrain(game, t, dtSec);
    } else {
      this.heroGroup.visible = false;
      this.compassArrow.visible = false;
      this.trailPoints.visible = false;
      this.heroBeam.visible = false;
      this.heroLight.intensity = 0;
      this.firewallMesh.count = 0;
      this.droneMesh.count = 0;
      this.droneBeams.geometry.setDrawRange(0, 0);
      this.orbMesh.count = 0;
      this.orbGlows.geometry.setDrawRange(0, 0);
      this.sleepWaveMesh.visible = false;
      this.memoryGroups.forEach((m) => { m.grp.visible = false; });
      this.tangleMeshes.forEach((tg) => { tg.grp.visible = false; });
      if (Math.abs(this.camera.fov - 45) > 0.2) {
        this.camera.fov += (45 - this.camera.fov) * Math.min(1, dtSec * 6);
        this.camera.updateProjectionMatrix();
      }
      this.controls.enabled = true;
      this.controls.update();
    }

    // 5. Shockwaves & Particle Bursts
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dtSec;
      const p = sw.age / sw.maxAge;
      if (p >= 1) {
        this.brainGroup.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        /** @type {THREE.Material} */ (sw.mesh.material).dispose();
        this.shockwaves.splice(i, 1);
      } else {
        const ease = 1 - Math.pow(1 - p, 3);
        sw.mesh.scale.setScalar(1 + ease * (sw.maxScale - 1));
        /** @type {THREE.MeshBasicMaterial} */ (sw.mesh.material).opacity = (1 - p) * 0.65;
      }
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dtSec;
      const p = b.age / b.maxAge;
      if (p >= 1) {
        this.brainGroup.remove(b.points);
        b.points.geometry.dispose();
        /** @type {THREE.Material} */ (b.points.material).dispose();
        this.bursts.splice(i, 1);
      } else {
        const attr = b.points.geometry.attributes.position;
        const arr = attr.array;
        const drag = 1 - dtSec * 2.6;
        for (let k = 0; k < b.velocities.length; k++) {
          b.velocities[k] *= drag;
          arr[k] += b.velocities[k] * dtSec;
        }
        attr.needsUpdate = true;
        /** @type {THREE.PointsMaterial} */ (b.points.material).opacity = 1 - p;
      }
    }

    // 6. Micro camera shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dtSec);
      const amp = this.shakeIntensity * (this.shakeTime / 0.24);
      shakeX = (Math.random() - 0.5) * amp;
      shakeY = (Math.random() - 0.5) * amp;
    }
    this.brainGroup.position.set(shakeX, (game ? 0 : Math.sin(t * 1.1) * 0.025) + shakeY, 0);

    if (this.starPoints && this.starPoints.visible) {
      this.starPoints.rotation.y = t * 0.015;
    }

    this.renderer.render(this.scene, this.camera);
  }

  /** Render BRUMINA & all 3D entities INSIDE the sculpted brain cavern! */
  _renderPlayInsideBrain(game, t, dtSec) {
    const { nodes } = this.graph;
    const h = game.hero;
    const over = game.isOverdrive;
    const dashing = h.dashTimer > 0;

    // --- A. Playable 3D BRUMINA Mascot Hero inside the brain ---
    this.heroGroup.visible = true;
    const bob = Math.sin(t * 6.5) * 0.012;
    this.heroGroup.position.set(h.pos[0], h.pos[1] + bob, h.pos[2]);

    const desiredMood = over ? 'dumbbell' : h.mood;
    if (desiredMood !== this._currentHeroMood && this.heroTextures[desiredMood]) {
      this._currentHeroMood = desiredMood;
      this.heroSpriteMat.map = this.heroTextures[desiredMood];
      this.heroSpriteMat.needsUpdate = true;
    }

    const heroScale = over ? 0.175 : dashing ? 0.165 : 0.145;
    this.heroSprite.scale.set(heroScale, heroScale, 1);
    this.heroSpriteMat.rotation = h.bank;

    this.hoverRing1.rotation.z = t * (over ? 6.5 : 3.4);
    this.hoverRing2.rotation.z = -t * (over ? 5.0 : 2.5);
    this.hoverRingMat1.color.setHex(over ? 0xffd147 : 0x4fe0c4);
    this.hoverRingMat2.color.setHex(over ? 0xff7a29 : 0xeb8a3c);
    this.heroAuraMat.color.setHex(over ? 0xffd147 : dashing ? 0xff9f4d : 0x4fe0c4);
    const auraS = (over ? 0.34 : dashing ? 0.29 : 0.24) + Math.sin(t * 8) * 0.025;
    this.heroAura.scale.set(auraS, auraS, 1);

    // Dynamic PointLight flying with BRUMINA illuminating the interior cortical folds!
    this.heroLight.position.set(h.pos[0], h.pos[1] + 0.05, h.pos[2]);
    this.heroLight.color.setHex(over ? 0xffd147 : 0x4fe0c4);
    this.heroLight.intensity = over ? 3.2 : 2.2;

    // --- B. Plasma Jet Trail ---
    this.trailPoints.visible = true;
    const tArr = this.trailPosAttr.array;
    for (let i = this.trailCount - 1; i > 0; i--) {
      tArr[i * 3 + 0] = tArr[(i - 1) * 3 + 0];
      tArr[i * 3 + 1] = tArr[(i - 1) * 3 + 1];
      tArr[i * 3 + 2] = tArr[(i - 1) * 3 + 2];
    }
    tArr[0] = h.pos[0];
    tArr[1] = h.pos[1] - 0.02;
    tArr[2] = h.pos[2];
    this.trailPosAttr.needsUpdate = true;

    const tcArr = this.trailColAttr.array;
    for (let i = 0; i < this.trailCount; i++) {
      const f = 1 - i / this.trailCount;
      if (over || dashing) {
        tcArr[i * 3] = 1.0 * f; tcArr[i * 3 + 1] = 0.78 * f; tcArr[i * 3 + 2] = 0.25 * f;
      } else {
        tcArr[i * 3] = 0.31 * f; tcArr[i * 3 + 1] = 0.88 * f; tcArr[i * 3 + 2] = 0.77 * f;
      }
    }
    this.trailColAttr.needsUpdate = true;

    // --- C. 3D Threat Compass Arrow ---
    if (game.urgentTargetPos) {
      this._tmpVecA.set(h.pos[0], h.pos[1] + 0.075, h.pos[2]);
      this._tmpVecB.set(game.urgentTargetPos[0], game.urgentTargetPos[1], game.urgentTargetPos[2]);
      const dist = this._tmpVecA.distanceTo(this._tmpVecB);
      if (dist > 0.18) {
        this.compassArrow.visible = true;
        this._tmpVecB.sub(this._tmpVecA).normalize();
        this.compassArrow.position.copy(this._tmpVecA).addScaledVector(this._tmpVecB, 0.12);
        this.compassArrow.lookAt(game.urgentTargetPos[0], game.urgentTargetPos[1], game.urgentTargetPos[2]);
        this.compassMat.color.setHex(game.tangles.length > 0 ? 0xff2a5f : 0xff9f4d);
      } else {
        this.compassArrow.visible = false;
      }
    } else {
      this.compassArrow.visible = false;
    }

    // --- D. Cleansing Laser Beam ---
    if (h.beamTargetPos) {
      this.heroBeam.visible = true;
      const bArr = this.heroBeamPosAttr.array;
      bArr[0] = h.pos[0]; bArr[1] = h.pos[1]; bArr[2] = h.pos[2];
      bArr[3] = h.beamTargetPos[0]; bArr[4] = h.beamTargetPos[1]; bArr[5] = h.beamTargetPos[2];
      this.heroBeamPosAttr.needsUpdate = true;
      this.heroBeamMat.color.setHex(over ? 0xffd147 : 0x4fe0c4);
    } else {
      this.heroBeam.visible = false;
    }

    // --- E. Living 3D Memory Shrines + Towering Vertical Light Beacons! ---
    for (let i = 0; i < this.memoryGroups.length; i++) {
      const slot = this.memoryGroups[i];
      const mem = game.memories[i];
      if (!mem) { slot.grp.visible = false; continue; }

      slot.grp.visible = true;
      const np = nodes[mem.nodeId].pos;
      slot.grp.position.set(np[0], np[1] + 0.05 + Math.sin(t * 3.2 + i * 2) * 0.015, np[2]);
      slot.crystal.rotation.y = t * 1.9 + i;
      slot.crystal.rotation.x = Math.sin(t * 1.2 + i) * 0.22;
      slot.ring.rotation.x = Math.PI / 2 + Math.sin(t * 2 + i) * 0.3;
      slot.ring.rotation.y = t * 1.4;

      const dead = mem.integrity <= 0;
      const warn = mem.threatened && !dead;
      slot.crystal.scale.setScalar(dead ? 0.55 : warn ? (0.88 + Math.sin(t * 14) * 0.25) : 1.0);

      if (dead) {
        slot.mat.color.setHex(0x4b4166);
        slot.mat.emissive.setHex(0x1b1530);
        slot.ringMat.color.setHex(0x4b4166);
        slot.pillarMat.opacity = 0.04;
        slot.haloMat.opacity = 0.14;
      } else if (warn) {
        slot.mat.color.setHex(0xff4d6d);
        slot.mat.emissive.setHex(0xff2a5f);
        slot.ringMat.color.setHex(0xff4d6d);
        slot.pillarMat.color.setHex(0xff2a5f);
        slot.pillarMat.opacity = 0.34 + Math.sin(t * 12) * 0.12;
        slot.haloMat.color.setHex(0xff4d6d);
        slot.haloMat.opacity = 0.88;
      } else {
        slot.mat.color.setHex(0xffd147);
        slot.mat.emissive.setHex(0xeb8a3c);
        slot.ringMat.color.setHex(0xffd147);
        slot.pillarMat.color.setHex(0xffd147);
        slot.pillarMat.opacity = 0.20;
        slot.haloMat.color.setHex(0xffd147);
        slot.haloMat.opacity = 0.72;
      }

      slot.aegis.visible = game.aegisTimer > 0 && !dead;
      if (slot.aegis.visible) slot.aegis.rotation.y = -t * 1.6;
    }

    // --- F. Spiky 3D Tau Tangle Enemies ---
    for (let i = 0; i < this.tangleMeshes.length; i++) {
      const slot = this.tangleMeshes[i];
      const tg = game.tangles[i];
      if (!tg) { slot.grp.visible = false; continue; }
      slot.grp.visible = true;
      slot.grp.position.set(tg.pos[0], tg.pos[1] + Math.sin(tg.phase) * 0.018, tg.pos[2]);
      slot.core.rotation.set(t * 2.5 + i, t * 3.1, 0);
      slot.spikes.rotation.set(-t * 3.0, t * 2.2, i);
      slot.grp.scale.setScalar(0.85 + 0.25 * (tg.hp / tg.maxHp) + Math.sin(tg.phase * 2) * 0.08);
    }

    // --- G. Autonomous 3D Microglia Drones ---
    let dCount = 0;
    let dBeamVerts = 0;
    const dbArr = this.droneBeamPosAttr.array;
    for (let i = 0; i < Math.min(12, game.drones.length); i++) {
      const dr = game.drones[i];
      this._dummy.position.set(dr.pos[0], dr.pos[1] + Math.sin(t * 8 + i) * 0.012, dr.pos[2]);
      this._dummy.rotation.set(t * 3, t * 4, 0);
      this._dummy.scale.setScalar(1.0);
      this._dummy.updateMatrix();
      this.droneMesh.setMatrixAt(dCount++, this._dummy.matrix);

      if (dr.beamNodeId >= 0) {
        const tp = nodes[dr.beamNodeId].pos;
        dbArr[dBeamVerts * 3 + 0] = dr.pos[0]; dbArr[dBeamVerts * 3 + 1] = dr.pos[1]; dbArr[dBeamVerts * 3 + 2] = dr.pos[2];
        dBeamVerts++;
        dbArr[dBeamVerts * 3 + 0] = tp[0]; dbArr[dBeamVerts * 3 + 1] = tp[1]; dbArr[dBeamVerts * 3 + 2] = tp[2];
        dBeamVerts++;
      }
    }
    this.droneMesh.count = dCount;
    if (dCount > 0) this.droneMesh.instanceMatrix.needsUpdate = true;
    this.droneBeams.geometry.setDrawRange(0, dBeamVerts);
    if (dBeamVerts > 0) this.droneBeamPosAttr.needsUpdate = true;

    // --- H. Axon-Bridge Golden Neuro-Orbs ---
    let oCount = 0;
    const ogArr = this.orbGlowPosAttr.array;
    for (let i = 0; i < Math.min(10, game.orbs.length); i++) {
      const o = game.orbs[i];
      const oy = o.pos[1] + Math.sin(o.phase) * 0.022;
      this._dummy.position.set(o.pos[0], oy, o.pos[2]);
      this._dummy.rotation.set(0, t * 2, 0);
      this._dummy.scale.setScalar(0.95 + Math.sin(o.phase * 1.5) * 0.14);
      this._dummy.updateMatrix();
      this.orbMesh.setMatrixAt(oCount, this._dummy.matrix);
      ogArr[oCount * 3 + 0] = o.pos[0]; ogArr[oCount * 3 + 1] = oy; ogArr[oCount * 3 + 2] = o.pos[2];
      oCount++;
    }
    this.orbMesh.count = oCount;
    if (oCount > 0) this.orbMesh.instanceMatrix.needsUpdate = true;
    this.orbGlows.geometry.setDrawRange(0, oCount);
    if (oCount > 0) this.orbGlowPosAttr.needsUpdate = true;

    // --- I. Hub Firewalls ---
    let fCount = 0;
    for (let i = 0; i < NUM_ROIS; i++) {
      if (game.firewalls[i] > 0) {
        const p = nodes[i].pos;
        this._dummy.position.set(p[0], p[1], p[2]);
        this._dummy.scale.setScalar(1.0 + Math.sin(t * 3.5 + i) * 0.05);
        this._dummy.rotation.set(t * 0.6, t * 0.9, 0);
        this._dummy.updateMatrix();
        this.firewallMesh.setMatrixAt(fCount++, this._dummy.matrix);
      }
    }
    this.firewallMesh.count = fCount;
    if (fCount > 0) this.firewallMesh.instanceMatrix.needsUpdate = true;

    // --- J. Glymphatic Deep Sleep Wave ---
    if (game.sleepWaveTimer > 0) {
      this.sleepWaveMesh.visible = true;
      const pulseS = 0.4 + ((t * 0.75) % 1.0) * 0.85;
      this.sleepWaveMesh.scale.setScalar(pulseS);
      this.sleepWaveMesh.rotation.y = t * 0.35;
      this.sleepWaveMat.opacity = Math.min(0.28, game.sleepWaveTimer * 0.08);
    } else {
      this.sleepWaveMesh.visible = false;
    }

    // --- K. Cinematic Dive-In + 3rd-Person Over-the-Shoulder Interior Flight Camera! ---
    this.controls.enabled = false;
    const w = this.container.clientWidth || window.innerWidth;
    const hPx = this.container.clientHeight || window.innerHeight;
    const isPortrait = (w / Math.max(1, hPx)) < 0.85;

    const fwdX = Math.sin(h.yaw);
    const fwdZ = Math.cos(h.yaw);
    const behindDist = (isPortrait ? 0.56 : 0.44) + (dashing ? 0.08 : 0);
    const upOffset = isPortrait ? 0.16 : 0.13;

    // Desired 3rd-person interior camera right behind BRUMINA looking forward into the cavern!
    this._camTargetPos.set(
      h.pos[0] - fwdX * behindDist,
      h.pos[1] + upOffset,
      h.pos[2] - fwdZ * behindDist
    );

    // Smooth cinematic dive-in from outside the sculpted brain -> straight inside!
    if (game.diveProgress < 1) {
      const p = game.diveProgress;
      const ease = 1 - Math.pow(1 - p, 3);
      this.camera.position.lerpVectors(this._diveStartPos, this._camTargetPos, ease);
    } else {
      this.camera.position.lerp(this._camTargetPos, Math.min(1, dtSec * 6.5));
    }

    // Dynamic wide interior FOV (68° normal, 77° during Rocket Dash / Overdrive!)
    const targetFov = (isPortrait ? 74 : 68) + (dashing ? 8 : over ? 4 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dtSec * 5.5);
      this.camera.updateProjectionMatrix();
    }

    this._camLookPos.set(
      h.pos[0] + fwdX * 0.48,
      h.pos[1] + 0.02,
      h.pos[2] + fwdZ * 0.48
    );
    this.camera.lookAt(this._camLookPos);
  }

  _pickNode(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this._pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this._pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this._raycaster.setFromCamera(this._pointerNdc, this.camera);
    const hits = this._raycaster.intersectObjects(this.hitMeshes, false);
    return hits.length > 0 ? hits[0].object.userData.nodeId : -1;
  }

  _bindPointerEvents() {
    const el = this.renderer.domElement;
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let activePointerId = -1;

    el.addEventListener('pointerdown', (e) => {
      if (activePointerId !== -1) { activePointerId = -2; return; }
      activePointerId = e.pointerId;
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    });

    el.addEventListener('pointerup', (e) => {
      if (e.pointerId !== activePointerId) {
        if (activePointerId === -2) activePointerId = -1;
        return;
      }
      activePointerId = -1;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) < 14 && performance.now() - downTime < 450) {
        const nodeId = this._pickNode(e.clientX, e.clientY);
        if (nodeId >= 0) {
          this.selectedNodeId = nodeId;
          this.callbacks.onNodeTap?.(nodeId);
        }
      }
    });

    el.addEventListener('pointercancel', () => { activePointerId = -1; });

    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const nodeId = this._pickNode(e.clientX, e.clientY);
      this.hoveredNodeId = nodeId;
      el.style.cursor = nodeId >= 0 ? 'pointer' : 'grab';
      this.callbacks.onNodeHover?.(nodeId >= 0 ? nodeId : null, e.clientX, e.clientY);
    });
  }

  _bindResize() {
    this._onResize = () => {
      if (!this.renderer || this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    window.addEventListener('resize', this._onResize);
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    if (this.controls) this.controls.dispose();
    if (this.renderer) this.renderer.dispose();
  }
}
