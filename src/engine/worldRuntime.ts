import type {
  ProfileHotspotSpec,
  WorldBounds2D,
  WorldDefinition,
  WorldGround,
  WorldLighting,
  WorldPlacement,
  WorldSpawn,
} from '../types/world';
import {
  PLAYER_COLLISION_RADIUS,
  resolveSafeSpawnPosition,
  transformLocalBoxToWorldAabb,
  type StaticColliderBox,
} from './collision';
import {
  validateHotspotPlacement,
  type HotspotPlacementValidation,
} from './profileHotspot';

export interface ResolvedWorldPlacement {
  readonly id: string;
  readonly assetId: string;
  readonly assetUrl: string;
  readonly category: WorldPlacement['category'];
  readonly position: readonly [number, number, number];
  readonly rotationY: number;
  readonly scale: number;
}

export interface ResolvedWorldSpawn {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  readonly valid: boolean;
  readonly usedFallback: boolean;
  readonly reason: string | null;
}

export interface CompiledWorldRuntime {
  readonly worldId: string;
  readonly worldName: string;
  readonly bounds: WorldBounds2D;
  readonly playerAssetUrl: string;
  readonly ground: WorldGround;
  readonly lighting: WorldLighting;
  readonly placements: readonly ResolvedWorldPlacement[];
  readonly uniqueStreetAssetUrls: readonly string[];
  readonly preloadAssetUrls: readonly string[];
  readonly staticColliders: readonly StaticColliderBox[];
  readonly spawn: ResolvedWorldSpawn;
  readonly spawnFallbacks: readonly WorldSpawn[];
  readonly profileHotspot: ProfileHotspotSpec | null;
  readonly hotspotPlacement: HotspotPlacementValidation | null;
}

function assertValidWorldBounds(bounds: WorldBounds2D): void {
  if (
    !Number.isFinite(bounds.minX) ||
    !Number.isFinite(bounds.maxX) ||
    !Number.isFinite(bounds.minZ) ||
    !Number.isFinite(bounds.maxZ) ||
    bounds.minX >= bounds.maxX ||
    bounds.minZ >= bounds.maxZ
  ) {
    throw new Error('World bounds must be finite with min < max on X and Z.');
  }
}

function lookupOwnAsset(
  assets: WorldDefinition['assets'],
  assetId: string,
): WorldDefinition['assets'][string] | undefined {
  return Object.prototype.hasOwnProperty.call(assets, assetId)
    ? assets[assetId]
    : undefined;
}

function clonePosition(
  pos: readonly [number, number, number],
): readonly [number, number, number] {
  return [pos[0], pos[1], pos[2]];
}

function resolveWorldSpawnSelection(
  world: WorldDefinition,
  staticColliders: readonly StaticColliderBox[],
  bounds: WorldBounds2D,
  playerRadius: number,
): ResolvedWorldSpawn {
  const defaultSpawn = world.defaultSpawn;
  const fallbackCoords: (readonly [number, number])[] = world.fallbackSpawns.map(
    (entry) => [entry.position[0], entry.position[2]],
  );

  const safe = resolveSafeSpawnPosition(
    defaultSpawn.position[0],
    defaultSpawn.position[2],
    playerRadius,
    staticColliders,
    bounds,
    fallbackCoords,
  );

  if (!safe.usedFallback) {
    return {
      id: defaultSpawn.id,
      x: safe.x,
      y: defaultSpawn.position[1],
      z: safe.z,
      yaw: defaultSpawn.yaw,
      valid: safe.valid,
      usedFallback: false,
      reason: safe.reason,
    };
  }

  const matchedFallback = world.fallbackSpawns.find(
    (entry) => entry.position[0] === safe.x && entry.position[2] === safe.z,
  );

  return {
    id: matchedFallback ? matchedFallback.id : `${defaultSpawn.id}-recovered`,
    x: safe.x,
    y: matchedFallback ? matchedFallback.position[1] : defaultSpawn.position[1],
    z: safe.z,
    yaw: matchedFallback ? matchedFallback.yaw : defaultSpawn.yaw,
    valid: safe.valid,
    usedFallback: true,
    reason: safe.reason,
  };
}

/**
 * Compiles a declarative WorldDefinition into immutable runtime placements,
 * static XZ colliders, unique asset lists, validated spawn coordinates, and
 * the Batch 1 profile hotspot without mutating source configuration.
 */
