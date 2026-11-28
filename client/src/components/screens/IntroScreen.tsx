import { motion } from 'framer-motion';
import type { ClientGameState } from '@bunker/shared';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Home,
  Package,
  ShieldCheck,
  Users,
} from 'lucide-react';

interface IntroScreenProps {
  gameState: ClientGameState;
  onReady: () => void;
}

export function IntroScreen({ gameState, onReady }: IntroScreenProps) {
  const cat = gameState.catastrophe;
  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const initialItem = gameState.bunkerItems[0];

  if (!cat) return null;

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-6 sm:px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="terminal-panel relative overflow-hidden rounded-2xl border-amber-500/45 p-5 sm:p-8"
      >
        <div className="hazard-stripes absolute inset-x-0 top-0 h-3" />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex animate-pulse items-center gap-2 rounded-full border border-rose-500/60 bg-rose-500/20 px-3 py-1 font-mono text-xs font-black uppercase tracking-widest text-rose-300">
            <AlertTriangle className="h-4 w-4" />
            FAVQULODDA YANGILIKLAR // SHOSHILINCH E&apos;LON
          </span>
          <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-mono text-xs font-bold text-amber-300">
            {cat.severity}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-black text-white sm:text-4xl">
          {cat.title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-slate-200 sm:text-base">
          {cat.description}
        </p>

        <div className="mt-4 rounded-xl border border-emerald-500/35 bg-emerald-950/25 p-3.5 text-xs text-emerald-200 sm:text-sm">
          <strong className="font-bold text-emerald-300">Omon qolish sharti:</strong>{' '}
          {cat.survivalHint}
        </div>

        {/* Bunker Stats */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Clock className="h-4 w-4 text-amber-400" />
              Omon qolish muddati
            </div>
            <div className="mt-1 font-mono text-xl font-black text-white">
              {cat.durationYears} yil
            </div>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Home className="h-4 w-4 text-cyan-400" />
              Bunker maydoni
            </div>
            <div className="mt-1 font-mono text-xl font-black text-white">
              {cat.bunkerAreaSqm} m²
            </div>
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-900/75 p-3.5">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Users className="h-4 w-4 text-emerald-400" />
              Bunker sig&apos;imi
            </div>
            <div className="mt-1 font-mono text-xl font-black text-emerald-300">
              {gameState.settings.bunkerCapacity} / {gameState.players.length} o&apos;rin
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-2.5 rounded-xl border border-slate-700/70 bg-slate-950/70 p-4 text-xs sm:text-sm">
          <div>
            <span className="font-bold text-amber-300">Bunker holati: </span>
            <span className="text-slate-300">{cat.bunkerCondition}</span>
          </div>
          {initialItem && (
            <div className="flex items-start gap-2 pt-1 text-lime-200">
              <Package className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
              <span>
                <strong>Boshlang&apos;ich bunker jihozi:</strong> {initialItem.title} —{' '}
                <span className="text-slate-300">{initialItem.description}</span>
              </span>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="text-xs text-slate-400">
            Sizga 7 ta maxfiy karta tarqatildi. 1-raundda hamma <b>Kasb</b>ini ochadi!
          </div>

          <button
            type="button"
            disabled={me?.introReady}
            onClick={onReady}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:bg-emerald-600/40 disabled:text-emerald-200 sm:w-auto"
          >
            {me?.introReady ? (
              <>
                <ShieldCheck className="h-5 w-5" />
                Tayyorsiz (Kutilmoqda...)
              </>
            ) : (
              <>
                Bunkerga kirish va Boshlash
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </main>
  );
}
