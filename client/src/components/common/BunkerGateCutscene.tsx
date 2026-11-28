import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FastForward, Volume2 } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

interface BunkerGateCutsceneProps {
  catastropheTitle?: string;
  onComplete: () => void;
}

export function BunkerGateCutscene({
  onComplete,
}: BunkerGateCutsceneProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [needsUnmuteTap, setNeedsUnmuteTap] = useState(false);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const vid = videoRef.current;
    if (vid) {
      try {
        vid.pause();
      } catch {
        // ignore
      }
    }
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const vid = videoRef.current;
    // Watchdog so slow/offline video loading never blocks game start
    const safetyTimer = setTimeout(() => {
      finishOnce();
    }, 14500);

    if (vid) {
      const wantMuted = soundEngine.isMuted();
      vid.muted = wantMuted;
      vid.currentTime = 0;

      const attemptPlay = async () => {
        try {
          await vid.play();
        } catch {
          // If browser blocks unmuted autoplay after WebSocket roundtrip, play muted cleanly
          vid.muted = true;
          if (!wantMuted) {
            setNeedsUnmuteTap(true);
          }
          try {
            await vid.play();
          } catch {
            finishOnce();
          }
        }
      };

      void attemptPlay();
    }

    return () => {
      clearTimeout(safetyTimer);
    };
  }, [finishOnce]);

  const handleEnableSound = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = false;
    setNeedsUnmuteTap(false);
    void vid.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid || !Number.isFinite(vid.duration) || vid.duration <= 0) return;
    if (!fadingOut && vid.duration - vid.currentTime <= 0.45) {
      setFadingOut(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: fadingOut ? 0 : 1 }}
      transition={{ duration: 0.45, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex h-dvh w-screen select-none items-center justify-center overflow-hidden bg-black"
      role="dialog"
      aria-modal="true"
      aria-label="Bunker eshigi ochilishi"
    >
      <video
        ref={videoRef}
        src="/videos/bunker-intro.mp4"
        poster="/images/bunker-vault.jpg"
        playsInline
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onEnded={finishOnce}
        onError={finishOnce}
        className="h-full w-full object-cover"
      />

      {/* Subtle dark edge vignette blending cleanly */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 shadow-[inset_0_0_80px_rgba(0,0,0,0.65)]"
      />

      {/* Controls: Optional sound unlock & Skip */}
      <div className="absolute right-4 bottom-5 z-20 flex items-center gap-2">
        {needsUnmuteTap && (
          <button
            type="button"
            onClick={handleEnableSound}
            className="inline-flex animate-pulse items-center gap-1.5 rounded-xl border border-amber-400/70 bg-amber-500/90 px-3.5 py-2 font-mono text-xs font-black text-slate-950 shadow-lg backdrop-blur-md hover:bg-amber-400"
          >
            <Volume2 className="h-4 w-4" />
            <span>Ovozni yoqish</span>
          </button>
        )}

        <button
          type="button"
          onClick={finishOnce}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-500/60 bg-slate-950/75 px-3.5 py-2 font-mono text-xs font-bold text-slate-200 backdrop-blur-md transition hover:border-amber-400 hover:text-amber-200"
        >
          <span>O&apos;tkazib yuborish</span>
          <FastForward className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
