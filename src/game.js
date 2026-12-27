/**
 * BRUMINA: TauSpread — Inside-the-Brain 3D Playable Hero Engine
 *
 * BRUMINA shrinks down and flies *INSIDE* the 3D 82-ROI brain model:
 *  - True 3D interior flight (`pos = [x, y, z]` inside the cortical cavity + `yaw` steering)
 *  - Smooth arcade steering: Left/Right turns & banks, Up/Down flies forward/back,
 *    with smart vertical auto-elevation toward nearby Tangles, Orbs & Memory Shrines
 *  - Tap any Memory chip or 3D neural hub to Rocket-Dash straight through the brain interior
 *  - Collectible Golden Neuro-Orbs placed right along white-matter axon bridges
 *  - Spiky 3D Tau Tangles budding from red hubs and flying inside the brain toward Memory Shrines
 *  - Golden OVERDRIVE FEVER mode, 4 Hero Abilities, Autonomous 3D Microglia Drones,
 *    5 Personal Chapters (Ch 1: Salma!) + Endless Mind Survival + Mid-Chapter Dilemmas
 */

import { CHAPTERS, ENDLESS_CONFIG } from './memories.js';

export const STORAGE_KEY = 'brumina_tauspread_hero_save_v3';
export const LEVELS = CHAPTERS;

/** @typedef {'idle'|'running'|'paused'|'dilemma'|'won'|'lost'} GameStatus */
/** @typedef {'idle'|'happy'|'worried'|'celebrating'|'dumbbell'} MascotMood */

export const HERO_ABILITIES = {
  pulse: {
    id: 'pulse',
    name: 'Pulse',
    icon: '⚡',
    baseCost: 18,
    cooldown: 2.0,
    radius: 0.78,
    basePurge: 0.66,
    desc: 'Wide shockwave inside the brain — purges nearby lobes & shatters Tangles!',
  },
  dash: {
    id: 'dash',
    name: 'Dash',
    icon: '🚀',
    baseCost: 0,
    cooldown: 1.8,
    duration: 0.45,
    desc: 'Rocket-dash forward (or straight to an endangered Memory) & SMASH Tangles!',
  },
  swarm: {
    id: 'swarm',
    name: 'Swarm',
    icon: '🛸',
    baseCost: 22,
    cooldown: 4.2,
    droneCount: 3,
    droneLife: 14.0,
    desc: 'Launch autonomous 3D Microglia drones that fly through the brain hunting tau!',
  },
  firewall: {
    id: 'firewall',
    name: 'Shield',
    icon: '🛡️',
    baseCost: 16,
    cooldown: 1.4,
    edgeMultiplier: 0.14,
    desc: 'Quarantine the neural hub beside you, cutting its white-matter spread by 86%.',
  },
};

export const UPGRADES = {
  beam: {
    id: 'beam',
    name: 'Aura & Beam Overdrive',
    icon: '✨',
    maxLevel: 3,
    costs: [1, 2, 3],
    summary: ['Base cleanse beam', '+35% beam & aura power', '+70% beam & aura power', '+110% power, wider reach'],
  },
  thrusters: {
    id: 'thrusters',
    name: 'Neuro-Thrusters',
    icon: '🚀',
    maxLevel: 3,
    costs: [1, 2, 3],
    summary: ['Base flight & energy', '+18% speed & +12 start⚡', '+34% speed & +24 start⚡', '+50% speed & +36 start⚡'],
  },
  drones: {
    id: 'drones',
    name: 'Microglia & Pulse Core',
    icon: '🛸',
    maxLevel: 3,
    costs: [1, 2, 3],
    summary: ['3 drones · base pulse', '4 drones · +15% pulse', '5 drones · +30% pulse', '6 drones · +45% pulse, −3⚡'],
  },
};

export const HEALTH_LOSS_THRESHOLD = 35;
export const STAR_THRESHOLDS = { one: 55, two: 74, three: 87 };

/** Keep any 3D interior point smoothly inside the sculpted brain cavity */
function clampInsideBrain(p) {
  const rx = 0.86;
  const ry = 0.66;
  const rz = 1.06;
  const cy = 0.06;
  const nx = p[0] / rx;
  const ny = (p[1] - cy) / ry;
  const nz = p[2] / rz;
  const mag = Math.hypot(nx, ny, nz);
  if (mag > 1.0) {
    const inv = 1.0 / mag;
    p[0] = nx * inv * rx;
    p[1] = cy + ny * inv * ry;
    p[2] = nz * inv * rz;
  }
}

/** Shortest signed angle delta in [-pi, pi] */
function angleDiff(target, current) {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** @returns {SaveData} */
export function defaultSave() {
  return {
    unlockedLevel: 1,
    bestStars: {},
    bestHealth: {},
    savedMemories: [],
    bestEndlessScore: 0,
    bestEndlessYears: 0,
    upgrades: { beam: 0, thrusters: 0, drones: 0 },
  };
}

/**
 * @typedef {Object} SaveData
 * @property {number} unlockedLevel
 * @property {Record<number, number>} bestStars
 * @property {Record<number, number>} bestHealth
 * @property {string[]} savedMemories
 * @property {number} bestEndlessScore
 * @property {number} bestEndlessYears
 * @property {{beam:number, thrusters:number, drones:number}} upgrades
 */

export function loadSave() {
  try {
    if (typeof localStorage === 'undefined') return defaultSave();
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    return {
      unlockedLevel: Math.max(1, Math.min(LEVELS.length, Number(parsed.unlockedLevel) || 1)),
      bestStars: parsed.bestStars && typeof parsed.bestStars === 'object' ? parsed.bestStars : {},
      bestHealth: parsed.bestHealth && typeof parsed.bestHealth === 'object' ? parsed.bestHealth : {},
      savedMemories: Array.isArray(parsed.savedMemories) ? parsed.savedMemories : [],
      bestEndlessScore: Number(parsed.bestEndlessScore) || 0,
      bestEndlessYears: Number(parsed.bestEndlessYears) || 0,
      upgrades: {
        beam: Math.max(0, Math.min(3, Number(parsed.upgrades?.beam) || 0)),
        thrusters: Math.max(0, Math.min(3, Number(parsed.upgrades?.thrusters) || 0)),
        drones: Math.max(0, Math.min(3, Number(parsed.upgrades?.drones) || 0)),
      },
    };
  } catch {
    return defaultSave();
  }
}

export function persistSave(save) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
    }
  } catch {}
}

