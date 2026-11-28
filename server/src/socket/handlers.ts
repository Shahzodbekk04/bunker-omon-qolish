import type { Server, Socket } from 'socket.io';
import type {
  BotDifficulty,
  CoreCardCategory,
  RoomSettings,
  SpecialActionRequest,
} from '@bunker/shared';
import type { GameManager } from '../engine/GameManager.js';

interface SocketSession {
  roomCode?: string;
  playerId?: string;
}

type AckFn = (res: { ok: boolean; error?: string; awaitingChoice?: boolean }) => void;

export function registerSocketHandlers(
  io: Server,
  gameManager: GameManager,
): void {
  const sessions = new Map<string, SocketSession>();

  function reply(ack: AckFn | undefined, payload: { ok: boolean; error?: string; awaitingChoice?: boolean }) {
    if (typeof ack === 'function') ack(payload);
  }

  function getSessionContext(socket: Socket) {
    const sess = sessions.get(socket.id);
    if (!sess?.roomCode || !sess.playerId) return null;
    const room = gameManager.getRoom(sess.roomCode);
    if (!room) return null;
    return { room, playerId: sess.playerId };
  }

  io.on('connection', (socket) => {
    sessions.set(socket.id, {});

    socket.on(
      'create_room',
      (
        payload: { playerName: string; settings?: Partial<RoomSettings> },
        ack?: AckFn,
      ) => {
        const name = String(payload?.playerName || '').trim();
        if (!name) {
          reply(ack, { ok: false, error: 'Ismingizni kiriting!' });
          return;
        }
        const { room, joined } = gameManager.createRoom(
          name,
          socket.id,
          payload?.settings,
        );
        sessions.set(socket.id, {
          roomCode: room.roomCode,
          playerId: joined.playerId,
        });
        socket.join(room.roomCode);
        socket.emit('room_joined', joined);
        socket.emit(
          'room_state',
          gameManager.toClientState(room, joined.playerId),
        );
        reply(ack, { ok: true });
      },
    );

    socket.on(
      'create_solo',
      (
        payload: {
          playerName: string;
          playerCount?: number;
          botDifficulty?: BotDifficulty;
          bunkerCapacity?: number;
        },
        ack?: AckFn,
      ) => {
        const name = String(payload?.playerName || '').trim() || "O'yinchi";
        const maxPlayers = Math.max(
          4,
          Math.min(12, payload?.playerCount ?? 6),
        );
        const bunkerCapacity = Math.max(
          2,
          Math.min(
            maxPlayers - 1,
            payload?.bunkerCapacity ?? Math.floor(maxPlayers / 2),
          ),
        );
        const { room, joined } = gameManager.createRoom(name, socket.id, {
          maxPlayers,
          bunkerCapacity,
          botDifficulty: payload?.botDifficulty ?? 'medium',
        });
        sessions.set(socket.id, {
          roomCode: room.roomCode,
          playerId: joined.playerId,
        });
        socket.join(room.roomCode);
        socket.emit('room_joined', joined);
        gameManager.fillWithBots(room, joined.playerId, true);
        gameManager.startGame(room, joined.playerId);
        reply(ack, { ok: true });
      },
    );

    socket.on(
      'join_room',
      (
        payload: {
          roomCode: string;
          playerName: string;
          playerToken?: string;
        },
        ack?: AckFn,
      ) => {
        const code = String(payload?.roomCode || '').trim().toUpperCase();
        const name = String(payload?.playerName || '').trim();
        if (!code) {
          reply(ack, { ok: false, error: 'Xona kodini kiriting!' });
          return;
        }
        if (!name && !payload?.playerToken) {
          reply(ack, { ok: false, error: 'Ismingizni kiriting!' });
          return;
        }
        const res = gameManager.joinRoom(
          code,
          name || "O'yinchi",
          socket.id,
          payload?.playerToken,
        );
        if (!res.ok) {
          reply(ack, { ok: false, error: res.error });
          return;
        }

        sessions.set(socket.id, {
          roomCode: res.room.roomCode,
          playerId: res.joined.playerId,
        });
        socket.join(res.room.roomCode);
        socket.emit('room_joined', res.joined);
        socket.emit(
          'room_state',
          gameManager.toClientState(res.room, res.joined.playerId),
        );
        reply(ack, { ok: true });
      },
    );

    socket.on(
      'update_settings',
      (payload: { settings: Partial<RoomSettings> }, ack?: AckFn) => {
        const ctx = getSessionContext(socket);
        if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
        reply(ack, gameManager.updateSettings(ctx.room, ctx.playerId, payload.settings));
      },
    );

    socket.on('add_bot', (_payload: unknown, ack?: AckFn) => {
      const ctx = getSessionContext(socket);
      if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
      reply(ack, gameManager.addBot(ctx.room, ctx.playerId));
    });

    socket.on('fill_bots', (_payload: unknown, ack?: AckFn) => {
      const ctx = getSessionContext(socket);
      if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
      reply(ack, gameManager.fillWithBots(ctx.room, ctx.playerId));
    });

    socket.on(
      'remove_player',
      (payload: { targetPlayerId: string }, ack?: AckFn) => {
        const ctx = getSessionContext(socket);
        if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
        reply(
          ack,
          gameManager.removePlayer(
            ctx.room,
            ctx.playerId,
            payload.targetPlayerId,
          ),
        );
      },
    );

    socket.on('start_game', (_payload: unknown, ack?: AckFn) => {
      const ctx = getSessionContext(socket);
      if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
      reply(ack, gameManager.startGame(ctx.room, ctx.playerId));
    });

    socket.on('return_to_lobby', (_payload: unknown, ack?: AckFn) => {
      const ctx = getSessionContext(socket);
      if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
      reply(ack, gameManager.returnToLobby(ctx.room, ctx.playerId));
    });

    socket.on('intro_ready', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.markIntroReady(ctx.room, ctx.playerId);
    });

    socket.on('skip_event', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.skipRoundEvent(ctx.room, ctx.playerId);
    });

    socket.on(
      'reveal_card',
      (payload: { category: CoreCardCategory }, ack?: AckFn) => {
        const ctx = getSessionContext(socket);
        if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
        reply(ack, gameManager.revealCard(ctx.room, ctx.playerId, payload.category));
      },
    );

    socket.on('finish_turn', (_payload: unknown, ack?: AckFn) => {
      const ctx = getSessionContext(socket);
      if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
      reply(ack, gameManager.finishSpeechTurn(ctx.room, ctx.playerId));
    });

    socket.on('ready_to_vote', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.markReadyToVote(ctx.room, ctx.playerId);
    });

    socket.on('force_start_voting', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.forceStartVoting(ctx.room, ctx.playerId);
    });

    socket.on('cast_vote', (payload: { targetId: string }, ack?: AckFn) => {
      const ctx = getSessionContext(socket);
      if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
      reply(ack, gameManager.castVote(ctx.room, ctx.playerId, payload.targetId));
    });

    socket.on('force_finalize_voting', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.forceFinalizeVoting(ctx.room, ctx.playerId);
    });

    socket.on('advance_tie_defense', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.advanceTieDefense(ctx.room, ctx.playerId);
    });

    socket.on('finish_last_words', () => {
      const ctx = getSessionContext(socket);
      if (ctx) gameManager.finishLastWords(ctx.room, ctx.playerId);
    });

    socket.on(
      'use_special_card',
      (payload: { request?: SpecialActionRequest }, ack?: AckFn) => {
        const ctx = getSessionContext(socket);
        if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
        reply(
          ack,
          gameManager.useSpecialCard(
            ctx.room,
            ctx.playerId,
            payload?.request ?? {},
          ),
        );
      },
    );

    socket.on(
      'send_chat',
      (payload: { text: string; sticker?: string }, ack?: AckFn) => {
        const ctx = getSessionContext(socket);
        if (!ctx) return reply(ack, { ok: false, error: 'Xonaga ulanmagansiz.' });
        reply(
          ack,
          gameManager.sendChat(
            ctx.room,
            ctx.playerId,
            payload?.text || '',
            payload?.sticker,
          ),
        );
      },
    );

    socket.on('send_reaction', (payload: { emoji: string }) => {
      const ctx = getSessionContext(socket);
      if (ctx && payload?.emoji) {
        gameManager.sendReaction(ctx.room, ctx.playerId, payload.emoji);
      }
    });

    socket.on('spark_debate', () => {
      const ctx = getSessionContext(socket);
      if (ctx) {
        gameManager.sparkDebate(ctx.room, ctx.playerId);
      }
    });

    socket.on('leave_room', () => {
      sessions.set(socket.id, {});
    });

    socket.on('disconnect', () => {
      sessions.delete(socket.id);
      gameManager.handleDisconnect(socket.id);
    });
  });
}
