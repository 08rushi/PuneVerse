'use client';

import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { CityStreet } from './CityStreet';
import { EnvironmentSetup } from './EnvironmentSetup';

export interface RendererStatsSnapshot {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  dpr: number;
  rendererLabel: string;
}

interface CityCanvasProps {
  onLoadingChange?: (loading: boolean, progress: number) => void;
  onStatsUpdate?: (stats: RendererStatsSnapshot) => void;
  onRenderError?: (message: string) => void;
}

function StaticOverviewCamera() {
  const camera = useThree((state) => state.camera);

  useEffect(() => {
    camera.position.set(22, 16, 26);
    camera.lookAt(0, 2, -2);
    camera.updateProjectionMatrix();
  }, [camera]);

  return null;
}

function StatsReporter({
  onStatsUpdate,
}: {
  onStatsUpdate?: (stats: RendererStatsSnapshot) => void;
}) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const lastReportedRef = useRef<string>('');

  useEffect(() => {
    if (!onStatsUpdate) return;
    const context = gl.getContext();
    const debugExt = context.getExtension('WEBGL_debug_renderer_info');
    const rendererLabel = debugExt
      ? String(context.getParameter(debugExt.UNMASKED_RENDERER_WEBGL))
      : 'WebGL';

    invalidate();
    let raf1 = 0;
    let raf2 = 0;
    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const snapshot: RendererStatsSnapshot = {
          drawCalls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
          dpr: gl.getPixelRatio(),
          rendererLabel,
        };
        const key = JSON.stringify(snapshot);
        if (key !== lastReportedRef.current) {
          lastReportedRef.current = key;
          onStatsUpdate(snapshot);
        }
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [gl, invalidate, onStatsUpdate]);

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
  onLoadingChange,
  onStatsUpdate,
  onRenderError,
}: CityCanvasProps) {
  return (
    <Canvas
      className="pv-canvas-host"
      frameloop="demand"
      dpr={[1, 1.25]}
      shadows={false}
      gl={{ antialias: true, powerPreference: 'default' }}
      camera={{ position: [22, 16, 26], fov: 46, near: 0.5, far: 250 }}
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
      <StaticOverviewCamera />
      <ProgressBridge onLoadingChange={onLoadingChange} />
      <Suspense fallback={null}>
        <CityStreet />
        <StatsReporter onStatsUpdate={onStatsUpdate} />
      </Suspense>
    </Canvas>
  );
}
