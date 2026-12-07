import type { FingerNumber, SoloPiece, StringNumber, TabNote } from '../types/music';

interface NoteSpec {
  s: StringNumber;
  f: number;
  d: number; // duration in quarter beats
  finger?: FingerNumber;
  hint?: string;
}

/** Helper to turn a sequential list of NoteSpecs into timestamped TabNotes */
function buildSequence(prefix: string, specs: NoteSpec[]): { notes: TabNote[]; totalBeats: number } {
  let cursor = 0;
  const notes: TabNote[] = specs.map((spec, idx) => {
    const item: TabNote = {
      id: `${prefix}-${idx}`,
      string: spec.s,
      fret: spec.f,
      startBeat: cursor,
      durationBeats: spec.d,
      finger: spec.finger,
      hint: spec.hint,
    };
    cursor += spec.d;
    return item;
  });
  return { notes, totalBeats: cursor };
}

// 1. C Major Scale (Open position, C3 -> C4 -> C3, 4 bars in 4/4)
const cMajorSeq = buildSequence('cmaj', [
  // Ascending
  { s: 5, f: 3, d: 1, finger: 3, hint: 'C3 (Root)' },
  { s: 4, f: 0, d: 1, hint: 'D3' },
  { s: 4, f: 2, d: 1, finger: 2, hint: 'E3' },
  { s: 4, f: 3, d: 1, finger: 3, hint: 'F3' },
  { s: 3, f: 0, d: 1, hint: 'G3' },
  { s: 3, f: 2, d: 1, finger: 2, hint: 'A3' },
  { s: 2, f: 0, d: 1, hint: 'B3' },
  { s: 2, f: 1, d: 1, finger: 1, hint: 'C4 (Root)' },
  // Descending
  { s: 2, f: 1, d: 1, finger: 1, hint: 'C4 (Root)' },
  { s: 2, f: 0, d: 1, hint: 'B3' },
  { s: 3, f: 2, d: 1, finger: 2, hint: 'A3' },
  { s: 3, f: 0, d: 1, hint: 'G3' },
  { s: 4, f: 3, d: 1, finger: 3, hint: 'F3' },
  { s: 4, f: 2, d: 1, finger: 2, hint: 'E3' },
  { s: 4, f: 0, d: 1, hint: 'D3' },
  { s: 5, f: 3, d: 1, finger: 3, hint: 'C3 (Root)' },
]);

// 2. Am Pentatonic Box 1 (5th position, A2 -> C5 -> A2, 6 bars in 4/4)
const amPentaSeq = buildSequence('ampent', [
  // Ascending
  { s: 6, f: 5, d: 1, finger: 1, hint: 'A (Root)' },
  { s: 6, f: 8, d: 1, finger: 4, hint: 'C' },
  { s: 5, f: 5, d: 1, finger: 1, hint: 'D' },
  { s: 5, f: 7, d: 1, finger: 3, hint: 'E' },
  { s: 4, f: 5, d: 1, finger: 1, hint: 'G' },
  { s: 4, f: 7, d: 1, finger: 3, hint: 'A (Root)' },
  { s: 3, f: 5, d: 1, finger: 1, hint: 'C' },
  { s: 3, f: 7, d: 1, finger: 3, hint: 'D' },
  { s: 2, f: 5, d: 1, finger: 1, hint: 'E' },
  { s: 2, f: 8, d: 1, finger: 4, hint: 'G' },
  { s: 1, f: 5, d: 1, finger: 1, hint: 'A (Root)' },
  { s: 1, f: 8, d: 1, finger: 4, hint: 'C' },
  // Descending
  { s: 1, f: 8, d: 1, finger: 4, hint: 'C' },
  { s: 1, f: 5, d: 1, finger: 1, hint: 'A (Root)' },
  { s: 2, f: 8, d: 1, finger: 4, hint: 'G' },
  { s: 2, f: 5, d: 1, finger: 1, hint: 'E' },
  { s: 3, f: 7, d: 1, finger: 3, hint: 'D' },
  { s: 3, f: 5, d: 1, finger: 1, hint: 'C' },
  { s: 4, f: 7, d: 1, finger: 3, hint: 'A (Root)' },
  { s: 4, f: 5, d: 1, finger: 1, hint: 'G' },
  { s: 5, f: 7, d: 1, finger: 3, hint: 'E' },
  { s: 5, f: 5, d: 1, finger: 1, hint: 'D' },
  { s: 6, f: 8, d: 1, finger: 4, hint: 'C' },
  { s: 6, f: 5, d: 1, finger: 1, hint: 'A (Root)' },
]);

