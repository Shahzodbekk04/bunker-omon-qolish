import { randomUUID } from 'node:crypto';
import type {
  CardItem,
  CoreCardCategory,
  SpecialActionRequest,
  SpecialEffectLog,
} from '@bunker/shared';
import { CORE_CARD_CATEGORIES } from '@bunker/shared';
import {
  FACT_CARDS,
  HEALTH_CARDS,
  PROFESSIONS,
  drawFromDeck,
  shuffle,
} from '../data/cardRegistry.js';
import type { ServerPlayer, ServerRoom } from './roomTypes.js';

export interface SpecialExecutionResult {
  ok: boolean;
  error?: string;
  awaitingChoice?: boolean;
  revoteTriggered?: boolean;
  rescueTriggered?: boolean;
  log?: SpecialEffectLog;
}

function findSlot(player: ServerPlayer, category: CoreCardCategory | 'maxsus') {
  return player.cards.find((c) => c.category === category);
}

function getAliveOther(
  room: ServerRoom,
  actorId: string,
  targetId?: string,
): ServerPlayer | undefined {
  if (!targetId || targetId === actorId) return undefined;
  return room.players.find((p) => p.id === targetId && p.alive);
}

function getAliveAny(room: ServerRoom, targetId?: string): ServerPlayer | undefined {
  if (!targetId) return undefined;
  return room.players.find((p) => p.id === targetId && p.alive);
}

