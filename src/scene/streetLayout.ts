import {
  buildStaticColliders,
  type LocalColliderBox,
  type StaticColliderBox,
} from '../engine/collision';

export type StreetAssetCategory = 'building' | 'road' | 'prop' | 'nature';

export interface StreetPlacement {
  id: string;
  assetPath: string;
  category: StreetAssetCategory;
  position: readonly [number, number, number];
  rotationY?: number;
  scale: number;
}

/**
 * Measured native bounding boxes (meters/units in source GLB):
 * - Roads & tiles: 1.0 x 0.02 x 1.0, minY = 0.0
 * - Buildings a..d: ~0.84-0.97 x 0.893-1.293 x 0.90-1.09, minY = 0.0
 * - Building e: 1.64 x 0.893 x 1.008, minY = 0.0
 * - Props: light-curved h=0.675, traffic-light h=0.515, road-sign-street h=0.475,
 *   dumpster h=0.209, construction-barrier h=0.130, minY = 0.0
 * - Nature: tree_default h=1.708, tree_oak h=1.226, tree_simple h=1.519,
 *   plant_bush h=0.244, minY = -0.05 (shifted up by 0.05 * scale to rest flush)
 */
const TILE_SIZE = 8;
const TILE_SCALE = 8;
const TILE_TOP_Y = 0.02 * TILE_SCALE; // 0.16m top surface of road/pavement tiles
const PROP_SCALE = 8;
const DUMPSTER_SCALE = 5.5;

const natureY = (scale: number): number => TILE_TOP_Y + 0.05 * scale;

