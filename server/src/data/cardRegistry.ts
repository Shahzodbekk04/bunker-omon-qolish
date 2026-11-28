import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import type {
  BunkerItemCard,
  CardCategory,
  CardItem,
  CatastropheCard,
  ThreatCard,
} from '@bunker/shared';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function loadJson<T>(relativePath: string): T {
  const fullPath = path.join(__dirname, 'cards', relativePath);
  const raw = fs.readFileSync(fullPath, 'utf-8');
  return JSON.parse(raw) as T;
}

export const CATASTROPHES: CatastropheCard[] = loadJson('catastrophes.json');
export const BUNKER_ITEMS: BunkerItemCard[] = loadJson('bunkerItems.json');
export const THREATS: ThreatCard[] = loadJson('threats.json');
export const PROFESSIONS: CardItem[] = loadJson('professions.json');
export const BIOLOGY_CARDS: CardItem[] = loadJson('biology.json');
export const HEALTH_CARDS: CardItem[] = loadJson('health.json');
export const HOBBY_CARDS: CardItem[] = loadJson('hobbies.json');
export const BAGGAGE_CARDS: CardItem[] = loadJson('baggage.json');
export const FACT_CARDS: CardItem[] = loadJson('facts.json');
export const SPECIAL_CARDS: CardItem[] = loadJson('specialConditions.json');

export const CATEGORY_POOLS: Record<CardCategory, CardItem[]> = {
  kasb: PROFESSIONS,
  biologiya: BIOLOGY_CARDS,
  sogliq: HEALTH_CARDS,
  xobbi: HOBBY_CARDS,
  bagaj: BAGGAGE_CARDS,
  fakt: FACT_CARDS,
  maxsus: SPECIAL_CARDS,
};

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = items.map((item) => structuredClone(item));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface GameDecks {
  catastrophes: CatastropheCard[];
  bunkerItems: BunkerItemCard[];
  threats: ThreatCard[];
  cardsByCategory: Record<CardCategory, CardItem[]>;
}

export function createGameDecks(): GameDecks {
  return {
    catastrophes: shuffle(CATASTROPHES),
    bunkerItems: shuffle(BUNKER_ITEMS),
    threats: shuffle(THREATS),
    cardsByCategory: {
      kasb: shuffle(PROFESSIONS),
      biologiya: shuffle(BIOLOGY_CARDS),
      sogliq: shuffle(HEALTH_CARDS),
      xobbi: shuffle(HOBBY_CARDS),
      bagaj: shuffle(BAGGAGE_CARDS),
      fakt: shuffle(FACT_CARDS),
      maxsus: shuffle(SPECIAL_CARDS),
    },
  };
}

export function drawFromDeck<T>(deck: T[], fallbackPool: readonly T[]): T {
  const drawn = deck.pop();
  if (drawn) return drawn;
  const fresh = shuffle(fallbackPool);
  return structuredClone(fresh[0]);
}
