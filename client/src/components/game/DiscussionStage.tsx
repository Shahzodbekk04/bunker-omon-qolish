import { useEffect, useRef, useState } from 'react';
import type { ClientGameState } from '@bunker/shared';
import { CATEGORY_META, QUICK_REACTIONS } from '@bunker/shared';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Headphones,
  MessageSquare,
  Send,
  Zap,
} from 'lucide-react';

const QUICK_DEBATE_PROMPTS = [
  'Kim eng foydasiz deb o‘ylaysiz?',
  'Kimga ovoz beramiz?',
  'Kasalligi borlarni chiqaraylik!',
  'Tahdidni kim hal qiladi?',
];

interface DiscussionStageProps {
  gameState: ClientGameState;
  voiceMode: boolean;
  onToggleVoiceMode: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (emoji: string) => void;
  onSparkDebate: () => void;
  onReadyToVote: () => void;
  onForceStartVoting: () => void;
  onOpenRoster: () => void;
  onOpenSpecial: () => void;
}

export function DiscussionStage({
  gameState,
  voiceMode,
  onToggleVoiceMode,
  onSendChat,
  onSendReaction,
  onSparkDebate,
  onReadyToVote,
  onForceStartVoting,
  onOpenRoster,
  onOpenSpecial,
}: DiscussionStageProps) {
  const [text, setText] = useState('');
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const alivePlayers = gameState.players.filter((p) => p.alive);
  const hasAliveBots = alivePlayers.some((p) => p.isBot);
  const myUnusedSpecial = gameState.selfCards.find(
    (c) => c.category === 'maxsus' && !c.used,
  );
  const allCoreRevealed = alivePlayers.every((p) =>
    p.cards.every((c) => c.category === 'maxsus' || c.revealed),
  );

  // Scroll ONLY inside the chat container, never the page viewport!
  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [gameState.chat.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSendChat(text.trim());
    setText('');
  };

  const handleMentionPlayer = (playerName: string) => {
    setText((prev) => {
      const prefix = `@${playerName}, `;
      if (prev.startsWith(prefix)) return prev;
      return `${prefix}${prev}`;
    });
    inputRef.current?.focus();
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-1.5 sm:gap-2.5">
      {/* Top Strip: Cards Revealed in This Round (tap player to @mention) */}
      <div className="vault-well shrink-0 rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2">
        <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-amber-300">
          <span className="truncate">
            {allCoreRevealed
              ? 'BARCHA KARTALAR OCHILDI (@javob):'
              : `${gameState.round}-raund kartalari (@javob):`}
          </span>
          <button
            type="button"
            onClick={onOpenRoster}
            className="shrink-0 text-cyan-300 hover:underline"
          >
            Barchasi →
          </button>
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:gap-2 sm:pb-1">
          {alivePlayers.map((p) => {
            const slot = p.cards.find(
              (c) =>
                c.category !== 'maxsus' &&
                c.revealed &&
                c.revealedRound === gameState.round,
            );
            const fallbackProf = p.cards.find(
              (c) => c.category === 'kasb' && c.revealed,
            );
            const shown = slot ?? fallbackProf;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  p.id === gameState.selfId
                    ? onOpenRoster()
                    : handleMentionPlayer(p.name)
                }
                className="shrink-0 rounded-lg border border-slate-700/80 bg-slate-900/90 px-2 py-1 text-left text-[11px] hover:border-amber-500/60 sm:px-2.5 sm:py-1.5 sm:text-xs"
              >
                <div className="font-bold text-white leading-tight">
                  {p.name}{' '}
                  {p.id !== gameState.selfId && (
                    <span className="text-[10px] font-normal text-amber-300">
                      @
                    </span>
                  )}
                </div>
                <div className="max-w-[140px] truncate text-[10px] text-slate-300 sm:max-w-[190px] sm:text-[11px]">
                  {shown?.card ? (
                    <>
                      <span className={CATEGORY_META[shown.category].colorClass}>
                        {CATEGORY_META[shown.category].shortLabel}:
                      </span>{' '}
                      {shown.card.title}
                    </>
                  ) : (
                    '—'
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Discussion Chat Hall */}
      {voiceMode ? (
        <div className="terminal-panel flex min-h-0 flex-1 flex-col items-center justify-center rounded-2xl border-emerald-500/45 p-6 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-emerald-400/50 bg-emerald-500/15 text-emerald-300">
            <Headphones className="h-8 w-8" />
          </div>
          <h3 className="mt-4 text-lg font-black text-emerald-200">
            Ovozli Muhokama Rejimi Faol
          </h3>
          <p className="mt-1.5 max-w-md text-xs text-slate-300 sm:text-sm">
            Do&apos;stlaringiz bilan ovozli aloqada bahslashing! Tayyor bo&apos;lgach pastdagi tugma orqali Ovoz berish bosqichiga o&apos;ting.
          </p>
          <button
            type="button"
            onClick={onToggleVoiceMode}
            className="mt-4 rounded-xl border border-emerald-500/50 bg-emerald-500/20 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
          >
            Matnli chatni ochish
          </button>
        </div>
      ) : (
        <section className="terminal-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-700/70 px-3 py-1.5 sm:px-4 sm:py-2">
            <div className="flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] font-black uppercase tracking-wider text-amber-300 sm:gap-2 sm:text-xs">
              <MessageSquare className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">
                {allCoreRevealed ? 'HAL QILUVCHI BAHS' : 'MUHOKAMA'} •{' '}
                {gameState.eliminateThisRound === 0
                  ? 'Tanishuv'
                  : `${gameState.eliminateThisRound} chiqadi`}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {hasAliveBots && (
                <button
                  type="button"
                  onClick={onSparkDebate}
                  title="Botlarni yanada qizg'in bahsga tortish"
                  className="inline-flex h-6 items-center gap-1 rounded-lg border border-orange-500/50 bg-orange-500/15 px-1.5 text-[10px] font-bold text-orange-300 hover:bg-orange-500/25 active:scale-95 sm:mr-1 sm:h-7 sm:px-2 sm:text-[11px]"
                >
                  <Flame className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                  <span className="hidden sm:inline">Bahsni qizdirish</span>
                </button>
              )}
              {QUICK_REACTIONS.slice(0, 4).map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  title={r.label}
                  onClick={() => onSendReaction(r.emoji)}
                  className="flex h-6 w-6 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-xs hover:border-amber-500/50 sm:h-7 sm:w-7 sm:text-sm"
                >
                  {r.emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Chat Feed (minimum readable height on mobile, internal scroll) */}
          <div
            ref={chatScrollRef}
            className="min-h-[200px] flex-1 space-y-2 overflow-y-auto p-2.5 text-xs sm:min-h-0 sm:p-3.5 sm:text-sm"
          >
            {gameState.chat.map((msg) => {
              if (msg.isSystem) {
                const sysCls =
                  msg.systemType === 'elimination'
                    ? 'border-rose-500/45 bg-rose-950/35 text-rose-200'
                    : msg.systemType === 'special'
                      ? 'border-lime-500/45 bg-lime-950/35 text-lime-200'
                      : msg.systemType === 'event'
                        ? 'border-amber-500/50 bg-amber-950/35 text-amber-200'
                        : 'border-slate-700/60 bg-slate-900/70 text-slate-300';
                return (
                  <div
                    key={msg.id}
                    className={`rounded-xl border px-3 py-1.5 text-[11px] ${sysCls}`}
                  >
                    {msg.text}
                  </div>
                );
              }

              const isMe = msg.senderId === gameState.selfId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <span
                    className={`mb-0.5 text-[10px] font-bold ${
                      msg.isBot
                        ? 'text-emerald-300'
                        : isMe
                          ? 'text-cyan-300'
                          : 'text-amber-300'
                    }`}
                  >
                    {msg.senderName} {msg.isBot ? '• AI' : ''}
                  </span>
                  <div
                    className={`max-w-[86%] rounded-2xl px-3.5 py-2 leading-relaxed ${
                      isMe
                        ? 'rounded-tr-sm border border-cyan-500/40 bg-cyan-950/40 text-slate-100'
                        : msg.isBot
                          ? 'rounded-tl-sm border border-emerald-500/35 bg-slate-900/95 text-slate-100'
                          : 'rounded-tl-sm border border-slate-700 bg-slate-800/95 text-slate-100'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Debate Prompt Chips */}
          <div className="flex shrink-0 gap-1.5 overflow-x-auto border-t border-slate-800/80 bg-slate-950/60 px-2.5 py-1 sm:px-3 sm:py-1.5">
            {QUICK_DEBATE_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onSendChat(q)}
                className="shrink-0 rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:border-amber-500/50 hover:text-amber-200 sm:px-2.5 sm:py-1 sm:text-[11px]"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <form
            onSubmit={handleSubmit}
            className="flex shrink-0 items-center gap-1.5 border-t border-slate-700/70 bg-slate-950/90 p-2 sm:gap-2 sm:p-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              maxLength={300}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Fikringizni yozing..."
              className="min-h-[38px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none sm:min-h-[42px] sm:px-3.5 sm:text-sm"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-40 sm:h-[42px] sm:w-[42px]"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Bottom Action Bar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-700/75 bg-[#0b0e14]/95 px-2.5 py-2 sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-2">
          {me?.alive && myUnusedSpecial && (
            <button
              type="button"
              onClick={onOpenSpecial}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-lime-500/50 bg-lime-500/15 px-3 py-1.5 text-xs font-bold text-lime-300 hover:bg-lime-500/25 sm:min-h-[42px] sm:px-3.5 sm:py-2"
            >
              <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              Maxsus karta
            </button>
          )}
        </div>

        <div className="flex flex-1 justify-end gap-2">
          {me?.alive && (
            <button
              type="button"
              disabled={me.readyToVote}
              onClick={onReadyToVote}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition sm:min-h-[44px] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm ${
                me.readyToVote
                  ? 'border border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                  : 'bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {me.readyToVote
                ? 'Tayyorsiz (Boshqalar kutilmoqda)'
                : gameState.eliminateThisRound === 0
                  ? 'Keyingi raundga o‘tish'
                  : 'Ovoz berishga o‘tish'}
            </button>
          )}

          {me?.isHost &&
            gameState.players.filter((p) => p.alive && !p.isBot && p.connected)
              .length > 1 && (
              <button
                type="button"
                onClick={onForceStartVoting}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-500/50 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-200 hover:bg-amber-500/25"
              >
                Majburiy o&apos;tish <ArrowRight className="h-4 w-4" />
              </button>
            )}
        </div>
      </div>
    </div>
  );
}
