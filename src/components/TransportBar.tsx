import React, { useEffect, useState } from 'react';
import {
  Drum,
  Guitar,
  Minus,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GuitarToneMode } from '../audio/guitarEngine';
import type { PlaybackPhase } from '../hooks/useSoloPlayer';

interface TransportBarProps {
  phase: PlaybackPhase;
  countInBeat: number | null;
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
}

export const TransportBar: React.FC<TransportBarProps> = ({
  phase,
  countInBeat,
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
}) => {
  const [ledLit, setLedLit] = useState(false);

  useEffect(() => {
    if (beatPulse.count === 0) return;
    setLedLit(true);
    const id = window.setTimeout(() => setLedLit(false), 120);
    return () => window.clearTimeout(id);
  }, [beatPulse.count]);

  const isRunning = phase === 'playing' || phase === 'count-in';

  return (
    <div className="select-none rounded-2xl border border-slate-800/90 bg-slate-950/75 p-3.5 shadow-inner sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Play / Pause / Reset + Count-in Status */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={isRunning ? onPause : onPlay}
            className={`flex h-11 min-w-[126px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold transition-all cursor-pointer ${
              isRunning
                ? 'border border-amber-400/60 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                : 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-[0_4px_18px_rgba(245,158,11,0.35)] hover:from-amber-300 hover:to-amber-400'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4 fill-current" />
                <span>{phase === 'count-in' ? `Count ${countInBeat}` : 'Pause'}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>{phase === 'paused' ? 'Resume' : 'Play'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStop}
            title="Restart from beginning"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          {/* Count-in hint pill */}
          <div className="hidden items-center gap-1.5 rounded-lg border border-slate-800/80 bg-slate-900/80 px-2.5 py-1.5 text-[11px] text-slate-400 xl:flex">
            <span
              className={`h-2 w-2 rounded-full transition-all duration-75 ${
                ledLit
                  ? beatPulse.isAccent
                    ? 'scale-125 bg-amber-400 shadow-[0_0_10px_#fbbf24]'
                    : 'scale-110 bg-sky-400 shadow-[0_0_8px_#38bdf8]'
                  : 'bg-slate-700'
              }`}
            />
            <span>4-Beat Count-In</span>
          </div>
        </div>

        {/* Center: BPM Slider (40 - 140 BPM) */}
        <div className="flex min-w-[230px] flex-1 items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 px-3.5 py-2 sm:max-w-sm">
          <div className="flex items-baseline gap-1">
            <span className="font-mono-num text-xl font-bold text-amber-300">
              {bpm}
            </span>
            <span className="text-[10px] font-semibold tracking-wider text-slate-500">
              BPM
            </span>
          </div>

          <button
            type="button"
            onClick={() => onBpmChange(Math.max(40, bpm - 5))}
            className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
            aria-label="Decrease tempo by 5 BPM"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>

          <input
            type="range"
            min={40}
            max={140}
            step={1}
            value={bpm}
            onChange={(e) => onBpmChange(Number(e.target.value))}
            className="bpm-slider flex-1"
            aria-label="Tempo BPM"
          />

          <button
            type="button"
            onClick={() => onBpmChange(Math.min(140, bpm + 5))}
            className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
            aria-label="Increase tempo by 5 BPM"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: Loop, Metronome, Guitar Reference Audio Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleLoop}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              loop
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span>Loop</span>
          </button>

          <button
            type="button"
            onClick={onToggleMetronome}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              metronomeEnabled
                ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                : 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 hover:text-slate-200'
            }`}
          >
            <Drum className="h-3.5 w-3.5" />
            <span>Metronome {metronomeEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleGuitarAudio}
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition cursor-pointer ${
              guitarAudioEnabled
                ? 'border-sky-500/50 bg-sky-500/15 text-sky-300'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
            }`}
            title="Mute guitar reference audio to practice solo along with the metronome"
          >
            {guitarAudioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>Guitar Audio {guitarAudioEnabled ? 'On' : 'Muted'}</span>
          </button>
        </div>
      </div>

      {/* Subtle footer status row */}
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[11px] text-slate-500">
        <span className="flex items-center gap-1.5">
          <Guitar className="h-3.5 w-3.5 text-slate-400" />
          Audio Engine:
          <span className="text-slate-300">
            {toneMode === 'sampled'
              ? 'Acoustic Guitar Soundfont + Woodblock Metronome'
              : 'Karplus-Strong Acoustic Pluck + Woodblock Metronome'}
          </span>
        </span>
        <span>
          {!guitarAudioEnabled
            ? 'Reference audio muted — play along with the woodblock metronome & visual guide'
            : '4-beat count-in (1-2-3-4) before start · Press Space to Play / Pause'}
        </span>
      </div>
    </div>
  );
};
