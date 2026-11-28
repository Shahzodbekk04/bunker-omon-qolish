import type {
  BotDifficulty,
  BotPersona,
  CardCategory,
  CoreCardCategory,
  GamePhase,
  RoomSettings,
} from './types.js';

export const CORE_CARD_CATEGORIES: CoreCardCategory[] = [
  'kasb',
  'biologiya',
  'sogliq',
  'xobbi',
  'bagaj',
  'fakt',
];

export const ALL_CARD_CATEGORIES: CardCategory[] = [
  ...CORE_CARD_CATEGORIES,
  'maxsus',
];

export const CATEGORY_META: Record<
  CardCategory,
  {
    label: string;
    shortLabel: string;
    colorClass: string;
    borderClass: string;
    bgClass: string;
    iconName: string;
  }
> = {
  kasb: {
    label: 'Kasb',
    shortLabel: 'Kasb',
    colorClass: 'text-amber-300',
    borderClass: 'border-amber-500/50',
    bgClass: 'bg-amber-950/40',
    iconName: 'Briefcase',
  },
  biologiya: {
    label: 'Biologiya',
    shortLabel: 'Bio',
    colorClass: 'text-cyan-300',
    borderClass: 'border-cyan-500/50',
    bgClass: 'bg-cyan-950/40',
    iconName: 'Dna',
  },
  sogliq: {
    label: "Sog'liq",
    shortLabel: "Sog'liq",
    colorClass: 'text-rose-300',
    borderClass: 'border-rose-500/50',
    bgClass: 'bg-rose-950/40',
    iconName: 'HeartPulse',
  },
  xobbi: {
    label: 'Xobbi',
    shortLabel: 'Xobbi',
    colorClass: 'text-emerald-300',
    borderClass: 'border-emerald-500/50',
    bgClass: 'bg-emerald-950/40',
    iconName: 'Compass',
  },
  bagaj: {
    label: 'Bagaj',
    shortLabel: 'Bagaj',
    colorClass: 'text-orange-300',
    borderClass: 'border-orange-500/50',
    bgClass: 'bg-orange-950/40',
    iconName: 'Backpack',
  },
  fakt: {
    label: 'Shaxsiy fakt',
    shortLabel: 'Fakt',
    colorClass: 'text-violet-300',
    borderClass: 'border-violet-500/50',
    bgClass: 'bg-violet-950/40',
    iconName: 'FileWarning',
  },
  maxsus: {
    label: 'Maxsus sharoit',
    shortLabel: 'Maxsus',
    colorClass: 'text-lime-300',
    borderClass: 'border-lime-400/70',
    bgClass: 'bg-lime-950/50',
    iconName: 'Zap',
  },
};

export const PHASE_LABELS: Record<GamePhase, string> = {
  LOBBY: 'Tayyorgarlik xonasi',
  INTRO: "Favqulodda e'lon",
  ROUND_EVENT: 'Bunker hodisasi',
  CARD_REVEAL: 'Karta ochish va nutq',
  DISCUSSION: 'Bahs-munozara',
  VOTING: 'Ovoz berish',
  TIE_DEFENSE: 'Oqlov nutqi (Teng ovoz)',
  TIE_REVOTE: 'Qayta ovoz berish',
  ELIMINATION_LAST_WORDS: "So'nggi so'z",
  FINAL_SIMULATION: 'Yakuniy simulyatsiya',
};

export const PERSONA_META: Record<
  BotPersona,
  { label: string; badge: string; description: string }
> = {
  strateg: {
    label: 'Mantiqiy strateg',
    badge: 'STRATEG',
    description: 'Faktlar, resurslar va omon qolish ehtimolini hisoblaydi.',
  },
  manipulyator: {
    label: 'Ayyor manipulyator',
    badge: 'AYYOR',
    description: "Shubha uyg'otadi, aybni boshqalarga ag'daradi.",
  },
  hazilkash: {
    label: 'Hazilkash optimist',
    badge: 'HAZIL',
    description: "O'zbekona yumor bilan hatto yomon kartani ham oqlaydi.",
  },
  tanqidchi: {
    label: 'Shubhakor tanqidchi',
    badge: 'TANQID',
    description: 'Har bir kasallik va zaiflikni darhol fosh qiladi.',
  },
  himoyachi: {
    label: 'Hissiyotli himoyachi',
    badge: 'HIMOYA',
    description: "Jamoaviylikni qadrlaydi va foydali o'yinchilarni qo'llaydi.",
  },
};

export const BOT_DIFFICULTY_LABELS: Record<BotDifficulty, string> = {
  easy: 'Oson',
  medium: "O'rta",
  hard: 'Qiyin (Kuchli AI)',
};

export const QUICK_REACTIONS = [
  { emoji: '🔥', label: 'Kuchli!' },
  { emoji: '🚨', label: 'Shubhali!' },
  { emoji: '🤡', label: 'Hazilmi?' },
  { emoji: '🩺', label: 'Tibbiyot kerak' },
  { emoji: '⚡', label: 'Qoyil!' },
  { emoji: '💀', label: 'Tamom...' },
  { emoji: '👏', label: 'Barakalla' },
  { emoji: '👀', label: 'Kuzatyapman' },
];

export const DEFAULT_ROOM_SETTINGS: RoomSettings = {
  maxPlayers: 8,
  bunkerCapacity: 4,
  speechTimerSec: 45,
  discussionTimerSec: 75,
  votingTimerSec: 40,
  botDifficulty: 'medium',
  round1Voting: true,
  useGeminiBots: false,
};
