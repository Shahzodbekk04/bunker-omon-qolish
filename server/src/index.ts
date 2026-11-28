import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { NarratorVoice } from '@bunker/shared';
import { isGeminiAvailable } from './bots/geminiAdapter.js';
import { loadLocalEnv, persistGeminiApiKey } from './config/envConfig.js';
import { GameManager } from './engine/GameManager.js';
import { registerSocketHandlers } from './socket/handlers.js';
import {
  MissingGeminiKeyError,
  prewarmUzbekSpeech,
  synthesizeUzbekSpeech,
  trackActiveVoice,
} from './tts/uzbekTts.js';

loadLocalEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3001;

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = http.createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingInterval: 10000,
  pingTimeout: 20000,
});

const gameManager = new GameManager({
  emitRoomState: (room) => {
    for (const player of room.players) {
      if (!player.isBot && player.socketId && player.connected) {
        io.to(player.socketId).emit(
          'room_state',
          gameManager.toClientState(room, player.id),
        );
      }
    }
  },
  emitReaction: (roomCode, reaction) => {
    io.to(roomCode).emit('reaction_event', reaction);
  },
  emitSoundCue: (roomCode, cue) => {
    io.to(roomCode).emit('sound_cue', { cue });
  },
  emitAnnouncement: (roomCode, announcement) => {
    if (announcement.speak !== false) {
      prewarmUzbekSpeech(announcement.text);
    }
    io.to(roomCode).emit('narrator_speak', announcement);
  },
});

registerSocketHandlers(io, gameManager);

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    rooms: gameManager.getAllRoomsCount(),
    geminiAvailable: isGeminiAvailable(),
    ttsEngine: 'google_ai_studio',
    timestamp: Date.now(),
  });
});

app.post('/api/config/gemini-key', async (req, res) => {
  const remoteIp = req.ip || req.socket.remoteAddress || '';
  const hasForwardedHeaders = Boolean(
    req.headers['x-forwarded-for'] || req.headers['forwarded'],
  );
  const isCloudProduction =
    Boolean(process.env.RENDER) ||
    Boolean(process.env.RAILWAY_ENVIRONMENT) ||
    Boolean(process.env.FLY_APP_NAME) ||
    process.env.NODE_ENV === 'production';
  const isLocal =
    !hasForwardedHeaders &&
    !isCloudProduction &&
    (remoteIp === '127.0.0.1' ||
      remoteIp === '::1' ||
      remoteIp === '::ffff:127.0.0.1');
  if (!isLocal) {
    res.status(403).json({
      ok: false,
      error: "API kalitni faqat server egasi (localhost) sozlashi mumkin.",
    });
    return;
  }

  const apiKey = String(req.body?.apiKey ?? '').trim();
  if (!apiKey || apiKey.length < 20) {
    res.status(400).json({
      ok: false,
      error: "Google AI Studio API kalitini to'g'ri kiriting (masalan: AIza...).",
    });
    return;
  }

  try {
    const testResult = await synthesizeUzbekSpeech(
      'Salom! Google AI Studio ovozi muvaffaqiyatli ulandi.',
      'sardor',
      apiKey,
    );
    persistGeminiApiKey(apiKey);
    res.json({
      ok: true,
      geminiAvailable: true,
      modelUsed: testResult.modelUsed,
    });
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : 'Kalitni tekshirishda xatolik.';
    res.status(400).json({ ok: false, error: msg });
  }
});

app.get('/api/tts', async (req, res) => {
  const text = String(req.query.text ?? '').trim();
  const voiceParam = String(req.query.voice ?? 'sardor').toLowerCase();
  const voice: NarratorVoice = voiceParam === 'madina' ? 'madina' : 'sardor';
  trackActiveVoice(voice);

  if (!text) {
    res.status(400).json({ error: 'Text parameter is required.' });
    return;
  }

  try {
    const result = await synthesizeUzbekSpeech(text, voice);
    res.setHeader('Content-Type', result.mimeType);
    res.setHeader('Content-Length', result.buffer.length);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.buffer);
  } catch (err) {
    if (err instanceof MissingGeminiKeyError) {
      res.status(412).json({
        needsApiKey: true,
        error: 'Google AI Studio API kaliti ulanmagan.',
      });
      return;
    }
    console.error('[BUNKER GOOGLE AI STUDIO TTS ERROR]', err);
    res.status(503).json({
      error:
        err instanceof Error
          ? err.message
          : 'Google AI Studio ovoz sintezida xatolik yuz berdi.',
    });
  }
});

// Serve built PWA frontend when available
const candidateClientDist = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(__dirname, '../../../client/dist'),
];
const clientDistPath = candidateClientDist.find((p) =>
  fs.existsSync(path.join(p, 'index.html')),
);

if (clientDistPath) {
  app.use(express.static(clientDistPath));
  app.use((req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

setInterval(() => {
  gameManager.cleanupStaleRooms();
}, 30 * 60 * 1000).unref();

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(
    `[BUNKER SERVER] http://localhost:${PORT} manzilida ishga tushdi (Gemini API: ${isGeminiAvailable() ? 'ulangan' : 'lokal AI rejimi'})`,
  );
});
