import { AnimatePresence, motion } from 'framer-motion';
import type { ClientGameState } from '@bunker/shared';
import { CATEGORY_META, PERSONA_META } from '@bunker/shared';
import { Bot, Lock, Shield, Skull, User, Users, X, Zap } from 'lucide-react';
import { CategoryIcon } from '../common/CategoryIcon';

interface PlayersRosterModalProps {
  open: boolean;
  gameState: ClientGameState;
  onClose: () => void;
}

export function PlayersRosterModal({
  open,
  gameState,
  onClose,
}: PlayersRosterModalProps) {
  if (!open) return null;

  const sorted = [...gameState.players].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (a.id === gameState.selfId) return -1;
    if (b.id === gameState.selfId) return 1;
    return 0;
  });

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
          className="terminal-panel flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border-cyan-500/40"
        >
          <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-cyan-400" />
              <h2 className="font-mono text-sm font-black uppercase tracking-wider text-cyan-300 sm:text-base">
                BARCHA ISHTIROKCHILAR VA OCHILGAN KARTALAR
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 bg-slate-800 p-1.5 text-slate-300 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="grid flex-1 gap-3 overflow-y-auto p-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((p) => {
              const persona = p.persona ? PERSONA_META[p.persona] : null;
              const coreSlots = p.cards.filter((c) => c.category !== 'maxsus');
              const specialSlot = p.cards.find((c) => c.category === 'maxsus');

              return (
                <div
                  key={p.id}
                  className={`vault-steel-plate rounded-xl p-3.5 ${
                    !p.alive ? 'opacity-55' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {!p.alive ? (
                        <Skull className="h-4 w-4 shrink-0 text-rose-400" />
                      ) : p.isBot ? (
                        <Bot className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <User className="h-4 w-4 shrink-0 text-cyan-400" />
                      )}
                      <span className="truncate text-sm font-bold text-white">
                        {p.name}
                      </span>
                      {p.id === gameState.selfId && (
                        <span className="rounded bg-cyan-500/20 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                          Siz
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {p.hasImmunity && p.alive && (
                        <Shield className="h-3.5 w-3.5 text-emerald-400" />
                      )}
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          p.alive
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {p.alive ? 'Tirik' : 'Haydalgan'}
                      </span>
                    </div>
                  </div>
                  {p.isBot && persona && (
                    <div className="mt-1 text-[10px] text-emerald-300/80">
                      AI • {persona.label}
                    </div>
                  )}

                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {coreSlots.map((slot) => {
                      const meta = CATEGORY_META[slot.category];
                      return (
                        <div
                          key={slot.category}
                          className="flex items-start justify-between gap-2 rounded-lg bg-black/35 px-2.5 py-1.5"
                        >
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 font-semibold ${
                              slot.revealed ? meta.colorClass : 'text-slate-500'
                            }`}
                          >
                            <CategoryIcon
                              category={slot.category}
                              className="h-3.5 w-3.5"
                            />
                            {meta.shortLabel}:
                          </span>
                          <span className="text-right text-slate-200">
                            {slot.revealed && slot.card ? (
                              slot.card.title
                            ) : (
                              <span className="inline-flex items-center gap-1 text-slate-500">
                                <Lock className="h-3 w-3" /> Yopiq
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })}
                    {specialSlot?.revealed && specialSlot.card && (
                      <div className="flex items-center gap-1.5 rounded-lg border border-lime-500/35 bg-lime-950/30 px-2.5 py-1 text-[11px] text-lime-200">
                        <Zap className="h-3.5 w-3.5 text-lime-400" />
                        <span>{specialSlot.card.title}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
