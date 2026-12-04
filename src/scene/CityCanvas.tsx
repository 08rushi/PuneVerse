'use client';

import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import type { MovementInputAxes } from '../engine/keyboardInput';
import type { LocomotionState } from '../engine/playerMovement';
import {
  createMarkerGestureTracker,
  type MarkerGestureTracker,
} from '../engine/profileHotspot';
import type { CompiledWorldRuntime } from '../engine/worldRuntime';
import { FOLLOW_CAMERA_OFFSET } from '../engine/followCamera';
import { CityStreet } from './CityStreet';
import { EnvironmentSetup } from './EnvironmentSetup';
import { PlayerCharacter, type PlayerHudInfo } from './PlayerCharacter';
import { ProfileHotspot } from './ProfileHotspot';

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
  windowDurationS: number;
  locomotion: LocomotionState;
  playerX: number;
  playerZ: number;
}

interface CityCanvasProps {
  compiledWorld: CompiledWorldRuntime;
  isProfileOpen: boolean;
  sampleInputAxes: (out?: MovementInputAxes) => MovementInputAxes;
  isHotspotEligible?: boolean;
  markerGestureTracker?: MarkerGestureTracker;
  canStartMarkerGesture?: () => boolean;
  isMarkerGestureStillValid?: () => boolean;
  onHotspotEligibilityChange?: (eligible: boolean) => void;
  onActivateHotspotFromMarker?: (inputMethod: 'click' | 'touch') => void;
  livePositionRef?: React.RefObject<{ x: number; z: number }>;
  onLoadingChange?: (loading: boolean, progress: number) => void;
  onStatsUpdate?: (stats: RendererStatsSnapshot) => void;
  onRenderError?: (message: string) => void;
}

const WARMUP_FRAMES = 24;
const REPORT_INTERVAL_MS = 500;
const MAX_FRAME_SAMPLES = 7200;

