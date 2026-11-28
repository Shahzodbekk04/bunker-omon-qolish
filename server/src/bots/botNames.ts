import type { BotPersona } from '@bunker/shared';

export interface BotTemplate {
  name: string;
  persona: BotPersona;
}

export const BOT_ROSTER: BotTemplate[] = [
  { name: 'Sardor', persona: 'strateg' },
  { name: 'Dilnoza', persona: 'tanqidchi' },
  { name: 'Jahongir', persona: 'hazilkash' },
  { name: 'Malika', persona: 'himoyachi' },
  { name: 'Temur', persona: 'manipulyator' },
  { name: 'Zilola', persona: 'strateg' },
  { name: 'Bobur', persona: 'hazilkash' },
  { name: 'Kamola', persona: 'tanqidchi' },
  { name: 'Azizbek', persona: 'manipulyator' },
  { name: 'Madina', persona: 'himoyachi' },
  { name: 'Rustam', persona: 'strateg' },
  { name: 'Feruza', persona: 'hazilkash' },
];

export function pickAvailableBot(usedNames: Set<string>): BotTemplate {
  const candidates = BOT_ROSTER.filter((b) => !usedNames.has(b.name));
  if (candidates.length > 0) {
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  const fallbackPersonas: BotPersona[] = [
    'strateg',
    'manipulyator',
    'hazilkash',
    'tanqidchi',
    'himoyachi',
  ];
  return {
    name: `Bot-${usedNames.size + 1}`,
    persona:
      fallbackPersonas[Math.floor(Math.random() * fallbackPersonas.length)],
  };
}
