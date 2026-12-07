import { useCallback, useEffect, useRef, useState } from 'react';
import * as Tone from 'tone';
import { guitarEngine } from '../audio/guitarEngine';
import type { SoloPiece } from '../types/music';

export type PlaybackPhase = 'stopped' | 'count-in' | 'playing' | 'paused';

export interface UseSoloPlayerOptions {
  piece: SoloPiece;
  bpm: number;
  loop: boolean;
  metronomeEnabled: boolean;
  guitarAudioEnabled: boolean;
}

export interface SoloPlayerState {
  phase: PlaybackPhase;
  /** 1..4 during count-in, null otherwise */
  countInBeat: number | null;
  /** Current active note index in piece.notes, or null when stopped/count-in */
  activeNoteIndex: number | null;
  /** Upcoming note index for dashed preview circle */
  nextNoteIndex: number | null;
  /** Live metronome beat pulse counter (increments on every click for LED animation) */
  beatPulse: { count: number; isAccent: boolean };
  play: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  jumpToNote: (index: number) => Promise<void>;
}

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.14;
const COUNT_IN_BEATS = 4;

export function useSoloPlayer({
  piece,
  bpm,
  loop,
  metronomeEnabled,
  guitarAudioEnabled,
}: UseSoloPlayerOptions): SoloPlayerState {
  const [phase, setPhase] = useState<PlaybackPhase>('stopped');
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const [activeNoteIndex, setActiveNoteIndex] = useState<number | null>(null);
  const [nextNoteIndex, setNextNoteIndex] = useState<number | null>(
    piece.notes.length > 0 ? 0 : null,
  );
  const [beatPulse, setBeatPulse] = useState<{ count: number; isAccent: boolean }>({
    count: 0,
    isAccent: false,
  });

  // Live refs so BPM / toggles take effect immediately without stopping playback
  const pieceRef = useRef(piece);
  const bpmRef = useRef(bpm);
  const loopRef = useRef(loop);
  const metronomeRef = useRef(metronomeEnabled);
  const guitarAudioRef = useRef(guitarAudioEnabled);

  useEffect(() => {
    pieceRef.current = piece;
  }, [piece]);
  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);
  useEffect(() => {
    loopRef.current = loop;
  }, [loop]);
  useEffect(() => {
    metronomeRef.current = metronomeEnabled;
  }, [metronomeEnabled]);
  useEffect(() => {
    guitarAudioRef.current = guitarAudioEnabled;
  }, [guitarAudioEnabled]);

  // Scheduler internal mutable state
  const timerRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const phaseRef = useRef<PlaybackPhase>('stopped');
  // Absolute song beat cursor: negative beats (-4, -3, -2, -1) are the 4-beat count-in!
  const currentBeatRef = useRef<number>(-COUNT_IN_BEATS);
  const lastAudioTimeRef = useRef<number>(0);
  // Track next unscheduled metronome integer beat and next unscheduled note index
  const nextMetroBeatRef = useRef<number>(-COUNT_IN_BEATS);
  const nextNoteCursorRef = useRef<number>(0);
  const pausedBeatRef = useRef<number | null>(null);
  const sessionIdRef = useRef<number>(0);

  const clearScheduler = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    runningRef.current = false;
  }, []);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    clearScheduler();
    Tone.getDraw().cancel();
    phaseRef.current = 'stopped';
    pausedBeatRef.current = null;
    currentBeatRef.current = -COUNT_IN_BEATS;
    nextMetroBeatRef.current = -COUNT_IN_BEATS;
    nextNoteCursorRef.current = 0;

    setPhase('stopped');
    setCountInBeat(null);
    setActiveNoteIndex(null);
    setNextNoteIndex(pieceRef.current.notes.length > 0 ? 0 : null);
  }, [clearScheduler]);

  // Reset cleanly whenever piece changes
  useEffect(() => {
    stop();
  }, [piece.id, stop]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearScheduler();
      Tone.getDraw().cancel();
    };
  }, [clearScheduler]);

  const startSchedulerLoop = useCallback(
    (startBeat: number, initialNoteIndex: number) => {
      const mySession = ++sessionIdRef.current;
      clearScheduler();

      runningRef.current = true;
      currentBeatRef.current = startBeat;
      lastAudioTimeRef.current = Tone.now();
      nextMetroBeatRef.current = Math.ceil(startBeat - 1e-6);
      nextNoteCursorRef.current = initialNoteIndex;

      const isCountIn = startBeat < 0;
      phaseRef.current = isCountIn ? 'count-in' : 'playing';
      setPhase(phaseRef.current);
      if (isCountIn) {
        setActiveNoteIndex(null);
        setNextNoteIndex(pieceRef.current.notes.length > 0 ? 0 : null);
      }

      const tick = () => {
        if (!runningRef.current || sessionIdRef.current !== mySession) return;

        const now = Tone.now();
        const dt = Math.max(0, now - lastAudioTimeRef.current);
        lastAudioTimeRef.current = now;

        const secPerBeat = 60 / bpmRef.current;
        const beatsElapsed = dt / secPerBeat;
        currentBeatRef.current += beatsElapsed;

        const windowEndBeat = currentBeatRef.current + SCHEDULE_AHEAD_SEC / secPerBeat;
        const curPiece = pieceRef.current;

        // 1. Schedule metronome clicks (count-in clicks always sound for clarity, song clicks obey metronomeEnabled)
        while (nextMetroBeatRef.current <= windowEndBeat) {
          const beatNum = nextMetroBeatRef.current;

          if (beatNum >= curPiece.totalBeats) {
            break;
          }

          const eventTime = Math.max(
            now,
            now + (beatNum - currentBeatRef.current) * secPerBeat,
          );

          if (beatNum < 0) {
            // Count-in beats: -4 -> 1, -3 -> 2, -2 -> 3, -1 -> 4
            const displayCount = beatNum + COUNT_IN_BEATS + 1;
            const isAccent = displayCount === 1;
            guitarEngine.triggerMetronomeAtTime(isAccent, eventTime);

            Tone.getDraw().schedule(() => {
              if (sessionIdRef.current !== mySession) return;
              phaseRef.current = 'count-in';
              setPhase('count-in');
              setCountInBeat(displayCount);
              setActiveNoteIndex(null);
              setNextNoteIndex(curPiece.notes.length > 0 ? 0 : null);
              setBeatPulse((p) => ({ count: p.count + 1, isAccent }));
            }, eventTime);
          } else {
            // Song beat metronome
            const shifted = beatNum - curPiece.pickupBeats;
            const isAccent =
              shifted >= 0 && shifted % curPiece.timeSignature === 0;

            if (metronomeRef.current) {
              guitarEngine.triggerMetronomeAtTime(isAccent, eventTime);
            }

            Tone.getDraw().schedule(() => {
              if (sessionIdRef.current !== mySession) return;
              if (phaseRef.current === 'count-in') {
                phaseRef.current = 'playing';
                setPhase('playing');
                setCountInBeat(null);
              }
              if (metronomeRef.current) {
                setBeatPulse((p) => ({ count: p.count + 1, isAccent }));
              }
            }, eventTime);
          }

          nextMetroBeatRef.current += 1;
        }

        // 2. Schedule melody / scale notes
        while (nextNoteCursorRef.current < curPiece.notes.length) {
          const idx = nextNoteCursorRef.current;
          const note = curPiece.notes[idx];
          if (note.startBeat > windowEndBeat) break;

          const eventTime = Math.max(
            now,
            now + (note.startBeat - currentBeatRef.current) * secPerBeat,
          );
          const noteDurSec = Math.max(0.22, note.durationBeats * secPerBeat * 0.96);

          if (guitarAudioRef.current) {
            guitarEngine.triggerStringFretAtTime(
              note.string,
              note.fret,
              eventTime,
              noteDurSec,
              0.88,
            );
          }

          const upcomingIdx =
            idx + 1 < curPiece.notes.length
              ? idx + 1
              : loopRef.current
                ? 0
                : null;

          Tone.getDraw().schedule(() => {
            if (sessionIdRef.current !== mySession) return;
            phaseRef.current = 'playing';
            setPhase('playing');
            setCountInBeat(null);
            setActiveNoteIndex(idx);
            setNextNoteIndex(upcomingIdx);
          }, eventTime);

          nextNoteCursorRef.current += 1;
        }

        // 3. Handle end of piece (sample-accurate Loop or graceful Stop)
        if (
          loopRef.current &&
          nextNoteCursorRef.current >= curPiece.notes.length &&
          nextMetroBeatRef.current >= curPiece.totalBeats &&
          windowEndBeat >= curPiece.totalBeats
        ) {
          currentBeatRef.current -= curPiece.totalBeats;
          nextMetroBeatRef.current = 0;
          nextNoteCursorRef.current = 0;
        } else if (!loopRef.current && currentBeatRef.current >= curPiece.totalBeats) {
          const finishDelayMs = Math.max(
            0,
            Math.round((SCHEDULE_AHEAD_SEC + 0.08) * 1000),
          );
          clearScheduler();
          window.setTimeout(() => {
            if (sessionIdRef.current !== mySession) return;
            stop();
          }, finishDelayMs);
        }
      };

      // Fire first tick immediately so Beat 1 of count-in starts with zero lag
      tick();
      timerRef.current = window.setInterval(tick, LOOKAHEAD_MS);
    },
    [clearScheduler, stop],
  );

  const play = useCallback(async () => {
    await guitarEngine.ensureStarted();
    guitarEngine.cancelChordPlayback();

    if (phaseRef.current === 'paused' && pausedBeatRef.current !== null) {
      const resumeBeat = pausedBeatRef.current;
      const curPiece = pieceRef.current;
      const resumeIdx = curPiece.notes.findIndex(
        (n) => n.startBeat >= resumeBeat - 0.01,
      );
      startSchedulerLoop(
        resumeBeat,
        resumeIdx === -1 ? curPiece.notes.length : resumeIdx,
      );
      return;
    }

    // Fresh start always begins with 4-beat Count-in (-4 .. -1)
    startSchedulerLoop(-COUNT_IN_BEATS, 0);
  }, [startSchedulerLoop]);

  const pause = useCallback(() => {
    if (phaseRef.current === 'playing') {
      sessionIdRef.current += 1;
      clearScheduler();
      Tone.getDraw().cancel();
      pausedBeatRef.current = Math.max(0, currentBeatRef.current);
      phaseRef.current = 'paused';
      setPhase('paused');
    } else if (phaseRef.current === 'count-in') {
      stop();
    }
  }, [clearScheduler, stop]);

  const jumpToNote = useCallback(
    async (index: number) => {
      const curPiece = pieceRef.current;
      const note = curPiece.notes[index];
      if (!note) return;

      await guitarEngine.ensureStarted();
      if (phaseRef.current === 'playing' || phaseRef.current === 'count-in') {
        startSchedulerLoop(note.startBeat, index);
      } else {
        setActiveNoteIndex(index);
        setNextNoteIndex(index + 1 < curPiece.notes.length ? index + 1 : null);
        await guitarEngine.playStringFret(note.string, note.fret, {
          durationSec: 1.5,
          velocity: 0.88,
        });
      }
    },
    [startSchedulerLoop],
  );

  return {
    phase,
    countInBeat,
    activeNoteIndex,
    nextNoteIndex,
    beatPulse,
    play,
    pause,
    stop,
    jumpToNote,
  };
}
