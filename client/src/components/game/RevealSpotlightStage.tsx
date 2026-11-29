import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ClientGameState } from '@bunker/shared';
import { CATEGORY_META, PERSONA_META, QUICK_REACTIONS } from '@bunker/shared';
import {
  Bot,
  Check,
  CheckCircle2,
  Layers,
  Lock,
  Mic,
  Send,
  User,
  Zap,
} from 'lucide-react';
import { CategoryIcon } from '../common/CategoryIcon';

interface RevealSpotlightStageProps {
  gameState: ClientGameState;
  onOpenMyCards: () => void;
  onFinishTurn: () => void;
  onSendChat: (text: string) => void;
  onSendReaction: (emoji: string) => void;
  onOpenSpecial: () => void;
}

export function RevealSpotlightStage({
  gameState,
  onOpenMyCards,
  onFinishTurn,
  onSendChat,
  onSendReaction,
  onOpenSpecial,
}: RevealSpotlightStageProps) {
  const [speechText, setSpeechText] = useState('');

  const alivePlayers = gameState.players.filter((p) => p.alive);
  const speaker =
    gameState.players.find((p) => p.id === gameState.currentTurnPlayerId) ??
    alivePlayers[0];

  if (!speaker) return null;

  const isMyTurn = speaker.id === gameState.selfId;
  const persona = speaker.persona ? PERSONA_META[speaker.persona] : null;

  // Find ONLY the card revealed in THIS round
  const thisRoundSlot = speaker.cards.find(
    (c) =>
      c.category !== 'maxsus' &&
      c.revealed &&
      c.revealedRound === gameState.round,
  );

  // Earlier revealed cards (from previous rounds) shown as slim compact chips
  const earlierSlots = speaker.cards.filter(
    (c) =>
      c.category !== 'maxsus' &&
      c.revealed &&
      c.revealedRound !== gameState.round,
  );

  // Latest speech bubble from this speaker
  const speakerLatestChat = [...gameState.chat]
    .reverse()
    .find((m) => !m.isSystem && m.senderId === speaker.id);

  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const myUnusedSpecial = gameState.selfCards.find(
    (c) => c.category === 'maxsus' && !c.used,
  );

  const handleSendSpeech = (e: React.FormEvent) => {
    e.preventDefault();
    if (!speechText.trim()) return;
    onSendChat(speechText.trim());
    setSpeechText('');
  };

  return (
    <div className="flex min-h-full flex-col justify-between gap-2 sm:gap-3 md:h-full md:min-h-0">
      {/* Top Turn Queue Strip */}
      <div className="vault-well flex shrink-0 items-center gap-1.5 overflow-x-auto rounded-xl px-2.5 py-1.5 sm:px-3 sm:py-2">
        <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Navbat:
        </span>
        {alivePlayers.map((p) => {
          const isCurrent = p.id === speaker.id;
          return (
            <div
              key={p.id}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                isCurrent
                  ? 'border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                  : p.hasRevealedThisRound
                    ? 'border-emerald-500/40 bg-emerald-950/35 text-emerald-300'
                    : 'border-slate-700/70 bg-slate-900/70 text-slate-400'
              }`}
            >
              {p.hasRevealedThisRound && !isCurrent ? (
                <Check className="h-3 w-3" />
              ) : isCurrent ? (
                <Mic className="h-3 w-3 animate-pulse" />
              ) : null}
              <span>{p.name}</span>
            </div>
          );
        })}
      </div>

      {/* Center Speaker Spotlight Console */}
      <div className="bunker-spotlight-glow flex flex-1 items-center justify-center rounded-3xl md:min-h-0">
        <motion.div
          key={`${speaker.id}-${thisRoundSlot?.category ?? 'waiting'}`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="terminal-panel bunker-rivets relative flex w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-amber-500/55"
        >
          <div className="hazard-stripes h-2.5 shrink-0" />

          {/* Speaker Identity Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 ${
                  speaker.isBot
                    ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                    : 'border-amber-400/60 bg-amber-500/15 text-amber-300'
                }`}
              >
                {speaker.isBot ? (
                  <Bot className="h-5 w-5" />
                ) : (
                  <User className="h-5 w-5" />
                )}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-black text-white sm:text-xl">
                    {speaker.name}
                  </h2>
                  {isMyTurn && (
                    <span className="rounded-md bg-cyan-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-cyan-300">
                      Sizning galingiz
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400">
                  {speaker.isBot && persona
                    ? `AI • ${persona.label}`
                    : 'Jonli ishtirokchi'}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/15 px-3 py-1 font-mono text-[11px] font-black text-amber-300">
              <Mic className="h-3.5 w-3.5 animate-pulse" />
              {thisRoundSlot ? 'OCHILGAN KARTA' : 'KARTA OCHILMOQDA'}
            </span>
          </div>

          {/* Spotlight Body */}
          <div className="p-3 sm:p-6">
            {isMyTurn && !thisRoundSlot ? (
              /* Your turn to go into My Cards Locker to pick & reveal */
              <div className="vault-well flex flex-col items-center rounded-2xl p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-amber-400/60 bg-amber-500/15 text-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.25)]">
                  <Layers className="h-7 w-7" />
                </div>
                <h3 className="mt-3 text-lg font-black text-white">
                  {gameState.round === 1
                    ? '1-raund: "Kasb" kartangizni oching'
                    : `${gameState.round}-raund: 1 ta yopiq kartangizni oching`}
                </h3>
                <p className="mt-1 max-w-md text-xs text-slate-300 sm:text-sm">
                  Shaxsiy kartalar bo&apos;limiga kirib o&apos;zingizga qulay kartani tanlang va oching.
                </p>
                <button
                  type="button"
                  onClick={onOpenMyCards}
                  className="mt-5 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-3 text-sm font-black text-slate-950 shadow-xl shadow-amber-500/25 transition hover:brightness-110"
                >
                  <Layers className="h-5 w-5" />
                  Kartalarim bo&apos;limiga kirish
                </button>
              </div>
            ) : thisRoundSlot && thisRoundSlot.card ? (
              /* Spotlight ONLY the single card revealed in THIS turn */
              <motion.div
                initial={{ rotateY: -90, opacity: 0 }}
                animate={{ rotateY: 0, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 210, damping: 20 }}
                className={`rounded-2xl border-2 p-5 shadow-2xl ${
                  CATEGORY_META[thisRoundSlot.category].bgClass
                } ${CATEGORY_META[thisRoundSlot.category].borderClass}`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex items-center gap-2 rounded-lg bg-black/40 px-2.5 py-1 font-mono text-xs font-black uppercase ${
                      CATEGORY_META[thisRoundSlot.category].colorClass
                    }`}
                  >
                    <CategoryIcon
                      category={thisRoundSlot.category}
                      className="h-4 w-4"
                    />
                    {CATEGORY_META[thisRoundSlot.category].label}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-300">
                    {gameState.round}-raund kartasi
                  </span>
                </div>

                <h3 className="mt-3 text-xl font-black text-white sm:text-2xl">
                  {thisRoundSlot.card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-200">
                  {thisRoundSlot.card.description}
                </p>
              </motion.div>
            ) : (
              /* Waiting for other player / bot to open their card */
              <div className="vault-well flex flex-col items-center justify-center rounded-2xl py-10 text-center">
                <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl border border-amber-500/40 bg-amber-500/10 text-amber-400">
                  <Lock className="h-7 w-7" />
                </div>
                <p className="mt-3 font-mono text-sm font-bold text-amber-200">
                  {speaker.name} yopiq kartasini tanlamoqda...
                </p>
              </div>
            )}

            {/* Speaker's Speech Bubble (single line/box, no chat jumping) */}
            {speakerLatestChat && (
              <div className="mt-3 rounded-xl border border-emerald-500/35 bg-emerald-950/25 px-4 py-2.5 text-xs leading-relaxed text-emerald-100 sm:text-sm">
                <span className="font-bold text-emerald-300">
                  {speaker.name}:{' '}
                </span>
                &ldquo;{speakerLatestChat.text}&rdquo;
              </div>
            )}

            {/* Earlier Revealed Cards Summary Chips */}
            {earlierSlots.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400">
                  Oldingi kartalari:
                </span>
                {earlierSlots.map((slot) => (
                  <span
                    key={slot.category}
                    className="rounded-lg border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-[11px] text-slate-200"
                  >
                    <b className={CATEGORY_META[slot.category].colorClass}>
                      {CATEGORY_META[slot.category].shortLabel}:
                    </b>{' '}
                    {slot.card?.title}
                  </span>
                ))}
              </div>
            )}

            {/* My Turn Post-Reveal Speech & Finish Turn Controls */}
            {isMyTurn && thisRoundSlot && (
              <div className="mt-4 space-y-2.5 border-t border-slate-700/70 pt-3.5">
                <form onSubmit={handleSendSpeech} className="flex gap-2">
                  <input
                    type="text"
                    maxLength={240}
                    value={speechText}
                    onChange={(e) => setSpeechText(e.target.value)}
                    placeholder="O'zingizni himoya qiling (chatga yozing, ixtiyoriy)..."
                    className="min-h-[42px] flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!speechText.trim()}
                    className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-600 bg-slate-800 text-amber-300 hover:border-amber-400 disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>

                <button
                  type="button"
                  onClick={onFinishTurn}
                  className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-5 w-5" />
                  Nutqni tugatish (Keyingi o&apos;yinchi)
                </button>
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {/* Bottom Compact Quick Reactions & Special Card Shortcut */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#0b0e14]/90 px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {QUICK_REACTIONS.slice(0, 6).map((r) => (
            <button
              key={r.emoji}
              type="button"
              title={r.label}
              onClick={() => onSendReaction(r.emoji)}
              className="flex h-8 items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-900 px-2 text-xs hover:border-amber-500/50 active:scale-95"
            >
              <span>{r.emoji}</span>
            </button>
          ))}
        </div>

        {me?.alive && myUnusedSpecial && (
          <button
            type="button"
            onClick={onOpenSpecial}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-lime-500/50 bg-lime-500/15 px-3 text-xs font-bold text-lime-300 hover:bg-lime-500/25"
          >
            <Zap className="h-3.5 w-3.5" />
            Maxsus karta
          </button>
        )}
      </div>
    </div>
  );
}
