import { randomUUID } from 'node:crypto';
import type {
  BotDifficulty,
  CatastropheCard,
  ChatMessage,
  ClientGameState,
  CoreCardCategory,
  NarratorAnnouncement,
  PublicPlayer,
  ReactionEvent,
  RoomJoinedPayload,
  RoomSettings,
  SpecialActionRequest,
  VoteRecord,
} from '@bunker/shared';
import {
  CORE_CARD_CATEGORIES,
  DEFAULT_ROOM_SETTINGS,
  PERSONA_META,
  QUICK_REACTIONS,
} from '@bunker/shared';
import {
  BUNKER_ITEMS,
  CATASTROPHES,
  CATEGORY_POOLS,
  THREATS,
  createGameDecks,
  drawFromDeck,
} from '../data/cardRegistry.js';
import { pickAvailableBot } from '../bots/botNames.js';
import {
  chooseCardToReveal,
  chooseVoteTarget,
  decideSpecialCardAction,
  generateBotReplyToMessage,
  generateHeatedDebateTurn,
  generateRevealSpeech,
  generateTieDefenseSpeech,
} from '../bots/botBrain.js';
import { isGeminiAvailable, tryGeminiBotLine } from '../bots/geminiAdapter.js';
import { executeSpecialCard } from './specialCards.js';
import { runSurvivalSimulation } from './simulation.js';
import {
  narrateCardRevealed,
  narrateDiscussion,
  narrateElimination,
  narrateFinalSimulation,
  narrateIntro,
  narrateRoundEvent,
  narrateSpecialCard,
  narrateTieDefense,
  narrateTurnStart,
  narrateVoting,
} from './narrator.js';
import type { ServerPlayer, ServerRoom } from './roomTypes.js';

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export interface GameEmitter {
  emitRoomState: (room: ServerRoom) => void;
  emitReaction: (roomCode: string, reaction: ReactionEvent) => void;
  emitSoundCue: (roomCode: string, cue: string) => void;
  emitAnnouncement?: (roomCode: string, announcement: NarratorAnnouncement) => void;
}

export class GameManager {
  private rooms = new Map<string, ServerRoom>();
  private emitter: GameEmitter;

  constructor(emitter: GameEmitter) {
    this.emitter = emitter;
  }

  public getRoom(roomCode: string): ServerRoom | undefined {
    return this.rooms.get(roomCode.toUpperCase());
  }

  public getAllRoomsCount(): number {
    return this.rooms.size;
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code +=
          ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `B${Date.now().toString(36).slice(-5).toUpperCase()}`;
  }

  private createPlayer(
    name: string,
    isBot: boolean,
    isHost: boolean,
    socketId: string | null,
    persona?: ServerPlayer['persona'],
  ): ServerPlayer {
    return {
      id: `p_${randomUUID().slice(0, 10)}`,
      token: `tok_${randomUUID()}`,
      socketId,
      name: name.trim().slice(0, 24) || 'Ishtirokchi',
      isBot,
      persona,
      isHost,
      connected: isBot ? true : Boolean(socketId),
      alive: true,
      hasRevealedThisRound: false,
      readyToVote: false,
      introReady: isBot,
      hasVoted: false,
      voteWeight: 1,
      hasImmunity: false,
      isSilenced: false,
      cards: [],
      pendingSpecialChoice: null,
    };
  }

  public createRoom(
    playerName: string,
    socketId: string | null,
    customSettings?: Partial<RoomSettings>,
  ): { room: ServerRoom; joined: RoomJoinedPayload } {
    const roomCode = this.generateRoomCode();
    const settings: RoomSettings = {
      ...DEFAULT_ROOM_SETTINGS,
      ...customSettings,
    };
    settings.maxPlayers = Math.max(4, Math.min(12, settings.maxPlayers));
    settings.bunkerCapacity = Math.max(
      2,
      Math.min(settings.maxPlayers - 1, settings.bunkerCapacity),
    );

    const host = this.createPlayer(playerName, false, true, socketId);
    const room: ServerRoom = {
      roomCode,
      phase: 'LOBBY',
      settings,
      round: 0,
      phaseEndsAt: null,
      eliminateThisRound: 1,
      turnOrder: [],
      turnIndex: 0,
      currentTurnPlayerId: null,
      tiedPlayerIds: [],
      lastEliminatedIds: [],
      votersAgainstEliminated: {},
      votes: {},
      lastVoteBreakdown: [],
      catastrophe: null,
      bunkerItems: [],
      threats: [],
      latestRoundItem: null,
      latestRoundThreat: null,
      decks: createGameDecks(),
      players: [host],
      specialLogs: [],
      chat: [],
      simulation: null,
      latestAnnouncement: null,
      botTimers: [],
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
      revoteAttempt: 0,
    };

    this.addSystemMessage(
      room,
      `Xona ${roomCode} yaratildi. Do'stlaringizni taklif qiling yoki AI botlar qo'shing!`,
      'info',
    );
    this.rooms.set(roomCode, room);

    return {
      room,
      joined: {
        roomCode,
        playerId: host.id,
        playerToken: host.token,
      },
    };
  }

  public createSoloGame(
    playerName: string,
    socketId: string | null,
    options?: {
      playerCount?: number;
      botDifficulty?: BotDifficulty;
      bunkerCapacity?: number;
    },
  ): { room: ServerRoom; joined: RoomJoinedPayload } {
    const maxPlayers = Math.max(
      4,
      Math.min(12, options?.playerCount ?? 6),
    );
    const bunkerCapacity = Math.max(
      2,
      Math.min(
        maxPlayers - 1,
        options?.bunkerCapacity ?? Math.floor(maxPlayers / 2),
      ),
    );
    const { room, joined } = this.createRoom(playerName, socketId, {
      maxPlayers,
      bunkerCapacity,
      botDifficulty: options?.botDifficulty ?? 'medium',
    });
    this.fillWithBots(room, joined.playerId, true);
    this.startGame(room, joined.playerId);
    return { room, joined };
  }

  public joinRoom(
    roomCodeInput: string,
    playerName: string,
    socketId: string | null,
    playerToken?: string,
  ): { ok: true; room: ServerRoom; joined: RoomJoinedPayload } | { ok: false; error: string } {
    const room = this.getRoom(roomCodeInput.trim());
    if (!room) {
      return { ok: false, error: 'Bunday kodli xona topilmadi.' };
    }

    room.lastActivityAt = Date.now();

    // Auto-reconnect check via token
    if (playerToken) {
      const existing = room.players.find(
        (p) => !p.isBot && p.token === playerToken,
      );
      if (existing) {
        existing.socketId = socketId;
        existing.connected = true;
        if (playerName.trim() && room.phase === 'LOBBY') {
          existing.name = playerName.trim().slice(0, 24);
        }
        this.addSystemMessage(
          room,
          `${existing.name} aloqaga qayta ulandi.`,
          'info',
        );
        this.emitter.emitRoomState(room);
        return {
          ok: true,
          room,
          joined: {
            roomCode: room.roomCode,
            playerId: existing.id,
            playerToken: existing.token,
          },
        };
      }
    }

    if (room.phase !== 'LOBBY') {
      return {
        ok: false,
        error: "O'yin allaqachon boshlangan. Faqat uzilib qolgan ishtirokchi qayta ulana oladi.",
      };
    }

    if (room.players.length >= room.settings.maxPlayers) {
      return { ok: false, error: "Xona to'lgan!" };
    }

    const cleanName = this.makeUniqueName(room, playerName);
    const player = this.createPlayer(cleanName, false, false, socketId);
    room.players.push(player);

    this.addSystemMessage(room, `${player.name} xonaga qo'shildi.`, 'info');
    this.emitter.emitRoomState(room);

    return {
      ok: true,
      room,
      joined: {
        roomCode: room.roomCode,
        playerId: player.id,
        playerToken: player.token,
      },
    };
  }

