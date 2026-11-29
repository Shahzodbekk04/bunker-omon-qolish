import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { NarratorVoice } from '@bunker/shared';
import {
  BookOpen,
  Music,
  PauseCircle,
  Radio,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { MusicScope } from '../../utils/storage';
import {
  themeMusicPlayer,
  type ThemeMusicStatus,
} from '../../utils/themeMusicPlayer';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  sfxMuted: boolean;
  onToggleSfxMute: () => void;
  narratorEnabled: boolean;
  narratorVoice: NarratorVoice;
  onToggleNarrator: () => void;
  onChangeNarratorVoice: (voice: NarratorVoice) => void;
  onOpenRules?: () => void;
}

export function SettingsModal({
  open,
  onClose,
  sfxMuted,
  onToggleSfxMute,
  narratorEnabled,
  narratorVoice,
  onToggleNarrator,
  onChangeNarratorVoice,
  onOpenRules,
}: SettingsModalProps) {
  const [music, setMusic] = useState<ThemeMusicStatus>({
    enabled: true,
    volume: 0.5,
    scope: 'home',
    playing: false,
    pausedForAi: false,
    blockedByAutoplay: false,
  });

  useEffect(() => {
    return themeMusicPlayer.subscribe(setMusic);
  }, []);

  const volumePct = Math.round(music.volume * 100);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.94, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.94, opacity: 0, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="terminal-panel bunker-rivets flex max-h-[90dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border-amber-500/45"
          >
            <div className="hazard-stripes h-2.5 shrink-0" />
            <div className="overflow-y-auto p-4 sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-700/70 pb-3">
                <div className="flex items-center gap-2 text-amber-300">
                  <Settings className="h-5 w-5" />
                  <h2 className="font-mono text-base font-black uppercase tracking-wider">
                    Sozlamalar (Nastroyka)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {/* 1. Theme Song (Ashula) Controls */}
                <div className="rounded-xl border border-amber-500/35 bg-slate-950/75 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-300">
                        {music.pausedForAi ? (
                          <PauseCircle className="h-5 w-5 text-cyan-300" />
                        ) : (
                          <Music className="h-5 w-5" />
                        )}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white">
                          BUNKER Ashulasi (Musiqa)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {music.pausedForAi
                            ? 'AI gapirayotgani uchun pauzada'
                            : !music.enabled || volumePct === 0
                              ? "Ashula o'chirilgan"
                              : music.playing
                                ? 'Hozir yangramoqda'
                                : music.blockedByAutoplay
                                  ? 'Yoqish uchun bosing'
                                  : music.scope === 'home'
                                    ? 'Faqat bosh sahifada yangraydi'
                                    : 'Tayyor'}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => themeMusicPlayer.setEnabled(!music.enabled)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        music.enabled && volumePct > 0
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30'
                          : 'border-rose-500/40 bg-rose-950/40 text-rose-300 hover:bg-rose-900/40'
                      }`}
                    >
                      {music.enabled && volumePct > 0 ? 'Yoqilgan' : "O'chirilgan"}
                    </button>
                  </div>

                  {/* Volume Slider */}
                  <div className="mt-3.5">
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
                      <span>Ashula ovozi balandligi:</span>
                      <span className="font-mono font-bold text-amber-300">
                        {music.enabled ? `${volumePct}%` : '0%'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={music.enabled ? volumePct : 0}
                      onChange={(e) =>
                        themeMusicPlayer.setVolume(Number(e.target.value) / 100)
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>

                  {/* Playback Scope */}
                  <div className="mt-3 grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['home', 'Asosiy menyuda'],
                        ['always', "Butun o'yinda"],
                      ] as [MusicScope, string][]
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => themeMusicPlayer.setScope(key)}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${
                          music.scope === key
                            ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                            : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <p className="mt-2 text-[11px] text-slate-400">
                    AI boshlovchi gapirishni boshlaganda ashula avtomatik pauza bo&apos;ladi.
                  </p>
                </div>

                {/* 2. Sound Effects (SFX) */}
                <div className="flex items-center justify-between rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    {sfxMuted ? (
                      <VolumeX className="h-5 w-5 text-rose-400" />
                    ) : (
                      <Volume2 className="h-5 w-5 text-amber-400" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-white">
                        O&apos;yin tovush effektlari
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Sirena, karta ochilishi va ovoz berish signali
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleSfxMute}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                      !sfxMuted
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                    }`}
                  >
                    {!sfxMuted ? 'Yoqilgan' : "O'chirilgan"}
                  </button>
                </div>

                {/* 3. AI Narrator Voice */}
                <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Radio className="h-5 w-5 text-emerald-400" />
                      <div>
                        <div className="text-sm font-bold text-white">
                          AI Boshlovchi ovozi
                        </div>
                        <div className="text-[11px] text-slate-400">
                          O&apos;zbekcha jonli sharh (Sardor / Madina)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleNarrator}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        narratorEnabled
                          ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                          : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
                      }`}
                    >
                      {narratorEnabled ? 'Yoqilgan' : "O'chirilgan"}
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {(['sardor', 'madina'] as NarratorVoice[]).map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => onChangeNarratorVoice(v)}
                        className={`rounded-xl border py-2 text-xs font-bold transition ${
                          narratorVoice === v
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-slate-700 bg-slate-950/70 text-slate-400 hover:text-white'
                        }`}
                      >
                        {v === 'sardor' ? 'Sardor' : 'Madina'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {onOpenRules && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenRules();
                  }}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 py-2.5 text-xs font-bold text-slate-200 hover:border-amber-500/50 hover:text-amber-200"
                >
                  <BookOpen className="h-4 w-4 text-amber-400" />
                  O&apos;yin qoidalari va yo&apos;riqnoma
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full rounded-xl bg-amber-500 py-3 text-sm font-black text-slate-950 hover:bg-amber-400"
              >
                Saqlash va Yopish
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