// 3. Chromatic 1-2-3-4 Spider Warm-up across strings 6 -> 1 (6 bars in 4/4)
const spiderSpecs: NoteSpec[] = [];
const spiderStrings: StringNumber[] = [6, 5, 4, 3, 2, 1];
for (const s of spiderStrings) {
  spiderSpecs.push(
    { s, f: 1, d: 1, finger: 1, hint: 'Index' },
    { s, f: 2, d: 1, finger: 2, hint: 'Middle' },
    { s, f: 3, d: 1, finger: 3, hint: 'Ring' },
    { s, f: 4, d: 1, finger: 4, hint: 'Pinky' },
  );
}
const spiderSeq = buildSequence('spider', spiderSpecs);

// 4. Ode to Joy - C Major, 4/4, 8 bars = 32 beats
const odeToJoySeq = buildSequence('ode', [
  // Bar 1
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 3, d: 1, finger: 3 },
  // Bar 2
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  // Bar 3
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  { s: 1, f: 0, d: 1 },
  // Bar 4
  { s: 1, f: 0, d: 1.5 },
  { s: 2, f: 3, d: 0.5, finger: 3 },
  { s: 2, f: 3, d: 2, finger: 3 },
  // Bar 5
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 3, d: 1, finger: 3 },
  // Bar 6
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  // Bar 7
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  { s: 1, f: 0, d: 1 },
  // Bar 8
  { s: 2, f: 3, d: 1.5, finger: 3 },
  { s: 2, f: 1, d: 0.5, finger: 1 },
  { s: 2, f: 1, d: 2, finger: 1 },
]);

// 5. Twinkle Twinkle Little Star - C Major, 4/4, 12 bars = 48 beats
const twinkleSeq = buildSequence('twinkle', [
  // A
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 5, d: 1, finger: 4 },
  { s: 1, f: 5, d: 1, finger: 4 },
  { s: 1, f: 3, d: 2, finger: 3 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  { s: 2, f: 3, d: 1, finger: 3 },
  { s: 2, f: 1, d: 2, finger: 1 },
  // B
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 2, f: 3, d: 2, finger: 3 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 2, f: 3, d: 2, finger: 3 },
  // A'
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 2, f: 1, d: 1, finger: 1 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 3, d: 1, finger: 3 },
  { s: 1, f: 5, d: 1, finger: 4 },
  { s: 1, f: 5, d: 1, finger: 4 },
  { s: 1, f: 3, d: 2, finger: 3 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 1, d: 1, finger: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 1, f: 0, d: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  { s: 2, f: 3, d: 1, finger: 3 },
  { s: 2, f: 1, d: 2, finger: 1 },
]);

