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
import {
  createTouchInputController,
  sampleExclusiveMovementAxes,
} from '../engine/touchInput';
import type { CityViewportProps } from '../types/sceneBridge';
import type { RendererStatsSnapshot } from './CityCanvas';
import { TouchJoystick } from './TouchJoystick';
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
  const [touchController] = useState(() => createTouchInputController());

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const controller = createKeyboardInputController();
    controller.setExternalOwnerActive(touchController.isOwned());
    inputControllerRef.current = controller;
    touchController.setOwnershipChangeListener((owned) => {
      controller.setExternalOwnerActive(owned);
    });
    const detach = controller.attach(el);

    return () => {
      touchController.setOwnershipChangeListener(null);
      detach();
      touchController.clear();
      if (inputControllerRef.current === controller) {
        inputControllerRef.current = null;
      }
    };
  }, [touchController]);

  useEffect(() => {
    inputControllerRef.current?.setPaused(isProfileOpen);
    touchController.setPaused(isProfileOpen);
  }, [isProfileOpen, touchController]);

  const sampleInputAxes = useCallback(
    (out?: MovementInputAxes): MovementInputAxes =>
      sampleExclusiveMovementAxes(
        inputControllerRef.current,
        touchController,
        out,
      ),
    [touchController],
  );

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
          <TouchJoystick controller={touchController} isPaused={isProfileOpen} />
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
