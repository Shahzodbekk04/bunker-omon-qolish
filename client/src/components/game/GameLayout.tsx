import { useState } from 'react';
import { motion } from 'framer-motion';
import type {
  CardItem,
  ClientGameState,
  CoreCardCategory,
  SpecialActionRequest,
} from '@bunker/shared';
import { AlertTriangle, ArrowRight, Package } from 'lucide-react';
import { DiscussionStage } from './DiscussionStage';
import { MyCardsModal } from './MyCardsModal';
import { PlayersRosterModal } from './PlayersRosterModal';
import { RevealSpotlightStage } from './RevealSpotlightStage';
import { SpecialCardModal } from './SpecialCardModal';
import { ThreatsDossierModal } from './ThreatsDossierModal';
import { VotingStage } from './VotingStage';

export type VaultDrawerType = 'cards' | 'roster' | 'threats' | null;

interface GameLayoutProps {
  gameState: ClientGameState;
  errorMsg: string | null;
  voiceMode: boolean;
  openDrawer: VaultDrawerType;
  onSetDrawer: (drawer: VaultDrawerType) => void;
  onToggleVoiceMode: () => void;
  onSkipEvent: () => void;
  onRevealCard: (category: CoreCardCategory) => void;
  onFinishTurn: () => void;
  onReadyToVote: () => void;
  onForceStartVoting: () => void;
  onCastVote: (targetId: string) => void;
  onForceFinalizeVoting: () => void;
  onAdvanceTieDefense: () => void;
  onFinishLastWords: () => void;
  onUseSpecialCard: (req: SpecialActionRequest) => void;
  onSendChat: (text: string, sticker?: string) => void;
  onSendReaction: (emoji: string) => void;
  onSparkDebate: () => void;
}

