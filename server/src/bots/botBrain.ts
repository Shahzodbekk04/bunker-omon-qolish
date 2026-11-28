import type {
  BotPersona,
  CardItem,
  CoreCardCategory,
  SpecialActionRequest,
  SurvivalTag,
} from '@bunker/shared';
import type { ServerPlayer, ServerRoom } from '../engine/roomTypes.js';

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function getRevealedTagCounts(room: ServerRoom): Map<SurvivalTag, number> {
  const counts = new Map<SurvivalTag, number>();
  for (const p of room.players) {
    if (!p.alive) continue;
    for (const slot of p.cards) {
      if (!slot.revealed || slot.category === 'maxsus') continue;
      for (const tag of slot.card.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
  }
  return counts;
}

export function scoreCardInContext(
  card: CardItem,
  room: ServerRoom,
  owner: ServerPlayer,
): number {
  let score = card.impactScore * 2.2;

  const needed = room.catastrophe?.neededTags ?? [];
  for (const tag of card.tags) {
    if (needed.includes(tag)) score += 2.5;
  }

  const activeThreats = room.threats.filter((t) => !t.neutralized);
  for (const thr of activeThreats) {
    for (const tag of card.tags) {
      if (thr.requiredTags.includes(tag)) {
        score += 3.5;
      }
    }
  }

  // Duplicate profession penalty
  if (card.category === 'kasb') {
    const dup = room.players.some(
      (p) =>
        p.id !== owner.id &&
        p.alive &&
        p.cards.some(
          (c) =>
            c.category === 'kasb' &&
            c.revealed &&
            c.card.id === card.id,
        ),
    );
    if (dup) score -= 4;
  }

  // Extra penalty for contagious diseases
  if (card.tags.includes('contagious')) score -= 4;
  if (card.tags.includes('hazard')) score -= 2.5;

  return score;
}

export function chooseCardToReveal(
  room: ServerRoom,
  bot: ServerPlayer,
): CoreCardCategory {
  if (room.round === 1) {
    const kasbSlot = bot.cards.find(
      (c) => c.category === 'kasb' && !c.revealed,
    );
    if (kasbSlot) return 'kasb';
  }

  const hiddenCore = bot.cards.filter(
    (c) => c.category !== 'maxsus' && !c.revealed,
  );
  if (hiddenCore.length === 0) return 'kasb';

  const difficulty = room.settings.botDifficulty;
  const scored = hiddenCore.map((slot) => ({
    category: slot.category as CoreCardCategory,
    score: scoreCardInContext(slot.card, room, bot),
  }));

  scored.sort((a, b) => b.score - a.score);

  if (difficulty === 'easy' && scored.length > 1 && Math.random() < 0.4) {
    return pickRandom(scored).category;
  }

  // Medium/Hard: reveal best positive/counter card first, save worst negatives for later
  return scored[0].category;
}

export function generateRevealSpeech(
  room: ServerRoom,
  bot: ServerPlayer,
  card: CardItem,
): string {
  const persona: BotPersona = bot.persona ?? 'strateg';
  const contextScore = scoreCardInContext(card, room, bot);
  const catastropheTitle = room.catastrophe?.title ?? 'ofat';
  const latestThreat = room.threats[room.threats.length - 1];
  const threatMatches =
    latestThreat &&
    !latestThreat.neutralized &&
    card.tags.some((t) => latestThreat.requiredTags.includes(t));
  const catastropheMatches =
    room.catastrophe?.neededTags.some((t) => card.tags.includes(t)) ?? false;

  if (threatMatches && latestThreat) {
    const lines: Record<BotPersona, string[]> = {
      strateg: [
        `"${card.title}" — aynan hozirgi "${latestThreat.title}" tahdidini yopish uchun zarur! Meni chiqarish mantiqsizlik bo'ladi.`,
        `Hozirgi tahdidni qarang: "${latestThreat.title}". Menda esa "${card.title}" bor, bunkerni qutqara olaman.`,
      ],
      manipulyator: [
        `Ko'rdingizmi? "${latestThreat.title}" chiqqan paytda menda "${card.title}" bor ekan. Endi foydasizlarni ko'raylikchi!`,
        `Meni ushlab qolsangiz "${latestThreat.title}" hal bo'ladi. Aks holda o'zingizga jabr qilasiz.`,
      ],
      hazilkash: [
        `"${latestThreat.title}" muammomi? Xavotir olmanglar, "${card.title}" bilan buni choy ichguncha hal qilaman!`,
        `Qarang-a, bunkerga kirishdan oldin xuddi bilganimdek "${card.title}" ni olib kelibman!`,
      ],
      tanqidchi: [
        `Aniq fakt: "${latestThreat.title}" ni yopish uchun "${card.title}" kerak. Boshqalar nima foyda keltiryapti o'zi?`,
        `"${card.title}" menda bor. Tahdid oldida quruq gap emas, real foyda kerak!`,
      ],
      himoyachi: [
        `Jamoa uchun qo'limdan kelganini qilaman! "${card.title}" bilan "${latestThreat.title}" dan birga chiqib ketamiz.`,
        `Menimcha "${card.title}" hammamizni saqlab qolishga yordam beradi, menga ishoninglar.`,
      ],
    };
    return pickRandom(lines[persona]);
  }

  if (contextScore >= 4) {
    const strongLines: Record<BotPersona, string[]> = {
      strateg: [
        `"${card.title}" — bu "${catastropheTitle}" sharoitida eng muhim ustunliklardan biri. Strategik jihatdan bunkerga kerakman.`,
        `Statistika bo'yicha "${card.title}" omon qolish foizini keskin oshiradi. Qolgan kartalarim ham jamoaga foyda beradi.`,
      ],
      manipulyator: [
        `Mana sizga haqiqiy kadr: "${card.title}"! Meni chiqarsangiz, o'zingiz qorong'ida qolasizlar!`,
        `"${card.title}" sizlarga suv bilan havodek kerak. Yaxshisi boshqalarning zaif tomonlarini tekshiringlar.`,
      ],
      hazilkash: [
        `Eshitib qo'yinglar: "${card.title}"! Bunkerda men bo'lmasam zerikib ham, qiynalib ham qolasizlar!`,
        `"${card.title}" bilan "${catastropheTitle}" menga cho't emas, bemalol dam olaveringlar!`,
      ],
      tanqidchi: [
        `"${card.title}" — bu real foyda, hazil emas. Endi ko'ramiz, kimda bundan yaxshiroq karta bor ekan?`,
        `Mening kartam aniq: "${card.title}". Shunchaki o'tiradiganlar emas, ishlaydiganlar qolishi kerak.`,
      ],
      himoyachi: [
        `"${card.title}" — barchamizning omon qolishimiz uchun katta yordam! Jamoadoshlarimni tashlab ketmayman.`,
        `Xursandman, menda "${card.title}" chiqdi. Birgalikda bu ofatdan albatta chiqamiz!`,
      ],
    };
    return pickRandom(strongLines[persona]);
  }

  if (contextScore <= -2) {
    const defenseLines: Record<BotPersona, string[]> = {
      strateg: [
        `Tan olaman, "${card.title}" ideal emas. Lekin birgina kartaga qarab hukm chiqarmang — boshqa ko'nikmalarim buni qoplaydi.`,
        `"${card.title}" kamchilikdek ko'rinsa-da, jamoaviy balansda mening o'rnim baribir bor.`,
      ],
      manipulyator: [
        `Xo'sh, "${card.title}" chiqibdi — nima qilibdi? Qolganlarni ko'raylik, balki ularning yashirgan kartasi bundan ham battardir!`,
        `Buni muhokama qilib vaqt yo'qotmang, bunkerdagi haqiqiy xavf menda emas, jim o'tirganlarda!`,
      ],
      hazilkash: [
        `Ha, "${card.title}" chiqdi, kulaveringlar! Lekin bunkerga ham bitta xalq qahramoni kerak-ku, to'g'rimi?`,
        `"${card.title}" bo'lsa ham kayfiyatim zo'r! Palovni esa baribir zo'r damlayman, chiqarmanglar!`,
      ],
      tanqidchi: [
        `Ochiq aytaman: "${card.title}". Lekin men kamchiligimni yashirmadim, kimdir esa haligacha xavfli kartasini berkitib o'tiribdi!`,
        `"${card.title}" menga yoqmayapti, lekin boshqa kartalarim bilan o'zimni oqlayman.`,
      ],
      himoyachi: [
        `Iltimos, "${card.title}" uchun darrov menga qarshi ovoz bermanglar... Men jamoaga zarar yetkazmayman!`,
        `Ha, "${card.title}" og'ir karta, lekin bir-birimizni tashlab qo'ymasligimiz kerak.`,
      ],
    };
    return pickRandom(defenseLines[persona]);
  }

  const neutralLines: Record<BotPersona, string[]> = {
    strateg: [
      `"${card.title}" ${catastropheMatches ? 'joriy ofatga ham mos keladi' : "muvozanatli ko'rsatkich"}. Asosiy qarorni barcha kartalar ochilgach qilaylik.`,
      `Bu karta — "${card.title}". Zarar keltirmaydi va kerakli paytda foydasi tegadi.`,
    ],
    manipulyator: [
      `Menda "${card.title}". Yomon emas, to'g'rimi? Endi keling, kimga ishonib bo'lmasligini gaplashaylik.`,
      `"${card.title}" bilan men xavfsiz tanlovman. Kimdir esa juda shubhali ko'rinyapti...`,
    ],
    hazilkash: [
      `Mana, "${card.title}"! Bunker uchun yomon varianti emas, har holda qo'limizdan ish keladi!`,
      `"${card.title}" chiqdi. Xullas, bunkerga mos odamman, choyni damlayveringlar!`,
    ],
    tanqidchi: [
      `Mening kartam: "${card.title}". Kamtarona, lekin hech kimga yuk bo'lmayman.`,
      `"${card.title}" — normal holat. Muhimi yuqumli kasallik yoki zararli fakt emas.`,
    ],
    himoyachi: [
      `Menda "${card.title}". Jamoamiz uchun bor kuchim bilan harakat qilaman.`,
      `"${card.title}" chiqdi. O'ylaymanki, ahil bo'lsak barchamizga foydam tegadi.`,
    ],
  };
  return pickRandom(neutralLines[persona]);
}

function getBestRevealedCard(room: ServerRoom, player: ServerPlayer): CardItem | null {
  let best: CardItem | null = null;
  let bestScore = -999;
  for (const slot of player.cards) {
    if (!slot.revealed || slot.category === 'maxsus') continue;
    const sc = scoreCardInContext(slot.card, room, player);
    if (sc > bestScore) {
      bestScore = sc;
      best = slot.card;
    }
  }
  return best;
}

function getWorstRevealedCard(
  room: ServerRoom,
  player: ServerPlayer,
): { card: CardItem; score: number } | null {
  let worst: { card: CardItem; score: number } | null = null;
  for (const slot of player.cards) {
    if (!slot.revealed || slot.category === 'maxsus') continue;
    const sc = scoreCardInContext(slot.card, room, player);
    if (!worst || sc < worst.score) {
      worst = { card: slot.card, score: sc };
    }
  }
  return worst;
}

export function generateDebateMessage(
  room: ServerRoom,
  bot: ServerPlayer,
): string | null {
  const persona: BotPersona = bot.persona ?? 'strateg';
  const others = room.players.filter((p) => p.alive && p.id !== bot.id);
  if (others.length === 0) return null;

  // Check duplicate professions
  const profMap = new Map<string, ServerPlayer[]>();
  for (const p of room.players) {
    if (!p.alive) continue;
    const prof = p.cards.find((c) => c.category === 'kasb' && c.revealed);
    if (prof) {
      const list = profMap.get(prof.card.id) ?? [];
      list.push(p);
      profMap.set(prof.card.id, list);
    }
  }
  for (const [, list] of profMap) {
    if (list.length >= 2) {
      const target = list.find((p) => p.id !== bot.id) ?? list[0];
      const profName =
        target.cards.find((c) => c.category === 'kasb')?.card.title ?? 'kasb';
      return `${list.map((x) => x.name).join(' va ')} — ikkita "${profName}" bunkerga nimaga kerak? Bittasini chiqarishimiz mantiqli!`;
    }
  }

  // Find player with worst revealed card
  let worstTarget: ServerPlayer | null = null;
  let worstCardTitle = '';
  let worstScore = 999;

  for (const p of others) {
    const worst = getWorstRevealedCard(room, p);
    if (worst && worst.score < worstScore) {
      worstScore = worst.score;
      worstTarget = p;
      worstCardTitle = worst.card.title;
    }
  }

  if (worstTarget && worstScore <= -2) {
    const attackLines: Record<BotPersona, string[]> = {
      strateg: [
        `Tahlil qilsak, ${worstTarget.name} ning "${worstCardTitle}" kartasi jamoa uchun jiddiy xavf tug'dirmoqda.`,
        `${worstTarget.name} da "${worstCardTitle}" bor ekan — omon qolish foizimizni tushirib yuboryapti.`,
      ],
      manipulyator: [
        `Hammangiz ${worstTarget.name} ga qarang! "${worstCardTitle}" bilan bunkerga kirsa nima bo'lishini o'yladingizmi?`,
        `Menimcha, bu raundda eng aniq nomzod — ${worstTarget.name}. "${worstCardTitle}" ni kechirib bo'lmaydi.`,
      ],
      hazilkash: [
        `${worstTarget.name}, xafa bo'lmang-u, "${worstCardTitle}" bilan sizni bunkerga olib kirsak ertaga o'zimiz tashqariga qochamiz!`,
        `Uzr, ${worstTarget.name}, lekin "${worstCardTitle}" menga juda xavfli tuyulyapti!`,
      ],
      tanqidchi: [
        `Nega hamma jim?! ${worstTarget.name} da "${worstCardTitle}" turibdi-ku! Bunday tavakkal qila olmaymiz!`,
        `${worstTarget.name} ning "${worstCardTitle}" kartasi birinchi nomzodlikka yetarli dalil.`,
      ],
      himoyachi: [
        `Qaror qiyin, lekin jamoa xavfsizligi uchun ${worstTarget.name} dagi "${worstCardTitle}" meni juda xavotirga solyapti.`,
        `${worstTarget.name} yaxshi inson, ammo "${worstCardTitle}" tufayli xavf ostida qolishimiz mumkin.`,
      ],
    };
    return pickRandom(attackLines[persona]);
  }

  // Comment on active threat
  const latestThreat = [...room.threats].reverse().find((t) => !t.neutralized);
  if (latestThreat) {
    return `"${latestThreat.title}" tahdidini unutmang! Shunga foydasi tegmaydigan odamlarni filtrlab chiqarishimiz kerak.`;
  }

  return pickRandom([
    `Hozircha hammamiz yaxshi gapiryapmiz, lekin yopiq kartalarda hali ko'p syurpriz bor.`,
    `Kimdir juda kam gapiryapti... Ovoz berishda shoshilmay, foydali kasblarni saqlab qolaylik.`,
    `Bunker sig'imi cheklangan, his-tuyg'uga emas, foydaga qarab ovoz beraylik!`,
  ]);
}

export interface DebateTurnResult {
  text: string;
  targetPlayerId?: string;
}

export function generateHeatedDebateTurn(
  room: ServerRoom,
  bot: ServerPlayer,
  waveIndex: number,
): DebateTurnResult | null {
  const persona: BotPersona = bot.persona ?? 'strateg';
  const others = room.players.filter((p) => p.alive && p.id !== bot.id);
  if (others.length === 0) return null;

  const recentNonSys = room.chat.filter((m) => !m.isSystem).slice(-5);
  const recentTexts = new Set(recentNonSys.map((m) => m.text));

  // 1. If recently accused/mentioned in chat, defend yourself & strike back!
  const accuserMsg = [...recentNonSys]
    .reverse()
    .find(
      (m) =>
        m.senderId !== bot.id &&
        m.text.toLowerCase().includes(bot.name.toLowerCase()),
    );
  if (accuserMsg) {
    const accuser = room.players.find((p) => p.id === accuserMsg.senderId);
    const myBest = getBestRevealedCard(room, bot);
    const accuserWorst = accuser ? getWorstRevealedCard(room, accuser) : null;
    if (accuser) {
      const counterLines: Record<BotPersona, string[]> = {
        strateg: [
          `@${accuser.name}, menga yopishishdan oldin faktlarga qarang: menda "${myBest?.title ?? 'foydali karta'}" bor!${accuserWorst && accuserWorst.score <= 0 ? ` Sizdagi "${accuserWorst.card.title}" esa bunkerga yuk!` : ''}`,
          `@${accuser.name}, meni chiqarish mantiqsiz!${accuserWorst ? ` Sizning "${accuserWorst.card.title}" kartangiz ko'proq shubhali.` : ''}`,
        ],
        manipulyator: [
          `@${accuser.name}, e'tiborni o'zingizdan chalg'itmoqchimisiz? Hammangiz ko'ring — ${accuser.name} bekorga shovqin ko'taryapti!`,
          `@${accuser.name}, agar menga qarshi ovoz bersangiz, ertaga o'zingiz keyingi nishon bo'lasiz!`,
        ],
        hazilkash: [
          `@${accuser.name}, voy-bo'y, muncha qattiq oldingiz! Menda "${myBest?.title ?? 'yaxshi niyat'}" bor-ku, hazilni ham tushunmaysizmi?`,
          `@${accuser.name}, meni bunkerdan haydasangiz, choyni o'zingiz damlaysizmi? Yaxshisi boshqani ko'raylik!`,
        ],
        tanqidchi: [
          `@${accuser.name}, quruq ayblov tashlamang! Menda "${myBest?.title ?? 'aniq foyda'}" bor, siz-chi — jamoaga nima beryapsiz?!`,
          `@${accuser.name}, aybni menga ag'darib o'zingizni oqlay olmaysiz!`,
        ],
        himoyachi: [
          `@${accuser.name}, iltimos, meni to'g'ri tushuning — men bunkerga zarar keltirmayman, "${myBest?.title ?? 'bor kuchim'}" bilan yordam beraman!`,
          `@${accuser.name}, nega birdan menga qarshi chiqdingiz? Hali birga omon qolishimiz kerak-ku!`,
        ],
      };
      const candidate = pickRandom(counterLines[persona]);
      if (!recentTexts.has(candidate)) {
        return { text: candidate, targetPlayerId: accuser.id };
      }
    }
  }

  // 2. Choose top elimination target & strong ally to compare or attack
  const topTargetId = chooseVoteTarget(
    room,
    bot,
    others.map((o) => o.id),
  );
  const target = others.find((o) => o.id === topTargetId) ?? pickRandom(others);
  const targetWorst = getWorstRevealedCard(room, target);
  const targetProf = target.cards.find((c) => c.category === 'kasb' && c.revealed);

  // Praise / protect vital ally occasionally
  if (waveIndex % 3 === 2) {
    const vitalAlly = others.find(
      (o) =>
        o.id !== target.id &&
        o.cards.some(
          (c) =>
            c.revealed &&
            c.category !== 'maxsus' &&
            c.card.impactScore >= 4,
        ),
    );
    if (vitalAlly) {
      const allyBest = getBestRevealedCard(room, vitalAlly);
      const allyLine = pickRandom([
        `@${vitalAlly.name} ning "${allyBest?.title}" kartasi bizga suv bilan havodek kerak — unga tegmaylik!`,
        `Fikrimcha, ${vitalAlly.name} bunkerga albatta kirishi shart ("${allyBest?.title}"), asosiy e'tiborni ${target.name} ga qarataylik.`,
      ]);
      if (!recentTexts.has(allyLine)) {
        return { text: allyLine, targetPlayerId: vitalAlly.id };
      }
    }
  }

  // Side-by-side heated accusation on target
  const allCoreRevealed = room.players
    .filter((p) => p.alive)
    .every((p) => p.cards.every((c) => c.category === 'maxsus' || c.revealed));

  const targetWeakLabel =
    targetWorst && targetWorst.score <= 1
      ? `"${targetWorst.card.title}"`
      : targetProf?.card.title
        ? `"${targetProf.card.title}"`
        : 'ochilgan kartalari';

  const heatedOptions: Record<BotPersona, string[]> = {
    strateg: [
      allCoreRevealed
        ? `Hamma kartalar ochildi! Hisob-kitob bo'yicha ${target.name} (${targetWeakLabel}) jamoa reytingini pastga tortyapti.`
        : `${target.name} bo'yicha aniq xulosa: ${targetWeakLabel} hozirgi ofat sharoitida bizga yetarli foyda bermaydi.`,
      `Men ovozimni ${target.name} ga berish tarafdoriman. Agar qarshi fikr bo'lsa, dalil keltiringlar!`,
    ],
    manipulyator: [
      `Quloq solinglar: agar hozir ${target.name} ni chiqarmasak, keyingi raundda hammamiz afsuslanamiz!`,
      `${target.name} ning ${targetWeakLabel} ni ko'rib ham indamay o'tirasizlarmi? Kim uning tarafini olyapti o'zi?!`,
    ],
    hazilkash: [
      `${target.name}, do'stim, ${targetWeakLabel} bilan bunkerga kirsangiz eshikdan kirishimiz bilan qiyomat qayta boshlanadi-ku!`,
      `Hazil-huzul o'z yo'liga, lekin ${target.name} ning ${targetWeakLabel} masalasi jiddiy — men shubhadaman.`,
    ],
    tanqidchi: [
      `Ochiq gap: ${target.name} da ${targetWeakLabel} bor ekan, nimaga yana o'ylab o'tiribmiz?! Aniq nomzod shu!`,
      `${target.name}, o'zingizni oqlashga urinib ko'ringchi — ${targetWeakLabel} bilan bunkerga qanday foyda berasiz?`,
    ],
    himoyachi: [
      `Menga yoqmayapti, lekin bunkerdagi joy cheklangan — ${target.name} (${targetWeakLabel}) ni chiqarishga majburmiz shekilli.`,
      `Do'stlar, janjallashmaylik, lekin ${target.name} ning ${targetWeakLabel} hammamiz uchun xavfli ko'rinyapti.`,
    ],
  };

  const chosen = pickRandom(heatedOptions[persona]);
  if (!recentTexts.has(chosen)) {
    return { text: chosen, targetPlayerId: target.id };
  }

  const fallback = generateDebateMessage(room, bot);
  return fallback ? { text: fallback } : null;
}

export function generateBotReplyToMessage(
  room: ServerRoom,
  bot: ServerPlayer,
  sender: ServerPlayer,
  messageText: string,
): string {
  const persona: BotPersona = bot.persona ?? 'strateg';
  const lower = messageText.toLowerCase();
  const others = room.players.filter((p) => p.alive && p.id !== bot.id);
  const myBest = getBestRevealedCard(room, bot);
  const myWorst = getWorstRevealedCard(room, bot);
  const topTargetId = chooseVoteTarget(
    room,
    bot,
    others.map((o) => o.id),
  );
  const topTarget = others.find((o) => o.id === topTargetId);
  const topWorst = topTarget ? getWorstRevealedCard(room, topTarget) : null;

  // Directly addressed this bot by name
  if (lower.includes(bot.name.toLowerCase())) {
    const senderWorst = getWorstRevealedCard(room, sender);
    const directLines: Record<BotPersona, string[]> = {
      strateg: [
        `@${sender.name}, meni tekshiryapsizmi? Menda "${myBest?.title ?? 'foydali karta'}" bor. Undan ko'ra ${topTarget?.name ?? 'boshqalar'} ni tahlil qilaylik!`,
        `@${sender.name}, xulosa qilishga shoshilmang${myWorst && myWorst.score < 0 ? ` — "${myWorst.card.title}" ni jamoa bilan yopish mumkin` : ''}.`,
      ],
      manipulyator: [
        `@${sender.name}, menga hujum qilib o'zingizning ${senderWorst ? `"${senderWorst.card.title}"` : 'yopiq kartangiz'} ni yashirmoqchimisiz?!`,
        `@${sender.name}, bu gapni eslab qolaman! Ovoz berishda kim kuchliroq ekanini ko'ramiz.`,
      ],
      hazilkash: [
        `@${sender.name}, voy, meni tinch qo'ying, bunkerga bitta optimist ham kerak-ku! "${myBest?.title ?? 'Mehnatim'}" halol!`,
        `@${sender.name}, men bilan hazillashmang, hali "${myBest?.title ?? 'yaxshi kunlar'}" oldinda!`,
      ],
      tanqidchi: [
        `@${sender.name}, menga qaragandan ko'ra ${topTarget?.name ?? 'zaif nomzodlar'} ga qarang! Men o'zimni allaqachon isbotladim.`,
        `@${sender.name}, dalilsiz ayblamang — "${myBest?.title ?? 'kartalarim'}" bunkerga kerak!`,
      ],
      himoyachi: [
        `@${sender.name}, men sizga dushman emasman! Iltimos, menga ishoning — bunkerga sodiqman.`,
        `@${sender.name}, bir-birimizni qo'llash o'rniga nega menga qarshi chiqyapsiz?`,
      ],
    };
    return pickRandom(directLines[persona]);
  }

  // Topic: asking who to vote out / who is useless
  if (
    lower.includes('kim') ||
    lower.includes('ovoz') ||
    lower.includes('foydasiz') ||
    lower.includes('chiqar') ||
    lower.includes('hayda') ||
    lower.includes('?')
  ) {
    if (topTarget) {
      return `@${sender.name}, ochiq aytsam, hozir eng zaif nomzod — ${topTarget.name}${topWorst ? ` ("${topWorst.card.title}" tufayli)` : ''}. Men shunga ovoz beraman!`;
    }
  }

  // Topic: health / doctors / disease
  if (
    lower.includes('kasal') ||
    lower.includes('shifokor') ||
    lower.includes("sog'liq") ||
    lower.includes('dori') ||
    lower.includes('virus')
  ) {
    const sickPlayer = others.find((o) =>
      o.cards.some(
        (c) => c.revealed && c.category === 'sogliq' && c.card.impactScore <= -2,
      ),
    );
    if (sickPlayer) {
      const sickTitle = sickPlayer.cards.find((c) => c.category === 'sogliq')?.card.title;
      return `@${sender.name}, to'g'ri gap! Ayniqsa ${sickPlayer.name} dagi "${sickTitle}" jamoa uchun juda xavfli!`;
    }
    return `@${sender.name}, ha, tibbiyot va sog'liq masalasida ko'z yumib bo'lmaydi!`;
  }

  // Topic: threat / catastrophe / engineering / food
  if (
    lower.includes('tahdid') ||
    lower.includes('ofat') ||
    lower.includes('ovqat') ||
    lower.includes('suv') ||
    lower.includes('elektr')
  ) {
    const latestThreat = [...room.threats].reverse().find((t) => !t.neutralized);
    if (latestThreat) {
      return `@${sender.name}, aynan "${latestThreat.title}" ni yopish uchun foydali mutaxassislarni saqlab qolishimiz kerak!`;
    }
  }

  // General lively conversational banter
  const banter: Record<BotPersona, string[]> = {
    strateg: [
      `@${sender.name}, fikringiz o'rinli. Lekin har bir nomzodni ofat shartlari bilan solishtirib ko'raylik.`,
      `@${sender.name}, shoshilmasdan ${topTarget?.name ?? 'nomzodlar'} ning barcha ochilgan kartalarini tahlil qilaylik.`,
    ],
    manipulyator: [
      `@${sender.name}, sizning fikringiz menga yoqdi — lekin hamma ham o'zini ko'rsatganidek yaxshi emas!`,
      `@${sender.name}, keling kelishamiz: bu raundda foydasizlarni birgalikda chiqaramiz.`,
    ],
    hazilkash: [
      `@${sender.name}, gap yo'q! Bunkerda choy damlab o'tirib hammasini hal qilamiz, faqat noto'g'ri odamni olib kirmasak bo'ldi!`,
      `@${sender.name}, mana buni haqiqiy bahs desa bo'ladi!`,
    ],
    tanqidchi: [
      `@${sender.name}, gaplaringizda jon bor, lekin ${topTarget?.name ?? 'ba\'zilar'} haligacha o'zini oqlay olmadi!`,
      `@${sender.name}, fakt bilan gaplashaylik — kimda nima bor, hammasi ochiq ko'rinib turibdi.`,
    ],
    himoyachi: [
      `@${sender.name}, ha, birgalikda o'ylab adolatli qaror chiqarishimiz kerak.`,
      `@${sender.name}, men ham sizning fikringizga qo'shilaman — jamoani asrash birinchi o'rinda!`,
    ],
  };
  return pickRandom(banter[persona]);
}

export function generateTieDefenseSpeech(
  room: ServerRoom,
  bot: ServerPlayer,
): string {
  const persona: BotPersona = bot.persona ?? 'strateg';
  const lines: Record<BotPersona, string[]> = {
    strateg: [
      `Meni chiqarish strategik xato bo'ladi! Keyingi raundlarda ochiladigan kartalarim jamoaga albatta kerak bo'ladi.`,
    ],
    manipulyator: [
      `Ovozlar teng bo'ldimi? O'ylab ko'ring: raqibim hozir foydasi tegmaydigan narsalarni yashirib o'tiribdi, menga imkon bering!`,
    ],
    hazilkash: [
      `Do'stlar, meni chiqarsanglar bunkerda kim kuldiradi? Xo'p, boshqa nomzodga ovoz beringlar, men hali kerak bo'laman!`,
    ],
    tanqidchi: [
      `Men halol o'ynadim! Meni emas, shubhali va passiv o'tirganlarni chiqarish kerak!`,
    ],
    himoyachi: [
      `Iltimos, menga yana bir imkoniyat beringlar! Jamoadan ayrilishni xohlamayman, oxirigacha yordam beraman.`,
    ],
  };
  return pickRandom(lines[persona]);
}

export function chooseVoteTarget(
  room: ServerRoom,
  bot: ServerPlayer,
  candidateIds: string[],
): string | null {
  const validCandidates = candidateIds.filter((id) => {
    if (id === bot.id) return false;
    const p = room.players.find((pl) => pl.id === id && pl.alive);
    return Boolean(p && !p.hasImmunity);
  });

  if (validCandidates.length === 0) return null;
  if (room.settings.botDifficulty === 'easy' && Math.random() < 0.35) {
    return pickRandom(validCandidates);
  }

  const tagCounts = getRevealedTagCounts(room);

  // Evaluate each candidate's value (lower value = higher score to eliminate)
  const scored = validCandidates.map((id) => {
    const candidate = room.players.find((p) => p.id === id)!;
    let usefulness = 0;

    for (const slot of candidate.cards) {
      if (!slot.revealed || slot.category === 'maxsus') continue;
      let cardScore = scoreCardInContext(slot.card, room, candidate);

      // Protect solo vital roles (only person providing medical/engineering/food/water)
      for (const tag of slot.card.tags) {
        if (
          ['medical', 'engineering', 'food', 'water', 'energy'].includes(tag) &&
          (tagCounts.get(tag) ?? 0) <= 1
        ) {
          cardScore += 5;
        }
      }
      usefulness += cardScore;
    }

    // Penalize players who voted against this bot in previous rounds
    const votedAgainstMeBefore = room.lastVoteBreakdown.some(
      (v) => v.voterId === id && v.targetId === bot.id,
    );
    if (votedAgainstMeBefore) {
      usefulness -= bot.persona === 'manipulyator' ? 4 : 2;
    }

    // Small jitter so bots don't always deterministically stack 100% identically
    const jitter =
      room.settings.botDifficulty === 'hard'
        ? (Math.random() - 0.5) * 1.2
        : (Math.random() - 0.5) * 3.0;

    return {
      id,
      eliminationPriority: -usefulness + jitter,
    };
  });

  scored.sort((a, b) => b.eliminationPriority - a.eliminationPriority);
  return scored[0].id;
}

export function decideSpecialCardAction(
  room: ServerRoom,
  bot: ServerPlayer,
): SpecialActionRequest | null {
  const specialSlot = bot.cards.find((c) => c.category === 'maxsus');
  if (!specialSlot || specialSlot.used) return null;
  const effectId = specialSlot.card.specialEffectId;
  if (!effectId) return null;

  // Easy bots only occasionally use special cards
  if (room.settings.botDifficulty === 'easy' && Math.random() < 0.55) {
    return null;
  }

  const myHealth = bot.cards.find((c) => c.category === 'sogliq');
  const myBio = bot.cards.find((c) => c.category === 'biologiya');
  const myBag = bot.cards.find((c) => c.category === 'bagaj');
  const myProf = bot.cards.find((c) => c.category === 'kasb');
  const others = room.players.filter((p) => p.alive && p.id !== bot.id);

  // Last words phase decisions
  if (room.phase === 'ELIMINATION_LAST_WORDS') {
    if (!room.lastEliminatedIds.includes(bot.id)) return null;
    if (effectId === 'immunity_shield' || effectId === 'cancel_vote_revote') {
      return {};
    }
    if (effectId === 'revenge_transfer_health') {
      const voters = room.votersAgainstEliminated[bot.id] ?? [];
      const validVoter = others.find((o) => voters.includes(o.id));
      if (validVoter) return { targetPlayerId: validVoter.id };
    }
    return null;
  }

  switch (effectId) {
    case 'cure_self_health': {
      if (myHealth && myHealth.card.impactScore <= 0 && room.phase === 'DISCUSSION') {
        return {};
      }
      return null;
    }

    case 'swap_health_any': {
      if (!myHealth || myHealth.card.impactScore > 0) return null;
      const bestTarget = others
        .filter((o) => {
          const h = o.cards.find((c) => c.category === 'sogliq');
          return h && h.revealed && h.card.impactScore >= 3;
        })
        .sort(
          (a, b) =>
            (b.cards.find((c) => c.category === 'sogliq')?.card.impactScore ?? 0) -
            (a.cards.find((c) => c.category === 'sogliq')?.card.impactScore ?? 0),
        )[0];
      if (bestTarget && (room.phase === 'DISCUSSION' || room.phase === 'VOTING')) {
        return { targetPlayerId: bestTarget.id };
      }
      return null;
    }

    case 'shuffle_all_health': {
      const revealedHealths = room.players.filter(
        (p) =>
          p.alive &&
          p.cards.some((c) => c.category === 'sogliq' && c.revealed),
      );
      if (
        revealedHealths.length >= 2 &&
        myHealth?.revealed &&
        myHealth.card.impactScore <= -2 &&
        room.phase === 'DISCUSSION'
      ) {
        return {};
      }
      return null;
    }

    case 'swap_biology_any': {
      if (!myBio || myBio.card.impactScore > 0) return null;
      const target = others.find((o) => {
        const b = o.cards.find((c) => c.category === 'biologiya');
        return b && b.revealed && b.card.impactScore >= 3;
      });
      if (target && room.phase === 'DISCUSSION') {
        return { targetPlayerId: target.id };
      }
      return null;
    }

    case 'swap_baggage_any':
    case 'steal_baggage_keep': {
      if (myBag && myBag.card.impactScore > 2 && effectId === 'swap_baggage_any') {
        return null;
      }
      const target = others.find((o) => {
        const bag = o.cards.find((c) => c.category === 'bagaj');
        return bag && bag.revealed && bag.card.impactScore >= 4;
      });
      if (target && room.phase === 'DISCUSSION') {
        return { targetPlayerId: target.id };
      }
      return null;
    }

    case 'neutralize_threat': {
      const hasActive = room.threats.some((t) => !t.neutralized);
      if (hasActive && room.round >= 2 && room.phase === 'DISCUSSION') {
        return {};
      }
      return null;
    }

    case 'double_vote': {
      if (room.phase === 'VOTING' && !bot.hasVoted && Math.random() < 0.65) {
        return {};
      }
      return null;
    }

    case 'immunity_shield': {
      if (
        room.phase === 'VOTING' &&
        (bot.cards.some(
          (c) => c.revealed && c.card.impactScore <= -3,
        ) ||
          Math.random() < 0.25)
      ) {
        return {};
      }
      return null;
    }

    case 'force_reveal_card': {
      if (room.phase !== 'DISCUSSION' || room.round < 2) return null;
      const target = others.find((o) =>
        o.cards.some((c) => c.category !== 'maxsus' && !c.revealed),
      );
      if (!target) return null;
      const hiddenHealth = target.cards.find(
        (c) => c.category === 'sogliq' && !c.revealed,
      );
      const hiddenAny =
        hiddenHealth ??
        target.cards.find((c) => c.category !== 'maxsus' && !c.revealed);
      if (!hiddenAny) return null;
      return {
        targetPlayerId: target.id,
        targetCategory: hiddenAny.category as CoreCardCategory,
      };
    }

    case 'reroll_profession_any': {
      if (room.phase !== 'DISCUSSION') return null;
      if (myProf && myProf.card.impactScore <= -1) {
        return { targetPlayerId: bot.id };
      }
      const rival = others.find((o) => {
        const p = o.cards.find((c) => c.category === 'kasb');
        return p && p.revealed && p.card.impactScore >= 4;
      });
      if (rival && Math.random() < 0.45) {
        return { targetPlayerId: rival.id };
      }
      return null;
    }

    case 'silence_voter': {
      if (room.phase === 'VOTING' && others.length >= 2 && Math.random() < 0.5) {
        const target = chooseVoteTarget(
          room,
          bot,
          others.map((o) => o.id),
        );
        if (target) return { targetPlayerId: target };
      }
      return null;
    }

    case 'draw_two_facts': {
      if (room.phase === 'DISCUSSION' && Math.random() < 0.65) {
        // Trigger step 1, GameManager handles step 2 for bots cleanly
        return {};
      }
      return null;
    }

    case 'swap_hobby_any': {
      const myHob = bot.cards.find((c) => c.category === 'xobbi');
      if (!myHob || myHob.card.impactScore > 0) return null;
      const target = others.find((o) => {
        const h = o.cards.find((c) => c.category === 'xobbi');
        return h && h.revealed && h.card.impactScore >= 3;
      });
      if (target && room.phase === 'DISCUSSION') {
        return { targetPlayerId: target.id };
      }
      return null;
    }

    default:
      return null;
  }
}
