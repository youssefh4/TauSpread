/**
 * BRUMINA: TauSpread — Playable Hero & Explore UI Controller
 * Wires:
 *  - Touch Virtual Thumbstick + Keyboard WASD/Arrows/Space/Shift/Q/E + Tap-to-Dash
 *  - Tappable 3-Memory Crystal Strip, Overdrive Fever Bar, 4 Arcade Ability Buttons
 *  - Live Lobe Sensory FX (Occipital blur & Left Temporal glitch)
 *  - Mid-Chapter Story Dilemmas, 5 Personal Chapters + Endless Mind + Upgrade Lab + Memory Album
 *  - Procedural Web Audio Synth SFX + 1-tap Mute
 */

import { SUBTYPES } from './sim.js';
import { LEVELS, UPGRADES } from './game.js';
import { TrajectoryChart } from './chart.js';
import { mountAboutView, mountResearchView } from './research.js';

const MASCOT_SRC = {
  idle: './public/mascot/idle.png',
  happy: './public/mascot/happy.png',
  worried: './public/mascot/worried.png',
  celebrating: './public/mascot/celebrating.png',
  dumbbell: './public/mascot/dumbbell.png',
};

export class AppUI {
  /**
   * @param {{
   *   graph: ReturnType<import('./graph.js').buildConnectome>,
   *   sim: import('./sim.js').TauSimulator,
   *   game: import('./game.js').DefenseGame,
   *   renderer: import('./render.js').BrainRenderer,
   *   sound: import('./audio.js').SoundEngine
   * }} deps
   */
  constructor({ graph, sim, game, renderer, sound }) {
    this.graph = graph;
    this.sim = sim;
    this.game = game;
    this.renderer = renderer;
    this.sound = sound;

    /** @type {'explore'|'play'} */
    this.activeMode = 'explore';
    this.explorePlaying = true;
    this.exploreSpeed = 0.7;
    this.currentSubtype = /** @type {keyof typeof SUBTYPES} */ ('limbic');
    this.judgeUnlockAll = false;
    this._mascotHideTimer = 0;
    this._keys = new Set();
    this._joyVec = { x: 0, y: 0 };

    this.el = {
      popupLayer: /** @type {HTMLElement} */ (document.getElementById('popup-layer')),
      tooltip: /** @type {HTMLElement} */ (document.getElementById('hover-tooltip')),
      sensoryVignette: /** @type {HTMLElement} */ (document.getElementById('sensory-vignette')),
      sensoryBanner: /** @type {HTMLElement} */ (document.getElementById('sensory-banner')),
      brandBtn: /** @type {HTMLButtonElement} */ (document.getElementById('brand-btn')),
      soundToggleBtn: /** @type {HTMLButtonElement} */ (document.getElementById('sound-toggle-btn')),
      navTabs: Array.from(document.querySelectorAll('.nav-tab')),

      welcomeCard: /** @type {HTMLElement} */ (document.getElementById('welcome-card')),
      welcomePlayBtn: /** @type {HTMLButtonElement} */ (document.getElementById('welcome-play-btn')),
      welcomeExploreBtn: /** @type {HTMLButtonElement} */ (document.getElementById('welcome-explore-btn')),

      // Explore HUD
      exploreHud: /** @type {HTMLElement} */ (document.getElementById('explore-hud')),
      expYear: /** @type {HTMLElement} */ (document.getElementById('exp-year')),
      expStage: /** @type {HTMLElement} */ (document.getElementById('exp-stage')),
      expMean: /** @type {HTMLElement} */ (document.getElementById('exp-mean')),
      expRegionText: /** @type {HTMLElement} */ (document.getElementById('exp-region-text')),
      expDrawer: /** @type {HTMLElement} */ (document.getElementById('explore-drawer')),
      expDrawerToggle: /** @type {HTMLButtonElement} */ (document.getElementById('exp-drawer-toggle')),
      expPlayBtn: /** @type {HTMLButtonElement} */ (document.getElementById('exp-play-btn')),
      expResetBtn: /** @type {HTMLButtonElement} */ (document.getElementById('exp-reset-btn')),
      expAmyloidQuick: /** @type {HTMLButtonElement} */ (document.getElementById('exp-amyloid-quick')),
      expModeNote: /** @type {HTMLElement} */ (document.getElementById('exp-mode-note')),
      expSphericalHint: /** @type {HTMLElement} */ (document.getElementById('exp-spherical-hint')),
      sliderAlpha: /** @type {HTMLInputElement} */ (document.getElementById('slider-alpha')),
      sliderBeta: /** @type {HTMLInputElement} */ (document.getElementById('slider-beta')),
      sliderSpeed: /** @type {HTMLInputElement} */ (document.getElementById('slider-speed')),
      valAlpha: /** @type {HTMLElement} */ (document.getElementById('val-alpha')),
      valBeta: /** @type {HTMLElement} */ (document.getElementById('val-beta')),
      valSpeed: /** @type {HTMLElement} */ (document.getElementById('val-speed')),
      expCamReset: /** @type {HTMLButtonElement} */ (document.getElementById('exp-cam-reset')),
      exploreChart: /** @type {HTMLCanvasElement} */ (document.getElementById('explore-chart')),

      // Playable Hero HUD
      gameHud: /** @type {HTMLElement} */ (document.getElementById('game-hud')),
      gameLevelBadge: /** @type {HTMLElement} */ (document.getElementById('game-level-badge')),
      gameHealthLabel: /** @type {HTMLElement} */ (document.getElementById('game-health-label')),
      gameYearLabel: /** @type {HTMLElement} */ (document.getElementById('game-year-label')),
      gameHealthFill: /** @type {HTMLElement} */ (document.getElementById('game-health-fill')),
      gameSpeedBtn: /** @type {HTMLButtonElement} */ (document.getElementById('game-speed-btn')),
      gamePauseBtn: /** @type {HTMLButtonElement} */ (document.getElementById('game-pause-btn')),
      gameRestartBtn: /** @type {HTMLButtonElement} */ (document.getElementById('game-restart-btn')),
      gameHubBtn: /** @type {HTMLButtonElement} */ (document.getElementById('game-hub-btn')),
      memoryStrip: /** @type {HTMLElement} */ (document.getElementById('memory-strip')),

      joystickZone: /** @type {HTMLElement} */ (document.getElementById('joystick-zone')),
      joystickKnob: /** @type {HTMLElement} */ (document.getElementById('joystick-knob')),
      gameScorePill: /** @type {HTMLElement} */ (document.getElementById('game-score-pill')),
      gameComboPill: /** @type {HTMLElement} */ (document.getElementById('game-combo-pill')),
      gameEnergyText: /** @type {HTMLElement} */ (document.getElementById('game-energy-text')),
      gameEnergyFill: /** @type {HTMLElement} */ (document.getElementById('game-energy-fill')),
      overdriveLabel: /** @type {HTMLElement} */ (document.getElementById('overdrive-label')),
      gameOverdriveText: /** @type {HTMLElement} */ (document.getElementById('game-overdrive-text')),
      gameOverdriveFill: /** @type {HTMLElement} */ (document.getElementById('game-overdrive-fill')),

      btnDash: /** @type {HTMLButtonElement} */ (document.getElementById('btn-dash')),
      btnPulse: /** @type {HTMLButtonElement} */ (document.getElementById('btn-pulse')),
      btnSwarm: /** @type {HTMLButtonElement} */ (document.getElementById('btn-swarm')),
      btnFirewall: /** @type {HTMLButtonElement} */ (document.getElementById('btn-firewall')),
      costPulse: /** @type {HTMLElement} */ (document.getElementById('cost-pulse')),
      costSwarm: /** @type {HTMLElement} */ (document.getElementById('cost-swarm')),
      costFirewall: /** @type {HTMLElement} */ (document.getElementById('cost-firewall')),
      cdDash: /** @type {HTMLElement} */ (document.getElementById('cd-dash')),
      cdPulse: /** @type {HTMLElement} */ (document.getElementById('cd-pulse')),
      cdSwarm: /** @type {HTMLElement} */ (document.getElementById('cd-swarm')),
      cdFirewall: /** @type {HTMLElement} */ (document.getElementById('cd-firewall')),

      mascotDock: /** @type {HTMLElement} */ (document.getElementById('mascot-dock')),
      mascotImg: /** @type {HTMLImageElement} */ (document.getElementById('mascot-img')),
      mascotBubble: /** @type {HTMLElement} */ (document.getElementById('mascot-bubble')),
      mascotText: /** @type {HTMLElement} */ (document.getElementById('mascot-text')),

      // Dilemma Modal
      dilemmaModal: /** @type {HTMLElement} */ (document.getElementById('dilemma-modal')),
      dilemmaTitle: /** @type {HTMLElement} */ (document.getElementById('dilemma-title')),
      dilemmaPrompt: /** @type {HTMLElement} */ (document.getElementById('dilemma-prompt')),
      dilemmaChoices: /** @type {HTMLElement} */ (document.getElementById('dilemma-choices')),

      // Play Hub Modal
      playHubModal: /** @type {HTMLElement} */ (document.getElementById('play-hub-modal')),
      hubCloseBtn: /** @type {HTMLButtonElement} */ (document.getElementById('hub-close-btn')),
      hubStarBank: /** @type {HTMLElement} */ (document.getElementById('hub-star-bank')),
      hubTabs: Array.from(document.querySelectorAll('.hub-tab')),
      hubLevelsPane: /** @type {HTMLElement} */ (document.getElementById('hub-levels-pane')),
      hubUpgradesPane: /** @type {HTMLElement} */ (document.getElementById('hub-upgrades-pane')),
      hubAlbumPane: /** @type {HTMLElement} */ (document.getElementById('hub-album-pane')),
      levelsList: /** @type {HTMLElement} */ (document.getElementById('levels-list')),
      startEndlessBtn: /** @type {HTMLButtonElement} */ (document.getElementById('start-endless-btn')),
      endlessBestText: /** @type {HTMLElement} */ (document.getElementById('endless-best-text')),
      upgradesList: /** @type {HTMLElement} */ (document.getElementById('upgrades-list')),
      albumGrid: /** @type {HTMLElement} */ (document.getElementById('album-grid')),
      albumCountPill: /** @type {HTMLElement} */ (document.getElementById('album-count-pill')),
      availStarsText: /** @type {HTMLElement} */ (document.getElementById('avail-stars-text')),
      upgradeDot: /** @type {HTMLElement} */ (document.getElementById('upgrade-dot')),
      judgeUnlockToggle: /** @type {HTMLInputElement} */ (document.getElementById('judge-unlock-toggle')),
      refundUpgradesBtn: /** @type {HTMLButtonElement} */ (document.getElementById('refund-upgrades-btn')),
      resetSaveBtn: /** @type {HTMLButtonElement} */ (document.getElementById('reset-save-btn')),

      // Result Modal
      resultModal: /** @type {HTMLElement} */ (document.getElementById('result-modal')),
      resultMascot: /** @type {HTMLImageElement} */ (document.getElementById('result-mascot')),
      resultStars: /** @type {HTMLElement} */ (document.getElementById('result-stars')),
      resultTitle: /** @type {HTMLElement} */ (document.getElementById('result-title')),
      resultReason: /** @type {HTMLElement} */ (document.getElementById('result-reason')),
      resMemories: /** @type {HTMLElement} */ (document.getElementById('res-memories')),
      resSmashed: /** @type {HTMLElement} */ (document.getElementById('res-smashed')),
      resScore: /** @type {HTMLElement} */ (document.getElementById('res-score')),
      resNextBtn: /** @type {HTMLButtonElement} */ (document.getElementById('res-next-btn')),
      resAlbumBtn: /** @type {HTMLButtonElement} */ (document.getElementById('res-album-btn')),
      resUpgradeBtn: /** @type {HTMLButtonElement} */ (document.getElementById('res-upgrade-btn')),
      resRetryBtn: /** @type {HTMLButtonElement} */ (document.getElementById('res-retry-btn')),

      // Research & About
      researchModal: /** @type {HTMLElement} */ (document.getElementById('research-modal')),
      researchMount: /** @type {HTMLElement} */ (document.getElementById('research-mount')),
      researchCloseBtn: /** @type {HTMLButtonElement} */ (document.getElementById('research-close-btn')),
      aboutModal: /** @type {HTMLElement} */ (document.getElementById('about-modal')),
      aboutMount: /** @type {HTMLElement} */ (document.getElementById('about-mount')),
      aboutCloseBtn: /** @type {HTMLButtonElement} */ (document.getElementById('about-close-btn')),
    };

    this.chart = new TrajectoryChart(this.el.exploreChart);
    this.animateResearchStats = mountResearchView(this.el.researchMount);
    mountAboutView(this.el.aboutMount);

    this._bindEvents();
    this._bindJoystick();
    this._bindKeyboard();
    this._syncExploreSliders();
    this._renderPlayHub();
  }

