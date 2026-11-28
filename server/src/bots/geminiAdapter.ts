import type { CardItem } from '@bunker/shared';
import { PERSONA_META } from '@bunker/shared';
import { getGeminiApiKey } from '../config/envConfig.js';
import type { ServerPlayer, ServerRoom } from '../engine/roomTypes.js';

export function isGeminiAvailable(): boolean {
  return Boolean(getGeminiApiKey());
}

export async function tryGeminiBotLine(
  room: ServerRoom,
  bot: ServerPlayer,
  mode: 'reveal' | 'debate' | 'reply',
  card?: CardItem,
  replyContext?: { senderName: string; text: string },
): Promise<string | null> {
  const apiKey = getGeminiApiKey();
  if (!apiKey || !room.settings.useGeminiBots) return null;

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const personaMeta = PERSONA_META[bot.persona ?? 'strateg'];
  const latestThreat = room.threats[room.threats.length - 1];

  const revealedSummary = room.players
    .filter((p) => p.alive)
    .map((p) => {
      const opened = p.cards
        .filter((c) => c.revealed && c.category !== 'maxsus')
        .map((c) => `${c.category}: ${c.card.title}`)
        .join(', ');
      return `${p.name}: [${opened || 'hali ochilmagan'}]`;
    })
    .join('\n');

  const prompt =
    mode === 'reveal' && card
      ? `Sen "${bot.name}" ismli "Bunker" stol o'yini ishtirokchisisan. Xaraktering: ${personaMeta.label} (${personaMeta.description}).
Global ofat: ${room.catastrophe?.title}.
Oxirgi tahdid: ${latestThreat ? latestThreat.title : "yo'q"}.
Sen hozirgina "${card.title}" (${card.description}) kartangni ochding.
O'zbek tilida jonli, qisqa (1-2 gap), xarakteringga mos va ozgina o'zbekona hazil bilan o'zingni himoya qiluvchi nutq yoz. Faqat nutq matnini qaytar, qo'shtirnoqsiz.`
      : mode === 'reply' && replyContext
        ? `Sen "${bot.name}" ismli "Bunker" stol o'yini ishtirokchisisan. Xaraktering: ${personaMeta.label} (${personaMeta.description}).
Global ofat: ${room.catastrophe?.title}.
O'yinchilarning ochilgan kartalari:
${revealedSummary}
"${replyContext.senderName}" shunday dedi: "${replyContext.text}"
O'zbek tilida unga jonli, qisqa (1-2 gap) va xarakteringga mos javob qaytar (@${replyContext.senderName} deb boshlashing mumkin). Faqat javob matnini qaytar.`
        : `Sen "${bot.name}" ismli "Bunker" stol o'yini ishtirokchisisan. Xaraktering: ${personaMeta.label} (${personaMeta.description}).
Global ofat: ${room.catastrophe?.title}.
Oxirgi tahdid: ${latestThreat ? latestThreat.title : "yo'q"}.
O'yinchilarning ochilgan kartalari:
${revealedSummary}
O'zbek tilida qisqa (1-2 gap) qizg'in bahs gapini yoz: biror raqibning zaif kartasiga hujum qil yoki o'zingga qaratilgan shubhani qaytar. Faqat gap matnini qaytar.`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            maxOutputTokens: 120,
            temperature: 0.85,
          },
        }),
        signal: AbortSignal.timeout(3500),
      },
    );
    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) return null;
    return text.slice(0, 260);
  } catch {
    return null;
  }
}
