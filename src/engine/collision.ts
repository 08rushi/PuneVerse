export interface WorldBounds2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface LocalColliderBox {
  readonly centerX: number;
  readonly centerZ: number;
  readonly halfX: number;
  readonly halfZ: number;
}

export interface StaticColliderBox {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface ColliderPlacementInput {
  readonly id: string;
  readonly assetPath: string;
  readonly position: readonly [number, number, number];
  readonly rotationY?: number;
  readonly scale: number;
}

export interface CollisionResolutionResult {
  readonly x: number;
  readonly z: number;
  readonly blockedX: boolean;
  readonly blockedZ: boolean;
  readonly valid: boolean;
  readonly recovered: boolean;
}

export interface SpawnValidationResult {
  readonly x: number;
  readonly z: number;
  readonly valid: boolean;
  readonly usedFallback: boolean;
  readonly reason: string | null;
}

/**
 * Validated against scaled Casual_Male.gltf torso/hip dimensions (~0.405m chest depth,
 * ~0.76m upper torso width at 1.75m character height).
 */
export const PLAYER_COLLISION_RADIUS = 0.3;
export const COLLISION_CONTACT_EPS = 1e-5;
export const COLLISION_VALIDITY_EPS = 1e-4;

export function clampCoordinate(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Transforms a local XZ ground-level bounding box by scale, Y-rotation (Right-Handed Y-up),
 * and world translation into a world-space XZ AABB.
 */
export function transformLocalBoxToWorldAabb(
  id: string,
  localBox: LocalColliderBox,
  position: readonly [number, number, number],
  rotationY: number,
  scale: number,
): StaticColliderBox {
  const cos = Math.cos(rotationY);
  const sin = Math.sin(rotationY);

  const scaledCx = localBox.centerX * scale;
  const scaledCz = localBox.centerZ * scale;

  // R_y(theta) * (lx, 0, lz) = (cos*lx + sin*lz, 0, -sin*lx + cos*lz)
  const worldCenterX = position[0] + cos * scaledCx + sin * scaledCz;
  const worldCenterZ = position[2] - sin * scaledCx + cos * scaledCz;

  const scaledHx = Math.abs(localBox.halfX * scale);
  const scaledHz = Math.abs(localBox.halfZ * scale);

  const worldHalfX = Math.abs(cos) * scaledHx + Math.abs(sin) * scaledHz;
  const worldHalfZ = Math.abs(sin) * scaledHx + Math.abs(cos) * scaledHz;

  return {
    id,
    minX: worldCenterX - worldHalfX,
    maxX: worldCenterX + worldHalfX,
    minZ: worldCenterZ - worldHalfZ,
    maxZ: worldCenterZ + worldHalfZ,
  };
}

export function buildStaticColliders(
  placements: readonly ColliderPlacementInput[],
  localBoxByAssetPath: Readonly<Record<string, LocalColliderBox | undefined>>,
): readonly StaticColliderBox[] {
  const colliders: StaticColliderBox[] = [];
  for (const placement of placements) {
    const localBox = localBoxByAssetPath[placement.assetPath];
    if (!localBox) continue;
    colliders.push(
      transformLocalBoxToWorldAabb(
        placement.id,
        localBox,
        placement.position,
        placement.rotationY ?? 0,
        placement.scale,
      ),
    );
  }
  return colliders;
}

export function squaredDistancePointToAabb(
  px: number,
  pz: number,
  box: StaticColliderBox,
): number {
  const clampedX = clampCoordinate(px, box.minX, box.maxX);
  const clampedZ = clampCoordinate(pz, box.minZ, box.maxZ);
  const dx = px - clampedX;
  const dz = pz - clampedZ;
  return dx * dx + dz * dz;
}

export function isWithinWorldBounds(
  x: number,
  z: number,
  bounds: WorldBounds2D,
  tolerance: number = COLLISION_VALIDITY_EPS,
): boolean {
  return (
    x >= bounds.minX - tolerance &&
    x <= bounds.maxX + tolerance &&
    z >= bounds.minZ - tolerance &&
    z <= bounds.maxZ + tolerance
  );
}

export function isPositionValid(
  x: number,
  z: number,
  radius: number,
  colliders: readonly StaticColliderBox[],
  bounds: WorldBounds2D,
  tolerance: number = COLLISION_VALIDITY_EPS,
): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
  if (!isWithinWorldBounds(x, z, bounds, tolerance)) return false;

  const minAllowed = Math.max(0, radius - tolerance);
  const minAllowedSq = minAllowed * minAllowed;
  for (let i = 0; i < colliders.length; i += 1) {
    if (squaredDistancePointToAabb(x, z, colliders[i]) < minAllowedSq) {
      return false;
    }
  }
  return true;
}

function sweepCircleAxisX(
  x0: number,
  z0: number,
  xTarget: number,
  radius: number,
  colliders: readonly StaticColliderBox[],
): number {
  const dx = xTarget - x0;
  if (Math.abs(dx) <= 1e-12) return x0;

  let bestX = xTarget;
  const radiusSq = radius * radius;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    const perpZ =
      z0 < box.minZ ? box.minZ - z0 : z0 > box.maxZ ? z0 - box.maxZ : 0;

    if (perpZ >= radius - COLLISION_CONTACT_EPS) {
      continue;
    }

    const reachX =
      perpZ === 0 ? radius : Math.sqrt(Math.max(0, radiusSq - perpZ * perpZ));
    const blockMinX = box.minX - reachX;
    const blockMaxX = box.maxX + reachX;

    if (dx > 0) {
      if (
        x0 < blockMaxX - COLLISION_CONTACT_EPS &&
        x0 <= blockMinX + COLLISION_CONTACT_EPS &&
        bestX > blockMinX
      ) {
        bestX = Math.max(x0, blockMinX);
      }
    } else if (
      x0 > blockMinX + COLLISION_CONTACT_EPS &&
      x0 >= blockMaxX - COLLISION_CONTACT_EPS &&
      bestX < blockMaxX
    ) {
      bestX = Math.min(x0, blockMaxX);
    }
  }