// 6. Amazing Grace - G Major, 3/4 with 1-beat pickup, 16 bars = 48 beats
const amazingGraceSeq = buildSequence('amazing', [
  // Pickup
  { s: 4, f: 0, d: 1, hint: 'Pickup' },
  // Bar 1
  { s: 3, f: 0, d: 2 },
  { s: 2, f: 0, d: 0.5 },
  { s: 3, f: 0, d: 0.5 },
  // Bar 2
  { s: 2, f: 0, d: 2 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 3
  { s: 3, f: 0, d: 2 },
  { s: 4, f: 2, d: 1, finger: 2 },
  // Bar 4
  { s: 4, f: 0, d: 2 },
  { s: 4, f: 0, d: 1 },
  // Bar 5
  { s: 3, f: 0, d: 2 },
  { s: 2, f: 0, d: 0.5 },
  { s: 3, f: 0, d: 0.5 },
  // Bar 6
  { s: 2, f: 0, d: 2 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 7-8
  { s: 2, f: 3, d: 3, finger: 3 },
  { s: 2, f: 3, d: 2, finger: 3 },
  { s: 2, f: 0, d: 1 },
  // Bar 9
  { s: 2, f: 3, d: 2, finger: 3 },
  { s: 2, f: 0, d: 0.5 },
  { s: 3, f: 0, d: 0.5 },
  // Bar 10
  { s: 2, f: 0, d: 2 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 11
  { s: 3, f: 0, d: 2 },
  { s: 4, f: 2, d: 1, finger: 2 },
  // Bar 12
  { s: 4, f: 0, d: 2 },
  { s: 4, f: 0, d: 1 },
  // Bar 13
  { s: 3, f: 0, d: 2 },
  { s: 2, f: 0, d: 0.5 },
  { s: 3, f: 0, d: 0.5 },
  // Bar 14
  { s: 2, f: 0, d: 2 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 15-16
  { s: 3, f: 0, d: 3 },
  { s: 3, f: 0, d: 2 },
]);

// 7. Greensleeves Intro - A Minor, 3/4 with 1-beat pickup, 16 bars = 48 beats
const greensleevesSeq = buildSequence('greensleeves', [
  // Pickup
  { s: 3, f: 2, d: 1, finger: 2, hint: 'Pickup' },
  // Bar 1
  { s: 2, f: 1, d: 2, finger: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  // Bar 2
  { s: 1, f: 0, d: 1.5 },
  { s: 1, f: 1, d: 0.5, finger: 1 },
  { s: 1, f: 0, d: 1 },
  // Bar 3
  { s: 2, f: 3, d: 2, finger: 3 },
  { s: 2, f: 0, d: 1 },
  // Bar 4
  { s: 3, f: 0, d: 1.5 },
  { s: 3, f: 2, d: 0.5, finger: 2 },
  { s: 2, f: 0, d: 1 },
  // Bar 5
  { s: 2, f: 1, d: 2, finger: 1 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 6
  { s: 3, f: 2, d: 1.5, finger: 2 },
  { s: 3, f: 1, d: 0.5, finger: 1 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 7
  { s: 2, f: 0, d: 2 },
  { s: 3, f: 1, d: 1, finger: 1 },
  // Bar 8
  { s: 4, f: 2, d: 2, finger: 2 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 9
  { s: 2, f: 1, d: 2, finger: 1 },
  { s: 2, f: 3, d: 1, finger: 3 },
  // Bar 10
  { s: 1, f: 0, d: 1.5 },
  { s: 1, f: 1, d: 0.5, finger: 1 },
  { s: 1, f: 0, d: 1 },
  // Bar 11
  { s: 2, f: 3, d: 2, finger: 3 },
  { s: 2, f: 0, d: 1 },
  // Bar 12
  { s: 3, f: 0, d: 1.5 },
  { s: 3, f: 2, d: 0.5, finger: 2 },
  { s: 2, f: 0, d: 1 },
  // Bar 13
  { s: 2, f: 1, d: 1.5, finger: 1 },
  { s: 2, f: 0, d: 0.5 },
  { s: 3, f: 2, d: 1, finger: 2 },
  // Bar 14
  { s: 3, f: 1, d: 1.5, finger: 1 },
  { s: 4, f: 4, d: 0.5, finger: 4 },
  { s: 3, f: 1, d: 1, finger: 1 },
  // Bar 15-16
  { s: 3, f: 2, d: 3, finger: 2 },
  { s: 3, f: 2, d: 2, finger: 2 },
]);

// 8. Easy E Blues Riff - E Blues, 4/4, 8 bars = 32 beats
const bluesRiffSeq = buildSequence('blues', [
  // Bar 1 (E Blues riff)
  { s: 6, f: 0, d: 0.5 },
  { s: 6, f: 0, d: 0.5 },
  { s: 6, f: 3, d: 0.5, finger: 3 },
  { s: 5, f: 0, d: 0.5 },
  { s: 5, f: 1, d: 0.5, finger: 1, hint: 'Blue Note' },
  { s: 5, f: 2, d: 0.5, finger: 2 },
  { s: 5, f: 0, d: 0.5 },
  { s: 6, f: 3, d: 0.5, finger: 3 },
  // Bar 2 (E groove)
  { s: 6, f: 0, d: 1 },
  { s: 6, f: 3, d: 0.5, finger: 3 },
  { s: 5, f: 0, d: 0.5 },
  { s: 5, f: 2, d: 1, finger: 2 },
  { s: 6, f: 3, d: 1, finger: 3 },
  // Bar 3 (A Blues riff)
  { s: 5, f: 0, d: 0.5 },
  { s: 5, f: 0, d: 0.5 },
  { s: 5, f: 3, d: 0.5, finger: 3 },
  { s: 4, f: 0, d: 0.5 },
  { s: 4, f: 1, d: 0.5, finger: 1, hint: 'Blue Note' },
  { s: 4, f: 2, d: 0.5, finger: 2 },
  { s: 4, f: 0, d: 0.5 },
  { s: 5, f: 3, d: 0.5, finger: 3 },
  // Bar 4 (Return to E)
  { s: 6, f: 0, d: 1 },
  { s: 6, f: 3, d: 0.5, finger: 3 },
  { s: 5, f: 0, d: 0.5 },
  { s: 6, f: 0, d: 2 },
  // Bar 5 (B7 walk)
  { s: 5, f: 2, d: 1, finger: 2 },
  { s: 4, f: 0, d: 0.5 },
  { s: 4, f: 2, d: 0.5, finger: 2 },
  { s: 4, f: 4, d: 1, finger: 4 },
  { s: 4, f: 0, d: 1 },
  // Bar 6 (A7 walk)
  { s: 5, f: 0, d: 1 },
  { s: 5, f: 3, d: 0.5, finger: 3 },
  { s: 4, f: 0, d: 0.5 },
  { s: 4, f: 2, d: 1, finger: 2 },
  { s: 5, f: 3, d: 1, finger: 3 },
  // Bar 7 (Chromatic Blues Turnaround)
  { s: 6, f: 0, d: 0.5 },
  { s: 6, f: 3, d: 0.5, finger: 3 },
  { s: 6, f: 4, d: 0.5, finger: 4 },
  { s: 5, f: 0, d: 0.5 },
  { s: 5, f: 1, d: 0.5, finger: 1 },
  { s: 5, f: 2, d: 1.5, finger: 2 },
  // Bar 8 (Resolve to E)
  { s: 4, f: 2, d: 0.5, finger: 2 },
  { s: 4, f: 0, d: 0.5 },
  { s: 5, f: 2, d: 0.5, finger: 2 },
  { s: 5, f: 0, d: 0.5 },
  { s: 6, f: 3, d: 0.5, finger: 3 },
  { s: 6, f: 0, d: 1.5 },
]);

export const SOLO_PIECES: SoloPiece[] = [
  // --- Category (a): Scales & Warm-up ---
  {
    id: 'c-major-scale',
    title: 'C Major Scale',
    subtitle: 'Open Position · Ascending & Descending',
    category: 'scale',
    keySignature: 'C Major',
    timeSignature: 4,
    pickupBeats: 0,
    defaultBpm: 76,
    difficulty: 'Beginner',
    description: 'Essential open-position C Major scale up and down to build fretboard awareness and one-finger-per-fret discipline.',
    practiceTip: 'Assign Index to fret 1, Middle to fret 2, and Ring to fret 3. Practice alternate picking (down-up) with your picking hand.',
    totalBeats: cMajorSeq.totalBeats,
    notes: cMajorSeq.notes,
  },
  {
    id: 'am-pentatonic-box1',
    title: 'Am Pentatonic Box 1',
    subtitle: '5th Position · Classic Solo Pattern',
    category: 'scale',
    keySignature: 'A Minor',
    timeSignature: 4,
    pickupBeats: 0,
    defaultBpm: 80,
    difficulty: 'Easy',
    description: 'The iconic 5th-fret A Minor Pentatonic shape used in countless rock, pop, and blues guitar solos.',
    practiceTip: 'Anchor your index finger on fret 5, use ring for fret 7 and pinky for fret 8. Memorize the A root notes on strings 6, 4, and 1.',
    totalBeats: amPentaSeq.totalBeats,
    notes: amPentaSeq.notes,
  },
  {
    id: 'chromatic-spider',
    title: 'Spider Warm-Up (1-2-3-4)',
    subtitle: 'Chromatic Finger Independence Drill',
    category: 'scale',
    keySignature: 'Chromatic',
    timeSignature: 4,
    pickupBeats: 0,
    defaultBpm: 72,
    difficulty: 'Beginner',
    description: 'Classic 1-2-3-4 chromatic crawl from the 6th string to the 1st string for finger dexterity and hand synchronization.',
    practiceTip: 'Keep each fretted finger planted until you switch strings. Prioritize even timing and clean tone over speed.',
    totalBeats: spiderSeq.totalBeats,
    notes: spiderSeq.notes,
  },

  // --- Category (b): 5 Beginner Classic Melodies ---
  {
    id: 'ode-to-joy',
    title: 'Ode to Joy',
    subtitle: 'Ludwig van Beethoven',
    category: 'melody',
    keySignature: 'C Major',
    timeSignature: 4,
    pickupBeats: 0,
    defaultBpm: 84,
    difficulty: 'Beginner',
    description: 'Beethoven’s uplifting 9th Symphony theme arranged cleanly across strings 1 and 2 in open position.',
    practiceTip: 'Watch the dotted rhythm in bars 4 and 8 (1.5 beats + 0.5 beat). Start around 70 BPM before building up speed.',
    totalBeats: odeToJoySeq.totalBeats,
    notes: odeToJoySeq.notes,
  },
  {
    id: 'twinkle-star',
    title: 'Twinkle Twinkle Little Star',
    subtitle: 'Traditional Melody · Open to 5th Fret',
    category: 'melody',
    keySignature: 'C Major',
    timeSignature: 4,
    pickupBeats: 0,
    defaultBpm: 86,
    difficulty: 'Beginner',
    description: 'Familiar melody that trains clean string crossings on strings 1–2 and a gentle pinky stretch to the 5th fret.',
    practiceTip: 'When moving from fret 3 (ring) to fret 5 (pinky) on string 1, keep your hand relaxed and pivot lightly from the wrist.',
    totalBeats: twinkleSeq.totalBeats,
    notes: twinkleSeq.notes,
  },
  {
    id: 'amazing-grace',
    title: 'Amazing Grace',
    subtitle: 'Traditional Hymn · 3/4 Waltz Feel',
    category: 'melody',
    keySignature: 'G Major',
    timeSignature: 3,
    pickupBeats: 1,
    defaultBpm: 78,
    difficulty: 'Beginner',
    description: 'Warm, lyrical 3/4 melody making full use of resonant open strings for expressive beginner phrasing.',
    practiceTip: 'Enter on the open 4th string pickup beat right after the count-in, and let sustained notes ring smoothly across bars.',
    totalBeats: amazingGraceSeq.totalBeats,
    notes: amazingGraceSeq.notes,
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves Intro',
    subtitle: 'Traditional English Folk · A Minor',
    category: 'melody',
    keySignature: 'A Minor',
    timeSignature: 3,
    pickupBeats: 1,
    defaultBpm: 76,
    difficulty: 'Easy',
    description: 'Timeless Renaissance melody showcasing expressive A minor phrasing and subtle harmonic-minor G# accents.',
    practiceTip: 'Pay attention to fret 1 on string 3 (G#) and fret 4 on string 4 (F#). Keep notes connected for a smooth legato feel.',
    totalBeats: greensleevesSeq.totalBeats,
    notes: greensleevesSeq.notes,
  },
  {
    id: 'easy-blues-riff',
    title: 'Easy E Blues Riff',
    subtitle: 'Open-Position Groove & Turnaround',
    category: 'melody',
    keySignature: 'E Blues',
    timeSignature: 4,
    pickupBeats: 0,
    defaultBpm: 82,
    difficulty: 'Easy',
    description: 'Punchy low-string E blues single-note riff featuring chromatic blue notes and a classic blues turnaround.',
    practiceTip: 'Focus on strings 6, 5, and 4 between frets 0–4. Lightly resting your picking palm near the bridge adds authentic blues punch.',
    totalBeats: bluesRiffSeq.totalBeats,
    notes: bluesRiffSeq.notes,
  },
];
