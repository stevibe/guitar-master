# Guitar Master — Interactive Guitar Fretboard Trainer

A lightweight, dark-themed, zero-backend interactive guitar fretboard trainer built with **React**, **TypeScript**, **Tailwind CSS**, **Tone.js**, and **Three.js**. Designed to sit cleanly on a music stand with both crisp **2D SVG** and interactive **3D Player-Holding** fretboard views.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Tone.js](https://img.shields.io/badge/Audio-Tone.js-F59E0B)
![Three.js](https://img.shields.io/badge/3D-Three.js-000000?logo=threedotjs)
![License: MIT](https://img.shields.io/badge/License-MIT-22C55E)

---

## Features

### Interactive 2D & 3D Fretboard (Frets 0–12)
- **2D SVG View**: Rosewood fingerboard, ivory nut, tapered nickel-silver frets, mother-of-pearl inlay markers (frets 3, 5, 7, 9, and double dots at 12), plus clear **Open (`0`)** and **Muted (`✕`)** indicators.
- **3D View (Three.js)**: Inspect the neck from a natural **Player Holding View** angle looking down over the fretboard, or switch to **Headstock Angle** / **Overhead 3D** presets and drag freely to orbit & zoom.
- **Flip View Toggle**: Defaults to 1st string (high `e`, thinnest) on top and 6th string (low `E`, thickest) on bottom, with one-click vertical flip (`1st String Top` ↔ `6th String Top`).
- **Instant Pitch Check**: Click any string at any fret (0–12) in either 2D or 3D to hear the exact guitar pitch with animated string glow and live note readout.
- **Finger / Note Labels**: Switch fretboard dots between left-hand finger numbers (`1–4`) and note names (`C, E, G...`).

### 1. Chord Explorer
- 14 essential beginner chords: `C`, `G`, `D`, `A`, `E`, `Am`, `Em`, `Dm`, `F (Easy)`, `F (Barre)`, `Bm`, `Cmaj7`, `G7`, `D7`.
- Distinct **Root Note** (amber) vs. **Chord Tone** (sky blue) highlighting, barre overlays, recommended fingerings (`1=Index`, `2=Middle`, `3=Ring`, `4=Pinky`), and beginner fingering tips.
- **Arpeggio** and **Strum Chord** audition buttons (strumming applies a realistic **35ms** per-string stagger with synchronized visual highlights).

### 2. Beginner Solo & Melodies
- **Scales & Warm-Ups**:
  - *C Major Scale* (open position)
  - *Am Pentatonic Box 1* (5th position)
  - *Spider Warm-Up (1-2-3-4)* (chromatic drill across strings 6→1)
- **5 Classic Beginner Melodies**:
  - *Ode to Joy* (Beethoven)
  - *Twinkle Twinkle Little Star*
  - *Amazing Grace* (3/4 with pickup)
  - *Greensleeves Intro* (A minor, 3/4)
  - *Easy E Blues Riff*
- **Visual Lookahead & Synchronized TAB**: Active fret glows and scales up while a rotating semi-transparent cyan dashed circle previews the **next note**, paired with an auto-scrolling clickable 6-line **Guitar TAB**.

### 3. Tone.js Audio & Metronome Engine
- Hybrid acoustic guitar engine combining **Tone.js Sampler** (open-source acoustic guitar samples) with an instant, zero-latency **Karplus-Strong physical-modeling pluck synthesizer** fallback so it works offline and without harsh synth tones.
- Crisp synthesized **woodblock metronome** (accented beat 1 + softer off-beats).
- **4-beat Count-In (`1–2–3–4`)** before melody playback begins.
- Transport controls: **Play / Pause / Restart**, **40–140 BPM** slider, **Loop**, **Metronome On/Off**, and **Guitar Audio On/Muted** (practice along with just the metronome and visual guide). Press `Space` to play/pause in Solo mode or strum in Chord mode.

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ and npm

### Install & Run Locally
```bash
npm install
npm run dev
```
Then open `http://localhost:5173/` in your browser.

### Build for Production
```bash
npm run build
npm run preview
```

---

## Project Structure

```text
src/
├── audio/
│   └── guitarEngine.ts       # Tone.js acoustic guitar sampler + Karplus-Strong fallback + woodblock metronome
├── components/
│   ├── FretboardSVG.tsx      # Interactive 2D SVG fretboard (frets 0–12)
│   ├── Fretboard3D.tsx       # Interactive Three.js 3D guitar neck with camera presets & raycasting
│   ├── ChordExplorer.tsx     # Chord library, details, Arpeggio & 35ms Strum controls
│   ├── SoloPracticePanel.tsx # Scale & melody selector + practice tips
│   ├── TabViewer.tsx         # Synchronized clickable 6-line guitar TAB
│   └── TransportBar.tsx      # Play/Pause, 40–140 BPM slider, Loop, Metronome & Audio toggles
├── data/
│   ├── musicTheory.ts        # Standard tuning EADGBE, MIDI/frequency & note helpers
│   ├── chords.ts             # Built-in beginner chord voicings & barre shapes
│   └── solos.ts              # Scales, warm-ups, and 5 beginner melodies
├── hooks/
│   └── useSoloPlayer.ts      # Sample-accurate lookahead scheduler with 4-beat count-in
├── types/
│   └── music.ts              # Shared TypeScript interfaces
└── App.tsx                   # Main application shell & view/mode state
```

---

## Contributing

Contributions are welcome! Want to add more chord voicings, alternate tunings, or beginner riffs/melodies? See [CONTRIBUTING.md](./CONTRIBUTING.md) for quick instructions on extending `src/data/chords.ts` and `src/data/solos.ts`.

---

## Acknowledgments

- [Tone.js](https://tonejs.github.io/) for Web Audio scheduling and synthesis
- [Three.js](https://threejs.org/) for real-time WebGL 3D rendering
- [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) for open-source acoustic guitar samples
- [Lucide Icons](https://lucide.dev/) for crisp UI iconography

## License

MIT © 2026 [Steven Lei](./LICENSE)
