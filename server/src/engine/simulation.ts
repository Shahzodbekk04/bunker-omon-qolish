import type {
  SimulationMetric,
  SimulationResult,
  SurvivalTag,
  ThreatResolutionDetail,
} from '@bunker/shared';
import type { ServerPlayer, ServerRoom } from './roomTypes.js';

function clamp(num: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(num)));
}

function collectPlayerTags(player: ServerPlayer): Map<SurvivalTag, number> {
  const counts = new Map<SurvivalTag, number>();
  for (const slot of player.cards) {
    if (slot.category === 'maxsus') continue;
    for (const tag of slot.card.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return counts;
}

export function runSurvivalSimulation(room: ServerRoom): SimulationResult {
  const survivors = room.players.filter((p) => p.alive);
  const catastrophe = room.catastrophe;

  const teamTagPower = new Map<SurvivalTag, number>();
  const playerContribution = new Map<string, number>();

  for (const p of survivors) {
    let score = 0;
    for (const slot of p.cards) {
      if (slot.category === 'maxsus') continue;
      score += slot.card.impactScore;
      for (const tag of slot.card.tags) {
        const weight = slot.category === 'kasb' ? 2 : 1;
        teamTagPower.set(tag, (teamTagPower.get(tag) ?? 0) + weight);
      }
    }
    playerContribution.set(p.id, score);
  }

  for (const item of room.bunkerItems) {
    for (const tag of item.tags) {
      teamTagPower.set(tag, (teamTagPower.get(tag) ?? 0) + 1.5);
    }
  }

  const tagScore = (tag: SurvivalTag) => teamTagPower.get(tag) ?? 0;

  // 1. Medical & Health
  const contagiousCount = tagScore('contagious');
  const hazardCount = tagScore('hazard');
  const medicalPower = tagScore('medical');
  const rawMedical =
    45 +
    medicalPower * 12 -
    contagiousCount * 14 -
    Math.max(0, hazardCount - 2) * 5;
  const medicalScore = clamp(rawMedical);

  // 2. Engineering & Energy
  const engPower = tagScore('engineering') + tagScore('energy') * 0.9;
  const sciencePower = tagScore('science');
  const engineeringScore = clamp(32 + engPower * 10 + sciencePower * 5);

  // 3. Food & Water
  const foodPower = tagScore('food');
  const waterPower = tagScore('water');
  const foodScore = clamp(30 + foodPower * 11 + waterPower * 10);

  // 4. Reproduction & Genetics
  let fertileMales = 0;
  let fertileFemales = 0;
  let avgAge = 0;
  let bioCount = 0;
  for (const p of survivors) {
    const bio = p.cards.find((c) => c.category === 'biologiya')?.card;
    if (bio) {
      bioCount++;
      avgAge += bio.age ?? 35;
      if (bio.fertile) {
        if (bio.gender === 'Erkak') fertileMales++;
        if (bio.gender === 'Ayol') fertileFemales++;
      }
    }
  }
  avgAge = bioCount > 0 ? avgAge / bioCount : 35;
  const hasViablePair = fertileMales >= 1 && fertileFemales >= 1;
  let rawRepro = hasViablePair
    ? 72 + Math.min(fertileMales, fertileFemales) * 10
    : fertileMales + fertileFemales > 0
      ? 36
      : 12;
  if (tagScore('reproduction') >= 3) rawRepro += 8;
  if (avgAge > 60) rawRepro -= 20;
  const reproductionScore = clamp(rawRepro);

  // 5. Morale & Order
  const moralePower = tagScore('morale') + tagScore('leadership') * 1.1;
  const defensePower = tagScore('defense');
  const moraleScore = clamp(
    42 + moralePower * 9 + defensePower * 5 - hazardCount * 4,
  );

  // 6. Threats Resolution
  const threatResolutions: ThreatResolutionDetail[] = [];
  let threatPenaltyTotal = 0;
  let resolvedThreatsCount = 0;

  for (const threat of room.threats) {
    if (threat.neutralized) {
      resolvedThreatsCount++;
      threatResolutions.push({
        threatId: threat.id,
        title: threat.title,
        resolved: true,
        reason: `${threat.neutralizedBy ?? 'Muhandis'} maxsus karta bilan zararsizlantirdi.`,
      });
      continue;
    }

    const matchedPower = threat.requiredTags.reduce(
      (acc, t) => acc + tagScore(t),
      0,
    );
    const resolved = matchedPower >= 2;
    if (resolved) {
      resolvedThreatsCount++;
      threatResolutions.push({
        threatId: threat.id,
        title: threat.title,
        resolved: true,
        reason: "Jamoa ko'nikmalari va bunker jihozlari yordamida bartaraf etildi.",
      });
    } else {
      threatPenaltyTotal += threat.penaltyScore;
      threatResolutions.push({
        threatId: threat.id,
        title: threat.title,
        resolved: false,
        reason: "Yetarli mutaxassis yoki uskuna bo'lmagani uchun bunkerga zarar yetkazdi.",
      });
    }
  }

  const threatsScore =
    room.threats.length === 0
      ? 85
      : clamp(
          92 -
            threatPenaltyTotal * 1.4 +
            resolvedThreatsCount * 6,
        );

  // Catastrophe alignment bonus
  let catastropheMatch = 0;
  if (catastrophe) {
    for (const needed of catastrophe.neededTags) {
      if (tagScore(needed) >= 2) catastropheMatch += 4;
      else if (tagScore(needed) >= 1) catastropheMatch += 2;
    }
  }

  const metrics: SimulationMetric[] = [
    {
      key: 'medical',
      label: "Tibbiyot va Sog'liq",
      score: medicalScore,
      note:
        medicalScore >= 70
          ? 'Tibbiy nazorat kuchli, epidemiyalar jilovlandi.'
          : contagiousCount > 0 && medicalPower < 2
            ? "Yuqumli kasalliklar va dori tanqisligi xavf tug'dirdi."
            : "Tibbiy tayyorgarlik o'rtacha darajada.",
    },
    {
      key: 'engineering',
      label: 'Texnika va Energiya',
      score: engineeringScore,
      note:
        engineeringScore >= 70
          ? 'Generatorlar, havo va tizimlar barqaror ishladi.'
          : 'Texnik nosozliklarni tuzatishda qo‘l mehnati yetishmadi.',
    },
    {
      key: 'food',
      label: 'Oziq-ovqat va Suv',
      score: foodScore,
      note:
        foodScore >= 70
          ? 'Bunkerda uzoq muddatli ozuqa va toza suv taʼminlandi.'
          : 'Ratsion keskin kamaydi, ocharchilik xavfi sezildi.',
    },
    {
      key: 'reproduction',
      label: 'Nasl davomiyligi',
      score: reproductionScore,
      note: hasViablePair
        ? "Yangi avlodni davom ettirish uchun sog'lom imkoniyat mavjud."
        : "Nasl qoldirish uchun jins va yosh muvozanati yetarli bo'lmadi.",
    },
    {
      key: 'morale',
      label: 'Ruhiy holat va Tartib',
      score: moraleScore,
      note:
        moraleScore >= 70
          ? 'Jamoa ahil, intizom va umid yuqori saqlandi.'
          : 'Bunkerdagi ziddiyatlar va tushkunlik jamoani charchatdi.',
    },
    {
      key: 'threats',
      label: 'Tahdidlarni yengish',
      score: threatsScore,
      note:
        room.threats.length === 0
          ? "Qo'shimcha tahdidlar kuzatilmadi."
          : `${resolvedThreatsCount}/${room.threats.length} tahdid muvaffaqiyatli bartaraf etildi.`,
    },
  ];

  const weightedAverage =
    medicalScore * 0.19 +
    engineeringScore * 0.19 +
    foodScore * 0.2 +
    reproductionScore * 0.13 +
    moraleScore * 0.12 +
    threatsScore * 0.17 +
    catastropheMatch * 0.5;

  const survivalRate = clamp(weightedAverage);
  const survived = survivalRate >= 58;

  const grade: SimulationResult['grade'] =
    survivalRate >= 88
      ? 'S'
      : survivalRate >= 74
        ? 'A'
        : survivalRate >= 58
          ? 'B'
          : survivalRate >= 40
            ? 'C'
            : 'F';

  // MVP detection
  let mvp = survivors[0];
  let bestScore = -999;
  for (const s of survivors) {
    const pScore = playerContribution.get(s.id) ?? 0;
    const tagCount = collectPlayerTags(s).size;
    const total = pScore + tagCount * 0.6;
    if (total > bestScore) {
      bestScore = total;
      mvp = s;
    }
  }

  const mvpProf =
    mvp?.cards.find((c) => c.category === 'kasb')?.card.title ?? 'Qahramon';
  const mvpReason = mvp
    ? `${mvpProf} sifatida jamoaning eng muhim muammolarini hal qilishda yetakchilik qildi.`
    : 'Jamoaviy harakat hal qiluvchi rol o‘ynadi.';

  const survivorNames = survivors.map((s) => {
    const prof = s.cards.find((c) => c.category === 'kasb')?.card.title ?? '';
    return `${s.name} (${prof})`;
  });

  const epilogueParagraphs: string[] = [];

  if (catastrophe) {
    epilogueParagraphs.push(
      `"${catastrophe.title}" boshlanganidan so'ng ${catastrophe.durationYears} yilga mo'ljallangan bunkeringizning og'ir temir eshiklari qulflandi. Ichkarida ${survivors.length} nafar tanlangan ishtirokchi qoldi: ${survivorNames.join(', ')}.`,
    );
  }

  // Middle narrative referencing real baggage/hobbies/items
  const highlights: string[] = [];
  for (const s of survivors.slice(0, 4)) {
    const bag = s.cards.find((c) => c.category === 'bagaj')?.card.title;
    const hob = s.cards.find((c) => c.category === 'xobbi')?.card.title;
    const hlth = s.cards.find((c) => c.category === 'sogliq')?.card.title;
    if (bag) {
      highlights.push(`${s.name} olib kirgan "${bag}"`);
    } else if (hob) {
      highlights.push(`${s.name} ning "${hob}" mahorati`);
    }
    if (hlth && hlth.toLowerCase().includes('soppa')) {
      // subtle detail
    }
  }

  const itemTitles = room.bunkerItems
    .slice(0, 3)
    .map((i) => `"${i.title}"`)
    .join(', ');

  if (survived) {
    epilogueParagraphs.push(
      `Birinchi oylar oson kechmadi, ayniqsa ${highlights.slice(0, 2).join(' va ') || 'jamoa birligi'} bunker hayotida unutilmas iz qoldirdi. Omborxonadan chiqqan ${itemTitles || 'zaxira jihozlar'} ham qo'l kelib, eng og'ir kunlarda ham umid so'nmadi.`,
    );
    if (hasViablePair) {
      epilogueParagraphs.push(
        `Yillar o'tib radiatsiya va xavf chekindi. Germetik shlyuz ochildi va siz quyosh nurini qayta ko'rdingiz! Jamoangiz nafaqat omon qoldi, balki sirtda yangi hayot va naslni davom ettirishga tayyor kuchli jamiyatga aylandi.`,
      );
    } else {
      epilogueParagraphs.push(
        `Nihoyat shlyuzlar ochildi va sizning jamoangiz sirtga tirik chiqdi! Garchi kelajakda aholini ko'paytirish oson bo'lmasa-da, aqlli qarorlaringiz tufayli bugungi sinovdan g'olib bo'lib o'tdingiz.`,
      );
    }
  } else {
    epilogueParagraphs.push(
      `Dastlab ${highlights.slice(0, 2).join(' va ') || 'bunker zaxiralari'} vaziyatni ushlab turgandek tuyuldi, biroq vaqt o'tishi bilan hal qilinmagan muammolar to'planib bordi.`,
    );
    const failedThreat = threatResolutions.find((t) => !t.resolved);
    epilogueParagraphs.push(
      failedThreat
        ? `"${failedThreat.title}" tufayli kelib chiqqan inqirozni yopishga mutaxassislar yetishmadi. Natijada bunker tizimlari izdan chiqdi va ekspeditsiya manzilga yetib bormadi... Keyingi safar nomzodlarni yanada sinchiklab tanlang!`
        : `Muhim sohalar — ayniqsa ${medicalScore < 55 ? 'tibbiyot' : engineeringScore < 55 ? 'texnika' : foodScore < 55 ? 'oziq-ovqat' : 'ruhiy barqarorlik'} bo'yicha bo'shliqlar halokatga olib keldi. Qiyomat sinovidan o'tish uchun jamoa balansiga ko'proq e'tibor bering!`,
    );
  }

  return {
    survived,
    survivalRate,
    grade,
    headline: survived
      ? 'BUNKERDA OMON QOLDINGIZ!'
      : 'BUNKER HALOKATGA UCHRADI...',
    mvpPlayerName: mvp?.name ?? '—',
    mvpReason,
    metrics,
    threatResolutions,
    epilogueParagraphs,
  };
}
