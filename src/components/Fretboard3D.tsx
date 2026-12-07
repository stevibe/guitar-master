import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Camera, Move3d, RotateCcw } from 'lucide-react';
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

interface Fretboard3DProps {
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

type CameraPresetKey = 'player' | 'angled' | 'overhead';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  player: {
    label: 'Player Holding View',
    pos: [6.2, 5.6, 8.1],
    target: [-0.45, -0.15, 0.15],
  },
  angled: {
    label: 'Headstock Angle',
    pos: [-5.8, 5.2, 8.4],
    target: [0.1, -0.1, 0.05],
  },
  overhead: {
    label: 'Overhead 3D',
    pos: [-0.1, 10.2, 4.1],
    target: [-0.1, 0.0, 0.0],
  },
};

const TOTAL_FRETS = 12;
const BOARD_START_X = -6.0;
const BOARD_END_X = 6.0;
const BOARD_WIDTH_Z = 2.24;
const STRING_SPAN_Z = 1.82;
const MARKER_FRETS = [3, 5, 7, 9, 12];

function computeFretWires3D(): number[] {
  const ratio = 0.968;
  const weights: number[] = [];
  let sum = 0;
  for (let i = 0; i < TOTAL_FRETS; i++) {
    const w = Math.pow(ratio, i);
    weights.push(w);
    sum += w;
  }
  const span = BOARD_END_X - BOARD_START_X;
  const wires: number[] = [BOARD_START_X];
  let acc = BOARD_START_X;
  for (let i = 0; i < TOTAL_FRETS; i++) {
    acc += (weights[i] / sum) * span;
    wires.push(acc);
  }
  return wires;
}

const FRET_WIRES_3D = computeFretWires3D();

function getFretCenterX3D(fret: number): number {
  if (fret === 0) return BOARD_START_X - 0.56;
  return (FRET_WIRES_3D[fret - 1] + FRET_WIRES_3D[fret]) / 2;
}

function getFretWidth3D(fret: number): number {
  if (fret === 0) return 0.72;
  return FRET_WIRES_3D[fret] - FRET_WIRES_3D[fret - 1];
}

function getStringZ3D(string: StringNumber, perspective: FretboardPerspective): number {
  const ordered =
    perspective === 'high-top' ? ALL_STRINGS_HIGH_TO_LOW : ALL_STRINGS_LOW_TO_HIGH;
  const rowIdx = ordered.indexOf(string); // 0 = top (-Z), 5 = bottom (+Z)
  return -STRING_SPAN_Z / 2 + (rowIdx / 5) * STRING_SPAN_Z;
}

const STRING_RADII: Record<StringNumber, number> = {
  1: 0.013,
  2: 0.017,
  3: 0.022,
  4: 0.028,
  5: 0.035,
  6: 0.043,
};

