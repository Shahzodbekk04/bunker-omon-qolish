import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GameManager } from '../src/engine/GameManager.js';
import {
  chooseCardToReveal,
  chooseVoteTarget,
  generateBotReplyToMessage,
  generateDebateMessage,
  generateHeatedDebateTurn,
  generateRevealSpeech,
} from '../src/bots/botBrain.js';
import {
  BIOLOGY_CARDS,
  HEALTH_CARDS,
  PROFESSIONS,
} from '../src/data/cardRegistry.js';

describe('AI Bot Brain Logic & Uzbek Speech Generation', () => {
  const gm = new GameManager({
    emitRoomState: () => {},
    emitReaction: () => {},
    emitSoundCue: () => {},
  });
  const rooms: string[] = [];

  afterEach(() => {
    for (const c of rooms) gm.disposeRoom(c);
    rooms.length = 0;
  });

  it('reveals Kasb in Round 1 and prioritizes useful cards over bad cards in Round 2+', () => {
    const { room, joined } = gm.createRoom('Host', 's1', {
      maxPlayers: 4,
      bunkerCapacity: 2,
      botDifficulty: 'hard',
    });
    rooms.push(room.roomCode);
    gm.fillWithBots(room, joined.playerId);
    gm.startGame(room, joined.playerId);
    gm.markIntroReady(room, joined.playerId);

    const bot = room.players.find((p) => p.isBot)!;
    assert.equal(chooseCardToReveal(room, bot), 'kasb');

    // Simulate Round 2 with terrible health & awesome baggage
    bot.cards.find((c) => c.category === 'kasb')!.revealed = true;
    room.round = 2;
    const hivCard = HEALTH_CARDS.find((h) => h.id === 'hlth_hiv')!;
    const badBio = BIOLOGY_CARDS.find((b) => b.id === 'bio_m_95')!;
    bot.cards.find((c) => c.category === 'sogliq')!.card = structuredClone(hivCard);
    bot.cards.find((c) => c.category === 'biologiya')!.card = structuredClone(badBio);

    const chosenRound2 = chooseCardToReveal(room, bot);
    assert.notEqual(chosenRound2, 'sogliq');
    assert.notEqual(chosenRound2, 'biologiya');
  });

  it('generates contextual Uzbek speeches and debate remarks, and votes out hazardous rivals', () => {
    const { room, joined } = gm.createRoom('Human', 's1', {
      maxPlayers: 4,
      bunkerCapacity: 2,
      botDifficulty: 'hard',
    });
    rooms.push(room.roomCode);
    gm.fillWithBots(room, joined.playerId);
    gm.startGame(room, joined.playerId);
    gm.markIntroReady(room, joined.playerId);

    const bot = room.players.find((p) => p.isBot)!;
    const doc = room.players.find((p) => p.id !== bot.id)!;
    const badPlayer = room.players.find((p) => p.id !== bot.id && p.id !== doc.id)!;
    const immunePlayer = room.players.find(
      (p) => p.id !== bot.id && p.id !== doc.id && p.id !== badPlayer.id,
    )!;

    // Make doc a Surgeon (revealed), badPlayer Astrologer + Tuberculosis (revealed), immunePlayer has immunity
    doc.cards.find((c) => c.category === 'kasb')!.card = structuredClone(
      PROFESSIONS.find((p) => p.id === 'prof_surgeon')!,
    );
    doc.cards.find((c) => c.category === 'kasb')!.revealed = true;

    badPlayer.cards.find((c) => c.category === 'kasb')!.card = structuredClone(
      PROFESSIONS.find((p) => p.id === 'prof_astrologer')!,
    );
    badPlayer.cards.find((c) => c.category === 'kasb')!.revealed = true;
    badPlayer.cards.find((c) => c.category === 'sogliq')!.card = structuredClone(
      HEALTH_CARDS.find((h) => h.id === 'hlth_tuberculosis')!,
    );
    badPlayer.cards.find((c) => c.category === 'sogliq')!.revealed = true;

    immunePlayer.hasImmunity = true;

    const speech = generateRevealSpeech(
      room,
      bot,
      bot.cards.find((c) => c.category === 'kasb')!.card,
    );
    assert.ok(speech.length > 10);

    const debate = generateDebateMessage(room, bot);
    assert.ok(debate && debate.includes(badPlayer.name));

    const voteTarget = chooseVoteTarget(
      room,
      bot,
      room.players.map((p) => p.id),
    );
    assert.equal(voteTarget, badPlayer.id);
    assert.notEqual(voteTarget, immunePlayer.id);

    const human = room.players.find((p) => !p.isBot)!;
    const directReply = generateBotReplyToMessage(
      room,
      bot,
      human,
      `${bot.name}, sen kimga ovoz berasan?`,
    );
    assert.ok(directReply.includes(human.name));

    // When bot is accused in chat, heated debate turn defends & fires back
    room.chat.push({
      id: 'm_accuse',
      senderId: human.id,
      senderName: human.name,
      isBot: false,
      text: `${bot.name} juda shubhali ko'rinyapti!`,
      timestamp: Date.now(),
    });
    const heated = generateHeatedDebateTurn(room, bot, 1);
    assert.ok(heated && heated.text.includes(human.name));
  });
});