export function executeSpecialCard(
  room: ServerRoom,
  actor: ServerPlayer,
  request: SpecialActionRequest = {},
): SpecialExecutionResult {
  const specialSlot = actor.cards.find((c) => c.category === 'maxsus');
  if (!specialSlot) {
    return { ok: false, error: 'Maxsus sharoit kartasi topilmadi.' };
  }
  if (specialSlot.used) {
    return { ok: false, error: 'Bu maxsus karta allaqachon ishlatilgan.' };
  }

  const effectId = specialSlot.card.specialEffectId;
  if (!effectId) {
    return { ok: false, error: "Kartada maxsus effekt aniqlanmadi." };
  }

  const isEliminatedInLastWords =
    room.phase === 'ELIMINATION_LAST_WORDS' &&
    room.lastEliminatedIds.includes(actor.id);

  if (!actor.alive && !isEliminatedInLastWords) {
    return {
      ok: false,
      error: "Chiqarilgan o'yinchi maxsus kartani ishlata olmaydi.",
    };
  }

  const activePhases = new Set([
    'CARD_REVEAL',
    'DISCUSSION',
    'VOTING',
    'TIE_DEFENSE',
    'TIE_REVOTE',
    'ELIMINATION_LAST_WORDS',
  ]);
  if (!activePhases.has(room.phase)) {
    return {
      ok: false,
      error: "Hozirgi bosqichda maxsus kartani ishlatib bo'lmaydi.",
    };
  }

  // Last-words phase allows survival/revenge cards only
  if (
    room.phase === 'ELIMINATION_LAST_WORDS' &&
    effectId !== 'revenge_transfer_health' &&
    effectId !== 'cancel_vote_revote' &&
    effectId !== 'immunity_shield'
  ) {
    return {
      ok: false,
      error:
        "So'nggi so'z bosqichida faqat qasos, qayta ovoz berish yoki immunitet kartasini ishlatish mumkin.",
    };
  }

  let summary = '';
  let revoteTriggered = false;
  let rescueTriggered = false;

  switch (effectId) {
    case 'swap_health_any': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return { ok: false, error: "Almashtirish uchun tirik o'yinchi tanlang." };
      }
      const myHealth = findSlot(actor, 'sogliq');
      const targetHealth = findSlot(target, 'sogliq');
      if (!myHealth || !targetHealth || !targetHealth.revealed) {
        return {
          ok: false,
          error: "Tanlangan o'yinchining Sog'liq kartasi hali ochilmagan.",
        };
      }
      const temp = myHealth.card;
      myHealth.card = targetHealth.card;
      targetHealth.card = temp;
      summary = `${actor.name} ${target.name} bilan Sog'liq kartasini almashtirdi! (${target.name} yangi holati: "${targetHealth.card.title}")`;
      break;
    }

    case 'shuffle_all_health': {
      const revealedSlots = room.players
        .filter((p) => p.alive)
        .map((p) => ({
          player: p,
          slot: findSlot(p, 'sogliq'),
        }))
        .filter(
          (item): item is { player: ServerPlayer; slot: NonNullable<typeof item.slot> } =>
            Boolean(item.slot && item.slot.revealed),
        );

      if (revealedSlots.length < 2) {
        return {
          ok: false,
          error:
            "Kamida 2 ta tirik o'yinchining Sog'liq kartasi ochilgan bo'lishi kerak.",
        };
      }

      const shuffledCards = shuffle(revealedSlots.map((x) => x.slot.card));
      revealedSlots.forEach((entry, idx) => {
        entry.slot.card = shuffledCards[idx];
      });
      summary = `${actor.name} genetik bo'ron ko'tardi! ${revealedSlots.length} ta ochilgan Sog'liq kartasi aralashtirib qayta tarqatildi!`;
      break;
    }

    case 'swap_baggage_any': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return { ok: false, error: "Bagaj almashtirish uchun o'yinchi tanlang." };
      }
      const myBag = findSlot(actor, 'bagaj');
      const targetBag = findSlot(target, 'bagaj');
      if (!myBag || !targetBag) {
        return { ok: false, error: 'Bagaj kartasi topilmadi.' };
      }
      const temp = myBag.card;
      myBag.card = targetBag.card;
      targetBag.card = temp;
      summary = `${actor.name} ${target.name} bilan Bagaj kartasini almashtirdi!`;
      break;
    }

    case 'cancel_vote_revote': {
      if (
        room.phase !== 'VOTING' &&
        room.phase !== 'TIE_DEFENSE' &&
        room.phase !== 'TIE_REVOTE' &&
        room.phase !== 'ELIMINATION_LAST_WORDS'
      ) {
        return {
          ok: false,
          error: "Bu kartani faqat ovoz berish yoki haydalish vaqtida ishlatish mumkin.",
        };
      }
      if (room.phase === 'ELIMINATION_LAST_WORDS') {
        for (const id of room.lastEliminatedIds) {
          const p = room.players.find((pl) => pl.id === id);
          if (p) {
            p.alive = true;
            delete p.eliminatedRound;
          }
        }
        room.lastEliminatedIds = [];
      }
      room.votes = {};
      room.lastVoteBreakdown = [];
      room.tiedPlayerIds = [];
      room.revoteAttempt = 0;
      for (const p of room.players) {
        if (p.alive) {
          p.hasVoted = false;
        }
      }
      revoteTriggered = true;
      summary = `${actor.name} ovoz berish natijasini bekor qildi! Barcha ovozlar tozalandi, qayta ovoz berish boshlanadi!`;
      break;
    }

    case 'draw_two_facts': {
      // Step 1: If choices haven't been drawn yet, draw 2 and return awaitingChoice
      if (!actor.pendingSpecialChoice) {
        const opt1 = drawFromDeck(room.decks.cardsByCategory.fakt, FACT_CARDS);
        const opt2 = drawFromDeck(room.decks.cardsByCategory.fakt, FACT_CARDS);
        actor.pendingSpecialChoice = {
          effectId: 'draw_two_facts',
          options: [opt1, opt2],
        };
        return { ok: true, awaitingChoice: true };
      }

      // Step 2: Complete choice
      const options = actor.pendingSpecialChoice.options;
      const keepCard =
        options.find((o) => o.id === request.chosenKeepCardId) ?? options[0];
      const giveCard = options.find((o) => o.id !== keepCard.id) ?? options[1];
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return {
          ok: false,
          error: "Ikkinchi Fakt kartasini berish uchun boshqa tirik o'yinchi tanlang.",
        };
      }

      const myFact = findSlot(actor, 'fakt');
      const targetFact = findSlot(target, 'fakt');
      if (myFact) myFact.card = keepCard;
      if (targetFact) targetFact.card = giveCard;
      actor.pendingSpecialChoice = null;
      summary = `${actor.name} arxivdan 2 ta yangi Fakt oldi: birini o'ziga qoldirdi, ikkinchisini ${target.name} ga berdi!`;
      break;
    }

    case 'revenge_transfer_health': {
      if (
        room.phase !== 'ELIMINATION_LAST_WORDS' ||
        !room.lastEliminatedIds.includes(actor.id)
      ) {
        return {
          ok: false,
          error:
            "Bu karta faqat siz bunkerdan haydalayotganingizda (So'nggi so'z bosqichida) ishlaydi.",
        };
      }
      const voters = room.votersAgainstEliminated[actor.id] ?? [];
      const target = room.players.find(
        (p) =>
          p.id === request.targetPlayerId &&
          p.alive &&
          voters.includes(p.id),
      );
      if (!target) {
        return {
          ok: false,
          error: "Sizga qarshi ovoz bergan tirik o'yinchini tanlang.",
        };
      }
      const myHealth = findSlot(actor, 'sogliq');
      const targetHealth = findSlot(target, 'sogliq');
      if (!myHealth || !targetHealth) {
        return { ok: false, error: "Sog'liq kartasi topilmadi." };
      }
      const temp = myHealth.card;
      myHealth.card = targetHealth.card;
      targetHealth.card = temp;
      targetHealth.revealed = true;
      targetHealth.revealedRound = targetHealth.revealedRound ?? room.round;
      myHealth.revealed = true;
      myHealth.revealedRound = myHealth.revealedRound ?? room.round;
      summary = `SO'NGGI QASOS! ${actor.name} ketishidan oldin o'zining "${targetHealth.card.title}" Sog'liq kartasini ${target.name} ga o'tkazib ketdi!`;
      break;
    }

    case 'reroll_profession_any': {
      const target = getAliveAny(room, request.targetPlayerId ?? actor.id);
      if (!target) {
        return { ok: false, error: "Kasbini almashtirish uchun tirik o'yinchi tanlang." };
      }
      const slot = findSlot(target, 'kasb');
      if (!slot) {
        return { ok: false, error: 'Kasb kartasi topilmadi.' };
      }
      const oldTitle = slot.card.title;
      slot.card = drawFromDeck(room.decks.cardsByCategory.kasb, PROFESSIONS);
      summary = `${actor.name} ${target.name} ning diplomini bekor qildi! ("${oldTitle}" -> "${slot.card.title}")`;
      break;
    }

    case 'double_vote': {
      if (
        room.phase !== 'CARD_REVEAL' &&
        room.phase !== 'DISCUSSION' &&
        room.phase !== 'VOTING' &&
        room.phase !== 'TIE_DEFENSE' &&
        room.phase !== 'TIE_REVOTE'
      ) {
        return { ok: false, error: "Hozir bu kartani ishlatib bo'lmaydi." };
      }
      actor.voteWeight = 2;
      summary = `${actor.name} "Ikki karra ovoz" huquqini faollashtirdi! Bu raundda uning ovozi 2x hisoblanadi.`;
      break;
    }

    case 'force_reveal_card': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return { ok: false, error: "Skanerlash uchun boshqa tirik o'yinchi tanlang." };
      }
      const hiddenCoreSlots = target.cards.filter(
        (c) =>
          c.category !== 'maxsus' &&
          !c.revealed &&
          (!request.targetCategory || c.category === request.targetCategory),
      );
      const slotToReveal =
        hiddenCoreSlots[0] ??
        target.cards.find((c) => c.category !== 'maxsus' && !c.revealed);
      if (!slotToReveal) {
        return {
          ok: false,
          error: `${target.name} ning barcha asosiy kartalari allaqachon ochilgan.`,
        };
      }
      slotToReveal.revealed = true;
      slotToReveal.revealedRound = room.round;
      summary = `SKANER! ${actor.name} ${target.name} ning yopiq kartasini majburan ochtirdi: "${slotToReveal.card.title}"!`;
      break;
    }

    case 'immunity_shield': {
      if (
        room.phase !== 'CARD_REVEAL' &&
        room.phase !== 'DISCUSSION' &&
        room.phase !== 'VOTING' &&
        room.phase !== 'TIE_DEFENSE' &&
        room.phase !== 'TIE_REVOTE' &&
        room.phase !== 'ELIMINATION_LAST_WORDS'
      ) {
        return { ok: false, error: "Hozir immunitetni yoqib bo'lmaydi." };
      }
      actor.hasImmunity = true;
      for (const [voterId, votedFor] of Object.entries(room.votes)) {
        if (votedFor === actor.id) {
          delete room.votes[voterId];
          const voter = room.players.find((p) => p.id === voterId);
          if (voter && voter.alive && !voter.isSilenced) {
            voter.hasVoted = false;
          }
        }
      }
      if (
        room.phase === 'ELIMINATION_LAST_WORDS' &&
        room.lastEliminatedIds.includes(actor.id)
      ) {
        actor.alive = true;
        delete actor.eliminatedRound;
        room.lastEliminatedIds = room.lastEliminatedIds.filter(
          (id) => id !== actor.id,
        );
        rescueTriggered = true;
      }
      summary = `IMMUNITET! ${actor.name} o'ziga qarshi barcha ovozlarni ushbu raundga blokladi!`;
      break;
    }

    case 'cure_self_health': {
      const myHealth = findSlot(actor, 'sogliq');
      if (!myHealth) {
        return { ok: false, error: "Sog'liq kartasi topilmadi." };
      }
      const healthyTemplate =
        HEALTH_CARDS.find((h) => h.id === 'hlth_perfect_1') ??
        ({
          id: `hlth_cured_${Date.now()}`,
          category: 'sogliq',
          title: "Soppa-sog' (Vaksina bilan davolangan)",
          description:
            'Sirli vaksina organizmni tozaladi — endi hech qanday kasallik yo\'q!',
          impactScore: 5,
          tags: ['reproduction', 'defense'],
        } satisfies CardItem);
      myHealth.card = structuredClone(healthyTemplate);
      summary = `${actor.name} sirli vaksinani qo'lladi va Sog'liq kartasini "Soppa-sog'" holatiga keltirdi!`;
      break;
    }

    case 'steal_baggage_keep': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return { ok: false, error: "Musodara uchun o'yinchi tanlang." };
      }
      const myBag = findSlot(actor, 'bagaj');
      const targetBag = findSlot(target, 'bagaj');
      if (!myBag || !targetBag) {
        return { ok: false, error: 'Bagaj kartasi topilmadi.' };
      }
      const stolenTitle = targetBag.card.title;
      myBag.card = targetBag.card;
      targetBag.card = {
        id: `bag_empty_${randomUUID().slice(0, 6)}`,
        category: 'bagaj',
        title: "Bo'sh cho'ntak (Musodara qilingan)",
        description: 'Barcha yuklari tortib olingan. Hozircha faqat umid qoldi.',
        impactScore: -1,
        tags: [],
      };
      summary = `MUSODARA! ${actor.name} ${target.name} ning bagajini ("${stolenTitle}") tortib oldi!`;
      break;
    }

    case 'neutralize_threat': {
      const latestThreat = [...room.threats]
        .reverse()
        .find((t) => !t.neutralized);
      if (!latestThreat) {
        return {
          ok: false,
          error: 'Hozircha zararsizlantiriladigan faol Tahdid (Ugroza) yo\'q.',
        };
      }
      latestThreat.neutralized = true;
      latestThreat.neutralizedBy = actor.name;
      summary = `MUHANDISLIK MO'JIZASI! ${actor.name} "${latestThreat.title}" tahdidini zudlik bilan bartaraf etdi!`;
      break;
    }

    case 'swap_biology_any': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return { ok: false, error: "Biologiya almashtirish uchun o'yinchi tanlang." };
      }
      const myBio = findSlot(actor, 'biologiya');
      const targetBio = findSlot(target, 'biologiya');
      if (!myBio || !targetBio || !targetBio.revealed) {
        return {
          ok: false,
          error: "Tanlangan o'yinchining Biologiya kartasi ochilgan bo'lishi kerak.",
        };
      }
      const temp = myBio.card;
      myBio.card = targetBio.card;
      targetBio.card = temp;
      summary = `${actor.name} ${target.name} bilan Biologiya kartasini almashtirdi!`;
      break;
    }

    case 'swap_hobby_any': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return { ok: false, error: "Xobbi almashtirish uchun o'yinchi tanlang." };
      }
      const myHobby = findSlot(actor, 'xobbi');
      const targetHobby = findSlot(target, 'xobbi');
      if (!myHobby || !targetHobby) {
        return { ok: false, error: 'Xobbi kartasi topilmadi.' };
      }
      const temp = myHobby.card;
      myHobby.card = targetHobby.card;
      targetHobby.card = temp;
      summary = `${actor.name} ${target.name} bilan Xobbi kartasini almashtirdi!`;
      break;
    }

    case 'silence_voter': {
      const target = getAliveOther(room, actor.id, request.targetPlayerId);
      if (!target) {
        return {
          ok: false,
          error: "Ovozini o'chirish uchun boshqa tirik o'yinchi tanlang.",
        };
      }
      target.isSilenced = true;
      target.hasVoted = true;
      delete room.votes[target.id];
      summary = `MIKROFON UZILDI! ${actor.name} ${target.name} ni bu raundda ovoz berish huquqidan mahrum qildi!`;
      break;
    }
  }

  specialSlot.revealed = true;
  specialSlot.revealedRound = room.round;
  specialSlot.used = true;

  const log: SpecialEffectLog = {
    id: randomUUID(),
    actorId: actor.id,
    actorName: actor.name,
    cardTitle: specialSlot.card.title,
    summary,
    timestamp: Date.now(),
  };
  room.specialLogs.push(log);

  return {
    ok: true,
    revoteTriggered,
    rescueTriggered,
    log,
  };
}