export function GameLayout({
  gameState,
  errorMsg,
  voiceMode,
  openDrawer,
  onSetDrawer,
  onToggleVoiceMode,
  onSkipEvent,
  onRevealCard,
  onFinishTurn,
  onReadyToVote,
  onForceStartVoting,
  onCastVote,
  onForceFinalizeVoting,
  onAdvanceTieDefense,
  onFinishLastWords,
  onUseSpecialCard,
  onSendChat,
  onSendReaction,
  onSparkDebate,
}: GameLayoutProps) {
  const [specialModalCard, setSpecialModalCard] = useState<CardItem | null>(
    null,
  );

  const me = gameState.players.find((p) => p.id === gameState.selfId);

  const triggerSpecialFromShortcut = () => {
    const slot = gameState.selfCards.find(
      (c) => c.category === 'maxsus' && !c.used,
    );
    if (slot) {
      setSpecialModalCard(slot.card);
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 min-h-0 flex-col overflow-y-auto px-2.5 py-1.5 sm:px-5 sm:py-4 md:overflow-hidden">
      {errorMsg && (
        <div className="mb-2.5 shrink-0 rounded-xl border border-rose-500/55 bg-rose-950/60 px-4 py-2 text-xs font-semibold text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Stage 1: ROUND_EVENT */}
      {gameState.phase === 'ROUND_EVENT' && (
        <div className="my-auto flex w-full justify-center py-1">
          <motion.section
            initial={{ scale: 0.94, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="terminal-panel relative w-full max-w-xl overflow-hidden rounded-2xl border-amber-500/60"
          >
            <div className="hazard-stripes h-2.5" />
            <div className="p-5 sm:p-7">
              <div className="font-mono text-xs font-black uppercase tracking-widest text-amber-400">
                {gameState.round}-RAUND HODISALARI
              </div>
              <h2 className="mt-1 text-2xl font-black text-white">
                Bunkerdagi yangi holat!
              </h2>

              {gameState.latestRoundItem && (
                <div className="mt-4 rounded-xl border border-lime-500/45 bg-lime-950/25 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-lime-300">
                    <Package className="h-4 w-4" /> Topilgan Bunker Buyumi
                  </div>
                  <div className="mt-1 text-base font-black text-white">
                    {gameState.latestRoundItem.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {gameState.latestRoundItem.description}
                  </p>
                </div>
              )}

              {gameState.latestRoundThreat && (
                <div className="mt-3 rounded-xl border border-rose-500/55 bg-rose-950/35 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-rose-300">
                    <AlertTriangle className="h-4 w-4" /> Yangi Tahdid (Ugroza)
                  </div>
                  <div className="mt-1 text-base font-black text-white">
                    {gameState.latestRoundThreat.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-300">
                    {gameState.latestRoundThreat.description}
                  </p>
                </div>
              )}

              {(me?.isHost ||
                gameState.players.filter((p) => !p.isBot).length <= 1) && (
                <button
                  type="button"
                  onClick={onSkipEvent}
                  className="mt-5 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400"
                >
                  Raundni boshlash
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.section>
        </div>
      )}

      {/* Stage 2: CARD_REVEAL (Focused Speaker Spotlight) */}
      {gameState.phase === 'CARD_REVEAL' && (
        <RevealSpotlightStage
          gameState={gameState}
          onOpenMyCards={() => onSetDrawer('cards')}
          onFinishTurn={onFinishTurn}
          onSendChat={(text) => onSendChat(text)}
          onSendReaction={onSendReaction}
          onOpenSpecial={triggerSpecialFromShortcut}
        />
      )}

      {/* Stage 3: DISCUSSION (Dedicated Discussion Hall) */}
      {gameState.phase === 'DISCUSSION' && (
        <DiscussionStage
          gameState={gameState}
          voiceMode={voiceMode}
          onToggleVoiceMode={onToggleVoiceMode}
          onSendChat={(text) => onSendChat(text)}
          onSendReaction={onSendReaction}
          onSparkDebate={onSparkDebate}
          onReadyToVote={onReadyToVote}
          onForceStartVoting={onForceStartVoting}
          onOpenRoster={() => onSetDrawer('roster')}
          onOpenSpecial={triggerSpecialFromShortcut}
        />
      )}

      {/* Stage 4: VOTING / TIE_DEFENSE / TIE_REVOTE / ELIMINATION_LAST_WORDS */}
      {(gameState.phase === 'VOTING' ||
        gameState.phase === 'TIE_DEFENSE' ||
        gameState.phase === 'TIE_REVOTE' ||
        gameState.phase === 'ELIMINATION_LAST_WORDS') && (
        <VotingStage
          gameState={gameState}
          onCastVote={onCastVote}
          onForceFinalizeVoting={onForceFinalizeVoting}
          onAdvanceTieDefense={onAdvanceTieDefense}
          onFinishLastWords={onFinishLastWords}
          onSendChat={(text) => onSendChat(text)}
          onOpenSpecial={triggerSpecialFromShortcut}
        />
      )}

      {/* Dedicated Vault Drawers */}
      <MyCardsModal
        open={openDrawer === 'cards'}
        gameState={gameState}
        onClose={() => onSetDrawer(null)}
        onRevealCard={onRevealCard}
        onOpenSpecialModal={(c) => setSpecialModalCard(c)}
      />

      <PlayersRosterModal
        open={openDrawer === 'roster'}
        gameState={gameState}
        onClose={() => onSetDrawer(null)}
      />

      <ThreatsDossierModal
        open={openDrawer === 'threats'}
        gameState={gameState}
        onClose={() => onSetDrawer(null)}
      />

      {/* Special Condition Card Execution Modal */}
      <SpecialCardModal
        open={
          Boolean(specialModalCard) || Boolean(gameState.pendingSpecialChoice)
        }
        card={specialModalCard}
        gameState={gameState}
        onClose={() => setSpecialModalCard(null)}
        onConfirm={(req) => {
          onUseSpecialCard(req);
          if (
            !gameState.pendingSpecialChoice &&
            specialModalCard?.specialEffectId !== 'draw_two_facts'
          ) {
            setSpecialModalCard(null);
          } else if (gameState.pendingSpecialChoice) {
            setSpecialModalCard(null);
          }
        }}
      />
    </main>
  );
}
