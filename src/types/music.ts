export type StringNumber = 1 | 2 | 3 | 4 | 5 | 6;

export type FingerNumber = 1 | 2 | 3 | 4;

export type FretboardPerspective = 'high-top' | 'low-top';

export type FretboardViewMode = '2d' | '3d';

export type AppMode = 'chords' | 'solo';

export interface BarreShape {
  fret: number;
  fromString: StringNumber; // lower string number (higher pitch), e.g., 1
  toString: StringNumber;   // higher string number (lower pitch), e.g., 6
  finger: FingerNumber;
}

export interface ChordData {
  id: string;
  name: string;
  displayName: string;
  subtitle: string;
  category: 'major' | 'minor' | 'seventh';
  rootPitchClass: string; // e.g., 'C', 'F', 'B'
  notesSummary: string;   // e.g., 'C · E · G'
  difficulty: 'Beginner' | 'Easy' | 'Intermediate';
  tip: string;
  /** Fret per string: null = muted (X), 0 = open (O), 1..12 = fret */
  frets: Record<StringNumber, number | null>;
  /** Recommended left-hand finger (1=Index, 2=Middle, 3=Ring, 4=Pinky) */
  fingers: Partial<Record<StringNumber, FingerNumber>>;
  barres?: BarreShape[];
}

export interface TabNote {
  id: string;
  string: StringNumber;
  fret: number;
  /** Beat offset from start of piece (0-indexed, in quarter-note beats) */
  startBeat: number;
  /** Duration in quarter-note beats */
  durationBeats: number;
  finger?: FingerNumber;
  /** Optional hint or technique cue */
  hint?: string;
}

export type SoloCategory = 'scale' | 'melody';

export interface SoloPiece {
  id: string;
  title: string;
  subtitle: string;
  category: SoloCategory;
  keySignature: string;
  timeSignature: 3 | 4;
  /** Number of pickup beats before Bar 1 Beat 1 (for 3/4 anacrusis melodies) */
  pickupBeats: number;
  defaultBpm: number;
  difficulty: 'Beginner' | 'Easy' | 'Intermediate';
  description: string;
  practiceTip: string;
  totalBeats: number;
  notes: TabNote[];
}

export interface ActivePluck {
  string: StringNumber;
  fret: number;
  noteName: string;
  timestamp: number;
}
