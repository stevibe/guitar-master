# Contributing to Guitar Master

Thanks for your interest in contributing! Whether you want to add new chords, melodies, scales, or UI/3D improvements, pull requests are very welcome.

## Local Development

```bash
npm install
npm run dev
```

Before opening a pull request, make sure TypeScript checks and the production build pass cleanly:

```bash
npm run typecheck
npm run build
```

## Adding a New Chord

Chords live in `src/data/chords.ts`. Each entry uses standard string numbering (`1` = High `e`, `6` = Low `E`):

- `null` = Muted string (`✕`)
- `0` = Open string (`0`)
- `1..12` = Fretted note

Optional `barres` entries render both the 2D translucent barre pill and the 3D barre indicator automatically.

## Adding a New Scale or Melody

Solo exercises and melodies live in `src/data/solos.ts` using the `buildSequence()` helper:

```ts
const myMelody = buildSequence('my-melody', [
  { s: 1, f: 0, d: 1 },            // String 1, Open, 1 beat
  { s: 1, f: 3, d: 1, finger: 3 }, // String 1, Fret 3, 1 beat, Ring finger
]);
```

Make sure `totalBeats` aligns cleanly with `timeSignature` (`3` or `4`) so looping stays seamless.

## Pull Requests

1. Fork the repository and create a feature branch (`git checkout -b feat/my-improvement`).
2. Keep changes focused and well-typed.
3. Describe what you added or fixed in your PR summary.
