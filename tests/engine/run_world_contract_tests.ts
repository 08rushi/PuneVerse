import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { CityViewportProps } from '../../src/types/sceneBridge';
import type { WorldDefinition } from '../../src/types/world';
import { validateWorld } from '../../src/world/validateWorld';

const world = {
  id: 'test-street',
  name: 'Test Street',
  bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
  defaultSpawn: { id: 'entry', position: [0, 0.16, 0], yaw: Math.PI },
  fallbackSpawns: [{ id: 'fallback', position: [2, 0.16, 2], yaw: 0 }],
  assets: {
    player: { url: '/assets/models/character/Casual_Male.gltf' },
    building: {
      url: '/assets/models/buildings/building-a.glb',
      collision: { centerX: 0, centerZ: 0, halfX: 0.5, halfZ: 0.5 },
    },
  },
  playerAssetId: 'player',
  placements: [{ id: 'shop', assetId: 'building', category: 'building', position: [4, 0, 4], scale: 1 }],
  ground: {
    surfaceY: 0.16,
    plane: { position: [0, -0.02, 0], size: [20, 20], color: '#879b77' },
  },
  lighting: {
    backgroundColor: '#cfe4f7',
    hemisphere: { skyColor: '#eef6ff', groundColor: '#6c7464', intensity: 1 },
    directional: { position: [26, 40, 22], intensity: 1.35, castShadow: false },
  },
  profileHotspots: [{ id: 'plaza', profileId: 'fictional', label: 'Plaza', x: 0, y: 1, z: 2, interactionRadius: 2 }],
} as const satisfies WorldDefinition;

let groups = 0;
function test(name: string, run: () => void) {
  run();
  groups++;
  console.log(`PASS world contract: ${name}`);
}

function expectInvalid(changes: Partial<WorldDefinition>, field: string) {
  const errors = validateWorld({ ...world, ...changes });
  assert.ok(errors.some((message) => message.startsWith(field)), JSON.stringify(errors));
}

function freezeTree(value: object) {
  for (const child of Object.values(value)) {
    if (child && typeof child === 'object') freezeTree(child);
  }
  Object.freeze(value);
}

test('valid configuration, zero hotspots and immutable fallback ordering', () => {
  const second = { ...world.fallbackSpawns[0], id: 'second' };
  const input = { ...world, fallbackSpawns: [...world.fallbackSpawns, second] };
  const before = JSON.stringify(input);
  freezeTree(input);
  assert.deepEqual(validateWorld(input), []);
  assert.equal(JSON.stringify(input), before);
  assert.deepEqual(validateWorld({ ...world, profileHotspots: [] }), []);
});

test('required names, IDs, default spawn and fallback list', () => {
  expectInvalid({ id: ' ' }, 'id');
  expectInvalid({ name: '' }, 'name');
  expectInvalid({ id: 'unstable id' }, 'id');
  const withoutSpawn = { ...world } as Partial<WorldDefinition>;
  Reflect.deleteProperty(withoutSpawn, 'defaultSpawn');
  assert.ok(validateWorld(withoutSpawn as WorldDefinition).some((error) => error.startsWith('defaultSpawn')));
  expectInvalid({ fallbackSpawns: null as unknown as WorldDefinition['fallbackSpawns'] }, 'fallbackSpawns');
});

test('missing, unresolved and inherited asset references', () => {
  expectInvalid({ playerAssetId: '' }, 'playerAssetId');
  expectInvalid({ playerAssetId: 'missing' }, 'playerAssetId');
  expectInvalid({ placements: [{ ...world.placements[0], assetId: 'missing' }] }, 'placements[0].assetId');
  const assets = Object.assign(Object.create({ inherited: world.assets.player }), world.assets);
  expectInvalid({ assets, playerAssetId: 'inherited' }, 'playerAssetId');
  expectInvalid({ assets, placements: [{ ...world.placements[0], assetId: 'toString' }] }, 'placements[0].assetId');
});

test('duplicate spawn, placement and hotspot IDs', () => {
  expectInvalid({ fallbackSpawns: [world.defaultSpawn] }, 'fallbackSpawns[0].id');
  expectInvalid({ placements: [...world.placements, ...world.placements] }, 'placements[1].id');
  expectInvalid({ profileHotspots: [...world.profileHotspots, ...world.profileHotspots] }, 'profileHotspots[1].id');
});

