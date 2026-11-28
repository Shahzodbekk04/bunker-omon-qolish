import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  CardItem,
  ClientGameState,
  CoreCardCategory,
  SpecialActionRequest,
} from '@bunker/shared';
import { CATEGORY_META } from '@bunker/shared';
import { Check, Sparkles, X, Zap } from 'lucide-react';

interface SpecialCardModalProps {
  open: boolean;
  card: CardItem | null;
  gameState: ClientGameState;
  onClose: () => void;
  onConfirm: (req: SpecialActionRequest) => void;
}

export function SpecialCardModal({
  open,
  card,
  gameState,
  onClose,
  onConfirm,
}: SpecialCardModalProps) {
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<CoreCardCategory | ''>('');
  const [selectedKeepCardId, setSelectedKeepCardId] = useState<string>('');

  const pendingFacts = gameState.pendingSpecialChoice;

  useEffect(() => {
    setSelectedPlayerId('');
    setSelectedCategory('');
    setSelectedKeepCardId(pendingFacts?.options[0]?.id ?? '');
  }, [open, card?.id, pendingFacts]);

  if (!open) return null;

  // Step 2 for draw_two_facts
  if (pendingFacts && pendingFacts.effectId === 'draw_two_facts') {
    const others = gameState.players.filter(
      (p) => p.alive && p.id !== gameState.selfId,
    );

    return (
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="terminal-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border-lime-500/50 p-5"
          >
            <div className="flex items-center gap-2 text-lime-300">
              <Zap className="h-5 w-5" />
              <h3 className="font-mono text-base font-black">
                ARXIV HUJJATLARI: 2 TA YANGI FAKT
              </h3>
            </div>
            <p className="mt-1.5 text-xs text-slate-300">
              1. O&apos;zingizga qaysi Fakt kartasini olib qolishingizni tanlang (ikkinchisi boshqa o&apos;yinchiga beriladi):
            </p>

            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {pendingFacts.options.map((opt) => {
                const active = selectedKeepCardId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedKeepCardId(opt.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-lime-400 bg-lime-950/40 ring-2 ring-lime-400/50'
                        : 'border-slate-700 bg-slate-900/70 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold text-lime-300">
                        {active ? 'TANLANDI (MENGA)' : 'TANLASH'}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        Ta&apos;sir: {opt.impactScore >= 0 ? `+${opt.impactScore}` : opt.impactScore}
                      </span>
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-white">
                      {opt.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{opt.description}</p>
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-xs text-slate-300">
              2. Ikkinchi kartani qaysi o&apos;yinchiga berasiz?
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {others.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPlayerId(p.id)}
                  className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                    selectedPlayerId === p.id
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={!selectedKeepCardId || !selectedPlayerId}
              onClick={() =>
                onConfirm({
                  chosenKeepCardId: selectedKeepCardId,
                  targetPlayerId: selectedPlayerId,
                })
              }
              className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-black text-slate-950 hover:bg-lime-300 disabled:opacity-45"
            >
              <Check className="h-4 w-4" /> Tasdiqlash va Almashtirish
            </button>
          </motion.div>
        </motion.div>
      </AnimatePresence>
    );
  }

  if (!card) return null;
  const targetMode = card.specialRequiresTarget ?? 'none';

  const getEligiblePlayers = () => {
    const alive = gameState.players.filter((p) => p.alive);
    switch (targetMode) {
      case 'alive_player':
        return alive;
      case 'alive_other_player':
        return alive.filter((p) => p.id !== gameState.selfId);
      case 'alive_with_revealed_health':
        return alive.filter(
          (p) =>
            p.id !== gameState.selfId &&
            p.cards.some((c) => c.category === 'sogliq' && c.revealed),
        );
      case 'alive_with_revealed_biology':
        return alive.filter(
          (p) =>
            p.id !== gameState.selfId &&
            p.cards.some((c) => c.category === 'biologiya' && c.revealed),
        );
      case 'alive_hidden_category':
        return alive.filter(
          (p) =>
            p.id !== gameState.selfId &&
            p.cards.some((c) => c.category !== 'maxsus' && !c.revealed),
        );
      case 'voter_against_me': {
        const voters = gameState.votersAgainstEliminated[gameState.selfId] ?? [];
        return alive.filter((p) => voters.includes(p.id));
      }
      default:
        return [];
    }
  };

  const eligiblePlayers = getEligiblePlayers();
  const selectedPlayer = eligiblePlayers.find((p) => p.id === selectedPlayerId);
  const hiddenCategories =
    selectedPlayer?.cards
      .filter((c) => c.category !== 'maxsus' && !c.revealed)
      .map((c) => c.category as CoreCardCategory) ?? [];

  const needsPlayer =
    targetMode !== 'none' && targetMode !== 'draw_two_facts_choice';
  const needsCategory = targetMode === 'alive_hidden_category';
  const canSubmit =
    (!needsPlayer || Boolean(selectedPlayerId)) &&
    (!needsCategory || Boolean(selectedCategory));

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.94, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="terminal-panel max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border-lime-500/45 p-5"
        >
          <div className="flex items-center justify-between border-b border-slate-700 pb-3">
            <div className="flex items-center gap-2 text-lime-300">
              <Sparkles className="h-5 w-5" />
              <h3 className="font-mono text-sm font-black uppercase">
                Maxsus kartani ishga tushirish
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 rounded-xl border border-lime-500/30 bg-lime-950/20 p-3">
            <div className="font-bold text-white">{card.title}</div>
            <p className="mt-1 text-xs text-slate-300">{card.description}</p>
          </div>

          {needsPlayer && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Nishon (O&apos;yinchi) ni tanlang:
              </div>
              {eligiblePlayers.length === 0 ? (
                <p className="mt-2 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3 text-xs text-rose-200">
                  Hozircha bu karta shartiga mos keladigan ochilgan/tirik o&apos;yinchi yo&apos;q.
                </p>
              ) : (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {eligiblePlayers.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedPlayerId(p.id);
                        setSelectedCategory('');
                      }}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                        selectedPlayerId === p.id
                          ? 'border-lime-400 bg-lime-500/20 text-lime-200'
                          : 'border-slate-700 bg-slate-900/75 text-slate-200 hover:border-slate-500'
                      }`}
                    >
                      <div>{p.name}</div>
                      {p.id === gameState.selfId && (
                        <span className="text-[10px] text-amber-300">(O&apos;zingiz)</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {needsCategory && selectedPlayer && (
            <div className="mt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Qaysi yopiq kartani ochtirasiz?
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {hiddenCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      selectedCategory === cat
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-900/75 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {CATEGORY_META[cat].label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              Bekor qilish
            </button>
            <button
              type="button"
              disabled={!canSubmit}
              onClick={() =>
                onConfirm({
                  ...(selectedPlayerId ? { targetPlayerId: selectedPlayerId } : {}),
                  ...(selectedCategory ? { targetCategory: selectedCategory } : {}),
                })
              }
              className="flex-1 rounded-xl bg-lime-400 py-2.5 text-xs font-black text-slate-950 hover:bg-lime-300 disabled:opacity-40"
            >
              Ishga tushirish!
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
