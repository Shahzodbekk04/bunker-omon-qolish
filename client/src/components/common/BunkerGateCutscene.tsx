import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FastForward, LockOpen, Radiation, ShieldAlert } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface BunkerGateCutsceneProps {
  catastropheTitle?: string;
  onComplete: () => void;
}

type DoorStage = 'locked' | 'unlocking' | 'opening' | 'entering';

export function BunkerGateCutscene({
  catastropheTitle,
  onComplete,
}: BunkerGateCutsceneProps) {
  const [stage, setStage] = useState<DoorStage>('locked');
  const finishedRef = useRef(false);

  const finishOnce = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  };

  useEffect(() => {
    soundEngine.playBunkerGateSequence();

    const t1 = setTimeout(() => setStage('unlocking'), 700);
    const t2 = setTimeout(() => setStage('opening'), 1900);
    const t3 = setTimeout(() => setStage('entering'), 3450);
    const t4 = setTimeout(() => finishOnce(), 4050);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isDoorsOpen = stage === 'opening' || stage === 'entering';
  const isUnlocked = stage !== 'locked';

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: stage === 'entering' ? 0 : 1 }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex h-dvh w-screen select-none items-center justify-center overflow-hidden bg-[#040609]"
      role="dialog"
      aria-modal="true"
      aria-label="Bunker eshigi ochilishi"
    >
      {/* Revealed Interior: Glowing Bunker Vault Corridor Behind the Doors */}
      <motion.div
        className="absolute inset-0 overflow-hidden"
        animate={
          stage === 'entering'
            ? { scale: 1.32, filter: 'brightness(1.25)' }
            : isDoorsOpen
              ? { scale: 1.14, filter: 'brightness(1.05)' }
              : { scale: 1.0, filter: 'brightness(0.45)' }
        }
        transition={{ duration: 1.75, ease: [0.22, 1, 0.36, 1] }}
      >
        <img
          src="/images/bunker-vault.jpg"
          alt="Bunker ichkarisi"
          className="h-full w-full object-cover"
          draggable={false}
        />

        {/* Volumetric Emerald & Amber Light Burst Pouring Through Opening Doors */}
        <motion.div
          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(52,211,153,0.42),rgba(245,158,11,0.22)_38%,rgba(4,6,9,0.82)_78%)]"
          animate={{ opacity: isDoorsOpen ? [0.4, 0.95, 0.55] : 0.15 }}
          transition={{ duration: 1.5, ease: 'easeOut' }}
        />

        {/* Inner Emergency Welcome Banner Revealed Inside */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={
            isDoorsOpen ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.92 }
          }
          transition={{ duration: 0.7, delay: 0.3 }}
          className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center"
        >
          <div className="rounded-full border border-emerald-400/50 bg-slate-950/75 px-4 py-1.5 font-mono text-xs font-black uppercase tracking-[0.25em] text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.45)] backdrop-blur-md">
            KIRISH RUXSAT ETILDI
          </div>
          <h2 className="mt-3 text-3xl font-black tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.95)] sm:text-5xl">
            BUNKERGA XUSH KELIBSIZ
          </h2>
          {catastropheTitle && (
            <p className="mt-2 rounded-xl border border-amber-500/40 bg-slate-950/80 px-4 py-1.5 font-mono text-xs font-bold text-amber-300 backdrop-blur-sm sm:text-sm">
              TAHDID: {catastropheTitle}
            </p>
          )}
        </motion.div>
      </motion.div>

      {/* Camera Micro-Shake Wrapper for Heavy Steel Blast Doors */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        animate={
          stage === 'opening'
            ? {
                x: [0, -4, 4, -3, 2, -1, 0],
                y: [0, 2, -2, 1, -1, 0],
              }
            : { x: 0, y: 0 }
        }
        transition={{ duration: 0.85, ease: 'easeInOut' }}
      >
        {/* LEFT ARMORED BLAST DOOR */}
        <motion.div
          initial={{ x: '0%' }}
          animate={{ x: isDoorsOpen ? '-104%' : '0%' }}
          transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 left-0 w-1/2 overflow-hidden border-r-4 border-amber-500/70 bg-gradient-to-br from-[#1b222e] via-[#0e131b] to-[#080b10] shadow-[18px_0_45px_rgba(0,0,0,0.9)]"
        >
          {/* Steel Armor Plate Ribbing */}
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(148,163,184,0.1) 0px, rgba(148,163,184,0.1) 2px, transparent 2px, transparent 48px)',
            }}
          />
          <div className="hazard-stripes absolute inset-y-0 right-0 w-3.5 sm:w-5" />
          <div className="hazard-stripes absolute inset-x-0 top-0 h-3" />
          <div className="hazard-stripes absolute inset-x-0 bottom-0 h-3" />

          {/* Heavy Horizontal Steel Locking Pistons */}
          <motion.div
            animate={{ x: isUnlocked ? '-28%' : '0%' }}
            transition={{ duration: 0.75, ease: 'easeInOut' }}
            className="absolute top-[28%] right-3 flex h-8 w-36 items-center justify-end rounded-l-lg border border-slate-500/50 bg-gradient-to-l from-slate-600 to-slate-800 pr-3 shadow-xl sm:w-56"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          </motion.div>
          <motion.div
            animate={{ x: isUnlocked ? '-28%' : '0%' }}
            transition={{ duration: 0.75, ease: 'easeInOut', delay: 0.08 }}
            className="absolute bottom-[28%] right-3 flex h-8 w-36 items-center justify-end rounded-l-lg border border-slate-500/50 bg-gradient-to-l from-slate-600 to-slate-800 pr-3 shadow-xl sm:w-56"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          </motion.div>

          {/* Left Stencil Marking */}
          <div className="absolute bottom-8 left-6 hidden font-mono text-xs font-black tracking-[0.3em] text-slate-500/65 sm:block">
            SEKTOR-A // QALQON-01
          </div>
        </motion.div>

        {/* RIGHT ARMORED BLAST DOOR */}
        <motion.div
          initial={{ x: '0%' }}
          animate={{ x: isDoorsOpen ? '104%' : '0%' }}
          transition={{ duration: 1.55, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-y-0 right-0 w-1/2 overflow-hidden border-l-4 border-amber-500/70 bg-gradient-to-bl from-[#1b222e] via-[#0e131b] to-[#080b10] shadow-[-18px_0_45px_rgba(0,0,0,0.9)]"
        >
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(148,163,184,0.1) 0px, rgba(148,163,184,0.1) 2px, transparent 2px, transparent 48px)',
            }}
          />
          <div className="hazard-stripes absolute inset-y-0 left-0 w-3.5 sm:w-5" />
          <div className="hazard-stripes absolute inset-x-0 top-0 h-3" />
          <div className="hazard-stripes absolute inset-x-0 bottom-0 h-3" />

          {/* Heavy Horizontal Steel Locking Pistons */}
          <motion.div
            animate={{ x: isUnlocked ? '28%' : '0%' }}
            transition={{ duration: 0.75, ease: 'easeInOut' }}
            className="absolute top-[28%] left-3 flex h-8 w-36 items-center justify-start rounded-r-lg border border-slate-500/50 bg-gradient-to-r from-slate-600 to-slate-800 pl-3 shadow-xl sm:w-56"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          </motion.div>
          <motion.div
            animate={{ x: isUnlocked ? '28%' : '0%' }}
            transition={{ duration: 0.75, ease: 'easeInOut', delay: 0.08 }}
            className="absolute bottom-[28%] left-3 flex h-8 w-36 items-center justify-start rounded-r-lg border border-slate-500/50 bg-gradient-to-r from-slate-600 to-slate-800 pl-3 shadow-xl sm:w-56"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
          </motion.div>

          <div className="absolute right-6 bottom-8 hidden font-mono text-xs font-black tracking-[0.3em] text-slate-500/65 sm:block">
            PO&apos;LAT // GERMETIK TIZIM
          </div>
        </motion.div>

        {/* Pressurized Steam Vent Burst along Center Seam */}
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scaleY: 0.3 }}
          animate={
            stage === 'unlocking'
              ? { opacity: [0, 0.75, 0.25], scaleY: [0.4, 1.15, 1.35] }
              : isDoorsOpen
                ? { opacity: 0, scale: 1.5 }
                : { opacity: 0 }
          }
          transition={{ duration: 1.1, ease: 'easeOut' }}
          className="absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 bg-gradient-to-r from-transparent via-slate-200/35 to-transparent blur-2xl sm:w-40"
        />

        {/* CENTER ROTATING CIRCULAR VAULT WHEEL MECHANISM */}
        <motion.div
          animate={
            isDoorsOpen
              ? { x: '-115vw', opacity: 0, scale: 0.85 }
              : { x: 0, opacity: 1, scale: 1 }
          }
          transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <motion.div
            animate={{ rotate: isUnlocked ? 210 : 0 }}
            transition={{ duration: 1.15, ease: [0.34, 1.56, 0.64, 1] }}
            className="relative flex h-44 w-44 items-center justify-center rounded-full border-8 border-slate-600 bg-gradient-to-br from-[#2a3342] via-[#121720] to-[#080a0f] shadow-[0_0_60px_rgba(0,0,0,0.95),inset_0_2px_10px_rgba(255,255,255,0.12)] sm:h-64 sm:w-64"
          >
            {/* Outer Gear Notches SVG */}
            <svg
              viewBox="0 0 200 200"
              className="absolute inset-0 h-full w-full"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="100"
                r="82"
                fill="none"
                stroke={isUnlocked ? '#34d399' : '#f59e0b'}
                strokeWidth="3"
                strokeDasharray="16 10"
                opacity="0.7"
              />
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <g key={deg} transform={`rotate(${deg} 100 100)`}>
                  <rect
                    x="94"
                    y="12"
                    width="12"
                    height="72"
                    rx="4"
                    fill="#334155"
                    stroke="#64748b"
                    strokeWidth="1.5"
                  />
                  <circle cx="100" cy="22" r="4" fill={isUnlocked ? '#34d399' : '#f59e0b'} />
                </g>
              ))}
              <circle
                cx="100"
                cy="100"
                r="38"
                fill="#0f172a"
                stroke="#475569"
                strokeWidth="4"
              />
            </svg>

            <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-2 border-slate-500 bg-slate-950 shadow-inner sm:h-20 sm:w-20">
              {isUnlocked ? (
                <LockOpen className="h-7 w-7 text-emerald-400 sm:h-9 sm:w-9" />
              ) : (
                <Radiation className="h-7 w-7 animate-spin text-amber-400 [animation-duration:3s] sm:h-9 sm:w-9" />
              )}
            </div>
          </motion.div>
        </motion.div>

        {/* Top Status Telemetry Bar */}
        <motion.div
          animate={{ opacity: isDoorsOpen ? 0 : 1, y: isDoorsOpen ? -24 : 0 }}
          transition={{ duration: 0.4 }}
          className="absolute top-6 inset-x-4 flex justify-center sm:top-10"
        >
          <div className="flex items-center gap-2.5 rounded-2xl border border-amber-500/45 bg-slate-950/90 px-4 py-2.5 shadow-2xl backdrop-blur-md">
            <ShieldAlert
              className={`h-5 w-5 ${
                isUnlocked ? 'text-emerald-400' : 'animate-pulse text-rose-400'
              }`}
            />
            <span className="font-mono text-xs font-black uppercase tracking-widest text-white sm:text-sm">
              {stage === 'locked'
                ? 'SHLYUZ QULFI TEKSHIRILMOQDA...'
                : 'GIDRAVLIK QULF OCHILDI — BUNKERGA KIRING!'}
            </span>
          </div>
        </motion.div>
      </motion.div>

      {/* Skip Cutscene Button */}
      <button
        type="button"
        onClick={finishOnce}
        className="absolute right-4 bottom-5 z-20 inline-flex items-center gap-1.5 rounded-xl border border-slate-600/70 bg-slate-950/75 px-3.5 py-2 font-mono text-xs font-bold text-slate-300 backdrop-blur-md transition hover:border-amber-400 hover:text-amber-200"
      >
        <span>O&apos;tkazib yuborish</span>
        <FastForward className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
}
