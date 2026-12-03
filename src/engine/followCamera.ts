export interface CameraPoint3D {
  x: number;
  y: number;
  z: number;
}

export const FOLLOW_CAMERA_OFFSET: readonly [number, number, number] = [0, 4.6, 8.6];
export const FOLLOW_TARGET_HEIGHT_OFFSET = 1.25;
export const FOLLOW_CAMERA_SMOOTHING_RATE = 7.5;

export function computeExponentialAlpha(
  deltaS: number,
  smoothingRate: number = FOLLOW_CAMERA_SMOOTHING_RATE,
): number {
  const dt = Math.max(deltaS, 0);
  if (dt === 0) return 0;
  return 1 - Math.exp(-smoothingRate * dt);
}

export function computeFollowCameraTargets(
  playerX: number,
  playerY: number,
  playerZ: number,
  outPos: CameraPoint3D,
  outTarget: CameraPoint3D,
): void {
  outPos.x = playerX + FOLLOW_CAMERA_OFFSET[0];
  outPos.y = playerY + FOLLOW_CAMERA_OFFSET[1];
  outPos.z = playerZ + FOLLOW_CAMERA_OFFSET[2];

  outTarget.x = playerX;
  outTarget.y = playerY + FOLLOW_TARGET_HEIGHT_OFFSET;
  outTarget.z = playerZ;
}

export function stepFollowCamera(
  currentPos: CameraPoint3D,
  currentTarget: CameraPoint3D,
  playerX: number,
  playerY: number,
  playerZ: number,
  deltaS: number,
  smoothingRate: number = FOLLOW_CAMERA_SMOOTHING_RATE,
): void {
  const alpha = computeExponentialAlpha(deltaS, smoothingRate);
  if (alpha === 0) return;

  const desiredPosX = playerX + FOLLOW_CAMERA_OFFSET[0];
  const desiredPosY = playerY + FOLLOW_CAMERA_OFFSET[1];
  const desiredPosZ = playerZ + FOLLOW_CAMERA_OFFSET[2];

  const desiredTargetX = playerX;
  const desiredTargetY = playerY + FOLLOW_TARGET_HEIGHT_OFFSET;
  const desiredTargetZ = playerZ;

  currentPos.x += (desiredPosX - currentPos.x) * alpha;
  currentPos.y += (desiredPosY - currentPos.y) * alpha;
  currentPos.z += (desiredPosZ - currentPos.z) * alpha;

  currentTarget.x += (desiredTargetX - currentTarget.x) * alpha;
  currentTarget.y += (desiredTargetY - currentTarget.y) * alpha;
  currentTarget.z += (desiredTargetZ - currentTarget.z) * alpha;
}
