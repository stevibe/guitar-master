import React from 'react';
import { Flame, Lightbulb, Music, Sparkles } from 'lucide-react';
import type { GuitarToneMode } from '../audio/guitarEngine';
import { SOLO_PIECES } from '../data/solos';
import type { PlaybackPhase } from '../hooks/useSoloPlayer';
import type { SoloCategory, SoloPiece } from '../types/music';
import { TabViewer } from './TabViewer';
import { TransportBar } from './TransportBar';

interface SoloPracticePanelProps {
  selectedCategory: SoloCategory;
  onSelectCategory: (cat: SoloCategory) => void;
  selectedPiece: SoloPiece;
  onSelectPiece: (piece: SoloPiece) => void;
  phase: PlaybackPhase;
  countInBeat: number | null;
  activeNoteIndex: number | null;
  nextNoteIndex: number | null;
  bpm: number;
  loop: boolean;
  metronomeEnabled: boolean;
  guitarAudioEnabled: boolean;
  beatPulse: { count: number; isAccent: boolean };
  toneMode: GuitarToneMode;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onBpmChange: (bpm: number) => void;
  onToggleLoop: () => void;
  onToggleMetronome: () => void;
  onToggleGuitarAudio: () => void;
  onSelectTabNote: (index: number) => void;
}

export const SoloPracticePanel: React.FC<SoloPracticePanelProps> = ({
  selectedCategory,
  onSelectCategory,
  selectedPiece,
  onSelectPiece,
  phase,
  countInBeat,
  activeNoteIndex,
  nextNoteIndex,
  bpm,
  loop,
  metronomeEnabled,
  guitarAudioEnabled,
  beatPulse,
  toneMode,
  onPlay,
  onPause,
  onStop,
  onBpmChange,
  onToggleLoop,
  onToggleMetronome,
  onToggleGuitarAudio,
  onSelectTabNote,
}) => {
  const filteredPieces = SOLO_PIECES.filter(
    (p) => p.category === selectedCategory,
  );

  return (
    <div className="space-y-4">
      {/* Audio & Metronome Transport Control Bar */}
      <TransportBar
        phase={phase}
        countInBeat={countInBeat}
        bpm={bpm}
        loop={loop}
        metronomeEnabled={metronomeEnabled}
        guitarAudioEnabled={guitarAudioEnabled}
        beatPulse={beatPulse}
        toneMode={toneMode}
        onPlay={onPlay}
        onPause={onPause}
        onStop={onStop}
        onBpmChange={onBpmChange}
        onToggleLoop={onToggleLoop}
        onToggleMetronome={onToggleMetronome}
        onToggleGuitarAudio={onToggleGuitarAudio}
      />

      {/* Synchronized Interactive 6-line TAB Viewer */}
      <TabViewer
        piece={selectedPiece}
        activeNoteIndex={activeNoteIndex}
        nextNoteIndex={nextNoteIndex}
        onSelectNote={onSelectTabNote}
      />

      {/* Piece Library Selector + Tip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 lg:col-span-8">
          {/* Category Switch Tabs */}
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/80 p-1">
              <button
                type="button"
                onClick={() => onSelectCategory('scale')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === 'scale'
                    ? 'bg-amber-500/20 text-amber-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>Scales & Warm-Ups (3)</span>
              </button>
              <button
                type="button"
                onClick={() => onSelectCategory('melody')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === 'melody'
                    ? 'bg-sky-500/20 text-sky-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Music className="h-3.5 w-3.5" />
                <span>Beginner Melodies (5)</span>
              </button>
            </div>
            <span className="text-xs text-slate-500">
              Automatically applies recommended tempo on selection
            </span>
          </div>

          {/* Piece Cards */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
            {filteredPieces.map((piece) => {
              const isSelected = piece.id === selectedPiece.id;
              return (
                <button
                  key={piece.id}
                  type="button"
                  onClick={() => onSelectPiece(piece)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-amber-400/75 bg-amber-500/12 shadow-[0_0_20px_rgba(245,158,11,0.14)]'
                      : 'border-slate-800 bg-slate-950/55 hover:border-slate-700 hover:bg-slate-800/55'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className={`text-sm font-bold ${
                        isSelected ? 'text-amber-200' : 'text-slate-200'
                      }`}
                    >
                      {piece.title}
                    </span>
                    <span className="font-mono-num rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {piece.timeSignature}/4
                    </span>
                  </div>
                  <span className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">
                    {piece.subtitle}
                  </span>
                  <div className="mt-2.5 flex w-full items-center gap-1.5 text-[10px]">
                    <span className="rounded-md border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-slate-300">
                      {piece.keySignature}
                    </span>
                    <span className="rounded-md border border-slate-700/80 bg-slate-900 px-1.5 py-0.5 text-slate-400">
                      {piece.difficulty}
                    </span>
                    <span className="font-mono-num ml-auto text-slate-500">
                      {piece.defaultBpm} BPM
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Piece Details & Practice Guidance */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 lg:col-span-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Now Practicing</span>
            </div>
            <h3 className="mt-1 text-lg font-bold text-white">
              {selectedPiece.title}
            </h3>
            <p className="text-xs text-slate-500">{selectedPiece.subtitle}</p>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
              {selectedPiece.description}
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/65 p-3">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Practice Tip</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {selectedPiece.practiceTip}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
