import { motion } from 'framer-motion';
import type { CardCategory, CardItem } from '@bunker/shared';
import { CATEGORY_META } from '@bunker/shared';
import { Eye, EyeOff, Lock, Sparkles } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';

interface BunkerCard3DProps {
  category: CardCategory;
  card?: CardItem;
  revealed: boolean;
  used?: boolean;
  isPrivateOwner?: boolean;
  highlightAction?: boolean;
  lockedNotice?: string;
  compact?: boolean;
  onClick?: () => void;
}

export function BunkerCard3D({
  category,
  card,
  revealed,
  used,
  isPrivateOwner = false,
  highlightAction = false,
  lockedNotice,
  compact = false,
  onClick,
}: BunkerCard3DProps) {
  const meta = CATEGORY_META[category];
  const showFace = isPrivateOwner ? Boolean(card) : revealed && Boolean(card);

  const scoreBadge =
    card && category !== 'maxsus'
      ? card.impactScore >= 3
        ? {
            text: `+${card.impactScore}`,
            cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
          }
        : card.impactScore <= -2
          ? {
              text: `${card.impactScore}`,
              cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
            }
          : {
              text: card.impactScore >= 0 ? `+${card.impactScore}` : `${card.impactScore}`,
              cls: 'bg-slate-700/60 text-slate-300 border-slate-600/50',
            }
      : null;

  if (compact) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, rotateY: showFace ? -90 : 0 }}
        animate={{ opacity: 1, rotateY: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 22 }}
        onClick={onClick}
        className={`rounded-lg border px-2.5 py-2 text-left transition-all ${
          showFace
            ? `${meta.bgClass} ${meta.borderClass} ${onClick ? 'cursor-pointer hover:brightness-110' : ''}`
            : 'border-slate-700/60 bg-slate-900/75 text-slate-500'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <span
            className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
              showFace ? meta.colorClass : 'text-slate-500'
            }`}
          >
            <CategoryIcon category={category} className="h-3 w-3 shrink-0" />
            {meta.shortLabel}
          </span>
          {!showFace && <Lock className="h-3 w-3 text-slate-600" />}
        </div>
        <div className="mt-1 text-xs font-medium leading-snug text-slate-100 line-clamp-2">
          {showFace && card ? card.title : 'Yopiq karta'}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -4, scale: 1.015 }}
      whileTap={{ scale: 0.98 }}
      className="perspective-1000 group relative w-full text-left focus:outline-none"
    >
      <motion.div
        animate={{
          rotateY: showFace ? 0 : 180,
        }}
        transition={{ type: 'spring', stiffness: 220, damping: 20 }}
        className={`preserve-3d relative min-h-[146px] w-full rounded-xl border p-3 transition-shadow ${
          showFace
            ? `${meta.bgClass} ${meta.borderClass}`
            : 'border-slate-700/70 bg-slate-900/90'
        } ${
          highlightAction
            ? 'ring-2 ring-amber-400 shadow-[0_0_24px_rgba(245,158,11,0.35)]'
            : 'shadow-lg'
        } ${used ? 'opacity-55 grayscale' : ''}`}
      >
        {/* Front Face */}
        <div className="backface-hidden flex h-full flex-col justify-between gap-2">
          <div className="flex items-start justify-between gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-md bg-black/35 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${meta.colorClass}`}
            >
              <CategoryIcon category={category} className="h-3.5 w-3.5" />
              {meta.label}
            </span>
            {isPrivateOwner && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  used
                    ? 'bg-slate-700/80 text-slate-300'
                    : revealed
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                }`}
              >
                {used ? (
                  'Ishlatildi'
                ) : revealed ? (
                  <>
                    <Eye className="h-2.5 w-2.5" /> Ochilgan
                  </>
                ) : (
                  <>
                    <EyeOff className="h-2.5 w-2.5" /> Yopiq
                  </>
                )}
              </span>
            )}
          </div>

          <div>
            <h4 className="text-sm font-bold leading-tight text-white">
              {card?.title ?? '—'}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-slate-300/90 line-clamp-3">
              {card?.description}
            </p>
          </div>

          <div className="flex items-center justify-between gap-1 pt-1">
            {scoreBadge ? (
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${scoreBadge.cls}`}
              >
                Ta&apos;sir: {scoreBadge.text}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded border border-lime-500/40 bg-lime-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-lime-300">
                <Sparkles className="h-3 w-3" /> Maxsus effekt
              </span>
            )}
            {lockedNotice ? (
              <span className="text-[10px] font-medium text-amber-400/90">
                {lockedNotice}
              </span>
            ) : highlightAction ? (
              <span className="animate-pulse text-[10px] font-bold text-amber-300">
                Bosing →
              </span>
            ) : (
              <span className="text-[10px] text-slate-400 group-hover:text-slate-200">
                Kattalashtirish
              </span>
            )}
          </div>
        </div>

        {/* Back Face (for public unrevealed cards) */}
        <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-xl bg-slate-900/95 p-3 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 text-amber-400">
            <Lock className="h-5 w-5" />
          </div>
          <span className="mt-2 font-mono text-xs font-bold uppercase tracking-widest text-slate-300">
            {meta.label}
          </span>
          <span className="mt-0.5 text-[11px] text-slate-500">Yopiq karta</span>
        </div>
      </motion.div>
    </motion.button>
  );
}