  _bindEvents() {
    this.el.soundToggleBtn.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      this.el.soundToggleBtn.textContent = muted ? '🔇' : '🔊';
    });

    this.el.brandBtn.addEventListener('click', () => {
      this._closeAllModals();
      this.enterExplore(true);
    });

    this.el.navTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.unlock();
        const tab = btn.getAttribute('data-tab');
        if (tab === 'explore') {
          this._closeAllModals();
          this.enterExplore(false);
        } else if (tab === 'play') {
          this._closeAllModals();
          this.openPlayHub('levels');
        } else if (tab === 'research') {
          this._closeAllModals();
          this._openModal(this.el.researchModal, 'research');
          this.animateResearchStats();
        } else if (tab === 'about') {
          this._closeAllModals();
          this._openModal(this.el.aboutModal, 'about');
        }
      });
    });

    this.el.welcomePlayBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.el.welcomeCard.classList.add('hidden');
      this.openPlayHub('levels');
    });
    this.el.welcomeExploreBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.enterExplore(false);
    });

    // Explore Drawer & Controls
    this.el.expDrawerToggle.addEventListener('click', () => {
      const collapsed = this.el.expDrawer.classList.toggle('collapsed');
      this.el.expDrawerToggle.textContent = collapsed ? 'Controls ▲' : 'Hide ▼';
      this.el.expDrawerToggle.setAttribute('aria-expanded', String(!collapsed));
      if (!collapsed) this.chart.draw();
    });
    this.el.expPlayBtn.addEventListener('click', () => {
      this.explorePlaying = !this.explorePlaying;
      this.el.expPlayBtn.textContent = this.explorePlaying ? '⏸ Pause' : '▶ Play';
    });
    this.el.expResetBtn.addEventListener('click', () => {
      this.sim.applySubtype(this.currentSubtype);
      this.chart.clear();
      this.explorePlaying = true;
      this.el.expPlayBtn.textContent = '⏸ Pause';
    });
    this.el.expAmyloidQuick.addEventListener('click', () => {
      this.sim.setAmyloid(this.sim.amyloid === 'pos' ? 'neg' : 'pos');
      this._syncExploreSliders();
    });

    document.querySelectorAll('[data-model]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = /** @type {'network'|'spherical'} */ (btn.getAttribute('data-model'));
        this.sim.mode = mode;
        document.querySelectorAll('[data-model]').forEach((b) => b.classList.toggle('active', b === btn));
        this.el.expModeNote.textContent = mode === 'network' ? '82-ROI Connectome' : '68 Cortical Only';
        this.el.expSphericalHint.classList.toggle('hidden', mode !== 'spherical');
        this.sim.applySubtype(this.currentSubtype);
        this.chart.clear();
      });
    });

    document.querySelectorAll('[data-subtype]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const st = /** @type {keyof typeof SUBTYPES} */ (btn.getAttribute('data-subtype'));
        this.currentSubtype = st;
        document.querySelectorAll('[data-subtype]').forEach((b) => b.classList.toggle('active', b === btn));
        this.sim.applySubtype(st);
        this.chart.clear();
        this.explorePlaying = true;
        this.el.expPlayBtn.textContent = '⏸ Pause';
        this.el.expRegionText.textContent = `${SUBTYPES[st].name}: ${SUBTYPES[st].description}`;
      });
    });

    this.el.sliderAlpha.addEventListener('input', () => {
      this.sim.alpha = parseFloat(this.el.sliderAlpha.value);
      this.el.valAlpha.textContent = this.sim.alpha.toFixed(2);
    });
    this.el.sliderBeta.addEventListener('input', () => {
      this.sim.beta = parseFloat(this.el.sliderBeta.value);
      this.el.valBeta.textContent = this.sim.beta.toFixed(2);
    });
    this.el.sliderSpeed.addEventListener('input', () => {
      this.exploreSpeed = parseFloat(this.el.sliderSpeed.value);
      this.el.valSpeed.textContent = `${this.exploreSpeed.toFixed(1)}×`;
    });
    this.el.expCamReset.addEventListener('click', () => {
      this.renderer.resetCamera();
      this.renderer.setAutoRotate(true);
    });
    document.querySelectorAll('[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = /** @type {'auto'|'high'|'eco'} */ (btn.getAttribute('data-quality'));
        this.renderer.setQuality(q);
        document.querySelectorAll('[data-quality]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });

    // Play Mode Top Controls
    this.el.gameSpeedBtn.addEventListener('click', () => {
      const next = this.game.speedMult === 1 ? 1.5 : this.game.speedMult === 1.5 ? 2 : 1;
      this.game.speedMult = next;
      this.el.gameSpeedBtn.textContent = `${next}×`;
    });
    this.el.gamePauseBtn.addEventListener('click', () => {
      const paused = this.game.status === 'running';
      this.game.setPaused(paused);
      this.el.gamePauseBtn.textContent = paused ? '▶' : '⏸';
    });
    this.el.gameRestartBtn.addEventListener('click', () => {
      this.game.restartLevel();
      this.el.gamePauseBtn.textContent = '⏸';
      this.el.gameSpeedBtn.textContent = '1×';
      this._renderMemoryStrip();
    });
    this.el.gameHubBtn.addEventListener('click', () => {
      this.game.setPaused(true);
      this.openPlayHub('levels');
    });

    this.el.mascotDock.addEventListener('click', () => {
      this.el.mascotDock.classList.add('hidden');
    });

    // Arcade Ability Pad Buttons
    this.el.btnDash.addEventListener('click', () => { this.sound.unlock(); this.game.triggerDash(); });
    this.el.btnPulse.addEventListener('click', () => { this.sound.unlock(); this.game.triggerPulse(); });
    this.el.btnSwarm.addEventListener('click', () => { this.sound.unlock(); this.game.triggerSwarm(); });
    this.el.btnFirewall.addEventListener('click', () => { this.sound.unlock(); this.game.triggerFirewall(); });

    // Hub Tabs & Actions
    this.el.hubTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-hubtab') || 'levels';
        this._switchHubTab(t);
      });
    });
    this.el.hubCloseBtn.addEventListener('click', () => {
      this.el.playHubModal.classList.add('hidden');
      if (this.activeMode === 'play' && this.game.status === 'paused') {
        this.game.setPaused(false);
        this.el.gamePauseBtn.textContent = '⏸';
      } else if (this.activeMode !== 'play') {
        this._setActiveTab('explore');
      }
    });
    this.el.startEndlessBtn.addEventListener('click', () => this.startEndlessMission());
    this.el.judgeUnlockToggle.addEventListener('change', () => {
      this.judgeUnlockAll = this.el.judgeUnlockToggle.checked;
      this._renderPlayHub();
    });
    this.el.refundUpgradesBtn.addEventListener('click', () => {
      this.game.resetUpgrades();
      this._renderPlayHub();
    });
    this.el.resetSaveBtn.addEventListener('click', () => {
      this.game.resetAllProgress();
      this._renderPlayHub();
    });

    // Result Modal Buttons
    this.el.resNextBtn.addEventListener('click', () => {
      this.el.resultModal.classList.add('hidden');
      const nextId = Math.min(LEVELS.length, this.game.currentLevel.id + 1);
      this.startMission(nextId);
    });
    this.el.resAlbumBtn.addEventListener('click', () => {
      this.el.resultModal.classList.add('hidden');
      this.openPlayHub('album');
    });
    this.el.resUpgradeBtn.addEventListener('click', () => {
      this.el.resultModal.classList.add('hidden');
      this.openPlayHub('upgrades');
    });
    this.el.resRetryBtn.addEventListener('click', () => {
      this.el.resultModal.classList.add('hidden');
      if (this.game.isEndless) this.startEndlessMission();
      else this.startMission(this.game.currentLevel.id);
    });

    // Research & About closes
    this.el.researchCloseBtn.addEventListener('click', () => this._closeAllModals());
    this.el.aboutCloseBtn.addEventListener('click', () => this._closeAllModals());
    [this.el.researchModal, this.el.aboutModal].forEach((m) => {
      m.addEventListener('click', (e) => { if (e.target === m) this._closeAllModals(); });
    });
  }

  /** Responsive Touch + Mouse Virtual Thumbstick */
  _bindJoystick() {
    const zone = this.el.joystickZone;
    const knob = this.el.joystickKnob;
    let pointerId = -1;
    const maxR = 32;

    const updateStick = (clientX, clientY) => {
      const rect = zone.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      knob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
      this._joyVec.x = dx / maxR;
      this._joyVec.y = -dy / maxR; // up on screen = +lat!
      this._syncMovementVector();
    };

    const resetStick = () => {
      pointerId = -1;
      knob.style.transform = 'translate(0px, 0px)';
      this._joyVec.x = 0;
      this._joyVec.y = 0;
      this._syncMovementVector();
    };

    zone.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.sound.unlock();
      pointerId = e.pointerId;
      zone.setPointerCapture(pointerId);
      updateStick(e.clientX, e.clientY);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });
    zone.addEventListener('pointerup', (e) => {
      if (e.pointerId !== pointerId) return;
      resetStick();
    });
    zone.addEventListener('pointercancel', resetStick);
  }

  /** Desktop Keyboard Controls: WASD / Arrows + Space / Shift / Q / E */
  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (this.activeMode !== 'play' || this.game.status !== 'running') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'r', 'f', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        this._keys.add(k);
        this._syncMovementVector();
      } else if (k === ' ') {
        e.preventDefault();
        this.sound.unlock();
        this.game.triggerPulse();
      } else if (k === 'shift') {
        e.preventDefault();
        this.sound.unlock();
        this.game.triggerDash();
      } else if (k === 'q') {
        this.sound.unlock();
        this.game.triggerSwarm();
      } else if (k === 'e') {
        this.sound.unlock();
        this.game.triggerFirewall();
      }
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (this._keys.delete(k)) {
        this._syncMovementVector();
      }
    });
  }

  _syncMovementVector() {
    let kx = 0;
    let ky = 0;
    let kz = 0;
    if (this._keys.has('a') || this._keys.has('arrowleft')) kx -= 1;
    if (this._keys.has('d') || this._keys.has('arrowright')) kx += 1;
    if (this._keys.has('w') || this._keys.has('arrowup')) ky += 1;
    if (this._keys.has('s') || this._keys.has('arrowdown')) ky -= 1;
    if (this._keys.has('r')) kz += 1;
    if (this._keys.has('f')) kz -= 1;
    const x = Math.abs(this._joyVec.x) > 0.05 ? this._joyVec.x : kx;
    const y = Math.abs(this._joyVec.y) > 0.05 ? this._joyVec.y : ky;
    this.game.setMoveInput(x, y, kz);
  }

  _setActiveTab(tab) {
    this.el.navTabs.forEach((b) => b.classList.toggle('active', b.getAttribute('data-tab') === tab));
  }

  _openModal(modalEl, tabName) {
    if (this.activeMode === 'play' && this.game.status === 'running') {
      this.game.setPaused(true);
    }
    modalEl.classList.remove('hidden');
    this._setActiveTab(tabName);
  }

  _closeAllModals() {
    this.el.playHubModal.classList.add('hidden');
    this.el.resultModal.classList.add('hidden');
    this.el.dilemmaModal.classList.add('hidden');
    this.el.researchModal.classList.add('hidden');
    this.el.aboutModal.classList.add('hidden');
    if (this.activeMode === 'play' && this.game.status === 'paused') {
      this.game.setPaused(false);
      this.el.gamePauseBtn.textContent = '⏸';
    }
    this._setActiveTab(this.activeMode);
  }

  enterExplore(showWelcome = false) {
    this.activeMode = 'explore';
    this.game.status = 'idle';
    this.sound.stopAmbient();
    this._clearSensoryFX();
    this._setActiveTab('explore');
    this.el.gameHud.classList.add('hidden');
    this.el.welcomeCard.classList.toggle('hidden', !showWelcome);
    this.el.exploreHud.classList.toggle('hidden', showWelcome);

    this.sim.mode = 'network';
    this.sim.setAmyloid('pos');
    this.sim.applySubtype(this.currentSubtype);
    this.chart.clear();
    this._syncExploreSliders();
    this.explorePlaying = true;
    this.el.expPlayBtn.textContent = '⏸ Pause';
    this.renderer.resetCamera();
    this.renderer.setAutoRotate(true);
  }

  openPlayHub(tab = 'levels') {
    this._renderPlayHub();
    this._switchHubTab(tab);
    this.el.playHubModal.classList.remove('hidden');
    this._setActiveTab('play');
  }

  _switchHubTab(tab) {
    this.el.hubTabs.forEach((b) => b.classList.toggle('active', b.getAttribute('data-hubtab') === tab));
    this.el.hubLevelsPane.classList.toggle('hidden', tab !== 'levels');
    this.el.hubUpgradesPane.classList.toggle('hidden', tab !== 'upgrades');
    this.el.hubAlbumPane.classList.toggle('hidden', tab !== 'album');
  }

  startMission(levelId) {
    this._beginPlayCommon(() => this.game.startLevel(levelId));
  }

  startEndlessMission() {
    this._beginPlayCommon(() => this.game.startEndless());
  }

  _beginPlayCommon(starter) {
    this.activeMode = 'play';
    this._closeAllModals();
    this.el.welcomeCard.classList.add('hidden');
    this.el.exploreHud.classList.add('hidden');
    this.el.gameHud.classList.remove('hidden');
    this._setActiveTab('play');

    this.sound.startAmbient();
    this.renderer.setAutoRotate(false);
    starter();

    this.el.gameLevelBadge.textContent = this.game.isEndless ? '♾️ W1' : `CH ${this.game.currentLevel.id}`;
    this.el.gamePauseBtn.textContent = '⏸';
    this.el.gameSpeedBtn.textContent = '1×';
    this._syncAbilityLabels();
    this._renderMemoryStrip();
  }

  _syncExploreSliders() {
    this.el.sliderAlpha.value = String(this.sim.alpha);
    this.el.sliderBeta.value = String(this.sim.beta);
    this.el.valAlpha.textContent = this.sim.alpha.toFixed(2);
    this.el.valBeta.textContent = this.sim.beta.toFixed(2);
    this.el.valSpeed.textContent = `${this.exploreSpeed.toFixed(1)}×`;
    const isPos = this.sim.amyloid === 'pos';
    this.el.expAmyloidQuick.textContent = isPos ? 'Aβ+' : 'Aβ−';
    this.el.expAmyloidQuick.className = `chip-toggle ${isPos ? 'pos' : 'neg'}`;
  }

  _syncAbilityLabels() {
    this.el.costPulse.textContent = `${this.game.getAbilityCost('pulse')}⚡`;
    this.el.costSwarm.textContent = `${this.game.getAbilityCost('swarm')}⚡`;
    this.el.costFirewall.textContent = `${this.game.getAbilityCost('firewall')}⚡`;
  }

  _renderMemoryStrip() {
    this.el.memoryStrip.innerHTML = this.game.memories.map((m, idx) => `
      <button class="mem-chip" data-mem-idx="${idx}" title="Tap to Rocket-Dash to ${m.title}">
        <span class="mem-icon">${m.icon}</span>
        <span class="mem-meta">
          <span class="mem-name">${m.short || m.title}</span>
          <span class="mem-pct" id="mem-pct-${idx}">${Math.round(m.integrity)}%</span>
        </span>
      </button>
    `).join('');

    this.el.memoryStrip.querySelectorAll('[data-mem-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-mem-idx'));
        const mem = this.game.memories[idx];
        if (mem) {
          this.sound.unlock();
          this.game.flyToNode(mem.nodeId, true);
        }
      });
    });
  }

  _renderPlayHub() {
    const totalStars = this.game.getTotalStarsEarned();
    const availStars = this.game.getAvailableStars();
    const savedSet = new Set(this.game.save.savedMemories);
    const totalMems = LEVELS.reduce((a, l) => a + l.memories.length, 0);

    this.el.hubStarBank.textContent = `★ ${totalStars} / ${LEVELS.length * 3}`;
    this.el.availStarsText.textContent = `${availStars}★`;
    this.el.upgradeDot.classList.toggle('hidden', availStars <= 0);
    this.el.albumCountPill.textContent = `${savedSet.size}/${totalMems}`;

    this.el.endlessBestText.textContent = this.game.save.bestEndlessScore > 0
      ? `Best: ${this.game.save.bestEndlessScore.toLocaleString()} pts · ${this.game.save.bestEndlessYears} yrs`
      : 'Infinite escalating waves · Smash Tangles · High Score';

    // 5 Personal Story Chapters
    this.el.levelsList.innerHTML = LEVELS.map((lvl) => {
      const unlocked = this.judgeUnlockAll || lvl.id <= this.game.save.unlockedLevel;
      const stars = Number(this.game.save.bestStars[lvl.id]) || 0;
      const starStr = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      return `
        <button class="level-card ${unlocked ? '' : 'locked'}" data-start-level="${lvl.id}" ${unlocked ? '' : 'disabled'}>
          <div class="level-num">0${lvl.id}</div>
          <div class="level-meta">
            <strong>${lvl.shortTitle}</strong>
            <small>${lvl.subtitle}</small>
          </div>
          <div class="level-stars">${unlocked ? starStr : '🔒'}</div>
        </button>
      `;
    }).join('');

    this.el.levelsList.querySelectorAll('[data-start-level]').forEach((btn) => {
      btn.addEventListener('click', () => this.startMission(Number(btn.getAttribute('data-start-level'))));
    });

    // Upgrade Lab
    this.el.upgradesList.innerHTML = Object.values(UPGRADES).map((u) => {
      const key = /** @type {'beam'|'thrusters'|'drones'} */ (u.id);
      const lv = this.game.save.upgrades[key];
      const maxed = lv >= u.maxLevel;
      const cost = maxed ? 0 : u.costs[lv];
      const canBuy = !maxed && availStars >= cost;
      const pips = [0, 1, 2].map((i) => `<span class="upg-pip ${i < lv ? 'filled' : ''}"></span>`).join('');
      return `
        <div class="upgrade-card">
          <div class="upg-icon">${u.icon}</div>
          <div class="upg-body">
            <strong>${u.name} (Lv ${lv}/${u.maxLevel})</strong>
            <small>${maxed ? u.summary[lv] : `Next: ${u.summary[lv + 1]}`}</small>
            <div class="upg-pips">${pips}</div>
          </div>
          <button class="upg-buy-btn" data-buy-upg="${key}" ${canBuy ? '' : 'disabled'}>
            ${maxed ? 'MAX' : `Buy ${cost}★`}
          </button>
        </div>
      `;
    }).join('');

    this.el.upgradesList.querySelectorAll('[data-buy-upg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = /** @type {'beam'|'thrusters'|'drones'} */ (btn.getAttribute('data-buy-upg'));
        if (this.game.buyUpgrade(key)) {
          this._renderPlayHub();
          this._syncAbilityLabels();
        }
      });
    });

    // Personal Memory Album
    const cards = [];
    for (const lvl of LEVELS) {
      for (const m of lvl.memories) {
        const saved = savedSet.has(m.id);
        cards.push(`
          <div class="album-card ${saved ? 'saved' : 'locked'}">
            <div class="album-icon">${saved ? m.icon : '💎'}</div>
            <div class="album-body">
              <span>${lvl.shortTitle}</span>
              <strong>${saved ? m.title : 'Locked Memory Crystal'}</strong>
              <p>${saved ? m.blurb : `Rescue this crystal in Chapter ${lvl.id} to unlock its memory.`}</p>
            </div>
          </div>
        `);
      }
    }
    this.el.albumGrid.innerHTML = cards.join('');
  }

  /** Handle tapping/clicking a 3D brain node */
  handleNodeTap(nodeId) {
    const node = this.graph.nodes[nodeId];
    if (!node) return;
    this.sound.unlock();

    if (this.activeMode === 'explore') {
      if (!this.el.welcomeCard.classList.contains('hidden')) this.enterExplore(false);
      this.sim.injectTau(nodeId, 0.32);
      const val = this.sim.c[nodeId];
      this.el.expRegionText.textContent = `${node.name} (${node.lobe}) · τ = ${val.toFixed(2)}`;
      this.renderer.spawnPlacementEffect(nodeId, 0xeb8a3c);
      this.spawnPopupPos(node.pos, `+τ ${node.name.replace('Left ', 'L. ').replace('Right ', 'R. ')}`, 'orange');
      return;
    }

    if (this.activeMode === 'play' && this.game.status === 'running') {
      // Tap-to-Dash directly to that 3D region!
      this.game.flyToNode(nodeId, true);
      this.renderer.spawnPlacementEffect(nodeId, 0x4fe0c4);
    }
  }

  handleNodeHover(nodeId, clientX, clientY) {
    if (nodeId === null || nodeId < 0) {
      this.el.tooltip.classList.add('hidden');
      return;
    }
    const node = this.graph.nodes[nodeId];
    const val = this.sim.c[nodeId];
    const extra = this.activeMode === 'play' ? '<br><span style="color:#4FE0C4">Click to Rocket-Dash here 🚀</span>' : '';
    this.el.tooltip.innerHTML = `
      <strong>${node.name}</strong><br>
      <span>${node.lobe} · τ = ${(val * 100).toFixed(0)}%</span>${extra}
    `;
    this.el.tooltip.style.left = `${Math.min(window.innerWidth - 195, clientX + 14)}px`;
    this.el.tooltip.style.top = `${Math.max(58, clientY - 12)}px`;
    this.el.tooltip.classList.remove('hidden');
  }

  spawnPopupPos(pos, text, tone = 'teal') {
    const pt = this.renderer.projectPosToScreen(pos);
    const el = document.createElement('div');
    el.className = `float-popup ${tone}`;
    el.textContent = text;
    el.style.left = `${Math.max(60, Math.min(window.innerWidth - 60, pt.x))}px`;
    el.style.top = `${Math.max(85, Math.min(window.innerHeight - 130, pt.y))}px`;
    this.el.popupLayer.appendChild(el);
    setTimeout(() => el.remove(), 1180);
  }

  setMascot(mood, text, durationSec = 5.5) {
    this.el.mascotImg.src = MASCOT_SRC[mood] || MASCOT_SRC.idle;
    if (text) {
      this.el.mascotDock.classList.remove('hidden');
      this.el.mascotText.textContent = text;
      this.el.mascotBubble.classList.remove('pop');
      void this.el.mascotBubble.offsetWidth;
      this.el.mascotBubble.classList.add('pop');
      this._mascotHideTimer = durationSec;
    }
  }

  _showDilemmaModal() {
    const d = this.game.activeDilemma;
    if (!d) return;
    this.el.dilemmaTitle.textContent = d.title;
    this.el.dilemmaPrompt.textContent = d.prompt;
    this.el.dilemmaChoices.innerHTML = d.choices.map((ch, idx) => `
      <button class="dilemma-btn" data-dilemma-idx="${idx}">
        <strong>${ch.label}</strong>
        <small>${ch.desc}</small>
      </button>
    `).join('');

    this.el.dilemmaChoices.querySelectorAll('[data-dilemma-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.getAttribute('data-dilemma-idx'));
        this.el.dilemmaModal.classList.add('hidden');
        this.game.resolveDilemma(idx);
      });
    });

    this.el.dilemmaModal.classList.remove('hidden');
  }

  _showResultModal() {
    const r = this.game.lastResult;
    const lvl = this.game.currentLevel;

    this.el.resultMascot.src = (r.won || r.isNewHighScore) ? MASCOT_SRC.celebrating : MASCOT_SRC.worried;
    this.el.resultTitle.textContent = r.isEndless
      ? (r.isNewHighScore ? 'New Endless Record! 🏆' : 'Endless Run Complete')
      : r.won
        ? (lvl.id === LEVELS.length ? 'All Chapters Saved! 🏆' : `${lvl.shortTitle} Rescued!`)
        : 'Memories Faded';
    this.el.resultReason.textContent = r.reason;

    if (r.isEndless) {
      this.el.resultStars.innerHTML = `<span class="poster-pill orange">SURVIVED ${r.survivedYears.toFixed(1)} YRS</span>`;
    } else if (r.won) {
      this.el.resultStars.innerHTML = [1, 2, 3]
        .map((i) => `<span class="star-pop" style="animation-delay:${(i - 1) * 0.14}s">${i <= r.stars ? '★' : '☆'}</span>`)
        .join('');
    } else {
      this.el.resultStars.innerHTML = '<span style="opacity:0.45">☆☆☆</span>';
    }

    this.el.resMemories.textContent = `${r.memoriesSaved} / ${r.memoriesTotal}`;
    this.el.resSmashed.textContent = String(r.tanglesSmashed);
    this.el.resScore.textContent = r.score.toLocaleString();

    const hasNext = !r.isEndless && r.won && lvl.id < LEVELS.length;
    this.el.resNextBtn.classList.toggle('hidden', !hasNext);
    if (hasNext) this.el.resNextBtn.textContent = `Next: Ch ${lvl.id + 1} →`;

    this.el.resultModal.classList.remove('hidden');
  }

  _clearSensoryFX() {
    this.el.sensoryVignette.style.opacity = '0';
    this.el.sensoryBanner.classList.add('hidden');
  }

  /** Sync live HUD + process audio/FX events every animation frame */
  updateHUD(metrics, dtSec) {
    if (this.activeMode === 'explore') {
      this.el.expYear.textContent = `Yr ${metrics.timeYears.toFixed(1)}`;
      this.el.expStage.textContent = metrics.braakStage;
      this.el.expMean.textContent = metrics.meanTau.toFixed(2);
      this.chart.push(metrics.timeYears, metrics.meanTau, metrics.corticalMean, metrics.subcorticalMean);
      return;
    }

    // Auto-fade non-urgent mascot banner so the 3D brain stays wide open
    if (this._mascotHideTimer > 0) {
      this._mascotHideTimer -= dtSec;
      if (this._mascotHideTimer <= 0) this.el.mascotDock.classList.add('hidden');
    }

    const lvl = this.game.currentLevel;
    const hp = Math.round(metrics.brainHealth);
    this.el.gameLevelBadge.textContent = this.game.isEndless ? `♾️ W${this.game.endlessWave}` : `CH ${lvl.id}`;
    this.el.gameHealthLabel.innerHTML = `Health <strong>${hp}%</strong>`;
    this.el.gameYearLabel.textContent = this.game.isEndless
      ? `Yr ${this.sim.timeYears.toFixed(1)}`
      : `Yr ${this.sim.timeYears.toFixed(1)} / ${lvl.durationYears}`;
    this.el.gameHealthFill.style.width = `${hp}%`;
    this.el.gameHealthFill.className = `health-fill ${hp < 50 ? 'danger' : hp < 70 ? 'warn' : ''}`;

    // Memory Strip live integrity
    const chips = this.el.memoryStrip.querySelectorAll('.mem-chip');
    this.game.memories.forEach((m, idx) => {
      const chip = chips[idx];
      if (!chip) return;
      chip.classList.toggle('threatened', m.threatened && m.integrity > 0);
      chip.classList.toggle('lost', m.integrity <= 0);
      const pctEl = document.getElementById(`mem-pct-${idx}`);
      if (pctEl) pctEl.textContent = m.integrity > 0 ? `${Math.round(m.integrity)}%` : 'LOST';
    });

    // Live Lobe Sensory Effects!
    const { visionBlur, languageGlitch } = this.game.sensory;
    this.el.sensoryVignette.style.opacity = String(Math.min(0.95, visionBlur * 1.1));
    if (visionBlur > 0.35) {
      this.el.sensoryBanner.textContent = '👁️ Visual Cortex Strained — Fly Back & Cleanse Occipital!';
      this.el.sensoryBanner.classList.remove('hidden');
    } else if (languageGlitch > 0.35) {
      this.el.sensoryBanner.textContent = '💬 L4nguage L0be Str@ined — Cleanse Left Temporal!';
      this.el.sensoryBanner.classList.remove('hidden');
    } else {
      this.el.sensoryBanner.classList.add('hidden');
    }

    // Score, Combo, Energy, Overdrive Fever bars
    this.el.gameScorePill.textContent = `${this.game.liveScore.toLocaleString()} PTS`;
    if (this.game.combo >= 2) {
      this.el.gameComboPill.textContent = `${this.game.combo}× COMBO`;
      this.el.gameComboPill.classList.remove('hidden');
    } else {
      this.el.gameComboPill.classList.add('hidden');
    }

    const energy = Math.floor(this.game.energy);
    this.el.gameEnergyText.textContent = `${energy}`;
    this.el.gameEnergyFill.style.width = `${(this.game.energy / this.game.maxEnergy) * 100}%`;

    const od = Math.round(this.game.overdrive);
    this.el.overdriveLabel.textContent = this.game.isOverdrive ? '🔥 FEVER!' : '🔥 Overdrive';
    this.el.gameOverdriveText.textContent = this.game.isOverdrive ? `${this.game.overdriveTimer.toFixed(1)}s` : `${od}%`;
    this.el.gameOverdriveFill.style.width = `${od}%`;
    this.el.gameOverdriveFill.classList.toggle('fever', this.game.isOverdrive);

    // 4 Arcade Ability Button cooldown & affordability states
    const syncBtn = (btn, cdEl, cd, cost) => {
      const hasCd = cd > 0;
      cdEl.classList.toggle('hidden', !hasCd);
      if (hasCd) cdEl.textContent = `${cd.toFixed(1)}s`;
      btn.classList.toggle('cant-afford', hasCd || this.game.energy < cost);
    };
    syncBtn(this.el.btnDash, this.el.cdDash, this.game.dashCooldown, 0);
    syncBtn(this.el.btnPulse, this.el.cdPulse, this.game.pulseCooldown, this.game.getAbilityCost('pulse'));
    syncBtn(this.el.btnSwarm, this.el.cdSwarm, this.game.swarmCooldown, this.game.getAbilityCost('swarm'));
    syncBtn(this.el.btnFirewall, this.el.cdFirewall, this.game.firewallCooldown, this.game.getAbilityCost('firewall'));

    // Drain events -> 3D VFX + Web Audio SFX + Floating Popups + Modals
    for (const ev of this.game.drainEvents()) {
      if (ev.type === 'mascot') {
        this.setMascot(ev.mood || 'idle', ev.text || '', 6.5);
      } else if (ev.type === 'orb') {
        this.sound.playOrb(ev.combo || 1);
        this.renderer.spawnOrbBurst(ev.pos);
        this.spawnPopupPos(ev.pos, ev.text || '+14⚡', 'amber');
      } else if (ev.type === 'smash') {
        this.sound.playSmash(ev.combo || 1);
        this.renderer.spawnSmashEffect(ev.pos);
        this.spawnPopupPos(ev.pos, ev.text || 'SMASHED!', 'coral');
      } else if (ev.type === 'dash') {
        this.sound.playDash();
        if (ev.text) this.spawnPopupPos(ev.pos, ev.text, 'teal');
      } else if (ev.type === 'pulse') {
        this.sound.playPulse();
        this.renderer.spawnPulseEffect(ev.pos, this.game.isOverdrive ? 0xffd147 : 0x4fe0c4);
        this.spawnPopupPos(ev.pos, ev.text || 'PULSE ⚡', 'amber');
      } else if (ev.type === 'swarm') {
        this.sound.playSwarm();
        this.spawnPopupPos(ev.pos, ev.text || 'MICROGLIA 🛸', 'teal');
      } else if (ev.type === 'firewall') {
        this.sound.playFirewall();
        if (ev.nodeId !== undefined) this.renderer.spawnPlacementEffect(ev.nodeId, 0xeb8a3c);
        this.spawnPopupPos(ev.pos, ev.text || 'SHIELDED 🛡️', 'orange');
      } else if (ev.type === 'overdrive') {
        this.sound.playOverdrive();
        this.renderer.spawnPulseEffect(ev.pos, 0xffd147);
        this.setMascot('dumbbell', ev.text || 'GOLDEN OVERDRIVE!', 5.0);
      } else if (ev.type === 'sleep_wave') {
        this.sound.playSleepWave();
        this.setMascot('happy', ev.text || 'Glymphatic Sleep Wave!', 4.5);
      } else if (ev.type === 'surge') {
        this.sound.playAlert();
        this.renderer.triggerShake(0.075, 0.35);
        this.setMascot('worried', ev.text || 'Surge detected!', 6.0);
      } else if (ev.type === 'dilemma') {
        this.sound.playAlert();
        this._showDilemmaModal();
      } else if (ev.type === 'toast') {
        this.spawnPopupPos(ev.pos, ev.text || '', 'coral');
      } else if (ev.type === 'won') {
        this.sound.playVictory();
        this._clearSensoryFX();
        this._showResultModal();
      } else if (ev.type === 'lost') {
        this.sound.playDefeat();
        this._clearSensoryFX();
        this._showResultModal();
      }
    }
  }
}
