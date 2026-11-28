import { motion } from 'framer-motion';
import type { ClientGameState } from '@bunker/shared';
import { CATEGORY_META } from '@bunker/shared';
import {
  Award,
  CheckCircle2,
  Home,
  RotateCcw,
  ShieldCheck,
  Skull,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CategoryIcon } from '../common/CategoryIcon';

interface FinalScreenProps {
  gameState: ClientGameState;
  onReturnToLobby: () => void;
  onLeaveRoom: () => void;
}

export function FinalScreen({
  gameState,
  onReturnToLobby,
  onLeaveRoom,
}: FinalScreenProps) {
  const sim = gameState.simulation;
  const me = gameState.players.find((p) => p.id === gameState.selfId);
  const survivors = gameState.players.filter((p) => p.alive);
  const eliminated = gameState.players.filter((p) => !p.alive);

  if (!sim) return null;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6">
      {/* Main Verdict Banner */}
      <motion.section
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className={`terminal-panel relative overflow-hidden rounded-2xl p-6 sm:p-8 ${
          sim.survived
            ? 'border-emerald-500/60 shadow-[0_0_40px_rgba(16,185,129,0.18)]'
            : 'border-rose-500/60 shadow-[0_0_40px_rgba(244,63,94,0.18)]'
        }`}
      >
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs font-black uppercase ${
                sim.survived
                  ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                  : 'border-rose-400/60 bg-rose-500/20 text-rose-300'
              }`}
            >
              {sim.survived ? (
                <ShieldCheck className="h-4 w-4" />
              ) : (
                <Skull className="h-4 w-4" />
              )}
              OMON QOLISH SIMULYATSIYASI YAKUNI
            </span>

            <h1
              className={`mt-3 text-2xl font-black tracking-tight sm:text-4xl ${
                sim.survived ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {sim.headline}
            </h1>

            <p className="mt-1.5 text-sm text-slate-300">
              Ofat: <strong className="text-white">{gameState.catastrophe?.title}</strong> •{' '}
              Bunkerdagi omon qolganlar: <strong className="text-amber-300">{survivors.length} kishi</strong>
            </p>
          </div>

          {/* Score Badge */}
          <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-slate-700/80 bg-slate-950/85 px-5 py-4">
            <div className="text-center">
              <div className="font-mono text-[11px] uppercase text-slate-400">
                Omon qolish
              </div>
              <div
                className={`font-mono text-3xl font-black ${
                  sim.survived ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {sim.survivalRate}%
              </div>
            </div>
            <div className="h-10 w-px bg-slate-700" />
            <div className="text-center">
              <div className="font-mono text-[11px] uppercase text-slate-400">
                Baho
              </div>
              <div className="font-mono text-3xl font-black text-amber-300">
                {sim.grade}
              </div>
            </div>
          </div>
        </div>

        {/* MVP Banner */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-950/25 px-4 py-3">
          <Award className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-xs sm:text-sm">
            <span className="font-bold text-amber-300">
              Bunker Qahramoni (MVP): {sim.mvpPlayerName}
            </span>
            <p className="mt-0.5 text-slate-300">{sim.mvpReason}</p>
          </div>
        </div>

        {/* Epilogue Story */}
        <div className="mt-5 space-y-3 rounded-xl border border-slate-700/70 bg-slate-950/65 p-4 text-sm leading-relaxed text-slate-200">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-400">
            <Sparkles className="h-4 w-4" /> Yakuniy Epilog Hikoyasi
          </div>
          {sim.epilogueParagraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap gap-3">
          {me?.isHost ? (
            <button
              type="button"
              onClick={onReturnToLobby}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-black text-slate-950 hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              Yana o&apos;ynash (Xonaga qaytish)
            </button>
          ) : (
            <span className="inline-flex items-center rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2.5 text-xs text-slate-300">
              Xona egasi yangi o&apos;yin boshlashi mumkin...
            </span>
          )}
          <button
            type="button"
            onClick={onLeaveRoom}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:border-amber-500/50"
          >
            <Home className="h-4 w-4" />
            Bosh sahifa
          </button>
        </div>
      </motion.section>

      {/* Metrics & Threats */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="terminal-panel rounded-2xl p-5 lg:col-span-7">
          <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-amber-300">
            Sohalar bo&apos;yicha tahlil
          </h2>
          <div className="mt-4 space-y-3.5">
            {sim.metrics.map((m) => (
              <div key={m.key}>
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-bold text-white">{m.label}</span>
                  <span
                    className={`font-mono font-bold ${
                      m.score >= 70
                        ? 'text-emerald-300'
                        : m.score >= 50
                          ? 'text-amber-300'
                          : 'text-rose-300'
                    }`}
                  >
                    {m.score}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-slate-800">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${m.score}%` }}
                    transition={{ duration: 0.7 }}
                    className={`h-full rounded-full ${
                      m.score >= 70
                        ? 'bg-emerald-500'
                        : m.score >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                    }`}
                  />
                </div>
                <p className="mt-1 text-xs text-slate-400">{m.note}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="terminal-panel rounded-2xl p-5 lg:col-span-5">
          <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-amber-300">
            Tahdidlar (Ugrozalar) natijasi
          </h2>
          {sim.threatResolutions.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Ushbu qisqa o&apos;yinda qo&apos;shimcha tahdidlar ochilmadi.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {sim.threatResolutions.map((tr) => (
                <div
                  key={tr.threatId}
                  className={`rounded-xl border p-3 ${
                    tr.resolved
                      ? 'border-emerald-500/35 bg-emerald-950/20'
                      : 'border-rose-500/35 bg-rose-950/25'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {tr.resolved ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                    <span
                      className={
                        tr.resolved ? 'text-emerald-200' : 'text-rose-200'
                      }
                    >
                      {tr.title}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{tr.reason}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Full Reveal of All Players */}
      <section className="terminal-panel rounded-2xl p-5">
        <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-amber-300">
          Barcha ishtirokchilarning to&apos;liq ochilgan kartalari
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...survivors, ...eliminated].map((p) => (
            <div
              key={p.id}
              className={`rounded-xl border p-4 ${
                p.alive
                  ? 'border-emerald-500/45 bg-emerald-950/15'
                  : 'border-rose-500/30 bg-slate-900/60 opacity-85'
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-2">
                <div className="font-bold text-white">
                  {p.name}{' '}
                  {p.isBot && (
                    <span className="ml-1 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                      AI
                    </span>
                  )}
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                    p.alive
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {p.alive ? 'Bunkerga kirdi' : `${p.eliminatedRound ?? '?'}-raundda haydaldi`}
                </span>
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                {p.cards.map((slot) => {
                  const meta = CATEGORY_META[slot.category];
                  return (
                    <div
                      key={slot.category}
                      className="flex items-start justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-1.5"
                    >
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 font-semibold ${meta.colorClass}`}
                      >
                        <CategoryIcon category={slot.category} className="h-3.5 w-3.5" />
                        {meta.shortLabel}:
                      </span>
                      <span className="text-right text-slate-200">
                        {slot.card?.title ?? '—'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
