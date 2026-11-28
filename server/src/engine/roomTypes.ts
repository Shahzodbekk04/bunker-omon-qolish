import type {
  BotPersona,
  BunkerItemCard,
  CatastropheCard,
  ChatMessage,
  GamePhase,
  NarratorAnnouncement,
  PendingSpecialChoice,
  PrivateCardSlot,
  RoomSettings,
  SimulationResult,
  SpecialEffectLog,
  ThreatCard,
  VoteRecord,
} from '@bunker/shared';
import type { GameDecks } from '../data/cardRegistry.js';

export interface ServerPlayer {
  id: string;
  token: string;
  socketId: string | null;
  name: string;
  isBot: boolean;
  persona?: BotPersona;
  isHost: boolean;
  connected: boolean;
  alive: boolean;
  eliminatedRound?: number;
  hasRevealedThisRound: boolean;
  readyToVote: boolean;
  introReady: boolean;
  hasVoted: boolean;
  voteWeight: number;
  hasImmunity: boolean;
  isSilenced: boolean;
  cards: PrivateCardSlot[];
  pendingSpecialChoice: PendingSpecialChoice | null;
}

export interface ServerRoom {
  roomCode: string;
  phase: GamePhase;
  settings: RoomSettings;
  round: number;
  phaseEndsAt: number | null;
  eliminateThisRound: number;
  turnOrder: string[];
  turnIndex: number;
  currentTurnPlayerId: string | null;
  tiedPlayerIds: string[];
  lastEliminatedIds: string[];
  votersAgainstEliminated: Record<string, string[]>;
  votes: Record<string, string>;
  lastVoteBreakdown: VoteRecord[];
  catastrophe: CatastropheCard | null;
  bunkerItems: BunkerItemCard[];
  threats: ThreatCard[];
  latestRoundItem: BunkerItemCard | null;
  latestRoundThreat: ThreatCard | null;
  decks: GameDecks;
  players: ServerPlayer[];
  specialLogs: SpecialEffectLog[];
  chat: ChatMessage[];
  simulation: SimulationResult | null;
  latestAnnouncement: NarratorAnnouncement | null;
  phaseTimer?: NodeJS.Timeout;
  botTimers: NodeJS.Timeout[];
  createdAt: number;
  lastActivityAt: number;
  revoteAttempt: number;
}
