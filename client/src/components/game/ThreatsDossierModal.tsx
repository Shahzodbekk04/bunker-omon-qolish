import { AnimatePresence, motion } from 'framer-motion';
import type { ClientGameState } from '@bunker/shared';
import { ShieldAlert, X } from 'lucide-react';
import { ThreatBunkerPanel } from './ThreatBunkerPanel';

interface ThreatsDossierModalProps {
  open: boolean;
  gameState: ClientGameState;
  onClose: () => void;
}

export function ThreatsDossierModal({
  open,
  gameState,
  onClose,
}: ThreatsDossierModalProps) {
  if (!open) return null;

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
          className="terminal-panel flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-rose-500/45"
        >
          <div className="hazard-stripes-red h-2 shrink-0" />
          <div className="flex items-center justify-between border-b border-slate-700/70 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-rose-400" />
              <h2 className="font-mono text-sm font-black uppercase tracking-wider text-rose-300 sm:text-base">
                OFAT, BUNKER VA TAHDIDLAR DOSYESI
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
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            <ThreatBunkerPanel gameState={gameState} />
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
