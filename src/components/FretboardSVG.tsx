import React, { useMemo, useState } from 'react';
import {
  ALL_STRINGS_HIGH_TO_LOW,
  ALL_STRINGS_LOW_TO_HIGH,
  getNoteName,
  getPitchClass,
  isRootNote,
  STRING_LABELS,
} from '../data/musicTheory';
import type {
  ActivePluck,
  AppMode,
  ChordData,
  FretboardPerspective,
  SoloPiece,
  StringNumber,
  TabNote,
} from '../types/music';

interface FretboardSVGProps {
  mode: AppMode;
  perspective: FretboardPerspective;
  selectedChord: ChordData;
  activeSoloPiece: SoloPiece;
  activeSoloNote: TabNote | null;
  nextSoloNote: TabNote | null;
  countInBeat: number | null;
  recentPlucks: ActivePluck[];
  showNoteNames: boolean;
  onFretClick: (string: StringNumber, fret: number) => void;
}

const TOTAL_FRETS = 12;
const VIEW_WIDTH = 1180;
const VIEW_HEIGHT = 278;

const NUT_X = 114;
const NUT_WIDTH = 10;
const BOARD_START_X = NUT_X + NUT_WIDTH; // 124
const BOARD_END_X = 1152;
const BOARD_TOP_Y = 30;
const BOARD_BOTTOM_Y = 230;

const FIRST_STRING_Y = 48;
const STRING_GAP = 32.8;

const MARKER_FRETS = [3, 5, 7, 9, 12];

/** Compute gently tapered fret wire X coordinates for frets 0..12 */
function computeFretWires(): number[] {
  const ratio = 0.968;
  const weights: number[] = [];
  let sum = 0;
  for (let i = 0; i < TOTAL_FRETS; i++) {
    const w = Math.pow(ratio, i);
    weights.push(w);
    sum += w;
  }
  const totalSpan = BOARD_END_X - BOARD_START_X;
  const wires: number[] = [BOARD_START_X];
  let acc = BOARD_START_X;
  for (let i = 0; i < TOTAL_FRETS; i++) {
    acc += (weights[i] / sum) * totalSpan;
    wires.push(acc);
  }
  return wires;
}

const FRET_WIRES = computeFretWires();

function getFretCenterX(fret: number): number {
  if (fret === 0) return 86;
  return (FRET_WIRES[fret - 1] + FRET_WIRES[fret]) / 2;
}

function getFretBounds(fret: number): { x: number; width: number } {
  if (fret === 0) return { x: 62, width: 48 };
  return {
    x: FRET_WIRES[fret - 1],
    width: FRET_WIRES[fret] - FRET_WIRES[fret - 1],
  };
}

const STRING_STROKE_WIDTH: Record<StringNumber, number> = {
  1: 1.15,
  2: 1.45,
  3: 1.85,
  4: 2.35,
  5: 2.85,
  6: 3.45,
};