export class DefenseGame {
  /**
   * @param {import('./sim.js').TauSimulator} sim
   * @param {{ persist?: boolean }} [opts]
   */
  constructor(sim, opts = {}) {
    this.sim = sim;
    this.persist = opts.persist !== false;
    this.save = this.persist ? loadSave() : defaultSave();

    /** @type {GameStatus} */
    this.status = 'idle';
    this.levelIndex = 0;
    this.isEndless = false;
    this.endlessWave = 1;
    this._nextEndlessWaveYear = 10;
    this.speedMult = 1.0;

    // Cinematic dive-in progress (0 = outside brain, 1 = fully inside behind BRUMINA)
    this.diveProgress = 0;

    // Economy, Overdrive Fever & cooldowns
    this.energy = 0;
    this.maxEnergy = 120;
    this.overdrive = 0;
    this.overdriveTimer = 0;
    this.pulseCooldown = 0;
    this.dashCooldown = 0;
    this.swarmCooldown = 0;
    this.firewallCooldown = 0;

    // Global buff timers
    this.sleepWaveTimer = 0;
    this.dampenerTimer = 0;
    this.aegisTimer = 0;

    // Combo & telemetry
    this.combo = 0;
    this.comboTimer = 0;
    this.liveScore = 0;
    this.tauPurgedTotal = 0;
    this.orbsCollected = 0;
    this.tanglesSmashed = 0;
    this.surgeTriggered = false;
    this.dilemmaTriggered = false;
    this.activeDilemma = null;

    // Playable BRUMINA Hero INSIDE the 3D Brain!
    this.hero = {
      pos: /** @type {[number,number,number]} */ ([0, 0.05, 0.55]),
      vel: /** @type {[number,number,number]} */ ([0, 0, 0]),
      yaw: Math.PI, // facing inward (-Z) into the brain interior!
      bank: 0,
      moveX: 0, // -1..1 turn left/right
      moveY: 0, // -1..1 fly forward/back
      moveZ: 0, // optional manual vertical lift (-1..1)
      dashTimer: 0,
      flyTargetPos: /** @type {[number,number,number] | null} */ (null),
      beamTargetPos: /** @type {[number,number,number] | null} */ (null),
      beamTargetNodeId: -1,
      nearestNodeId: 0,
      mood: /** @type {MascotMood} */ ('idle'),
      moodTimer: 0,
    };

    /** @type {[number,number,number] | null} */
    this.urgentTargetPos = null;

    /** @type {Uint8Array} */
    this.firewalls = new Uint8Array(sim.N);

    /** @type {Array<{id:number, pos:[number,number,number], targetNodeId:number, life:number, maxLife:number, beamNodeId:number}>} */
    this.drones = [];
    this._nextDroneId = 1;

    /** @type {Array<{id:number, pos:[number,number,number], phase:number}>} */
    this.orbs = [];
    this._nextOrbId = 1;
    this._orbSpawnTimer = 0;

    /** @type {Array<{id:number, pos:[number,number,number], hp:number, maxHp:number, targetMemIdx:number, phase:number}>} */
    this.tangles = [];
    this._nextTangleId = 1;
    this._tangleSpawnTimer = 2.6;

    /** @type {Array<{id:string, nodeId:number, title:string, short:string, domain:string, icon:string, blurb:string, integrity:number, threatened:boolean}>} */
    this.memories = [];

    this.sensory = {
      visionBlur: 0,
      languageGlitch: 0,
      memoryDim: 0,
      executiveSlow: 0,
    };

    /** @type {Array<{type:string, nodeId?:number, pos?:[number,number,number], text?:string, mood?:MascotMood, combo?:number}>} */
    this.pendingEvents = [];

    this.lastResult = {
      won: false,
      isEndless: false,
      stars: 0,
      finalHealth: 100,
      memoriesSaved: 0,
      memoriesTotal: 3,
      tanglesSmashed: 0,
      survivedYears: 0,
      reason: '',
      score: 0,
      newStarsEarned: 0,
      isNewHighScore: false,
    };
  }

  get currentLevel() {
    return this.isEndless ? ENDLESS_CONFIG : (LEVELS[this.levelIndex] || LEVELS[0]);
  }

  get isOverdrive() {
    return this.overdriveTimer > 0;
  }

  getTotalStarsEarned() {
    let sum = 0;
    for (const lvl of LEVELS) sum += Number(this.save.bestStars[lvl.id]) || 0;
    return sum;
  }

  getStarsSpent() {
    let spent = 0;
    for (const key of /** @type {const} */ (['beam', 'thrusters', 'drones'])) {
      const lv = this.save.upgrades[key];
      for (let i = 0; i < lv; i++) spent += UPGRADES[key].costs[i];
    }
    return spent;
  }

  getAvailableStars() {
    return Math.max(0, this.getTotalStarsEarned() - this.getStarsSpent());
  }

  getAbilityCost(/** @type {'pulse'|'dash'|'swarm'|'firewall'} */ id) {
    if (id === 'pulse') return Math.max(12, HERO_ABILITIES.pulse.baseCost - (this.save.upgrades.drones >= 3 ? 3 : 0));
    if (id === 'swarm') return HERO_ABILITIES.swarm.baseCost;
    if (id === 'firewall') return HERO_ABILITIES.firewall.baseCost;
    return 0;
  }

  getBeamPower() {
    return 0.80 * ([1.0, 1.35, 1.70, 2.10][this.save.upgrades.beam] || 1.0);
  }

  getAuraRadius() {
    return this.save.upgrades.beam >= 3 ? 0.64 : 0.54;
  }

  getHeroSpeed() {
    return 0.92 * ([1.0, 1.18, 1.34, 1.50][this.save.upgrades.thrusters] || 1.0);
  }

  getStartEnergy() {
    return Math.min(this.maxEnergy, this.currentLevel.startEnergy + this.save.upgrades.thrusters * 12);
  }

  getDroneCount() {
    return 3 + this.save.upgrades.drones;
  }

  getPulsePower() {
    return Math.min(0.95, HERO_ABILITIES.pulse.basePurge * ([1.0, 1.15, 1.30, 1.45][this.save.upgrades.drones] || 1.0));
  }

  buyUpgrade(/** @type {'beam'|'thrusters'|'drones'} */ key) {
    const cfg = UPGRADES[key];
    const cur = this.save.upgrades[key];
    if (cur >= cfg.maxLevel) return false;
    const cost = cfg.costs[cur];
    if (this.getAvailableStars() < cost) return false;
    this.save.upgrades[key] = cur + 1;
    if (this.persist) persistSave(this.save);
    return true;
  }

  resetUpgrades() {
    this.save.upgrades = { beam: 0, thrusters: 0, drones: 0 };
    if (this.persist) persistSave(this.save);
  }

  resetAllProgress() {
    this.save = defaultSave();
    if (this.persist) persistSave(this.save);
  }