export const STREET_PLACEMENTS: readonly StreetPlacement[] = [
  // Center roadway (z = 0, running along X from -16 to +16)
  {
    id: 'road-end-west',
    assetPath: '/assets/models/roads/road-end.glb',
    category: 'road',
    position: [-2 * TILE_SIZE, 0, 0],
    rotationY: Math.PI / 2,
    scale: TILE_SCALE,
  },
  {
    id: 'road-straight-west',
    assetPath: '/assets/models/roads/road-straight.glb',
    category: 'road',
    position: [-1 * TILE_SIZE, 0, 0],
    rotationY: Math.PI / 2,
    scale: TILE_SCALE,
  },
  {
    id: 'road-crossing-center',
    assetPath: '/assets/models/roads/road-crossing.glb',
    category: 'road',
    position: [0, 0, 0],
    rotationY: Math.PI / 2,
    scale: TILE_SCALE,
  },
  {
    id: 'road-intersection-east',
    assetPath: '/assets/models/roads/road-intersection.glb',
    category: 'road',
    position: [1 * TILE_SIZE, 0, 0],
    rotationY: -Math.PI / 2,
    scale: TILE_SCALE,
  },
  {
    id: 'road-end-east',
    assetPath: '/assets/models/roads/road-end.glb',
    category: 'road',
    position: [2 * TILE_SIZE, 0, 0],
    rotationY: -Math.PI / 2,
    scale: TILE_SCALE,
  },
  {
    id: 'road-side-stub-north',
    assetPath: '/assets/models/roads/road-end.glb',
    category: 'road',
    position: [1 * TILE_SIZE, 0, -1 * TILE_SIZE],
    rotationY: Math.PI,
    scale: TILE_SCALE,
  },

  // North & south pavement / plot tiles (z = -8, -16 and z = +8)
  ...[-2, -1, 0, 2].map((gx): StreetPlacement => ({
    id: `pavement-north-${gx}`,
    assetPath: '/assets/models/roads/tile-low.glb',
    category: 'road',
    position: [gx * TILE_SIZE, 0, -1 * TILE_SIZE],
    scale: TILE_SCALE,
  })),
  ...[-2, -1, 0, 1, 2].map((gx): StreetPlacement => ({
    id: `plot-north-${gx}`,
    assetPath: '/assets/models/roads/tile-low.glb',
    category: 'road',
    position: [gx * TILE_SIZE, 0, -2 * TILE_SIZE],
    scale: TILE_SCALE,
  })),
  ...[-2, -1, 0, 1, 2].map((gx): StreetPlacement => ({
    id: `pavement-south-${gx}`,
    assetPath: gx === 0 ? '/assets/models/roads/road-square.glb' : '/assets/models/roads/tile-low.glb',
    category: 'road',
    position: [gx * TILE_SIZE, 0, 1 * TILE_SIZE],
    scale: TILE_SCALE,
  })),

  // Five distinct commercial buildings positioned flush on TILE_TOP_Y
  {
    id: 'building-a-west',
    assetPath: '/assets/models/buildings/building-a.glb',
    category: 'building',
    position: [-16.0, TILE_TOP_Y, -10.5],
    rotationY: 0,
    scale: TILE_SCALE,
  },
  {
    id: 'building-b-midwest',
    assetPath: '/assets/models/buildings/building-b.glb',
    category: 'building',
    position: [-8.0, TILE_TOP_Y, -10.5],
    rotationY: 0,
    scale: TILE_SCALE,
  },
  {
    id: 'building-e-center',
    assetPath: '/assets/models/buildings/building-e.glb',
    category: 'building',
    position: [1.0, TILE_TOP_Y, -15.5],
    rotationY: 0,
    scale: TILE_SCALE,
  },
  {
    id: 'building-c-east',
    assetPath: '/assets/models/buildings/building-c.glb',
    category: 'building',
    position: [15.5, TILE_TOP_Y, -10.5],
    rotationY: 0,
    scale: TILE_SCALE,
  },
  {
    id: 'building-d-southwest',
    assetPath: '/assets/models/buildings/building-d.glb',
    category: 'building',
    position: [-13.5, TILE_TOP_Y, 9.5],
    rotationY: Math.PI,
    scale: TILE_SCALE,
  },

  // Trees & bushes (Nature Kit; minY = -0.05 compensated via natureY)
  {
    id: 'tree-default-nw',
    assetPath: '/assets/models/nature/tree_default.glb',
    category: 'nature',
    position: [-11.3, natureY(3.8), -6.3],
    scale: 3.8,
  },
  {
    id: 'tree-oak-ne',
    assetPath: '/assets/models/nature/tree_oak.glb',
    category: 'nature',
    position: [12.8, natureY(4.2), -6.5],
    scale: 4.2,
  },
  {
    id: 'tree-simple-se',
    assetPath: '/assets/models/nature/tree_simple.glb',
    category: 'nature',
    position: [11.5, natureY(3.6), 7.5],
    scale: 3.6,
  },
  {
    id: 'tree-default-sw',
    assetPath: '/assets/models/nature/tree_default.glb',
    category: 'nature',
    position: [-5.5, natureY(3.5), 8.2],
    scale: 3.5,
  },
  {
    id: 'bush-north-1',
    assetPath: '/assets/models/nature/plant_bush.glb',
    category: 'nature',
    position: [-3.0, natureY(3.2), -6.2],
    scale: 3.2,
  },
  {
    id: 'bush-south-1',
    assetPath: '/assets/models/nature/plant_bush.glb',
    category: 'nature',
    position: [3.6, natureY(3.2), 6.2],
    scale: 3.2,
  },

  // Street props (City Kit Roads scale = 8 except dumpster = 5.5)
  {
    id: 'lamp-north-west',
    assetPath: '/assets/models/props/light-curved.glb',
    category: 'prop',
    position: [-11.5, TILE_TOP_Y, -4.6],
    rotationY: Math.PI,
    scale: PROP_SCALE,
  },
  {
    id: 'lamp-north-east',
    assetPath: '/assets/models/props/light-curved.glb',
    category: 'prop',
    position: [3.2, TILE_TOP_Y, -4.6],
    rotationY: Math.PI,
    scale: PROP_SCALE,
  },
  {
    id: 'lamp-south-mid',
    assetPath: '/assets/models/props/light-curved.glb',
    category: 'prop',
    position: [-4.5, TILE_TOP_Y, 4.6],
    rotationY: 0,
    scale: PROP_SCALE,
  },
  {
    id: 'traffic-light-intersection',
    assetPath: '/assets/models/props/traffic-light.glb',
    category: 'prop',
    position: [4.2, TILE_TOP_Y, 4.5],
    rotationY: -Math.PI / 2,
    scale: PROP_SCALE,
  },
  {
    id: 'street-sign-intersection',
    assetPath: '/assets/models/props/road-sign-street.glb',
    category: 'prop',
    position: [12.0, TILE_TOP_Y, 4.5],
    rotationY: Math.PI,
    scale: PROP_SCALE,
  },
  {
    id: 'dumpster-alley',
    assetPath: '/assets/models/props/dumpster.glb',
    category: 'prop',
    position: [-11.0, TILE_TOP_Y, -13.2],
    rotationY: Math.PI / 2,
    scale: DUMPSTER_SCALE,
  },
  {
    id: 'barrier-east-end',
    assetPath: '/assets/models/props/construction-barrier.glb',
    category: 'prop',
    position: [18.5, TILE_TOP_Y, 0],
    rotationY: Math.PI / 2,
    scale: PROP_SCALE,
  },
];

