import { useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';

const FLOATING_EMBERS = [
  { id: 1, left: '14%', bottom: '12%', size: 3, delay: 0, dur: 6.5, color: 'bg-emerald-300' },
  { id: 2, left: '26%', bottom: '18%', size: 2.5, delay: 1.2, dur: 7.2, color: 'bg-amber-300' },
  { id: 3, left: '42%', bottom: '10%', size: 3, delay: 0.6, dur: 5.8, color: 'bg-amber-400' },
  { id: 4, left: '56%', bottom: '14%', size: 2, delay: 2.1, dur: 6.8, color: 'bg-orange-300' },
  { id: 5, left: '68%', bottom: '20%', size: 3.5, delay: 0.9, dur: 7.5, color: 'bg-amber-300' },
  { id: 6, left: '80%', bottom: '15%', size: 2.5, delay: 1.8, dur: 6.2, color: 'bg-emerald-300' },
];

export function BunkerHeroVisual() {
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: ny * -5, y: nx * 6 });
  };

  const resetTilt = () => setTilt({ x: 0, y: 0 });

  return (
    <motion.div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      animate={{
        rotateX: tilt.x,
        rotateY: tilt.y,
        y: [0, -4, 0],
      }}
      transition={{
        rotateX: { type: 'spring', stiffness: 140, damping: 18 },
        rotateY: { type: 'spring', stiffness: 140, damping: 18 },
        y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
      }}
      style={{ transformStyle: 'preserve-3d' }}
      className="group relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-amber-500/40 bg-[#07090d] shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
    >
      {/* Living Camera Motion on the Bunker Gate Artwork */}
      <motion.img
        src="/images/bunker-vault.jpg"
        alt="Yerosti Bunker shlyuzi"
        decoding="async"
        className="h-full w-full select-none object-cover will-change-transform"
        animate={{
          scale: [1.04, 1.11, 1.06, 1.1, 1.04],
          x: ['0%', '-1.8%', '1.4%', '-1%', '0%'],
          y: ['0%', '-1.2%', '1%', '-0.8%', '0%'],
          rotate: [0, -0.6, 0.5, -0.3, 0],
        }}
        transition={{
          duration: 18,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        draggable={false}
      />

      {/* Animated Pulsing Beacon Glows (Top, Left & Right Hazard Lights + Left Green Terminal) */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[11%] left-[55%] h-14 w-14 -translate-x-1/2 rounded-full bg-amber-400/35 blur-xl"
        animate={{ opacity: [0.25, 0.85, 0.3, 0.75, 0.25], scale: [0.9, 1.25, 0.95] }}
        transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[32%] left-[40%] h-12 w-12 -translate-x-1/2 rounded-full bg-orange-500/30 blur-xl"
        animate={{ opacity: [0.2, 0.7, 0.2] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut', delay: 0.7 }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[30%] left-[75%] h-12 w-12 -translate-x-1/2 rounded-full bg-amber-400/30 blur-xl"
        animate={{ opacity: [0.25, 0.75, 0.25] }}
        transition={{ duration: 3.1, repeat: Infinity, ease: 'easeInOut', delay: 1.4 }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute top-[54%] left-[13%] h-16 w-16 -translate-x-1/2 rounded-full bg-emerald-400/30 blur-xl"
        animate={{ opacity: [0.3, 0.85, 0.45, 0.9, 0.3] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Drifting Mist / Fog Layer */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-15%] bottom-0 h-1/2 bg-gradient-to-t from-slate-950/85 via-amber-950/10 to-transparent"
        animate={{ x: ['-4%', '4%', '-4%'], opacity: [0.55, 0.8, 0.55] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Rising Atmospheric Embers */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {FLOATING_EMBERS.map((mote) => (
          <motion.span
            key={mote.id}
            style={{
              left: mote.left,
              bottom: mote.bottom,
              width: mote.size,
              height: mote.size,
            }}
            className={`absolute rounded-full ${mote.color} opacity-70 blur-[0.5px]`}
            animate={{
              y: [0, -75, -135],
              x: [0, 8, -6],
              opacity: [0, 0.85, 0],
            }}
            transition={{
              duration: mote.dur,
              delay: mote.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
          />
        ))}
      </div>

      {/* Subtle Security Laser Scan Sweep */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-400/55 to-transparent shadow-[0_0_12px_rgba(16,185,129,0.65)]"
        animate={{ top: ['-4%', '106%'] }}
        transition={{
          duration: 5.5,
          repeat: Infinity,
          repeatDelay: 2.5,
          ease: 'linear',
        }}
      />

      {/* Dark Vignette Border Blending */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_32px_rgba(6,8,11,0.9)]"
      />

      {/* Compact Live Vault HUD Pill */}
      <div className="pointer-events-none absolute right-2.5 bottom-2.5 flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-slate-950/80 px-2.5 py-1 backdrop-blur-sm">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
        <ShieldCheck className="h-3 w-3 text-emerald-300" />
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-200">
          SHLYUZ-01 // HIMOYA FAOL
        </span>
      </div>
    </motion.div>
  );
}
