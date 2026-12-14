/* Run: node tests/direct-inplay-r33.cjs
 * Match-local reception regressions; no DOM, career state or external services.
 */
'use strict';
const assert = require('node:assert/strict');
const {test} = require('node:test');
require('../engine/direct-pitch-d0801.js');
const api = globalThis.ElevosPitchD0801;
const DT = 1 / 60;
const keys = ['acceleration','sprint','finishing','shotPower','positioning','shortPass','longPass','vision','dribble','firstTouch','tackle','interception','marking','stamina','strength','reflex','handling','gkPosition'];

function pawn(id, x, y, position = 'ST', overrides = {}) {
  return {
    id, name:'Player ' + id, teamId:0, teamIndex:0, own:true, side:0,
    position, x, y, baseX:x, baseY:y, facing:0,
    ovr:80, statScale:99, positionFit:1, fitness:100,
    effectiveStats:Object.fromEntries(keys.map(key => [key,80])),
    motionX:0, motionY:0, ...overrides
  };
}

test('classic in-play skills preserve the final team-bonus point and position fit', () => {
  const enhanced=pawn(1,30,34,'ST',{ovr:111,effectiveStats:Object.fromEntries(keys.map(key=>[key,111]))});
  const previous={...enhanced,ovr:110,effectiveStats:Object.fromEntries(keys.map(key=>[key,110]))};
  assert.equal(api.attributeSkill(enhanced,['sprint','acceleration']),111/99);
  assert.ok(api.attributeSkill(enhanced,['sprint'])>api.attributeSkill(previous,['sprint']));
  assert.equal(api.attributeSkill({...enhanced,positionFit:.8},['sprint']),111/99*.8);
  assert.equal(api.attributeSkill({...enhanced,effectiveStats:null},['sprint']),111/99);
  assert.equal(api.attributeSkill({...enhanced,effectiveStats:{sprint:200}},['sprint']),111/99);
  assert.equal(api.attributeSkill({...enhanced,statScale:200,effectiveStats:{sprint:400}},['sprint']),1);
});

function traceThrough(side, power, diagonal = false) {
  const direction = side === 0 ? 1 : -1;
  const passer = pawn(1, side === 0 ? 25 : 80, diagonal ? 20 : 34, 'CM', {side, facing:side === 0 ? 0 : Math.PI});
  const receiver = pawn(2, side === 0 ? 43 : 62, diagonal ? 36 : 34, 'ST', {side, facing:passer.facing});
  const pawns = [passer, receiver], ball = api.createBall(passer), actions = [];
  ball.recordAction = action => actions.push(action);
  const aim = new Set([side === 0 ? 'ArrowRight' : 'ArrowLeft', ...(diagonal ? ['ArrowDown'] : [])]);
  assert.equal(api.kickBall(ball, passer, pawns, 'through', power, aim, null, () => .5), true);
  assert.equal(ball.targetId, receiver.id);
  const start = {x:receiver.x, y:receiver.y};
  const landing = {x:ball.landingX, y:ball.landingY};
  assert.ok((landing.x - start.x) * direction > 5, 'W should aim into space ahead of the receiver');
  if (diagonal) {
    assert.ok(ball.vx * direction > 0 && ball.vy > 0, 'diagonal input should launch forward and across the pitch');
    assert.ok(landing.y - passer.y > 8, 'diagonal target should be in the receiver lane');
  }
  let minimumProgress = 0, receivedAt = null;
  // stepTeams invokes the same interception planner as selected-player reception.
  // Keep the passer selected so the receiver follows that planner without input.
  for (let frame = 0; frame < 240; frame++) {
    api.stepTeams(pawns, ball, passer, DT, frame * DT);
    api.resolveContacts(pawns, DT);
    api.stepBall(ball, pawns, DT, new Set(), true);
    minimumProgress = Math.min(minimumProgress, (receiver.x - start.x) * direction);
    if (ball.ownerId === receiver.id) { receivedAt = (frame + 1) * DT; break; }
  }
  assert.ok(minimumProgress >= -.15, 'receiver ran ' + (-minimumProgress).toFixed(2) + ' m backwards toward the passer');
  assert.notEqual(receivedAt, null, 'an unobstructed through pass should be received within four seconds');
  assert.ok((receiver.x - start.x) * direction > 1.5, 'receiver should take the pass ahead of the starting position');
  if (diagonal) assert.ok(Math.abs(receiver.y - landing.y) < 2, 'receiver should meet the diagonal pass in its intended lane');
  assert.equal(actions.filter(action => action.type === 'passComplete' && action.receiverId === receiver.id).length, 1);
}

for (const side of [0,1]) {
  for (const power of [.5,1]) {
    test('W through reception stays forward: side ' + side + ', power ' + power, () => traceThrough(side, power));
  }
  test('W diagonal reception reaches forward space: side ' + side, () => traceThrough(side, .65, true));
}

