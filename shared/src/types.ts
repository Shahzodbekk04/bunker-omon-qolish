export type CoreCardCategory =
  | 'kasb'
  | 'biologiya'
  | 'sogliq'
  | 'xobbi'
  | 'bagaj'
  | 'fakt';

export type CardCategory = CoreCardCategory | 'maxsus';

export type SurvivalTag =
  | 'medical'
  | 'engineering'
  | 'energy'
  | 'food'
  | 'water'
  | 'defense'
  | 'leadership'
  | 'morale'
  | 'science'
  | 'communication'
  | 'reproduction'
  | 'stealth'
  | 'hazard'
  | 'contagious';

export type SpecialEffectId =
  | 'swap_health_any'
  | 'shuffle_all_health'
  | 'swap_baggage_any'
  | 'cancel_vote_revote'
  | 'draw_two_facts'
  | 'revenge_transfer_health'
  | 'reroll_profession_any'
  | 'double_vote'
  | 'force_reveal_card'
  | 'immunity_shield'
  | 'cure_self_health'
  | 'steal_baggage_keep'
  | 'neutralize_threat'
  | 'swap_biology_any'
  | 'swap_hobby_any'
  | 'silence_voter';

export type SpecialUsageTiming =
  | 'any_active'
  | 'voting_or_last_words'
  | 'before_vote_end'
  | 'last_words_only'
  | 'round2_plus';

export type SpecialTargetMode =
  | 'none'
  | 'alive_player'
  | 'alive_other_player'
  | 'alive_with_revealed_health'
  | 'alive_with_revealed_biology'
  | 'alive_hidden_category'
  | 'voter_against_me'
  | 'draw_two_facts_choice';

export interface CardItem {
  id: string;
  category: CardCategory;
  title: string;
  description: string;
  impactScore: number; // -5..+5 balanced value
  tags: SurvivalTag[];
  age?: number;
  gender?: 'Erkak' | 'Ayol' | "Noma'lum";
  fertile?: boolean;
  specialEffectId?: SpecialEffectId;
  specialUsageTiming?: SpecialUsageTiming;
  specialRequiresTarget?: SpecialTargetMode;
}

export interface CatastropheCard {
  id: string;
  title: string;
  severity: string;
  description: string;
  survivalHint: string;
  durationYears: number;
  bunkerAreaSqm: number;
  bunkerCondition: string;
  neededTags: SurvivalTag[];
}

export interface BunkerItemCard {
  id: string;
  title: string;
  description: string;
  impactScore: number;
  tags: SurvivalTag[];
  isFunny?: boolean;
}

export interface ThreatCard {
  id: string;
  title: string;
  description: string;
  severity: 'past' | "o'rta" | 'yuqori' | 'kritik';
  requiredTags: SurvivalTag[];
  penaltyScore: number;
  neutralized?: boolean;
  neutralizedBy?: string;
  roundOpened?: number;
}

export type BotPersona =
  | 'strateg'
  | 'manipulyator'
  | 'hazilkash'
  | 'tanqidchi'
  | 'himoyachi';

export type BotDifficulty = 'easy' | 'medium' | 'hard';

export type GamePhase =
  | 'LOBBY'
  | 'INTRO'
  | 'ROUND_EVENT'
  | 'CARD_REVEAL'
  | 'DISCUSSION'
  | 'VOTING'
  | 'TIE_DEFENSE'
  | 'TIE_REVOTE'
  | 'ELIMINATION_LAST_WORDS'
  | 'FINAL_SIMULATION';

export interface RoomSettings {
  maxPlayers: number;
  bunkerCapacity: number;
  speechTimerSec: number;
  discussionTimerSec: number;
  votingTimerSec: number;
  botDifficulty: BotDifficulty;
  round1Voting: boolean;
  useGeminiBots: boolean;
}

export interface PublicCardSlot {
  category: CardCategory;
  revealed: boolean;
  revealedRound?: number;
  used?: boolean;
  card?: CardItem; // Undefined unless revealed === true (Anti-cheat!)
}

export interface PrivateCardSlot {
  category: CardCategory;
  revealed: boolean;
  revealedRound?: number;
  used?: boolean;
  card: CardItem;
}

export interface PublicPlayer {
  id: string;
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
  votesReceivedCount: number;
  cards: PublicCardSlot[];
}

export interface VoteRecord {
  voterId: string;
  voterName: string;
  targetId: string;
  targetName: string;
  weight: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  isBot: boolean;
  isSystem?: boolean;
  systemType?: 'info' | 'warning' | 'special' | 'elimination' | 'event';
  text: string;
  sticker?: string;
  timestamp: number;
}

export interface ReactionEvent {
  id: string;
  senderId: string;
  senderName: string;
  emoji: string;
  label: string;
  timestamp: number;
}

export interface PendingSpecialChoice {
  effectId: 'draw_two_facts';
  options: [CardItem, CardItem];
}

export interface SpecialActionRequest {
  targetPlayerId?: string;
  targetCategory?: CoreCardCategory;
  chosenKeepCardId?: string;
}

export interface SpecialEffectLog {
  id: string;
  actorId: string;
  actorName: string;
  cardTitle: string;
  summary: string;
  timestamp: number;
}

export interface ThreatResolutionDetail {
  threatId: string;
  title: string;
  resolved: boolean;
  reason: string;
}

export interface SimulationMetric {
  key: 'medical' | 'engineering' | 'food' | 'reproduction' | 'morale' | 'threats';
  label: string;
  score: number; // 0..100
  note: string;
}

export interface SimulationResult {
  survived: boolean;
  survivalRate: number; // 0..100
  grade: 'S' | 'A' | 'B' | 'C' | 'F';
  headline: string;
  mvpPlayerName: string;
  mvpReason: string;
  metrics: SimulationMetric[];
  threatResolutions: ThreatResolutionDetail[];
  epilogueParagraphs: string[];
}

export type NarratorVoice = 'sardor' | 'madina';

export interface NarratorAnnouncement {
  id: string;
  text: string;
  priority: 'normal' | 'high';
  /** When false, updates banner text silently without triggering TTS speech audio */
  speak?: boolean;
  category:
    | 'intro'
    | 'event'
    | 'turn'
    | 'reveal'
    | 'discussion'
    | 'voting'
    | 'tie'
    | 'special'
    | 'elimination'
    | 'final';
  timestamp: number;
}

export interface ClientGameState {
  roomCode: string;
  phase: GamePhase;
  settings: RoomSettings;
  round: number;
  phaseEndsAt: number | null;
  eliminateThisRound: number;
  currentTurnPlayerId: string | null;
  tiedPlayerIds: string[];
  lastEliminatedIds: string[];
  votersAgainstEliminated: Record<string, string[]>;
  catastrophe: CatastropheCard | null;
  bunkerItems: BunkerItemCard[];
  threats: ThreatCard[];
  latestRoundItem: BunkerItemCard | null;
  latestRoundThreat: ThreatCard | null;
  players: PublicPlayer[];
  selfId: string;
  selfCards: PrivateCardSlot[];
  selfVotedForId: string | null;
  pendingSpecialChoice: PendingSpecialChoice | null;
  lastVoteBreakdown: VoteRecord[];
  specialLogs: SpecialEffectLog[];
  chat: ChatMessage[];
  simulation: SimulationResult | null;
  latestAnnouncement: NarratorAnnouncement | null;
  geminiEnabledOnServer: boolean;
}

export interface RoomJoinedPayload {
  roomCode: string;
  playerId: string;
  playerToken: string;
}
