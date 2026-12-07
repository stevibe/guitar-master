import React, { useEffect, useMemo, useRef } from 'react';
import { ALL_STRINGS_HIGH_TO_LOW, getNoteName, STRING_LABELS } from '../data/musicTheory';
import type { SoloPiece, StringNumber } from '../types/music';

interface TabViewerProps {
  piece: SoloPiece;
  activeNoteIndex: number | null;
  nextNoteIndex: number | null;
  onSelectNote: (index: number) => void;
}

const STRING_ROWS = ALL_STRINGS_HIGH_TO_LOW; // Standard TAB: high e on top, low E on bottom
const ROW_SPACING = 22;
const TOP_PADDING = 28;
const LEFT_LABEL_W = 46;
const PX_PER_BEAT = 54;
const RIGHT_PADDING = 44;

export const TabViewer: React.FC<TabViewerProps> = ({
  piece,
  activeNoteIndex,
  nextNoteIndex,
  onSelectNote,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const totalWidth = useMemo(() => {
    return Math.max(
      680,
      LEFT_LABEL_W + piece.totalBeats * PX_PER_BEAT + RIGHT_PADDING,
    );
  }, [piece.totalBeats]);

  // Compute barline beat positions (respecting pickupBeats & timeSignature)
  const barlineBeats = useMemo(() => {
    const lines: number[] = [];
    let b = piece.pickupBeats;
    if (b === 0) {
      b = piece.timeSignature;
    }
    while (b <= piece.totalBeats + 0.001) {
      lines.push(b);
      b += piece.timeSignature;
    }
    return lines;
  }, [piece.pickupBeats, piece.timeSignature, piece.totalBeats]);

  // Smoothly keep the active note centered/visible, and reset to bar 1 on stop/piece change
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    if (activeNoteIndex === null) {
      container.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }

    const note = piece.notes[activeNoteIndex];
    if (!note) return;

    const noteX = LEFT_LABEL_W + note.startBeat * PX_PER_BEAT;
    const targetScrollLeft = Math.max(0, noteX - container.clientWidth * 0.38);
    container.scrollTo({
      left: targetScrollLeft,
      behavior: 'smooth',
    });
  }, [activeNoteIndex, piece.id, piece.notes]);

  const svgHeight = TOP_PADDING + (STRING_ROWS.length - 1) * ROW_SPACING + 32;

  const getRowY = (s: StringNumber) => {
    const idx = STRING_ROWS.indexOf(s);
    return TOP_PADDING + idx * ROW_SPACING;
  };

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#0d111a] p-3">
      <div className="mb-2 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="font-mono-num rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold tracking-widest text-amber-300">
            TAB
          </span>
          <span className="text-xs font-medium text-slate-300">
            Synchronized Guitar TAB (click any note to audition or jump)
          </span>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            Current Note
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-sky-400 bg-sky-400/20" />
            Next Note
          </span>
        </div>
      </div>

      <div
        ref={scrollContainerRef}
        className="overflow-x-auto rounded-lg border border-slate-800/70 bg-slate-950/75 py-1"
      >
        <svg
          width={totalWidth}
          height={svgHeight}
          className="block select-none"
          role="img"
          aria-label={`${piece.title} Guitar TAB`}
        >
          {/* Sticky-look Left TAB Header Lines */}
          {STRING_ROWS.map((s) => {
            const y = getRowY(s);
            return (
              <g key={`tab-line-${s}`}>
                <text
                  x={18}
                  y={y + 4}
                  textAnchor="middle"
                  className="font-mono-num"
                  fontSize={11.5}
                  fontWeight={700}
                  fill="#64748b"
                >
                  {STRING_LABELS[s].letter}
                </text>
                <line
                  x1={34}
                  y1={y}
                  x2={totalWidth - 16}
                  y2={y}
                  stroke="#273247"
                  strokeWidth={1.15}
                />
              </g>
            );
          })}

          {/* Opening vertical barline */}
          <line
            x1={34}
            y1={TOP_PADDING}
            x2={34}
            y2={TOP_PADDING + 5 * ROW_SPACING}
            stroke="#475569"
            strokeWidth={2}
          />

          {/* Measure Barlines */}
          {barlineBeats.map((beat, idx) => {
            const x = LEFT_LABEL_W + beat * PX_PER_BEAT - 12;
            const isFinal = Math.abs(beat - piece.totalBeats) < 0.01;
            return (
              <g key={`bar-${idx}`}>
                <line
                  x1={x}
                  y1={TOP_PADDING}
                  x2={x}
                  y2={TOP_PADDING + 5 * ROW_SPACING}
                  stroke={isFinal ? '#64748b' : '#334155'}
                  strokeWidth={isFinal ? 2.4 : 1.2}
                />
                {isFinal && (
                  <line
                    x1={x - 4}
                    y1={TOP_PADDING}
                    x2={x - 4}
                    y2={TOP_PADDING + 5 * ROW_SPACING}
                    stroke="#475569"
                    strokeWidth={1}
                  />
                )}
                {!isFinal && (
                  <text
                    x={x + 4}
                    y={TOP_PADDING - 12}
                    className="font-mono-num"
                    fontSize={9.5}
                    fill="#475569"
                  >
                    {idx + (piece.pickupBeats > 0 ? 1 : 2)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Active Playhead Vertical Guide */}
          {activeNoteIndex !== null && piece.notes[activeNoteIndex] && (
            <line
              x1={LEFT_LABEL_W + piece.notes[activeNoteIndex].startBeat * PX_PER_BEAT}
              y1={TOP_PADDING - 10}
              x2={LEFT_LABEL_W + piece.notes[activeNoteIndex].startBeat * PX_PER_BEAT}
              y2={TOP_PADDING + 5 * ROW_SPACING + 10}
              stroke="rgba(251, 191, 36, 0.35)"
              strokeWidth={16}
              strokeLinecap="round"
            />
          )}

          {/* TAB Notes */}
          {piece.notes.map((note, idx) => {
            const cx = LEFT_LABEL_W + note.startBeat * PX_PER_BEAT;
            const cy = getRowY(note.string);
            const isActive = idx === activeNoteIndex;
            const isNext = idx === nextNoteIndex;
            const notePitch = getNoteName(note.string, note.fret);

            return (
              <g
                key={note.id}
                className="cursor-pointer"
                onClick={() => onSelectNote(idx)}
              >
                {/* Invisible click hit area */}
                <rect
                  x={cx - 14}
                  y={TOP_PADDING - 10}
                  width={28}
                  height={5 * ROW_SPACING + 20}
                  fill="transparent"
                />

                {/* Backdrop mask behind fret digit */}
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 11.5 : 9.5}
                  fill={
                    isActive
                      ? '#f59e0b'
                      : isNext
                        ? 'rgba(56, 189, 248, 0.2)'
                        : '#0d111a'
                  }
                  stroke={
                    isActive
                      ? '#fef3c7'
                      : isNext
                        ? '#38bdf8'
                        : 'transparent'
                  }
                  strokeWidth={isActive ? 1.8 : isNext ? 1.5 : 0}
                  strokeDasharray={isNext && !isActive ? '3 2' : undefined}
                />

                {/* Fret Number */}
                <text
                  x={cx}
                  y={cy + 4}
                  textAnchor="middle"
                  className="font-mono-num"
                  fontSize={isActive ? 12.5 : 11.5}
                  fontWeight={isActive ? 800 : 700}
                  fill={
                    isActive
                      ? '#0f172a'
                      : isNext
                        ? '#7dd3fc'
                        : '#cbd5e1'
                  }
                >
                  {note.fret}
                </text>

                {/* Note Pitch Label underneath bottom string for active or every note subtly */}
                <text
                  x={cx}
                  y={TOP_PADDING + 5 * ROW_SPACING + 21}
                  textAnchor="middle"
                  className="font-mono-num"
                  fontSize={9}
                  fontWeight={isActive ? 700 : 500}
                  fill={isActive ? '#fbbf24' : '#475569'}
                >
                  {notePitch.replace(/\d/, '')}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
