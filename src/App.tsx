import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Box,
  Guitar,
  Hash,
  Layers,
  LayoutGrid,
  ListMusic,
  Volume2,
} from 'lucide-react';
import { guitarEngine, type GuitarToneMode } from './audio/guitarEngine';
import { ChordExplorer } from './components/ChordExplorer';
import { Fretboard3D } from './components/Fretboard3D';
import { FretboardSVG } from './components/FretboardSVG';
import { SoloPracticePanel } from './components/SoloPracticePanel';
import { CHORDS } from './data/chords';
import { ALL_STRINGS_LOW_TO_HIGH, getNoteName } from './data/musicTheory';
import { SOLO_PIECES } from './data/solos';
import { useSoloPlayer } from './hooks/useSoloPlayer';
import type {
  ActivePluck,
  AppMode,
  ChordData,
  FretboardPerspective,
  FretboardViewMode,
  SoloCategory,
  SoloPiece,
  StringNumber,
} from './types/music';

export const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('chords');
  const [viewMode, setViewMode] = useState<FretboardViewMode>('2d');
  // Default perspective: 1st string (thinnest) at TOP, 6th string (thickest) at BOTTOM
  const [perspective, setPerspective] = useState<FretboardPerspective>('high-top');
  const [showNoteNames, setShowNoteNames] = useState(false);

  // Chord Explorer state
  const [selectedChord, setSelectedChord] = useState<ChordData>(CHORDS[0]);
  const [isPlayingChord, setIsPlayingChord] = useState<'arpeggio' | 'strum' | null>(null);
  const chordClearRef = useRef<number | null>(null);

  // Solo & Melodies state
  const [soloCategory, setSoloCategory] = useState<SoloCategory>('melody');
  const [selectedPiece, setSelectedPiece] = useState<SoloPiece>(
    () => SOLO_PIECES.find((p) => p.id === 'ode-to-joy') ?? SOLO_PIECES[0],
  );
  const [bpm, setBpm] = useState<number>(
    () => (SOLO_PIECES.find((p) => p.id === 'ode-to-joy') ?? SOLO_PIECES[0]).defaultBpm,
  );
  const [loop, setLoop] = useState<boolean>(true);
  const [metronomeEnabled, setMetronomeEnabled] = useState<boolean>(true);
  const [guitarAudioEnabled, setGuitarAudioEnabled] = useState<boolean>(true);

  // Audio engine tone status & recent interactive plucks
  const [toneMode, setToneMode] = useState<GuitarToneMode>(() =>
    guitarEngine.getToneMode(),
  );
  const [recentPlucks, setRecentPlucks] = useState<ActivePluck[]>([]);
  const [lastPlayedInfo, setLastPlayedInfo] = useState<{
    string: StringNumber;
    fret: number;
    noteName: string;
  } | null>(null);

  useEffect(() => {
    return guitarEngine.subscribeToneMode(setToneMode);
  }, []);

  const soloPlayer = useSoloPlayer({
    piece: selectedPiece,
    bpm,
    loop,
    metronomeEnabled,
    guitarAudioEnabled,
  });

  const pushPluckVisual = useCallback((string: StringNumber, fret: number) => {
    const noteName = getNoteName(string, fret);
    const ts = Date.now() + Math.random();
    setLastPlayedInfo({ string, fret, noteName });
    setRecentPlucks((prev) => [...prev.slice(-10), { string, fret, noteName, timestamp: ts }]);
    window.setTimeout(() => {
      setRecentPlucks((prev) => prev.filter((p) => p.timestamp !== ts));
    }, 620);
  }, []);

  // Clicking ANY string & fret on the 2D or 3D fretboard immediately plays that guitar pitch
  const handleFretClick = useCallback(
    async (string: StringNumber, fret: number) => {
      pushPluckVisual(string, fret);
      await guitarEngine.playStringFret(string, fret, {
        durationSec: 2.0,
        velocity: 0.9,
      });
    },
    [pushPluckVisual],
  );

  const getSoundedChordNotes = useCallback((chord: ChordData) => {
    const notes: Array<{ string: StringNumber; fret: number }> = [];
    for (const s of ALL_STRINGS_LOW_TO_HIGH) {
      const f = chord.frets[s];
      if (f !== null) {
        notes.push({ string: s, fret: f });
      }
    }
    return notes;
  }, []);

  const handlePlayStrum = useCallback(async () => {
    if (chordClearRef.current) window.clearTimeout(chordClearRef.current);
    const notes = getSoundedChordNotes(selectedChord);
    setIsPlayingChord('strum');
    await guitarEngine.playChordStrum(notes, (s, f) => {
      pushPluckVisual(s, f);
    });
    chordClearRef.current = window.setTimeout(() => {
      setIsPlayingChord(null);
    }, notes.length * 35 + 480);
  }, [selectedChord, getSoundedChordNotes, pushPluckVisual]);

  const handlePlayArpeggio = useCallback(async () => {
    if (chordClearRef.current) window.clearTimeout(chordClearRef.current);
    const notes = getSoundedChordNotes(selectedChord);
    setIsPlayingChord('arpeggio');
    await guitarEngine.playChordArpeggio(notes, (s, f) => {
      pushPluckVisual(s, f);
    });
    chordClearRef.current = window.setTimeout(() => {
      setIsPlayingChord(null);
    }, notes.length * 250 + 420);
  }, [selectedChord, getSoundedChordNotes, pushPluckVisual]);

  const handleSelectChord = useCallback((chord: ChordData) => {
    guitarEngine.cancelChordPlayback();
    setIsPlayingChord(null);
    setSelectedChord(chord);
  }, []);

  const handleSwitchMode = useCallback(
    (nextMode: AppMode) => {
      if (nextMode === mode) return;
      soloPlayer.stop();
      guitarEngine.cancelChordPlayback();
      setIsPlayingChord(null);
      setMode(nextMode);
    },
    [mode, soloPlayer],
  );

  const handleSelectSoloCategory = useCallback((cat: SoloCategory) => {
    setSoloCategory(cat);
    const first = SOLO_PIECES.find((p) => p.category === cat);
    if (first) {
      setSelectedPiece(first);
      setBpm(first.defaultBpm);
    }
  }, []);

  const handleSelectSoloPiece = useCallback((piece: SoloPiece) => {
    setSelectedPiece(piece);
    setBpm(piece.defaultBpm);
  }, []);

  // Spacebar shortcut: Strum in Chord mode, Play/Pause in Solo mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'TEXTAREA') return;
      e.preventDefault();
      if (mode === 'solo') {
        if (soloPlayer.phase === 'playing' || soloPlayer.phase === 'count-in') {
          soloPlayer.pause();
        } else {
          void soloPlayer.play();
        }
      } else {
        void handlePlayStrum();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, soloPlayer, handlePlayStrum]);

  const activeSoloNote = useMemo(() => {
    if (soloPlayer.activeNoteIndex === null) return null;
    return selectedPiece.notes[soloPlayer.activeNoteIndex] ?? null;
  }, [soloPlayer.activeNoteIndex, selectedPiece.notes]);

  const nextSoloNote = useMemo(() => {
    if (soloPlayer.nextNoteIndex === null) return null;
    return selectedPiece.notes[soloPlayer.nextNoteIndex] ?? null;
  }, [soloPlayer.nextNoteIndex, selectedPiece.notes]);

  return (
    <div className="mx-auto flex min-h-screen max-w-[1320px] flex-col px-3 py-4 sm:px-6 sm:py-6">
      {/* Top Header & Mode Switcher */}
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/20 to-amber-700/10 shadow-[0_0_20px_rgba(245,158,11,0.18)]">
            <Guitar className="h-5 w-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              Guitar Master
              <span className="ml-2 text-xs font-medium text-amber-400/90 sm:text-sm">
                Interactive Fretboard Trainer
              </span>
            </h1>
            <p className="text-xs text-slate-400">
              Music-Stand Dark Theme · Click any string or fret to hear instant reference pitch
            </p>
          </div>
        </div>

        {/* Core Mode Switcher */}
        <nav
          className="inline-flex rounded-xl border border-slate-800 bg-slate-900/85 p-1 shadow-lg"
          aria-label="Practice mode switcher"
        >
          <button
            type="button"
            onClick={() => handleSwitchMode('chords')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
              mode === 'chords'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-[0_2px_12px_rgba(245,158,11,0.35)]'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Chord Explorer</span>
          </button>
          <button
            type="button"
            onClick={() => handleSwitchMode('solo')}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all sm:text-sm cursor-pointer ${
              mode === 'solo'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-[0_2px_12px_rgba(245,158,11,0.35)]'
                : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
            }`}
          >
            <ListMusic className="h-4 w-4" />
            <span>Solo & Melodies</span>
          </button>
        </nav>
      </header>

      {/* Main Stage: Interactive 2D SVG / 3D Three.js Guitar Fretboard */}
      <section className="mb-5 rounded-2xl border border-slate-800/90 bg-gradient-to-b from-slate-900/85 to-[#0e131e]/95 p-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.45)] sm:p-5">
        {/* Fretboard Toolbar */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 2D / 3D View Mode Switcher */}
            <div
              className="inline-flex rounded-xl border border-slate-700/80 bg-slate-950/90 p-0.5"
              role="group"
              aria-label="Fretboard view mode"
            >
              <button
                type="button"
                onClick={() => setViewMode('2d')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  viewMode === '2d'
                    ? 'bg-amber-500/20 text-amber-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>2D View</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  viewMode === '3d'
                    ? 'bg-sky-500/20 text-sky-300 shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Box className="h-3.5 w-3.5" />
                <span>3D View</span>
              </button>
            </div>

            {/* Perspective Flip Button */}
            <button
              type="button"
              onClick={() =>
                setPerspective((p) => (p === 'high-top' ? 'low-top' : 'high-top'))
              }
              className="flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/60 hover:bg-slate-800 hover:text-amber-200 cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-amber-400" />
              <span>Flip View</span>
              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                {perspective === 'high-top' ? '1st String Top' : '6th String Top'}
              </span>
            </button>

            {/* Finger Number vs Note Name Toggle */}
            <button
              type="button"
              onClick={() => setShowNoteNames((v) => !v)}
              className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                showNoteNames
                  ? 'border-sky-400/60 bg-sky-500/15 text-sky-200'
                  : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              <span>{showNoteNames ? 'Labels: Notes' : 'Labels: Fingers'}</span>
            </button>
          </div>

          {/* Live Pitch Readout */}
          <div className="flex items-center gap-3">
            {lastPlayedInfo ? (
              <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs">
                <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                <span className="text-slate-300">
                  String {lastPlayedInfo.string} ·{' '}
                  {lastPlayedInfo.fret === 0 ? 'Open' : `Fret ${lastPlayedInfo.fret}`}
                </span>
                <span className="font-mono-num font-bold text-amber-300">
                  {lastPlayedInfo.noteName}
                </span>
              </div>
            ) : (
              <span className="text-xs text-slate-500">
                Click any fret on the fretboard to play
              </span>
            )}
          </div>
        </div>

        {/* 2D SVG or 3D Three.js Fretboard */}
        {viewMode === '2d' ? (
          <FretboardSVG
            mode={mode}
            perspective={perspective}
            selectedChord={selectedChord}
            activeSoloPiece={selectedPiece}
            activeSoloNote={activeSoloNote}
            nextSoloNote={nextSoloNote}
            countInBeat={soloPlayer.countInBeat}
            recentPlucks={recentPlucks}
            showNoteNames={showNoteNames}
            onFretClick={handleFretClick}
          />
        ) : (
          <Fretboard3D
            mode={mode}
            perspective={perspective}
            selectedChord={selectedChord}
            activeSoloPiece={selectedPiece}
            activeSoloNote={activeSoloNote}
            nextSoloNote={nextSoloNote}
            countInBeat={soloPlayer.countInBeat}
            recentPlucks={recentPlucks}
            showNoteNames={showNoteNames}
            onFretClick={handleFretClick}
          />
        )}

        {/* Compact Status Legend Strip beneath Fretboard */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2.5 text-[11px] text-slate-400">
          {mode === 'chords' ? (
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Root Note
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                Chord Tone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="font-mono-num inline-flex h-4 w-4 items-center justify-center rounded-full border border-sky-400 text-[9px] font-bold text-sky-300">
                  0
                </span>
                Open String
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="font-mono-num inline-flex h-4 w-4 items-center justify-center rounded-full border border-rose-500/60 bg-rose-500/10 text-[9px] font-bold text-rose-400">
                  ✕
                </span>
                Muted String
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
                Current Note (Glowing)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full border border-dashed border-sky-400 bg-sky-400/20" />
                Next Note Preview
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-500/50" />
                Scale / Melody Positions
              </span>
            </div>
          )}

          <span className="font-mono-num text-[11px] text-slate-500">
            Standard Tuning · E A D G B e · Frets 0–12
          </span>
        </div>
      </section>

      {/* Bottom Control Panel */}
      <main className="flex-1">
        {mode === 'chords' ? (
          <ChordExplorer
            selectedChord={selectedChord}
            onSelectChord={handleSelectChord}
            onPlayArpeggio={handlePlayArpeggio}
            onPlayStrum={handlePlayStrum}
            isPlayingChord={isPlayingChord}
          />
        ) : (
          <SoloPracticePanel
            selectedCategory={soloCategory}
            onSelectCategory={handleSelectSoloCategory}
            selectedPiece={selectedPiece}
            onSelectPiece={handleSelectSoloPiece}
            phase={soloPlayer.phase}
            countInBeat={soloPlayer.countInBeat}
            activeNoteIndex={soloPlayer.activeNoteIndex}
            nextNoteIndex={soloPlayer.nextNoteIndex}
            bpm={bpm}
            loop={loop}
            metronomeEnabled={metronomeEnabled}
            guitarAudioEnabled={guitarAudioEnabled}
            beatPulse={soloPlayer.beatPulse}
            toneMode={toneMode}
            onPlay={soloPlayer.play}
            onPause={soloPlayer.pause}
            onStop={soloPlayer.stop}
            onBpmChange={setBpm}
            onToggleLoop={() => setLoop((v) => !v)}
            onToggleMetronome={() => setMetronomeEnabled((v) => !v)}
            onToggleGuitarAudio={() => setGuitarAudioEnabled((v) => !v)}
            onSelectTabNote={soloPlayer.jumpToNote}
          />
        )}
      </main>
    </div>
  );
};

export default App;
