import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Loader2,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { narratorPlayer } from '../../utils/narratorPlayer';

interface GoogleAiKeyModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function GoogleAiKeyModal({
  open,
  onClose,
  onSuccess,
}: GoogleAiKeyModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (trimmed.length < 20) {
      setError("Google AI Studio API kalitini to'liq kiriting (AIza...)");
      return;
    }

    setSaving(true);
    setError(null);
    setSuccessInfo(null);

    try {
      const res = await fetch('/api/config/gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: trimmed }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        modelUsed?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || 'Kalit tekshiruvdan o‘tmadi.');
        setSaving(false);
        return;
      }

      setSuccessInfo(
        `Ulandi! Model: ${data.modelUsed ?? 'Google AI Studio TTS'}`,
      );
      narratorPlayer.clearNeedsKey();
      narratorPlayer.setEnabled(true);
      onSuccess();
      setTimeout(() => {
        narratorPlayer.speakNow(
          "Assalomu alaykum! Google AI Studio ovozi muvaffaqiyatli ulandi. Endi o'yin boshlovchisi jonli efirda gapiradi!",
        );
        setSaving(false);
        setApiKey('');
        onClose();
      }, 650);
    } catch {
      setError('Server bilan aloqa o‘rnatib bo‘lmadi.');
      setSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="terminal-panel bunker-rivets w-full max-w-md overflow-hidden rounded-2xl border-emerald-500/45"
          >
            <div className="hazard-stripes h-2" />
            <div className="p-5 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                <div className="flex items-center gap-2 text-emerald-300">
                  <Sparkles className="h-5 w-5" />
                  <h3 className="font-mono text-sm font-black uppercase">
                    Google AI Studio Ovozini Ulash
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

              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                O&apos;zbek tilidagi jonli boshlovchi ovozi to&apos;g&apos;ridan-to&apos;g&apos;ri{' '}
                <b>Google AI Studio (Gemini TTS)</b> orqali ishlaydi. Kalit serverdagi{' '}
                <code className="text-amber-300">.env</code> fayliga xavfsiz saqlanadi.
              </p>

              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Google AI Studio dan bepul kalit olish
              </a>

              <form onSubmit={handleSave} className="mt-4 space-y-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-bold uppercase text-amber-300">
                    API Kalit (GEMINI_API_KEY)
                  </label>
                  <div className="relative">
                    <KeyRound className="absolute top-3 left-3 h-4 w-4 text-slate-500" />
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="AIzaSy..."
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pr-3 pl-9 font-mono text-xs text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none"
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-rose-500/50 bg-rose-950/50 p-2.5 text-xs text-rose-200">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                    <span>{error}</span>
                  </div>
                )}

                {successInfo && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-500/50 bg-emerald-950/40 p-2.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <span>{successInfo}</span>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex-1 rounded-xl border border-slate-700 bg-slate-800 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    disabled={saving || !apiKey.trim()}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Tekshirilmoqda...
                      </>
                    ) : (
                      'Saqlash va Tekshirish'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
