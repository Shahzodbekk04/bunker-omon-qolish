import { useState } from 'react';
import type { ClientGameState } from '@bunker/shared';
import { PHASE_LABELS } from '@bunker/shared';
import {
  Check,
  Copy,
  Download,
  Headphones,
  HelpCircle,
  Layers,
  LogOut,
  Radiation,
  Settings,
  Share2,
  ShieldAlert,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';

interface TerminalHeaderProps {
  gameState: ClientGameState | null;
  connected: boolean;
  muted: boolean;
  onToggleMute: () => void;
  voiceMode: boolean;
  onToggleVoiceMode: () => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onOpenSettings: () => void;
  onOpenRules: () => void;
  onLeaveRoom?: () => void;
  onOpenMyCards?: () => void;
  onOpenRoster?: () => void;
  onOpenThreats?: () => void;
}

export function TerminalHeader({
  gameState,
  connected,
  muted,
  onToggleMute,
  voiceMode,
  onToggleVoiceMode,
  canInstallPwa,
  onInstallPwa,
  onOpenSettings,
  onOpenRules,
  onLeaveRoom,
  onOpenMyCards,
  onOpenRoster,
  onOpenThreats,
}: TerminalHeaderProps) {
  const [copied, setCopied] = useState(false);

  const inviteUrl = gameState
    ? `${window.location.origin}/?room=${gameState.roomCode}`
    : window.location.origin;

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleShareInvite = async () => {
    if (!gameState) return;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'BUNKER: Omon Qolish',
          text: `Mening Bunker xonamga qo'shil! Kod: ${gameState.roomCode}`,
          url: inviteUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    handleCopyInvite();
  };

  const inActiveGame =
    Boolean(gameState) &&
    gameState?.phase !== 'LOBBY' &&
    gameState?.phase !== 'INTRO' &&
    gameState?.phase !== 'FINAL_SIMULATION';

  const me = gameState?.players.find((p) => p.id === gameState.selfId);
  const isMyRevealTurn =
    gameState?.phase === 'CARD_REVEAL' &&
    gameState?.currentTurnPlayerId === gameState?.selfId &&
    Boolean(me?.alive) &&
    !me?.hasRevealedThisRound;

  const activeThreatsCount =
    gameState?.threats.filter((t) => !t.neutralized).length ?? 0;

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-amber-500/25 bg-[#090c11]/95 px-2.5 py-1.5 backdrop-blur-md sm:px-5 sm:py-2">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-1.5 sm:gap-2">
        {/* Brand & Connection */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-amber-500/50 bg-gradient-to-br from-amber-500/20 to-slate-900 text-amber-400 shadow-inner sm:h-9 sm:w-9">
            <Radiation className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="font-mono text-xs font-black tracking-wider text-amber-300 sm:text-base">
                BUNKER
              </span>
              <span
                title={connected ? 'Serverga ulangan' : 'Qayta ulanmoqda...'}
                className={`inline-flex items-center gap-1 rounded-full px-1 py-0.5 text-[10px] font-semibold sm:px-1.5 ${
                  connected
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'animate-pulse bg-rose-500/20 text-rose-300'
                }`}
              >
                {connected ? (
                  <Wifi className="h-3 w-3" />
                ) : (
                  <WifiOff className="h-3 w-3" />
                )}
              </span>
              {gameState && (
                <span className="rounded border border-amber-500/35 bg-amber-500/10 px-1 py-0.5 font-mono text-[10px] font-bold text-amber-300 sm:px-1.5">
                  #{gameState.roomCode}
                </span>
              )}
            </div>

            {gameState && (
              <div className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-slate-300 sm:gap-1.5 sm:text-[11px]">
                {gameState.round > 0 && (
                  <span className="font-mono font-bold text-emerald-300">
                    {gameState.round}-r
                  </span>
                )}
                {gameState.round > 0 && <span className="text-slate-600">•</span>}
                <span className="truncate font-semibold text-amber-200">
                  {PHASE_LABELS[gameState.phase]}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Dedicated Vault Drawers during active gameplay */}
        {inActiveGame && (
          <div className="order-3 flex w-full items-center justify-center gap-1.5 border-t border-slate-800/80 pt-1.5 md:order-2 md:w-auto md:border-t-0 md:pt-0">
            <button
              type="button"
              onClick={onOpenMyCards}
              className={`relative inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-xl border px-2 text-[11px] font-extrabold transition sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs md:flex-none ${
                isMyRevealTurn
                  ? 'animate-pulse border-amber-400 bg-amber-500 text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.45)]'
                  : 'border-amber-500/45 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
              }`}
            >
              <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Kartalarim</span>
            </button>

            <button
              type="button"
              onClick={onOpenRoster}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-600/70 bg-slate-800/80 px-2 text-[11px] font-bold text-slate-200 hover:border-cyan-400/60 hover:text-cyan-200 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs md:flex-none"
            >
              <Users className="h-3.5 w-3.5 text-cyan-400 sm:h-4 sm:w-4" />
              <span>O&apos;yinchilar</span>
            </button>

            <button
              type="button"
              onClick={onOpenThreats}
              className="relative inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-xl border border-slate-600/70 bg-slate-800/80 px-2 text-[11px] font-bold text-slate-200 hover:border-rose-400/60 hover:text-rose-200 sm:h-9 sm:gap-1.5 sm:px-3 sm:text-xs md:flex-none"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400 sm:h-4 sm:w-4" />
              <span>Tahdid</span>
              {activeThreatsCount > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.5 font-mono text-[9px] font-black text-white sm:text-[10px]">
                  {activeThreatsCount}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Right Utility Controls (compact on <640px mobile so row 1 stays on one line) */}
        <div className="order-2 flex shrink-0 items-center gap-1 sm:gap-1.5 md:order-3">
          {gameState && (
            <>
              <button
                type="button"
                onClick={handleCopyInvite}
                title="Taklif havolasini nusxalash"
                className={`h-8 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2 text-xs font-semibold text-slate-200 hover:border-amber-500/50 sm:inline-flex sm:h-9 sm:px-2.5 ${
                  typeof navigator !== 'undefined' && 'share' in navigator
                    ? 'hidden'
                    : 'inline-flex'
                }`}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-amber-400" />
                )}
                <span className="hidden lg:inline">
                  {copied ? 'Nusxalandi' : 'Havola'}
                </span>
              </button>
              {typeof navigator !== 'undefined' && 'share' in navigator && (
                <button
                  type="button"
                  onClick={handleShareInvite}
                  title="Do'stlarga yuborish"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 sm:hidden"
                >
                  <Share2 className="h-3.5 w-3.5 text-amber-400" />
                </button>
              )}
            </>
          )}

          {inActiveGame && (
            <button
              type="button"
              onClick={onToggleVoiceMode}
              title="Ovozli aloqa rejimi (Telegram/Discord uchun)"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-semibold transition-all sm:h-9 sm:w-auto sm:gap-1.5 sm:px-2.5 ${
                voiceMode
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-300'
                  : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-emerald-500/40'
              }`}
            >
              <Headphones className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span className="hidden xl:inline">
                {voiceMode ? 'Ovozli: ON' : 'Ovozli'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            title={muted ? 'Ovozni yoqish' : "Ovozni o'chirish"}
            className={`h-8 w-8 items-center justify-center rounded-lg border transition-colors sm:inline-flex sm:h-9 sm:w-9 ${
              gameState ? 'hidden' : 'inline-flex'
            } ${
              muted
                ? 'border-rose-500/40 bg-rose-950/30 text-rose-300'
                : 'border-slate-700 bg-slate-800/80 text-amber-300 hover:border-amber-500/50'
            }`}
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>

          {canInstallPwa && (
            <button
              type="button"
              onClick={onInstallPwa}
              title="Ilova sifatida o'rnatish"
              className="hidden h-9 items-center gap-1.5 rounded-lg border border-lime-500/50 bg-lime-500/15 px-2.5 text-xs font-bold text-lime-300 hover:bg-lime-500/25 sm:inline-flex"
            >
              <Download className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            title="Sozlamalar (Nastroyka — Ashula va ovozlar)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-xs font-bold text-slate-200 hover:border-amber-500/50 hover:text-amber-200 sm:h-9 sm:w-auto sm:gap-1.5 sm:px-2.5"
          >
            <Settings className="h-3.5 w-3.5 text-amber-300 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Sozlamalar</span>
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            title="O'yin qoidalari"
            className={`h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:border-amber-500/50 hover:text-white sm:inline-flex sm:h-9 sm:w-9 ${
              gameState ? 'hidden' : 'inline-flex'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          {gameState && onLeaveRoom && (
            <button
              type="button"
              onClick={onLeaveRoom}
              title="Xonadan chiqish"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-400 hover:border-rose-500/50 hover:text-rose-300 sm:h-9 sm:w-9"
            >
              <LogOut className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
