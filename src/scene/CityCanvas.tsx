'use client';

import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { CityStreet } from './CityStreet';
import { EnvironmentSetup } from './EnvironmentSetup';
import {
  PlayerCharacter,
  type CharacterAnimationMode,
  type CharacterCalibrationInfo,
} from './PlayerCharacter';

export type CameraInspectionMode = 'overview' | 'closeup';

export interface RendererStatsSnapshot {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  rendererLabel: string;
  avgFps: number | null;
  avgFrameTimeMs: number | null;
  p95FrameTimeMs: number | null;
  sampleCount: number;
}

interface CityCanvasProps {
  animationMode: CharacterAnimationMode;
  cameraMode: CameraInspectionMode;
  isProfileOpen: boolean;
  onLoadingChange?: (loading: boolean, progress: number) => void;
  onStatsUpdate?: (stats: RendererStatsSnapshot) => void;
  onCharacterCalibrated?: (info: CharacterCalibrationInfo) => void;
  onRenderError?: (message: string) => void;
}

const OVERVIEW_CAMERA_POS: readonly [number, number, number] = [22, 16, 26];
const OVERVIEW_CAMERA_TARGET: readonly [number, number, number] = [0, 2, -2];
const CLOSEUP_CAMERA_POS: readonly [number, number, number] = [2.1, 1.65, 9.1];
const CLOSEUP_CAMERA_TARGET: readonly [number, number, number] = [0, 1.0, 5.8];

const WARMUP_FRAMES = 24;
const REPORT_INTERVAL_MS = 500;
const MAX_FRAME_SAMPLES = 1500;

function StaticOverviewCamera({ cameraMode }: { cameraMode: CameraInspectionMode }) {
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    const pos =
      cameraMode === 'closeup' ? CLOSEUP_CAMERA_POS : OVERVIEW_CAMERA_POS;
    const target =
      cameraMode === 'closeup' ? CLOSEUP_CAMERA_TARGET : OVERVIEW_CAMERA_TARGET;

    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, cameraMode, invalidate]);

  return null;
}

function StatsReporter({
  animationMode,
  isPaused,
  onStatsUpdate,
}: {
  animationMode: CharacterAnimationMode;
  isPaused: boolean;
  onStatsUpdate?: (stats: RendererStatsSnapshot) => void;
}) {
  const gl = useThree((state) => state.gl);
  const rendererLabelRef = useRef<string>('WebGL');
  const samplesMsRef = useRef<number[]>([]);
  const warmupRemainingRef = useRef<number>(WARMUP_FRAMES);
  const lastFrameAtRef = useRef<number>(0);
  const lastReportAtRef = useRef<number>(0);

  useEffect(() => {
    const context = gl.getContext();
    const debugExt = context.getExtension('WEBGL_debug_renderer_info');
    rendererLabelRef.current = debugExt
      ? String(context.getParameter(debugExt.UNMASKED_RENDERER_WEBGL))
      : 'WebGL';
  }, [gl]);

  // Reset rolling timing window whenever animation mode changes or playback resumes.
  useEffect(() => {
    samplesMsRef.current = [];
    warmupRemainingRef.current = WARMUP_FRAMES;
    lastFrameAtRef.current = 0;
    lastReportAtRef.current = 0;
  }, [animationMode, isPaused]);

  useFrame(() => {
    if (!onStatsUpdate || isPaused) return;

    const now = performance.now();
    if (lastFrameAtRef.current === 0) {
      lastFrameAtRef.current = now;
      lastReportAtRef.current = now;
      return;
    }

    const dtMs = now - lastFrameAtRef.current;
    lastFrameAtRef.current = now;

    if (warmupRemainingRef.current > 0) {
      warmupRemainingRef.current -= 1;
      return;
    }

    const samples = samplesMsRef.current;
    if (dtMs > 0 && dtMs < 500) {
      samples.push(dtMs);
      if (samples.length > MAX_FRAME_SAMPLES) {
        samples.shift();
      }
    }

    if (now - lastReportAtRef.current < REPORT_INTERVAL_MS || samples.length === 0) {
      return;
    }

    lastReportAtRef.current = now;
    const sum = samples.reduce((acc, v) => acc + v, 0);
    const avgMs = sum / samples.length;
    const sorted = [...samples].sort((a, b) => a - b);
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));

    onStatsUpdate({
      drawCalls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      geometries: gl.info.memory.geometries,
      textures: gl.info.memory.textures,
      dpr: gl.getPixelRatio(),
      rendererLabel: rendererLabelRef.current,
      avgFps: avgMs > 0 ? Number((1000 / avgMs).toFixed(1)) : null,
      avgFrameTimeMs: Number(avgMs.toFixed(2)),
      p95FrameTimeMs: Number(sorted[p95Idx].toFixed(2)),
      sampleCount: samples.length,
    });
  });

  return null;
}

function ProgressBridge({
  onLoadingChange,
}: {
  onLoadingChange?: (loading: boolean, progress: number) => void;
}) {
  const { active, progress } = useProgress();

  useEffect(() => {
    onLoadingChange?.(active, progress);
  }, [active, progress, onLoadingChange]);

  return null;
}

export default function CityCanvas({
  animationMode,
  cameraMode,
  isProfileOpen,
  onLoadingChange,
  onStatsUpdate,
  onCharacterCalibrated,
  onRenderError,
}: CityCanvasProps) {
  return (
    <Canvas
      className="pv-canvas-host"
      frameloop={isProfileOpen ? 'demand' : 'always'}
      dpr={[1, 1.25]}
      shadows={false}
      gl={{ antialias: true, powerPreference: 'default' }}
      camera={{
        position: [OVERVIEW_CAMERA_POS[0], OVERVIEW_CAMERA_POS[1], OVERVIEW_CAMERA_POS[2]],
        fov: 46,
        near: 0.5,
        far: 250,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        canvas.addEventListener(
          'webglcontextlost',
          (event) => {
            event.preventDefault();
            onRenderError?.('WebGL rendering context was lost.');
          },
          false,
        );
      }}
    >
      <EnvironmentSetup />
      <StaticOverviewCamera cameraMode={cameraMode} />
      <ProgressBridge onLoadingChange={onLoadingChange} />
      <Suspense fallback={null}>
        <CityStreet />
        <PlayerCharacter
          animationMode={animationMode}
          isPaused={isProfileOpen}
          onCalibrated={onCharacterCalibrated}
        />
        <StatsReporter
          animationMode={animationMode}
          isPaused={isProfileOpen}
          onStatsUpdate={onStatsUpdate}
        />
      </Suspense>
    </Canvas>
  );
}
