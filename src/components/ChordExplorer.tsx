import React from 'react';
import { AudioLines, Lightbulb, Music2, Waves } from 'lucide-react';
import { CHORDS } from '../data/chords';
import { FINGER_LABELS } from '../data/musicTheory';
import type { ChordData } from '../types/music';

interface ChordExplorerProps {
  selectedChord: ChordData;
  onSelectChord: (chord: ChordData) => void;
  onPlayArpeggio: () => void;
  onPlayStrum: () => void;
  isPlayingChord: 'arpeggio' | 'strum' | null;
}

const CATEGORY_META: Array<{
  key: ChordData['category'];
  label: string;
  accent: string;
}> = [
  { key: 'major', label: 'Major Chords', accent: 'text-amber-300' },
  { key: 'minor', label: 'Minor Chords', accent: 'text-sky-300' },
  { key: 'seventh', label: 'Seventh Chords', accent: 'text-emerald-300' },
];

export const ChordExplorer: React.FC<ChordExplorerProps> = ({
  selectedChord,
  onSelectChord,
  onPlayArpeggio,
  onPlayStrum,
  isPlayingChord,
}) => {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left 7 cols: Chord Library Grid */}
      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-sm sm:p-5 lg:col-span-7">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Music2 className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-semibold tracking-wide text-slate-200">
              Essential Beginner Chords
            </h2>
          </div>
          <span className="text-xs text-slate-400">
            Select a voicing ({CHORDS.length} chords)
          </span>
        </div>

        <div className="space-y-4">
          {CATEGORY_META.map((cat) => {
            const list = CHORDS.filter((c) => c.category === cat.key);
            return (
              <div key={cat.key}>
                <div className={`mb-2 text-xs font-medium ${cat.accent}`}>
                  {cat.label}
                </div>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                  {list.map((chord) => {
                    const isSelected = chord.id === selectedChord.id;
                    return (
                      <button
                        key={chord.id}
                        type="button"
                        onClick={() => onSelectChord(chord)}
                        className={`group relative flex flex-col items-center justify-center rounded-xl border px-2.5 py-2.5 text-center transition-all duration-150 cursor-pointer ${
                          isSelected
                            ? 'border-amber-400/80 bg-amber-500/15 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                            : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-600 hover:bg-slate-800/60 hover:text-white'
                        }`}
                      >
                        <span className="font-mono-num text-base font-bold leading-tight">
                          {chord.name}
                        </span>
                        <span
                          className={`mt-0.5 text-[10px] ${
                            isSelected ? 'text-amber-300/85' : 'text-slate-500 group-hover:text-slate-400'
                          }`}
                        >
                          {chord.difficulty}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right 5 cols: Active Chord Details + Audition Buttons */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 backdrop-blur-sm sm:p-5 lg:col-span-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h3 className="font-mono-num text-3xl font-bold text-white">
                  {selectedChord.name}
                </h3>
                <span className="rounded-full border border-amber-400/30 bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                  {selectedChord.difficulty}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-300">
                {selectedChord.displayName}
                <span className="ml-2 text-xs text-slate-500">
                  {selectedChord.subtitle}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-1.5 text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Chord Tones
              </div>
              <div className="font-mono-num text-sm font-semibold text-sky-300">
                {selectedChord.notesSummary}
              </div>
            </div>
          </div>

          {/* Primary Audition Actions: Arpeggio & Strum (35ms) */}
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onPlayArpeggio}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all cursor-pointer ${
                isPlayingChord === 'arpeggio'
                  ? 'border-sky-400 bg-sky-500/25 text-sky-100 shadow-[0_0_22px_rgba(56,189,248,0.28)]'
                  : 'border-sky-500/40 bg-sky-500/12 text-sky-200 hover:border-sky-400 hover:bg-sky-500/20'
              }`}
            >
              <AudioLines className="h-4 w-4" />
              <span>Arpeggio</span>
            </button>

            <button
              type="button"
              onClick={onPlayStrum}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-all cursor-pointer ${
                isPlayingChord === 'strum'
                  ? 'border-amber-300 bg-amber-500 text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.45)]'
                  : 'border-amber-400/70 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 hover:from-amber-400 hover:to-amber-500 shadow-[0_4px_16px_rgba(245,158,11,0.25)]'
              }`}
            >
              <Waves className="h-4 w-4" />
              <span>Strum Chord</span>
            </button>
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-500">
            Realistic 35ms per-string strum stagger · Click any fret above to check individual pitch
          </p>

          {/* Beginner Practice Tip */}
          <div className="mt-4 rounded-xl border border-slate-800/90 bg-slate-950/60 p-3.5">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Fingering Tip</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-300">
              {selectedChord.tip}
            </p>
          </div>
        </div>

        {/* Finger Number & Color Legend */}
        <div className="border-t border-slate-800/80 pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-3 w-3 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]" />
                Root ({selectedChord.rootPitchClass})
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-3 w-3 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.6)]" />
                Chord Tone
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
              {([1, 2, 3, 4] as const).map((f) => (
                <span
                  key={f}
                  className="inline-flex items-center gap-1 rounded bg-slate-800/80 px-1.5 py-0.5"
                >
                  <span className="font-mono-num font-bold text-slate-200">{f}</span>
                  <span>{FINGER_LABELS[f]}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
