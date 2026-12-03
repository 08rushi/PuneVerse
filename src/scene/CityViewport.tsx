'use client';

import dynamic from 'next/dynamic';
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  createKeyboardInputController,
  type KeyboardInputController,
  type MovementInputAxes,
} from '../engine/keyboardInput';
import type { CityViewportProps } from '../types/sceneBridge';
import type { RendererStatsSnapshot } from './CityCanvas';
import './scene.css';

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

  const viewportRef = useRef<HTMLDivElement>(null);
  const inputControllerRef = useRef<KeyboardInputController | null>(null);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const controller = createKeyboardInputController();
    inputControllerRef.current = controller;
    const detach = controller.attach(el);

    return () => {
      detach();
      if (inputControllerRef.current === controller) {
        inputControllerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    inputControllerRef.current?.setPaused(isProfileOpen);
  }, [isProfileOpen]);

  const sampleInputAxes = useCallback((out?: MovementInputAxes): MovementInputAxes => {
    const controller = inputControllerRef.current;
    if (!controller) {
      const target = out ?? { forward: 0, right: 0 };
      target.forward = 0;
      target.right = 0;
      return target;
    }
    return controller.sampleAxes(out);
  }, []);

  const handleLoadingChange = useCallback((active: boolean, progress: number) => {
    setLoadingState({ active, progress });
  }, []);

  const handlePointerDown = useCallback(() => {
    if (isProfileOpen) return;
    const el = viewportRef.current;
    if (el && document.activeElement !== el) {
      el.focus({ preventScroll: true });
    }
  }, [isProfileOpen]);

  return (
    <div
      ref={viewportRef}
      className="pv-viewport-root"
      tabIndex={0}
      aria-label="Interactive 3D city — focus and use WASD or arrow keys to walk"
      onPointerDown={handlePointerDown}
    >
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
            isProfileOpen={isProfileOpen}
            sampleInputAxes={sampleInputAxes}
            onLoadingChange={handleLoadingChange}
            onStatsUpdate={showPerfHud ? setStats : undefined}
            onRenderError={setRuntimeError}
          />
          {loadingState.active && (
            <div className="pv-loading-badge" role="status" aria-live="polite">
              Loading street assets ({Math.round(loadingState.progress)}%)
            </div>
          )}
          {showPerfHud && stats && (
            <aside className="pv-perf-hud" aria-label="Renderer statistics">
              <div>
                Loop: {isProfileOpen ? 'paused (demand)' : `always (${stats.locomotion})`}
                {stats.avgFps !== null ? ` | Avg FPS: ${stats.avgFps}` : ''}
              </div>
              <div>
                Frame: {stats.avgFrameTimeMs ?? '-'} ms (p95:{' '}
                {stats.p95FrameTimeMs ?? '-'} ms, n={stats.sampleCount},{' '}
                {stats.windowDurationS}s)
              </div>
              <div>
                Pos: [{stats.playerX}, {stats.playerZ}] | Calls: {stats.drawCalls} |
                Tris: {stats.triangles}
              </div>
              <div>
                Geom: {stats.geometries} | Tex: {stats.textures} | DPR: {stats.dpr}
              </div>
              <div>GPU: {stats.rendererLabel}</div>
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