test('bounds, spawn and transforms reject invalid numbers', () => {
  for (const minX of [10, 11, NaN, Infinity]) expectInvalid({ bounds: { ...world.bounds, minX } }, 'bounds');
  expectInvalid({ defaultSpawn: { ...world.defaultSpawn, yaw: Infinity } }, 'defaultSpawn');
  for (const scale of [0, -1, Infinity, NaN]) {
    expectInvalid({ placements: [{ ...world.placements[0], scale }] }, 'placements[0]');
  }
  expectInvalid({ placements: [{ ...world.placements[0], position: [0, NaN, 0] }] }, 'placements[0]');
  expectInvalid({ placements: [{ ...world.placements[0], rotationY: Infinity }] }, 'placements[0]');
});

test('invalid collider extents and offsets', () => {
  for (const collision of [
    { ...world.assets.building.collision, halfX: 0 },
    { ...world.assets.building.collision, halfZ: Infinity },
    { ...world.assets.building.collision, centerX: NaN },
  ]) {
    expectInvalid({ assets: { ...world.assets, building: { ...world.assets.building, collision } } }, 'assets["building"].collision');
  }
});

test('invalid ground, lighting and hotspot values', () => {
  expectInvalid({ ground: { ...world.ground, surfaceY: NaN } }, 'ground.surfaceY');
  expectInvalid({ ground: { ...world.ground, plane: { ...world.ground.plane, size: [0, 20] } } }, 'ground.plane');
  expectInvalid({ lighting: { ...world.lighting, backgroundColor: 'bogus' } }, 'lighting.backgroundColor');
  expectInvalid({ lighting: { ...world.lighting, hemisphere: { ...world.lighting.hemisphere, intensity: -1 } } }, 'lighting.hemisphere');
  expectInvalid({ lighting: { ...world.lighting, directional: { ...world.lighting.directional, intensity: Infinity } } }, 'lighting.directional');
  for (const change of [{ x: Infinity }, { interactionRadius: 0 }, { label: ' ' }, { profileId: '' }]) {
    expectInvalid({ profileHotspots: [{ ...world.profileHotspots[0], ...change }] }, 'profileHotspots[0]');
  }
});

test('local URL rules reject external, traversal and malformed paths', () => {
  for (const url of [
    'https://host/a.glb', '//host/a.glb', 'a.glb', '/assets/../a.glb', '/./a.glb',
    '/assets/%2e%2e/a.glb', '/assets//a.glb', '/assets/a.glb#part', '/assets/a.glb?x=1',
    '/assets/a\\b.glb', '/assets/a.png', '/assets/a.glb\n',
  ]) {
    expectInvalid({ assets: { ...world.assets, player: { url } } }, 'assets["player"].url');
  }
  assert.deepEqual(validateWorld({ ...world, assets: { ...world.assets, player: { url: '/missing.glb' } } }), []);
});

function isExactPublicFile(url: string) {
  const segments = url.slice(1).split('/');
  const filename = segments.pop();
  let directory = resolve(__dirname, '../../public');
  for (const segment of segments) {
    if (!readdirSync(directory, { withFileTypes: true }).some((entry) => entry.name === segment && entry.isDirectory())) {
      return false;
    }
    directory = join(directory, segment);
  }
  return readdirSync(directory, { withFileTypes: true }).some((entry) => entry.name === filename && entry.isFile());
}

test('Node asset checks enforce existence and exact casing', () => {
  for (const { url } of Object.values(world.assets)) assert.equal(isExactPublicFile(url), true, url);
  assert.equal(isExactPublicFile('/assets/models/character/casual_male.gltf'), false);
  assert.equal(isExactPublicFile('/assets/models/Character/Casual_Male.gltf'), false);
  assert.equal(isExactPublicFile('/assets/models/character/absent.gltf'), false);
});

function assertContractTypes(definition: WorldDefinition) {
  const oldCaller: CityViewportProps = { onOpenProfile: () => true, isProfileOpen: false };
  const newCaller: CityViewportProps = { ...oldCaller, world: definition, isProfileIdValid: (id) => id === 'fictional' };
  // @ts-expect-error The activation acknowledgment is synchronous and boolean.
  const invalidCaller: CityViewportProps = { ...oldCaller, onOpenProfile: () => undefined };
  // @ts-expect-error World positions are fixed-length XYZ tuples.
  const invalidSpawn: WorldDefinition['defaultSpawn'] = { id: 'test', position: [0, 0], yaw: 0 };
  // @ts-expect-error World coordinates may not be mutated by consumers.
  definition.defaultSpawn.position[0] = 5;
  return [newCaller, invalidCaller, invalidSpawn];
}

test('compile-time world and backward-compatible boolean bridge assertions', () => {
  // The runner type-checks the function without executing its negative assertions.
  assert.equal(typeof assertContractTypes, 'function');
});

console.log(`World contract regression: ${groups} groups passed.`);
