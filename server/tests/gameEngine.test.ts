import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { SpecialEffectId } from '@bunker/shared';
import { GameManager } from '../src/engine/GameManager.js';
import { SPECIAL_CARDS } from '../src/data/cardRegistry.js';
import { executeSpecialCard } from '../src/engine/specialCards.js';
import { runSurvivalSimulation } from '../src/engine/simulation.js';

function createTestManager() {
  return new GameManager({
    emitRoomState: () => {},
    emitReaction: () => {},
    emitSoundCue: () => {},
  });
}

describe('GameEngine State Machine, Anti-Cheat & Special Cards', () => {
  const createdRooms: string[] = [];
  let gm = createTestManager();

  afterEach(() => {
    for (const code of createdRooms) {
      gm.disposeRoom(code);
    }
    createdRooms.length = 0;
    gm = createTestManager();
  });

  it('enforces strict anti-cheat: other players hidden cards never leak in ClientGameState', () => {
    const { room, joined } = gm.createRoom('Ali', 'sock_1');
    createdRooms.push(room.roomCode);

    const p2 = gm.joinRoom(room.roomCode, 'Vali', 'sock_2');
    assert.equal(p2.ok, true);
    gm.fillWithBots(room, joined.playerId);

    const startRes = gm.startGame(room, joined.playerId);
    assert.equal(startRes.ok, true);
    assert.equal(room.phase, 'INTRO');

    const stateForAli = gm.toClientState(room, joined.playerId);
    assert.equal(stateForAli.selfCards.length, 7);
    assert.ok(stateForAli.selfCards.every((s) => Boolean(s.card?.title)));

    // Check every other player in Ali's client state
    for (const other of stateForAli.players) {
      if (other.id === joined.playerId) continue;
      for (const slot of other.cards) {
        assert.equal(slot.revealed, false);
        assert.equal(slot.card, undefined, 'Hidden card leaked to client!');
      }
    }
  });

  it('supports auto-reconnect via playerToken', () => {
    const { room, joined } = gm.createRoom('Shahzod', 'sock_a');
    createdRooms.push(room.roomCode);

    gm.handleDisconnect('sock_a');
    assert.equal(room.players[0].connected, false);

    const re = gm.joinRoom(
      room.roomCode,
      'Shahzod',
      'sock_b',
      joined.playerToken,
    );
    assert.equal(re.ok, true);
    if (re.ok) {
      assert.equal(re.joined.playerId, joined.playerId);
      assert.equal(room.players[0].connected, true);
      assert.equal(room.players[0].socketId, 'sock_b');
    }
  });

  it('runs full 4-player game cycle through Round 1 Kasb reveal, Voting, Elimination, and Final Simulation', () => {
    const { room, joined: h1 } = gm.createRoom('Olim', 's1', {
      maxPlayers: 4,
      bunkerCapacity: 2,
      round1Voting: true,
    });
    createdRooms.push(room.roomCode);

    const r2 = gm.joinRoom(room.roomCode, 'Dilshod', 's2');
    const r3 = gm.joinRoom(room.roomCode, 'Laylo', 's3');
    const r4 = gm.joinRoom(room.roomCode, 'Nodir', 's4');
    assert.ok(r2.ok && r3.ok && r4.ok);

    const ids = [h1.playerId, r2.joined.playerId, r3.joined.playerId, r4.joined.playerId];
    assert.equal(gm.startGame(room, h1.playerId).ok, true);
    gm.markIntroReady(room, h1.playerId);
    assert.equal(room.phase, 'CARD_REVEAL');
    assert.equal(room.round, 1);

    // Round 1: Trying to reveal non-kasb must fail
    const speaker1 = room.currentTurnPlayerId!;
    const badReveal = gm.revealCard(room, speaker1, 'sogliq');
    assert.equal(badReveal.ok, false);

    // Reveal Kasb for all 4 speakers in turn order
    for (let i = 0; i < 4; i++) {
      const sp = room.currentTurnPlayerId!;
      assert.equal(gm.revealCard(room, sp, 'kasb').ok, true);
      assert.equal(gm.finishSpeechTurn(room, sp).ok, true);
    }

    assert.equal(room.phase, 'DISCUSSION');
    for (const id of ids) gm.markReadyToVote(room, id);
    assert.equal(room.phase, 'VOTING');

    // Cast votes so Nodir gets 3 votes and Olim gets 1 vote
    const [p1, p2, p3, p4] = ids;
    assert.equal(gm.castVote(room, p1, p4).ok, true);
    assert.equal(gm.castVote(room, p2, p4).ok, true);
    assert.equal(gm.castVote(room, p3, p4).ok, true);
    assert.equal(gm.castVote(room, p4, p1).ok, true);

    assert.equal(room.phase, 'ELIMINATION_LAST_WORDS');
    assert.deepEqual(room.lastEliminatedIds, [p4]);
    gm.finishLastWords(room, h1.playerId);

    // Round 2 Event (Buyum + Tahdid)
    assert.equal(room.phase, 'ROUND_EVENT');
    assert.equal(room.round, 2);
    assert.equal(room.threats.length, 1);
    assert.equal(room.bunkerItems.length, 2);

    gm.skipRoundEvent(room, h1.playerId);
    assert.equal(room.phase, 'CARD_REVEAL');

    // Reveal 1 card per alive player in Round 2
    for (let i = 0; i < 3; i++) {
      const sp = room.currentTurnPlayerId!;
      assert.equal(gm.revealCard(room, sp, 'sogliq').ok, true);
      assert.equal(gm.finishSpeechTurn(room, sp).ok, true);
    }

    assert.equal(room.phase, 'DISCUSSION');
    assert.equal(room.phaseEndsAt, null);
    const clientViewR2 = gm.toClientState(room, h1.playerId);
    for (const pl of clientViewR2.players.filter((x) => x.alive)) {
      const r2Card = pl.cards.find((c) => c.revealedRound === 2);
      assert.ok(r2Card && r2Card.category === 'sogliq');
    }
    for (const id of [p1, p2, p3]) gm.markReadyToVote(room, id);
    assert.equal(room.phase, 'VOTING');
    assert.equal(room.phaseEndsAt, null);

    // Eliminate p3
    assert.equal(gm.castVote(room, p1, p3).ok, true);
    assert.equal(gm.castVote(room, p2, p3).ok, true);
    assert.equal(gm.castVote(room, p3, p2).ok, true);

    assert.equal(room.phase, 'ELIMINATION_LAST_WORDS');
    gm.finishLastWords(room, h1.playerId);

    // 2 alive == bunkerCapacity -> Final simulation!
    assert.equal(room.phase, 'FINAL_SIMULATION');
    assert.ok(room.simulation);
    assert.ok(room.simulation.epilogueParagraphs.length >= 2);
    assert.equal(room.simulation.metrics.length, 6);
    assert.ok(room.players.every((p) => p.cards.every((c) => c.revealed)));
  });

  it('handles tie-break defense and revote cleanly', () => {
    const { room, joined: h1 } = gm.createRoom('A', 's1', {
      maxPlayers: 4,
      bunkerCapacity: 2,
    });
    createdRooms.push(room.roomCode);

    const r2 = gm.joinRoom(room.roomCode, 'B', 's2');
    const r3 = gm.joinRoom(room.roomCode, 'C', 's3');
    const r4 = gm.joinRoom(room.roomCode, 'D', 's4');
    assert.ok(r2.ok && r3.ok && r4.ok);
    const ids = [h1.playerId, r2.joined.playerId, r3.joined.playerId, r4.joined.playerId];

    gm.startGame(room, h1.playerId);
    gm.markIntroReady(room, h1.playerId);
    for (let i = 0; i < 4; i++) {
      const sp = room.currentTurnPlayerId!;
      gm.revealCard(room, sp, 'kasb');
      gm.finishSpeechTurn(room, sp);
    }
    for (const id of ids) gm.markReadyToVote(room, id);

    // 2-2 tie between A and B
    const [p1, p2, p3, p4] = ids;
    gm.castVote(room, p1, p2);
    gm.castVote(room, p3, p2);
    gm.castVote(room, p2, p1);
    gm.castVote(room, p4, p1);

    assert.equal(room.phase, 'TIE_DEFENSE');
    assert.equal(room.tiedPlayerIds.length, 2);
    gm.advanceTieDefense(room, h1.playerId);
    assert.equal(room.phase, 'TIE_REVOTE');
  });

  it('executes all 16 Special Condition card mechanics accurately', () => {
    const { room, joined: h1 } = gm.createRoom('P1', 's1', {
      maxPlayers: 4,
      bunkerCapacity: 2,
    });
    createdRooms.push(room.roomCode);
    const r2 = gm.joinRoom(room.roomCode, 'P2', 's2');
    const r3 = gm.joinRoom(room.roomCode, 'P3', 's3');
    const r4 = gm.joinRoom(room.roomCode, 'P4', 's4');
    assert.ok(r2.ok && r3.ok && r4.ok);

    gm.startGame(room, h1.playerId);
    gm.markIntroReady(room, h1.playerId);
    for (let i = 0; i < 4; i++) {
      const sp = room.currentTurnPlayerId!;
      gm.revealCard(room, sp, 'kasb');
      gm.finishSpeechTurn(room, sp);
    }
    // Now in DISCUSSION; reveal health & bio on P2 for swap tests
    const p1 = room.players[0];
    const p2 = room.players[1];
    const p3 = room.players[2];
    p1.cards.find((c) => c.category === 'sogliq')!.revealed = true;
    p2.cards.find((c) => c.category === 'sogliq')!.revealed = true;
    p2.cards.find((c) => c.category === 'biologiya')!.revealed = true;

    // Add a mock threat for neutralize_threat
    room.threats.push({
      id: 'thr_test',
      title: 'Test Tahdid',
      description: 'Test',
      severity: 'yuqori',
      requiredTags: ['engineering'],
      penaltyScore: 15,
    });

    const assignSpecial = (effectId: SpecialEffectId) => {
      const sp = SPECIAL_CARDS.find((c) => c.specialEffectId === effectId)!;
      assert.ok(sp, `Missing card for ${effectId}`);
      const slot = p1.cards.find((c) => c.category === 'maxsus')!;
      slot.card = structuredClone(sp);
      slot.used = false;
      slot.revealed = false;
    };

    // Test 1: swap_health_any
    const p1OldHealth = p1.cards.find((c) => c.category === 'sogliq')!.card.id;
    const p2OldHealth = p2.cards.find((c) => c.category === 'sogliq')!.card.id;
    assignSpecial('swap_health_any');
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p2.id }).ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'sogliq')!.card.id, p2OldHealth);
    assert.equal(p2.cards.find((c) => c.category === 'sogliq')!.card.id, p1OldHealth);

    // Test 2: shuffle_all_health
    assignSpecial('shuffle_all_health');
    assert.equal(executeSpecialCard(room, p1, {}).ok, true);

    // Test 3: swap_baggage_any
    const p1Bag = p1.cards.find((c) => c.category === 'bagaj')!.card.id;
    const p2Bag = p2.cards.find((c) => c.category === 'bagaj')!.card.id;
    assignSpecial('swap_baggage_any');
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p2.id }).ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'bagaj')!.card.id, p2Bag);
    assert.equal(p2.cards.find((c) => c.category === 'bagaj')!.card.id, p1Bag);

    // Test 4: draw_two_facts (2 steps)
    assignSpecial('draw_two_facts');
    const step1 = executeSpecialCard(room, p1, {});
    assert.equal(step1.awaitingChoice, true);
    assert.ok(p1.pendingSpecialChoice);
    const [optA, optB] = p1.pendingSpecialChoice.options;
    const step2 = executeSpecialCard(room, p1, {
      chosenKeepCardId: optA.id,
      targetPlayerId: p2.id,
    });
    assert.equal(step2.ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'fakt')!.card.id, optA.id);
    assert.equal(p2.cards.find((c) => c.category === 'fakt')!.card.id, optB.id);

    // Test 5: reroll_profession_any
    assignSpecial('reroll_profession_any');
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p3.id }).ok, true);

    // Test 6: double_vote
    assignSpecial('double_vote');
    assert.equal(executeSpecialCard(room, p1, {}).ok, true);
    assert.equal(p1.voteWeight, 2);

    // Test 7: force_reveal_card
    assignSpecial('force_reveal_card');
    assert.equal(
      executeSpecialCard(room, p1, { targetPlayerId: p3.id, targetCategory: 'bagaj' }).ok,
      true,
    );
    assert.equal(p3.cards.find((c) => c.category === 'bagaj')!.revealed, true);

    // Test 8: cure_self_health
    assignSpecial('cure_self_health');
    assert.equal(executeSpecialCard(room, p1, {}).ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'sogliq')!.card.id, 'hlth_perfect_1');

    // Test 9: steal_baggage_keep
    assignSpecial('steal_baggage_keep');
    const p3BagBefore = p3.cards.find((c) => c.category === 'bagaj')!.card.id;
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p3.id }).ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'bagaj')!.card.id, p3BagBefore);
    assert.ok(p3.cards.find((c) => c.category === 'bagaj')!.card.title.includes("Bo'sh"));

    // Test 10: neutralize_threat
    assignSpecial('neutralize_threat');
    assert.equal(executeSpecialCard(room, p1, {}).ok, true);
    assert.equal(room.threats[0].neutralized, true);

    // Test 11: swap_biology_any
    const p2Bio = p2.cards.find((c) => c.category === 'biologiya')!.card.id;
    assignSpecial('swap_biology_any');
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p2.id }).ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'biologiya')!.card.id, p2Bio);

    // Test 12: swap_hobby_any
    const p2Hob = p2.cards.find((c) => c.category === 'xobbi')!.card.id;
    assignSpecial('swap_hobby_any');
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p2.id }).ok, true);
    assert.equal(p1.cards.find((c) => c.category === 'xobbi')!.card.id, p2Hob);

    // Test 13: silence_voter
    assignSpecial('silence_voter');
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p3.id }).ok, true);
    assert.equal(p3.isSilenced, true);

    // Test 14: immunity_shield
    assignSpecial('immunity_shield');
    assert.equal(executeSpecialCard(room, p1, {}).ok, true);
    assert.equal(p1.hasImmunity, true);

    // Test 15 & 16: cancel_vote_revote & revenge_transfer_health in ELIMINATION_LAST_WORDS
    room.phase = 'ELIMINATION_LAST_WORDS';
    room.lastEliminatedIds = [p1.id];
    room.votersAgainstEliminated = { [p1.id]: [p2.id] };
    p1.alive = false;
    assignSpecial('revenge_transfer_health');
    const p1HealthForRevenge = p1.cards.find((c) => c.category === 'sogliq')!.card.id;
    assert.equal(executeSpecialCard(room, p1, { targetPlayerId: p2.id }).ok, true);
    assert.equal(p2.cards.find((c) => c.category === 'sogliq')!.card.id, p1HealthForRevenge);

    assignSpecial('cancel_vote_revote');
    const revoteRes = executeSpecialCard(room, p1, {});
    assert.equal(revoteRes.ok, true);
    assert.equal(revoteRes.revoteTriggered, true);
    assert.equal(p1.alive, true);

    // Test simulation directly as well
    const sim = runSurvivalSimulation(room);
    assert.ok(sim.survivalRate >= 0 && sim.survivalRate <= 100);
  });
});
