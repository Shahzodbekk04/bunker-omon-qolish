import type { ClientGameState } from '@bunker/shared';
import {
  AlertOctagon,
  CheckCircle2,
  Clock,
  Home,
  Package,
  Radiation,
  ShieldAlert,
  Users,
} from 'lucide-react';

interface ThreatBunkerPanelProps {
  gameState: ClientGameState;
}

export function ThreatBunkerPanel({ gameState }: ThreatBunkerPanelProps) {
  const cat = gameState.catastrophe;
  const aliveCount = gameState.players.filter((p) => p.alive).length;

  return (
    <div className="space-y-3.5">
      {/* Global Catastrophe */}
      {cat && (
        <section className="terminal-panel rounded-2xl p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-rose-400">
              <Radiation className="h-3.5 w-3.5" /> Global Ofat
            </span>
            <span className="rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
              {cat.severity.split('•')[0]}
            </span>
          </div>
          <h3 className="mt-2 text-base font-black text-white">{cat.title}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            {cat.description}
          </p>
          <div className="mt-2.5 rounded-lg border border-amber-500/25 bg-amber-950/20 px-2.5 py-2 text-[11px] text-amber-200">
            <b>Maslahat:</b> {cat.survivalHint}
          </div>
        </section>
      )}

      {/* Bunker Specs */}
      {cat && (
        <section className="terminal-panel rounded-2xl p-4">
          <h4 className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Bunker Parametrlari
          </h4>
          <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-slate-700/70 bg-slate-900/70 p-2">
              <Users className="mx-auto h-3.5 w-3.5 text-emerald-400" />
              <div className="mt-1 font-mono text-xs font-black text-white">
                {gameState.settings.bunkerCapacity}/{aliveCount}
              </div>
              <div className="text-[10px] text-slate-400">Joy/Tirik</div>
            </div>
            <div className="rounded-lg border border-slate-700/70 bg-slate-900/70 p-2">
              <Clock className="mx-auto h-3.5 w-3.5 text-amber-400" />
              <div className="mt-1 font-mono text-xs font-black text-white">
                {cat.durationYears} yil
              </div>
              <div className="text-[10px] text-slate-400">Muddat</div>
            </div>
            <div className="rounded-lg border border-slate-700/70 bg-slate-900/70 p-2">
              <Home className="mx-auto h-3.5 w-3.5 text-cyan-400" />
              <div className="mt-1 font-mono text-xs font-black text-white">
                {cat.bunkerAreaSqm}m²
              </div>
              <div className="text-[10px] text-slate-400">Maydon</div>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
            {cat.bunkerCondition}
          </p>
        </section>
      )}

      {/* Threats (Ugrozalar) */}
      <section className="terminal-panel rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <h4 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-400">
            <AlertOctagon className="h-3.5 w-3.5" /> Tahdidlar ({gameState.threats.length})
          </h4>
        </div>

        {gameState.threats.length === 0 ? (
          <p className="mt-2 text-xs text-slate-400">
            1-raund tinch o&apos;tmoqda. 2-raunddan boshlab kutilmagan bunker tahdidlari ochiladi!
          </p>
        ) : (
          <div className="mt-2.5 space-y-2">
            {[...gameState.threats].reverse().map((thr) => (
              <div
                key={thr.id}
                className={`rounded-xl border p-2.5 text-xs ${
                  thr.neutralized
                    ? 'border-emerald-500/40 bg-emerald-950/20'
                    : 'border-rose-500/45 bg-rose-950/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-bold ${
                      thr.neutralized ? 'text-emerald-200' : 'text-rose-200'
                    }`}
                  >
                    {thr.title}
                  </span>
                  {thr.neutralized ? (
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> Bartaraf
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                      <ShieldAlert className="h-3 w-3" /> {thr.severity}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-300">
                  {thr.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Bunker Items */}
      <section className="terminal-panel rounded-2xl p-4">
        <h4 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-lime-400">
          <Package className="h-3.5 w-3.5" /> Bunker buyumlari ({gameState.bunkerItems.length})
        </h4>
        <div className="mt-2.5 space-y-2">
          {[...gameState.bunkerItems].reverse().map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-2.5 text-xs"
            >
              <div className="font-bold text-lime-200">{item.title}</div>
              <p className="mt-0.5 text-[11px] text-slate-300">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
