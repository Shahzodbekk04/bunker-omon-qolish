import { randomUUID } from 'node:crypto';
import type {
  BunkerItemCard,
  CardItem,
  CatastropheCard,
  NarratorAnnouncement,
  SimulationResult,
  ThreatCard,
} from '@bunker/shared';
import { CATEGORY_META } from '@bunker/shared';

function buildAnnouncement(
  category: NarratorAnnouncement['category'],
  text: string,
  priority: NarratorAnnouncement['priority'] = 'normal',
  speak = true,
): NarratorAnnouncement {
  return {
    id: randomUUID(),
    category,
    text,
    priority,
    speak,
    timestamp: Date.now(),
  };
}

export function narrateIntro(
  catastrophe: CatastropheCard,
  playerCount: number,
  bunkerCapacity: number,
): NarratorAnnouncement {
  const text =
    `Favqulodda xabar! ${catastrophe.title}! ${catastrophe.durationYears} yillik bunkerga ` +
    `${playerCount} kishidan faqat ${bunkerCapacity} nafari sig'adi. 1-raundda kasbingizni oching!`;
  return buildAnnouncement('intro', text, 'high');
}

export function narrateRoundEvent(
  round: number,
  item: BunkerItemCard,
  threat: ThreatCard,
): NarratorAnnouncement {
  const text =
    `${round}-raund! Topildi: ${item.title}. Ammo yangi tahdid bor: ${threat.title}! Navbat bilan karta oching.`;
  return buildAnnouncement('event', text, 'high');
}

export function narrateTurnStart(
  playerName: string,
  round: number,
  speak = true,
): NarratorAnnouncement {
  const text =
    round === 1
      ? `${playerName}, sizning navbatingiz! Kasb kartangizni oching.`
      : `${playerName}, navbat sizga! Biror yopiq kartani oching.`;
  return buildAnnouncement('turn', text, 'normal', speak);
}

export function narrateCardRevealed(
  playerName: string,
  card: CardItem,
): NarratorAnnouncement {
  const catLabel = CATEGORY_META[card.category].label.toLowerCase();
  if (card.impactScore >= 4) {
    return buildAnnouncement(
      'reveal',
      `Qoyil! ${playerName} ${catLabel} ochdi: ${card.title} — juda kuchli karta!`,
      'normal',
    );
  }
  if (card.impactScore <= -3) {
    return buildAnnouncement(
      'reveal',
      `Voy! ${playerName} da ${catLabel} chiqdi: ${card.title}. Endi oqlanish qiyin!`,
      'normal',
    );
  }
  return buildAnnouncement(
    'reveal',
    `${playerName} ${catLabel} ochdi: ${card.title}.`,
    'normal',
  );
}

export function narrateDiscussion(
  eliminateCount: number,
  allCoreRevealed: boolean,
): NarratorAnnouncement {
  if (allCoreRevealed) {
    return buildAnnouncement(
      'discussion',
      `Barcha asosiy kartalar ochildi! Endi hal qiluvchi muhokama boshlandi!`,
      'high',
    );
  }
  if (eliminateCount === 0) {
    return buildAnnouncement(
      'discussion',
      `Tanishuv muhokama vaqti! 1-raundda hech kim haydalmaydi, ammo hammani kuzating.`,
      'high',
    );
  }
  return buildAnnouncement(
    'discussion',
    `Endi muhokama boshlandi! Bu raundda bunkerdan ${eliminateCount} kishi chiqariladi.`,
    'high',
  );
}

export function narrateVoting(
  eliminateCount: number,
  isRevote: boolean,
  tiedNames?: string,
): NarratorAnnouncement {
  if (isRevote) {
    return buildAnnouncement(
      'voting',
      `Qayta Ovoz berish! Faqat ${tiedNames ?? 'teng qolgan nomzodlar'} orasidan tanlang.`,
      'high',
    );
  }
  return buildAnnouncement(
    'voting',
    `Ovoz berish boshlandi! Bunkerdan ketadigan ${eliminateCount} nafar nomzodga ovoz bering.`,
    'high',
  );
}

export function narrateTieDefense(tiedNames: string): NarratorAnnouncement {
  return buildAnnouncement(
    'tie',
    `Ovozlar teng keldi! ${tiedNames} hozir o'zini oqlaydi, so'ng qayta ovoz beriladi.`,
    'high',
  );
}

export function narrateSpecialCard(
  actorName: string,
  cardTitle: string,
): NarratorAnnouncement {
  return buildAnnouncement(
    'special',
    `Diqqat! ${actorName} maxsus karta ishlatdi: ${cardTitle}!`,
    'high',
  );
}

export function narrateElimination(
  eliminatedNames: string,
): NarratorAnnouncement {
  return buildAnnouncement(
    'elimination',
    `Shlyuz ochildi! ${eliminatedNames} bunkerdan chetlashtirildi. So'nggi so'z!`,
    'high',
  );
}

export function narrateFinalSimulation(
  sim: SimulationResult,
): NarratorAnnouncement {
  if (sim.survived) {
    return buildAnnouncement(
      'final',
      `Tabriklaymiz! Jamoa ${sim.survivalRate} foiz natija bilan omon qoldi! Qahramon — ${sim.mvpPlayerName}.`,
      'high',
    );
  }
  return buildAnnouncement(
    'final',
    `Afsuski, bunker sinovidan o'tib bo'lmadi. Natija ${sim.survivalRate} foiz. Keyingi safar kuchliroq jamoa yig'ing!`,
    'high',
  );
}
