import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUNKER_ITEMS,
  CATASTROPHES,
  PROFESSIONS,
  THREATS,
} from '../src/data/cardRegistry.js';
import {
  narrateCardRevealed,
  narrateDiscussion,
  narrateElimination,
  narrateFinalSimulation,
  narrateIntro,
  narrateRoundEvent,
  narrateTurnStart,
  narrateVoting,
} from '../src/engine/narrator.js';
import {
  MissingGeminiKeyError,
  normalizeUzbekForSpeech,
  synthesizeUzbekSpeech,
  wrapPcmAsWav,
} from '../src/tts/uzbekTts.js';

describe('Uzbek Narrator & Speech Text Normalization', () => {
  it('normalizes ordinals, symbols, emojis, and abbreviations into clear spoken Uzbek', () => {
    const raw =
      '🔥 1-raund! @Sardor 82% natija va -68°C sovuqda MVP bo‘ldi • 150 m² // AI';
    const clean = normalizeUzbekForSpeech(raw);
    assert.ok(clean.includes('birinchi raund'));
    assert.ok(clean.includes('Sardor'));
    assert.ok(clean.includes('82 foiz'));
    assert.ok(clean.includes('minus 68 daraja'));
    assert.ok(clean.includes("eng foydali o'yinchi"));
    assert.ok(clean.includes('150 kvadrat metr'));
    assert.ok(clean.includes("sun'iy intellekt"));
    assert.ok(!clean.includes('🔥'));
    assert.ok(!clean.includes('@'));
  });

  it('generates clear Uzbek commentary for all major game phases', () => {
    const intro = narrateIntro(CATASTROPHES[0], 6, 3);
    assert.equal(intro.priority, 'high');
    assert.ok(intro.text.includes(CATASTROPHES[0].title));

    const ev = narrateRoundEvent(2, BUNKER_ITEMS[0], THREATS[0]);
    assert.equal(ev.priority, 'high');
    assert.ok(ev.text.includes('2-raund'));

    const turn = narrateTurnStart('Dilnoza', 1);
    assert.equal(turn.priority, 'normal');
    assert.equal(turn.speak, true);
    assert.ok(turn.text.includes('Dilnoza'));

    const botTurn = narrateTurnStart('Botir', 1, false);
    assert.equal(botTurn.speak, false);

    const rev = narrateCardRevealed('Dilnoza', PROFESSIONS[0]);
    assert.ok(rev.text.includes(PROFESSIONS[0].title));

    const disc = narrateDiscussion(1, false);
    assert.ok(disc.text.includes('muhokama'));

    const vote = narrateVoting(1, false);
    assert.ok(vote.text.includes('Ovoz berish'));

    const elim = narrateElimination('Bobur');
    assert.ok(elim.text.includes('Bobur'));

    const fin = narrateFinalSimulation({
      survived: true,
      survivalRate: 84,
      grade: 'A',
      headline: 'BUNKERDA OMON QOLDINGIZ!',
      mvpPlayerName: 'Sardor',
      mvpReason: 'Test',
      metrics: [],
      threatResolutions: [],
      epilogueParagraphs: [],
    });
    assert.ok(fin.text.includes('84 foiz'));
    assert.ok(fin.text.includes('Sardor'));
  });

  it('wraps raw 24kHz PCM into valid RIFF WAV and checks MissingGeminiKeyError', async () => {
    const pcm = Buffer.alloc(120, 0x22);
    const wav = wrapPcmAsWav(pcm, 24000);
    assert.equal(wav.length, 44 + 120);
    assert.equal(wav.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(wav.subarray(8, 12).toString('ascii'), 'WAVE');
    assert.equal(wav.readUInt32LE(24), 24000);
    assert.equal(wav.readUInt32LE(40), 120);

    const prevKey = process.env.GEMINI_API_KEY;
    const prevGoogleKey = process.env.GOOGLE_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_API_KEY;
    try {
      await assert.rejects(
        () => synthesizeUzbekSpeech('Salom', 'sardor'),
        MissingGeminiKeyError,
      );
    } finally {
      if (prevKey) process.env.GEMINI_API_KEY = prevKey;
      if (prevGoogleKey) process.env.GOOGLE_API_KEY = prevGoogleKey;
    }
  });
});
