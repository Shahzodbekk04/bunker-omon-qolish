import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NarratorVoice } from '@bunker/shared';
import { getGeminiApiKey } from '../config/envConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DISK_CACHE_DIR = path.resolve(__dirname, '../../../.tts-cache');

const VOICE_MAP: Record<NarratorVoice, string> = {
  sardor: 'Charon',
  madina: 'Kore',
};

const DEFAULT_TTS_MODELS = [
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
  'gemini-3.1-flash-tts-preview',
  'gemini-2.5-flash-preview-tts',
];

export class MissingGeminiKeyError extends Error {
  constructor() {
    super('Google AI Studio API kaliti ulanmagan.');
    this.name = 'MissingGeminiKeyError';
  }
}

export interface TtsAudioResult {
  buffer: Buffer;
  mimeType: string;
  modelUsed: string;
}

const MAX_CACHE_ITEMS = 250;
const audioCache = new Map<string, TtsAudioResult>();
const inflightRequests = new Map<string, Promise<TtsAudioResult>>();
const modelCooldownUntil = new Map<string, number>();
let preferredWorkingModel: string | null = null;
let lastActiveVoice: NarratorVoice = 'sardor';

export function trackActiveVoice(voice: NarratorVoice): void {
  lastActiveVoice = voice;
}

function getDiskCachePath(cacheKey: string): string {
  const hash = createHash('sha1').update(cacheKey).digest('hex');
  return path.join(DISK_CACHE_DIR, `${hash}.bin`);
}

function readDiskCache(cacheKey: string): TtsAudioResult | null {
  try {
    const filePath = getDiskCachePath(cacheKey);
    if (!fs.existsSync(filePath)) return null;
    const buffer = fs.readFileSync(filePath);
    if (buffer.length < 48) return null;
    const isWav = buffer.subarray(0, 4).toString('ascii') === 'RIFF';
    return {
      buffer,
      mimeType: isWav ? 'audio/wav' : 'audio/mpeg',
      modelUsed: 'disk-cache',
    };
  } catch {
    return null;
  }
}

function writeDiskCache(cacheKey: string, result: TtsAudioResult): void {
  try {
    fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    fs.writeFileSync(getDiskCachePath(cacheKey), result.buffer);
  } catch {
    // Non-fatal: RAM cache still holds the audio
  }
}

const ORDINAL_ROUNDS: Record<string, string> = {
  '1': 'birinchi',
  '2': 'ikkinchi',
  '3': 'uchinchi',
  '4': "to'rtinchi",
  '5': 'beshinchi',
  '6': 'oltinchi',
  '7': 'yettinchi',
  '8': 'sakkizinchi',
  '9': "to'qqizinchi",
  '10': "o'ninchi",
};

/**
 * Converts written Uzbek UI strings into smooth, natural spoken Uzbek
 * without robotic symbol spelling, awkward quotes, or foreign acronyms.
 */
export function normalizeUzbekForSpeech(raw: string): string {
  let text = raw.trim();

  // Normalize apostrophes for Uzbek o', g', and tutuq belgisi
  text = text.replace(/[‘’`ʼ]/g, "'");

  // Remove emojis & decorative icons
  text = text.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,
    '',
  );

  text = text
    .replace(/\b(\d+)-raund\b/gi, (_, num: string) => {
      const ord = ORDINAL_ROUNDS[num];
      return ord ? `${ord} raund` : `${num}-inchi raund`;
    })
    .replace(/(\d+)\s*m²(?![a-zA-Z0-9_])/gi, '$1 kvadrat metr')
    .replace(/\bm²(?![a-zA-Z0-9_])/gi, 'kvadrat metr')
    .replace(/\b2x\b/gi, 'ikki barobar')
    .replace(/(-?\d+)\s*°\s*C/gi, (_, deg: string) => {
      const clean = deg.startsWith('-') ? `minus ${deg.slice(1)}` : deg;
      return `${clean} daraja`;
    })
    .replace(/(\d+)\s*%/g, '$1 foiz')
    .replace(/\bAI\b/g, "sun'iy intellekt")
    .replace(/\bMVP\b/g, "eng foydali o'yinchi")
    .replace(/\bOIV\b/g, 'O I V')
    .replace(/\bEMP\b/g, 'elektromagnit')
    .replace(/\bDNK\b/g, 'D N K')
    .replace(/\bEcoFlow\s*2000W\b/gi, "ko'chma elektr stansiyasi")
    .replace(/\bYandex\/Uzum\b/gi, 'tezkor yetkazib berish')
    .replace(/@([A-Za-z0-9_'\-]+)/g, '$1')
    .replace(/\s*\/\/\s*/g, '. ')
    .replace(/\s*[•→|]\s*/g, ', ')
    .replace(/\s*&\s*/g, ' va ')
    .replace(/\s*\/\s*/g, ' yoki ')
    .replace(/[«»„“”"]/g, '')
    .replace(/\(([^)]+)\)/g, ', $1, ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([,.!?;:])/g, '$1')
    .trim();

  if (text.length > 560) {
    text = `${text.slice(0, 555).replace(/\s+\S*$/, '')}...`;
  }

  return text;
}

/**
 * Wraps raw 16-bit mono PCM bytes from Gemini TTS into a standard RIFF/WAV container.
 */
export function wrapPcmAsWav(pcmBuffer: Buffer, sampleRate = 24000): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;

  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType: string): number {
  const m = /rate=(\d+)/i.exec(mimeType);
  return m ? Number(m[1]) || 24000 : 24000;
}

async function callGeminiTtsModel(
  model: string,
  normalizedText: string,
  voiceName: string,
  apiKey: string,
): Promise<TtsAudioResult> {
  const isVerbatimModel = model.includes('3.');
  const promptText = isVerbatimModel
    ? normalizedText
    : `Sof o'zbek tilida ayting: ${normalizedText}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName,
            },
          },
        },
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    let errDetail = `HTTP ${res.status}`;
    try {
      const errJson = (await res.json()) as {
        error?: { message?: string };
      };
      if (errJson.error?.message) errDetail = errJson.error.message;
    } catch {
      // ignore json parse failure
    }
    const err = new Error(`Google AI Studio (${model}): ${errDetail}`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }

  const data = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };

  const part = data.candidates?.[0]?.content?.parts?.find(
    (p) => p.inlineData?.data,
  );
  const b64 = part?.inlineData?.data;
  if (!b64) {
    throw new Error(`Google AI Studio (${model}) audio qaytarmadi.`);
  }

  const rawBytes = Buffer.from(b64, 'base64');
  const mime = part?.inlineData?.mimeType || 'audio/L16;codec=pcm;rate=24000';

  if (
    mime.includes('wav') ||
    rawBytes.subarray(0, 4).toString('ascii') === 'RIFF'
  ) {
    return { buffer: rawBytes, mimeType: 'audio/wav', modelUsed: model };
  }

  if (mime.includes('mpeg') || mime.includes('mp3')) {
    return { buffer: rawBytes, mimeType: 'audio/mpeg', modelUsed: model };
  }

  const sampleRate = parseSampleRate(mime);
  return {
    buffer: wrapPcmAsWav(rawBytes, sampleRate),
    mimeType: 'audio/wav',
    modelUsed: model,
  };
}

