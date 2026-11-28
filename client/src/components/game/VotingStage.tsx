import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientGameState } from '@bunker/shared';
import { CATEGORY_META, PERSONA_META } from '@bunker/shared';
import {
  ArrowRight,
  Bot,
  FastForward,
  Lock,
  MicOff,
  Send,
  Shield,
  Skull,
  User,
  Vote,
  Zap,
} from 'lucide-react';

interface VotingStageProps {
  gameState: ClientGameState;
  onCastVote: (targetId: string) => void;
  onForceFinalizeVoting: () => void;
  onAdvanceTieDefense: () => void;
  onFinishLastWords: () => void;
  onSendChat: (text: string) => void;
  onOpenSpecial: () => void;
}

export function VotingStage({
  gameState,
  onCastVote,
  onForceFinalizeVoting,
  onAdvanceTieDefense,
  onFinishLastWords,
  onSendChat,
  onOpenSpecial,
}: VotingStageProps) {
  const [farewellText, setFarewellText] = useState('');

  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const alivePlayers = gameState.players.filter((p) => p.alive);
  const myUnusedSpecial = gameState.selfCards.find(
    (c) => c.category === 'maxsus' && !c.used,
  );

  // TIE_DEFENSE SCREEN
  if (gameState.phase === 'TIE_DEFENSE') {
    const tiedPlayers = gameState.players.filter((p) =>
      gameState.tiedPlayerIds.includes(p.id),
    );
    const amITied = gameState.tiedPlayerIds.includes(gameState.selfId);
    const canAdvance = Boolean(me?.isHost) || amITied;

    return (
      <div className="flex h-full min-h-0 flex-col justify-between gap-3">
        <div className="terminal-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-orange-500/50">
          <div className="hazard-stripes h-2 shrink-0" />
          <div className="border-b border-slate-700/70 px-5 py-3.5">
            <h2 className="font-mono text-base font-black uppercase text-orange-300 sm:text-lg">
              TENG OVOZ! OQLOV NUTQI BOSQICHI
            </h2>
            <p className="text-xs text-slate-300">
              Quyidagi nomzodlar teng ovoz oldi. Oqlov nutqidan so&apos;ng faqat ular orasida qayta ovoz beriladi.
            </p>
          </div>

          <div className="grid flex-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2">
            {tiedPlayers.map((p) => {
              const defenseMsg = [...gameState.chat]
                .reverse()
                .find((m) => !m.isSystem && m.senderId === p.id);
              return (
                <div
                  key={p.id}
                  className="vault-steel-plate flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-black text-white">
                        {p.name}
                      </span>
                      <span className="rounded-full border border-orange-400/50 bg-orange-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-orange-300">
                        NOMZOD
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1 text-xs">
                      {p.cards
                        .filter((c) => c.revealed && c.category !== 'maxsus')
                        .map((c) => (
                          <div key={c.category} className="text-slate-200">
                            <b className={CATEGORY_META[c.category].colorClass}>
                              {CATEGORY_META[c.category].shortLabel}:
                            </b>{' '}
                            {c.card?.title}
                          </div>
                        ))}
                    </div>
                  </div>

                  {defenseMsg && (
                    <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-950/25 p-2.5 text-xs text-amber-100">
                      &ldquo;{defenseMsg.text}&rdquo;
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="shrink-0 space-y-2 border-t border-slate-700/70 bg-slate-950/85 p-4">
            {amITied && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!farewellText.trim()) return;
                  onSendChat(farewellText.trim());
                  setFarewellText('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  maxLength={240}
                  value={farewellText}
                  onChange={(e) => setFarewellText(e.target.value)}
                  placeholder="Oqlov nutqingizni yozing..."
                  className="min-h-[40px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                />
                <button
                  type="submit"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}

            {canAdvance && (
              <button
                type="button"
                onClick={onAdvanceTieDefense}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-orange-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-orange-400"
              >
                <Vote className="h-4 w-4" />
                Qayta ovoz berishni boshlash
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ELIMINATION_LAST_WORDS SCREEN
  if (gameState.phase === 'ELIMINATION_LAST_WORDS') {
    const eliminatedList = gameState.players.filter((p) =>
      gameState.lastEliminatedIds.includes(p.id),
    );
    const amEliminated = gameState.lastEliminatedIds.includes(gameState.selfId);
    const canFinish = Boolean(me?.isHost) || amEliminated;
    const canUseLastWordsSpecial =
      amEliminated &&
      myUnusedSpecial &&
      ['revenge_transfer_health', 'immunity_shield', 'cancel_vote_revote'].includes(
        myUnusedSpecial.card.specialEffectId ?? '',
      );

    return (
      <div className="flex h-full min-h-0 flex-col justify-between gap-3">
        <div className="terminal-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-rose-500/55">
          <div className="hazard-stripes-red h-2 shrink-0" />
          <div className="border-b border-slate-700/70 px-5 py-3.5">
            <div className="flex items-center gap-2 text-rose-400">
              <Skull className="h-5 w-5" />
              <h2 className="font-mono text-base font-black uppercase sm:text-lg">
                SHLYUZ OCHILDI — SO&apos;NGGI SO&apos;Z
              </h2>
            </div>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2">
              {eliminatedList.map((p) => {
                const lastMsg = [...gameState.chat]
                  .reverse()
                  .find((m) => !m.isSystem && m.senderId === p.id);
                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-rose-500/45 bg-rose-950/25 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-black text-white">
                        {p.name}
                      </span>
                      <span className="rounded-full bg-rose-500/25 px-2.5 py-0.5 font-mono text-[10px] font-black text-rose-200">
                        CHETLASHTIRILDI
                      </span>
                    </div>
                    {lastMsg && (
                      <p className="mt-2 rounded-xl bg-black/35 p-2.5 text-xs text-rose-100">
                        &ldquo;{lastMsg.text}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {gameState.lastVoteBreakdown.length > 0 && (
              <div className="vault-well rounded-xl p-3.5">
                <div className="mb-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Ovoz berish natijasi (Kim kimga ovoz berdi):
                </div>
                <div className="grid gap-1.5 text-xs sm:grid-cols-2">
                  {gameState.lastVoteBreakdown.map((v, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-lg bg-slate-900/80 px-2.5 py-1.5"
                    >
                      <span className="font-semibold text-slate-200">
                        {v.voterName}
                      </span>
                      <span className="text-rose-300">
                        → {v.targetName}
                        {v.weight > 1 ? ` (${v.weight}x)` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="shrink-0 space-y-2 border-t border-slate-700/70 bg-slate-950/90 p-4">
            {amEliminated && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!farewellText.trim()) return;
                  onSendChat(farewellText.trim());
                  setFarewellText('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  maxLength={240}
                  value={farewellText}
                  onChange={(e) => setFarewellText(e.target.value)}
                  placeholder="So'nggi so'zingizni yozing..."
                  className="min-h-[40px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-white"
                />
                <button
                  type="submit"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500 text-white"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            )}

            <div className="flex flex-wrap gap-2">
              {canUseLastWordsSpecial && (
                <button
                  type="button"
                  onClick={onOpenSpecial}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-lime-400 px-4 py-2 text-xs font-black text-slate-950 hover:bg-lime-300"
                >
                  <Zap className="h-4 w-4" />
                  Maxsus karta ({myUnusedSpecial.card.title})
                </button>
              )}

              {canFinish && (
                <button
                  type="button"
                  onClick={onFinishLastWords}
                  className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400"
                >
                  <FastForward className="h-4 w-4" />
                  Keyingi bosqichga o&apos;tish
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // MAIN VOTING / TIE_REVOTE SCREEN
  const isRevote = gameState.phase === 'TIE_REVOTE';
  const candidates = alivePlayers.filter((p) => {
    if (isRevote && !gameState.tiedPlayerIds.includes(p.id)) return false;
    return true;
  });

  const votedCount = alivePlayers.filter((p) => p.hasVoted).length;
  const totalVoters = alivePlayers.filter((p) => !p.isSilenced).length;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* Voting Header */}
      <div className="terminal-panel relative shrink-0 overflow-hidden rounded-2xl border-rose-500/50 px-4 py-3">
        <div className="hazard-stripes-red absolute inset-x-0 top-0 h-1.5" />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 font-mono text-sm font-black uppercase text-rose-300 sm:text-base">
              <Vote className="h-5 w-5" />
              {isRevote
                ? 'QAYTA OVOZ BERISH TERMINALI'
                : `OVOZ BERISH TERMINALI — ${gameState.eliminateThisRound} KISHI CHIQARILADI`}
            </h2>
            <p className="text-xs text-slate-300">
              {!me?.alive
                ? 'Siz kuzatuvchisiz — ovoz berish yakunlanishini kuting.'
                : me.isSilenced
                  ? "Sizning ovoz berish huquqingiz bu raundda o'chirilgan!"
                  : gameState.selfVotedForId
                    ? "Ovozingiz qabul qilindi. Boshqalar ovoz berguncha o'zgartirishingiz ham mumkin."
                    : 'Bunkerdan chiqarilishi kerak bo‘lgan nomzodni tanlang:'}
            </p>
          </div>

          <div className="rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 py-1.5 font-mono text-xs font-black text-rose-200">
            Ovoz berdi: {votedCount} / {totalVoters}
          </div>
        </div>
      </div>

      {/* Candidates Grid */}
      <div className="grid min-h-0 flex-1 gap-3 overflow-y-auto pr-0.5 sm:grid-cols-2 lg:grid-cols-3">
        {candidates.map((p) => {
          const isMe = p.id === gameState.selfId;
          const isMyVote = gameState.selfVotedForId === p.id;
          const canVoteFor =
            Boolean(me?.alive) &&
            !me?.isSilenced &&
            !isMe &&
            !p.hasImmunity;
          const persona = p.persona ? PERSONA_META[p.persona] : null;
          const revealedCore = p.cards.filter(
            (c) => c.revealed && c.category !== 'maxsus',
          );

          return (
            <motion.div
              key={p.id}
              layout
              className={`vault-steel-plate flex flex-col justify-between rounded-2xl p-3.5 transition ${
                isMyVote
                  ? 'border-rose-400 ring-2 ring-rose-500/40'
                  : p.hasImmunity
                    ? 'border-emerald-500/50'
                    : ''
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 border-b border-slate-700/70 pb-2">
                  <div className="flex min-w-0 items-center gap-2">
                    {p.isBot ? (
                      <Bot className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <User className="h-4 w-4 shrink-0 text-cyan-400" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-sm font-black text-white">
                        {p.name} {isMe && <span className="text-cyan-300">(Siz)</span>}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {p.isBot && persona ? `AI • ${persona.label}` : 'O‘yinchi'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-1">
                    {p.hasImmunity && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                        <Shield className="h-3 w-3" /> IMMUNITET
                      </span>
                    )}
                    {p.voteWeight > 1 && (
                      <span className="rounded-full bg-lime-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-lime-300">
                        2x
                      </span>
                    )}
                    {p.isSilenced && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] text-rose-300">
                        <MicOff className="h-2.5 w-2.5" />
                      </span>
                    )}
                    {p.votesReceivedCount > 0 && (
                      <span className="rounded-full bg-rose-500 px-2 py-0.5 font-mono text-[10px] font-black text-white">
                        {p.votesReceivedCount} ovoz
                      </span>
                    )}
                  </div>
                </div>

                {/* Compact Revealed Cards Summary */}
                <div className="mt-2.5 space-y-1 text-xs">
                  {revealedCore.length === 0 ? (
                    <div className="flex items-center gap-1 text-slate-500">
                      <Lock className="h-3 w-3" /> Hali karta ochilmagan
                    </div>
                  ) : (
                    revealedCore.map((slot) => (
                      <div
                        key={slot.category}
                        className="flex items-start justify-between gap-2 rounded-lg bg-black/30 px-2 py-1"
                      >
                        <span
                          className={`shrink-0 font-semibold ${
                            CATEGORY_META[slot.category].colorClass
                          }`}
                        >
                          {CATEGORY_META[slot.category].shortLabel}:
                        </span>
                        <span className="text-right text-slate-200">
                          {slot.card?.title}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {canVoteFor && (
                <button
                  type="button"
                  onClick={() => onCastVote(p.id)}
                  className={`mt-3 flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black transition ${
                    isMyVote
                      ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                      : 'border border-rose-500/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30'
                  }`}
                >
                  <Vote className="h-4 w-4" />
                  {isMyVote ? 'Tanlangan ✓' : 'Haydashga ovoz berish'}
                </button>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Voting Controls */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/75 bg-[#0b0e14]/95 px-4 py-2.5">
        {me?.alive && myUnusedSpecial ? (
          <button
            type="button"
            onClick={onOpenSpecial}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-lime-500/50 bg-lime-500/15 px-3.5 py-2 text-xs font-bold text-lime-300 hover:bg-lime-500/25"
          >
            <Zap className="h-4 w-4" />
            Maxsus karta ({myUnusedSpecial.card.title})
          </button>
        ) : (
          <div className="text-xs text-slate-400">
            Barcha ovoz bergach natija e&apos;lon qilinadi.
          </div>
        )}

        {me?.isHost && votedCount > 0 && (
          <button
            type="button"
            onClick={onForceFinalizeVoting}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
          >
            Ovoz berishni yakunlash <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