export const FretboardSVG: React.FC<FretboardSVGProps> = ({
  mode,
  perspective,
  selectedChord,
  activeSoloPiece,
  activeSoloNote,
  nextSoloNote,
  countInBeat,
  recentPlucks,
  showNoteNames,
  onFretClick,
}) => {
  const [hoveredCell, setHoveredCell] = useState<{
    string: StringNumber;
    fret: number;
  } | null>(null);

  const orderedStrings =
    perspective === 'high-top'
      ? ALL_STRINGS_HIGH_TO_LOW
      : ALL_STRINGS_LOW_TO_HIGH;

  const getStringY = (string: StringNumber): number => {
    const rowIdx = orderedStrings.indexOf(string);
    return FIRST_STRING_Y + rowIdx * STRING_GAP;
  };

  // Unique ghost positions for the current Solo piece so learners see the scale/melody box
  const soloGhostPositions = useMemo(() => {
    if (mode !== 'solo') return [];
    const seen = new Set<string>();
    const list: Array<{ string: StringNumber; fret: number }> = [];
    for (const n of activeSoloPiece.notes) {
      const key = `${n.string}-${n.fret}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ string: n.string, fret: n.fret });
      }
    }
    return list;
  }, [mode, activeSoloPiece]);

  const activeStringSet = useMemo(() => {
    const set = new Set<StringNumber>();
    recentPlucks.forEach((p) => set.add(p.string));
    if (mode === 'solo' && activeSoloNote) {
      set.add(activeSoloNote.string);
    }
    return set;
  }, [recentPlucks, mode, activeSoloNote]);

  const isSameAsActive =
    mode === 'solo' &&
    activeSoloNote &&
    nextSoloNote &&
    activeSoloNote.string === nextSoloNote.string &&
    activeSoloNote.fret === nextSoloNote.fret;

  return (
    <div className="relative w-full select-none">
      {/* Subtle Count-in Pill Floating Indicator (never obscures fret dots) */}
      {countInBeat !== null && (
        <div className="pointer-events-none absolute top-2 right-4 z-20 flex items-center gap-2.5 rounded-full border border-amber-400/40 bg-slate-950/90 px-4 py-1.5 shadow-[0_0_24px_rgba(245,158,11,0.3)] backdrop-blur-md">
          <span className="text-xs font-medium tracking-wider text-amber-300/90">
            Count-in
          </span>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4].map((beat) => (
              <span
                key={beat}
                className={`font-mono-num flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold transition-all duration-100 ${
                  beat === countInBeat
                    ? 'scale-115 bg-amber-400 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.9)]'
                    : beat < countInBeat
                      ? 'bg-amber-500/25 text-amber-300'
                      : 'bg-slate-800 text-slate-500'
                }`}
              >
                {beat}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          className="h-auto w-full min-w-[780px]"
          role="img"
          aria-label="Interactive Guitar Fretboard (Frets 0 to 12)"
        >
          <defs>
            {/* Rich dark ebony/rosewood fretboard gradient */}
            <linearGradient id="woodBoard" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#261e1a" />
              <stop offset="35%" stopColor="#1d1715" />
              <stop offset="75%" stopColor="#221b18" />
              <stop offset="100%" stopColor="#16110f" />
            </linearGradient>

            {/* Ivory nut gradient */}
            <linearGradient id="ivoryNut" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#d6c8b4" />
              <stop offset="50%" stopColor="#f8f2e8" />
              <stop offset="100%" stopColor="#c9ba9f" />
            </linearGradient>

            {/* Metallic nickel fret wire */}
            <linearGradient id="fretWire" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="45%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>

            {/* Plain steel treble string */}
            <linearGradient id="steelString" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="50%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>

            {/* Bronze wound bass string */}
            <linearGradient id="bronzeString" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#f5d0a9" />
              <stop offset="50%" stopColor="#c49563" />
              <stop offset="100%" stopColor="#7a5632" />
            </linearGradient>

            {/* Mother-of-pearl inlay dot */}
            <radialGradient id="pearlInlay" cx="35%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#f8fafc" stopOpacity="0.88" />
              <stop offset="65%" stopColor="#cbd5e1" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#94a3b8" stopOpacity="0.45" />
            </radialGradient>

            {/* Glowing Root (Amber/Gold) gradient */}
            <radialGradient id="rootDotGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="50%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>

            {/* Chord tone (Sky/Cyan) gradient */}
            <radialGradient id="chordDotGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#7dd3fc" />
              <stop offset="55%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#0369a1" />
            </radialGradient>

            {/* Active Solo Note (Vibrant Gold-Emerald Glow) */}
            <radialGradient id="soloActiveGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="48%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#d97706" />
            </radialGradient>

            <filter id="amberGlow" x="-45%" y="-45%" width="190%" height="190%">
              <feGaussianBlur stdDeviation="4.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            <filter id="cyanGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle Headstock / Open-String Backplate */}
          <rect
            x={58}
            y={BOARD_TOP_Y + 4}
            width={56}
            height={BOARD_BOTTOM_Y - BOARD_TOP_Y - 8}
            rx={8}
            fill="#121620"
            stroke="#242c3d"
            strokeWidth={1}
          />

          {/* Main Fretboard Wood Body */}
          <rect
            x={BOARD_START_X - 2}
            y={BOARD_TOP_Y}
            width={BOARD_END_X - BOARD_START_X + 6}
            height={BOARD_BOTTOM_Y - BOARD_TOP_Y}
            rx={6}
            fill="url(#woodBoard)"
            stroke="#3a2f29"
            strokeWidth={1.5}
          />

          {/* Delicate wood grain lines */}
          {[58, 96, 134, 172, 206].map((gy) => (
            <line
              key={gy}
              x1={BOARD_START_X}
              y1={gy}
              x2={BOARD_END_X}
              y2={gy}
              stroke="#332722"
              strokeOpacity={0.35}
              strokeWidth={1}
            />
          ))}

          {/* Top & bottom subtle neck binding */}
          <line
            x1={BOARD_START_X}
            y1={BOARD_TOP_Y + 2}
            x2={BOARD_END_X + 2}
            y2={BOARD_TOP_Y + 2}
            stroke="#57473e"
            strokeOpacity={0.55}
            strokeWidth={1.5}
          />
          <line
            x1={BOARD_START_X}
            y1={BOARD_BOTTOM_Y - 2}
            x2={BOARD_END_X + 2}
            y2={BOARD_BOTTOM_Y - 2}
            stroke="#42352e"
            strokeOpacity={0.55}
            strokeWidth={1.5}
          />

          {/* Ivory Nut (0th fret divider) */}
          <rect
            x={NUT_X}
            y={BOARD_TOP_Y - 1}
            width={NUT_WIDTH}
            height={BOARD_BOTTOM_Y - BOARD_TOP_Y + 2}
            rx={2.5}
            fill="url(#ivoryNut)"
          />

          {/* Fret Wires (1..12) */}
          {FRET_WIRES.slice(1).map((wireX, idx) => (
            <g key={`wire-${idx + 1}`}>
              <line
                x1={wireX + 1.5}
                y1={BOARD_TOP_Y + 1}
                x2={wireX + 1.5}
                y2={BOARD_BOTTOM_Y - 1}
                stroke="#000000"
                strokeOpacity={0.45}
                strokeWidth={2}
              />
              <rect
                x={wireX - 1.5}
                y={BOARD_TOP_Y + 1}
                width={3}
                height={BOARD_BOTTOM_Y - BOARD_TOP_Y - 2}
                rx={1}
                fill="url(#fretWire)"
              />
            </g>
          ))}

          {/* Fret Position Inlay Dots (3, 5, 7, 9 single; 12 double) */}
          {MARKER_FRETS.map((fret) => {
            const cx = getFretCenterX(fret);
            const midY = (BOARD_TOP_Y + BOARD_BOTTOM_Y) / 2;
            if (fret === 12) {
              return (
                <g key={`inlay-${fret}`} opacity={0.85}>
                  <circle cx={cx} cy={midY - 34} r={6.5} fill="url(#pearlInlay)" />
                  <circle cx={cx} cy={midY + 34} r={6.5} fill="url(#pearlInlay)" />
                </g>
              );
            }
            return (
              <circle
                key={`inlay-${fret}`}
                cx={cx}
                cy={midY}
                r={6.5}
                fill="url(#pearlInlay)"
                opacity={0.8}
              />
            );
          })}

          {/* Fret Numbers Row (0..12) */}
          {Array.from({ length: TOTAL_FRETS + 1 }, (_, fret) => {
            const cx = getFretCenterX(fret);
            const isLandmark = MARKER_FRETS.includes(fret);
            return (
              <g key={`fret-num-${fret}`}>
                <text
                  x={cx}
                  y={BOARD_BOTTOM_Y + 28}
                  textAnchor="middle"
                  className="font-mono-num"
                  fontSize={isLandmark ? 13 : 11.5}
                  fontWeight={isLandmark ? 700 : 500}
                  fill={
                    fret === 0
                      ? '#94a3b8'
                      : isLandmark
                        ? '#fbbf24'
                        : '#64748b'
                  }
                >
                  {fret === 0 ? 'Open' : fret}
                </text>
                {isLandmark && (
                  <circle
                    cx={cx}
                    cy={BOARD_BOTTOM_Y + 37}
                    r={2}
                    fill="#f59e0b"
                    opacity={0.8}
                  />
                )}
              </g>
            );
          })}

          {/* Perspective Hint Label at Left String Column */}
          <text
            x={32}
            y={18}
            textAnchor="middle"
            fontSize={10}
            fontWeight={600}
            fill="#64748b"
          >
            {perspective === 'high-top' ? 'High ↑' : 'Low ↑'}
          </text>
          <text
            x={32}
            y={BOARD_BOTTOM_Y + 27}
            textAnchor="middle"
            fontSize={10}
            fontWeight={600}
            fill="#64748b"
          >
            {perspective === 'high-top' ? 'Low ↓' : 'High ↓'}
          </text>

          {/* Guitar Strings + Left-side String Badges */}
          {orderedStrings.map((s) => {
            const y = getStringY(s);
            const strokeW = STRING_STROKE_WIDTH[s];
            const isBass = s >= 4;
            const isPlucked = activeStringSet.has(s);
            const label = STRING_LABELS[s];

            return (
              <g key={`string-row-${s}`}>
                {/* Left String Label Badge */}
                <g
                  className="cursor-pointer"
                  onClick={() => onFretClick(s, 0)}
                >
                  <rect
                    x={12}
                    y={y - 12}
                    width={40}
                    height={24}
                    rx={6}
                    fill={isPlucked ? 'rgba(245, 158, 11, 0.18)' : '#131824'}
                    stroke={isPlucked ? '#f59e0b' : '#263044'}
                    strokeWidth={1}
                  />
                  <text
                    x={25}
                    y={y + 4.5}
                    textAnchor="middle"
                    className="font-mono-num"
                    fontSize={12.5}
                    fontWeight={700}
                    fill={isPlucked ? '#fcd34d' : '#e2e8f0'}
                  >
                    {label.letter}
                  </text>
                  <text
                    x={43}
                    y={y + 4}
                    textAnchor="middle"
                    className="font-mono-num"
                    fontSize={10}
                    fontWeight={500}
                    fill="#64748b"
                  >
                    {s}
                  </text>
                </g>

                {/* String Shadow */}
                <line
                  x1={NUT_X}
                  y1={y + 1.8}
                  x2={BOARD_END_X + 4}
                  y2={y + 1.8}
                  stroke="#000000"
                  strokeOpacity={0.5}
                  strokeWidth={strokeW}
                />

                {/* String Body */}
                <line
                  x1={NUT_X}
                  y1={y}
                  x2={BOARD_END_X + 4}
                  y2={y}
                  stroke={
                    isPlucked
                      ? '#fde68a'
                      : isBass
                        ? 'url(#bronzeString)'
                        : 'url(#steelString)'
                  }
                  strokeWidth={isPlucked ? strokeW + 0.7 : strokeW}
                  className={isPlucked ? 'animate-string-pluck' : ''}
                />
              </g>
            );
          })}

          {/* Interactive Clickable Hit Cells for Every String x Every Fret (0..12) */}
          {orderedStrings.map((s) => {
            const y = getStringY(s);
            return Array.from({ length: TOTAL_FRETS + 1 }, (_, fret) => {
              const { x, width } = getFretBounds(fret);
              const cx = getFretCenterX(fret);
              const isHovered =
                hoveredCell?.string === s && hoveredCell?.fret === fret;

              return (
                <g
                  key={`hit-${s}-${fret}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredCell({ string: s, fret })}
                  onMouseLeave={() => setHoveredCell(null)}
                  onClick={() => onFretClick(s, fret)}
                >
                  <rect
                    x={x}
                    y={y - STRING_GAP / 2}
                    width={width}
                    height={STRING_GAP}
                    fill="transparent"
                  />
                  {isHovered && (
                    <g pointerEvents="none">
                      <circle
                        cx={cx}
                        cy={y}
                        r={12}
                        fill="rgba(251, 191, 36, 0.16)"
                        stroke="rgba(251, 191, 36, 0.55)"
                        strokeWidth={1.2}
                      />
                      <text
                        x={cx}
                        y={y + 3.5}
                        textAnchor="middle"
                        className="font-mono-num"
                        fontSize={9.5}
                        fontWeight={700}
                        fill="#fde68a"
                      >
                        {getNoteName(s, fret)}
                      </text>
                    </g>
                  )}
                </g>
              );
            });
          })}

          {/* === MODE 1: CHORD EXPLORER OVERLAY === */}
          {mode === 'chords' && (
            <g pointerEvents="none">
              {/* Barre Bars (for F Barre, F Easy Mini-Barre, Bm) */}
              {selectedChord.barres?.map((barre, idx) => {
                const cx = getFretCenterX(barre.fret);
                const y1 = getStringY(barre.fromString);
                const y2 = getStringY(barre.toString);
                const topY = Math.min(y1, y2) - 11;
                const height = Math.abs(y2 - y1) + 22;
                return (
                  <rect
                    key={`barre-${idx}`}
                    x={cx - 11}
                    y={topY}
                    width={22}
                    height={height}
                    rx={11}
                    fill="rgba(56, 189, 248, 0.24)"
                    stroke="rgba(56, 189, 248, 0.65)"
                    strokeWidth={1.5}
                  />
                );
              })}

              {/* Open (O), Muted (X), and Fretted Dots with Finger Numbers */}
              {orderedStrings.map((s) => {
                const fretVal = selectedChord.frets[s];
                const y = getStringY(s);

                // Muted string (X)
                if (fretVal === null) {
                  const cx = getFretCenterX(0);
                  return (
                    <g key={`chord-mute-${s}`}>
                      <circle
                        cx={cx}
                        cy={y}
                        r={11}
                        fill="rgba(244, 63, 94, 0.12)"
                        stroke="rgba(244, 63, 94, 0.45)"
                        strokeWidth={1.2}
                      />
                      <line
                        x1={cx - 4.5}
                        y1={y - 4.5}
                        x2={cx + 4.5}
                        y2={y + 4.5}
                        stroke="#fb7185"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                      />
                      <line
                        x1={cx + 4.5}
                        y1={y - 4.5}
                        x2={cx - 4.5}
                        y2={y + 4.5}
                        stroke="#fb7185"
                        strokeWidth={2.2}
                        strokeLinecap="round"
                      />
                    </g>
                  );
                }

                const isRoot = isRootNote(s, fretVal, selectedChord.rootPitchClass);
                const isRecentlyTriggered = recentPlucks.some(
                  (p) => p.string === s && p.fret === fretVal,
                );

                // Open string (O)
                if (fretVal === 0) {
                  const cx = getFretCenterX(0);
                  return (
                    <g key={`chord-open-${s}`}>
                      {isRecentlyTriggered && (
                        <circle
                          cx={cx}
                          cy={y}
                          r={14}
                          fill="none"
                          stroke={isRoot ? '#fbbf24' : '#38bdf8'}
                          strokeWidth={2.5}
                          className="animate-pulse-ring"
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={y}
                        r={10.5}
                        fill={
                          isRoot
                            ? 'rgba(245, 158, 11, 0.22)'
                            : 'rgba(56, 189, 248, 0.14)'
                        }
                        stroke={isRoot ? '#fbbf24' : '#38bdf8'}
                        strokeWidth={2.4}
                        filter={isRecentlyTriggered ? 'url(#amberGlow)' : undefined}
                      />
                      <text
                        x={cx}
                        y={y + 3.5}
                        textAnchor="middle"
                        className="font-mono-num"
                        fontSize={10}
                        fontWeight={700}
                        fill={isRoot ? '#fde68a' : '#bae6fd'}
                      >
                        {showNoteNames ? getPitchClass(s, 0) : '0'}
                      </text>
                    </g>
                  );
                }

                // Fretted position (1..12)
                const cx = getFretCenterX(fretVal);
                const finger = selectedChord.fingers[s];
                const labelText = showNoteNames
                  ? getPitchClass(s, fretVal)
                  : finger
                    ? String(finger)
                    : '●';

                return (
                  <g key={`chord-dot-${s}`}>
                    {isRecentlyTriggered && (
                      <circle
                        cx={cx}
                        cy={y}
                        r={16}
                        fill="none"
                        stroke={isRoot ? '#fde68a' : '#7dd3fc'}
                        strokeWidth={3}
                        className="animate-pulse-ring"
                      />
                    )}
                    <circle
                      cx={cx}
                      cy={y}
                      r={isRecentlyTriggered ? 15 : 13.5}
                      fill={isRoot ? 'url(#rootDotGrad)' : 'url(#chordDotGrad)'}
                      stroke={isRoot ? '#fef3c7' : '#e0f2fe'}
                      strokeWidth={isRecentlyTriggered ? 2.4 : 1.5}
                      filter={isRoot ? 'url(#amberGlow)' : 'url(#cyanGlow)'}
                      style={{ transition: 'r 120ms ease' }}
                    />
                    <text
                      x={cx}
                      y={y + 4.5}
                      textAnchor="middle"
                      className="font-mono-num"
                      fontSize={showNoteNames ? 10.5 : 12.5}
                      fontWeight={800}
                      fill={isRoot ? '#0f172a' : '#f8fafc'}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* === MODE 2: SOLO & MELODIES OVERLAY === */}
          {mode === 'solo' && (
            <g pointerEvents="none">
              {/* Subtle scale/melody position ghost dots */}
              {soloGhostPositions.map((pos) => {
                const cx = getFretCenterX(pos.fret);
                const y = getStringY(pos.string);
                const isAct =
                  activeSoloNote?.string === pos.string &&
                  activeSoloNote?.fret === pos.fret;
                const isNxt =
                  nextSoloNote?.string === pos.string &&
                  nextSoloNote?.fret === pos.fret;
                if (isAct || isNxt) return null;
                return (
                  <circle
                    key={`ghost-${pos.string}-${pos.fret}`}
                    cx={cx}
                    cy={y}
                    r={6.5}
                    fill="rgba(148, 163, 184, 0.16)"
                    stroke="rgba(148, 163, 184, 0.34)"
                    strokeWidth={1}
                  />
                );
              })}

              {/* Next Upcoming Note: Semi-transparent Dashed Circle */}
              {nextSoloNote && !isSameAsActive && (
                <g>
                  <circle
                    cx={getFretCenterX(nextSoloNote.fret)}
                    cy={getStringY(nextSoloNote.string)}
                    r={14.5}
                    fill="rgba(56, 189, 248, 0.16)"
                    stroke="#38bdf8"
                    strokeWidth={2.2}
                    strokeDasharray="5 3"
                    className="animate-dash-spin"
                  />
                  <text
                    x={getFretCenterX(nextSoloNote.fret)}
                    y={getStringY(nextSoloNote.string) + 4}
                    textAnchor="middle"
                    className="font-mono-num"
                    fontSize={10.5}
                    fontWeight={700}
                    fill="#7dd3fc"
                  >
                    {showNoteNames
                      ? getPitchClass(nextSoloNote.string, nextSoloNote.fret)
                      : nextSoloNote.fret === 0
                        ? '0'
                        : nextSoloNote.finger
                          ? String(nextSoloNote.finger)
                          : String(nextSoloNote.fret)}
                  </text>
                </g>
              )}

              {/* Active Playing Note: Glowing & Scaled Up */}
              {activeSoloNote && (
                <g>
                  {/* Expanding pulse halo */}
                  <circle
                    key={`solo-pulse-${activeSoloNote.id}`}
                    cx={getFretCenterX(activeSoloNote.fret)}
                    cy={getStringY(activeSoloNote.string)}
                    r={18}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={2.8}
                    className="animate-pulse-ring"
                  />
                  {/* If next note is the exact same position, show concentric cyan dashed ring */}
                  {isSameAsActive && (
                    <circle
                      cx={getFretCenterX(activeSoloNote.fret)}
                      cy={getStringY(activeSoloNote.string)}
                      r={21}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={2.2}
                      strokeDasharray="5 3"
                      className="animate-dash-spin"
                    />
                  )}
                  <circle
                    cx={getFretCenterX(activeSoloNote.fret)}
                    cy={getStringY(activeSoloNote.string)}
                    r={16.5}
                    fill="url(#soloActiveGrad)"
                    stroke="#fef9c3"
                    strokeWidth={2.4}
                    filter="url(#amberGlow)"
                  />
                  <text
                    x={getFretCenterX(activeSoloNote.fret)}
                    y={getStringY(activeSoloNote.string) + 4.5}
                    textAnchor="middle"
                    className="font-mono-num"
                    fontSize={11.5}
                    fontWeight={800}
                    fill="#0f172a"
                  >
                    {showNoteNames
                      ? getPitchClass(activeSoloNote.string, activeSoloNote.fret)
                      : activeSoloNote.fret === 0
                        ? '0'
                        : activeSoloNote.finger
                          ? String(activeSoloNote.finger)
                          : String(activeSoloNote.fret)}
                  </text>
                </g>
              )}
            </g>
          )}

          {/* Free-Play Manual Pluck Ripples (always active when clicking any string/fret) */}
          <g pointerEvents="none">
            {recentPlucks.map((pluck) => {
              const cx = getFretCenterX(pluck.fret);
              const y = getStringY(pluck.string);
              return (
                <g key={`pluck-${pluck.string}-${pluck.fret}-${pluck.timestamp}`}>
                  <circle
                    cx={cx}
                    cy={y}
                    r={15}
                    fill="none"
                    stroke="#fbbf24"
                    strokeWidth={2.6}
                    className="animate-pulse-ring"
                  />
                  <circle
                    cx={cx}
                    cy={y}
                    r={11}
                    fill="rgba(251, 191, 36, 0.3)"
                    stroke="#fde68a"
                    strokeWidth={1.6}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>
    </div>
  );
};