function storeMemoryCache(cacheKey: string, result: TtsAudioResult): void {
  if (audioCache.size >= MAX_CACHE_ITEMS) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(cacheKey, result);
}

function recordModelFailureCooldown(model: string, status: number | undefined, msg: string): void {
  const now = Date.now();
  if (status === 404) {
    modelCooldownUntil.set(model, now + 60 * 60 * 1000);
    if (preferredWorkingModel === model) preferredWorkingModel = null;
    return;
  }
  if (status === 429) {
    const isDailyOrZero =
      /per day|perday|limit:\s*0/i.test(msg);
    modelCooldownUntil.set(
      model,
      now + (isDailyOrZero ? 60 * 60 * 1000 : 45 * 1000),
    );
    if (preferredWorkingModel === model) preferredWorkingModel = null;
  }
}

export function prewarmUzbekSpeech(
  rawText: string,
  voice: NarratorVoice = lastActiveVoice,
): void {
  if (!getGeminiApiKey()) return;
  void synthesizeUzbekSpeech(rawText, voice).catch(() => {
    // Silent background warmup
  });
}

export async function synthesizeUzbekSpeech(
  rawText: string,
  voice: NarratorVoice = 'sardor',
  overrideApiKey?: string,
): Promise<TtsAudioResult> {
  const apiKey = overrideApiKey?.trim() || getGeminiApiKey();
  if (!apiKey) {
    throw new MissingGeminiKeyError();
  }

  const normalized = normalizeUzbekForSpeech(rawText);
  if (!normalized) {
    throw new Error("Matn bo'sh.");
  }

  const voiceName = VOICE_MAP[voice] ?? VOICE_MAP.sardor;
  const cacheKey = `${voiceName}::${normalized}`;

  if (!overrideApiKey) {
    const cached = audioCache.get(cacheKey);
    if (cached) {
      audioCache.delete(cacheKey);
      audioCache.set(cacheKey, cached);
      return cached;
    }

    const diskCached = readDiskCache(cacheKey);
    if (diskCached) {
      storeMemoryCache(cacheKey, diskCached);
      return diskCached;
    }

    const existingInflight = inflightRequests.get(cacheKey);
    if (existingInflight) {
      return existingInflight;
    }
  }

  const customModel = process.env.GEMINI_TTS_MODEL?.trim();
  const allCandidates = Array.from(
    new Set(
      [
        customModel,
        preferredWorkingModel,
        ...DEFAULT_TTS_MODELS,
      ].filter((m): m is string => Boolean(m)),
    ),
  );

  const now = Date.now();
  const activeCandidates = allCandidates.filter(
    (m) => (modelCooldownUntil.get(m) ?? 0) <= now,
  );
  const candidates =
    activeCandidates.length > 0 ? activeCandidates : allCandidates;

  const task = (async () => {
    let lastError: unknown;
    for (const model of candidates) {
      try {
        const result = await callGeminiTtsModel(
          model,
          normalized,
          voiceName,
          apiKey,
        );
        preferredWorkingModel = model;
        modelCooldownUntil.delete(model);
        if (!overrideApiKey) {
          storeMemoryCache(cacheKey, result);
          writeDiskCache(cacheKey, result);
        }
        return result;
      } catch (err) {
        lastError = err;
        const status = (err as Error & { status?: number }).status;
        const errMsg = err instanceof Error ? err.message : '';
        recordModelFailureCooldown(model, status, errMsg);
        // Stop retrying other models if the API key itself is invalid (400/401/403)
        if (status === 400 || status === 401 || status === 403) {
          throw err;
        }
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error('Google AI Studio TTS ishlamadi.');
  })();

  if (!overrideApiKey) {
    inflightRequests.set(cacheKey, task);
  }
  try {
    return await task;
  } finally {
    if (!overrideApiKey) {
      inflightRequests.delete(cacheKey);
    }
  }
}
