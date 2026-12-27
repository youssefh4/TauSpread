import test from 'node:test';
import assert from 'node:assert/strict';
import { buildConnectome } from '../src/graph.js';
import { TauSimulator } from '../src/sim.js';
import { DefenseGame, LEVELS } from '../src/game.js';

function runHeroBot(game, levelId) {
  game.startLevel(levelId);
  let elapsed = 0;
  const dt = 0.1;

  while ((game.status === 'running' || game.status === 'dilemma') && elapsed < 120) {
    if (game.status === 'dilemma') {
      game.resolveDilemma(0);
      continue;
    }

    let target = 0;
    let maxVal = -1;
    for (let i = 0; i < game.sim.N; i++) {
      if (game.sim.c[i] > maxVal) {
        maxVal = game.sim.c[i];
        target = i;
      }
    }
    const threatenedMem = game.memories.find((m) => m.threatened);
    if (threatenedMem) target = threatenedMem.nodeId;

    if (game.tangles.length > 0 && game.dashCooldown <= 0) {
      game.triggerDash();
    } else {
      game.flyToNode(target, maxVal > 0.48);
    }

    const fwCount = game.firewalls.reduce((a, b) => a + b, 0);
    if (fwCount < 2 && game.energy >= game.getAbilityCost('firewall') && game.firewallCooldown <= 0) {
      game.triggerFirewall();
    } else if (game.drones.length < 3 && game.energy >= game.getAbilityCost('swarm') && game.swarmCooldown <= 0) {
      game.triggerSwarm();
    } else if ((maxVal > 0.36 || game.tangles.length >= 2) && game.energy >= game.getAbilityCost('pulse') && game.pulseCooldown <= 0) {
      game.triggerPulse();
    }

    game.tick(dt);
    elapsed += dt;
  }
  return game.lastResult;
}

test('Every chapter (1-5) fails if the playable character stands idle inside the brain', () => {
  const g = buildConnectome(202604);
  for (const lvl of LEVELS) {
    const sim = new TauSimulator(g);
    const game = new DefenseGame(sim, { persist: false });
    game.startLevel(lvl.id);
    // Park hero in the opposite frontal corner inside the brain
    game.hero.pos = [0.65, 0.52, 0.72];
    for (let t = 0; t < 1500 && (game.status === 'running' || game.status === 'dilemma'); t++) {
      if (game.status === 'dilemma') game.resolveDilemma(0);
      else game.tick(0.1);
    }
    assert.equal(game.status, 'lost', `Idle player should lose Chapter ${lvl.id} (${lvl.title}), health=${game.lastResult.finalHealth.toFixed(1)}`);
  }
});

test('Every chapter (1-5) is winnable by an active playable BRUMINA hero inside the brain', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  const game = new DefenseGame(sim, { persist: false });

  for (const lvl of LEVELS) {
    if (game.getAvailableStars() >= 1) game.buyUpgrade('beam');
    if (game.getAvailableStars() >= 1) game.buyUpgrade('drones');
    if (game.getAvailableStars() >= 1) game.buyUpgrade('thrusters');

    const res = runHeroBot(game, lvl.id);
    assert.equal(res.won, true, `Active hero should win Chapter ${lvl.id} (${lvl.title}), health=${res.finalHealth.toFixed(1)}, mem=${res.memoriesSaved}`);
    assert.ok(res.memoriesSaved >= 2, `Should save >= 2 memories in Chapter ${lvl.id}`);
  }
  assert.ok(game.save.savedMemories.includes('m1_cinema'), 'Salma cinema memory should be saved in album');
  assert.ok(game.save.savedMemories.length >= 10, 'Memory album should unlock rescued memories');
});

test('3D interior flight, Dash-Smash vs Tau Tangles, Overdrive Fever, and Endless Mode work cleanly', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  const game = new DefenseGame(sim, { persist: false });
  game.startLevel(1);

  const zBefore = game.hero.pos[2];
  game.setMoveInput(0.2, 1.0);
  game.tick(0.4);
  assert.notEqual(game.hero.pos[2], zBefore, 'Hero should fly through the 3D brain interior');

  assert.ok(game.tangles.length >= 1, 'Chapter starts with a Tau Tangle inside the brain');
  const tg = game.tangles[0];
  game.hero.pos = [...tg.pos];
  game.triggerDash();
  game.tick(0.05);
  assert.equal(game.tanglesSmashed, 1, 'Dash should smash overlapping Tau Tangle');
  assert.ok(game.overdrive > 0, 'Smashing tangle charges Overdrive Fever');

  game._addOverdrive(100);
  assert.equal(game.isOverdrive, true, 'Overdrive should ignite at 100%');

  game.startEndless();
  assert.equal(game.isEndless, true);
  assert.equal(game.status, 'running');
  game.tick(1.0);
  assert.ok(game.sim.timeYears > 0);
});

test('Upgrades buy and refund accurately without ever losing stars', () => {
  const g = buildConnectome(202604);
  const sim = new TauSimulator(g);
  const game = new DefenseGame(sim, { persist: false });
  game.save.bestStars = { 1: 3, 2: 3 };
  assert.equal(game.getAvailableStars(), 6);

  assert.equal(game.buyUpgrade('beam'), true);
  assert.equal(game.buyUpgrade('beam'), true);
  assert.equal(game.buyUpgrade('drones'), true);
  assert.equal(game.getAvailableStars(), 2);

  game.resetUpgrades();
  assert.equal(game.getAvailableStars(), 6);
});