export function compileWorldRuntime(
  world: WorldDefinition,
  playerRadius: number = PLAYER_COLLISION_RADIUS,
): CompiledWorldRuntime {
  assertValidWorldBounds(world.bounds);

  const playerAsset = lookupOwnAsset(world.assets, world.playerAssetId);
  if (!playerAsset || playerAsset.url.trim().length === 0) {
    throw new Error(
      `World "${world.id}" references missing or empty playerAssetId "${world.playerAssetId}".`,
    );
  }

  if (world.profileHotspots.length > 1) {
    throw new Error(
      `World "${world.id}" defines ${world.profileHotspots.length} profile hotspots; Batch 1 supports 0 or 1 profile hotspot.`,
    );
  }

  const bounds: WorldBounds2D = {
    minX: world.bounds.minX,
    maxX: world.bounds.maxX,
    minZ: world.bounds.minZ,
    maxZ: world.bounds.maxZ,
  };

  const placements: ResolvedWorldPlacement[] = [];
  const staticColliders: StaticColliderBox[] = [];
  const streetUrlsSeen = new Set<string>();
  const uniqueStreetAssetUrls: string[] = [];

  for (let i = 0; i < world.placements.length; i += 1) {
    const entry = world.placements[i];
    const asset = lookupOwnAsset(world.assets, entry.assetId);
    if (!asset || asset.url.trim().length === 0) {
      throw new Error(
        `Placement "${entry.id}" in world "${world.id}" references missing or empty assetId "${entry.assetId}".`,
      );
    }
    if (!Number.isFinite(entry.scale) || entry.scale <= 0) {
      throw new Error(
        `Placement "${entry.id}" in world "${world.id}" must have a finite positive scale.`,
      );
    }
    const rotationY = entry.rotationY ?? 0;
    if (!Number.isFinite(rotationY)) {
      throw new Error(
        `Placement "${entry.id}" in world "${world.id}" must have finite rotationY.`,
      );
    }

    const pos = clonePosition(entry.position);
    placements.push({
      id: entry.id,
      assetId: entry.assetId,
      assetUrl: asset.url,
      category: entry.category,
      position: pos,
      rotationY,
      scale: entry.scale,
    });

    if (!streetUrlsSeen.has(asset.url)) {
      streetUrlsSeen.add(asset.url);
      uniqueStreetAssetUrls.push(asset.url);
    }

    if (asset.collision) {
      staticColliders.push(
        transformLocalBoxToWorldAabb(
          entry.id,
          asset.collision,
          pos,
          rotationY,
          entry.scale,
        ),
      );
    }
  }

  const preloadAssetUrls = streetUrlsSeen.has(playerAsset.url)
    ? [...uniqueStreetAssetUrls]
    : [...uniqueStreetAssetUrls, playerAsset.url];

  const spawn = resolveWorldSpawnSelection(
    world,
    staticColliders,
    bounds,
    playerRadius,
  );

  const sourceHotspot =
    world.profileHotspots.length === 1 ? world.profileHotspots[0] : null;
  const profileHotspot: ProfileHotspotSpec | null = sourceHotspot
    ? {
        id: sourceHotspot.id,
        profileId: sourceHotspot.profileId,
        label: sourceHotspot.label,
        x: sourceHotspot.x,
        y: sourceHotspot.y,
        z: sourceHotspot.z,
        interactionRadius: sourceHotspot.interactionRadius,
      }
    : null;

  const hotspotPlacement = profileHotspot
    ? validateHotspotPlacement(
        profileHotspot,
        staticColliders,
        bounds,
        playerRadius,
        spawn.x,
        spawn.z,
      )
    : null;

  return {
    worldId: world.id,
    worldName: world.name,
    bounds,
    playerAssetUrl: playerAsset.url,
    ground: {
      surfaceY: world.ground.surfaceY,
      plane: {
        position: clonePosition(world.ground.plane.position),
        size: [world.ground.plane.size[0], world.ground.plane.size[1]],
        color: world.ground.plane.color,
      },
    },
    lighting: {
      backgroundColor: world.lighting.backgroundColor,
      hemisphere: { ...world.lighting.hemisphere },
      directional: {
        position: clonePosition(world.lighting.directional.position),
        intensity: world.lighting.directional.intensity,
        castShadow: world.lighting.directional.castShadow,
      },
    },
    placements,
    uniqueStreetAssetUrls,
    preloadAssetUrls,
    staticColliders,
    spawn,
    spawnFallbacks: world.fallbackSpawns.map((entry) => ({
      id: entry.id,
      position: clonePosition(entry.position),
      yaw: entry.yaw,
    })),
    profileHotspot,
    hotspotPlacement,
  };
}