  return bestX;
}

function sweepCircleAxisZ(
  x0: number,
  z0: number,
  zTarget: number,
  radius: number,
  colliders: readonly StaticColliderBox[],
): number {
  const dz = zTarget - z0;
  if (Math.abs(dz) <= 1e-12) return z0;

  let bestZ = zTarget;
  const radiusSq = radius * radius;

  for (let i = 0; i < colliders.length; i += 1) {
    const box = colliders[i];
    const perpX =
      x0 < box.minX ? box.minX - x0 : x0 > box.maxX ? x0 - box.maxX : 0;

    if (perpX >= radius - COLLISION_CONTACT_EPS) {
      continue;
    }

    const reachZ =
      perpX === 0 ? radius : Math.sqrt(Math.max(0, radiusSq - perpX * perpX));
    const blockMinZ = box.minZ - reachZ;
    const blockMaxZ = box.maxZ + reachZ;

    if (dz > 0) {
      if (
        z0 < blockMaxZ - COLLISION_CONTACT_EPS &&
        z0 <= blockMinZ + COLLISION_CONTACT_EPS &&
        bestZ > blockMinZ
      ) {
        bestZ = Math.max(z0, blockMinZ);
      }
    } else if (
      z0 > blockMinZ + COLLISION_CONTACT_EPS &&
      z0 >= blockMaxZ - COLLISION_CONTACT_EPS &&
      bestZ < blockMaxZ
    ) {
      bestZ = Math.min(z0, blockMaxZ);
    }
  }

  return bestZ;
}

function pushOutCircleFromAabbs(
  startX: number,
  startZ: number,
  radius: number,
  colliders: readonly StaticColliderBox[],
  bounds: WorldBounds2D,
): { x: number; z: number } {
  let x = clampCoordinate(startX, bounds.minX, bounds.maxX);
  let z = clampCoordinate(startZ, bounds.minZ, bounds.maxZ);
  const radiusSq = radius * radius;

  for (let iter = 0; iter < 4; iter += 1) {
    let adjusted = false;
    for (let i = 0; i < colliders.length; i += 1) {
      const box = colliders[i];
      const cx = clampCoordinate(x, box.minX, box.maxX);
      const cz = clampCoordinate(z, box.minZ, box.maxZ);
      const dx = x - cx;
      const dz = z - cz;
      const distSq = dx * dx + dz * dz;

      if (distSq >= radiusSq - COLLISION_CONTACT_EPS * COLLISION_CONTACT_EPS) {
        continue;
      }

      if (distSq > 1e-12) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist + COLLISION_CONTACT_EPS;
        x += (dx / dist) * push;
        z += (dz / dist) * push;
      } else {
        // Center is inside the box; push out through nearest box edge.
        const toLeft = x - box.minX;
        const toRight = box.maxX - x;
        const toTop = z - box.minZ;
        const toBottom = box.maxZ - z;
        const minEdge = Math.min(toLeft, toRight, toTop, toBottom);
        if (minEdge === toLeft) x = box.minX - radius - COLLISION_CONTACT_EPS;
        else if (minEdge === toRight) x = box.maxX + radius + COLLISION_CONTACT_EPS;
        else if (minEdge === toTop) z = box.minZ - radius - COLLISION_CONTACT_EPS;
        else z = box.maxZ + radius + COLLISION_CONTACT_EPS;
      }

      x = clampCoordinate(x, bounds.minX, bounds.maxX);
      z = clampCoordinate(z, bounds.minZ, bounds.maxZ);
      adjusted = true;
    }
    if (!adjusted) break;
  }

  return { x, z };
}