  /** Set steering input: x = turn left/right (-1..1), y = forward/back (-1..1), z = optional up/down */
  setMoveInput(x, y, z = 0) {
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      this.hero.moveX = x / mag;
      this.hero.moveY = y / mag;
    } else {
      this.hero.moveX = x;
      this.hero.moveY = y;
    }
    this.hero.moveZ = Math.max(-1, Math.min(1, z));
    if (mag > 0.12 || Math.abs(z) > 0.12) {
      this.hero.flyTargetPos = null;
    }
  }

  /** Fly / Rocket-Dash straight through the 3D brain interior to a specific 3D point or ROI node */
  flyToPos(pos, boost = false) {
    if (!pos) return;
    this.hero.flyTargetPos = [pos[0], pos[1], pos[2]];
    if (boost && this.dashCooldown <= 0) {
      this.hero.dashTimer = HERO_ABILITIES.dash.duration;
      this.dashCooldown = HERO_ABILITIES.dash.cooldown;
      this._setHeroMood('dumbbell', 1.2);
      this._emit({ type: 'dash', pos: [...this.hero.pos], text: 'DASH 🚀' });
    }
  }

  flyToNode(nodeId, boost = false) {
    if (nodeId < 0 || nodeId >= this.sim.N) return;
    this.flyToPos(this.sim.graph.nodes[nodeId].pos, boost);
  }

  startLevel(levelId) {
    this.isEndless = false;
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelId - 1));
    this._initRun();
  }

  startEndless() {
    this.isEndless = true;
    this.endlessWave = 1;
    this._nextEndlessWaveYear = 10;
    this._initRun();
  }

  _initRun() {
    const lvl = this.currentLevel;
    this.sim.mode = 'network';
    this.sim.applySeeds(lvl.seeds, 0.0);
    this.sim.amyloid = lvl.amyloid;
    this.sim.alpha = lvl.alpha;
    this.sim.beta = lvl.beta;

    this.diveProgress = 0; // triggers smooth dive-in from outside -> INSIDE the 3D brain!
    this.firewalls.fill(0);
    this.drones = [];
    this.orbs = [];
    this.tangles = [];
    this._orbSpawnTimer = 0.5;
    this._tangleSpawnTimer = 2.6;

    this.energy = this.getStartEnergy();
    this.overdrive = 0;
    this.overdriveTimer = 0;
    this.pulseCooldown = 0;
    this.dashCooldown = 0;
    this.swarmCooldown = 0;
    this.firewallCooldown = 0;
    this.sleepWaveTimer = 0;
    this.dampenerTimer = 0;
    this.aegisTimer = 0;

    this.combo = 0;
    this.comboTimer = 0;
    this.liveScore = 0;
    this.tauPurgedTotal = 0;
    this.orbsCollected = 0;
    this.tanglesSmashed = 0;
    this.surgeTriggered = false;
    this.dilemmaTriggered = false;
    this.activeDilemma = null;
    this.speedMult = 1.0;
    this.status = 'running';
    this.pendingEvents = [];

    this.memories = lvl.memories.map((m) => ({
      ...m,
      nodeId: this.sim.graph.findId(m.key),
      integrity: 100,
      threatened: false,
    }));

    // Spawn BRUMINA right INSIDE the anterior-central cavity facing the first outbreak!
    const firstSeedId = this.sim.graph.findId(lvl.seeds[0].key);
    const seedPos = this.sim.graph.nodes[firstSeedId].pos;
    this.hero.pos = [0, 0.08, 0.52];
    this.hero.vel = [0, 0, 0];
    this.hero.yaw = Math.atan2(seedPos[0] - this.hero.pos[0], seedPos[2] - this.hero.pos[2]);
    this.hero.bank = 0;
    this.hero.moveX = 0;
    this.hero.moveY = 0;
    this.hero.moveZ = 0;
    this.hero.dashTimer = 0;
    this.hero.flyTargetPos = null;
    this.hero.beamTargetPos = null;
    this.hero.beamTargetNodeId = firstSeedId;
    this.hero.nearestNodeId = firstSeedId;
    this.hero.mood = 'idle';
    this.hero.moodTimer = 0;
    this.urgentTargetPos = [...seedPos];

    // Spawn 7 golden Neuro-Orbs along axon bridges inside the brain
    for (let i = 0; i < 7; i++) this._spawnOrb();
    // Spawn 1 spiky crimson Tau Tangle right inside the cavern!
    this._spawnTangle(firstSeedId);

    this._emit({
      type: 'mascot',
      mood: lvl.isTutorial ? 'idle' : 'dumbbell',
      text: lvl.storyIntro,
    });
  }

  restartLevel() {
    if (this.isEndless) this.startEndless();
    else this.startLevel(this.currentLevel.id);
  }

  setPaused(paused) {
    if (this.status === 'running' && paused) this.status = 'paused';
    else if (this.status === 'paused' && !paused) this.status = 'running';
  }

  _addOverdrive(amount) {
    if (this.overdriveTimer > 0) return;
    this.overdrive = Math.min(100, this.overdrive + amount);
    if (this.overdrive >= 100) {
      this.overdrive = 100;
      this.overdriveTimer = 6.5;
      this.pulseCooldown = 0;
      this.dashCooldown = 0;
      this._setHeroMood('dumbbell', 6.5);
      this._emit({
        type: 'overdrive',
        pos: [...this.hero.pos],
        mood: 'dumbbell',
        text: '🔥 GOLDEN OVERDRIVE! Fly straight through Tau Tangles to shatter them!',
      });
    }
  }

  /** Ability 1: Resonance Pulse inside the 3D brain */
  triggerPulse() {
    if (this.status !== 'running') return false;
    const cost = this.getAbilityCost('pulse');
    if (this.pulseCooldown > 0) return false;
    if (this.energy < cost) {
      this._emit({ type: 'toast', pos: [...this.hero.pos], text: `Need ${cost}⚡` });
      return false;
    }

    this.energy -= cost;
    this.pulseCooldown = this.isOverdrive ? HERO_ABILITIES.pulse.cooldown * 0.55 : HERO_ABILITIES.pulse.cooldown;

    const power = this.getPulsePower() * (this.isOverdrive ? 1.25 : 1.0);
    const radius = HERO_ABILITIES.pulse.radius * (this.isOverdrive ? 1.22 : 1.0);
    const hp = this.hero.pos;
    const { nodes } = this.sim.graph;
    let purged = 0;

    for (let i = 0; i < this.sim.N; i++) {
      const np = nodes[i].pos;
      const d = Math.hypot(np[0] - hp[0], np[1] - hp[1], np[2] - hp[2]);
      if (d <= radius) {
        const falloff = 1 - (d / radius) * 0.40;
        const rem = this.sim.c[i] * power * falloff;
        this.sim.c[i] = Math.max(0, this.sim.c[i] - rem);
        purged += rem;
      }
    }
    this.tauPurgedTotal += purged;

    let smashedHere = 0;
    for (let i = this.tangles.length - 1; i >= 0; i--) {
      const tg = this.tangles[i];
      const d = Math.hypot(tg.pos[0] - hp[0], tg.pos[1] - hp[1], tg.pos[2] - hp[2]);
      if (d <= radius * 1.2) {
        this._shatterTangle(i, true);
        smashedHere++;
      }
    }

    const mult = this.isOverdrive ? 2 : 1;
    this.liveScore += Math.round(purged * 220 * mult);

    let label = smashedHere > 0
      ? `PULSE SHATTERED ×${smashedHere} ⚡`
      : `PULSE −${Math.round(purged * 100)}% TAU ⚡`;

    if (purged >= 0.38 || smashedHere > 0) {
      this.combo++;
      this.comboTimer = 8.5;
      const rebate = Math.min(12, 4 + this.combo * 2);
      this.energy = Math.min(this.maxEnergy, this.energy + rebate);
      this._addOverdrive(18);
      label = `MEGA PURGE! +${rebate}⚡ (${this.combo}×)`;
      this._setHeroMood('happy', 1.8);
    }

    this._emit({
      type: 'pulse',
      nodeId: this.hero.nearestNodeId,
      pos: [...this.hero.pos],
      text: label,
      combo: this.combo,
    });
    return true;
  }

  /** Ability 2: Rocket Dash (forward through the brain, OR auto-lock onto nearest Tangle / Memory!) */
  triggerDash() {
    if (this.status !== 'running' || this.dashCooldown > 0) return false;
    this.dashCooldown = this.isOverdrive ? HERO_ABILITIES.dash.cooldown * 0.55 : HERO_ABILITIES.dash.cooldown;
    this.hero.dashTimer = HERO_ABILITIES.dash.duration;
    this._setHeroMood('dumbbell', 1.1);

    if (Math.hypot(this.hero.moveX, this.hero.moveY) < 0.15) {
      if (this.tangles.length > 0) {
        let bestT = this.tangles[0];
        let bestD = Infinity;
        for (const tg of this.tangles) {
          const d = Math.hypot(tg.pos[0] - this.hero.pos[0], tg.pos[1] - this.hero.pos[1], tg.pos[2] - this.hero.pos[2]);
          if (d < bestD) { bestD = d; bestT = tg; }
        }
        this.hero.flyTargetPos = [...bestT.pos];
      } else {
        let targetNode = -1;
        let worst = 101;
        for (const m of this.memories) {
          if (m.threatened && m.integrity < worst) {
            worst = m.integrity;
            targetNode = m.nodeId;
          }
        }
        if (targetNode < 0) targetNode = this._getTopHotspots(1)[0];
        this.hero.flyTargetPos = [...this.sim.graph.nodes[targetNode].pos];
      }
    }

    this._emit({ type: 'dash', pos: [...this.hero.pos], text: 'ROCKET DASH 🚀' });
    return true;
  }

  /** Ability 3: Autonomous 3D Microglia Drone Swarm */
  triggerSwarm(freeCount = 0) {
    if (this.status !== 'running' && freeCount === 0) return false;
    if (freeCount === 0) {
      const cost = this.getAbilityCost('swarm');
      if (this.swarmCooldown > 0) return false;
      if (this.energy < cost) {
        this._emit({ type: 'toast', pos: [...this.hero.pos], text: `Need ${cost}⚡` });
        return false;
      }
      this.energy -= cost;
      this.swarmCooldown = HERO_ABILITIES.swarm.cooldown;
    }

    const count = freeCount > 0 ? freeCount : this.getDroneCount();
    const hotspots = this._getTopHotspots(count);
    for (let i = 0; i < count; i++) {
      this.drones.push({
        id: this._nextDroneId++,
        pos: [
          this.hero.pos[0] + (Math.random() - 0.5) * 0.14,
          this.hero.pos[1] + (Math.random() - 0.5) * 0.14,
          this.hero.pos[2] + (Math.random() - 0.5) * 0.14,
        ],
        targetNodeId: hotspots[i % hotspots.length],
        life: HERO_ABILITIES.swarm.droneLife,
        maxLife: HERO_ABILITIES.swarm.droneLife,
        beamNodeId: -1,
      });
    }
    if (this.drones.length > 12) this.drones.splice(0, this.drones.length - 12);

    this._setHeroMood('happy', 1.6);
    this._emit({ type: 'swarm', pos: [...this.hero.pos], text: `MICROGLIA ×${count} 🛸` });
    return true;
  }

  /** Ability 4: Drop Synapse Firewall on the nearest hub inside the brain */
  triggerFirewall() {
    if (this.status !== 'running' || this.firewallCooldown > 0) return false;
    const cost = this.getAbilityCost('firewall');
    if (this.energy < cost) {
      this._emit({ type: 'toast', pos: [...this.hero.pos], text: `Need ${cost}⚡` });
      return false;
    }

    const { nodes } = this.sim.graph;
    const hp = this.hero.pos;
    let bestId = -1;
    let bestScore = -1;
    for (let i = 0; i < this.sim.N; i++) {
      if (this.firewalls[i] > 0) continue;
      const np = nodes[i].pos;
      const d = Math.hypot(np[0] - hp[0], np[1] - hp[1], np[2] - hp[2]);
      if (d < 0.72) {
        const sc = this.sim.c[i] * 2.0 + (1 - d);
        if (sc > bestScore) { bestScore = sc; bestId = i; }
      }
    }
    if (bestId < 0) bestId = this.hero.nearestNodeId;
    if (this.firewalls[bestId] > 0) {
      this._emit({ type: 'toast', pos: [...this.hero.pos], text: 'Hub already shielded' });
      return false;
    }

    this.energy -= cost;
    this.firewallCooldown = HERO_ABILITIES.firewall.cooldown;
    this.firewalls[bestId] = 1;
    for (const nb of this.sim.graph.adj[bestId]) {
      this.sim.edgeMult[nb.edgeId] = Math.min(this.sim.edgeMult[nb.edgeId], HERO_ABILITIES.firewall.edgeMultiplier);
    }

    this._emit({ type: 'firewall', nodeId: bestId, pos: [...nodes[bestId].pos], text: 'HUB SHIELDED 🛡️' });
    return true;
  }

  resolveDilemma(choiceIdx) {
    if (this.status !== 'dilemma' || !this.activeDilemma) return;
    const choice = this.activeDilemma.choices[choiceIdx] || this.activeDilemma.choices[0];
    const eff = choice.effect;

    this.activeDilemma = null;
    this.status = 'running';

    if (eff === 'sleep' || eff === 'sleep_swarm') {
      this.sleepWaveTimer = 9.5;
      for (const m of this.memories) {
        if (m.integrity > 0) m.integrity = Math.min(100, m.integrity + 15);
      }
      this._emit({ type: 'sleep_wave', mood: 'happy', text: '🌙 Glymphatic Deep Sleep Wave sweeping inside your mind!' });
    }
    if (eff === 'swarm' || eff === 'sleep_swarm') {
      this.triggerSwarm(eff === 'swarm' ? 5 : 4);
      this._emit({ type: 'mascot', mood: 'happy', text: '🛸 Autonomous Microglia Squad launched!' });
    }
    if (eff === 'dampen') {
      this.dampenerTimer = 11.0;
      this._emit({ type: 'sleep_wave', mood: 'happy', text: '🧪 Amyloid Dampener active — tau growth α halved!' });
    }
    if (eff === 'energy' || eff === 'aegis_energy') {
      this.energy = Math.min(this.maxEnergy, this.energy + 45);
      this.pulseCooldown = 0;
      this._addOverdrive(55);
      this._emit({ type: 'mascot', mood: 'dumbbell', text: '⚡ Core Overcharged! +45⚡ & Overdrive Surge!' });
    }
    if (eff === 'aegis' || eff === 'aegis_energy') {
      this.aegisTimer = 9.0;
      for (const m of this.memories) {
        if (m.integrity > 0) m.integrity = Math.min(100, m.integrity + 20);
      }
      this._emit({ type: 'mascot', mood: 'happy', text: '✨ Crystal Aegis active — all Memories shielded!' });
    }
  }

  tick(dtSec) {
    if (this.status !== 'running') return;
    const clampedDt = Math.min(0.1, Math.max(0, dtSec));
    const effDt = clampedDt * this.speedMult;
    const lvl = this.currentLevel;

    // Smooth cinematic dive-in into the 3D brain interior (~1.1s)
    if (this.diveProgress < 1) {
      this.diveProgress = Math.min(1, this.diveProgress + clampedDt * 0.95);
    }

    if (this.pulseCooldown > 0) this.pulseCooldown = Math.max(0, this.pulseCooldown - effDt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - effDt);
    if (this.swarmCooldown > 0) this.swarmCooldown = Math.max(0, this.swarmCooldown - effDt);
    if (this.firewallCooldown > 0) this.firewallCooldown = Math.max(0, this.firewallCooldown - effDt);
    if (this.sleepWaveTimer > 0) this.sleepWaveTimer = Math.max(0, this.sleepWaveTimer - effDt);
    if (this.dampenerTimer > 0) this.dampenerTimer = Math.max(0, this.dampenerTimer - effDt);
    if (this.aegisTimer > 0) this.aegisTimer = Math.max(0, this.aegisTimer - effDt);

    if (this.overdriveTimer > 0) {
      this.overdriveTimer = Math.max(0, this.overdriveTimer - effDt);
      this.overdrive = (this.overdriveTimer / 6.5) * 100;
    }

    if (this.hero.moodTimer > 0) {
      this.hero.moodTimer -= clampedDt;
      if (this.hero.moodTimer <= 0) this.hero.mood = 'idle';
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= effDt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    const sleepBonus = this.sleepWaveTimer > 0 ? 1.45 : 1.0;
    const execPenalty = 1 - this.sensory.executiveSlow * 0.25;
    this.energy = Math.min(this.maxEnergy, this.energy + lvl.energyRate * sleepBonus * execPenalty * effDt);

    this._tickHeroInteriorFlight(clampedDt);
    this._tickOrbs(effDt);
    this._tickTangles(effDt);
    this._tickHeroAndDroneCleansing(effDt);

    const waveScale = this.isEndless ? (1 + (this.endlessWave - 1) * 0.12) : 1.0;
    const alphaMult = this.dampenerTimer > 0 ? 0.45 : this.sleepWaveTimer > 0 ? 0.65 : 1.0;
    const betaMult = this.sleepWaveTimer > 0 ? 0.45 : 1.0;
    this.sim.alpha = lvl.alpha * waveScale * alphaMult;
    this.sim.beta = lvl.beta * Math.min(1.4, waveScale) * betaMult;

    const dtYears = effDt * lvl.yearsPerSec;
    const remainingYears = this.isEndless ? dtYears : Math.max(0, lvl.durationYears - this.sim.timeYears);
    this.sim.step(Math.min(dtYears, remainingYears));

    this._tickMemoriesAndSensory(effDt);
    this._updateCompassTarget();

    if (this.isEndless && this.sim.timeYears >= this._nextEndlessWaveYear) {
      this.endlessWave++;
      this._nextEndlessWaveYear += 10;
      const fresh = this._getRandomCorticalIds(2);
      for (const id of fresh) {
        this.sim.c[id] = Math.min(1, Math.max(this.sim.c[id], 0.56));
        this._spawnTangle(id);
      }
      this._emit({
        type: 'surge',
        mood: 'worried',
        text: `🌊 Wave ${this.endlessWave}! Fresh Tau Tangles erupted inside the cortex!`,
      });
    }

    if (!this.isEndless && lvl.surge && !this.surgeTriggered && this.sim.timeYears >= lvl.surge.atYear) {
      this.surgeTriggered = true;
      for (const s of lvl.surge.seeds) {
        const id = this.sim.graph.findId(s.key);
        this.sim.c[id] = Math.min(1, Math.max(this.sim.c[id], s.value));
        this._spawnTangle(id);
      }
      this._setHeroMood('worried', 3.0);
      this._emit({ type: 'surge', mood: 'worried', text: lvl.surge.message });
    }

    if (!this.isEndless && lvl.dilemma && !this.dilemmaTriggered && this.sim.timeYears >= lvl.dilemma.atYear) {
      this.dilemmaTriggered = true;
      this.activeDilemma = lvl.dilemma;
      this.status = 'dilemma';
      this._emit({ type: 'dilemma', mood: 'worried', text: lvl.dilemma.title });
      return;
    }

    const metrics = this.sim.getMetrics();
    const aliveMemories = this.memories.filter((m) => m.integrity > 0).length;

    if (metrics.brainHealth < HEALTH_LOSS_THRESHOLD || aliveMemories === 0) {
      const why = this.isEndless
        ? `Survived ${this.sim.timeYears.toFixed(1)} years (Wave ${this.endlessWave}) and smashed ${this.tanglesSmashed} Tau Tangles!`
        : aliveMemories === 0
          ? 'Your Memory Shrines faded! Follow the orange 3D compass arrow and Dash-Smash attacking Tangles.'
          : 'Tau overwhelmed the connectome! Chain Dash-Smashes for Golden Overdrive and launch Microglia Swarms.';
      this._finish(false, metrics.brainHealth, why);
      return;
    }

    if (!this.isEndless && this.sim.timeYears >= lvl.durationYears - 1e-6) {
      if (metrics.brainHealth >= STAR_THRESHOLDS.one) {
        this._finish(true, metrics.brainHealth, `Rescued ${aliveMemories}/${this.memories.length} memories inside your 3D brain!`);
      } else {
        this._finish(false, metrics.brainHealth, `Finished at ${metrics.brainHealth.toFixed(0)}% health (need ${STAR_THRESHOLDS.one}%+).`);
      }
    }
  }

  /** Smooth 3D Interior Flight inside the sculpted brain cavity! */
  _tickHeroInteriorFlight(dt) {
    const h = this.hero;
    const isDashing = h.dashTimer > 0;
    if (isDashing) h.dashTimer = Math.max(0, h.dashTimer - dt);

    const overMult = this.isOverdrive ? 1.38 : 1.0;
    const spd = this.getHeroSpeed() * overMult * (isDashing ? 2.55 : 1.0);

    let tvx = 0;
    let tvy = 0;
    let tvz = 0;
    let targetBank = 0;

    if (h.flyTargetPos) {
      const dx = h.flyTargetPos[0] - h.pos[0];
      const dy = h.flyTargetPos[1] - h.pos[1];
      const dz = h.flyTargetPos[2] - h.pos[2];
      const dist = Math.hypot(dx, dy, dz);
      if (dist < 0.08) {
        h.flyTargetPos = null;
      } else {
        const desiredYaw = Math.atan2(dx, dz);
        const dyaw = angleDiff(desiredYaw, h.yaw);
        h.yaw += dyaw * Math.min(1, dt * 8.5);
        targetBank = Math.max(-0.35, Math.min(0.35, -dyaw * 0.4));
        const flySpd = spd * 1.4;
        tvx = (dx / dist) * flySpd;
        tvy = (dy / dist) * flySpd;
        tvz = (dz / dist) * flySpd;
      }
    } else {
      // Smooth arcade turning (Left/Right steers yaw) + Forward/Back flight!
      const turnRate = 2.45;
      if (Math.abs(h.moveX) > 0.04) {
        h.yaw -= h.moveX * turnRate * dt;
        targetBank = -h.moveX * 0.30;
      }
      const fwdX = Math.sin(h.yaw);
      const fwdZ = Math.cos(h.yaw);

      // Push forward/back (or boost forward automatically during Dash!)
      const forwardThrust = isDashing && Math.abs(h.moveY) < 0.15 ? 1.0 : h.moveY;
      tvx = fwdX * forwardThrust * spd;
      tvz = fwdZ * forwardThrust * spd;

      // Smart Auto-Elevation: smoothly align Y toward the nearest target in front of BRUMINA!
      if (Math.abs(h.moveZ) > 0.05) {
        tvy = h.moveZ * spd * 0.75;
      } else if (Math.abs(forwardThrust) > 0.1 && this.urgentTargetPos) {
        const dy = this.urgentTargetPos[1] - h.pos[1];
        tvy = Math.max(-0.55, Math.min(0.55, dy * 1.3));
      }
    }

    const lerp = Math.min(1, dt * 9.5);
    h.vel[0] += (tvx - h.vel[0]) * lerp;
    h.vel[1] += (tvy - h.vel[1]) * lerp;
    h.vel[2] += (tvz - h.vel[2]) * lerp;
    h.bank += (targetBank - h.bank) * Math.min(1, dt * 10);

    h.pos[0] += h.vel[0] * dt;
    h.pos[1] += h.vel[1] * dt;
    h.pos[2] += h.vel[2] * dt;
    clampInsideBrain(h.pos);

    const { nodes } = this.sim.graph;
    let nearest = 0;
    let bestD = Infinity;
    for (let i = 0; i < this.sim.N; i++) {
      const np = nodes[i].pos;
      const d = Math.hypot(np[0] - h.pos[0], np[1] - h.pos[1], np[2] - h.pos[2]);
      if (d < bestD) { bestD = d; nearest = i; }
    }
    h.nearestNodeId = nearest;
  }

  _tickOrbs(dt) {
    this._orbSpawnTimer -= dt;
    if (this._orbSpawnTimer <= 0 && this.orbs.length < 8) {
      this._spawnOrb();
      this._orbSpawnTimer = 2.2;
    }

    const hp = this.hero.pos;
    const pickupR = this.isOverdrive ? 0.34 : 0.25;
    for (let i = this.orbs.length - 1; i >= 0; i--) {
      const orb = this.orbs[i];
      orb.phase += dt * 3.4;
      const d = Math.hypot(orb.pos[0] - hp[0], orb.pos[1] - hp[1], orb.pos[2] - hp[2]);
      if (d < pickupR) {
        this.orbs.splice(i, 1);
        this.orbsCollected++;
        this.combo++;
        this.comboTimer = 8.0;
        const gain = 14 + Math.min(6, this.combo);
        this.energy = Math.min(this.maxEnergy, this.energy + gain);
        this.liveScore += 120 * (this.isOverdrive ? 2 : 1);
        this._addOverdrive(16);
        this._emit({ type: 'orb', pos: [...orb.pos], text: `+${gain}⚡`, combo: this.combo });
      }
    }
  }

  /** Spawn golden Neuro-Orbs directly along glowing 3D axon bridges inside the brain! */
  _spawnOrb() {
    const edges = this.sim.graph.edges;
    const e = edges[Math.floor(Math.random() * edges.length)];
    const pU = this.sim.graph.nodes[e.u].pos;
    const pV = this.sim.graph.nodes[e.v].pos;
    const frac = 0.25 + Math.random() * 0.5;
    const pos = [
      pU[0] + (pV[0] - pU[0]) * frac,
      pU[1] + (pV[1] - pU[1]) * frac,
      pU[2] + (pV[2] - pU[2]) * frac,
    ];
    clampInsideBrain(pos);
    this.orbs.push({
      id: this._nextOrbId++,
      pos: /** @type {[number,number,number]} */ (pos),
      phase: Math.random() * Math.PI * 2,
    });
  }

  _spawnTangle(sourceNodeId) {
    if (this.tangles.length >= 6) return;
    const srcPos = this.sim.graph.nodes[sourceNodeId].pos;
    let bestMemIdx = 0;
    let bestD = Infinity;
    for (let i = 0; i < this.memories.length; i++) {
      if (this.memories[i].integrity <= 0) continue;
      const mp = this.sim.graph.nodes[this.memories[i].nodeId].pos;
      const d = Math.hypot(mp[0] - srcPos[0], mp[1] - srcPos[1], mp[2] - srcPos[2]);
      if (d < bestD) { bestD = d; bestMemIdx = i; }
    }
    this.tangles.push({
      id: this._nextTangleId++,
      pos: [srcPos[0], srcPos[1] + 0.04, srcPos[2]],
      hp: 1.0,
      maxHp: 1.0,
      targetMemIdx: bestMemIdx,
      phase: Math.random() * Math.PI * 2,
    });
  }

  _shatterTangle(idx, fromPulse = false) {
    const tg = this.tangles[idx];
    if (!tg) return;
    this.tangles.splice(idx, 1);
    this.tanglesSmashed++;
    this.combo++;
    this.comboTimer = 8.5;
    const gain = fromPulse ? 6 : 10;
    this.energy = Math.min(this.maxEnergy, this.energy + gain);
    this.liveScore += 280 * Math.max(1, Math.min(4, this.combo)) * (this.isOverdrive ? 2 : 1);
    this._addOverdrive(fromPulse ? 14 : 24);
    this._setHeroMood('happy', 1.6);
    this._emit({
      type: 'smash',
      pos: [...tg.pos],
      text: fromPulse ? `SHATTER! +${gain}⚡` : `SMASHED! +${gain}⚡${this.combo >= 2 ? ` (${this.combo}×)` : ''}`,
      combo: this.combo,
    });
  }

  _tickTangles(dt) {
    this._tangleSpawnTimer -= dt;
    const spawnInterval = this.isEndless ? Math.max(2.6, 5.2 - this.endlessWave * 0.35) : 5.4;
    if (this._tangleSpawnTimer <= 0 && this.tangles.length < 5) {
      const hottest = this._getTopHotspots(1)[0];
      if (this.sim.c[hottest] >= 0.44) this._spawnTangle(hottest);
      this._tangleSpawnTimer = spawnInterval;
    }

    const hp = this.hero.pos;
    const smashActive = this.hero.dashTimer > 0 || this.isOverdrive;
    const driftSpd = (this.sleepWaveTimer > 0 ? 0.09 : 0.19) * (this.isEndless ? 1 + (this.endlessWave - 1) * 0.08 : 1);

    for (let i = this.tangles.length - 1; i >= 0; i--) {
      const tg = this.tangles[i];
      tg.phase += dt * 4.5;

      const mem = this.memories[tg.targetMemIdx] || this.memories[0];
      if (mem) {
        const mp = this.sim.graph.nodes[mem.nodeId].pos;
        const dx = mp[0] - tg.pos[0];
        const dy = mp[1] - tg.pos[1];
        const dz = mp[2] - tg.pos[2];
        const dist = Math.hypot(dx, dy, dz);
        if (dist > 0.11) {
          tg.pos[0] += (dx / dist) * driftSpd * dt;
          tg.pos[1] += (dy / dist) * driftSpd * dt;
          tg.pos[2] += (dz / dist) * driftSpd * dt;
        } else if (mem.integrity > 0 && this.aegisTimer <= 0) {
          mem.integrity = Math.max(0, mem.integrity - 8.5 * dt);
          mem.threatened = true;
        }
      }

      const dHero = Math.hypot(tg.pos[0] - hp[0], tg.pos[1] - hp[1], tg.pos[2] - hp[2]);
      if (dHero < (smashActive ? 0.34 : 0.22)) {
        if (smashActive) {
          this._shatterTangle(i, false);
          continue;
        } else {
          tg.hp -= 1.4 * dt;
        }
      }
      if (tg.hp <= 0) this._shatterTangle(i, false);
    }
  }

  _tickHeroAndDroneCleansing(dt) {
    const { nodes } = this.sim.graph;
    const hp = this.hero.pos;
    const overMult = this.isOverdrive ? 2.1 : 1.0;
    const auraR = this.getAuraRadius() * (this.isOverdrive ? 1.25 : 1.0);
    const beamPow = this.getBeamPower() * overMult;
    const dashMult = this.hero.dashTimer > 0 ? 2.0 : 1.0;

    this.sim.clearance.fill(0);

    let lockedTangleIdx = -1;
    let bestTangleD = auraR * 1.15;
    for (let i = 0; i < this.tangles.length; i++) {
      const tg = this.tangles[i];
      const d = Math.hypot(tg.pos[0] - hp[0], tg.pos[1] - hp[1], tg.pos[2] - hp[2]);
      if (d < bestTangleD) { bestTangleD = d; lockedTangleIdx = i; }
    }

    let beamNode = -1;
    let bestTau = 0.06;
    for (let i = 0; i < this.sim.N; i++) {
      const np = nodes[i].pos;
      const d = Math.hypot(np[0] - hp[0], np[1] - hp[1], np[2] - hp[2]);
      if (d <= auraR) {
        const prox = 1 - (d / auraR) * 0.55;
        this.sim.clearance[i] += beamPow * 0.48 * prox * dashMult;
        if (this.sim.c[i] > bestTau) { bestTau = this.sim.c[i]; beamNode = i; }
      }
    }

    if (lockedTangleIdx >= 0) {
      const tg = this.tangles[lockedTangleIdx];
      tg.hp -= 1.45 * overMult * dt;
      this.hero.beamTargetPos = [...tg.pos];
      this.hero.beamTargetNodeId = -1;
      if (tg.hp <= 0) this._shatterTangle(lockedTangleIdx, false);
    } else if (beamNode >= 0) {
      this.sim.clearance[beamNode] += beamPow * 1.2 * dashMult;
      const cleaned = this.sim.c[beamNode] * beamPow * 0.5 * dt;
      this.tauPurgedTotal += cleaned;
      this._addOverdrive(cleaned * 14);
      this.hero.beamTargetNodeId = beamNode;
      this.hero.beamTargetPos = [...nodes[beamNode].pos];
    } else {
      this.hero.beamTargetNodeId = -1;
      this.hero.beamTargetPos = null;
    }

    // Autonomous 3D Microglia Drones flying inside the brain!
    const droneSpd = 1.15;
    for (let i = this.drones.length - 1; i >= 0; i--) {
      const dr = this.drones[i];
      dr.life -= dt;
      if (dr.life <= 0) { this.drones.splice(i, 1); continue; }
      if (this.sim.c[dr.targetNodeId] < 0.14) dr.targetNodeId = this._getTopHotspots(1)[0];
      const tp = nodes[dr.targetNodeId].pos;
      const dx = tp[0] - dr.pos[0];
      const dy = tp[1] - dr.pos[1];
      const dz = tp[2] - dr.pos[2];
      const dist = Math.hypot(dx, dy, dz) || 0.001;
      if (dist > 0.14) {
        const step = Math.min(dist, droneSpd * dt);
        dr.pos[0] += (dx / dist) * step;
        dr.pos[1] += (dy / dist) * step;
        dr.pos[2] += (dz / dist) * step;
      }
      if (dist < 0.36) {
        dr.beamNodeId = dr.targetNodeId;
        this.sim.clearance[dr.targetNodeId] += 0.60;
        for (const nb of this.sim.graph.adj[dr.targetNodeId]) {
          this.sim.clearance[nb.to] += 0.18;
        }
      } else {
        dr.beamNodeId = -1;
      }
    }
  }

  _tickMemoriesAndSensory(dt) {
    const { nodes } = this.sim.graph;
    const shielded = this.aegisTimer > 0;

    for (const m of this.memories) {
      const localTau = this.sim.c[m.nodeId];
      let nbrMax = 0;
      for (const nb of this.sim.graph.adj[m.nodeId]) {
        if (this.sim.c[nb.to] > nbrMax) nbrMax = this.sim.c[nb.to];
      }
      const threatTau = Math.max(localTau, nbrMax * 0.78);
      m.threatened = !shielded && (threatTau > 0.42 || this.tangles.some((t) => this.memories[t.targetMemIdx]?.id === m.id && Math.hypot(t.pos[0] - nodes[m.nodeId].pos[0], t.pos[1] - nodes[m.nodeId].pos[1], t.pos[2] - nodes[m.nodeId].pos[2]) < 0.45));

      if (m.integrity > 0) {
        if (!shielded && threatTau > 0.42) {
          m.integrity = Math.max(0, m.integrity - (threatTau - 0.36) * 14.0 * dt);
        } else if (localTau < 0.25) {
          m.integrity = Math.min(100, m.integrity + 4.2 * dt);
        }
      }
    }

    let occSum = 0, occCnt = 0;
    let lTempSum = 0, lTempCnt = 0;
    let mtlSum = 0, mtlCnt = 0;
    let frontSum = 0, frontCnt = 0;
    for (let i = 0; i < this.sim.N; i++) {
      const n = nodes[i];
      const v = this.sim.c[i];
      if (n.lobe === 'Occipital') { occSum += v; occCnt++; }
      if (n.lobe === 'Temporal' && n.hemi === 'L') { lTempSum += v; lTempCnt++; }
      if (n.braakTier === 1) { mtlSum += v; mtlCnt++; }
      if (n.lobe === 'Frontal') { frontSum += v; frontCnt++; }
    }
    const ramp = (avg, lo, hi) => Math.max(0, Math.min(1, (avg - lo) / (hi - lo)));
    this.sensory.visionBlur = ramp(occSum / (occCnt || 1), 0.32, 0.72);
    this.sensory.languageGlitch = ramp(lTempSum / (lTempCnt || 1), 0.36, 0.75);
    this.sensory.memoryDim = ramp(mtlSum / (mtlCnt || 1), 0.38, 0.78);
    this.sensory.executiveSlow = ramp(frontSum / (frontCnt || 1), 0.34, 0.72);
  }

  _updateCompassTarget() {
    if (this.tangles.length > 0) {
      let best = this.tangles[0];
      let bestD = Infinity;
      for (const tg of this.tangles) {
        const d = Math.hypot(tg.pos[0] - this.hero.pos[0], tg.pos[1] - this.hero.pos[1], tg.pos[2] - this.hero.pos[2]);
        if (d < bestD) { bestD = d; best = tg; }
      }
      this.urgentTargetPos = [...best.pos];
      return;
    }
    const threatened = this.memories.filter((m) => m.threatened).sort((a, b) => a.integrity - b.integrity);
    if (threatened.length > 0) {
      this.urgentTargetPos = [...this.sim.graph.nodes[threatened[0].nodeId].pos];
      return;
    }
    const hot = this._getTopHotspots(1)[0];
    this.urgentTargetPos = [...this.sim.graph.nodes[hot].pos];
  }

  _getTopHotspots(k) {
    const arr = [];
    for (let i = 0; i < this.sim.N; i++) arr.push({ i, v: this.sim.c[i] });
    arr.sort((a, b) => b.v - a.v);
    return arr.slice(0, Math.max(1, k)).map((x) => x.i);
  }

  _getRandomCorticalIds(k) {
    const out = [];
    for (let i = 0; i < k; i++) out.push(Math.floor(Math.random() * 68));
    return out;
  }

  _setHeroMood(mood, sec) {
    this.hero.mood = mood;
    this.hero.moodTimer = Math.max(this.hero.moodTimer, sec);
  }

  _finish(won, finalHealth, reason) {
    const lvl = this.currentLevel;
    const savedList = this.memories.filter((m) => m.integrity > 0);
    const memoriesSaved = savedList.length;

    let stars = 0;
    if (won && !this.isEndless) {
      if (finalHealth >= STAR_THRESHOLDS.three && memoriesSaved === this.memories.length) stars = 3;
      else if (finalHealth >= STAR_THRESHOLDS.two && memoriesSaved >= 2) stars = 2;
      else stars = 1;
    }

    const prevStars = this.isEndless ? 0 : (Number(this.save.bestStars[lvl.id]) || 0);
    const newStarsEarned = Math.max(0, stars - prevStars);
    const score = Math.round(this.liveScore + finalHealth * 90 + memoriesSaved * 600 + stars * 500 + (this.isEndless ? this.sim.timeYears * 180 : 0));

    let isNewHighScore = false;
    if (this.isEndless) {
      if (score > this.save.bestEndlessScore) {
        this.save.bestEndlessScore = score;
        isNewHighScore = true;
      }
      if (this.sim.timeYears > this.save.bestEndlessYears) {
        this.save.bestEndlessYears = Number(this.sim.timeYears.toFixed(1));
      }
      if (this.persist) persistSave(this.save);
    } else if (won) {
      this.save.bestStars[lvl.id] = Math.max(prevStars, stars);
      this.save.bestHealth[lvl.id] = Math.max(Number(this.save.bestHealth[lvl.id]) || 0, Math.round(finalHealth));
      for (const m of savedList) {
        if (!this.save.savedMemories.includes(m.id)) this.save.savedMemories.push(m.id);
      }
      if (lvl.id < LEVELS.length) {
        this.save.unlockedLevel = Math.max(this.save.unlockedLevel, lvl.id + 1);
      }
      if (this.persist) persistSave(this.save);
    }

    this.status = won ? 'won' : 'lost';
    this.hero.mood = won || isNewHighScore ? 'celebrating' : 'worried';
    this.lastResult = {
      won,
      isEndless: this.isEndless,
      stars,
      finalHealth,
      memoriesSaved,
      memoriesTotal: this.memories.length,
      tanglesSmashed: this.tanglesSmashed,
      survivedYears: this.sim.timeYears,
      reason,
      score,
      newStarsEarned,
      isNewHighScore,
    };

    this._emit({
      type: won ? 'won' : 'lost',
      mood: this.hero.mood,
      text: won ? `${stars}★ Victory! Rescued ${memoriesSaved}/${this.memories.length} Memories` : reason,
    });
  }

  drainEvents() {
    if (this.pendingEvents.length === 0) return [];
    const copy = this.pendingEvents.slice();
    this.pendingEvents.length = 0;
    return copy;
  }

  _emit(ev) {
    this.pendingEvents.push(ev);
  }
}
