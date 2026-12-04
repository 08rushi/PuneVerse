import {
  PLAYER_COLLISION_RADIUS,
  clampCoordinate,
  resolveSweptCircleAabbMovement,
  type StaticColliderBox,
  type WorldBounds2D,
} from './collision';
import type { MovementInputAxes } from './keyboardInput';
import { PHASE0_WORLD } from '../world/phase0World';

export type { WorldBounds2D };
export type LocomotionState = 'idle' | 'walk';

export interface PlayerMotionState {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface PlayerStepResult {
  moved: boolean;
  locomotion: LocomotionState;
  displacement: number;
  valid: boolean;
  recovered: boolean;
}

export const WALK_SPEED_MPS = 3.0;
export const MAX_SIM_DELTA_S = 0.05;
export const YAW_SMOOTHING_RATE = 12;
export const DISPLACEMENT_EPSILON = 1e-4;

// Compatibility export derived from canonical Phase 0 world definition.
export const PROTOTYPE_WORLD_BOUNDS: WorldBounds2D = PHASE0_WORLD.bounds;

export function clampValue(value: number, min: number, max: number): number {
  return clampCoordinate(value, min, max);
}

export function normalizeAngleRad(angle: number): number {
  let wrapped = (angle + Math.PI) % (2 * Math.PI);
  if (wrapped < 0) wrapped += 2 * Math.PI;
  return wrapped - Math.PI;
}

export function shortestAngleDelta(fromRad: number, toRad: number): number {
  return normalizeAngleDelta(toRad - fromRad);
}

function normalizeAngleDelta(delta: number): number {
  let wrapped = (delta + Math.PI) % (2 * Math.PI);
  if (wrapped <= 0) wrapped += 2 * Math.PI;
  return wrapped - Math.PI;
}

export function stepPlayerMovement(
  state: PlayerMotionState,
  input: MovementInputAxes,
  cameraForwardX: number,
  cameraForwardZ: number,
  rawDeltaS: number,
  bounds: WorldBounds2D = PROTOTYPE_WORLD_BOUNDS,
  colliders: readonly StaticColliderBox[] = [],
  playerRadius: number = PLAYER_COLLISION_RADIUS,
): PlayerStepResult {
  const dt = Math.min(Math.max(rawDeltaS, 0), MAX_SIM_DELTA_S);
  if (dt === 0) {
    return {
      moved: false,
      locomotion: 'idle',
      displacement: 0,
      valid: true,
      recovered: false,
    };
  }

  const inputMag = Math.min(Math.hypot(input.forward, input.right), 1);
  if (inputMag <= 1e-6) {
    const recoveredCheck = resolveSweptCircleAabbMovement(
      state.x,
      state.z,
      state.x,
      state.z,
      playerRadius,
      colliders,
      bounds,
    );
    state.x = recoveredCheck.x;
    state.z = recoveredCheck.z;
    return {
      moved: false,
      locomotion: 'idle',
      displacement: 0,
      valid: recoveredCheck.valid,
      recovered: recoveredCheck.recovered,
    };
  }

  // Project camera forward onto XZ plane; fallback to -Z if near-vertical.
  const camLen = Math.hypot(cameraForwardX, cameraForwardZ);
  const fx = camLen > 1e-5 ? cameraForwardX / camLen : 0;
  const fz = camLen > 1e-5 ? cameraForwardZ / camLen : -1;
  // Right-handed Y-up: forward x up(0,1,0) = (-fz, 0, fx).
  const rx = -fz;
  const rz = fx;

  const rawX = fx * input.forward + rx * input.right;
  const rawZ = fz * input.forward + rz * input.right;
  const rawLen = Math.hypot(rawX, rawZ);

  if (rawLen <= 1e-6) {
    return {
      moved: false,
      locomotion: 'idle',
      displacement: 0,
      valid: true,
      recovered: false,
    };
  }

  const dirX = rawX / rawLen;
  const dirZ = rawZ / rawLen;
  const stepDistance = WALK_SPEED_MPS * inputMag * dt;

  const candidateX = state.x + dirX * stepDistance;
  const candidateZ = state.z + dirZ * stepDistance;
  const resolved = resolveSweptCircleAabbMovement(
    state.x,
    state.z,
    candidateX,
    candidateZ,
    playerRadius,
    colliders,
    bounds,
  );

  if (!resolved.valid) {
    return {
      moved: false,
      locomotion: 'idle',
      displacement: 0,
      valid: false,
      recovered: false,
    };
  }

  if (resolved.recovered) {
    // Apply explicit start-position recovery without treating it as locomotion.
    state.x = resolved.x;
    state.z = resolved.z;
    return {
      moved: false,
      locomotion: 'idle',
      displacement: 0,
      valid: true,
      recovered: true,
    };
  }

  const dispX = resolved.x - state.x;
  const dispZ = resolved.z - state.z;
  const displacement = Math.hypot(dispX, dispZ);
  const minEffectiveDisp = Math.max(DISPLACEMENT_EPSILON, stepDistance * 0.05);
  const moved = displacement > minEffectiveDisp;

  state.x = resolved.x;
  state.z = resolved.z;

  if (moved) {
    const targetYaw = Math.atan2(dispX, dispZ);
    const alpha = 1 - Math.exp(-YAW_SMOOTHING_RATE * dt);
    state.yaw = normalizeAngleRad(
      state.yaw + shortestAngleDelta(state.yaw, targetYaw) * alpha,
    );
  }

  return {
    moved,
    locomotion: moved ? 'walk' : 'idle',
    displacement,
    valid: true,
    recovered: false,
  };
}
