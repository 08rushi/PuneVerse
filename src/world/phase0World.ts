import type { WorldDefinition } from '../types/world';

const TILE_SIZE_M = 8;
const TILE_SCALE = 8;
const PAVEMENT_SURFACE_Y = 0.02 * TILE_SCALE; // 0.16m top surface across roads and sidewalks
const PROP_SCALE = 8;
const DUMPSTER_SCALE = 5.5;
const INITIAL_SPAWN_YAW = Math.PI; // Facing north (-Z) toward plaza and shops

const natureY = (scale: number): number => PAVEMENT_SURFACE_Y + 0.05 * scale;

/**
 * Canonical declarative definition for the validated Phase 0 PuneVerse plaza street.
 * Serves as the single source of world-specific placements, colliders, bounds, spawns,
 * ground/lighting setup, and interactive hotspot metadata.
 */
export const PHASE0_WORLD: WorldDefinition = {
  id: 'phase-0-plaza',
  name: 'PuneVerse Plaza (Phase 0 Baseline)',
  bounds: {
    minX: -19.5,
    maxX: 19.5,
    minZ: -9.5,
    maxZ: 11.5,
  },
  defaultSpawn: {
    id: 'plaza-south-spawn',
    position: [0, PAVEMENT_SURFACE_Y, 5.8],
    yaw: INITIAL_SPAWN_YAW,
  },
  fallbackSpawns: [
    { id: 'fallback-0', position: [0, PAVEMENT_SURFACE_Y, 6.5], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-1', position: [0, PAVEMENT_SURFACE_Y, 4.5], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-2', position: [-1.5, PAVEMENT_SURFACE_Y, 5.8], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-3', position: [1.5, PAVEMENT_SURFACE_Y, 5.8], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-4', position: [0, PAVEMENT_SURFACE_Y, 2.5], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-5', position: [-2.5, PAVEMENT_SURFACE_Y, 2.5], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-6', position: [2.5, PAVEMENT_SURFACE_Y, 2.5], yaw: INITIAL_SPAWN_YAW },
    { id: 'fallback-7', position: [0, PAVEMENT_SURFACE_Y, 0], yaw: INITIAL_SPAWN_YAW },
  ],
  playerAssetId: 'player-casual-male',
  assets: {
    'player-casual-male': {
      url: '/assets/models/character/Casual_Male.gltf',
    },
    'road-end': {
      url: '/assets/models/roads/road-end.glb',
    },
    'road-straight': {
      url: '/assets/models/roads/road-straight.glb',
    },
    'road-crossing': {
      url: '/assets/models/roads/road-crossing.glb',
    },
    'road-intersection': {
      url: '/assets/models/roads/road-intersection.glb',
    },
    'tile-low': {
      url: '/assets/models/roads/tile-low.glb',
    },
    'road-square': {
      url: '/assets/models/roads/road-square.glb',
    },
    'building-a': {
      url: '/assets/models/buildings/building-a.glb',
      collision: { centerX: 0, centerZ: 0.05, halfX: 0.4418, halfZ: 0.42 },
    },
    'building-b': {
      url: '/assets/models/buildings/building-b.glb',
      collision: { centerX: 0.065, centerZ: 0, halfX: 0.42, halfZ: 0.47 },
    },
    'building-c': {
      url: '/assets/models/buildings/building-c.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.4418, halfZ: 0.545 },
    },
    'building-d': {
      url: '/assets/models/buildings/building-d.glb',
      collision: { centerX: 0, centerZ: -0.01, halfX: 0.42, halfZ: 0.42 },
    },
    'building-e': {
      url: '/assets/models/buildings/building-e.glb',
      collision: { centerX: 0, centerZ: 0.0139, halfX: 0.82, halfZ: 0.49 },
    },
    'tree-default': {
      url: '/assets/models/nature/tree_default.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.0688, halfZ: 0.0688 },
    },
    'tree-oak': {
      url: '/assets/models/nature/tree_oak.glb',
      collision: { centerX: -0.0149, centerZ: 0, halfX: 0.1912, halfZ: 0.187 },
    },
    'tree-simple': {
      url: '/assets/models/nature/tree_simple.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.0405, halfZ: 0.0405 },
    },
    'plant-bush': {
      url: '/assets/models/nature/plant_bush.glb',
    },
    'light-curved': {
      url: '/assets/models/props/light-curved.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.025, halfZ: 0.025 },
    },
    'traffic-light': {
      url: '/assets/models/props/traffic-light.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.045, halfZ: 0.045 },
    },
    'road-sign-street': {
      url: '/assets/models/props/road-sign-street.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.025, halfZ: 0.025 },
    },
    dumpster: {
      url: '/assets/models/props/dumpster.glb',
      collision: { centerX: 0.0075, centerZ: 0, halfX: 0.1375, halfZ: 0.185 },
    },
    'construction-barrier': {
      url: '/assets/models/props/construction-barrier.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.06775, halfZ: 0.1125 },
    },
  },
  placements: [
    // Center roadway (z = 0, running along X from -16 to +16)
    {
      id: 'road-end-west',
      assetId: 'road-end',
      category: 'road',
      position: [-2 * TILE_SIZE_M, 0, 0],
      rotationY: Math.PI / 2,
      scale: TILE_SCALE,
    },
    {
      id: 'road-straight-west',
      assetId: 'road-straight',
      category: 'road',
      position: [-1 * TILE_SIZE_M, 0, 0],
      rotationY: Math.PI / 2,
      scale: TILE_SCALE,
    },
    {
      id: 'road-crossing-center',
      assetId: 'road-crossing',
      category: 'road',
      position: [0, 0, 0],
      rotationY: Math.PI / 2,
      scale: TILE_SCALE,
    },
    {
      id: 'road-intersection-east',
      assetId: 'road-intersection',
      category: 'road',
      position: [1 * TILE_SIZE_M, 0, 0],
      rotationY: -Math.PI / 2,
      scale: TILE_SCALE,
    },
    {
      id: 'road-end-east',
      assetId: 'road-end',
      category: 'road',
      position: [2 * TILE_SIZE_M, 0, 0],
      rotationY: -Math.PI / 2,
      scale: TILE_SCALE,
    },
    {
      id: 'road-side-stub-north',
      assetId: 'road-end',
      category: 'road',
      position: [1 * TILE_SIZE_M, 0, -1 * TILE_SIZE_M],
      rotationY: Math.PI,
      scale: TILE_SCALE,
    },

    // North & south pavement / plot tiles (z = -8, -16 and z = +8)
    ...[-2, -1, 0, 2].map((gx) => ({
      id: `pavement-north-${gx}`,
      assetId: 'tile-low',
      category: 'road' as const,
      position: [gx * TILE_SIZE_M, 0, -1 * TILE_SIZE_M] as const,
      scale: TILE_SCALE,
    })),
    ...[-2, -1, 0, 1, 2].map((gx) => ({
      id: `plot-north-${gx}`,
      assetId: 'tile-low',
      category: 'road' as const,
      position: [gx * TILE_SIZE_M, 0, -2 * TILE_SIZE_M] as const,
      scale: TILE_SCALE,
    })),
    ...[-2, -1, 0, 1, 2].map((gx) => ({
      id: `pavement-south-${gx}`,
      assetId: gx === 0 ? 'road-square' : 'tile-low',
      category: 'road' as const,
      position: [gx * TILE_SIZE_M, 0, 1 * TILE_SIZE_M] as const,
      scale: TILE_SCALE,
    })),

    // Five distinct commercial buildings positioned flush on PAVEMENT_SURFACE_Y
    {
      id: 'building-a-west',
      assetId: 'building-a',
      category: 'building',
      position: [-16.0, PAVEMENT_SURFACE_Y, -10.5],
      rotationY: 0,
      scale: TILE_SCALE,
    },
    {
      id: 'building-b-midwest',
      assetId: 'building-b',
      category: 'building',
      position: [-8.0, PAVEMENT_SURFACE_Y, -10.5],
      rotationY: 0,
      scale: TILE_SCALE,
    },
    {
      id: 'building-e-center',
      assetId: 'building-e',
      category: 'building',
      position: [1.0, PAVEMENT_SURFACE_Y, -15.5],
      rotationY: 0,
      scale: TILE_SCALE,
    },
    {
      id: 'building-c-east',
      assetId: 'building-c',
      category: 'building',
      position: [15.5, PAVEMENT_SURFACE_Y, -10.5],
      rotationY: 0,
      scale: TILE_SCALE,
    },
    {
      id: 'building-d-southwest',
      assetId: 'building-d',
      category: 'building',
      position: [-13.5, PAVEMENT_SURFACE_Y, 9.5],
      rotationY: Math.PI,
      scale: TILE_SCALE,
    },

    // Trees & bushes
    {
      id: 'tree-default-nw',
      assetId: 'tree-default',
      category: 'nature',
      position: [-11.3, natureY(3.8), -6.3],
      scale: 3.8,
    },
    {
      id: 'tree-oak-ne',
      assetId: 'tree-oak',
      category: 'nature',
      position: [12.8, natureY(4.2), -6.5],
      scale: 4.2,
    },
    {
      id: 'tree-simple-se',
      assetId: 'tree-simple',
      category: 'nature',
      position: [11.5, natureY(3.6), 7.5],
      scale: 3.6,
    },
    {
      id: 'tree-default-sw',
      assetId: 'tree-default',
      category: 'nature',
      position: [-5.5, natureY(3.5), 8.2],
      scale: 3.5,
    },
    {
      id: 'bush-north-1',
      assetId: 'plant-bush',
      category: 'nature',
      position: [-3.0, natureY(3.2), -6.2],
      scale: 3.2,
    },
    {
      id: 'bush-south-1',
      assetId: 'plant-bush',
      category: 'nature',
      position: [3.6, natureY(3.2), 6.2],
      scale: 3.2,
    },

    // Street props
    {
      id: 'lamp-north-west',
      assetId: 'light-curved',
      category: 'prop',
      position: [-11.5, PAVEMENT_SURFACE_Y, -4.6],
      rotationY: Math.PI,
      scale: PROP_SCALE,
    },
    {
      id: 'lamp-north-east',
      assetId: 'light-curved',
      category: 'prop',
      position: [3.2, PAVEMENT_SURFACE_Y, -4.6],
      rotationY: Math.PI,
      scale: PROP_SCALE,
    },
    {
      id: 'lamp-south-mid',
      assetId: 'light-curved',
      category: 'prop',
      position: [-4.5, PAVEMENT_SURFACE_Y, 4.6],
      rotationY: 0,
      scale: PROP_SCALE,
    },
    {
      id: 'traffic-light-intersection',
      assetId: 'traffic-light',
      category: 'prop',
      position: [4.2, PAVEMENT_SURFACE_Y, 4.5],
      rotationY: -Math.PI / 2,
      scale: PROP_SCALE,
    },
    {
      id: 'street-sign-intersection',
      assetId: 'road-sign-street',
      category: 'prop',
      position: [12.0, PAVEMENT_SURFACE_Y, 4.5],
      rotationY: Math.PI,
      scale: PROP_SCALE,
    },
    {
      id: 'dumpster-alley',
      assetId: 'dumpster',
      category: 'prop',
      position: [-11.0, PAVEMENT_SURFACE_Y, -13.2],
      rotationY: Math.PI / 2,
      scale: DUMPSTER_SCALE,
    },
    {
      id: 'barrier-east-end',
      assetId: 'construction-barrier',
      category: 'prop',
      position: [18.5, PAVEMENT_SURFACE_Y, 0],
      rotationY: Math.PI / 2,
      scale: PROP_SCALE,
    },
  ],
  ground: {
    surfaceY: PAVEMENT_SURFACE_Y,
    plane: {
      position: [0, -0.02, 0],
      size: [140, 140],
      color: '#879b77',
    },
  },
  lighting: {
    backgroundColor: '#cfe4f7',
    hemisphere: {
      skyColor: '#eef6ff',
      groundColor: '#6c7464',
      intensity: 1.0,
    },
    directional: {
      position: [26, 40, 22],
      intensity: 1.35,
      castShadow: false,
    },
  },
  profileHotspots: [
    {
      id: 'aditya-patil-plaza-marker',
      profileId: 'aditya-patil',
      label: 'Aditya Patil',
      x: 0.0,
      y: PAVEMENT_SURFACE_Y,
      z: -5.2,
      interactionRadius: 2.0,
    },
  ],
};