for (const side of [0,1]) {
  test('C and wide A crosses respect receiver direction: side ' + side, () => {
    const mirror = x => side === 0 ? x : 105 - x;
    const passer = pawn(10, mirror(80), 7, 'RW', {side, facing:side === 0 ? 0 : Math.PI});
    const near = pawn(11, mirror(99), 22, 'ST', {side});
    const far = pawn(12, mirror(89), 46, 'ST', {side});
    const pawns = [passer, near, far];
    const towardGoal = api.createBall(passer), acrossBox = api.createBall(passer);
    assert.equal(api.kickBall(towardGoal, passer, pawns, 'cross', .55, new Set([side === 0 ? 'ArrowRight' : 'ArrowLeft']), null, () => .5), true);
    assert.equal(api.kickBall(acrossBox, passer, pawns, 'cross', .55, new Set(['ArrowDown']), null, () => .5), true);
    assert.equal(towardGoal.targetId, near.id, 'goalward input should find the near-post runner');
    assert.equal(acrossBox.targetId, far.id, 'across-box input should reach the far-post runner');
    assert.ok(acrossBox.landingY > towardGoal.landingY + 10, 'crosses should have visibly distinct trajectories');
    const wideLob = api.createBall(passer);
    assert.equal(api.kickBall(wideLob, passer, pawns, 'lob', .55, new Set(['ArrowDown']), null, () => .5), true);
    assert.equal(wideLob.kickKind, 'cross', 'A in an attacking wide position should become a cross');
    assert.equal(wideLob.targetId, far.id, 'the wide A cross should follow across-box input to the far-post runner');
    const preferred = api.createBall(passer);
    assert.equal(api.kickBall(preferred, passer, pawns, 'cross', .55, new Set(['ArrowDown']), near, () => .5), true);
    assert.equal(preferred.targetId, near.id, 'an explicit AI target should remain authoritative');
  });
}

for (const side of [0,1]) {
  test('intended ground backpass is controlled by goalkeeper without save RNG: side ' + side, () => {
    const mirror = x => side === 0 ? x : 105 - x;
    const passer = pawn(20, mirror(22), 34, 'CB', {side, facing:side === 0 ? Math.PI : 0});
    const keeper = pawn(21, mirror(3), 34, 'GK', {side, facing:side === 0 ? 0 : Math.PI});
    const opponent = pawn(22, mirror(100), 50, 'ST', {side:1-side, own:false, teamIndex:1, teamId:1});
    const pawns = [passer, keeper, opponent], ball = api.createBall(passer), actions = [];
    ball.recordAction = action => actions.push(action);
    assert.equal(api.kickBall(ball, passer, pawns, 'pass', .5, new Set([side === 0 ? 'ArrowLeft' : 'ArrowRight']), null, () => .5), true);
    assert.equal(ball.targetId, keeper.id);
    let received = false;
    for (let frame = 0; frame < 240; frame++) {
      api.stepKeepers(pawns, ball, passer, DT, () => .99);
      api.stepBall(ball, pawns, DT, new Set(), true);
      if (ball.ownerId === keeper.id) { received = true; break; }
      assert.equal(api.boundaryEvent(ball, pawns), null, 'an unchallenged, controlled-speed backpass must not become an own goal');
    }
    assert.equal(received, true);
    assert.equal(ball.z, 0);
    assert.equal(ball.lastTouchTeam, keeper.teamIndex);
    assert.equal(ball.pendingPass, null);
    assert.equal(ball.targetId, null);
    assert.ok(Math.hypot(ball.x - keeper.x, ball.y - keeper.y) < 2, 'keeper should receive only at foot-control distance');
    assert.ok(!['catch','parry','punch','dive'].includes(keeper.visualAction), 'a ground backpass should use foot control');
    assert.equal(actions.filter(action => action.type === 'passComplete' && action.playerId === passer.id && action.receiverId === keeper.id).length, 1);
    assert.equal(actions.filter(action => action.type === 'save').length, 0, 'teammate passes are not saves');
  });
}

test('opponent shots and high teammate passes keep the goalkeeper save path', () => {
  function probe(kind, team, height, roll) {
    const keeper = pawn(30, 3, 34, 'GK', {reactionFor:1});
    const opponent = pawn(31, 80, 50, 'ST', {side:1, own:false, teamIndex:1, teamId:1});
    const ball = {...api.createBall(null), x:3.6, y:34, z:height, vz:-.2, vx:-15, vy:0, ownerId:null, kickKind:kind, lastTouchTeam:team, lastTouchPlayer:32, targetId:keeper.id, pendingPass:kind === 'pass' ? {team,playerId:32} : null};
    const actions = []; ball.recordAction = action => actions.push(action);
    api.stepKeepers([keeper,opponent], ball, null, DT, () => roll);
    return {ball,actions,keeper};
  }
  const missedShot = probe('shot', 1, .2, .99);
  assert.equal(missedShot.ball.ownerId, null, 'an opponent shot must not be accepted by guaranteed backpass control');
  const savedShot = probe('shot', 1, .2, 0);
  assert.equal(savedShot.ball.ownerId, savedShot.keeper.id);
  assert.equal(savedShot.actions.filter(action => action.type === 'save').length, 1);
  const highPass = probe('pass', 0, 1.4, .99);
  assert.equal(highPass.ball.ownerId, null, 'a chest-height pass must not enter the ground foot-control branch');
  assert.equal(highPass.actions.filter(action => action.type === 'passComplete').length, 0);
});
