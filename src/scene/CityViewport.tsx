'use client';

import dynamic from 'next/dynamic';
import { Component, type ReactNode, useCallback, useState, useSyncExternalStore } from 'react';
import type { CityViewportProps } from '../types/sceneBridge';
import type { CameraInspectionMode, RendererStatsSnapshot } from './CityCanvas';
import type { CharacterAnimationMode, CharacterCalibrationInfo } from './PlayerCharacter';
import './scene.css';

const IS_DEV = process.env.NODE_ENV === 'development';

const CityCanvas = dynamic(() => import('./CityCanvas'), {
  ssr: false,
  loading: () => (
    <div className="pv-fallback" role="status" aria-live="polite">
      <p className="pv-fallback-title">Loading PuneVerse 3D viewport…</p>
    </div>
  ),
});

interface BoundaryState {
  errorMessage: string | null;
}

class SceneErrorBoundary extends Component<
  { children: ReactNode; onError?: (message: string) => void },
  BoundaryState
> {
  state: BoundaryState = { errorMessage: null };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { errorMessage: error.message || 'Failed to load 3D scene.' };
  }

  componentDidCatch(error: Error): void {
    this.props.onError?.(error.message);
  }

  render() {
    if (this.state.errorMessage) {
      return (
        <div className="pv-fallback" role="alert">
          <p className="pv-fallback-title">3D Scene Unavailable</p>
          <p className="pv-fallback-body">{this.state.errorMessage}</p>
        </div>
      );
    }
    return this.props.children;
  }
}

const emptySubscribe = () => () => {};
let cachedWebGLSupport: boolean | null = null;

function getClientWebGLSupport(): boolean {
  if (cachedWebGLSupport !== null) return cachedWebGLSupport;
  try {
    const canvas = document.createElement('canvas');
    cachedWebGLSupport = Boolean(
      canvas.getContext('webgl2') || canvas.getContext('webgl'),
    );
  } catch {
    cachedWebGLSupport = false;
  }
  return cachedWebGLSupport;
}

export default function CityViewport({
  onOpenProfile,
  isProfileOpen,
  showPerfHud = false,
}: CityViewportProps) {
  void onOpenProfile;

  const webglReady = useSyncExternalStore(
    emptySubscribe,
    getClientWebGLSupport,
    () => null,
  );
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [loadingState, setLoadingState] = useState({ active: true, progress: 0 });
  const [stats, setStats] = useState<RendererStatsSnapshot | null>(null);
  const [animationMode, setAnimationMode] = useState<CharacterAnimationMode>('idle');
  const [cameraMode, setCameraMode] = useState<CameraInspectionMode>('overview');
  const [characterInfo, setCharacterInfo] = useState<CharacterCalibrationInfo | null>(null);

  const handleLoadingChange = useCallback((active: boolean, progress: number) => {
    setLoadingState({ active, progress });
  }, []);

  const handleToggleAnimation = useCallback(() => {
    if (isProfileOpen) return;
    setAnimationMode((prev) => (prev === 'idle' ? 'walk' : 'idle'));
  }, [isProfileOpen]);

  const handleToggleCamera = useCallback(() => {
    if (isProfileOpen) return;
    setCameraMode((prev) => (prev === 'overview' ? 'closeup' : 'overview'));
  }, [isProfileOpen]);

  return (
    <div className="pv-viewport-root">
      {webglReady === false || runtimeError ? (
        <div className="pv-fallback" role="alert">
          <p className="pv-fallback-title">WebGL Unavailable</p>
          <p className="pv-fallback-body">
            {runtimeError ??
              'This browser or device could not initialize WebGL for the 3D city view.'}
          </p>
        </div>
      ) : webglReady === true ? (
        <SceneErrorBoundary onError={setRuntimeError}>
          <CityCanvas
            animationMode={IS_DEV ? animationMode : 'idle'}
            cameraMode={IS_DEV ? cameraMode : 'overview'}
            isProfileOpen={isProfileOpen}
            onLoadingChange={handleLoadingChange}
            onStatsUpdate={showPerfHud ? setStats : undefined}
            onCharacterCalibrated={setCharacterInfo}
            onRenderError={setRuntimeError}
          />
          {loadingState.active && (
            <div className="pv-loading-badge" role="status" aria-live="polite">
              Loading street assets ({Math.round(loadingState.progress)}%)
            </div>
          )}
          {IS_DEV && (
            <div className="pv-dev-controls" role="region" aria-label="Temporary animation test controls">
              <button
                type="button"
                className="pv-dev-btn"
                disabled={isProfileOpen}
                onClick={handleToggleAnimation}
              >
                Anim (temp): {animationMode === 'idle' ? 'Idle' : 'Walk'}
              </button>
              <button
                type="button"
                className="pv-dev-btn"
                disabled={isProfileOpen}
                onClick={handleToggleCamera}
              >
                Cam (temp): {cameraMode === 'overview' ? 'Overview' : 'Close-up'}
              </button>
            </div>
          )}
          {showPerfHud && stats && (
            <aside className="pv-perf-hud" aria-label="Renderer statistics">
              <div>
                Loop: {isProfileOpen ? 'paused (demand)' : `always (${animationMode})`}
                {stats.avgFps !== null ? ` | Avg FPS: ${stats.avgFps}` : ''}
              </div>
              <div>
                Frame: {stats.avgFrameTimeMs ?? '-'} ms (p95:{' '}
                {stats.p95FrameTimeMs ?? '-'} ms, n={stats.sampleCount})
              </div>
              <div>
                Draw calls: {stats.drawCalls} | Tris: {stats.triangles}
              </div>
              <div>
                Geometries: {stats.geometries} | Textures: {stats.textures} | DPR:{' '}
                {stats.dpr}
              </div>
              <div>GPU: {stats.rendererLabel}</div>
              {IS_DEV && characterInfo && (
                <div>
                  Char: {characterInfo.measuredHeightMeters}m (scale{' '}
                  {characterInfo.appliedScale}) @ [
                  {characterInfo.spawnPosition.join(', ')}]
                </div>
              )}
            </aside>
          )}
        </SceneErrorBoundary>
      ) : (
        <div className="pv-fallback" role="status" aria-live="polite">
          <p className="pv-fallback-title">Initializing 3D viewport…</p>
        </div>
      )}
    </div>
  );
}
