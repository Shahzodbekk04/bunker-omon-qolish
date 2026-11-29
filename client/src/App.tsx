import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BotDifficulty,
  ClientGameState,
  CoreCardCategory,
  NarratorAnnouncement,
  NarratorVoice,
  ReactionEvent,
  RoomJoinedPayload,
  RoomSettings,
  SpecialActionRequest,
} from '@bunker/shared';
import { BunkerGateCutscene } from './components/common/BunkerGateCutscene';
import { GoogleAiKeyModal } from './components/common/GoogleAiKeyModal';
import { NarratorBanner } from './components/common/NarratorBanner';
import { ReactionOverlay } from './components/common/ReactionOverlay';
import { RulesModal } from './components/common/RulesModal';
import { SettingsModal } from './components/common/SettingsModal';
import { TerminalHeader } from './components/common/TerminalHeader';
import { GameLayout, type VaultDrawerType } from './components/game/GameLayout';
import { FinalScreen } from './components/screens/FinalScreen';
import { HomeScreen } from './components/screens/HomeScreen';
import { IntroScreen } from './components/screens/IntroScreen';
import { LobbyScreen } from './components/screens/LobbyScreen';
import { usePwaInstall } from './hooks/usePwaInstall';
import { narratorPlayer } from './utils/narratorPlayer';
import { emitWithAck, getSocket } from './utils/socket';
import { soundEngine } from './utils/sound';
import { themeMusicPlayer } from './utils/themeMusicPlayer';
import { preloadBunkerIntroVideo } from './utils/videoPreloader';
import {
  clearSession,
  getSavedPlayerName,
  getSavedSession,
  getSavedVoiceMode,
  savePlayerName,
  saveSession,
  saveVoiceMode,
} from './utils/storage';

