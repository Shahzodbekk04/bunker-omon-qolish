import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  CardItem,
  ClientGameState,
  CoreCardCategory,
  PrivateCardSlot,
} from '@bunker/shared';
import { CATEGORY_META } from '@bunker/shared';
import { Eye, Layers, Lock, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { BunkerCard3D } from '../common/BunkerCard3D';
import { CategoryIcon } from '../common/CategoryIcon';

interface MyCardsModalProps {
  open: boolean;
  gameState: ClientGameState;
  onClose: () => void;
  onRevealCard: (category: CoreCardCategory) => void;
  onOpenSpecialModal: (card: CardItem) => void;
}

export function MyCardsModal({
  open,
  gameState,
  onClose,
  onRevealCard,
  onOpenSpecialModal,
}: MyCardsModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const isMyRevealTurn =
    gameState.phase === 'CARD_REVEAL' &&
    gameState.currentTurnPlayerId === gameState.selfId &&
    Boolean(me?.alive) &&
    !me?.hasRevealedThisRound;

  useEffect(() => {
    if (open) {
      if (isMyRevealTurn && gameState.round === 1) {
        setSelectedCategory('kasb');
      } else {
        setSelectedCategory(null);
      }
    }
  }, [open, isMyRevealTurn, gameState.round]);

  if (!open) return null;

  const selectedSlot: PrivateCardSlot | undefined = gameState.selfCards.find(
    (s) => s.category === selectedCategory,
  );

  const canRevealSlot = (slot: PrivateCardSlot) => {
    if (!isMyRevealTurn || slot.category === 'maxsus' || slot.revealed) {
      return false;
    }
    if (gameState.round === 1 && slot.category !== 'kasb') {
      const kasbHidden = gameState.selfCards.some(
        (c) => c.category === 'kasb' && !c.revealed,
      );
      return !kasbHidden;
    }
    return true;
  };

  const canUseSpecialNow = (slot: PrivateCardSlot) => {
    if (slot.category !== 'maxsus' || slot.used) return false;
    const isLastWordsSelf =
      gameState.phase === 'ELIMINATION_LAST_WORDS' &&
      gameState.lastEliminatedIds.includes(gameState.selfId);
    if (!me?.alive && !isLastWordsSelf) return false;
    const validPhases = new Set([
      'CARD_REVEAL',
      'DISCUSSION',
      'VOTING',
      'TIE_DEFENSE',
      'TIE_REVOTE',
      'ELIMINATION_LAST_WORDS',
    ]);
    if (!validPhases.has(gameState.phase)) return false;

    const eff = slot.card.specialEffectId;
    if (
      gameState.phase === 'ELIMINATION_LAST_WORDS' &&
      eff !== 'revenge_transfer_health' &&
      eff !== 'cancel_vote_revote' &&
      eff !== 'immunity_shield'
    ) {
      return false;
    }
    if (eff === 'revenge_transfer_health' && !isLastWordsSelf) return false;
    if (
      eff === 'neutralize_threat' &&
      !gameState.threats.some((t) => !t.neutralized)
    ) {
      return false;
    }
    return true;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-5"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 16 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.94, opacity: 0, y: 16 }}
          onClick={(e) => e.stopPropagation()}
          className="terminal-panel relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-amber-500/45"
        >
          <div className="hazard-stripes h-2 shrink-0" />

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300">
                <Layers className="h-4 w-4" />
              </div>
              <div>
                <h2 className="font-mono text-sm font-black uppercase tracking-wider text-amber-300 sm:text-base">
                  SHAXSIY KARTA OMBORI (7 TA KARTA)
                </h2>
                <p className="text-[11px] text-slate-400">
                  {isMyRevealTurn
                    ? gameState.round === 1
                      ? '1-raund: "Kasb" kartangizni tanlang va oching!'
                      : 'Navbatingiz! Ochish uchun 1 ta yopiq kartani tanlang.'
                    : "Barcha shaxsiy kartalaringiz shu yerda saqlanadi."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800/90 p-1.5 text-slate-300 hover:border-amber-500/50 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Scrollable Cards Grid */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              {gameState.selfCards.map((slot) => {
                const revealReady = canRevealSlot(slot);
                const specialReady = canUseSpecialNow(slot);
                const isSelected = selectedCategory === slot.category;
                const lockedRound1 =
                  isMyRevealTurn &&
                  gameState.round === 1 &&
                  slot.category !== 'kasb' &&
                  slot.category !== 'maxsus' &&
                  !slot.revealed;

                return (
                  <div
                    key={slot.category}
                    className={`rounded-xl transition-all ${
                      isSelected ? 'ring-2 ring-amber-400 ring-offset-2 ring-offset-[#090c11]' : ''
                    }`}
                  >
                    <BunkerCard3D
                      category={slot.category}
                      card={slot.card}
                      revealed={slot.revealed}
                      used={slot.used}
                      isPrivateOwner
                      highlightAction={revealReady || specialReady}
                      lockedNotice={lockedRound1 ? '1-raundda yopiq' : undefined}
                      onClick={() => setSelectedCategory(slot.category)}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Bottom Inspector & Action Bar */}
          <div className="shrink-0 border-t border-slate-700/80 bg-[#0b0e14]/95 px-4 py-3 sm:px-6">
            {selectedSlot ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-amber-300">
                    <CategoryIcon
                      category={selectedSlot.category}
                      className="h-4 w-4"
                    />
                    <span>{CATEGORY_META[selectedSlot.category].label}</span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-300">
                      {selectedSlot.revealed ? 'Hamma ko‘rmoqda' : 'Yopiq (Faqat sizda)'}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-black text-white">
                    {selectedSlot.card.title}
                  </div>
                  <p className="text-xs text-slate-300">
                    {selectedSlot.card.description}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {selectedSlot.category !== 'maxsus' &&
                    canRevealSlot(selectedSlot) && (
                      <button
                        type="button"
                        onClick={() => {
                          onRevealCard(selectedSlot.category as CoreCardCategory);
                          onClose();
                        }}
                        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400"
                      >
                        <Eye className="h-4 w-4" />
                        Kartani ochish!
                      </button>
                    )}

                  {isMyRevealTurn &&
                    gameState.round === 1 &&
                    selectedSlot.category !== 'kasb' &&
                    selectedSlot.category !== 'maxsus' && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs font-semibold text-amber-200">
                        <Lock className="h-4 w-4" />
                        1-raundda avval &quot;Kasb&quot;ni oching
                      </span>
                    )}

                  {selectedSlot.category === 'maxsus' &&
                    canUseSpecialNow(selectedSlot) && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenSpecialModal(selectedSlot.card);
                        }}
                        className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-lime-400 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-lime-300"
                      >
                        <Zap className="h-4 w-4" />
                        Ishga tushirish!
                      </button>
                    )}

                  {selectedSlot.category === 'maxsus' &&
                    !canUseSpecialNow(selectedSlot) &&
                    !selectedSlot.used && (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300">
                        <Sparkles className="h-4 w-4 text-lime-400" />
                        Mos bosqichda ishlatiladi
                      </span>
                    )}

                  {selectedSlot.revealed && selectedSlot.category !== 'maxsus' && (
                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3 py-2 text-xs font-bold text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />
                      Allaqachon ochilgan
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-center text-xs text-slate-400">
                Yuqoridagi kartalardan birini tanlang — batafsil ma&apos;lumot va ochish tugmasi shu yerda paydo bo&apos;ladi.
              </p>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
