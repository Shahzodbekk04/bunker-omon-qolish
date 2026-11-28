import { useEffect, useState } from 'react';
import type { NarratorAnnouncement, NarratorVoice } from '@bunker/shared';
import { KeyRound, Radio, RotateCw, Volume2, VolumeX } from 'lucide-react';
import {
  narratorPlayer,
  type NarratorStatus,
} from '../../utils/narratorPlayer';

interface NarratorBannerProps {
  announcement: NarratorAnnouncement | null;
  narratorEnabled: boolean;
  narratorVoice: NarratorVoice;
  geminiAvailable: boolean;
  onToggleNarrator: () => void;
  onChangeVoice: (voice: NarratorVoice) => void;
  onOpenKeyModal: () => void;
}

export function NarratorBanner({
  announcement,
  narratorEnabled,
  narratorVoice,
  geminiAvailable,
  onToggleNarrator,
  onChangeVoice,
  onOpenKeyModal,
}: NarratorBannerProps) {
  const [status, setStatus] = useState<NarratorStatus>({
    speaking: false,
    loading: false,
    blockedByAutoplay: false,
    needsApiKey: false,
    errorMessage: null,
    currentText: '',
  });

  useEffect(() => {
    return narratorPlayer.subscribe(setStatus);
  }, []);

  const displayText =
    announcement?.text ||
    status.currentText ||
    "Boshlovchi efirda: o'yin voqealarini jonli sharhlab boradi.";

  return (
    <div className="shrink-0 border-b border-amber-500/20 bg-gradient-to-r from-[#0e141d]/95 via-[#131b26]/95 to-[#0e141d]/95 px-3 py-2 backdrop-blur-md sm:px-5">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
        {/* Left: Radio Studio Emblem + Equalizer */}
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <div
            className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-all ${
              status.speaking
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300 shadow-[0_0_16px_rgba(34,197,94,0.35)]'
                : status.loading
                  ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                  : 'border-slate-700 bg-slate-900 text-amber-400'
            }`}
          >
            <Radio className="h-4 w-4" />
            {status.speaking && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 animate-ping rounded-full bg-emerald-400" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-black uppercase tracking-wider text-amber-300">
                BOSHLOVCHI • {narratorVoice === 'sardor' ? 'SARDOR' : 'MADINA'}
              </span>

              {/* Animated Equalizer Bars */}
              {status.speaking && (
                <div className="flex h-3 items-end gap-0.5" aria-hidden="true">
                  <span className="w-0.5 animate-[bounce_0.6s_infinite] rounded bg-emerald-400 h-2.5" />
                  <span className="w-0.5 animate-[bounce_0.45s_infinite_0.1s] rounded bg-emerald-300 h-3" />
                  <span className="w-0.5 animate-[bounce_0.7s_infinite_0.2s] rounded bg-amber-300 h-2" />
                  <span className="w-0.5 animate-[bounce_0.5s_infinite_0.05s] rounded bg-emerald-400 h-3" />
                </div>
              )}
              {status.loading && (
                <span className="font-mono text-[10px] text-amber-200/80">
                  ovoz tayyorlanmoqda...
                </span>
              )}
            </div>

            <p className="truncate text-xs text-slate-200 sm:whitespace-normal sm:line-clamp-1">
              {displayText}
            </p>
          </div>
        </div>

        {/* Right: Voice Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          {(!geminiAvailable || status.needsApiKey) && (
            <button
              type="button"
              onClick={onOpenKeyModal}
              className="inline-flex h-7 animate-pulse items-center gap-1 rounded-lg bg-amber-500 px-2.5 text-[11px] font-black text-slate-950 shadow-lg shadow-amber-500/25 hover:bg-amber-400"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Google AI Kalit
            </button>
          )}

          {status.blockedByAutoplay && narratorEnabled && !status.needsApiKey && (
            <button
              type="button"
              onClick={() => narratorPlayer.unlockAndRetry()}
              className="inline-flex h-7 animate-pulse items-center gap-1 rounded-lg bg-emerald-500 px-2.5 text-[11px] font-black text-slate-950 shadow-lg shadow-emerald-500/25"
            >
              <Volume2 className="h-3.5 w-3.5" />
              Ovozni yoqish
            </button>
          )}

          {/* Switch Voice Sardor / Madina */}
          <div className="flex overflow-hidden rounded-lg border border-slate-700 bg-slate-900/90 text-[10px] font-bold">
            <button
              type="button"
              onClick={() => onChangeVoice('sardor')}
              className={`px-2 py-1 transition ${
                narratorVoice === 'sardor'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sardor
            </button>
            <button
              type="button"
              onClick={() => onChangeVoice('madina')}
              className={`px-2 py-1 transition ${
                narratorVoice === 'madina'
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Madina
            </button>
          </div>

          {/* Replay Current Announcement */}
          {announcement?.text && narratorEnabled && (
            <button
              type="button"
              title="Boshlovchi gapini qayta eshitish"
              onClick={() => narratorPlayer.speakNow(announcement.text)}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 text-[11px] font-semibold text-slate-300 hover:border-amber-500/50 hover:text-amber-200"
            >
              <RotateCw className="h-3 w-3" />
              <span className="hidden sm:inline">Eshitish</span>
            </button>
          )}

          {/* Narrator On/Off */}
          <button
            type="button"
            onClick={onToggleNarrator}
            title={
              narratorEnabled
                ? "Boshlovchi ovozini o'chirish"
                : 'Boshlovchi ovozini yoqish'
            }
            className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold ${
              narratorEnabled
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
            }`}
          >
            {narratorEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {narratorEnabled ? 'Sharh ON' : 'Sharh OFF'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
