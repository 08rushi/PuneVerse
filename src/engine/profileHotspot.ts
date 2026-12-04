import {
  PLAYER_COLLISION_RADIUS,
  isPositionValid,
  squaredDistancePointToAabb,
  type StaticColliderBox,
  type WorldBounds2D,
} from './collision';
import type { ProfileTriggerRequest } from '../types/sceneBridge';
import { getFictionalProfile, sampleProfileId } from '../app/data/fictionalProfiles';

export interface ProfileHotspotSpec {
  readonly id: string;
  readonly profileId: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly interactionRadius: number;
}

export interface HotspotPlacementValidation {
  readonly valid: boolean;
  readonly minColliderEdgeDistance: number;
  readonly minBoundaryDistance: number;
  readonly approachClear: boolean;
}

export type HotspotActivationSource =
  | 'keyboard-e'
  | 'marker-click'
  | 'marker-tap'
  | 'native-button';

export type HotspotRejectionReason =
  | 'disposed'
  | 'pending-activation'
  | 'modal-open'
  | 'host-rejected'
  | 'invalid-profile'
  | 'viewport-unfocused'
  | 'joystick-owned'
  | 'invalid-gesture'
  | 'out-of-range';

export interface HotspotActivationResult {
  readonly accepted: boolean;
  readonly reason: HotspotRejectionReason | null;
}

export const PROFILE_HOTSPOT_RADIUS_M = 2.0;
export const HOTSPOT_POINTER_DRAG_THRESHOLD_PX = 8;

export const PROFILE_HOTSPOT: ProfileHotspotSpec = {
  id: 'aditya-patil-plaza-marker',
  profileId: sampleProfileId,
  label: 'Aditya Patil',
  x: 0.0,
  y: 0.16,
  z: -5.2,
  interactionRadius: PROFILE_HOTSPOT_RADIUS_M,
};

export function getHotspotDistanceSq(
  playerX: number,
  playerZ: number,
  hotspot: ProfileHotspotSpec = PROFILE_HOTSPOT,
): number {
  const dx = playerX - hotspot.x;
  const dz = playerZ - hotspot.z;
  return dx * dx + dz * dz;
}

export function isWithinHotspotRange(
  playerX: number,
  playerZ: number,
  hotspot: ProfileHotspotSpec = PROFILE_HOTSPOT,
): boolean {
  if (!Number.isFinite(playerX) || !Number.isFinite(playerZ)) return false;
  return (
    getHotspotDistanceSq(playerX, playerZ, hotspot) <=
    hotspot.interactionRadius * hotspot.interactionRadius
  );
}

export function validateHotspotPlacement(
  hotspot: ProfileHotspotSpec,
  colliders: readonly StaticColliderBox[],
  bounds: WorldBounds2D,
  playerRadius: number = PLAYER_COLLISION_RADIUS,
  spawnX: number = 0,
  spawnZ: number = 5.8,
): HotspotPlacementValidation {
  const valid = isPositionValid(hotspot.x, hotspot.z, playerRadius, colliders, bounds);

  let minColliderEdgeDistance = Infinity;
  for (let i = 0; i < colliders.length; i += 1) {
    const dist = Math.sqrt(
      squaredDistancePointToAabb(hotspot.x, hotspot.z, colliders[i]),
    );
    if (dist < minColliderEdgeDistance) {
      minColliderEdgeDistance = dist;
    }
  }

  const minBoundaryDistance = Math.min(
    hotspot.x - bounds.minX,
    bounds.maxX - hotspot.x,
    hotspot.z - bounds.minZ,
    bounds.maxZ - hotspot.z,
  );

  let approachClear = true;
  const steps = Math.max(
    1,
    Math.ceil(Math.hypot(hotspot.x - spawnX, hotspot.z - spawnZ) / 0.25),
  );
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = spawnX + (hotspot.x - spawnX) * t;
    const pz = spawnZ + (hotspot.z - spawnZ) * t;
    if (!isPositionValid(px, pz, playerRadius, colliders, bounds)) {
      approachClear = false;
      break;
    }
  }

  return {
    valid,
    minColliderEdgeDistance,
    minBoundaryDistance,
    approachClear,
  };
}

export interface MarkerGestureCompletion {
  readonly accepted: boolean;
  readonly pointerType: string;
}

export interface MarkerGestureTracker {
  begin: (
    pointerId: number,
    clientX: number,
    clientY: number,
    pointerType: string,
    canStart: boolean,
  ) => boolean;
  move: (
    pointerId: number,
    clientX: number,
    clientY: number,
    stillValid: boolean,
  ) => boolean;
  complete: (
    pointerId: number,
    clientX: number,
    clientY: number,
    stillValid: boolean,
  ) => MarkerGestureCompletion;
  cancel: (pointerId?: number) => boolean;
  isActive: () => boolean;
}

