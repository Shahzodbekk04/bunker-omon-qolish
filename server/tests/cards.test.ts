import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BAGGAGE_CARDS,
  BIOLOGY_CARDS,
  BUNKER_ITEMS,
  CATASTROPHES,
  FACT_CARDS,
  HEALTH_CARDS,
  HOBBY_CARDS,
  PROFESSIONS,
  SPECIAL_CARDS,
  THREATS,
} from '../src/data/cardRegistry.js';

describe('Uzbek Card Database Integrity & Counts', () => {
  it('meets all minimum card counts specified in requirements', () => {
    assert.ok(CATASTROPHES.length >= 8, `Catastrophes: ${CATASTROPHES.length}`);
    assert.ok(BUNKER_ITEMS.length >= 15, `Bunker items: ${BUNKER_ITEMS.length}`);
    assert.ok(THREATS.length >= 15, `Threats: ${THREATS.length}`);
    assert.ok(PROFESSIONS.length >= 35, `Professions: ${PROFESSIONS.length}`);
    assert.ok(BIOLOGY_CARDS.length >= 20, `Biology: ${BIOLOGY_CARDS.length}`);
    assert.ok(HEALTH_CARDS.length >= 25, `Health: ${HEALTH_CARDS.length}`);
    assert.ok(HOBBY_CARDS.length >= 25, `Hobbies: ${HOBBY_CARDS.length}`);
    assert.ok(BAGGAGE_CARDS.length >= 25, `Baggage: ${BAGGAGE_CARDS.length}`);
    assert.ok(FACT_CARDS.length >= 25, `Facts: ${FACT_CARDS.length}`);
    assert.ok(SPECIAL_CARDS.length >= 15, `Specials: ${SPECIAL_CARDS.length}`);
  });

  it('has unique IDs and non-empty Uzbek titles/descriptions across all decks', () => {
    const allIds = new Set<string>();
    const allEntries = [
      ...CATASTROPHES,
      ...BUNKER_ITEMS,
      ...THREATS,
      ...PROFESSIONS,
      ...BIOLOGY_CARDS,
      ...HEALTH_CARDS,
      ...HOBBY_CARDS,
      ...BAGGAGE_CARDS,
      ...FACT_CARDS,
      ...SPECIAL_CARDS,
    ];

    for (const item of allEntries) {
      assert.ok(item.id.length > 2);
      assert.ok(!allIds.has(item.id), `Duplicate ID: ${item.id}`);
      allIds.add(item.id);
      assert.ok(item.title.trim().length > 0);
      assert.ok(item.description.trim().length > 0);
    }
  });

  it('has valid specialEffectId on every special condition card', () => {
    for (const card of SPECIAL_CARDS) {
      assert.equal(card.category, 'maxsus');
      assert.ok(card.specialEffectId, `Missing specialEffectId on ${card.id}`);
      assert.ok(card.specialUsageTiming);
      assert.ok(card.specialRequiresTarget);
    }
  });
});
