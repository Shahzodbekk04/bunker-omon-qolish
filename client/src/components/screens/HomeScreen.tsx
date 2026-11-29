import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { BotDifficulty, NarratorVoice } from '@bunker/shared';
import { BOT_DIFFICULTY_LABELS } from '@bunker/shared';
import {
  Bot,
  CheckCircle2,
  Cpu,
  Download,
  KeyRound,
  Music,
  PauseCircle,
  PlusCircle,
  Radiation,
  Radio,
  Settings,
  ShieldAlert,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { narratorPlayer } from '../../utils/narratorPlayer';
import {
  themeMusicPlayer,
  type ThemeMusicStatus,
} from '../../utils/themeMusicPlayer';
import { BunkerHeroVisual } from '../common/BunkerHeroVisual';

interface HomeScreenProps {
  initialName: string;
  initialRoomCode: string;
  errorMsg: string | null;
  loading: boolean;
  canInstallPwa: boolean;
  geminiAvailable: boolean;
  narratorVoice: NarratorVoice;
  onChangeNarratorVoice: (v: NarratorVoice) => void;
  onOpenKeyModal: () => void;
  onOpenSettings: () => void;
  onInstallPwa: () => void;
  onCreateRoom: (name: string) => void;
  onJoinRoom: (roomCode: string, name: string) => void;
  onCreateSolo: (
    name: string,
    playerCount: number,
    difficulty: BotDifficulty,
  ) => void;
}

export function HomeScreen({
  initialName,
  initialRoomCode,
  errorMsg,
  loading,
  canInstallPwa,
  geminiAvailable,
  narratorVoice,
  onChangeNarratorVoice,
  onOpenKeyModal,
  onOpenSettings,
  onInstallPwa,
  onCreateRoom,
  onJoinRoom,
  onCreateSolo,
}: HomeScreenProps) {
  const [name, setName] = useState(initialName || '');
  const [roomCode, setRoomCode] = useState(initialRoomCode || '');
  const [soloPlayers, setSoloPlayers] = useState(6);
  const [soloDifficulty, setSoloDifficulty] = useState<BotDifficulty>('medium');
  const [musicStatus, setMusicStatus] = useState<ThemeMusicStatus>({
    enabled: true,
    volume: 0.5,
    scope: 'home',
    playing: false,
    pausedForAi: false,
    blockedByAutoplay: false,
  });

  useEffect(() => {
    return themeMusicPlayer.subscribe(setMusicStatus);
  }, []);

  const trimmedName = name.trim();

  const handleTestVoice = (voice: NarratorVoice) => {
    onChangeNarratorVoice(voice);
    if (!geminiAvailable) {
      onOpenKeyModal();
      return;
    }
    narratorPlayer.setEnabled(true);
    narratorPlayer.speakNow(
      voice === 'sardor'
        ? "Assalomu alaykum! Men Sardor, Bunker o'yinining boshlovchisiman."
        : "Assalomu alaykum! Men Madina, Bunker o'yinining boshlovchisiman.",
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-3 py-3 sm:px-6 sm:py-6">
      {/* Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="terminal-panel bunker-rivets relative overflow-hidden rounded-2xl p-4 sm:p-8"
      >
        <div className="hazard-stripes absolute inset-x-0 top-0 h-2.5" />
        <div className="grid items-center gap-5 lg:grid-cols-12 lg:gap-7">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/45 bg-amber-500/12 px-3 py-1 font-mono text-xs font-bold text-amber-300 shadow-inner">
              <Radiation className="h-3.5 w-3.5 animate-spin [animation-duration:12s]" />
              BUNKER-01 // OMON QOLISH PROTOKOLI
            </div>
            <h1 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-4xl">
              BUNKER:{' '}
              <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-lime-300 bg-clip-text text-transparent">
                Omon Qolish
              </span>
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
              Global halokat boshlandi. Bunkerdagi joylar esa o&apos;yinchilarning yarmigagina yetadi!
              O&apos;z foydangizni isbotlang, raqiblarning zaif tomonini fosh qiling va omon qoling.
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-300">
              <div className="vault-steel-plate inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5">
                <Users className="h-3.5 w-3.5 text-amber-400" />
                <span>4–12 o&apos;yinchi</span>
              </div>
              <div className="vault-steel-plate inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5">
                <Radio className="h-3.5 w-3.5 text-emerald-400" />
                <span>O&apos;zbekcha Boshlovchi</span>
              </div>
              <div className="vault-steel-plate inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5">
                <Smartphone className="h-3.5 w-3.5 text-cyan-400" />
                <span>PC va Telefon (PWA)</span>
              </div>
            </div>

            {/* Official Theme Song Quick Pill + Settings Shortcut */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {musicStatus.blockedByAutoplay ? (
                <button
                  type="button"
                  onClick={() => themeMusicPlayer.unlockAndPlay()}
                  className="inline-flex animate-pulse items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-500/20 px-3 py-1.5 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/30"
                >
                  <Music className="h-3.5 w-3.5" />
                  <span>BUNKER Ashulasini yoqish</span>
                </button>
              ) : musicStatus.pausedForAi ? (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-950/40 px-3 py-1.5 text-xs font-bold text-cyan-200">
                  <PauseCircle className="h-3.5 w-3.5" />
                  <span>AI gapirmoqda • Ashula pauzada</span>
                </span>
              ) : musicStatus.enabled && musicStatus.volume > 0 ? (
                <button
                  type="button"
                  onClick={() => themeMusicPlayer.setEnabled(false)}
                  title="Ashulani o'chirish"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  <Music className="h-3.5 w-3.5 animate-pulse" />
                  <span>BUNKER Ashulasi • O&apos;chirish</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => themeMusicPlayer.setEnabled(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/75 px-3 py-1.5 text-xs font-bold text-slate-400 transition hover:border-amber-500/40 hover:text-amber-200"
                >
                  <VolumeX className="h-3.5 w-3.5" />
                  <span>Ashula o&apos;chirilgan • Yoqish</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/75 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-amber-500/50 hover:text-amber-200"
              >
                <Settings className="h-3.5 w-3.5 text-amber-300" />
                <span>Nastroyka</span>
              </button>
            </div>
          </div>

          <div className="perspective-1000 lg:col-span-6">
            <BunkerHeroVisual />
          </div>
        </div>

        {/* Name Input + Host Voice Selector */}
        <div className="mt-6 grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label
              htmlFor="player-name-input"
              className="mb-1.5 block font-mono text-xs font-bold uppercase tracking-wider text-amber-300"
            >
              O&apos;yinchi ismingiz (Chaqiuv nomi)
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masalan: Sardor, Dilnoza, Ali..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3 text-base font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-500/25"
            />
          </div>

          <div className="sm:col-span-5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-emerald-300">
                O&apos;zbekcha Boshlovchi Ovozi
              </span>
              {geminiAvailable ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" /> Tayyor
                </span>
              ) : (
                <button
                  type="button"
                  onClick={onOpenKeyModal}
                  className="inline-flex animate-pulse items-center gap-1 rounded-full border border-amber-400 bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200 transition hover:bg-amber-500/30"
                >
                  <KeyRound className="h-3 w-3" /> API Kalit ulash
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(['sardor', 'madina'] as NarratorVoice[]).map((v) => {
                const active = narratorVoice === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => handleTestVoice(v)}
                    className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                        : 'border-slate-700 bg-slate-900/80 text-slate-300 hover:border-amber-500/50'
                    }`}
                  >
                    <Volume2 className="h-4 w-4 shrink-0" />
                    <span>{v === 'sardor' ? 'Sardor' : 'Madina'}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-500/50 bg-rose-950/50 px-3.5 py-2.5 text-sm text-rose-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}
      </motion.section>

      {/* 3 Game Modes */}
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {/* 1. Create Multiplayer / Mixed Room */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
          className="terminal-panel flex flex-col justify-between rounded-2xl p-5"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-amber-300">
              <PlusCircle className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-white">
              Do&apos;stlar bilan xona ochish
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              6 belgili xona kodi va tezkor taklif havolasi oling. Ichkarida bo&apos;sh joylarni AI botlar bilan ham to&apos;ldirish mumkin (Aralash rejim).
            </p>
          </div>
          <button
            type="button"
            disabled={loading || !trimmedName}
            onClick={() => onCreateRoom(trimmedName)}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <PlusCircle className="h-4 w-4" />
            Yangi xona yaratish
          </button>
        </motion.div>

        {/* 2. Join Existing Room */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.12 }}
          className="terminal-panel flex flex-col justify-between rounded-2xl p-5"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
              <KeyRound className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-white">
              Xonaga ulanish
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              Do&apos;stingiz yuborgan 6 belgili kodni kiriting va bunkerdagi bahsga darhol qo&apos;shiling.
            </p>
            <input
              type="text"
              maxLength={6}
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="KOD (masalan: BNK48X)"
              className="mt-3 w-full rounded-xl border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-center font-mono text-base font-black tracking-[0.25em] text-cyan-300 placeholder:tracking-normal placeholder:font-sans placeholder:text-xs placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={loading || !trimmedName || roomCode.trim().length < 4}
            onClick={() => onJoinRoom(roomCode.trim(), trimmedName)}
            className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-4 py-2.5 text-sm font-bold text-cyan-200 transition hover:bg-cyan-500/30 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <KeyRound className="h-4 w-4" />
            Xonaga kirish
          </button>
        </motion.div>

        {/* 3. Solo vs Smart AI Bots */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="terminal-panel flex flex-col justify-between rounded-2xl p-5"
        >
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">
              <Bot className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-bold text-white">
              Yakka o&apos;yin (AI Botlar)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              O&apos;zbekcha gaplashadigan ayyor strateg, hazilkash va tanqidchi botlarga qarshi yolg&apos;iz o&apos;ynang!
            </p>

            <div className="mt-3 space-y-2.5">
              <div>
                <div className="flex justify-between text-[11px] text-slate-300">
                  <span>Ishtirokchilar soni:</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {soloPlayers} kishi ({Math.floor(soloPlayers / 2)} joy)
                  </span>
                </div>
                <input
                  type="range"
                  min={4}
                  max={12}
                  value={soloPlayers}
                  onChange={(e) => setSoloPlayers(Number(e.target.value))}
                  className="mt-1 w-full accent-emerald-400"
                />
              </div>

              <div className="grid grid-cols-3 gap-1">
                {(['easy', 'medium', 'hard'] as BotDifficulty[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSoloDifficulty(lvl)}
                    className={`rounded-lg border px-1.5 py-1.5 text-[11px] font-bold transition ${
                      soloDifficulty === lvl
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {lvl === 'easy'
                      ? 'Oson'
                      : lvl === 'medium'
                        ? "O'rta"
                        : 'Qiyin'}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-500">
                Daraja: {BOT_DIFFICULTY_LABELS[soloDifficulty]}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={loading || !trimmedName}
            onClick={() =>
              onCreateSolo(trimmedName, soloPlayers, soloDifficulty)
            }
            className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Cpu className="h-4 w-4" />
            Darhol boshlash
          </button>
        </motion.div>
      </div>

      {/* PWA Install Callout */}
      {canInstallPwa && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-500/35 bg-lime-950/20 px-4 py-3">
          <div className="flex items-center gap-3">
            <Download className="h-5 w-5 text-lime-400" />
            <div className="text-xs sm:text-sm">
              <span className="font-bold text-lime-200">
                Ilova sifatida o&apos;rnatish mumkin!
              </span>{' '}
              <span className="text-slate-300">
                Windows yoki telefoningiz ekraniga tezkor ilova sifatida qo&apos;shing.
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onInstallPwa}
            className="rounded-xl bg-lime-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-lime-300"
          >
            O&apos;rnatish
          </button>
        </div>
      )}
    </main>
  );
}
