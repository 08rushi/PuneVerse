/** World coordinates in metres: +Y up, XZ movement, -Z north. */
export type WorldPosition = readonly [x: number, y: number, z: number];

export interface WorldBounds2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** Unscaled asset-local offsets and half-extents on XZ. */
export interface LocalColliderBox {
  readonly centerX: number;
  readonly centerZ: number;
  readonly halfX: number;
  readonly halfZ: number;
}

export interface WorldSpawn {
  readonly id: string;
  /** Player foot position before model-origin and scale compensation. */
  readonly position: WorldPosition;
  /** Radians about +Y. The current model faces +Z at zero, +X at π/2, and north at π. */
  readonly yaw: number;
}

export interface WorldAsset {
  /** Root-relative public model URL, including the file extension. */
  readonly url: string;
  readonly collision?: LocalColliderBox;
}

export interface WorldPlacement {
  readonly id: string;
  readonly assetId: string;
  readonly category: 'building' | 'road' | 'prop' | 'nature';
  readonly position: WorldPosition;
  /** Radians about +Y. Defaults to zero. */
  readonly rotationY?: number;
  /** Positive uniform scale. */
  readonly scale: number;
}

export interface WorldGround {
  /** Walkable surface height, independent of the horizontal render plane. */
  readonly surfaceY: number;
  readonly plane: {
    readonly position: WorldPosition;
    readonly size: readonly [widthX: number, depthZ: number];
    readonly color: string;
  };
}

export interface WorldLighting {
  readonly backgroundColor: string;
  readonly hemisphere: {
    readonly skyColor: string;
    readonly groundColor: string;
    readonly intensity: number;
  };
  readonly directional: {
    readonly position: WorldPosition;
    readonly intensity: number;
    readonly castShadow: boolean;
  };
}

export interface ProfileHotspotSpec {
  readonly id: string;
  readonly profileId: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Activation radius in metres, measured on XZ. */
  readonly interactionRadius: number;
}

export interface WorldDefinition {
  readonly id: string;
  readonly name: string;
  readonly bounds: WorldBounds2D;
  readonly defaultSpawn: WorldSpawn;
  /** Candidate order is significant. An empty list is valid. */
  readonly fallbackSpawns: readonly WorldSpawn[];
  readonly assets: Readonly<Record<string, WorldAsset>>;
  readonly playerAssetId: string;
  readonly placements: readonly WorldPlacement[];
  readonly ground: WorldGround;
  readonly lighting: WorldLighting;
  readonly profileHotspots: readonly ProfileHotspotSpec[];
}
