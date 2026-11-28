import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { FastForward, Loader2, Volume2 } from 'lucide-react';
import { soundEngine } from '../../utils/sound';
import {
  getCachedBunkerVideoUrl,
  preloadBunkerIntroVideo,
  subscribeVideoPreloadProgress,
} from '../../utils/videoPreloader';

interface BunkerGateCutsceneProps {
  catastropheTitle?: string;
  onComplete: () => void;
}

export function BunkerGateCutscene({
  onComplete,
}: BunkerGateCutsceneProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const finishedRef = useRef(false);

  const [videoSrc, setVideoSrc] = useState<string | null>(() =>
    getCachedBunkerVideoUrl(),
  );
  const [downloadPct, setDownloadPct] = useState<number>(() =>
    getCachedBunkerVideoUrl() ? 100 : 0,
  );
  const [isVideoReady, setIsVideoReady] = useState<boolean>(() =>
    Boolean(getCachedBunkerVideoUrl()),
  );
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

  // Acquire locally buffered Blob URL first so slow networks NEVER freeze mid-playback
  useEffect(() => {
    if (videoSrc) return;
    let active = true;
    const unsub = subscribeVideoPreloadProgress((pct) => {
      if (active) setDownloadPct(pct);
    });

    preloadBunkerIntroVideo()
      .then((url) => {
        if (active) {
          setVideoSrc(url);
        }
      })
      .catch(() => {
        if (active) {
          setVideoSrc('/videos/bunker-intro.mp4');
        }
      });

    return () => {
      active = false;
      unsub();
    };
  }, [videoSrc]);

  // Play cleanly once buffered src is attached, NEVER cutting off mid-playback
  useEffect(() => {
    if (!videoSrc) return;
    const vid = videoRef.current;
    if (!vid) return;

    const wantMuted = soundEngine.isMuted();
    vid.muted = wantMuted;
    vid.currentTime = 0;

    let started = false;
    let lastTime = -1;
    let frozenTicks = 0;
    const startedAt = Date.now();

    const attemptPlay = async () => {
      try {
        await vid.play();
        started = true;
        setIsVideoReady(true);
      } catch {
        // If browser blocks unmuted autoplay after async wait, play muted smoothly
        vid.muted = true;
        if (!wantMuted) {
          setNeedsUnmuteTap(true);
        }
        try {
          await vid.play();
          started = true;
          setIsVideoReady(true);
        } catch {
          finishOnce();
        }
      }
    };

    void attemptPlay();

    // Only exit on true permanent decoder freeze (6s frozen) or 28s runaway guard
    const stallWatch = setInterval(() => {
      if (finishedRef.current) return;
      if (vid.ended) {
        finishOnce();
        return;
      }
      const elapsed = Date.now() - startedAt;
      if (elapsed > 28000) {
        finishOnce();
        return;
      }
      if (started && !vid.paused) {
        if (Math.abs(vid.currentTime - lastTime) < 0.02) {
          frozenTicks++;
          if (frozenTicks >= 4) {
            finishOnce();
          }
        } else {
          frozenTicks = 0;
          lastTime = vid.currentTime;
        }
      }
    }, 1500);

    return () => {
      clearInterval(stallWatch);
    };
  }, [videoSrc, finishOnce]);

  const handleEnableSound = () => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = false;
    setNeedsUnmuteTap(false);
    void vid.play().catch(() => {});
  };

  const handleTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.currentTime > 0 && !isVideoReady) {
      setIsVideoReady(true);
    }
    if (!Number.isFinite(vid.duration) || vid.duration <= 0) return;
    if (!fadingOut && vid.duration - vid.currentTime <= 0.38) {
      setFadingOut(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: fadingOut ? 0 : 1 }}
      transition={{ duration: fadingOut ? 0.38 : 0.2, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 flex h-dvh w-screen select-none items-center justify-center overflow-hidden bg-black"
      role="dialog"
      aria-modal="true"
      aria-label="Bunker eshigi ochilishi"
    >
      {/* Background Bunker Gate Poster visible cleanly while buffering on slow connections */}
      <img
        src="/images/bunker-vault.jpg"
        alt="Bunker shlyuzi"
        className="absolute inset-0 h-full w-full object-cover opacity-75"
        draggable={false}
      />

      {videoSrc && (
        <video
          ref={videoRef}
          src={videoSrc}
          poster="/images/bunker-vault.jpg"
          playsInline
          preload="auto"
          onCanPlay={() => setIsVideoReady(true)}
          onTimeUpdate={handleTimeUpdate}
          onEnded={finishOnce}
          onError={finishOnce}
          className={`relative z-10 h-full w-full object-cover transition-opacity duration-300 ${
            isVideoReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Download / Buffering Progress Overlay ONLY when waiting on slow connection */}
      {(!videoSrc || !isVideoReady) && (
        <div className="relative z-20 mx-4 flex w-full max-w-xs flex-col items-center rounded-2xl border border-amber-500/45 bg-slate-950/85 px-5 py-4 text-center shadow-2xl backdrop-blur-md">
          <Loader2 className="h-6 w-6 animate-spin text-amber-400" />
          <div className="mt-2 font-mono text-xs font-bold uppercase tracking-wider text-amber-200">
            Shlyuz ochilishiga tayyorlanmoqda... {downloadPct}%
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all duration-200"
              style={{ width: `${Math.max(8, downloadPct)}%` }}
            />
          </div>
        </div>
      )}

      {/* Subtle dark edge vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_0_80px_rgba(0,0,0,0.65)]"
      />

      {/* Controls: Sound unlock (if autoplay muted) & Skip */}
      <div className="absolute right-4 bottom-5 z-30 flex items-center gap-2">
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
