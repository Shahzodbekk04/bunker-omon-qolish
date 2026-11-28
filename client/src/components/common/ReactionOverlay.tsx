import { AnimatePresence, motion } from 'framer-motion';
import type { ReactionEvent } from '@bunker/shared';

interface ReactionOverlayProps {
  reactions: ReactionEvent[];
}

export function ReactionOverlay({ reactions }: ReactionOverlayProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:right-6 sm:left-auto">
      <AnimatePresence>
        {reactions.map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 0, y: 24, scale: 0.75 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -32, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            className="flex items-center gap-2 rounded-full border border-amber-500/40 bg-slate-900/90 px-3.5 py-1.5 shadow-xl backdrop-blur"
          >
            <span className="text-2xl leading-none">{r.emoji}</span>
            <div className="text-xs">
              <span className="font-bold text-amber-300">{r.senderName}</span>
              {r.label && (
                <span className="ml-1.5 text-slate-300">{r.label}</span>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