  private makeUniqueName(room: ServerRoom, rawName: string): string {
    const base = rawName.trim().slice(0, 22) || "O'yinchi";
    const existing = new Set(room.players.map((p) => p.name.toLowerCase()));
    if (!existing.has(base.toLowerCase())) return base;
    for (let i = 2; i < 30; i++) {
      const candidate = `${base} (${i})`;
      if (!existing.has(candidate.toLowerCase())) return candidate;
    }
    return `${base}_${Math.floor(Math.random() * 99)}`;
  }

  public handleDisconnect(socketId: string): void {
    for (const room of this.rooms.values()) {
      const player = room.players.find((p) => p.socketId === socketId);
      if (player) {
        player.connected = false;
        player.socketId = null;
        this.addSystemMessage(
          room,
          `${player.name} vaqtincha uzildi (qayta ulanish kutilmoqda).`,
          'warning',
        );
        this.emitter.emitRoomState(room);
      }
    }
  }

  public updateSettings(
    room: ServerRoom,
    actorId: string,
    patch: Partial<RoomSettings>,
  ): { ok: boolean; error?: string } {
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      return { ok: false, error: "Sozlamalarni faqat xona egasi o'zgartira oladi." };
    }
    if (room.phase !== 'LOBBY') {
      return { ok: false, error: "O'yin davomida sozlamalarni o'zgartirib bo'lmaydi." };
    }

    const next = { ...room.settings, ...patch };
    next.maxPlayers = Math.max(
      Math.max(4, room.players.length),
      Math.min(12, Number(next.maxPlayers) || 8),
    );
    next.bunkerCapacity = Math.max(
      2,
      Math.min(next.maxPlayers - 1, Number(next.bunkerCapacity) || 4),
    );
    next.speechTimerSec = Math.max(15, Math.min(120, Number(next.speechTimerSec) || 45));
    next.discussionTimerSec = Math.max(
      20,
      Math.min(180, Number(next.discussionTimerSec) || 75),
    );
    next.votingTimerSec = Math.max(15, Math.min(90, Number(next.votingTimerSec) || 40));
    room.settings = next;

    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  public addBot(room: ServerRoom, actorId: string): { ok: boolean; error?: string } {
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      return { ok: false, error: 'Botni faqat xona egasi qo‘sha oladi.' };
    }
    if (room.phase !== 'LOBBY') {
      return { ok: false, error: "O'yin boshlangandan keyin bot qo'shib bo'lmaydi." };
    }
    if (room.players.length >= room.settings.maxPlayers) {
      return { ok: false, error: "Xona maksimal sig'imga yetgan." };
    }