function StatsReporter({
  isPaused,
  playerInfoRef,
  onStatsUpdate,
}: {
  isPaused: boolean;
  playerInfoRef: React.RefObject<PlayerHudInfo>;
  onStatsUpdate?: (stats: RendererStatsSnapshot) => void;
}) {
  const gl = useThree((state) => state.gl);
  const rendererLabelRef = useRef<string>('WebGL');
  const samplesMsRef = useRef<number[]>([]);
  const warmupRemainingRef = useRef<number>(WARMUP_FRAMES);
  const lastFrameAtRef = useRef<number>(0);
  const windowStartedAtRef = useRef<number>(0);
  const lastReportAtRef = useRef<number>(0);

  useEffect(() => {
    const context = gl.getContext();
    const debugExt = context.getExtension('WEBGL_debug_renderer_info');
    rendererLabelRef.current = debugExt
      ? String(context.getParameter(debugExt.UNMASKED_RENDERER_WEBGL))
      : 'WebGL';
  }, [gl]);

  useEffect(() => {
    samplesMsRef.current = [];
    warmupRemainingRef.current = WARMUP_FRAMES;
    lastFrameAtRef.current = 0;
    windowStartedAtRef.current = 0;
    lastReportAtRef.current = 0;
  }, [isPaused]);

  // Step 9: sample raw performance.now() frame intervals (not clamped animation delta).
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
      if (warmupRemainingRef.current === 0) {
        windowStartedAtRef.current = now;
      }
      return;
    }

    if (windowStartedAtRef.current === 0) {
      windowStartedAtRef.current = now;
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
    let sum = 0;
    for (let i = 0; i < samples.length; i += 1) {
      sum += samples[i];
    }
    const avgMs = sum / samples.length;
    const sorted = [...samples].sort((a, b) => a - b);
    const p95Idx = Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95));
    const playerInfo = playerInfoRef.current;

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
      windowDurationS: Number(((now - windowStartedAtRef.current) / 1000).toFixed(1)),
      locomotion: playerInfo.locomotion,
      playerX: Number(playerInfo.x.toFixed(2)),
      playerZ: Number(playerInfo.z.toFixed(2)),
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
  compiledWorld,
  isProfileOpen,
  sampleInputAxes,
  isHotspotEligible = false,
  markerGestureTracker,
  canStartMarkerGesture = () => false,
  isMarkerGestureStillValid = () => false,
  onHotspotEligibilityChange,
  onActivateHotspotFromMarker = () => {},
  livePositionRef,
  onLoadingChange,
  onStatsUpdate,
  onRenderError,
}: CityCanvasProps) {
  const [fallbackTracker] = useState(() => createMarkerGestureTracker());
  const resolvedTracker = markerGestureTracker ?? fallbackTracker;
  const playerInfoRef = useRef<PlayerHudInfo>({
    locomotion: 'idle',
    x: compiledWorld.spawn.x,
    z: compiledWorld.spawn.z,
  });
  const isUnmountingRef = useRef(false);
  const detachContextLostRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    isUnmountingRef.current = false;
    return () => {
      isUnmountingRef.current = true;
      detachContextLostRef.current?.();
      detachContextLostRef.current = null;
    };
  }, []);

  const initialCameraPos: [number, number, number] = [
    compiledWorld.spawn.x + FOLLOW_CAMERA_OFFSET[0],
    compiledWorld.spawn.y + FOLLOW_CAMERA_OFFSET[1],
    compiledWorld.spawn.z + FOLLOW_CAMERA_OFFSET[2],
  ];

  return (
    <Canvas
      className="pv-canvas-host"
      frameloop={isProfileOpen ? 'demand' : 'always'}
      dpr={[1, 1.25]}
      shadows={false}
      gl={{ antialias: true, powerPreference: 'default' }}
      camera={{
        position: initialCameraPos,
        fov: 48,
        near: 0.5,
        far: 250,
      }}
      onCreated={({ gl }) => {
        const canvas = gl.domElement;
        const handleContextLost = (event: Event) => {
          event.preventDefault();
          if (isUnmountingRef.current) return;
          onRenderError?.('WebGL rendering context was lost.');
        };
        detachContextLostRef.current?.();
        canvas.addEventListener('webglcontextlost', handleContextLost, false);
        detachContextLostRef.current = () => {
          canvas.removeEventListener('webglcontextlost', handleContextLost, false);
        };
      }}
    >
      <EnvironmentSetup
        ground={compiledWorld.ground}
        lighting={compiledWorld.lighting}
      />
      <ProgressBridge onLoadingChange={onLoadingChange} />
      <Suspense fallback={null}>
        <CityStreet
          key={compiledWorld.worldId}
          placements={compiledWorld.placements}
          uniqueAssetUrls={compiledWorld.uniqueStreetAssetUrls}
        />
        {compiledWorld.profileHotspot ? (
          <ProfileHotspot
            hotspot={compiledWorld.profileHotspot}
            isEligible={isHotspotEligible}
            isPaused={isProfileOpen}
            gestureTracker={resolvedTracker}
            canStartGesture={canStartMarkerGesture}
            isGestureStillValid={isMarkerGestureStillValid}
            onActivate={onActivateHotspotFromMarker}
          />
        ) : null}
        <PlayerCharacter
          key={compiledWorld.worldId}
          isPaused={isProfileOpen}
          sampleInputAxes={sampleInputAxes}
          playerAssetUrl={compiledWorld.playerAssetUrl}
          spawn={compiledWorld.spawn}
          bounds={compiledWorld.bounds}
          colliders={compiledWorld.staticColliders}
          hotspot={compiledWorld.profileHotspot}
          onHotspotEligibilityChange={onHotspotEligibilityChange}
          onSceneError={onRenderError}
          livePositionRef={livePositionRef}
          positionRef={playerInfoRef}
        />
        {onStatsUpdate ? (
          <StatsReporter
            isPaused={isProfileOpen}
            playerInfoRef={playerInfoRef}
            onStatsUpdate={onStatsUpdate}
          />
        ) : null}
      </Suspense>
    </Canvas>
  );
}