export function createMarkerGestureTracker(
  dragThresholdPx: number = HOTSPOT_POINTER_DRAG_THRESHOLD_PX,
): MarkerGestureTracker {
  let activePointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let activePointerType = 'mouse';
  let cancelled = false;

  const begin = (
    pointerId: number,
    clientX: number,
    clientY: number,
    pointerType: string,
    canStart: boolean,
  ): boolean => {
    if (!canStart || activePointerId !== null) {
      return false;
    }
    activePointerId = pointerId;
    startX = clientX;
    startY = clientY;
    activePointerType = pointerType || 'mouse';
    cancelled = false;
    return true;
  };

  const move = (
    pointerId: number,
    clientX: number,
    clientY: number,
    stillValid: boolean,
  ): boolean => {
    if (cancelled || activePointerId === null || pointerId !== activePointerId) {
      return false;
    }
    if (!stillValid || Math.hypot(clientX - startX, clientY - startY) > dragThresholdPx) {
      cancelled = true;
      activePointerId = null;
      return false;
    }
    return true;
  };

  const complete = (
    pointerId: number,
    clientX: number,
    clientY: number,
    stillValid: boolean,
  ): MarkerGestureCompletion => {
    if (cancelled || activePointerId === null || pointerId !== activePointerId) {
      activePointerId = null;
      cancelled = false;
      return { accepted: false, pointerType: activePointerType };
    }

    const moved = Math.hypot(clientX - startX, clientY - startY);
    const accepted = stillValid && moved <= dragThresholdPx;
    const pointerType = activePointerType;
    activePointerId = null;
    cancelled = false;
    return { accepted, pointerType };
  };

  const cancel = (pointerId?: number): boolean => {
    if (
      pointerId !== undefined &&
      activePointerId !== null &&
      pointerId !== activePointerId
    ) {
      return false;
    }
    const hadActive = activePointerId !== null;
    activePointerId = null;
    cancelled = false;
    return hadActive;
  };

  return {
    begin,
    move,
    complete,
    cancel,
    isActive: () => activePointerId !== null && !cancelled,
  };
}

export interface HotspotActivationCoordinatorOptions {
  hotspot?: ProfileHotspotSpec;
  getPlayerPosition: () => { readonly x: number; readonly z: number };
  isProfileValid?: (profileId: string) => boolean;
  isModalOpen: () => boolean;
  isJoystickOwned: () => boolean;
  isViewportKeyboardFocused: () => boolean;
  ensureViewportFocusForSceneTrigger: () => void;
  ensureButtonFocusForButtonTrigger: () => void;
  onClearInputsForModalOpen: () => void;
  onOpenProfile: (request: ProfileTriggerRequest) => boolean;
}

export interface HotspotActivationCoordinator {
  activate: (
    source: HotspotActivationSource,
    options?: {
      gestureValid?: boolean;
      inputMethod?: ProfileTriggerRequest['inputMethod'];
    },
  ) => HotspotActivationResult;
  syncModalState: (modalOpen: boolean) => void;
  rejectPending: () => void;
  resetPending: () => void;
  dispose: () => void;
  isPending: () => boolean;
  isDisposed: () => boolean;
}

type ActivationPhase = 'idle' | 'pending-open' | 'modal-open';

export function createHotspotActivationCoordinator(
  options: HotspotActivationCoordinatorOptions,
): HotspotActivationCoordinator {
  const hotspot = options.hotspot ?? PROFILE_HOTSPOT;
  const isProfileValid =
    options.isProfileValid ??
    ((profileId: string) => Boolean(getFictionalProfile(profileId)));

  let phase: ActivationPhase = 'idle';
  let disposed = false;

  const resetPending = () => {
    phase = 'idle';
  };

  const rejectPending = () => {
    if (!disposed && phase === 'pending-open') {
      phase = 'idle';
    }
  };

  const dispose = () => {
    disposed = true;
    phase = 'idle';
  };

  const syncModalState = (modalOpen: boolean) => {
    if (disposed) return;
    if (modalOpen) {
      phase = 'modal-open';
      return;
    }
    // Preserve pending-open lock across delayed commits; only unlock after modal closes.
    if (phase === 'modal-open') {
      phase = 'idle';
    }
  };

  const activate = (
    source: HotspotActivationSource,
    activateOptions: {
      gestureValid?: boolean;
      inputMethod?: ProfileTriggerRequest['inputMethod'];
    } = {},
  ): HotspotActivationResult => {
    if (disposed) {
      return { accepted: false, reason: 'disposed' };
    }
    if (phase === 'pending-open') {
      return { accepted: false, reason: 'pending-activation' };
    }
    if (phase === 'modal-open' || options.isModalOpen()) {
      return { accepted: false, reason: 'modal-open' };
    }
    if (!isProfileValid(hotspot.profileId)) {
      return { accepted: false, reason: 'invalid-profile' };
    }
    if (options.isJoystickOwned()) {
      return { accepted: false, reason: 'joystick-owned' };
    }
    if (source === 'keyboard-e' && !options.isViewportKeyboardFocused()) {
      return { accepted: false, reason: 'viewport-unfocused' };
    }
    if (
      (source === 'marker-click' || source === 'marker-tap') &&
      activateOptions.gestureValid === false
    ) {
      return { accepted: false, reason: 'invalid-gesture' };
    }

    // Recompute current player-to-hotspot distance dynamically on every activation attempt.
    const pos = options.getPlayerPosition();
    if (!isWithinHotspotRange(pos.x, pos.z, hotspot)) {
      return { accepted: false, reason: 'out-of-range' };
    }

    phase = 'pending-open';

    if (source === 'native-button') {
      options.ensureButtonFocusForButtonTrigger();
    } else {
      options.ensureViewportFocusForSceneTrigger();
    }

    const inputMethod: ProfileTriggerRequest['inputMethod'] =
      source === 'keyboard-e'
        ? 'keyboard'
        : source === 'marker-tap'
          ? 'touch'
          : source === 'marker-click'
            ? 'click'
            : activateOptions.inputMethod ?? 'click';

    let acceptedByHost = false;
    try {
      acceptedByHost = options.onOpenProfile({
        profileId: hotspot.profileId,
        inputMethod,
      }) === true;
    } catch (err) {
      phase = 'idle';
      throw err;
    }

    if (!acceptedByHost) {
      phase = 'idle';
      return { accepted: false, reason: 'host-rejected' };
    }

    options.onClearInputsForModalOpen();
    return { accepted: true, reason: null };
  };

  return {
    activate,
    syncModalState,
    rejectPending,
    resetPending,
    dispose,
    isPending: () => phase === 'pending-open',
    isDisposed: () => disposed,
  };
}