export function App() {
  const [gameState, setGameState] = useState<ClientGameState | null>(null);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [muted, setMuted] = useState(() => soundEngine.isMuted());
  const [voiceMode, setVoiceMode] = useState(() => getSavedVoiceMode());
  const [narratorEnabled, setNarratorEnabled] = useState(() =>
    narratorPlayer.isEnabled(),
  );
  const [narratorVoice, setNarratorVoice] = useState<NarratorVoice>(() =>
    narratorPlayer.getVoice(),
  );
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [keyModalOpen, setKeyModalOpen] = useState(false);
  const [geminiAvailable, setGeminiAvailable] = useState(false);
  const [openDrawer, setOpenDrawer] = useState<VaultDrawerType>(null);
  const [reactions, setReactions] = useState<ReactionEvent[]>([]);
  const [showGateCutscene, setShowGateCutscene] = useState(false);
  const seenAnnouncementIdsRef = useRef<Set<string>>(new Set());
  const prevPhaseRef = useRef<ClientGameState['phase'] | null>(null);
  const showGateCutsceneRef = useRef(false);
  const deferredIntroAnnouncementRef = useRef<NarratorAnnouncement | null>(null);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = (await res.json()) as { geminiAvailable?: boolean };
        setGeminiAvailable(Boolean(data.geminiAvailable));
      }
    } catch {
      // ignore offline
    }
  }, []);

  useEffect(() => {
    void refreshHealth();
    const preloadTimer = setTimeout(() => {
      void preloadBunkerIntroVideo();
    }, 600);
    return () => clearTimeout(preloadTimer);
  }, [refreshHealth]);

  useEffect(() => {
    themeMusicPlayer.setContext({
      isHomeScreen: !gameState,
      inCutscene: showGateCutscene,
    });
  }, [gameState, showGateCutscene]);

  const { canInstall, promptInstall } = usePwaInstall();

  const urlRoomCode =
    new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? '';

  const showError = useCallback((msg?: string) => {
    if (!msg) return;
    setErrorMsg(msg);
    setTimeout(() => {
      setErrorMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  const handleAnnouncement = useCallback((ann: NarratorAnnouncement | null) => {
    if (!ann) return;
    if (seenAnnouncementIdsRef.current.has(ann.id)) return;
    seenAnnouncementIdsRef.current.add(ann.id);
    if (seenAnnouncementIdsRef.current.size > 100) {
      const oldest = seenAnnouncementIdsRef.current.values().next().value;
      if (oldest) seenAnnouncementIdsRef.current.delete(oldest);
    }

    // Hold intro voice until the full-screen bunker gate finishes opening, while prefetching audio now
    if (
      showGateCutsceneRef.current ||
      (ann.category === 'intro' && prevPhaseRef.current !== 'INTRO')
    ) {
      deferredIntroAnnouncementRef.current = ann;
      if (ann.speak !== false) {
        narratorPlayer.prefetch(ann.text);
      }
      return;
    }

    narratorPlayer.enqueue(ann);
  }, []);

  const handleGateCutsceneComplete = useCallback(() => {
    showGateCutsceneRef.current = false;
    setShowGateCutscene(false);
    const pending = deferredIntroAnnouncementRef.current;
    deferredIntroAnnouncementRef.current = null;
    if (pending) {
      narratorPlayer.enqueue(pending);
    }
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const tryAutoReconnect = () => {
      const saved = getSavedSession();
      if (!saved) return;
      if (urlRoomCode && urlRoomCode !== saved.roomCode) return;

      socket.emit(
        'join_room',
        {
          roomCode: saved.roomCode,
          playerName: getSavedPlayerName() || "O'yinchi",
          playerToken: saved.playerToken,
        },
        (res: { ok: boolean }) => {
          if (!res?.ok) {
            clearSession();
          }
        },
      );
    };

    const onConnect = () => {
      setConnected(true);
      tryAutoReconnect();
    };

    const onDisconnect = () => {
      setConnected(false);
    };

    const onRoomJoined = (payload: RoomJoinedPayload) => {
      saveSession(payload);
      setErrorMsg(null);
      if (window.history.replaceState) {
        const nextUrl = `${window.location.pathname}?room=${payload.roomCode}`;
        window.history.replaceState(null, '', nextUrl);
      }
    };

    const onRoomState = (state: ClientGameState) => {
      const prevPhase = prevPhaseRef.current;
      prevPhaseRef.current = state.phase;

      if (state.phase === 'LOBBY') {
        try {
          sessionStorage.removeItem('bunker_cutscene_seen');
        } catch {
          // ignore
        }
        showGateCutsceneRef.current = false;
        setShowGateCutscene(false);
        deferredIntroAnnouncementRef.current = null;
      } else if (state.phase === 'INTRO' && prevPhase !== 'INTRO') {
        const cutsceneKey = `${state.roomCode}:${state.catastrophe?.id ?? 'intro'}`;
        let alreadySeen = false;
        try {
          alreadySeen =
            sessionStorage.getItem('bunker_cutscene_seen') === cutsceneKey;
          if (!alreadySeen) {
            sessionStorage.setItem('bunker_cutscene_seen', cutsceneKey);
          }
        } catch {
          // ignore storage errors
        }
        if (!alreadySeen) {
          showGateCutsceneRef.current = true;
          setShowGateCutscene(true);
        } else if (deferredIntroAnnouncementRef.current) {
          const pending = deferredIntroAnnouncementRef.current;
          deferredIntroAnnouncementRef.current = null;
          narratorPlayer.enqueue(pending);
        }
      }

      setGameState(state);
      setGeminiAvailable(state.geminiEnabledOnServer);
      setLoading(false);
      if (state.latestAnnouncement) {
        handleAnnouncement(state.latestAnnouncement);
      }
    };

    const onNarratorSpeak = (ann: NarratorAnnouncement) => {
      handleAnnouncement(ann);
    };

    const onReaction = (reaction: ReactionEvent) => {
      setReactions((prev) => [...prev.slice(-5), reaction]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== reaction.id));
      }, 2800);
    };

    const onSoundCue = ({ cue }: { cue: string }) => {
      if (
        cue === 'siren' &&
        (showGateCutsceneRef.current ||
          prevPhaseRef.current === null ||
          prevPhaseRef.current === 'LOBBY')
      ) {
        return;
      }
      soundEngine.playCue(cue);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room_joined', onRoomJoined);
    socket.on('room_state', onRoomState);
    socket.on('narrator_speak', onNarratorSpeak);
    socket.on('reaction_event', onReaction);
    socket.on('sound_cue', onSoundCue);

    if (socket.connected) {
      setConnected(true);
      tryAutoReconnect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room_joined', onRoomJoined);
      socket.off('room_state', onRoomState);
      socket.off('narrator_speak', onNarratorSpeak);
      socket.off('reaction_event', onReaction);
      socket.off('sound_cue', onSoundCue);
    };
  }, [urlRoomCode, handleAnnouncement]);

  const handleCreateRoom = async (name: string) => {
    setLoading(true);
    savePlayerName(name);
    const res = await emitWithAck('create_room', { playerName: name });
    setLoading(false);
    if (!res.ok) showError(res.error);
  };

  const handleJoinRoom = async (roomCode: string, name: string) => {
    setLoading(true);
    savePlayerName(name);
    const saved = getSavedSession();
    const res = await emitWithAck('join_room', {
      roomCode,
      playerName: name,
      playerToken: saved?.roomCode === roomCode ? saved.playerToken : undefined,
    });
    setLoading(false);
    if (!res.ok) showError(res.error);
  };

  const handleCreateSolo = async (
    name: string,
    playerCount: number,
    botDifficulty: BotDifficulty,
  ) => {
    setLoading(true);
    savePlayerName(name);
    const res = await emitWithAck('create_solo', {
      playerName: name,
      playerCount,
      botDifficulty,
      bunkerCapacity: Math.max(2, Math.floor(playerCount / 2)),
    });
    setLoading(false);
    if (!res.ok) showError(res.error);
  };

  const handleLeaveRoom = () => {
    narratorPlayer.stop();
    seenAnnouncementIdsRef.current.clear();
    prevPhaseRef.current = null;
    showGateCutsceneRef.current = false;
    deferredIntroAnnouncementRef.current = null;
    setShowGateCutscene(false);
    try {
      sessionStorage.removeItem('bunker_cutscene_seen');
    } catch {
      // ignore
    }
    getSocket().emit('leave_room');
    clearSession();
    setGameState(null);
    setOpenDrawer(null);
    setErrorMsg(null);
    if (window.history.replaceState) {
      window.history.replaceState(null, '', window.location.pathname);
    }
  };

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  const handleToggleVoiceMode = () => {
    const next = !voiceMode;
    setVoiceMode(next);
    saveVoiceMode(next);
  };

  const handleToggleNarrator = () => {
    const next = !narratorEnabled;
    setNarratorEnabled(next);
    narratorPlayer.setEnabled(next);
    if (
      next &&
      gameState?.latestAnnouncement?.text &&
      gameState.latestAnnouncement.speak !== false
    ) {
      narratorPlayer.speakNow(gameState.latestAnnouncement.text);
    }
  };

  const handleChangeNarratorVoice = (voice: NarratorVoice) => {
    setNarratorVoice(voice);
    narratorPlayer.setVoice(voice);
    if (
      narratorEnabled &&
      gameState?.latestAnnouncement?.text &&
      gameState.latestAnnouncement.speak !== false
    ) {
      narratorPlayer.speakNow(gameState.latestAnnouncement.text);
    }
  };

  const isLockedSingleViewport =
    Boolean(gameState) &&
    gameState?.phase !== 'LOBBY' &&
    gameState?.phase !== 'INTRO' &&
    gameState?.phase !== 'FINAL_SIMULATION';

  return (
    <div
      className={`bunker-grid-bg crt-scanlines relative flex flex-col ${
        isLockedSingleViewport
          ? 'min-h-dvh md:h-dvh md:overflow-hidden'
          : 'min-h-dvh'
      }`}
    >
      {/* Persistent Underground Bunker Corridor Backdrop (from Intro Video) across all sections */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <img
          src="/images/bunker-corridor-bg.jpg"
          alt=""
          className="h-full w-full object-cover object-center opacity-45 brightness-95"
          draggable={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#06080b]/65 via-[#06080b]/40 to-[#06080b]/78" />
      </div>

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <TerminalHeader
        gameState={gameState}
        connected={connected}
        muted={muted}
        onToggleMute={handleToggleMute}
        voiceMode={voiceMode}
        onToggleVoiceMode={handleToggleVoiceMode}
        canInstallPwa={canInstall}
        onInstallPwa={() => {
          void promptInstall();
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenRules={() => setRulesOpen(true)}
        onLeaveRoom={gameState ? handleLeaveRoom : undefined}
        onOpenMyCards={() =>
          setOpenDrawer((d) => (d === 'cards' ? null : 'cards'))
        }
        onOpenRoster={() =>
          setOpenDrawer((d) => (d === 'roster' ? null : 'roster'))
        }
        onOpenThreats={() =>
          setOpenDrawer((d) => (d === 'threats' ? null : 'threats'))
        }
      />

      {gameState && gameState.phase !== 'LOBBY' && (
        <NarratorBanner
          announcement={gameState.latestAnnouncement}
          narratorEnabled={narratorEnabled}
          narratorVoice={narratorVoice}
          geminiAvailable={geminiAvailable}
          onToggleNarrator={handleToggleNarrator}
          onChangeVoice={handleChangeNarratorVoice}
          onOpenKeyModal={() => setKeyModalOpen(true)}
        />
      )}

      {!gameState ? (
        <HomeScreen
          initialName={getSavedPlayerName()}
          initialRoomCode={urlRoomCode}
          errorMsg={errorMsg}
          loading={loading}
          canInstallPwa={canInstall}
          geminiAvailable={geminiAvailable}
          narratorVoice={narratorVoice}
          onChangeNarratorVoice={handleChangeNarratorVoice}
          onOpenKeyModal={() => setKeyModalOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onInstallPwa={() => {
            void promptInstall();
          }}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onCreateSolo={handleCreateSolo}
        />
      ) : gameState.phase === 'LOBBY' ? (
        <LobbyScreen
          gameState={gameState}
          errorMsg={errorMsg}
          onUpdateSettings={async (patch: Partial<RoomSettings>) => {
            const r = await emitWithAck('update_settings', { settings: patch });
            if (!r.ok) showError(r.error);
          }}
          onAddBot={async () => {
            const r = await emitWithAck('add_bot');
            if (!r.ok) showError(r.error);
          }}
          onFillBots={async () => {
            const r = await emitWithAck('fill_bots');
            if (!r.ok) showError(r.error);
          }}
          onRemovePlayer={async (targetPlayerId: string) => {
            const r = await emitWithAck('remove_player', { targetPlayerId });
            if (!r.ok) showError(r.error);
          }}
          onStartGame={async () => {
            const r = await emitWithAck('start_game');
            if (!r.ok) showError(r.error);
          }}
        />
      ) : gameState.phase === 'INTRO' ? (
        <IntroScreen
          gameState={gameState}
          onReady={() => getSocket().emit('intro_ready')}
        />
      ) : gameState.phase === 'FINAL_SIMULATION' ? (
        <FinalScreen
          gameState={gameState}
          onReturnToLobby={async () => {
            const r = await emitWithAck('return_to_lobby');
            if (!r.ok) showError(r.error);
          }}
          onLeaveRoom={handleLeaveRoom}
        />
      ) : (
        <GameLayout
          gameState={gameState}
          errorMsg={errorMsg}
          voiceMode={voiceMode}
          openDrawer={openDrawer}
          onSetDrawer={setOpenDrawer}
          onToggleVoiceMode={handleToggleVoiceMode}
          onSkipEvent={() => getSocket().emit('skip_event')}
          onRevealCard={async (category: CoreCardCategory) => {
            const r = await emitWithAck('reveal_card', { category });
            if (!r.ok) showError(r.error);
          }}
          onFinishTurn={async () => {
            const r = await emitWithAck('finish_turn');
            if (!r.ok) showError(r.error);
          }}
          onReadyToVote={() => getSocket().emit('ready_to_vote')}
          onForceStartVoting={() => getSocket().emit('force_start_voting')}
          onCastVote={async (targetId: string) => {
            const r = await emitWithAck('cast_vote', { targetId });
            if (!r.ok) showError(r.error);
            else soundEngine.playVoteSonar();
          }}
          onForceFinalizeVoting={() =>
            getSocket().emit('force_finalize_voting')
          }
          onAdvanceTieDefense={() => getSocket().emit('advance_tie_defense')}
          onFinishLastWords={() => getSocket().emit('finish_last_words')}
          onUseSpecialCard={async (request: SpecialActionRequest) => {
            const r = await emitWithAck('use_special_card', { request });
            if (!r.ok) showError(r.error);
          }}
          onSendChat={async (text: string, sticker?: string) => {
            const r = await emitWithAck('send_chat', { text, sticker });
            if (!r.ok) showError(r.error);
          }}
          onSendReaction={(emoji: string) =>
            getSocket().emit('send_reaction', { emoji })
          }
          onSparkDebate={() => getSocket().emit('spark_debate')}
        />
      )}
      </div>

      <ReactionOverlay reactions={reactions} />
      {showGateCutscene && (
        <BunkerGateCutscene
          catastropheTitle={gameState?.catastrophe?.title}
          onComplete={handleGateCutsceneComplete}
        />
      )}
      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        sfxMuted={muted}
        onToggleSfxMute={handleToggleMute}
        narratorEnabled={narratorEnabled}
        narratorVoice={narratorVoice}
        onToggleNarrator={handleToggleNarrator}
        onChangeNarratorVoice={handleChangeNarratorVoice}
        onOpenRules={() => setRulesOpen(true)}
      />
      <GoogleAiKeyModal
        open={keyModalOpen}
        onClose={() => setKeyModalOpen(false)}
        onSuccess={() => {
          setGeminiAvailable(true);
          void refreshHealth();
        }}
      />
    </div>
  );
}

export default App;