    const usedNames = new Set(room.players.map((p) => p.name));
    const template = pickAvailableBot(usedNames);
    const bot = this.createPlayer(
      template.name,
      true,
      false,
      null,
      template.persona,
    );
    room.players.push(bot);
    this.addSystemMessage(
      room,
      `AI Bot qo'shildi: ${bot.name} (${PERSONA_META[template.persona].label}).`,
      'info',
    );
    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  public fillWithBots(
    room: ServerRoom,
    actorId: string,
    silent = false,
  ): { ok: boolean; error?: string } {
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      return { ok: false, error: 'Faqat xona egasi botlar bilan to‘ldira oladi.' };
    }
    if (room.phase !== 'LOBBY') {
      return { ok: false, error: "O'yin allaqachon boshlangan." };
    }
    while (room.players.length < room.settings.maxPlayers) {
      const usedNames = new Set(room.players.map((p) => p.name));
      const template = pickAvailableBot(usedNames);
      const bot = this.createPlayer(
        template.name,
        true,
        false,
        null,
        template.persona,
      );
      room.players.push(bot);
    }
    this.addSystemMessage(
      room,
      `Bo'sh o'rinlar AI botlar bilan to'ldirildi (Jami: ${room.players.length} o'yinchi).`,
      'info',
    );
    if (!silent) {
      this.emitter.emitRoomState(room);
    }
    return { ok: true };
  }

  public removePlayer(
    room: ServerRoom,
    actorId: string,
    targetPlayerId: string,
  ): { ok: boolean; error?: string } {
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      return { ok: false, error: "Faqat xona egasi o'yinchini chiqara oladi." };
    }
    if (actorId === targetPlayerId) {
      return { ok: false, error: "O'zingizni chiqara olmaysiz." };
    }
    if (room.phase !== 'LOBBY') {
      const target = room.players.find((p) => p.id === targetPlayerId);
      if (target && !target.isBot && !target.connected) {
        // Convert disconnected human into an AI bot so the game keeps going!
        const usedNames = new Set(room.players.map((p) => p.name));
        const template = pickAvailableBot(usedNames);
        target.isBot = true;
        target.connected = true;
        target.persona = template.persona;
        target.name = `${target.name} (AI)`;
        this.addSystemMessage(
          room,
          `Uzilib qolgan o'yinchi o'rnini AI bot egalladi: ${target.name}.`,
          'warning',
        );
        this.emitter.emitRoomState(room);
        return { ok: true };
      }
      return { ok: false, error: "O'yin davomida faol o'yinchini o'chirib bo'lmaydi." };
    }

    const idx = room.players.findIndex((p) => p.id === targetPlayerId);
    if (idx === -1) return { ok: false, error: "O'yinchi topilmadi." };
    const [removed] = room.players.splice(idx, 1);
    this.addSystemMessage(room, `${removed.name} xonadan chiqarildi.`, 'info');
    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  public startGame(room: ServerRoom, actorId: string): { ok: boolean; error?: string } {
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      return { ok: false, error: "O'yinni faqat xona egasi boshlay oladi." };
    }
    if (room.players.length < 4) {
      return {
        ok: false,
        error: "O'yinni boshlash uchun kamida 4 nafar o'yinchi (yoki bot) kerak.",
      };
    }

    this.clearTimers(room);
    room.decks = createGameDecks();
    room.round = 0;
    room.bunkerItems = [];
    room.threats = [];
    room.latestRoundItem = null;
    room.latestRoundThreat = null;
    room.specialLogs = [];
    room.simulation = null;
    room.votes = {};
    room.lastVoteBreakdown = [];
    room.tiedPlayerIds = [];
    room.lastEliminatedIds = [];
    room.votersAgainstEliminated = {};
    room.revoteAttempt = 0;

    // Ensure capacity is strictly less than player count
    if (room.settings.bunkerCapacity >= room.players.length) {
      room.settings.bunkerCapacity = Math.max(
        2,
        Math.floor(room.players.length / 2),
      );
    }

    // Draw catastrophe and 1 initial bunker item
    room.catastrophe = drawFromDeck(room.decks.catastrophes, CATASTROPHES);
    const initialItem = drawFromDeck(room.decks.bunkerItems, BUNKER_ITEMS);
    room.bunkerItems.push(initialItem);
    room.latestRoundItem = initialItem;

    // Deal 7 private cards to every player
    for (const p of room.players) {
      p.alive = true;
      delete p.eliminatedRound;
      p.hasRevealedThisRound = false;
      p.readyToVote = false;
      p.introReady = p.isBot;
      p.hasVoted = false;
      p.voteWeight = 1;
      p.hasImmunity = false;
      p.isSilenced = false;
      p.pendingSpecialChoice = null;
      p.cards = [
        ...CORE_CARD_CATEGORIES.map((cat) => ({
          category: cat,
          revealed: false,
          card: drawFromDeck(
            room.decks.cardsByCategory[cat],
            CATEGORY_POOLS[cat],
          ),
        })),
        {
          category: 'maxsus',
          revealed: false,
          used: false,
          card: drawFromDeck(
            room.decks.cardsByCategory.maxsus,
            CATEGORY_POOLS.maxsus,
          ),
        },
      ];
    }

    room.phase = 'INTRO';
    room.phaseEndsAt = null;
    this.addSystemMessage(
      room,
      `FAVQULODDA XABAR: "${room.catastrophe.title}"! Bunker sig'imi: ${room.settings.bunkerCapacity} o'rin.`,
      'event',
    );
    this.announce(
      room,
      narrateIntro(
        room.catastrophe,
        room.players.length,
        room.settings.bunkerCapacity,
      ),
    );
    this.emitter.emitSoundCue(room.roomCode, 'siren');
    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  public returnToLobby(room: ServerRoom, actorId: string): { ok: boolean; error?: string } {
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) {
      return { ok: false, error: 'Faqat xona egasi qayta boshlashi mumkin.' };
    }
    this.clearTimers(room);
    room.phase = 'LOBBY';
    room.round = 0;
    room.phaseEndsAt = null;
    room.catastrophe = null;
    room.bunkerItems = [];
    room.threats = [];
    room.latestRoundItem = null;
    room.latestRoundThreat = null;
    room.simulation = null;
    room.latestAnnouncement = null;
    room.votes = {};
    room.lastVoteBreakdown = [];
    for (const p of room.players) {
      p.alive = true;
      delete p.eliminatedRound;
      p.cards = [];
      p.hasRevealedThisRound = false;
      p.hasVoted = false;
      p.readyToVote = false;
      p.introReady = p.isBot;
      p.voteWeight = 1;
      p.hasImmunity = false;
      p.isSilenced = false;
      p.pendingSpecialChoice = null;
    }
    this.addSystemMessage(
      room,
      "Xona yangi o'yin uchun qayta ochildi!",
      'info',
    );
    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  public markIntroReady(room: ServerRoom, playerId: string): void {
    if (room.phase !== 'INTRO') return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    player.introReady = true;

    const connectedHumans = room.players.filter((p) => !p.isBot && p.connected);
    const allHumansReady =
      connectedHumans.length > 0 && connectedHumans.every((p) => p.introReady);

    if (allHumansReady || player.isHost) {
      this.beginRound(room, 1);
    } else {
      this.emitter.emitRoomState(room);
    }
  }

  public skipRoundEvent(room: ServerRoom, playerId: string): void {
    if (room.phase !== 'ROUND_EVENT') return;
    const player = room.players.find((p) => p.id === playerId);
    if (player?.isHost || room.players.filter((p) => !p.isBot).length <= 1) {
      this.startRevealPhase(room);
    }
  }

  private computeEliminationsForRound(room: ServerRoom): number {
    const aliveCount = room.players.filter((p) => p.alive).length;
    const excess = aliveCount - room.settings.bunkerCapacity;
    if (excess <= 0) return 0;

    if (room.round === 1 && !room.settings.round1Voting) {
      return 0;
    }

    const roundsLeftBeforeFullReveal = Math.max(1, 7 - room.round);
    if (excess > roundsLeftBeforeFullReveal) {
      return Math.min(2, excess);
    }
    if (excess >= 5 && room.round >= 3) {
      return Math.min(2, excess);
    }
    return 1;
  }

  private beginRound(room: ServerRoom, roundNumber: number): void {
    this.clearTimers(room);
    const alivePlayers = room.players.filter((p) => p.alive);
    if (alivePlayers.length <= room.settings.bunkerCapacity) {
      this.enterFinalSimulation(room);
      return;
    }

    room.round = roundNumber;
    room.votes = {};
    room.tiedPlayerIds = [];
    room.lastEliminatedIds = [];
    room.votersAgainstEliminated = {};
    room.revoteAttempt = 0;

    for (const p of room.players) {
      p.hasRevealedThisRound = false;
      p.readyToVote = false;
      p.hasVoted = false;
      p.voteWeight = 1;
      p.hasImmunity = false;
      p.isSilenced = false;
    }

    room.eliminateThisRound = this.computeEliminationsForRound(room);

    if (roundNumber >= 2) {
      const item = drawFromDeck(room.decks.bunkerItems, BUNKER_ITEMS);
      const threat = drawFromDeck(room.decks.threats, THREATS);
      threat.roundOpened = roundNumber;
      room.bunkerItems.push(item);
      room.threats.push(threat);
      room.latestRoundItem = item;
      room.latestRoundThreat = threat;

      room.phase = 'ROUND_EVENT';
      room.phaseEndsAt = null;
      this.addSystemMessage(
        room,
        `${roundNumber}-RAUND VOQEASI! Topildi: "${item.title}" | YANGI TAHDID: "${threat.title}"!`,
        'event',
      );
      this.announce(room, narrateRoundEvent(roundNumber, item, threat));
      this.emitter.emitSoundCue(room.roomCode, 'siren');
      this.emitter.emitRoomState(room);
      return;
    }

    this.addSystemMessage(
      room,
      `1-RAUND (Tanishuv): Har bir ishtirokchi navbat bilan "Kasb" kartasini ochadi!`,
      'info',
    );
    this.startRevealPhase(room);
  }

  private startRevealPhase(room: ServerRoom): void {
    this.clearTimers(room);
    const alive = room.players.filter((p) => p.alive);
    if (alive.length <= room.settings.bunkerCapacity) {
      this.enterFinalSimulation(room);
      return;
    }

    // Check if everyone already revealed all 6 core cards
    const anyHiddenCore = alive.some((p) =>
      p.cards.some((c) => c.category !== 'maxsus' && !c.revealed),
    );
    if (!anyHiddenCore) {
      this.addSystemMessage(
        room,
        `BARCHA ASOSIY KARTALAR OCHILDI! Endi hal qiluvchi yakuniy bahs-munozara boshlanadi!`,
        'event',
      );
      this.startDiscussionPhase(room);
      return;
    }

    const offset = (room.round - 1) % alive.length;
    const rotated = [...alive.slice(offset), ...alive.slice(0, offset)];
    room.turnOrder = rotated.map((p) => p.id);
    room.turnIndex = 0;
    room.phase = 'CARD_REVEAL';
    this.advanceRevealTurn(room);
  }

  private advanceRevealTurn(room: ServerRoom): void {
    this.clearTimers(room);

    while (room.turnIndex < room.turnOrder.length) {
      const candidateId = room.turnOrder[room.turnIndex];
      const player = room.players.find((p) => p.id === candidateId && p.alive);
      if (player && !player.hasRevealedThisRound) {
        const hasAnyHidden = player.cards.some(
          (c) => c.category !== 'maxsus' && !c.revealed,
        );
        if (!hasAnyHidden) {
          player.hasRevealedThisRound = true;
          room.turnIndex++;
          continue;
        }

        room.currentTurnPlayerId = player.id;
        room.phaseEndsAt = null;
        this.announce(
          room,
          narrateTurnStart(player.name, room.round, !player.isBot),
        );
        this.emitter.emitSoundCue(room.roomCode, 'turn');
        this.emitter.emitRoomState(room);

        if (player.isBot) {
          this.scheduleBotRevealTurn(room, player);
        }
        return;
      }
      room.turnIndex++;
    }

    room.currentTurnPlayerId = null;
    this.startDiscussionPhase(room);
  }

  private scheduleBotRevealTurn(room: ServerRoom, bot: ServerPlayer): void {
    const t1 = setTimeout(async () => {
      if (
        room.phase !== 'CARD_REVEAL' ||
        room.currentTurnPlayerId !== bot.id ||
        !bot.alive
      ) {
        return;
      }
      const chosenCat = chooseCardToReveal(room, bot);
      const res = this.revealCard(room, bot.id, chosenCat);
      if (!res.ok) {
        this.autoCompleteRevealTurn(room, bot.id);
        return;
      }

      const slot = bot.cards.find((c) => c.category === chosenCat);
      if (slot) {
        const geminiLine = await tryGeminiBotLine(
          room,
          bot,
          'reveal',
          slot.card,
        );
        const speech =
          geminiLine ?? generateRevealSpeech(room, bot, slot.card);
        if (room.phase === 'CARD_REVEAL') {
          this.addChatMessage(room, bot, speech);
        }
      }

      const t2 = setTimeout(() => {
        if (
          room.phase === 'CARD_REVEAL' &&
          room.currentTurnPlayerId === bot.id
        ) {
          this.finishSpeechTurn(room, bot.id);
        }
      }, 3100);
      room.botTimers.push(t2);
    }, 1700 + Math.floor(Math.random() * 700));

    room.botTimers.push(t1);
  }

  private autoCompleteRevealTurn(room: ServerRoom, playerId: string): void {
    const player = room.players.find((p) => p.id === playerId && p.alive);
    if (!player) {
      room.turnIndex++;
      this.advanceRevealTurn(room);
      return;
    }

    if (!player.hasRevealedThisRound) {
      const cat: CoreCardCategory =
        room.round === 1 &&
        player.cards.some((c) => c.category === 'kasb' && !c.revealed)
          ? 'kasb'
          : ((player.cards.find((c) => c.category !== 'maxsus' && !c.revealed)
              ?.category as CoreCardCategory | undefined) ?? 'kasb');
      this.revealCard(room, player.id, cat, true);
    }

    room.turnIndex++;
    this.advanceRevealTurn(room);
  }

  public revealCard(
    room: ServerRoom,
    playerId: string,
    category: CoreCardCategory,
    fromTimeout = false,
  ): { ok: boolean; error?: string } {
    if (room.phase !== 'CARD_REVEAL') {
      return { ok: false, error: "Hozir karta ochish bosqichi emas." };
    }
    if (room.currentTurnPlayerId !== playerId) {
      return { ok: false, error: "Hozir sizning navbatingiz emas!" };
    }

    const player = room.players.find((p) => p.id === playerId && p.alive);
    if (!player) return { ok: false, error: "O'yinchi topilmadi." };
    if (player.hasRevealedThisRound) {
      return { ok: false, error: 'Siz bu raundda allaqachon karta ochdingiz.' };
    }

    if (room.round === 1 && category !== 'kasb') {
      const kasbSlot = player.cards.find((c) => c.category === 'kasb');
      if (kasbSlot && !kasbSlot.revealed) {
        return {
          ok: false,
          error: '1-raundda majburiy ravishda Kasb kartangizni ochishingiz kerak!',
        };
      }
    }

    if (!CORE_CARD_CATEGORIES.includes(category)) {
      return { ok: false, error: "Bu turdagi kartani bu bosqichda ochib bo'lmaydi." };
    }

    const slot = player.cards.find((c) => c.category === category);
    if (!slot || slot.revealed) {
      return { ok: false, error: 'Bu karta allaqachon ochilgan yoki topilmadi.' };
    }

    slot.revealed = true;
    slot.revealedRound = room.round;
    player.hasRevealedThisRound = true;

    this.addSystemMessage(
      room,
      `${player.name} karta ochdi${fromTimeout ? ' (taymer tugadi)' : ''}: [${slot.card.title}]`,
      'info',
    );
    this.announce(room, narrateCardRevealed(player.name, slot.card));
    this.emitter.emitSoundCue(room.roomCode, 'flip');
    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  public finishSpeechTurn(
    room: ServerRoom,
    playerId: string,
  ): { ok: boolean; error?: string } {
    if (room.phase !== 'CARD_REVEAL' || room.currentTurnPlayerId !== playerId) {
      return { ok: false, error: "Hozir sizning nutq navbatingiz emas." };
    }
    const player = room.players.find((p) => p.id === playerId && p.alive);
    if (player && !player.hasRevealedThisRound) {
      return { ok: false, error: 'Nutqni tugatishdan oldin 1 ta karta oching!' };
    }
    room.turnIndex++;
    this.advanceRevealTurn(room);
    return { ok: true };
  }

  private startDiscussionPhase(room: ServerRoom): void {
    this.clearTimers(room);
    room.phase = 'DISCUSSION';
    room.phaseEndsAt = null;
    room.currentTurnPlayerId = null;

    for (const p of room.players) {
      p.readyToVote = p.isBot;
    }

    const allCoreRevealed = room.players
      .filter((p) => p.alive)
      .every((p) => p.cards.every((c) => c.category === 'maxsus' || c.revealed));

    const msg =
      room.eliminateThisRound === 0
        ? "Tanishuv muhokamasi boshlandi! (1-raundda hech kim haydalmaydi)."
        : `Bahs-munozara boshlandi! Bu raundda bunkerdan ${room.eliminateThisRound} kishi chiqariladi.`;
    this.addSystemMessage(room, msg, 'info');
    this.announce(room, narrateDiscussion(room.eliminateThisRound, allCoreRevealed));

    this.emitter.emitRoomState(room);
    this.scheduleBotDiscussion(room);

    // If all human players are eliminated (spectating bots), advance smoothly after bot discussion
    const aliveHumans = room.players.filter(
      (p) => p.alive && !p.isBot && p.connected,
    );
    if (aliveHumans.length === 0) {
      const t = setTimeout(() => {
        if (room.phase === 'DISCUSSION') {
          this.endDiscussionPhase(room);
        }
      }, 4500);
      room.botTimers.push(t);
    }
  }

  private scheduleBotDiscussion(room: ServerRoom): void {
    const waveDelays = [1000, 3100, 5600, 8600, 12000, 15800, 19800, 24500];
    let lastSpeakerId: string | null = null;

    waveDelays.forEach((delay, waveIdx) => {
      const timer = setTimeout(async () => {
        if (room.phase !== 'DISCUSSION') return;
        const aliveBots = room.players.filter((p) => p.alive && p.isBot);
        if (aliveBots.length === 0) return;

        // If an alive bot was just accused/mentioned in the latest message, let THAT bot answer!
        const lastMsg = [...room.chat]
          .reverse()
          .find((m) => !m.isSystem);
        let speaker: ServerPlayer | undefined;
        if (lastMsg) {
          speaker = aliveBots.find(
            (b) =>
              b.id !== lastMsg.senderId &&
              b.id !== lastSpeakerId &&
              lastMsg.text.toLowerCase().includes(b.name.toLowerCase()),
          );
        }
        if (!speaker) {
          const pool = aliveBots.filter((b) => b.id !== lastSpeakerId);
          speaker =
            (pool.length > 0 ? pool : aliveBots)[
              Math.floor(Math.random() * (pool.length || aliveBots.length))
            ];
        }
        lastSpeakerId = speaker.id;

        // Consider playing a strategic special card
        this.tryBotSpecialCard(room, speaker);
        if (room.phase !== 'DISCUSSION') return;

        const geminiText = await tryGeminiBotLine(room, speaker, 'debate');
        const debateRes = geminiText
          ? { text: geminiText }
          : generateHeatedDebateTurn(room, speaker, waveIdx);

        if (debateRes && room.phase === 'DISCUSSION') {
          this.addChatMessage(room, speaker, debateRes.text);

          // Occasional live emoji reaction from another bot to heat up the debate
          if (aliveBots.length >= 2 && Math.random() < 0.45) {
            const reactor = aliveBots.find((b) => b.id !== speaker!.id);
            if (reactor) {
              const emojis = ['🔥', '🚨', '👀', '🤡', '⚡'];
              const pickedEmoji =
                emojis[Math.floor(Math.random() * emojis.length)];
              const rTimer = setTimeout(() => {
                if (room.phase === 'DISCUSSION') {
                  this.sendReaction(room, reactor.id, pickedEmoji);
                }
              }, 700);
              room.botTimers.push(rTimer);
            }
          }
        }
      }, delay);
      room.botTimers.push(timer);
    });
  }

  public sparkDebate(room: ServerRoom, actorId: string): void {
    if (room.phase !== 'DISCUSSION') return;
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor) return;

    const aliveBots = room.players.filter((p) => p.alive && p.isBot);
    if (aliveBots.length === 0) return;

    const shuffled = [...aliveBots].sort(() => Math.random() - 0.5).slice(0, 2);
    shuffled.forEach((bot, idx) => {
      const t = setTimeout(async () => {
        if (room.phase !== 'DISCUSSION' || !bot.alive) return;
        const geminiText = await tryGeminiBotLine(room, bot, 'debate');
        const debateRes = geminiText
          ? { text: geminiText }
          : generateHeatedDebateTurn(room, bot, idx + 3);
        if (debateRes && room.phase === 'DISCUSSION') {
          this.addChatMessage(room, bot, debateRes.text);
        }
      }, 650 + idx * 1400);
      room.botTimers.push(t);
    });
  }

  public markReadyToVote(room: ServerRoom, playerId: string): void {
    if (room.phase !== 'DISCUSSION') return;
    const player = room.players.find((p) => p.id === playerId && p.alive);
    if (!player) return;
    player.readyToVote = true;

    const aliveHumans = room.players.filter(
      (p) => p.alive && !p.isBot && p.connected,
    );
    if (aliveHumans.length > 0 && aliveHumans.every((p) => p.readyToVote)) {
      this.endDiscussionPhase(room);
    } else {
      this.emitter.emitRoomState(room);
    }
  }

  public forceStartVoting(room: ServerRoom, actorId: string): void {
    if (room.phase !== 'DISCUSSION') return;
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) return;
    this.endDiscussionPhase(room);
  }

  private endDiscussionPhase(room: ServerRoom): void {
    if (room.eliminateThisRound === 0) {
      this.beginRound(room, room.round + 1);
      return;
    }
    this.startVotingPhase(room);
  }

  private startVotingPhase(room: ServerRoom): void {
    this.clearTimers(room);
    room.phase = 'VOTING';
    room.phaseEndsAt = null;
    room.votes = {};
    room.tiedPlayerIds = [];
    for (const p of room.players) {
      p.hasVoted = p.isSilenced;
    }

    this.addSystemMessage(
      room,
      `OVOZ BERISH BOSHLANDI! Bunkerdan chiqarilishi kerak bo'lgan ${room.eliminateThisRound} nomzodga ovoz bering.`,
      'warning',
    );
    this.announce(room, narrateVoting(room.eliminateThisRound, false));
    this.emitter.emitSoundCue(room.roomCode, 'vote');
    this.emitter.emitRoomState(room);
    this.scheduleBotVotes(
      room,
      room.players.filter((p) => p.alive).map((p) => p.id),
    );
  }

  public forceFinalizeVoting(room: ServerRoom, actorId: string): void {
    if (room.phase !== 'VOTING' && room.phase !== 'TIE_REVOTE') return;
    const actor = room.players.find((p) => p.id === actorId);
    if (!actor?.isHost) return;
    if (Object.keys(room.votes).length === 0) return;
    this.finalizeVoting(room);
  }

  private scheduleBotVotes(room: ServerRoom, candidateIds: string[]): void {
    const aliveBots = room.players.filter((p) => p.alive && p.isBot);
    aliveBots.forEach((bot, idx) => {
      const delay = 1400 + idx * 900 + Math.floor(Math.random() * 600);
      const timer = setTimeout(() => {
        if (
          (room.phase !== 'VOTING' && room.phase !== 'TIE_REVOTE') ||
          !bot.alive ||
          bot.hasVoted ||
          bot.isSilenced
        ) {
          return;
        }
        this.tryBotSpecialCard(room, bot);
        if (
          (room.phase !== 'VOTING' && room.phase !== 'TIE_REVOTE') ||
          bot.hasVoted ||
          bot.isSilenced
        ) {
          return;
        }
        const targetId = chooseVoteTarget(room, bot, candidateIds);
        if (targetId) {
          this.castVote(room, bot.id, targetId);
        }
      }, delay);
      room.botTimers.push(timer);
    });
  }

  public castVote(
    room: ServerRoom,
    voterId: string,
    targetId: string,
  ): { ok: boolean; error?: string } {
    if (room.phase !== 'VOTING' && room.phase !== 'TIE_REVOTE') {
      return { ok: false, error: 'Hozir ovoz berish vaqti emas.' };
    }
    const voter = room.players.find((p) => p.id === voterId && p.alive);
    if (!voter) return { ok: false, error: "Ovoz beruvchi topilmadi." };
    if (voter.isSilenced) {
      return {
        ok: false,
        error: "Sizning ovoz berish huquqingiz bu raundda o'chirilgan!",
      };
    }
    if (voterId === targetId) {
      return { ok: false, error: "O'zingizga ovoz bera olmaysiz." };
    }

    const target = room.players.find((p) => p.id === targetId && p.alive);
    if (!target) return { ok: false, error: "Nomzod topilmadi." };
    if (target.hasImmunity) {
      return {
        ok: false,
        error: `${target.name} da ushbu raundda IMMUNITET bor!`,
      };
    }

    if (
      room.phase === 'TIE_REVOTE' &&
      !room.tiedPlayerIds.includes(targetId)
    ) {
      return {
        ok: false,
        error: 'Qayta ovoz berishda faqat teng qolgan nomzodlarga ovoz beriladi.',
      };
    }

    room.votes[voterId] = targetId;
    voter.hasVoted = true;

    const allEligibleVoted = room.players
      .filter((p) => p.alive && !p.isSilenced)
      .every((p) => p.hasVoted);

    if (allEligibleVoted) {
      this.finalizeVoting(room);
    } else {
      this.emitter.emitRoomState(room);
    }
    return { ok: true };
  }

  private finalizeVoting(room: ServerRoom): void {
    this.clearTimers(room);
    const isRevote = room.phase === 'TIE_REVOTE';
    const alive = room.players.filter((p) => p.alive);

    const eligibleCandidates = (
      isRevote ? alive.filter((p) => room.tiedPlayerIds.includes(p.id)) : alive
    ).filter((p) => !p.hasImmunity);

    // If almost everyone has immunity, fallback to all non-immune alive
    const pool =
      eligibleCandidates.length > 0
        ? eligibleCandidates
        : alive.filter((p) => !p.hasImmunity);

    if (pool.length === 0) {
      this.addSystemMessage(
        room,
        "Barcha nomzodlarda immunitet borligi sababli bu raundda hech kim chiqarilmadi!",
        'special',
      );
      this.beginRound(room, room.round + 1);
      return;
    }

    const voteCounts = new Map<string, number>();
    const votersByTarget = new Map<string, string[]>();
    const breakdown: VoteRecord[] = [];

    for (const c of pool) {
      voteCounts.set(c.id, 0);
      votersByTarget.set(c.id, []);
    }

    for (const [voterId, targetId] of Object.entries(room.votes)) {
      const voter = room.players.find((p) => p.id === voterId && p.alive);
      const target = pool.find((p) => p.id === targetId);
      if (!voter || !target || voter.isSilenced) continue;
      const weight = voter.voteWeight || 1;
      voteCounts.set(target.id, (voteCounts.get(target.id) ?? 0) + weight);
      votersByTarget.get(target.id)?.push(voter.id);
      breakdown.push({
        voterId: voter.id,
        voterName: voter.name,
        targetId: target.id,
        targetName: target.name,
        weight,
      });
    }

    room.lastVoteBreakdown = breakdown;

    // Handle zero votes cast
    if (breakdown.length === 0) {
      const randomPicked = pool
        .slice(0, Math.min(room.eliminateThisRound, pool.length))
        .map((p) => p.id);
      this.enterLastWords(room, randomPicked, {});
      return;
    }

    const sorted = [...pool].sort(
      (a, b) => (voteCounts.get(b.id) ?? 0) - (voteCounts.get(a.id) ?? 0),
    );

    const neededCount = Math.min(
      room.eliminateThisRound,
      Math.max(1, alive.length - room.settings.bunkerCapacity),
      sorted.length,
    );

    const cutoffVotes = voteCounts.get(sorted[neededCount - 1].id) ?? 0;
    const strictlyAbove = sorted.filter(
      (p) => (voteCounts.get(p.id) ?? 0) > cutoffVotes,
    );
    const atCutoff = sorted.filter(
      (p) => (voteCounts.get(p.id) ?? 0) === cutoffVotes,
    );
    const remainingSlots = neededCount - strictlyAbove.length;

    if (atCutoff.length > remainingSlots) {
      // Tie at the cutoff!
      if (isRevote || room.revoteAttempt >= 1) {
        // Resolve tie deterministically/randomly after revote so game never deadlocks
        const shuffledTie = [...atCutoff].sort(() => Math.random() - 0.5);
        const finalEliminated = [
          ...strictlyAbove.map((p) => p.id),
          ...shuffledTie.slice(0, remainingSlots).map((p) => p.id),
        ];
        this.addSystemMessage(
          room,
          `Qayta ovoz berishda ham tenglik saqlandi! Bunker kompyuteri hal qiluvchi tanlovni amalga oshirdi.`,
          'warning',
        );
        const votersMap: Record<string, string[]> = {};
        finalEliminated.forEach((id) => {
          votersMap[id] = votersByTarget.get(id) ?? [];
        });
        this.enterLastWords(room, finalEliminated, votersMap);
        return;
      }

      // If someone was strictly above cutoff when eliminating 2, keep all tied at cutoff in tie-break for remaining slot(s)
      // And eliminate strictlyAbove immediately or wait until tie resolves.
      // Eliminating strictlyAbove right away if any, then breaking tie for remaining slot is very clean:
      if (strictlyAbove.length > 0) {
        for (const elim of strictlyAbove) {
          elim.alive = false;
          elim.eliminatedRound = room.round;
          this.addSystemMessage(
            room,
            `${elim.name} eng ko'p ovoz bilan bunkerdan chiqarildi!`,
            'elimination',
          );
        }
        room.eliminateThisRound = remainingSlots;
      }

      room.tiedPlayerIds = atCutoff.map((p) => p.id);
      room.phase = 'TIE_DEFENSE';
      room.phaseEndsAt = null;
      room.revoteAttempt++;
      this.addSystemMessage(
        room,
        `TENG OVOZ! (${atCutoff.map((p) => p.name).join(', ')}) — Oqlov nutqi boshlandi!`,
        'warning',
      );
      this.announce(
        room,
        narrateTieDefense(atCutoff.map((p) => p.name).join(' va ')),
      );
      this.emitter.emitSoundCue(room.roomCode, 'vote');
      this.emitter.emitRoomState(room);

      // Bots among tied candidates defend themselves!
      atCutoff
        .filter((p) => p.isBot)
        .forEach((bot, idx) => {
          const t = setTimeout(() => {
            if (room.phase === 'TIE_DEFENSE') {
              this.addChatMessage(
                room,
                bot,
                generateTieDefenseSpeech(room, bot),
              );
            }
          }, 1000 + idx * 1200);
          room.botTimers.push(t);
        });

      const aliveHumans = room.players.filter(
        (p) => p.alive && !p.isBot && p.connected,
      );
      if (aliveHumans.length === 0) {
        const t = setTimeout(() => {
          if (room.phase === 'TIE_DEFENSE') {
            this.startTieRevote(room);
          }
        }, 3500);
        room.botTimers.push(t);
      }
      return;
    }

    const eliminatedIds = sorted.slice(0, neededCount).map((p) => p.id);
    const votersMap: Record<string, string[]> = {};
    eliminatedIds.forEach((id) => {
      votersMap[id] = votersByTarget.get(id) ?? [];
    });
    this.enterLastWords(room, eliminatedIds, votersMap);
  }

  public advanceTieDefense(room: ServerRoom, actorId: string): void {
    if (room.phase !== 'TIE_DEFENSE') return;
    const actor = room.players.find((p) => p.id === actorId);
    if (actor?.isHost || room.tiedPlayerIds.includes(actorId)) {
      this.startTieRevote(room);
    }
  }

  private startTieRevote(room: ServerRoom): void {
    this.clearTimers(room);
    room.phase = 'TIE_REVOTE';
    room.phaseEndsAt = null;
    room.votes = {};
    for (const p of room.players) {
      if (p.alive) p.hasVoted = p.isSilenced;
    }
    const tiedNames = room.tiedPlayerIds
      .map((id) => room.players.find((p) => p.id === id)?.name)
      .filter(Boolean)
      .join(' yoki ');
    this.addSystemMessage(
      room,
      `QAYTA OVOZ BERISH! Faqat ${tiedNames} ga ovoz bering.`,
      'warning',
    );
    this.announce(room, narrateVoting(room.eliminateThisRound, true, tiedNames));
    this.emitter.emitRoomState(room);
    this.scheduleBotVotes(room, room.tiedPlayerIds);
  }

  private enterLastWords(
    room: ServerRoom,
    eliminatedIds: string[],
    votersAgainst: Record<string, string[]>,
  ): void {
    this.clearTimers(room);
    room.phase = 'ELIMINATION_LAST_WORDS';
    room.phaseEndsAt = null;
    room.lastEliminatedIds = eliminatedIds;
    room.votersAgainstEliminated = votersAgainst;

    for (const id of eliminatedIds) {
      const p = room.players.find((pl) => pl.id === id);
      if (p) {
        p.alive = false;
        p.eliminatedRound = room.round;
        this.addSystemMessage(
          room,
          `SHLYUZ OCHILDI! ${p.name} ovoz berish natijasiga ko'ra bunkerdan chetlashtirildi. So'nggi so'z vaqti!`,
          'elimination',
        );
      }
    }

    const elimNames = eliminatedIds
      .map((id) => room.players.find((pl) => pl.id === id)?.name)
      .filter(Boolean)
      .join(' va ');
    if (elimNames) {
      this.announce(room, narrateElimination(elimNames));
    }

    this.emitter.emitSoundCue(room.roomCode, 'airlock');
    this.emitter.emitRoomState(room);

    // Eliminated bots say farewell and check revenge/rescue special cards
    eliminatedIds.forEach((id, idx) => {
      const bot = room.players.find((p) => p.id === id && p.isBot);
      if (!bot) return;
      const t = setTimeout(() => {
        if (room.phase !== 'ELIMINATION_LAST_WORDS') return;
        const usedSpecial = this.tryBotSpecialCard(room, bot);
        if (!usedSpecial && room.phase === 'ELIMINATION_LAST_WORDS') {
          this.addChatMessage(
            room,
            bot,
            'Xayr, do‘stlar... Sizlarsiz bu bunker baribir qiziq bo‘lmaydi. Omon qolinglar!',
          );
        }
      }, 900 + idx * 900);
      room.botTimers.push(t);
    });

    const hasAliveHumans = room.players.some(
      (p) => p.alive && !p.isBot && p.connected,
    );
    const hasEliminatedHuman = eliminatedIds.some((id) => {
      const p = room.players.find((pl) => pl.id === id);
      return p && !p.isBot && p.connected;
    });
    if (!hasAliveHumans && !hasEliminatedHuman) {
      const t = setTimeout(() => {
        if (room.phase === 'ELIMINATION_LAST_WORDS') {
          this.finishLastWords(room);
        }
      }, 3000);
      room.botTimers.push(t);
    }
  }

  public finishLastWords(room: ServerRoom, actorId?: string): void {
    if (room.phase !== 'ELIMINATION_LAST_WORDS') return;
    if (actorId) {
      const actor = room.players.find((p) => p.id === actorId);
      const allowed =
        actor?.isHost || room.lastEliminatedIds.includes(actorId);
      if (!allowed) return;
    }

    const aliveCount = room.players.filter((p) => p.alive).length;
    if (aliveCount <= room.settings.bunkerCapacity) {
      this.enterFinalSimulation(room);
    } else {
      this.beginRound(room, room.round + 1);
    }
  }

  private enterFinalSimulation(room: ServerRoom): void {
    this.clearTimers(room);
    room.phase = 'FINAL_SIMULATION';
    room.phaseEndsAt = null;
    room.currentTurnPlayerId = null;

    // Reveal ALL remaining hidden cards for everyone at finale
    for (const p of room.players) {
      for (const slot of p.cards) {
        slot.revealed = true;
      }
    }

    room.simulation = runSurvivalSimulation(room);
    this.addSystemMessage(
      room,
      `SIMULYATSIYA YAKUNLANDI: ${room.simulation.headline} (${room.simulation.survivalRate}%)`,
      room.simulation.survived ? 'special' : 'elimination',
    );
    this.announce(room, narrateFinalSimulation(room.simulation));
    this.emitter.emitSoundCue(
      room.roomCode,
      room.simulation.survived ? 'victory' : 'doom',
    );
    this.emitter.emitRoomState(room);
  }

  public useSpecialCard(
    room: ServerRoom,
    playerId: string,
    request: SpecialActionRequest = {},
  ): { ok: boolean; error?: string; awaitingChoice?: boolean } {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: "O'yinchi topilmadi." };

    const result = executeSpecialCard(room, player, request);
    if (!result.ok) {
      return { ok: false, error: result.error };
    }

    if (result.awaitingChoice) {
      // Only send updated state so this player sees their 2 Fact options
      this.emitter.emitRoomState(room);
      return { ok: true, awaitingChoice: true };
    }

    if (result.log) {
      this.addSystemMessage(room, result.log.summary, 'special');
      this.announce(
        room,
        narrateSpecialCard(result.log.actorName, result.log.cardTitle),
      );
    }
    this.emitter.emitSoundCue(room.roomCode, 'powerup');

    if (result.revoteTriggered) {
      this.startVotingPhase(room);
      return { ok: true };
    }

    if (result.rescueTriggered && room.phase === 'ELIMINATION_LAST_WORDS') {
      if (room.lastEliminatedIds.length === 0) {
        // Need to re-vote or move on since rescued player was the only one eliminated!
        this.addSystemMessage(
          room,
          `Immunitet haydalishni bekor qildi! Qayta ovoz berish e'lon qilinadi.`,
          'special',
        );
        this.startVotingPhase(room);
        return { ok: true };
      }
    }

    this.emitter.emitRoomState(room);
    return { ok: true };
  }

  private tryBotSpecialCard(room: ServerRoom, bot: ServerPlayer): boolean {
    const decision = decideSpecialCardAction(room, bot);
    if (!decision) return false;

    const firstRes = this.useSpecialCard(room, bot.id, decision);
    if (firstRes.awaitingChoice && bot.pendingSpecialChoice) {
      const [opt1, opt2] = bot.pendingSpecialChoice.options;
      const keep = opt1.impactScore >= opt2.impactScore ? opt1 : opt2;
      const others = room.players.filter((p) => p.alive && p.id !== bot.id);
      const targetId =
        chooseVoteTarget(
          room,
          bot,
          others.map((o) => o.id),
        ) ?? others[0]?.id;
      if (targetId) {
        this.useSpecialCard(room, bot.id, {
          chosenKeepCardId: keep.id,
          targetPlayerId: targetId,
        });
      }
    }
    return firstRes.ok;
  }

  public sendChat(
    room: ServerRoom,
    playerId: string,
    text: string,
    sticker?: string,
  ): { ok: boolean; error?: string } {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { ok: false, error: "O'yinchi topilmadi." };

    const trimmed = text.trim().slice(0, 320);
    if (!trimmed && !sticker) {
      return { ok: false, error: "Bo'sh xabar yuborib bo'lmaydi." };
    }

    this.addChatMessage(room, player, trimmed, sticker);

    if (
      !player.isBot &&
      trimmed &&
      (room.phase === 'DISCUSSION' || room.phase === 'TIE_DEFENSE')
    ) {
      this.scheduleBotRepliesToHuman(room, player, trimmed);
    }

    return { ok: true };
  }

  private scheduleBotRepliesToHuman(
    room: ServerRoom,
    human: ServerPlayer,
    messageText: string,
  ): void {
    const aliveBots = room.players.filter((p) => p.alive && p.isBot);
    if (aliveBots.length === 0) return;

    const lower = messageText.toLowerCase();
    const mentioned = aliveBots.filter((b) =>
      lower.includes(b.name.toLowerCase()),
    );
    const others = aliveBots
      .filter((b) => !mentioned.some((m) => m.id === b.id))
      .sort(() => Math.random() - 0.5);

    const responders = [...mentioned, ...others].slice(0, 2);
    const targetPhase = room.phase;

    responders.forEach((bot, idx) => {
      const delay = 950 + idx * 1450 + Math.floor(Math.random() * 400);
      const t = setTimeout(async () => {
        if (room.phase !== targetPhase || !bot.alive) return;
        const geminiReply = await tryGeminiBotLine(
          room,
          bot,
          'reply',
          undefined,
          { senderName: human.name, text: messageText },
        );
        const reply =
          geminiReply ??
          generateBotReplyToMessage(room, bot, human, messageText);
        if (room.phase === targetPhase && reply) {
          this.addChatMessage(room, bot, reply);
        }
      }, delay);
      room.botTimers.push(t);
    });
  }

  public sendReaction(
    room: ServerRoom,
    playerId: string,
    emoji: string,
  ): void {
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    const found = QUICK_REACTIONS.find((r) => r.emoji === emoji);
    const reaction: ReactionEvent = {
      id: randomUUID(),
      senderId: player.id,
      senderName: player.name,
      emoji: found?.emoji ?? emoji.slice(0, 4),
      label: found?.label ?? '',
      timestamp: Date.now(),
    };
    this.emitter.emitReaction(room.roomCode, reaction);
  }

  private addChatMessage(
    room: ServerRoom,
    sender: ServerPlayer,
    text: string,
    sticker?: string,
  ): void {
    room.lastActivityAt = Date.now();
    room.chat.push({
      id: randomUUID(),
      senderId: sender.id,
      senderName: sender.name,
      isBot: sender.isBot,
      text,
      sticker,
      timestamp: Date.now(),
    });
    if (room.chat.length > 140) {
      room.chat = room.chat.slice(-140);
    }
    this.emitter.emitRoomState(room);
  }

  private addSystemMessage(
    room: ServerRoom,
    text: string,
    systemType: ChatMessage['systemType'] = 'info',
  ): void {
    room.lastActivityAt = Date.now();
    room.chat.push({
      id: randomUUID(),
      senderId: 'system',
      senderName: 'BUNKER TERMINALI',
      isBot: false,
      isSystem: true,
      systemType,
      text,
      timestamp: Date.now(),
    });
    if (room.chat.length > 140) {
      room.chat = room.chat.slice(-140);
    }
  }

  private announce(
    room: ServerRoom,
    announcement: NarratorAnnouncement,
  ): void {
    room.latestAnnouncement = announcement;
    this.emitter.emitAnnouncement?.(room.roomCode, announcement);
  }

  private clearTimers(room: ServerRoom): void {
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = undefined;
    }
    for (const t of room.botTimers) {
      clearTimeout(t);
    }
    room.botTimers = [];
  }

  public toClientState(
    room: ServerRoom,
    viewerPlayerId: string,
  ): ClientGameState {
    const viewer = room.players.find((p) => p.id === viewerPlayerId);

    const voteTallies = new Map<string, number>();
    for (const [voterId, targetId] of Object.entries(room.votes)) {
      const voter = room.players.find((p) => p.id === voterId && p.alive);
      if (!voter || voter.isSilenced) continue;
      voteTallies.set(
        targetId,
        (voteTallies.get(targetId) ?? 0) + (voter.voteWeight || 1),
      );
    }

    const showLiveCounts =
      room.phase === 'VOTING' ||
      room.phase === 'TIE_REVOTE' ||
      room.phase === 'TIE_DEFENSE';

    const publicPlayers: PublicPlayer[] = room.players.map((p) => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      persona: p.persona,
      isHost: p.isHost,
      connected: p.connected,
      alive: p.alive,
      eliminatedRound: p.eliminatedRound,
      hasRevealedThisRound: p.hasRevealedThisRound,
      readyToVote: p.readyToVote,
      introReady: p.introReady,
      hasVoted: p.hasVoted,
      voteWeight: p.voteWeight,
      hasImmunity: p.hasImmunity,
      isSilenced: p.isSilenced,
      votesReceivedCount: showLiveCounts ? (voteTallies.get(p.id) ?? 0) : 0,
      cards: p.cards.map((slot) => ({
        category: slot.category,
        revealed: slot.revealed,
        revealedRound: slot.revealed ? slot.revealedRound : undefined,
        used: slot.used,
        // STRICT ANTI-CHEAT: unrevealed cards NEVER leak card details to anyone!
        ...(slot.revealed ? { card: slot.card } : {}),
      })),
    }));

    return {
      roomCode: room.roomCode,
      phase: room.phase,
      settings: room.settings,
      round: room.round,
      phaseEndsAt: room.phaseEndsAt,
      eliminateThisRound: room.eliminateThisRound,
      currentTurnPlayerId: room.currentTurnPlayerId,
      tiedPlayerIds: room.tiedPlayerIds,
      lastEliminatedIds: room.lastEliminatedIds,
      votersAgainstEliminated: room.votersAgainstEliminated,
      catastrophe: room.catastrophe,
      bunkerItems: room.bunkerItems,
      threats: room.threats,
      latestRoundItem: room.latestRoundItem,
      latestRoundThreat: room.latestRoundThreat,
      players: publicPlayers,
      selfId: viewerPlayerId,
      selfCards: viewer ? structuredClone(viewer.cards) : [],
      selfVotedForId: room.votes[viewerPlayerId] ?? null,
      pendingSpecialChoice: viewer?.pendingSpecialChoice ?? null,
      lastVoteBreakdown: room.lastVoteBreakdown,
      specialLogs: room.specialLogs,
      chat: room.chat,
      simulation: room.simulation,
      latestAnnouncement: room.latestAnnouncement,
      geminiEnabledOnServer: isGeminiAvailable(),
    };
  }

  public cleanupStaleRooms(maxIdleMs = 3 * 60 * 60 * 1000): number {
    const now = Date.now();
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      if (now - room.lastActivityAt > maxIdleMs) {
        this.clearTimers(room);
        this.rooms.delete(code);
        removed++;
      }
    }
    return removed;
  }

  public disposeRoom(roomCode: string): void {
    const room = this.rooms.get(roomCode.toUpperCase());
    if (room) {
      this.clearTimers(room);
      this.rooms.delete(roomCode.toUpperCase());
    }
  }
}