export const UNIQUE_STREET_ASSET_PATHS: readonly string[] = Array.from(
  new Set(STREET_PLACEMENTS.map((item) => item.assetPath)),
);

/**
 * Ground-level (player-height) local XZ bounds measured directly from the source GLB assets.
 * Walkable ground tiles, low bushes, elevated lamp/sign overhangs, and tree canopies are excluded.
 */
export const STREET_COLLIDER_SPECS: Readonly<
  Record<string, LocalColliderBox | undefined>
> = {
  '/assets/models/buildings/building-a.glb': {
    centerX: 0,
    centerZ: 0.05,
    halfX: 0.4418,
    halfZ: 0.42,
  },
  '/assets/models/buildings/building-b.glb': {
    centerX: 0.065,
    centerZ: 0,
    halfX: 0.42,
    halfZ: 0.47,
  },
  '/assets/models/buildings/building-c.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.4418,
    halfZ: 0.545,
  },
  '/assets/models/buildings/building-d.glb': {
    centerX: 0,
    centerZ: -0.01,
    halfX: 0.42,
    halfZ: 0.42,
  },
  '/assets/models/buildings/building-e.glb': {
    centerX: 0,
    centerZ: 0.0139,
    halfX: 0.82,
    halfZ: 0.49,
  },
  '/assets/models/props/light-curved.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.025,
    halfZ: 0.025,
  },
  '/assets/models/props/traffic-light.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.045,
    halfZ: 0.045,
  },
  '/assets/models/props/road-sign-street.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.025,
    halfZ: 0.025,
  },
  '/assets/models/props/dumpster.glb': {
    centerX: 0.0075,
    centerZ: 0,
    halfX: 0.1375,
    halfZ: 0.185,
  },
  '/assets/models/props/construction-barrier.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.06775,
    halfZ: 0.1125,
  },
  '/assets/models/nature/tree_default.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.0688,
    halfZ: 0.0688,
  },
  '/assets/models/nature/tree_oak.glb': {
    centerX: -0.0149,
    centerZ: 0,
    halfX: 0.1912,
    halfZ: 0.187,
  },
  '/assets/models/nature/tree_simple.glb': {
    centerX: 0,
    centerZ: 0,
    halfX: 0.0405,
    halfZ: 0.0405,
  },
};

export const STREET_STATIC_COLLIDERS: readonly StaticColliderBox[] =
  buildStaticColliders(STREET_PLACEMENTS, STREET_COLLIDER_SPECS);
