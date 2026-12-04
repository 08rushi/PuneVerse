import type { WorldDefinition, WorldSpawn } from '../types/world';

const modelUrl = /^\/(?:[a-z\d_.-]+\/)*[a-z\d_.-]+\.(?:glb|gltf)$/i;
const rgbHex = /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i;
const categories: readonly string[] = ['building', 'road', 'prop', 'nature'];

function nonempty(value: string) {
  return typeof value === 'string' && value.trim().length > 0;
}

function finiteTuple(value: readonly number[], size: number) {
  return Array.isArray(value) && value.length === size && Array.from(value).every(Number.isFinite);
}

function validColor(value: string) {
  return typeof value === 'string' && !/\s/.test(value) && rgbHex.test(value);
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0;
}

function nonnegative(value: number) {
  return Number.isFinite(value) && value >= 0;
}

/** Validate typed world data without resolving files or computing collision geometry. */
export function validateWorld(world: WorldDefinition): readonly string[] {
  const errors: string[] = [];

  function requireId(value: string, field: string, seen?: Set<string>) {
    if (!nonempty(value) || /\s/.test(value)) {
      errors.push(`${field} must be a nonempty ID without whitespace`);
    } else if (seen?.has(value)) {
      errors.push(`${field} duplicates ID "${value}"`);
    } else {
      seen?.add(value);
    }
  }

  function requireAsset(id: string, field: string) {
    requireId(id, field);
    if (!Object.prototype.hasOwnProperty.call(world.assets, id) || !world.assets[id]) {
      errors.push(`${field} must reference an own asset entry: "${id}"`);
    }
  }

  requireId(world.id, 'id');
  if (!nonempty(world.name)) errors.push('name must be nonempty');

  const { minX, maxX, minZ, maxZ } = world.bounds;
  if (![minX, maxX, minZ, maxZ].every(Number.isFinite) || minX >= maxX || minZ >= maxZ) {
    errors.push('bounds must have finite and strictly ordered X and Z limits');
  }

  const spawnIds = new Set<string>();
  function validateSpawn(spawn: WorldSpawn | undefined, field: string) {
    if (!spawn) {
      errors.push(`${field} is required`);
      return;
    }
    requireId(spawn.id, `${field}.id`, spawnIds);
    if (!finiteTuple(spawn.position, 3) || !Number.isFinite(spawn.yaw)) {
      errors.push(`${field} must have a finite XYZ position and yaw`);
    }
  }

  validateSpawn(world.defaultSpawn, 'defaultSpawn');
  if (!Array.isArray(world.fallbackSpawns)) {
    errors.push('fallbackSpawns must be an ordered array');
  } else {
    for (const [index, spawn] of world.fallbackSpawns.entries()) {
      validateSpawn(spawn, `fallbackSpawns[${index}]`);
    }
  }

  for (const [id, asset] of Object.entries(world.assets)) {
    const field = `assets[${JSON.stringify(id)}]`;
    requireId(id, `${field} key`);
    if (!asset || typeof asset.url !== 'string' || /\s/.test(asset.url) || !modelUrl.test(asset.url) ||
        asset.url.split('/').some((segment) => segment === '.' || segment === '..')) {
      errors.push(`${field}.url must be a root-relative local .glb or .gltf URL without traversal`);
    }
    const collision = asset?.collision;
    if (collision !== undefined && (!collision ||
        !Number.isFinite(collision.centerX) || !Number.isFinite(collision.centerZ) ||
        !positive(collision.halfX) || !positive(collision.halfZ))) {
      errors.push(`${field}.collision must have finite offsets and positive finite half-extents`);
    }
  }
  requireAsset(world.playerAssetId, 'playerAssetId');

  const placementIds = new Set<string>();
  world.placements.forEach((placement, index) => {
    const field = `placements[${index}]`;
    requireId(placement.id, `${field}.id`, placementIds);
    requireAsset(placement.assetId, `${field}.assetId`);
    if (!categories.includes(placement.category)) errors.push(`${field}.category is invalid`);
    if (!finiteTuple(placement.position, 3) ||
        (placement.rotationY !== undefined && !Number.isFinite(placement.rotationY)) ||
        !positive(placement.scale)) {
      errors.push(`${field} must have finite transforms and a positive finite scale`);
    }
  });

  const { ground, lighting } = world;
  if (!Number.isFinite(ground.surfaceY)) errors.push('ground.surfaceY must be finite');
  if (!finiteTuple(ground.plane.position, 3) || !finiteTuple(ground.plane.size, 2) ||
      !ground.plane.size.every(positive) || !validColor(ground.plane.color)) {
    errors.push('ground.plane must have a finite position, positive dimensions and an RGB hex color');
  }
  if (!validColor(lighting.backgroundColor)) {
    errors.push('lighting.backgroundColor must be an RGB hex color');
  }
  if (!validColor(lighting.hemisphere.skyColor) || !validColor(lighting.hemisphere.groundColor) ||
      !nonnegative(lighting.hemisphere.intensity)) {
    errors.push('lighting.hemisphere must have RGB hex colors and a nonnegative finite intensity');
  }
  if (!finiteTuple(lighting.directional.position, 3) || !nonnegative(lighting.directional.intensity) ||
      typeof lighting.directional.castShadow !== 'boolean') {
    errors.push('lighting.directional must have a finite position, nonnegative finite intensity and boolean castShadow');
  }

  const hotspotIds = new Set<string>();
  world.profileHotspots.forEach((hotspot, index) => {
    const field = `profileHotspots[${index}]`;
    requireId(hotspot.id, `${field}.id`, hotspotIds);
    requireId(hotspot.profileId, `${field}.profileId`);
    if (!nonempty(hotspot.label)) errors.push(`${field}.label must be nonempty`);
    if (![hotspot.x, hotspot.y, hotspot.z].every(Number.isFinite) || !positive(hotspot.interactionRadius)) {
      errors.push(`${field} must have a finite position and a positive finite interaction radius`);
    }
  });

  return errors;
}