/** Procedural rosewood grain texture */
function createRosewoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#2a1f1b');
  grad.addColorStop(0.45, '#201714');
  grad.addColorStop(0.8, '#261b17');
  grad.addColorStop(1, '#1a1210');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle horizontal wood grain streaks
  for (let i = 0; i < 110; i++) {
    const y = Math.random() * 256;
    const h = 0.8 + Math.random() * 2.5;
    ctx.fillStyle =
      i % 2 === 0
        ? `rgba(74, 52, 41, ${0.07 + Math.random() * 0.12})`
        : `rgba(12, 8, 6, ${0.12 + Math.random() * 0.18})`;
    ctx.fillRect(0, y, 512, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Procedural warm acoustic spruce soundboard texture */
function createSpruceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#9a6838');
  grad.addColorStop(0.5, '#7c4f26');
  grad.addColorStop(1, '#583518');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 70; i++) {
    const y = (i / 70) * 256;
    ctx.fillStyle = `rgba(45, 24, 10, ${0.08 + (i % 3) * 0.04})`;
    ctx.fillRect(0, y, 256, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp circular badge texture for fret markers (finger numbers, note names, O, X) */
function createBadgeTexture(opts: {
  text: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  dashed?: boolean;
  ringOnly?: boolean;
}): THREE.CanvasTexture {
  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;

  ctx.clearRect(0, 0, size, size);

  if (!opts.ringOnly) {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = opts.bgColor;
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = opts.bgColor;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  if (opts.dashed) {
    ctx.setLineDash([16, 10]);
  }
  ctx.strokeStyle = opts.borderColor;
  ctx.lineWidth = opts.ringOnly ? 11 : 8;
  ctx.stroke();
  ctx.setLineDash([]);

  if (opts.text) {
    ctx.fillStyle = opts.textColor;
    const fontSize = opts.text.length >= 2 ? 56 : 72;
    ctx.font = `800 ${fontSize}px "JetBrains Mono", Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.text, cx, cy + 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Crisp flat text label texture for fret numbers & string letters */
function createLabelTexture(text: string, color: string, bold = false): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 64);
  ctx.fillStyle = color;
  ctx.font = `${bold ? '800' : '600'} 34px "JetBrains Mono", Inter, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 64, 34);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Fretboard3D: React.FC<Fretboard3DProps> = ({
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
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetKey>('player');
  const [hoveredInfo, setHoveredInfo] = useState<{
    string: StringNumber;
    fret: number;
    noteName: string;
  } | null>(null);

  // Refs bridging React state into the Three.js scene without recreating WebGL context
  const onFretClickRef = useRef(onFretClick);
  onFretClickRef.current = onFretClick;

  const perspectiveRef = useRef(perspective);
  perspectiveRef.current = perspective;

  const sceneObjectsRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    stringMeshes: Map<StringNumber, THREE.Mesh>;
    stringLabelGroup: THREE.Group;
    overlayGroup: THREE.Group;
    hitPlaneGroup: THREE.Group;
    hoverRing: THREE.Mesh;
    dashedNextMesh: THREE.Mesh | null;
    activeOrbMesh: THREE.Mesh | null;
    pulseRings: Array<{ mesh: THREE.Mesh; born: number }>;
    stringPluckTimes: Map<StringNumber, number>;
    cameraGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null;
    textureCache: Map<string, THREE.CanvasTexture>;
  } | null>(null);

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

  // 1. Initialize Three.js Scene, Lights, Static Guitar Geometry, OrbitControls & Raycaster
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 360;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 80);
    const initial = CAMERA_PRESETS.player;
    camera.position.set(...initial.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initial.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.2;
    controls.maxDistance = 16.5;
    controls.maxPolarAngle = Math.PI * 0.48; // Prevent going underneath the neck
    controls.minPolarAngle = 0.12;
    controls.update();

    // Studio Lighting (warm key + cool rim + soft ambient)
    const ambient = new THREE.AmbientLight(0xdbeafe, 0.72);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(4, 11, 7);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.95);
    rimLight.position.set(-8, 6, -6);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 1.4, 22);
    warmFill.position.set(5, 3, 2);
    scene.add(warmFill);

    // === Static Guitar Neck, Body Hint, Headstock, Frets, Inlays ===
    const guitarGroup = new THREE.Group();
    scene.add(guitarGroup);

    const rosewoodTex = createRosewoodTexture();
    const spruceTex = createSpruceTexture();

    // Rosewood Fingerboard Top Slab
    const boardLen = BOARD_END_X - BOARD_START_X + 0.35;
    const fretboardGeo = new THREE.BoxGeometry(boardLen, 0.14, BOARD_WIDTH_Z);
    const fretboardMat = new THREE.MeshStandardMaterial({
      map: rosewoodTex,
      roughness: 0.52,
      metalness: 0.06,
    });
    const fretboardMesh = new THREE.Mesh(fretboardGeo, fretboardMat);
    fretboardMesh.position.set(0.15, -0.07, 0);
    guitarGroup.add(fretboardMesh);

    // Rounded Mahogany Neck Back underneath fingerboard
    const neckBackGeo = new THREE.CylinderGeometry(
      BOARD_WIDTH_Z * 0.48,
      BOARD_WIDTH_Z * 0.51,
      boardLen + 0.25,
      20,
      1,
      false,
      0,
      Math.PI,
    );
    neckBackGeo.rotateZ(Math.PI / 2);
    neckBackGeo.rotateX(Math.PI);
    neckBackGeo.scale(1, 0.44, 1);
    const neckBackMat = new THREE.MeshStandardMaterial({
      color: 0x3b2114,
      roughness: 0.45,
      metalness: 0.05,
    });
    const neckBackMesh = new THREE.Mesh(neckBackGeo, neckBackMat);
    neckBackMesh.position.set(0.1, -0.14, 0);
    guitarGroup.add(neckBackMesh);

    // Cream Neck Binding along top & bottom edges
    const bindingMat = new THREE.MeshStandardMaterial({
      color: 0xe7dcc6,
      roughness: 0.4,
      metalness: 0.05,
    });
    const bindingGeo = new THREE.BoxGeometry(boardLen, 0.145, 0.055);
    const topBinding = new THREE.Mesh(bindingGeo, bindingMat);
    topBinding.position.set(0.15, -0.07, -BOARD_WIDTH_Z / 2 - 0.015);
    guitarGroup.add(topBinding);

    const bottomBinding = new THREE.Mesh(bindingGeo, bindingMat);
    bottomBinding.position.set(0.15, -0.07, BOARD_WIDTH_Z / 2 + 0.015);
    guitarGroup.add(bottomBinding);

    // Ivory Nut (at Fret 0)
    const nutGeo = new THREE.BoxGeometry(0.16, 0.13, BOARD_WIDTH_Z + 0.06);
    const nutMat = new THREE.MeshStandardMaterial({
      color: 0xf6efe2,
      roughness: 0.32,
      metalness: 0.05,
    });
    const nutMesh = new THREE.Mesh(nutGeo, nutMat);
    nutMesh.position.set(BOARD_START_X - 0.08, 0.025, 0);
    guitarGroup.add(nutMesh);

    // Headstock Silhouette + 6 Chrome Tuning Pegs (left of nut)
    const headstockGroup = new THREE.Group();
    headstockGroup.position.set(BOARD_START_X - 0.16, -0.04, 0);
    headstockGroup.rotation.z = 0.19; // Classic ~11 deg angled headstock!

    const headGeo = new THREE.BoxGeometry(2.55, 0.16, 2.48);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0x161211,
      roughness: 0.38,
      metalness: 0.12,
    });
    const headMesh = new THREE.Mesh(headGeo, headMat);
    headMesh.position.set(-1.26, -0.04, 0);
    headstockGroup.add(headMesh);

    const pegMetalMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ea,
      roughness: 0.22,
      metalness: 0.88,
    });
    const pegPostGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.26, 12);
    const pegKnobGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.07, 14);
    pegKnobGeo.rotateX(Math.PI / 2);

    for (let i = 0; i < 3; i++) {
      const px = -0.65 - i * 0.65;
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(pegPostGeo, pegMetalMat);
        post.position.set(px, 0.11, side * 0.84);
        headstockGroup.add(post);

        const knob = new THREE.Mesh(pegKnobGeo, pegMetalMat);
        knob.position.set(px, -0.02, side * 1.42);
        headstockGroup.add(knob);
      }
    }
    guitarGroup.add(headstockGroup);

    // Warm Acoustic Spruce Body & Soundhole Hint (right of fret 12)
    const bodyGroup = new THREE.Group();
    bodyGroup.position.set(BOARD_END_X + 0.3, -0.22, 0);

    const bodyShapeGeo = new THREE.CylinderGeometry(3.8, 3.8, 0.45, 36, 1, false, -Math.PI * 0.65, Math.PI * 1.3);
    bodyShapeGeo.scale(1.15, 1, 1.05);
    const bodyMat = new THREE.MeshStandardMaterial({
      map: spruceTex,
      roughness: 0.38,
      metalness: 0.04,
    });
    const bodyMesh = new THREE.Mesh(bodyShapeGeo, bodyMat);
    bodyMesh.position.set(2.8, -0.1, 0);
    bodyGroup.add(bodyMesh);

    // Soundhole dark void + golden wood rosette ring
    const soundholeGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.04, 32);
    const soundholeMat = new THREE.MeshBasicMaterial({ color: 0x090707 });
    const soundhole = new THREE.Mesh(soundholeGeo, soundholeMat);
    soundhole.position.set(1.65, 0.13, 0);
    bodyGroup.add(soundhole);

    const rosetteGeo = new THREE.RingGeometry(1.18, 1.34, 40);
    rosetteGeo.rotateX(-Math.PI / 2);
    const rosetteMat = new THREE.MeshStandardMaterial({
      color: 0xd9a76a,
      roughness: 0.35,
      metalness: 0.25,
    });
    const rosette = new THREE.Mesh(rosetteGeo, rosetteMat);
    rosette.position.set(1.65, 0.155, 0);
    bodyGroup.add(rosette);
    guitarGroup.add(bodyGroup);

    // 12 Metallic Nickel-Silver Fret Wires
    const fretWireGeo = new THREE.CylinderGeometry(0.028, 0.028, BOARD_WIDTH_Z + 0.02, 10);
    fretWireGeo.rotateX(Math.PI / 2);
    const fretWireMat = new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      roughness: 0.22,
      metalness: 0.88,
    });
    for (let f = 1; f <= TOTAL_FRETS; f++) {
      const wire = new THREE.Mesh(fretWireGeo, fretWireMat);
      wire.position.set(FRET_WIRES_3D[f], 0.016, 0);
      guitarGroup.add(wire);
    }

    // Mother-of-Pearl Inlay Dots (3, 5, 7, 9, 12) + Real Side Neck Dots on top binding!
    const pearlMat = new THREE.MeshStandardMaterial({
      color: 0xe8edf5,
      emissive: 0x334155,
      emissiveIntensity: 0.25,
      roughness: 0.18,
      metalness: 0.35,
    });
    const inlayGeo = new THREE.CylinderGeometry(0.115, 0.115, 0.008, 20);
    const sideDotGeo = new THREE.SphereGeometry(0.032, 10, 10);

    for (const fret of MARKER_FRETS) {
      const cx = getFretCenterX3D(fret);
      if (fret === 12) {
        for (const zOff of [-0.52, 0.52]) {
          const dot = new THREE.Mesh(inlayGeo, pearlMat);
          dot.position.set(cx, 0.002, zOff);
          guitarGroup.add(dot);
        }
        // Double side dots on neck edge
        for (const xOff of [-0.09, 0.09]) {
          const sDot = new THREE.Mesh(sideDotGeo, pearlMat);
          sDot.position.set(cx + xOff, -0.04, -BOARD_WIDTH_Z / 2 - 0.04);
          guitarGroup.add(sDot);
        }
      } else {
        const dot = new THREE.Mesh(inlayGeo, pearlMat);
        dot.position.set(cx, 0.002, 0);
        guitarGroup.add(dot);

        const sDot = new THREE.Mesh(sideDotGeo, pearlMat);
        sDot.position.set(cx, -0.04, -BOARD_WIDTH_Z / 2 - 0.04);
        guitarGroup.add(sDot);
      }
    }

    // Fret Numbers along lower edge (+Z)
    const fretLabelGeo = new THREE.PlaneGeometry(0.68, 0.34);
    for (let fret = 0; fret <= TOTAL_FRETS; fret++) {
      const isLandmark = MARKER_FRETS.includes(fret);
      const tex = createLabelTexture(
        fret === 0 ? '0' : String(fret),
        isLandmark ? '#fbbf24' : '#94a3b8',
        isLandmark,
      );
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const plane = new THREE.Mesh(fretLabelGeo, mat);
      plane.rotation.x = -Math.PI / 2;
      plane.position.set(getFretCenterX3D(fret), 0.02, BOARD_WIDTH_Z / 2 + 0.34);
      guitarGroup.add(plane);
    }

    // 6 Guitar Strings (positioned dynamically by perspective)
    const stringMeshes = new Map<StringNumber, THREE.Mesh>();
    const stringLen = BOARD_END_X - BOARD_START_X + 2.8;
    for (let s = 1 as StringNumber; s <= 6; s = (s + 1) as StringNumber) {
      const isBass = s >= 4;
      const geo = new THREE.CylinderGeometry(STRING_RADII[s], STRING_RADII[s], stringLen, 10);
      geo.rotateZ(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({
        color: isBass ? 0xd9a873 : 0xe2e8f0,
        roughness: isBass ? 0.34 : 0.18,
        metalness: 0.88,
        emissive: 0x000000,
        emissiveIntensity: 0,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(0.85, 0.095, getStringZ3D(s, perspectiveRef.current));
      guitarGroup.add(mesh);
      stringMeshes.set(s, mesh);
    }

    // Dynamic Groups
    const stringLabelGroup = new THREE.Group();
    guitarGroup.add(stringLabelGroup);

    const overlayGroup = new THREE.Group();
    guitarGroup.add(overlayGroup);

    const hitPlaneGroup = new THREE.Group();
    guitarGroup.add(hitPlaneGroup);

    // Hover highlight ring
    const hoverGeo = new THREE.RingGeometry(0.15, 0.21, 24);
    hoverGeo.rotateX(-Math.PI / 2);
    const hoverMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const hoverRing = new THREE.Mesh(hoverGeo, hoverMat);
    hoverRing.visible = false;
    hoverRing.position.y = 0.04;
    guitarGroup.add(hoverRing);

    const textureCache = new Map<string, THREE.CanvasTexture>();
    const pulseRings: Array<{ mesh: THREE.Mesh; born: number }> = [];
    const stringPluckTimes = new Map<StringNumber, number>();

    sceneObjectsRef.current = {
      scene,
      camera,
      controls,
      stringMeshes,
      stringLabelGroup,
      overlayGroup,
      hitPlaneGroup,
      hoverRing,
      dashedNextMesh: null,
      activeOrbMesh: null,
      pulseRings,
      stringPluckTimes,
      cameraGoal: null,
      textureCache,
    };

    // Cancel smooth camera transition if user manually drags OrbitControls
    const onControlStart = () => {
      if (sceneObjectsRef.current) {
        sceneObjectsRef.current.cameraGoal = null;
      }
    };
    controls.addEventListener('start', onControlStart);

    // Raycaster for interactive clicking & hovering any fret in 3D
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const getHitCell = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(hitPlaneGroup.children, false);
      if (hits.length === 0) return null;
      const data = hits[0].object.userData as { string: StringNumber; fret: number };
      return data;
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const cell = getHitCell(e.clientX, e.clientY);
      if (cell) {
        renderer.domElement.style.cursor = 'pointer';
        hoverRing.visible = true;
        hoverRing.position.set(
          getFretCenterX3D(cell.fret),
          0.045,
          getStringZ3D(cell.string, perspectiveRef.current),
        );
        setHoveredInfo({
          string: cell.string,
          fret: cell.fret,
          noteName: getNoteName(cell.string, cell.fret),
        });
      } else {
        renderer.domElement.style.cursor = 'grab';
        hoverRing.visible = false;
        setHoveredInfo(null);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return; // Ignore orbit drags
      const cell = getHitCell(e.clientX, e.clientY);
      if (cell) {
        onFretClickRef.current(cell.string, cell.fret);
      }
    };

    const onPointerLeave = () => {
      hoverRing.visible = false;
      setHoveredInfo(null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);

    // ResizeObserver for clean responsive sizing
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(300, entry.contentRect.width);
      const h = Math.max(260, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    // Animation Loop
    let rafId = 0;
    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const now = performance.now();
      const obj = sceneObjectsRef.current;

      if (obj) {
        // Smooth camera preset transition
        if (obj.cameraGoal) {
          camera.position.lerp(obj.cameraGoal.pos, 0.1);
          controls.target.lerp(obj.cameraGoal.target, 0.1);
          if (
            camera.position.distanceTo(obj.cameraGoal.pos) < 0.03 &&
            controls.target.distanceTo(obj.cameraGoal.target) < 0.03
          ) {
            obj.cameraGoal = null;
          }
        }

        // Spin dashed "next note" ring gently
        if (obj.dashedNextMesh) {
          obj.dashedNextMesh.rotation.z = -(now * 0.0018);
        }

        // Gentle breathing glow on active solo orb
        if (obj.activeOrbMesh) {
          const pulse = 1 + Math.sin(now * 0.01) * 0.08;
          obj.activeOrbMesh.scale.set(pulse, pulse, pulse);
        }

        // Animate string vibration & warm emissive glow on recent plucks
        obj.stringMeshes.forEach((mesh, s) => {
          const pluckTs = obj.stringPluckTimes.get(s);
          const baseZ = getStringZ3D(s, perspectiveRef.current);
          const mat = mesh.material as THREE.MeshStandardMaterial;

          if (pluckTs && now - pluckTs < 520) {
            const elapsed = (now - pluckTs) / 520;
            const decay = 1 - elapsed;
            mesh.position.z = baseZ + Math.sin(now * 0.095) * 0.022 * decay;
            mat.emissive.setHex(0xf59e0b);
            mat.emissiveIntensity = decay * 1.4;
          } else {
            mesh.position.z = baseZ;
            mat.emissiveIntensity = 0;
          }
        });

        // Animate expanding pluck shockwave rings
        for (let i = obj.pulseRings.length - 1; i >= 0; i--) {
          const item = obj.pulseRings[i];
          const t = (now - item.born) / 560;
          if (t >= 1) {
            obj.scene.remove(item.mesh);
            item.mesh.geometry.dispose();
            (item.mesh.material as THREE.Material).dispose();
            obj.pulseRings.splice(i, 1);
          } else {
            const scale = 1 + t * 1.9;
            item.mesh.scale.set(scale, scale, 1);
            (item.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      textureCache.forEach((tex) => tex.dispose());
      rosewoodTex.dispose();
      spruceTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneObjectsRef.current = null;
    };
  }, []);

  // 2. Update Strings, String Labels & Clickable Hit Planes whenever perspective changes
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj) return;

    // Reposition strings
    obj.stringMeshes.forEach((mesh, s) => {
      mesh.position.z = getStringZ3D(s, perspective);
    });

    // Rebuild string letter labels on left side near nut
    while (obj.stringLabelGroup.children.length > 0) {
      const child = obj.stringLabelGroup.children[0] as THREE.Mesh;
      obj.stringLabelGroup.remove(child);
      child.geometry.dispose();
      const mat = child.material as THREE.MeshBasicMaterial;
      mat.map?.dispose();
      mat.dispose();
    }

    const labelGeo = new THREE.PlaneGeometry(0.46, 0.24);
    for (let s = 1 as StringNumber; s <= 6; s = (s + 1) as StringNumber) {
      const tex = createLabelTexture(STRING_LABELS[s].letter, '#cbd5e1', true);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(labelGeo.clone(), mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(BOARD_START_X - 1.1, 0.05, getStringZ3D(s, perspective));
      obj.stringLabelGroup.add(mesh);
    }

    // Rebuild raycastable hit planes (6 strings x 13 frets)
    while (obj.hitPlaneGroup.children.length > 0) {
      const child = obj.hitPlaneGroup.children[0] as THREE.Mesh;
      obj.hitPlaneGroup.remove(child);
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }

    const rowHeight = STRING_SPAN_Z / 5;
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let s = 1 as StringNumber; s <= 6; s = (s + 1) as StringNumber) {
      const z = getStringZ3D(s, perspective);
      for (let fret = 0; fret <= TOTAL_FRETS; fret++) {
        const w = getFretWidth3D(fret);
        const geo = new THREE.PlaneGeometry(w * 0.96, rowHeight * 0.92);
        geo.rotateX(-Math.PI / 2);
        const hitMesh = new THREE.Mesh(geo, hitMat.clone());
        hitMesh.position.set(getFretCenterX3D(fret), 0.12, z);
        hitMesh.userData = { string: s, fret };
        obj.hitPlaneGroup.add(hitMesh);
      }
    }
  }, [perspective]);

  // 3. Rebuild Chord / Solo 3D Overlays whenever musical state changes
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj) return;

    // Clear previous overlay meshes
    while (obj.overlayGroup.children.length > 0) {
      const child = obj.overlayGroup.children[0] as THREE.Mesh;
      obj.overlayGroup.remove(child);
      child.geometry?.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material?.dispose();
      }
    }
    obj.dashedNextMesh = null;
    obj.activeOrbMesh = null;

    const getCachedBadge = (
      key: string,
      opts: Parameters<typeof createBadgeTexture>[0],
    ) => {
      let tex = obj.textureCache.get(key);
      if (!tex) {
        tex = createBadgeTexture(opts);
        obj.textureCache.set(key, tex);
      }
      return tex;
    };

    const addMarkerDisc = (
      string: StringNumber,
      fret: number,
      tex: THREE.CanvasTexture,
      radius = 0.21,
      yPos = 0.15,
      glowColor?: number,
    ) => {
      const x = getFretCenterX3D(fret);
      const z = getStringZ3D(string, perspective);

      // Subtle 3D cylindrical base puck for tactile depth
      if (glowColor !== undefined) {
        const puckGeo = new THREE.CylinderGeometry(radius * 0.96, radius * 1.02, 0.055, 24);
        const puckMat = new THREE.MeshStandardMaterial({
          color: glowColor,
          emissive: glowColor,
          emissiveIntensity: 0.45,
          roughness: 0.28,
          metalness: 0.2,
        });
        const puck = new THREE.Mesh(puckGeo, puckMat);
        puck.position.set(x, yPos - 0.032, z);
        obj.overlayGroup.add(puck);
      }

      const capGeo = new THREE.CircleGeometry(radius, 28);
      capGeo.rotateX(-Math.PI / 2);
      const capMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        depthWrite: false,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(x, yPos + 0.004, z);
      obj.overlayGroup.add(cap);
      return cap;
    };

    if (mode === 'chords') {
      // Barre Pills
      selectedChord.barres?.forEach((barre) => {
        const x = getFretCenterX3D(barre.fret);
        const z1 = getStringZ3D(barre.fromString, perspective);
        const z2 = getStringZ3D(barre.toString, perspective);
        const midZ = (z1 + z2) / 2;
        const lenZ = Math.abs(z2 - z1) + 0.32;

        const barreGeo = new THREE.BoxGeometry(0.32, 0.055, lenZ);
        const barreMat = new THREE.MeshStandardMaterial({
          color: 0x38bdf8,
          emissive: 0x0284c7,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.48,
          roughness: 0.25,
        });
        const barreMesh = new THREE.Mesh(barreGeo, barreMat);
        barreMesh.position.set(x, 0.118, midZ);
        obj.overlayGroup.add(barreMesh);
      });

      // Open (0), Muted (X), Fretted Dots
      for (let s = 1 as StringNumber; s <= 6; s = (s + 1) as StringNumber) {
        const fretVal = selectedChord.frets[s];
        if (fretVal === null) {
          const tex = getCachedBadge('mute-x', {
            text: '✕',
            bgColor: 'rgba(244, 63, 94, 0.22)',
            borderColor: '#fb7185',
            textColor: '#fda4af',
            ringOnly: true,
          });
          addMarkerDisc(s, 0, tex, 0.17, 0.14);
          continue;
        }

        const isRoot = isRootNote(s, fretVal, selectedChord.rootPitchClass);

        if (fretVal === 0) {
          const label = showNoteNames ? getPitchClass(s, 0) : '0';
          const tex = getCachedBadge(`open-${isRoot}-${label}`, {
            text: label,
            bgColor: isRoot ? 'rgba(245, 158, 11, 0.26)' : 'rgba(56, 189, 248, 0.2)',
            borderColor: isRoot ? '#fbbf24' : '#38bdf8',
            textColor: isRoot ? '#fde68a' : '#bae6fd',
            ringOnly: true,
          });
          addMarkerDisc(s, 0, tex, 0.175, 0.14);
          continue;
        }

        const finger = selectedChord.fingers[s];
        const label = showNoteNames
          ? getPitchClass(s, fretVal)
          : finger
            ? String(finger)
            : '●';
        const tex = getCachedBadge(`chord-${isRoot}-${label}`, {
          text: label,
          bgColor: isRoot ? '#f59e0b' : '#0ea5e9',
          borderColor: isRoot ? '#fef3c7' : '#e0f2fe',
          textColor: isRoot ? '#0f172a' : '#f8fafc',
        });
        addMarkerDisc(s, fretVal, tex, 0.225, 0.16, isRoot ? 0xd97706 : 0x0284c7);
      }
    } else {
      // === SOLO & MELODIES MODE ===
      // Ghost dots for scale/melody box positions
      for (const pos of soloGhostPositions) {
        const isAct =
          activeSoloNote?.string === pos.string && activeSoloNote?.fret === pos.fret;
        const isNxt =
          nextSoloNote?.string === pos.string && nextSoloNote?.fret === pos.fret;
        if (isAct || isNxt) continue;

        const ghostGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.02, 16);
        const ghostMat = new THREE.MeshBasicMaterial({
          color: 0x94a3b8,
          transparent: true,
          opacity: 0.28,
        });
        const ghost = new THREE.Mesh(ghostGeo, ghostMat);
        ghost.position.set(
          getFretCenterX3D(pos.fret),
          0.035,
          getStringZ3D(pos.string, perspective),
        );
        obj.overlayGroup.add(ghost);
      }

      const isSameSpot =
        activeSoloNote &&
        nextSoloNote &&
        activeSoloNote.string === nextSoloNote.string &&
        activeSoloNote.fret === nextSoloNote.fret;

      // Next upcoming note: semi-transparent cyan dashed rotating circle
      if (nextSoloNote && !isSameSpot) {
        const nextLabel = showNoteNames
          ? getPitchClass(nextSoloNote.string, nextSoloNote.fret)
          : nextSoloNote.fret === 0
            ? '0'
            : nextSoloNote.finger
              ? String(nextSoloNote.finger)
              : String(nextSoloNote.fret);

        const dashedRingTex = getCachedBadge('next-dashed-ring', {
          text: '',
          bgColor: 'rgba(56, 189, 248, 0.18)',
          borderColor: '#38bdf8',
          textColor: '#7dd3fc',
          dashed: true,
          ringOnly: true,
        });
        const ringCap = addMarkerDisc(
          nextSoloNote.string,
          nextSoloNote.fret,
          dashedRingTex,
          0.23,
          0.145,
        );
        obj.dashedNextMesh = ringCap;

        const labelTex = getCachedBadge(`next-label-${nextLabel}`, {
          text: nextLabel,
          bgColor: 'rgba(0,0,0,0)',
          borderColor: 'rgba(0,0,0,0)',
          textColor: '#7dd3fc',
          ringOnly: true,
        });
        addMarkerDisc(nextSoloNote.string, nextSoloNote.fret, labelTex, 0.18, 0.155);
      }

      // Active playing note: large luminous golden orb + glow
      if (activeSoloNote) {
        const activeLabel = showNoteNames
          ? getPitchClass(activeSoloNote.string, activeSoloNote.fret)
          : activeSoloNote.fret === 0
            ? '0'
            : activeSoloNote.finger
              ? String(activeSoloNote.finger)
              : String(activeSoloNote.fret);

        const activeTex = getCachedBadge(`solo-active-${activeLabel}`, {
          text: activeLabel,
          bgColor: '#f59e0b',
          borderColor: '#fef9c3',
          textColor: '#0f172a',
        });
        const orbCap = addMarkerDisc(
          activeSoloNote.string,
          activeSoloNote.fret,
          activeTex,
          0.25,
          0.175,
          0xf59e0b,
        );
        obj.activeOrbMesh = orbCap;

        if (isSameSpot) {
          const outerDashTex = getCachedBadge('next-dashed-ring', {
            text: '',
            bgColor: 'rgba(56, 189, 248, 0.14)',
            borderColor: '#38bdf8',
            textColor: '#7dd3fc',
            dashed: true,
            ringOnly: true,
          });
          const outerRing = addMarkerDisc(
            activeSoloNote.string,
            activeSoloNote.fret,
            outerDashTex,
            0.31,
            0.14,
          );
          obj.dashedNextMesh = outerRing;
        }
      }
    }
  }, [
    mode,
    perspective,
    selectedChord,
    soloGhostPositions,
    activeSoloNote,
    nextSoloNote,
    showNoteNames,
  ]);

  // 4. Trigger 3D string vibration & shockwave ring on plucks or active solo notes
  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj) return;

    const spawnPulse = (string: StringNumber, fret: number) => {
      obj.stringPluckTimes.set(string, performance.now());
      const ringGeo = new THREE.RingGeometry(0.16, 0.23, 28);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, ringMat);
      mesh.position.set(
        getFretCenterX3D(fret),
        0.16,
        getStringZ3D(string, perspectiveRef.current),
      );
      obj.scene.add(mesh);
      obj.pulseRings.push({ mesh, born: performance.now() });
    };

    const latest = recentPlucks[recentPlucks.length - 1];
    if (latest) {
      spawnPulse(latest.string, latest.fret);
    }
  }, [recentPlucks]);

  useEffect(() => {
    const obj = sceneObjectsRef.current;
    if (!obj || mode !== 'solo' || !activeSoloNote) return;

    obj.stringPluckTimes.set(activeSoloNote.string, performance.now());
    const ringGeo = new THREE.RingGeometry(0.2, 0.27, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeo, ringMat);
    mesh.position.set(
      getFretCenterX3D(activeSoloNote.fret),
      0.165,
      getStringZ3D(activeSoloNote.string, perspectiveRef.current),
    );
    obj.scene.add(mesh);
    obj.pulseRings.push({ mesh, born: performance.now() });
  }, [mode, activeSoloNote]);

  const applyCameraPreset = (preset: CameraPresetKey) => {
    setActivePreset(preset);
    const obj = sceneObjectsRef.current;
    if (!obj) return;
    const cfg = CAMERA_PRESETS[preset];
    obj.cameraGoal = {
      pos: new THREE.Vector3(...cfg.pos),
      target: new THREE.Vector3(...cfg.target),
    };
  };

  return (
    <div className="relative w-full select-none overflow-hidden rounded-xl border border-slate-800/80 bg-[radial-gradient(ellipse_at_50%_30%,#1a2233_0%,#0b0f18_78%)]">
      {/* Top-Left 3D Camera Angle Presets */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-950/80 p-1 backdrop-blur-md">
        <span className="flex items-center gap-1 px-2 text-[11px] font-semibold text-slate-400">
          <Camera className="h-3.5 w-3.5 text-amber-400" />
          Angle
        </span>
        {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => applyCameraPreset(key)}
            className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
              activePreset === key
                ? 'bg-amber-500/20 text-amber-300 shadow-sm'
                : 'text-slate-300 hover:bg-slate-800 hover:text-white'
            }`}
          >
            {CAMERA_PRESETS[key].label}
          </button>
        ))}
        <button
          type="button"
          onClick={() => applyCameraPreset(activePreset)}
          title="Reset camera angle"
          className="flex h-6 w-6 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>

      {/* Top-Right Count-In Pill (Solo Mode) */}
      {countInBeat !== null && (
        <div className="pointer-events-none absolute top-3 right-3 z-20 flex items-center gap-2.5 rounded-full border border-amber-400/40 bg-slate-950/90 px-4 py-1.5 shadow-[0_0_24px_rgba(245,158,11,0.3)] backdrop-blur-md">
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

      {/* Bottom-Left Interactive Hover Readout / Orbit Hint */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex items-center gap-2 rounded-lg border border-slate-800/80 bg-slate-950/75 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur-md">
        {hoveredInfo ? (
          <>
            <span className="text-slate-400">
              String {hoveredInfo.string} ·{' '}
              {hoveredInfo.fret === 0 ? 'Open' : `Fret ${hoveredInfo.fret}`}
            </span>
            <span className="font-mono-num font-bold text-amber-300">
              {hoveredInfo.noteName}
            </span>
          </>
        ) : (
          <span className="flex items-center gap-1.5 text-slate-400">
            <Move3d className="h-3.5 w-3.5 text-sky-400" />
            Drag to orbit · Scroll to zoom · Click any string/fret to play
          </span>
        )}
      </div>

      {/* Three.js WebGL Mount Container */}
      <div
        ref={mountRef}
        className="h-[310px] w-full sm:h-[360px]"
        aria-label="3D Interactive Guitar Fretboard"
      />
    </div>
  );
};
