import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, ShieldAlert, Sparkles, Users, Vote, X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export function RulesModal({ open, onClose }: RulesModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="terminal-panel max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-2xl p-5 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
              <div className="flex items-center gap-2.5">
                <BookOpen className="h-5 w-5 text-amber-400" />
                <h2 className="font-mono text-lg font-bold tracking-wide text-amber-300">
                  BUNKER QOIDALARI VA YO&apos;RIQNOMA
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-700 bg-slate-800/80 p-1.5 text-slate-300 hover:border-amber-500/50 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-300">
              <div className="rounded-xl border border-amber-500/25 bg-amber-950/20 p-3.5">
                <p className="font-semibold text-amber-200">
                  Asosiy maqsad: Global ofatdan keyin bunkerdagi cheklangan joyga kirish va jamoa bilan uzoq muddat omon qolish!
                </p>
                <p className="mt-1 text-xs text-slate-300">
                  O&apos;yinchilar soni (4–12) ning yarmi bunkerga kiradi. Qolganlar ovoz berish yo&apos;li bilan chiqariladi.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5">
                  <div className="flex items-center gap-2 font-bold text-cyan-300">
                    <Users className="h-4 w-4" /> 1. 7 ta shaxsiy karta
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    Har bir o&apos;yinchida <b>Kasb, Biologiya, Sog&apos;liq, Xobbi, Bagaj, Shaxsiy fakt</b> va <b>Maxsus sharoit</b> kartalari bo&apos;ladi. Yopiq kartalar faqat sizga ko&apos;rinadi!
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5">
                  <div className="flex items-center gap-2 font-bold text-amber-300">
                    <ShieldAlert className="h-4 w-4" /> 2. Raundlar va Tahdidlar
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    1-raundda hamma majburiy ravishda <b>Kasb</b>ini ochadi. 2-raunddan boshlab har raundda 1 ta <b>Bunker buyumi</b> va 1 ta <b>Tahdid</b> ochiladi.
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5">
                  <div className="flex items-center gap-2 font-bold text-lime-300">
                    <Sparkles className="h-4 w-4" /> 3. Maxsus sharoit kartasi
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    Sog&apos;liqni almashtirish, ovozni bekor qilish, immunitet, 2x ovoz, qasos yoki tahdidni zararsizlantirish kabi kuchli kartalarni o&apos;z vaqtida ishga tushiring!
                  </p>
                </div>

                <div className="rounded-xl border border-slate-700/70 bg-slate-900/70 p-3.5">
                  <div className="flex items-center gap-2 font-bold text-rose-300">
                    <Vote className="h-4 w-4" /> 4. Ovoz berish va Final
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    Eng foydasiz yoki xavfli nomzodlar chiqariladi. Teng ovoz bo&apos;lsa oqlov nutqi va qayta ovoz berish bo&apos;ladi. Finalda jamoangiz omon qola olishi simulyatsiya qilinadi!
                  </p>
                </div>
              </div>

              <p className="text-xs text-slate-400">
                Maslahat: Agar do&apos;stlaringiz bilan Telegram yoki Discord orqali gaplashayotgan bo&apos;lsangiz, yuqoridagi <b>&quot;Ovozli rejim&quot;</b> tugmasini yoqing — chat ixchamlashib, bor e&apos;tibor kartalar va ovoz berishga qaratiladi.
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