/**
 * Resolves 2D XZ player circle movement using swept axis-separated resolution:
 * 1. Validate starting position; if invalid, attempt explicit bounded recovery or fail safely.
 * 2. Clamp candidate targets to center-limit world bounds.
 * 3. Sweep X across all static colliders (selecting nearest blocking contact with rounded corners).
 * 4. Sweep Z from the resolved X across all static colliders.
 * 5. Verify the final position remains valid; if not, retain the verified starting position
 *    (no unbounded push-out teleportation during normal movement).
 */
export function resolveSweptCircleAabbMovement(
  startX: number,
  startZ: number,
  candidateX: number,
  candidateZ: number,
  radius: number,
  colliders: readonly StaticColliderBox[],
  bounds: WorldBounds2D,
): CollisionResolutionResult {
  const startValid = isPositionValid(startX, startZ, radius, colliders, bounds);
  if (!startValid) {
    const recovered = pushOutCircleFromAabbs(
      startX,
      startZ,
      radius,
      colliders,
      bounds,
    );
    const recoveredValid = isPositionValid(
      recovered.x,
      recovered.z,
      radius,
      colliders,
      bounds,
    );
    if (recoveredValid) {
      return {
        x: recovered.x,
        z: recovered.z,
        blockedX: true,
        blockedZ: true,
        valid: true,
        recovered: true,
      };
    }
    return {
      x: startX,
      z: startZ,
      blockedX: true,
      blockedZ: true,
      valid: false,
      recovered: false,
    };
  }

  // Bounds represent player-center limits directly (no double radius subtraction).
  const clampedTargetX = clampCoordinate(candidateX, bounds.minX, bounds.maxX);
  const clampedTargetZ = clampCoordinate(candidateZ, bounds.minZ, bounds.maxZ);

  const resolvedX = sweepCircleAxisX(
    startX,
    startZ,
    clampedTargetX,
    radius,
    colliders,
  );
  const resolvedZ = sweepCircleAxisZ(
    resolvedX,
    startZ,
    clampedTargetZ,
    radius,
    colliders,
  );

  const finalX = clampCoordinate(resolvedX, bounds.minX, bounds.maxX);
  const finalZ = clampCoordinate(resolvedZ, bounds.minZ, bounds.maxZ);

  if (!isPositionValid(finalX, finalZ, radius, colliders, bounds)) {
    return {
      x: startX,
      z: startZ,
      blockedX: true,
      blockedZ: true,
      valid: true,
      recovered: false,
    };
  }

  return {
    x: finalX,
    z: finalZ,
    blockedX: Math.abs(finalX - clampedTargetX) > COLLISION_CONTACT_EPS,
    blockedZ: Math.abs(finalZ - clampedTargetZ) > COLLISION_CONTACT_EPS,
    valid: true,
    recovered: false,
  };
}

const DETERMINISTIC_SPAWN_FALLBACKS: readonly (readonly [number, number])[] = [
  [0, 6.5],
  [0, 4.5],
  [-1.5, 5.8],
  [1.5, 5.8],
  [0, 2.5],
  [-2.5, 2.5],
  [2.5, 2.5],
  [0, 0],
];

export function resolveSafeSpawnPosition(
  preferredX: number,
  preferredZ: number,
  radius: number,
  colliders: readonly StaticColliderBox[],
  bounds: WorldBounds2D,
): SpawnValidationResult {
  if (isPositionValid(preferredX, preferredZ, radius, colliders, bounds)) {
    return {
      x: preferredX,
      z: preferredZ,
      valid: true,
      usedFallback: false,
      reason: null,
    };
  }

  for (const [fx, fz] of DETERMINISTIC_SPAWN_FALLBACKS) {
    if (isPositionValid(fx, fz, radius, colliders, bounds)) {
      return {
        x: fx,
        z: fz,
        valid: true,
        usedFallback: true,
        reason: `Preferred spawn [${preferredX}, ${preferredZ}] failed collider/bounds validation; using fallback [${fx}, ${fz}].`,
      };
    }
  }

  const pushed = pushOutCircleFromAabbs(
    preferredX,
    preferredZ,
    radius,
    colliders,
    bounds,
  );
  if (isPositionValid(pushed.x, pushed.z, radius, colliders, bounds)) {
    return {
      x: pushed.x,
      z: pushed.z,
      valid: true,
      usedFallback: true,
      reason: `Preferred spawn [${preferredX}, ${preferredZ}] and preset fallbacks failed validation; recovered to [${pushed.x.toFixed(3)}, ${pushed.z.toFixed(3)}].`,
    };
  }

  return {
    x: preferredX,
    z: preferredZ,
    valid: false,
    usedFallback: true,
    reason: `Spawn validation failed: no collision-free position found near [${preferredX}, ${preferredZ}].`,
  };
}
