import {
  PHASE0_WORLD,
} from '../world/phase0World';
import {
  compileWorldRuntime,
  type ResolvedWorldPlacement,
} from '../engine/worldRuntime';
import type {
  LocalColliderBox,
  StaticColliderBox,
} from '../engine/collision';
import type { WorldPlacement } from '../types/world';

export type StreetAssetCategory = WorldPlacement['category'];

export interface StreetPlacement {
  id: string;
  assetPath: string;
  category: StreetAssetCategory;
  position: readonly [number, number, number];
  rotationY?: number;
  scale: number;
}

const compiledPhase0 = compileWorldRuntime(PHASE0_WORLD);

function toStreetPlacement(entry: ResolvedWorldPlacement): StreetPlacement {
  return {
    id: entry.id,
    assetPath: entry.assetUrl,
    category: entry.category,
    position: entry.position,
    rotationY: entry.rotationY,
    scale: entry.scale,
  };
}

// Compatibility exports derived strictly from the canonical Phase 0 WorldDefinition.
export const STREET_PLACEMENTS: readonly StreetPlacement[] =
  compiledPhase0.placements.map(toStreetPlacement);

export const UNIQUE_STREET_ASSET_PATHS: readonly string[] =
  compiledPhase0.uniqueStreetAssetUrls;

export const STREET_COLLIDER_SPECS: Readonly<
  Record<string, LocalColliderBox | undefined>
> = Object.fromEntries(
  Object.values(PHASE0_WORLD.assets)
    .filter((asset): asset is { url: string; collision: LocalColliderBox } =>
      Boolean(asset.collision),
    )
    .map((asset) => [asset.url, asset.collision]),
);

export const STREET_STATIC_COLLIDERS: readonly StaticColliderBox[] =
  compiledPhase0.staticColliders;
