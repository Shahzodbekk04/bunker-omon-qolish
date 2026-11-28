import { useState } from 'react';
import { motion } from 'framer-motion';
import type {
  BotDifficulty,
  ClientGameState,
  RoomSettings,
} from '@bunker/shared';
import { BOT_DIFFICULTY_LABELS, PERSONA_META } from '@bunker/shared';
import {
  Bot,
  Check,
  Copy,
  Crown,
  Play,
  Plus,
  Settings2,
  Sparkles,
  Trash2,
  User,
  Users,
} from 'lucide-react';

interface LobbyScreenProps {
  gameState: ClientGameState;
  errorMsg: string | null;
  onUpdateSettings: (patch: Partial<RoomSettings>) => void;
  onAddBot: () => void;
  onFillBots: () => void;
  onRemovePlayer: (targetId: string) => void;
  onStartGame: () => void;
}

export function LobbyScreen({
  gameState,
  errorMsg,
  onUpdateSettings,
  onAddBot,
  onFillBots,
  onRemovePlayer,
  onStartGame,
}: LobbyScreenProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const isHost = Boolean(me?.isHost);
  const s = gameState.settings;

  const inviteUrl = `${window.location.origin}/?room=${gameState.roomCode}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(gameState.roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6">
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: Room Code + Roster */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="terminal-panel rounded-2xl p-5 lg:col-span-7"
        >
          {/* Room Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 pb-4">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-amber-400">
                XONA KODI (DO&apos;STLARNI TAKLIF QILING)
              </span>
              <div className="mt-1 flex items-center gap-2.5">
                <span className="rounded-xl border border-amber-500/50 bg-slate-950 px-4 py-1.5 font-mono text-2xl font-black tracking-[0.25em] text-amber-300">
                  {gameState.roomCode}
                </span>
                <button
                  type="button"
                  onClick={copyCode}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 text-xs font-semibold text-slate-200 hover:border-amber-500/50"
                >
                  {copiedCode ? (
                    <Check className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Copy className="h-4 w-4 text-amber-400" />
                  )}
                  Kodni nusxalash
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={copyLink}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-cyan-500/50 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
            >
              {copiedLink ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              {copiedLink ? 'Havola nusxalandi!' : 'Taklif havolasini nusxalash'}
            </button>
          </div>

          {/* Players List Header */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">
                Ishtirokchilar ({gameState.players.length} / {s.maxPlayers})
              </h2>
            </div>

            {isHost && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={gameState.players.length >= s.maxPlayers}
                  onClick={onAddBot}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" /> AI Bot qo&apos;shish
                </button>
                <button
                  type="button"
                  disabled={gameState.players.length >= s.maxPlayers}
                  onClick={onFillBots}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-500/25 disabled:opacity-40"
                >
                  <Bot className="h-3.5 w-3.5" /> Botlar bilan to&apos;ldirish
                </button>
              </div>
            )}
          </div>

          {/* Roster Cards */}
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {gameState.players.map((p) => {
              const persona = p.persona ? PERSONA_META[p.persona] : null;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 ${
                    p.id === gameState.selfId
                      ? 'border-amber-500/60 bg-amber-950/25'
                      : 'border-slate-700/70 bg-slate-900/75'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        p.isBot
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                      }`}
                    >
                      {p.isBot ? (
                        <Bot className="h-4 w-4" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-sm font-bold text-white">
                          {p.name}
                        </span>
                        {p.isHost && (
                          <Crown
                            className="h-3.5 w-3.5 shrink-0 text-amber-400"
                            aria-label="Xona egasi"
                          />
                        )}
                        {p.id === gameState.selfId && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            Siz
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {p.isBot && persona ? (
                          <span className="text-emerald-300/90">
                            AI • {persona.label}
                          </span>
                        ) : p.connected ? (
                          <span className="text-cyan-300/90">Onlayn</span>
                        ) : (
                          <span className="text-rose-400">Uzilgan</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isHost && p.id !== gameState.selfId && (
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(p.id)}
                      title="Chiqarish"
                      className="rounded-lg border border-slate-700 p-1.5 text-slate-400 hover:border-rose-500/50 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {gameState.players.length < 4 && (
            <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-950/20 px-3 py-2 text-xs text-amber-200">
              O&apos;yinni boshlash uchun kamida 4 nafar ishtirokchi kerak. Yana{' '}
              <b>{4 - gameState.players.length}</b> nafar do&apos;st yoki AI bot qo&apos;shing.
            </p>
          )}
        </motion.section>

        {/* Right: Settings & Start */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="terminal-panel flex flex-col justify-between rounded-2xl p-5 lg:col-span-5"
        >
          <div>
            <div className="flex items-center gap-2 border-b border-slate-700/70 pb-3">
              <Settings2 className="h-5 w-5 text-amber-400" />
              <h2 className="font-mono text-base font-bold text-white">
                BUNKER SOZLAMALARI
              </h2>
            </div>

            <div className="mt-4 space-y-4 text-xs sm:text-sm">
              {/* Max players */}
              <div>
                <div className="flex justify-between text-slate-300">
                  <span>Maksimal o&apos;yinchilar:</span>
                  <span className="font-mono font-bold text-amber-300">
                    {s.maxPlayers} kishi
                  </span>
                </div>
                <input
                  type="range"
                  min={Math.max(4, gameState.players.length)}
                  max={12}
                  disabled={!isHost}
                  value={s.maxPlayers}
                  onChange={(e) => {
                    const nextMax = Number(e.target.value);
                    onUpdateSettings({
                      maxPlayers: nextMax,
                      bunkerCapacity: Math.min(
                        s.bunkerCapacity,
                        Math.max(2, Math.floor(nextMax / 2)),
                      ),
                    });
                  }}
                  className="mt-1 w-full accent-amber-400 disabled:opacity-50"
                />
              </div>

              {/* Bunker capacity */}
              <div>
                <div className="flex justify-between text-slate-300">
                  <span>Bunker sig&apos;imi (omon qoladiganlar):</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {s.bunkerCapacity} o&apos;rin
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={Math.max(2, s.maxPlayers - 1)}
                  disabled={!isHost}
                  value={s.bunkerCapacity}
                  onChange={(e) =>
                    onUpdateSettings({ bunkerCapacity: Number(e.target.value) })
                  }
                  className="mt-1 w-full accent-emerald-400 disabled:opacity-50"
                />
              </div>

              {/* No-Timer Info */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200">
                <b>Vaqt cheklovisiz rejim:</b> Karta ochish, muhokama va ovoz berishda taymer yo&apos;q — bemalol o&apos;ylab qaror qiling.
              </div>

              {/* Bot Difficulty */}
              <div>
                <label className="block text-[11px] text-slate-400">
                  AI Botlar qiyinlik darajasi
                </label>
                <div className="mt-1.5 grid grid-cols-3 gap-1.5">
                  {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateSettings({ botDifficulty: lvl })}
                      className={`rounded-lg border px-2 py-2 text-xs font-bold transition ${
                        s.botDifficulty === lvl
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-700 bg-slate-900/70 text-slate-400'
                      } disabled:opacity-60`}
                    >
                      {BOT_DIFFICULTY_LABELS[lvl].split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-2 pt-1">
                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 px-3 py-2.5">
                  <span className="text-xs text-slate-200">
                    1-raundda ham ovoz berish bo&apos;lsin
                  </span>
                  <input
                    type="checkbox"
                    disabled={!isHost}
                    checked={s.round1Voting}
                    onChange={(e) =>
                      onUpdateSettings({ round1Voting: e.target.checked })
                    }
                    className="h-4 w-4 accent-amber-400"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-700/70 bg-slate-900/60 px-3 py-2.5">
                  <div className="flex items-center gap-1.5 text-xs text-slate-200">
                    <Sparkles className="h-3.5 w-3.5 text-lime-400" />
                    <span>
                      Gemini AI nutqlari{' '}
                      <span className="text-[10px] text-slate-400">
                        ({gameState.geminiEnabledOnServer ? 'Serverda tayyor' : 'Lokal AI faol'})
                      </span>
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    disabled={!isHost || !gameState.geminiEnabledOnServer}
                    checked={s.useGeminiBots && gameState.geminiEnabledOnServer}
                    onChange={(e) =>
                      onUpdateSettings({ useGeminiBots: e.target.checked })
                    }
                    className="h-4 w-4 accent-lime-400 disabled:opacity-40"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="mt-5">
            {errorMsg && (
              <p className="mb-2.5 rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
                {errorMsg}
              </p>
            )}

            {isHost ? (
              <button
                type="button"
                disabled={gameState.players.length < 4}
                onClick={onStartGame}
                className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-5 py-3 text-base font-black text-slate-950 shadow-xl shadow-amber-500/20 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Play className="h-5 w-5 fill-current" />
                O&apos;YINNI BOSHLASH
              </button>
            ) : (
              <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-4 py-3 text-center text-xs font-semibold text-amber-300">
                Xona egasi o&apos;yinni boshlashini kutmoqda...
              </div>
            )}
          </div>
        </motion.section>
      </div>
    </main>
  );
}
