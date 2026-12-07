import type { StringNumber } from '../types/music';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

/**
 * Standard Guitar Tuning MIDI numbers:
 * String 1 (High E, thinnest): E4 = 64
 * String 2 (B):                B3 = 59
 * String 3 (G):                G3 = 55
 * String 4 (D):                D3 = 50
 * String 5 (A):                A2 = 45
 * String 6 (Low E, thickest):  E2 = 40
 */
export const STANDARD_TUNING_MIDI: Record<StringNumber, number> = {
  1: 64,
  2: 59,
  3: 55,
  4: 50,
  5: 45,
  6: 40,
};

export const STRING_LABELS: Record<StringNumber, { letter: string; full: string; pitch: string }> = {
  1: { letter: 'e', full: 'String 1 (High E)', pitch: 'E4' },
  2: { letter: 'B', full: 'String 2 (B)', pitch: 'B3' },
  3: { letter: 'G', full: 'String 3 (G)', pitch: 'G3' },
  4: { letter: 'D', full: 'String 4 (D)', pitch: 'D3' },
  5: { letter: 'A', full: 'String 5 (A)', pitch: 'A2' },
  6: { letter: 'E', full: 'String 6 (Low E)', pitch: 'E2' },
};

export const FINGER_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'Index',
  2: 'Middle',
  3: 'Ring',
  4: 'Pinky',
};

export const ALL_STRINGS_HIGH_TO_LOW: StringNumber[] = [1, 2, 3, 4, 5, 6];
export const ALL_STRINGS_LOW_TO_HIGH: StringNumber[] = [6, 5, 4, 3, 2, 1];

export function getMidiNumber(string: StringNumber, fret: number): number {
  return STANDARD_TUNING_MIDI[string] + fret;
}

export function midiToNoteName(midi: number): string {
  const pitchClass = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${pitchClass}${octave}`;
}

export function midiToPitchClass(midi: number): string {
  return NOTE_NAMES[((midi % 12) + 12) % 12];
}

export function getNoteName(string: StringNumber, fret: number): string {
  return midiToNoteName(getMidiNumber(string, fret));
}

export function getPitchClass(string: StringNumber, fret: number): string {
  return midiToPitchClass(getMidiNumber(string, fret));
}

export function midiToFrequency(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function isRootNote(string: StringNumber, fret: number, rootPitchClass: string): boolean {
  return getPitchClass(string, fret) === rootPitchClass;
}
