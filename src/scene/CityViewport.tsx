'use client';

import dynamic from 'next/dynamic';
import {
  Component,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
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
import {
  createHotspotActivationCoordinator,
  createMarkerGestureTracker,
  isWithinHotspotRange,
  type HotspotActivationCoordinator,
} from '../engine/profileHotspot';
import {
  compileWorldRuntime,
  type CompiledWorldRuntime,
} from '../engine/worldRuntime';
import { PHASE0_WORLD } from '../world/phase0World';
import { validateWorld } from '../world/validateWorld';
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

const webglListeners = new Set<() => void>();
let cachedWebGLSupport: boolean | null = null;

function subscribeWebGLSupport(listener: () => void): () => void {
  webglListeners.add(listener);
  return () => {
    webglListeners.delete(listener);
  };
}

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

function notifyWebGLRecheck(): void {
  cachedWebGLSupport = null;
  for (const listener of webglListeners) {
    listener();
  }
}

export default function CityViewport({
  onOpenProfile,
  isProfileOpen,
  showPerfHud = false,
  world,
  isProfileIdValid,
}: CityViewportProps) {
  const activeWorld = world ?? PHASE0_WORLD;
  const compiledResult = useMemo<{
    runtime: CompiledWorldRuntime | null;
    error: string | null;
  }>(() => {
    try {
      const validationErrors = validateWorld(activeWorld);
      if (validationErrors.length > 0) {
        return {
          runtime: null,
          error: `Invalid world configuration: ${validationErrors[0]}`,
        };
      }
      const runtime = compileWorldRuntime(activeWorld);
      if (!runtime.spawn.valid) {
        return {
          runtime,
          error:
            runtime.spawn.reason ??
            'Failed to find a collision-free player spawn position.',
        };
      }
      return { runtime, error: null };
    } catch (error) {
      return {
        runtime: null,
        error:
          error instanceof Error
            ? error.message
            : 'Failed to compile world configuration.',
      };
    }
  }, [activeWorld]);

  const compiledRuntime = compiledResult.runtime;
  const activeHotspot = compiledRuntime?.profileHotspot ?? null;

  const webglReady = useSyncExternalStore(
    subscribeWebGLSupport,
    getClientWebGLSupport,
    () => null,
  );
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [sceneRetryKey, setSceneRetryKey] = useState(0);
  const [loadingState, setLoadingState] = useState({ active: true, progress: 0 });
  const [stats, setStats] = useState<RendererStatsSnapshot | null>(null);
  const [isHotspotEligible, setIsHotspotEligible] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const nearbyButtonRef = useRef<HTMLButtonElement>(null);
  const inputControllerRef = useRef<KeyboardInputController | null>(null);
  const livePositionRef = useRef<{ x: number; z: number }>({
    x: compiledRuntime?.spawn.x ?? activeWorld.defaultSpawn.position[0],
    z: compiledRuntime?.spawn.z ?? activeWorld.defaultSpawn.position[2],
  });
  const isProfileOpenRef = useRef<boolean>(isProfileOpen);
  const onOpenProfileRef = useRef(onOpenProfile);
  const isProfileIdValidRef = useRef(isProfileIdValid);
  const activationCoordinatorRef = useRef<HotspotActivationCoordinator | null>(null);

  const [touchController] = useState(() => createTouchInputController());
  const [markerTracker] = useState(() => createMarkerGestureTracker());

  useEffect(() => {
    isProfileOpenRef.current = isProfileOpen;
  }, [isProfileOpen]);

  useEffect(() => {
    onOpenProfileRef.current = onOpenProfile;
  }, [onOpenProfile]);

  useEffect(() => {
    isProfileIdValidRef.current = isProfileIdValid;
  }, [isProfileIdValid]);

  useEffect(() => {
    if (!compiledRuntime) return;
    livePositionRef.current.x = compiledRuntime.spawn.x;
    livePositionRef.current.z = compiledRuntime.spawn.z;
    void import('@react-three/drei')
      .then(({ useGLTF }) => {
        for (const assetUrl of compiledRuntime.preloadAssetUrls) {
          useGLTF.preload(assetUrl);
        }
      })
      .catch(() => {});
  }, [compiledRuntime]);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const controller = createKeyboardInputController();
    controller.setExternalOwnerActive(touchController.isOwned());
    inputControllerRef.current = controller;

    const coordinator = createHotspotActivationCoordinator({
      hotspot: activeHotspot,
      getPlayerPosition: () => livePositionRef.current,
      isProfileIdValid: (profileId) =>
        isProfileIdValidRef.current?.(profileId) ?? false,
      isModalOpen: () => isProfileOpenRef.current,
      isJoystickOwned: () => touchController.isOwned(),
      isViewportKeyboardFocused: () => controller.isViewportFocused(),
      ensureViewportFocusForSceneTrigger: () => {
        const vp = viewportRef.current;
        if (vp && !controller.isViewportFocused()) {
          vp.focus({ preventScroll: true });
        }
      },
      ensureButtonFocusForButtonTrigger: () => {
        const btn = nearbyButtonRef.current;
        if (btn && document.activeElement !== btn) {
          btn.focus({ preventScroll: true });
        }
      },
      onClearInputsForModalOpen: () => {
        controller.setPaused(true);
        touchController.setPaused(true);
        markerTracker.cancel();
      },
      onOpenProfile: (request) => onOpenProfileRef.current(request),
    });
    activationCoordinatorRef.current = coordinator;

    controller.setInteractHandler(() => {
      coordinator.activate('keyboard-e');
    });

    touchController.setOwnershipChangeListener((owned) => {
      controller.setExternalOwnerActive(owned);
      if (owned) {
        markerTracker.cancel();
      }
    });
    const detach = controller.attach(el);

    return () => {
      controller.setInteractHandler(null);
      touchController.setOwnershipChangeListener(null);
      detach();
      touchController.clear();
      markerTracker.cancel();
      coordinator.dispose();
      if (activationCoordinatorRef.current === coordinator) {
        activationCoordinatorRef.current = null;
      }
      if (inputControllerRef.current === controller) {
        inputControllerRef.current = null;
      }
    };
  }, [activeHotspot, markerTracker, touchController]);

  useEffect(() => {
    inputControllerRef.current?.setPaused(isProfileOpen);
    touchController.setPaused(isProfileOpen);
    markerTracker.cancel();
    activationCoordinatorRef.current?.syncModalState(isProfileOpen);
  }, [isProfileOpen, markerTracker, touchController]);

  const sampleInputAxes = useCallback(
    (out?: MovementInputAxes): MovementInputAxes =>
      sampleExclusiveMovementAxes(
        inputControllerRef.current,
        touchController,
        out,
      ),
    [touchController],
  );

  const handleHotspotEligibilityChange = useCallback(
    (eligible: boolean) => {
      if (!eligible) {
        markerTracker.cancel();
      }
      setIsHotspotEligible(eligible);
    },
    [markerTracker],
  );

  const canStartMarkerGesture = useCallback(
    () =>
      activeHotspot !== null &&
      !isProfileOpenRef.current &&
      !touchController.isOwned() &&
      isWithinHotspotRange(
        livePositionRef.current.x,
        livePositionRef.current.z,
        activeHotspot,
      ),
    [activeHotspot, touchController],
  );

  const isMarkerGestureStillValid = useCallback(
    () =>
      activeHotspot !== null &&
      !isProfileOpenRef.current &&
      !touchController.isOwned() &&
      isWithinHotspotRange(
        livePositionRef.current.x,
        livePositionRef.current.z,
        activeHotspot,
      ),
    [activeHotspot, touchController],
  );

  const handleActivateFromMarker = useCallback(
    (inputMethod: 'click' | 'touch') => {
      activationCoordinatorRef.current?.activate(
        inputMethod === 'touch' ? 'marker-tap' : 'marker-click',
        { gestureValid: true },
      );
    },
    [],
  );

  const handleLoadingChange = useCallback((active: boolean, progress: number) => {
    setLoadingState({ active, progress });
  }, []);

  const handleRetryScene = useCallback(() => {
    notifyWebGLRecheck();
    void import('@react-three/drei')
      .then(({ useGLTF }) => {
        if (compiledRuntime) {
          for (const assetUrl of compiledRuntime.preloadAssetUrls) {
            useGLTF.clear(assetUrl);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        setLoadingState({ active: true, progress: 0 });
        setRuntimeError(null);
        setStats(null);
        setSceneRetryKey((prev) => prev + 1);
      });
  }, [compiledRuntime]);

  const handlePointerDown = useCallback(() => {
    if (isProfileOpen) return;
    const el = viewportRef.current;
    if (el && document.activeElement !== el) {
      el.focus({ preventScroll: true });
    }
  }, [isProfileOpen]);

  const effectiveSceneError = compiledResult.error ?? runtimeError;

  return (
    <div
      ref={viewportRef}
      className="pv-viewport-root"
      tabIndex={0}
      aria-label="Interactive 3D city — focus and use WASD or arrow keys to walk"
      onPointerDown={handlePointerDown}
    >
      {webglReady === false || effectiveSceneError || !compiledRuntime ? (
        <div className="pv-fallback" role="alert">
          <p className="pv-fallback-title">
            {webglReady === false ? 'WebGL Unavailable' : '3D Scene Unavailable'}
          </p>
          <p className="pv-fallback-body">
            {effectiveSceneError ??
              'This browser or device could not initialize WebGL for the 3D city view.'}
          </p>
          <button
            type="button"
            className="pv-fallback-retry"
            onPointerDown={(event) => {
              event.stopPropagation();
            }}
            onClick={handleRetryScene}
          >
            Retry 3D scene
          </button>
        </div>
      ) : webglReady === true ? (
        <SceneErrorBoundary
          key={`${compiledRuntime.worldId}:${sceneRetryKey}`}
          onError={setRuntimeError}
        >
          <CityCanvas
            compiledWorld={compiledRuntime}
            isProfileOpen={isProfileOpen}
            sampleInputAxes={sampleInputAxes}
            isHotspotEligible={isHotspotEligible}
            markerGestureTracker={markerTracker}
            canStartMarkerGesture={canStartMarkerGesture}
            isMarkerGestureStillValid={isMarkerGestureStillValid}
            onHotspotEligibilityChange={handleHotspotEligibilityChange}
            onActivateHotspotFromMarker={handleActivateFromMarker}
            livePositionRef={livePositionRef}
            onLoadingChange={handleLoadingChange}
            onStatsUpdate={showPerfHud ? setStats : undefined}
            onRenderError={setRuntimeError}
          />
          {loadingState.active && (
            <div className="pv-loading-badge" role="status" aria-live="polite">
              Loading street assets ({Math.round(loadingState.progress)}%)
            </div>
          )}
          {compiledRuntime.profileHotspot ? (
            <div
              className="pv-hotspot-hud"
              hidden={isProfileOpen}
              aria-hidden={isProfileOpen || undefined}
              data-eligible={isHotspotEligible ? 'true' : 'false'}
              data-modal-open={isProfileOpen ? 'true' : 'false'}
            >
              <button
                ref={nearbyButtonRef}
                type="button"
                className="pv-hotspot-button"
                data-pv-profile-trigger="nearby"
                aria-label="Open nearby profile"
                aria-describedby="pv-hotspot-status"
                disabled={!isHotspotEligible}
                onPointerDown={(event) => {
                  event.stopPropagation();
                }}
                onClick={(event) => {
                  const nativeEvent = event.nativeEvent;
                  const isTouch =
                    'pointerType' in nativeEvent &&
                    nativeEvent.pointerType === 'touch';
                  activationCoordinatorRef.current?.activate('native-button', {
                    inputMethod:
                      event.detail === 0 ? 'keyboard' : isTouch ? 'touch' : 'click',
                  });
                }}
              >
                {isHotspotEligible
                  ? 'Open nearby profile'
                  : 'Nearby profile (out of range)'}
              </button>
              <span id="pv-hotspot-status" className="pv-hotspot-status">
                {isHotspotEligible
                  ? 'Within 2m · Press E or click/tap marker'
                  : 'Walk within 2m of plaza marker'}
              </span>
            </div>
          ) : null}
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
