import assert from 'node:assert/strict';
import {
  PLAYER_COLLISION_RADIUS,
  isPositionValid,
  resolveSafeSpawnPosition,
  resolveSweptCircleAabbMovement,
  squaredDistancePointToAabb,
  transformLocalBoxToWorldAabb,
  type StaticColliderBox,
} from '../../src/engine/collision';
import {
  createKeyboardInputController,
} from '../../src/engine/keyboardInput';
import {
  PROTOTYPE_WORLD_BOUNDS,
  WALK_SPEED_MPS,
  stepPlayerMovement,
} from '../../src/engine/playerMovement';
import {
  HOTSPOT_POINTER_DRAG_THRESHOLD_PX,
  PROFILE_HOTSPOT,
  createHotspotActivationCoordinator,
  createMarkerGestureTracker,
  isWithinHotspotRange,
  validateHotspotPlacement,
} from '../../src/engine/profileHotspot';
import {
  TOUCH_JOYSTICK_DEAD_ZONE,
  createTouchInputController,
  remapJoystickDeflection,
  sampleExclusiveMovementAxes,
} from '../../src/engine/touchInput';
import {
  STREET_PLACEMENTS,
  STREET_STATIC_COLLIDERS,
} from '../../src/scene/streetLayout';
import {
  compileWorldRuntime,
} from '../../src/engine/worldRuntime';
import { PHASE0_WORLD } from '../../src/world/phase0World';
import { validateWorld } from '../../src/world/validateWorld';
import type { WorldDefinition } from '../../src/types/world';
import { PHASE0_PARITY_BASELINE } from './fixtures/phase0ParityBaseline';

const PROTOTYPE_PROFILE_VALIDATOR = (profileId: string): boolean =>
  profileId === 'aditya-patil';

let originalPassed = 0;
let additionalPassed = 0;

function originalTest(name: string, fn: () => void) {
  fn();
  originalPassed += 1;
  console.log(`PASS [original]: ${name}`);
}

function additionalTest(name: string, fn: () => void) {
  fn();
  additionalPassed += 1;
  console.log(`PASS [additional]: ${name}`);
}

const OPEN_BOUNDS = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };

function withMockDom(
  run: (ctx: {
    setActive: (el: unknown) => void;
    viewport: HTMLElement;
    childButton: HTMLElement;
    emitKey: (
      type: 'keydown' | 'keyup',
      code: string,
      options?: { repeat?: boolean; key?: string; ctrlKey?: boolean },
    ) => { defaultPrevented: boolean };
    emitFocusOut: (relatedTarget: unknown) => void;
    emitBlur: () => void;
  }) => void,
) {
  const winListeners = new Map<string, Set<(e: unknown) => void>>();
  const docListeners = new Map<string, Set<(e: unknown) => void>>();
  const vpListeners = new Map<string, Set<(e: unknown) => void>>();
  class MockHTMLElement {}
  class MockParentElement extends MockHTMLElement {}
  const parentEl = new MockParentElement();
  const mockViewport = Object.assign(new MockHTMLElement(), {
    contains: (el: unknown) => el === mockViewport || el === mockChildButton,
    parentElement: parentEl,
    addEventListener: (t: string, cb: (e: unknown) => void) => {
      if (!vpListeners.has(t)) vpListeners.set(t, new Set());
      vpListeners.get(t)!.add(cb);
    },
    removeEventListener: (t: string, cb: (e: unknown) => void) => {
      vpListeners.get(t)?.delete(cb);
    },
  });
  const mockChildButton = Object.assign(new MockHTMLElement(), {
    parentElement: mockViewport,
  });

  const origDocument = (globalThis as Record<string, unknown>).document;
  const origWindow = (globalThis as Record<string, unknown>).window;
  const origHTMLElement = (globalThis as Record<string, unknown>).HTMLElement;

  const docObj = {
    activeElement: mockViewport as unknown,
    visibilityState: 'visible',
    addEventListener: (t: string, cb: (e: unknown) => void) => {
      if (!docListeners.has(t)) docListeners.set(t, new Set());
      docListeners.get(t)!.add(cb);
    },
    removeEventListener: (t: string, cb: (e: unknown) => void) => {
      docListeners.get(t)?.delete(cb);
    },
  };

  (globalThis as Record<string, unknown>).HTMLElement = MockHTMLElement;
  (globalThis as Record<string, unknown>).document = docObj;
  (globalThis as Record<string, unknown>).window = {
    addEventListener: (t: string, cb: (e: unknown) => void) => {
      if (!winListeners.has(t)) winListeners.set(t, new Set());
      winListeners.get(t)!.add(cb);
    },
    removeEventListener: (t: string, cb: (e: unknown) => void) => {
      winListeners.get(t)?.delete(cb);
    },
  };

  try {
    run({
      setActive: (el) => {
        docObj.activeElement = el;
      },
      viewport: mockViewport as unknown as HTMLElement,
      childButton: mockChildButton as unknown as HTMLElement,
      emitKey: (type, code, opts = {}) => {
        const ev = {
          code,
          key: opts.key ?? code,
          repeat: Boolean(opts.repeat),
          ctrlKey: Boolean(opts.ctrlKey),
          altKey: false,
          metaKey: false,
          defaultPrevented: false,
          preventDefault() {
            this.defaultPrevented = true;
          },
        };
        for (const cb of winListeners.get(type) ?? []) cb(ev);
        return ev;
      },
      emitFocusOut: (relatedTarget) => {
        for (const cb of vpListeners.get('focusout') ?? []) cb({ relatedTarget });
      },
      emitBlur: () => {
        for (const cb of vpListeners.get('blur') ?? []) cb({});
      },
    });
  } finally {
    (globalThis as Record<string, unknown>).document = origDocument;
    (globalThis as Record<string, unknown>).window = origWindow;
    (globalThis as Record<string, unknown>).HTMLElement = origHTMLElement;
  }
}

// --- Original 19 logic test groups ---
originalTest('1. Collider count excludes roads/bushes and includes 5 buildings, 7 props, 4 trees', () => {
  assert.equal(STREET_STATIC_COLLIDERS.length, 16);
  assert.equal(STREET_PLACEMENTS.length, 38);
});

originalTest('2. Transform applies local center offset, scale, rotationY, and translation', () => {
  const dumpster = STREET_STATIC_COLLIDERS.find((c) => c.id === 'dumpster-alley');
  assert.ok(dumpster);
  assert.ok(Math.abs((dumpster.minX + dumpster.maxX) / 2 - -11.0) < 1e-6);
  assert.ok(Math.abs((dumpster.minZ + dumpster.maxZ) / 2 - -13.24125) < 1e-6);
  const rot45 = transformLocalBoxToWorldAabb(
    'rot45',
    { centerX: 1, centerZ: 0, halfX: 1, halfZ: 0.5 },
    [10, 0, 20],
    Math.PI / 4,
    2,
  );
  const s = Math.SQRT1_2;
  assert.ok(Math.abs((rot45.minX + rot45.maxX) / 2 - (10 + 2 * s)) < 1e-6);
});

originalTest('3. Elevated prop overhang excluded on streetlamp pole collider', () => {
  const lamp = STREET_STATIC_COLLIDERS.find((c) => c.id === 'lamp-north-west');
  assert.ok(lamp);
  assert.ok(Math.abs(lamp.maxX - lamp.minX - 0.4) < 1e-5);
});

originalTest('4. Safe spawn [0, 5.8] valid and preset fallback triggers when blocked', () => {
  const safe = resolveSafeSpawnPosition(
    0,
    5.8,
    PLAYER_COLLISION_RADIUS,
    STREET_STATIC_COLLIDERS,
    PROTOTYPE_WORLD_BOUNDS,
  );
  assert.equal(safe.valid, true);
  assert.equal(safe.usedFallback, false);
  const blocker: StaticColliderBox[] = [
    { id: 'b', minX: -0.6, maxX: 0.6, minZ: 5.2, maxZ: 6.2 },
  ];
  const fb = resolveSafeSpawnPosition(
    0,
    5.8,
    PLAYER_COLLISION_RADIUS,
    blocker,
    PROTOTYPE_WORLD_BOUNDS,
  );
  assert.equal(fb.valid, true);
  assert.equal(fb.usedFallback, true);
});

originalTest('5. Head-on collision stops cleanly without penetration and switches to Idle', () => {
  const wall: StaticColliderBox[] = [{ id: 'w', minX: -2, maxX: 2, minZ: -4, maxZ: -2 }];
  const state = { x: 0, y: 0.16, z: 0, yaw: Math.PI };
  let lastStep = stepPlayerMovement(state, { forward: 1, right: 0 }, 0, -1, 0.05, OPEN_BOUNDS, wall);
  for (let i = 0; i < 60; i += 1) {
    lastStep = stepPlayerMovement(state, { forward: 1, right: 0 }, 0, -1, 0.05, OPEN_BOUNDS, wall);
    assert.ok(isPositionValid(state.x, state.z, PLAYER_COLLISION_RADIUS, wall, OPEN_BOUNDS));
  }
  assert.equal(lastStep.moved, false);
  assert.equal(lastStep.locomotion, 'idle');
});

originalTest('6. Thin obstacle blocks large swept step without tunneling', () => {
  const thin: StaticColliderBox[] = [{ id: 'thin', minX: 1.0, maxX: 1.02, minZ: -2, maxZ: 2 }];
  const res = resolveSweptCircleAabbMovement(0.5, 0, 2.5, 0, PLAYER_COLLISION_RADIUS, thin, OPEN_BOUNDS);
  assert.equal(res.valid, true);
  assert.equal(res.blockedX, true);
  assert.ok(Math.abs(res.x - (1.0 - PLAYER_COLLISION_RADIUS)) < 1e-5);
});

originalTest('7. Rounded corner contact preserves radial clearance', () => {
  const box: StaticColliderBox[] = [{ id: 'corner', minX: 0, maxX: 2, minZ: 0, maxZ: 2 }];
  const res = resolveSweptCircleAabbMovement(-0.25, -0.25, 0.2, 0.2, PLAYER_COLLISION_RADIUS, box, OPEN_BOUNDS);
  assert.equal(res.valid, true);
  assert.ok(squaredDistancePointToAabb(res.x, res.z, box[0]) >= (PLAYER_COLLISION_RADIUS - 1e-4) ** 2);
});

originalTest('8. Diagonal wall sliding preserves Walk', () => {
  const wall: StaticColliderBox[] = [{ id: 'nw', minX: -5, maxX: 5, minZ: -3, maxZ: -1 }];
  const state = { x: 0, y: 0.16, z: -1 + PLAYER_COLLISION_RADIUS, yaw: Math.PI };
  const step = stepPlayerMovement(state, { forward: 1, right: 1 }, 0, -1, 0.05, OPEN_BOUNDS, wall);
  assert.equal(step.moved, true);
  assert.equal(step.locomotion, 'walk');
});

originalTest('9. Overlapping colliders are order-independent', () => {
  const a: StaticColliderBox = { id: 'a', minX: 1, maxX: 3, minZ: -1, maxZ: 1 };
  const b: StaticColliderBox = { id: 'b', minX: 0, maxX: 2, minZ: -1, maxZ: 1 };
  const resAB = resolveSweptCircleAabbMovement(-1, 0, 5, 0, PLAYER_COLLISION_RADIUS, [a, b], OPEN_BOUNDS);
  const resBA = resolveSweptCircleAabbMovement(-1, 0, 5, 0, PLAYER_COLLISION_RADIUS, [b, a], OPEN_BOUNDS);
  assert.equal(resAB.x, resBA.x);
  assert.equal(resAB.z, resBA.z);
});

originalTest('10. Narrow passage clearance > 2*radius passes and < 2*radius blocks', () => {
  const passable: StaticColliderBox[] = [
    { id: 'l', minX: -2, maxX: 0, minZ: -1, maxZ: 1 },
    { id: 'r', minX: 0.66, maxX: 2.66, minZ: -1, maxZ: 1 },
  ];
  const s1 = { x: 0.33, y: 0.16, z: 2.0, yaw: Math.PI };
  for (let i = 0; i < 40; i += 1) stepPlayerMovement(s1, { forward: 1, right: 0 }, 0, -1, 0.05, OPEN_BOUNDS, passable);
  assert.ok(s1.z < -1.5);

  const blocked: StaticColliderBox[] = [
    { id: 'l', minX: -2, maxX: 0, minZ: -1, maxZ: 1 },
    { id: 'r', minX: 0.54, maxX: 2.54, minZ: -1, maxZ: 1 },
  ];
  const s2 = { x: 0.27, y: 0.16, z: 2.0, yaw: Math.PI };
  for (let i = 0; i < 40; i += 1) stepPlayerMovement(s2, { forward: 1, right: 0 }, 0, -1, 0.05, OPEN_BOUNDS, blocked);
  assert.ok(s2.z >= 1.0);
});

originalTest('11. World bounds stay centered without double radius subtraction & allow away move', () => {
  const edge = { x: 19.3, y: 0.16, z: 5.8, yaw: Math.PI / 2 };
  for (let i = 0; i < 10; i += 1) stepPlayerMovement(edge, { forward: 0, right: 1 }, 0, -1, 0.05, PROTOTYPE_WORLD_BOUNDS, []);
  assert.equal(edge.x, PROTOTYPE_WORLD_BOUNDS.maxX);
  assert.equal(stepPlayerMovement(edge, { forward: 0, right: -1 }, 0, -1, 0.05, PROTOTYPE_WORLD_BOUNDS, []).moved, true);
});

originalTest('12. Joystick dead-zone remapping and 3 m/s speed cap', () => {
  const axes = { forward: 0, right: 0 };
  const knob = { x: 0, y: 0 };
  remapJoystickDeflection(0, -15, 100, TOUCH_JOYSTICK_DEAD_ZONE, axes, knob);
  assert.equal(axes.forward, 0);
  remapJoystickDeflection(0, -57.5, 100, TOUCH_JOYSTICK_DEAD_ZONE, axes, knob);
  assert.ok(Math.abs(axes.forward - 0.5) < 1e-6);
  const s = { x: 0, y: 0.16, z: 5.8, yaw: Math.PI };
  const res = stepPlayerMovement(s, axes, 0, -1, 0.05, OPEN_BOUNDS, []);
  assert.ok(Math.abs(res.displacement - WALK_SPEED_MPS * 0.5 * 0.05) < 1e-6);
});

originalTest('13. Exclusive input ownership and fresh keyboard input after joystick release', () => {
  withMockDom(({ viewport, emitKey }) => {
    const kb = createKeyboardInputController();
    const detach = kb.attach(viewport);
    const touch = createTouchInputController({
      onOwnershipChange: (owned) => kb.setExternalOwnerActive(owned),
    });
    emitKey('keydown', 'KeyW');
    assert.deepEqual(sampleExclusiveMovementAxes(kb, touch), { forward: 1, right: 0 });
    assert.equal(touch.beginPointer(1, 50, 50, 50, 50, 50, null), true);
    assert.equal(kb.getPressedCount(), 0);
    assert.deepEqual(sampleExclusiveMovementAxes(kb, touch), { forward: 0, right: 0 });
    touch.endPointer(1);
    emitKey('keydown', 'KeyW', { repeat: true });
    assert.deepEqual(sampleExclusiveMovementAxes(kb, touch), { forward: 0, right: 0 });
    emitKey('keydown', 'KeyW', { repeat: false });
    assert.deepEqual(sampleExclusiveMovementAxes(kb, touch), { forward: 1, right: 0 });
    detach();
  });
});

originalTest('14. All spawn candidates invalid + last-resort recovery validation', () => {
  const fullBlock: StaticColliderBox[] = [
    { id: 'all', minX: -25, maxX: 25, minZ: -15, maxZ: 15 },
  ];
  const failed = resolveSafeSpawnPosition(0, 5.8, PLAYER_COLLISION_RADIUS, fullBlock, PROTOTYPE_WORLD_BOUNDS);
  assert.equal(failed.valid, false);
  assert.equal(failed.usedFallback, true);

  const tinyBlockers: StaticColliderBox[] = [
    [0, 5.8], [0, 6.5], [0, 4.5], [-1.5, 5.8], [1.5, 5.8], [0, 2.5], [-2.5, 2.5], [2.5, 2.5], [0, 0],
  ].map(([bx, bz], idx) => ({
    id: `tiny-${idx}`,
    minX: bx - 0.1,
    maxX: bx + 0.1,
    minZ: bz - 0.1,
    maxZ: bz + 0.1,
  }));
  const recovered = resolveSafeSpawnPosition(0, 5.8, PLAYER_COLLISION_RADIUS, tinyBlockers, PROTOTYPE_WORLD_BOUNDS);
  assert.equal(recovered.valid, true);
  assert.equal(recovered.usedFallback, true);
  assert.ok(isPositionValid(recovered.x, recovered.z, PLAYER_COLLISION_RADIUS, tinyBlockers, PROTOTYPE_WORLD_BOUNDS));
});

originalTest('15. Invalid movement start recovers or fails safely without silent movement or recovery teleportation', () => {
  const wall: StaticColliderBox[] = [{ id: 'w', minX: -2, maxX: 2, minZ: -2, maxZ: 2 }];
  const normal = resolveSweptCircleAabbMovement(0, -2.5, 0, 10, PLAYER_COLLISION_RADIUS, wall, OPEN_BOUNDS);
  assert.equal(normal.valid, true);
  assert.equal(normal.recovered, false);
  assert.ok(Math.abs(normal.z - (-2 - PLAYER_COLLISION_RADIUS)) < 1e-5);

  const badState = { x: 0, y: 0.16, z: -1.9, yaw: 0 };
  const recStep = stepPlayerMovement(badState, { forward: 1, right: 0 }, 0, -1, 0.05, OPEN_BOUNDS, wall);
  assert.equal(recStep.valid, true);
  assert.equal(recStep.recovered, true);
  assert.equal(recStep.moved, false);
  assert.equal(recStep.locomotion, 'idle');
  assert.ok(isPositionValid(badState.x, badState.z, PLAYER_COLLISION_RADIUS, wall, OPEN_BOUNDS));

  const solidBox: StaticColliderBox[] = [{ id: 'solid', minX: -25, maxX: 25, minZ: -15, maxZ: 15 }];
  const trapped = { x: 0, y: 0.16, z: 0, yaw: 0 };
  const trappedRes = stepPlayerMovement(trapped, { forward: 1, right: 0 }, 0, -1, 0.05, PROTOTYPE_WORLD_BOUNDS, solidBox);
  assert.equal(trappedRes.valid, false);
  assert.equal(trappedRes.moved, false);
});

originalTest('16. Hotspot placement, approach clearance, and inclusive 2.0m distance checks', () => {
  const placement = validateHotspotPlacement(
    PROFILE_HOTSPOT,
    STREET_STATIC_COLLIDERS,
    PROTOTYPE_WORLD_BOUNDS,
    PLAYER_COLLISION_RADIUS,
    0,
    5.8,
  );
  assert.equal(placement.valid, true);
  assert.equal(placement.approachClear, true);
  assert.ok(placement.minColliderEdgeDistance > PROFILE_HOTSPOT.interactionRadius + PLAYER_COLLISION_RADIUS);
  assert.ok(placement.minBoundaryDistance > PROFILE_HOTSPOT.interactionRadius + PLAYER_COLLISION_RADIUS);

  assert.equal(isWithinHotspotRange(0, -3.5, PROFILE_HOTSPOT), true);
  assert.equal(isWithinHotspotRange(0, -3.2, PROFILE_HOTSPOT), true);
  assert.equal(isWithinHotspotRange(1.2, -3.6, PROFILE_HOTSPOT), true);
  assert.equal(isWithinHotspotRange(0, -3.19, PROFILE_HOTSPOT), false);
  assert.equal(isWithinHotspotRange(1.5, -3.8, PROFILE_HOTSPOT), false);
});

originalTest('17. Unified coordinator: stale eligibility rejection, duplicate guard, and no permanent lock', () => {
  let pos = { x: 0, z: -5.0 };
  let modalOpen = false;
  let joystickOwned = false;
  let vpFocused = true;
  let clearedCount = 0;
  let vpFocusedCalls = 0;
  let btnFocusedCalls = 0;
  const requests: Array<{ profileId: string; inputMethod: string }> = [];

  const coord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => pos,
    isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
    isModalOpen: () => modalOpen,
    isJoystickOwned: () => joystickOwned,
    isViewportKeyboardFocused: () => vpFocused,
    ensureViewportFocusForSceneTrigger: () => { vpFocusedCalls += 1; },
    ensureButtonFocusForButtonTrigger: () => { btnFocusedCalls += 1; },
    onClearInputsForModalOpen: () => { clearedCount += 1; },
    onOpenProfile: (req) => {
      requests.push(req);
      return true;
    },
  });

  pos = { x: 0, z: 0 };
  assert.deepEqual(coord.activate('keyboard-e'), { accepted: false, reason: 'out-of-range' });
  assert.equal(coord.isPending(), false);

  pos = { x: 0, z: -5.0 };
  assert.deepEqual(coord.activate('keyboard-e'), { accepted: true, reason: null });
  assert.equal(coord.isPending(), true);
  assert.equal(vpFocusedCalls, 1);
  assert.equal(clearedCount, 1);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].inputMethod, 'keyboard');

  assert.deepEqual(coord.activate('native-button'), { accepted: false, reason: 'pending-activation' });
  assert.equal(requests.length, 1);

  coord.syncModalState(true);
  modalOpen = true;
  assert.deepEqual(coord.activate('native-button'), { accepted: false, reason: 'modal-open' });
  modalOpen = false;
  coord.syncModalState(false);

  assert.deepEqual(coord.activate('native-button', { inputMethod: 'touch' }), { accepted: true, reason: null });
  assert.equal(btnFocusedCalls, 1);
  assert.equal(requests[1].inputMethod, 'touch');

  coord.syncModalState(true);
  modalOpen = true;
  modalOpen = false;
  coord.syncModalState(false);

  joystickOwned = true;
  assert.deepEqual(coord.activate('marker-tap', { gestureValid: true }), { accepted: false, reason: 'joystick-owned' });
  joystickOwned = false;

  vpFocused = false;
  assert.deepEqual(coord.activate('keyboard-e'), { accepted: false, reason: 'viewport-unfocused' });
});

originalTest('18. Keyboard E-key rules, native button focus isolation, Enter/Space preservation, and modal fresh E', () => {
  withMockDom(({ setActive, viewport, childButton, emitKey, emitFocusOut }) => {
    const kb = createKeyboardInputController();
    let interactCount = 0;
    kb.setInteractHandler(() => {
      interactCount += 1;
    });
    const detach = kb.attach(viewport);

    kb.setPaused(true);
    emitKey('keydown', 'KeyE', { key: 'e' });
    assert.equal(interactCount, 0);
    kb.setPaused(false);
    emitKey('keydown', 'KeyE', { key: 'e', repeat: true });
    emitKey('keydown', 'KeyE', { key: 'e', repeat: false });
    assert.equal(interactCount, 0);

    emitKey('keyup', 'KeyE', { key: 'e' });
    emitKey('keydown', 'KeyE', { key: 'e', repeat: false });
    assert.equal(interactCount, 1);
    emitKey('keydown', 'KeyE', { key: 'e', repeat: true });
    assert.equal(interactCount, 1);
    emitKey('keyup', 'KeyE', { key: 'e' });

    emitKey('keydown', 'KeyE', { key: 'e', ctrlKey: true });
    assert.equal(interactCount, 1);
    emitKey('keyup', 'KeyE', { key: 'e' });

    emitKey('keydown', 'KeyW');
    assert.equal(kb.getPressedCount(), 1);
    setActive(childButton);
    emitFocusOut(childButton);
    assert.equal(kb.getPressedCount(), 0);
    const enterEv = emitKey('keydown', 'Enter', { key: 'Enter' });
    const spaceEv = emitKey('keydown', 'Space', { key: ' ' });
    assert.equal(enterEv.defaultPrevented, false);
    assert.equal(spaceEv.defaultPrevented, false);
    const eOnButton = emitKey('keydown', 'KeyE', { key: 'e' });
    assert.equal(eOnButton.defaultPrevented, false);
    assert.equal(interactCount, 1);
    emitKey('keyup', 'KeyE', { key: 'e' });

    detach();
  });
});

originalTest('19. Marker pointer gestures: drag vs tap, joystick release over marker, and cancellation', () => {
  const tracker = createMarkerGestureTracker(HOTSPOT_POINTER_DRAG_THRESHOLD_PX);

  assert.equal(tracker.begin(1, 100, 100, 'touch', true), true);
  assert.equal(tracker.move(1, 105, 104, true), true);
  assert.deepEqual(tracker.complete(1, 105, 104, true), { accepted: true, pointerType: 'touch' });

  assert.equal(tracker.begin(2, 100, 100, 'mouse', true), true);
  assert.equal(tracker.move(2, 110, 100, true), false);
  assert.equal(tracker.isActive(), false);
  assert.deepEqual(tracker.complete(2, 110, 100, true), { accepted: false, pointerType: 'mouse' });

  assert.deepEqual(tracker.complete(3, 100, 100, true), { accepted: false, pointerType: 'mouse' });

  assert.equal(tracker.begin(4, 100, 100, 'mouse', true), true);
  assert.equal(tracker.move(4, 101, 101, false), false);
  assert.deepEqual(tracker.complete(4, 101, 101, false), { accepted: false, pointerType: 'mouse' });

  assert.equal(tracker.begin(5, 100, 100, 'touch', true), true);
  assert.equal(tracker.cancel(5), true);
  assert.deepEqual(tracker.complete(5, 100, 100, true), { accepted: false, pointerType: 'touch' });
});

// --- Additional Batch 13 activation lifecycle regression tests ---
additionalTest('20. Delayed modal commitment exceeding 250ms preserves lock without premature timeout unlock', () => {
  let modalOpen = false;
  let dispatchCount = 0;
  const origSetTimeout = globalThis.setTimeout;
  const scheduledCallbacks: Array<() => void> = [];
  (globalThis as Record<string, unknown>).setTimeout = ((cb: () => void) => {
    scheduledCallbacks.push(cb);
    return 1 as unknown as ReturnType<typeof setTimeout>;
  }) as typeof setTimeout;

  try {
    const coord = createHotspotActivationCoordinator({
      hotspot: PROFILE_HOTSPOT,
      getPlayerPosition: () => ({ x: 0, z: -5.0 }),
      isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
      isModalOpen: () => modalOpen,
      isJoystickOwned: () => false,
      isViewportKeyboardFocused: () => true,
      ensureViewportFocusForSceneTrigger: () => {},
      ensureButtonFocusForButtonTrigger: () => {},
      onClearInputsForModalOpen: () => {},
      onOpenProfile: () => {
        dispatchCount += 1;
        return true;
      },
    });

    assert.deepEqual(coord.activate('keyboard-e'), { accepted: true, reason: null });
    assert.equal(coord.isPending(), true);
    // Coordinator must NOT schedule any arbitrary fallback timeout.
    assert.equal(scheduledCallbacks.length, 0);

    // Even if syncModalState(false) fires repeatedly before modal commits, lock stays active!
    coord.syncModalState(false);
    coord.syncModalState(false);
    assert.equal(coord.isPending(), true);
    assert.deepEqual(coord.activate('marker-click', { gestureValid: true }), {
      accepted: false,
      reason: 'pending-activation',
    });
    assert.equal(dispatchCount, 1);

    // Modal eventually opens and then closes cleanly.
    modalOpen = true;
    coord.syncModalState(true);
    modalOpen = false;
    coord.syncModalState(false);
    assert.equal(coord.isPending(), false);
  } finally {
    globalThis.setTimeout = origSetTimeout;
  }
});

additionalTest('21. Lifecycle completes cleanly across open -> duplicate reject -> dismissal -> fresh reactivation', () => {
  let modalOpen = false;
  const dispatches: string[] = [];
  const coord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
    isModalOpen: () => modalOpen,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: (req) => {
      dispatches.push(req.inputMethod);
      return true;
    },
  });

  assert.deepEqual(coord.activate('native-button', { inputMethod: 'keyboard' }), {
    accepted: true,
    reason: null,
  });
  assert.deepEqual(coord.activate('keyboard-e'), {
    accepted: false,
    reason: 'pending-activation',
  });
  modalOpen = true;
  coord.syncModalState(true);
  assert.deepEqual(coord.activate('native-button'), {
    accepted: false,
    reason: 'modal-open',
  });

  modalOpen = false;
  coord.syncModalState(false);
  assert.deepEqual(coord.activate('marker-click', { gestureValid: true }), {
    accepted: true,
    reason: null,
  });
  assert.deepEqual(dispatches, ['keyboard', 'click']);
});

additionalTest('22. Releases lock immediately on explicit rejection or dispatch failure', () => {
  let shouldThrow = true;
  let returnFalse = false;
  const coord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
    isModalOpen: () => false,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: () => {
      if (shouldThrow) throw new Error('Simulated dispatch failure');
      if (returnFalse) return false;
      return true;
    },
  });

  assert.throws(() => coord.activate('keyboard-e'), /Simulated dispatch failure/);
  assert.equal(coord.isPending(), false);

  shouldThrow = false;
  returnFalse = true;
  assert.deepEqual(coord.activate('keyboard-e'), {
    accepted: false,
    reason: 'host-rejected',
  });
  assert.equal(coord.isPending(), false);

  returnFalse = false;
  assert.deepEqual(coord.activate('keyboard-e'), {
    accepted: true,
    reason: null,
  });
  assert.equal(coord.isPending(), true);
  coord.rejectPending();
  assert.equal(coord.isPending(), false);
});

additionalTest('23. Unmount/dispose cleans lock and blocks stale callbacks safely', () => {
  let dispatchCount = 0;
  const coord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
    isModalOpen: () => false,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: () => {
      dispatchCount += 1;
      return true;
    },
  });

  assert.deepEqual(coord.activate('keyboard-e'), { accepted: true, reason: null });
  assert.equal(coord.isPending(), true);

  coord.dispose();
  assert.equal(coord.isDisposed(), true);
  assert.equal(coord.isPending(), false);

  // Stale modal sync or stale activation after unmount must no-op cleanly.
  coord.syncModalState(true);
  assert.equal(coord.isPending(), false);
  assert.deepEqual(coord.activate('native-button'), {
    accepted: false,
    reason: 'disposed',
  });
  assert.equal(dispatchCount, 1);
});

additionalTest('24. Pre-dispatch rejection preserves distance & input ownership checks without locking', () => {
  let pos = { x: 0, z: 0 };
  let joystickOwned = true;
  const coord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => pos,
    isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
    isModalOpen: () => false,
    isJoystickOwned: () => joystickOwned,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: () => true,
  });

  assert.deepEqual(coord.activate('keyboard-e'), {
    accepted: false,
    reason: 'joystick-owned',
  });
  assert.equal(coord.isPending(), false);

  joystickOwned = false;
  assert.deepEqual(coord.activate('keyboard-e'), {
    accepted: false,
    reason: 'out-of-range',
  });
  assert.equal(coord.isPending(), false);

  pos = { x: 0, z: -5.2 };
  assert.deepEqual(coord.activate('keyboard-e'), { accepted: true, reason: null });
  assert.equal(coord.isPending(), true);
});

additionalTest('25. Synchronous boolean bridge rejection releases coordinator without locking inputs', () => {
  let clearedCount = 0;
  let hostAccepts = false;
  let modalOpen = false;
  const coord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isProfileIdValid: PROTOTYPE_PROFILE_VALIDATOR,
    isModalOpen: () => modalOpen,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => { clearedCount += 1; },
    onOpenProfile: () => hostAccepts,
  });

  // Silent host rejection returns false -> coordinator releases immediately and inputs are not cleared/paused.
  assert.deepEqual(coord.activate('keyboard-e'), { accepted: false, reason: 'host-rejected' });
  assert.equal(coord.isPending(), false);
  assert.equal(clearedCount, 0);

  // When host accepts (returns true), inputs clear and lock holds until modal lifecycle completes.
  hostAccepts = true;
  assert.deepEqual(coord.activate('keyboard-e'), { accepted: true, reason: null });
  assert.equal(coord.isPending(), true);
  assert.equal(clearedCount, 1);

  modalOpen = true;
  coord.syncModalState(true);
  modalOpen = false;
  coord.syncModalState(false);
  assert.equal(coord.isPending(), false);
});

// --- Phase 1 / Batch 1 world runtime and independent parity tests ---
function deepFreezeValue<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.freeze(value);
    for (const key of Object.keys(value as Record<string, unknown>)) {
      deepFreezeValue((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

additionalTest('26. Prototype runtime compilation preserves exact bounds, spawn, ground, lighting, and hotspot', () => {
  const compiled = compileWorldRuntime(PHASE0_WORLD);

  assert.equal(compiled.worldId, 'phase-0-plaza');
  assert.deepEqual(compiled.bounds, PHASE0_PARITY_BASELINE.worldBounds);
  assert.equal(compiled.playerAssetUrl, PHASE0_PARITY_BASELINE.player.assetPath);
  assert.equal(compiled.spawn.valid, true);
  assert.equal(compiled.spawn.usedFallback, false);
  assert.equal(compiled.spawn.x, PHASE0_PARITY_BASELINE.player.spawn.x);
  assert.equal(compiled.spawn.y, PHASE0_PARITY_BASELINE.player.spawn.y);
  assert.equal(compiled.spawn.z, PHASE0_PARITY_BASELINE.player.spawn.z);
  assert.ok(Math.abs(compiled.spawn.yaw - PHASE0_PARITY_BASELINE.player.spawn.yawRad) < 1e-9);
  assert.deepEqual(
    compiled.spawnFallbacks.map((s) => [s.position[0], s.position[2]]),
    PHASE0_PARITY_BASELINE.player.spawn.fallbackCandidates.map((c) => [c[0], c[1]]),
  );

  assert.equal(compiled.ground.surfaceY, PHASE0_PARITY_BASELINE.surfaces.pavementTopYM);
  assert.deepEqual(
    compiled.ground.plane.position,
    PHASE0_PARITY_BASELINE.surfaces.groundPlane.position,
  );
  assert.deepEqual(
    compiled.ground.plane.size,
    PHASE0_PARITY_BASELINE.surfaces.groundPlane.geometryArgs,
  );
  assert.equal(
    compiled.ground.plane.color,
    PHASE0_PARITY_BASELINE.surfaces.groundPlane.color,
  );

  assert.equal(
    compiled.lighting.backgroundColor,
    PHASE0_PARITY_BASELINE.lightingAndBackground.backgroundColor,
  );
  assert.deepEqual(
    compiled.lighting.hemisphere,
    PHASE0_PARITY_BASELINE.lightingAndBackground.hemisphereLight,
  );
  assert.deepEqual(
    compiled.lighting.directional,
    PHASE0_PARITY_BASELINE.lightingAndBackground.directionalLight,
  );

  assert.ok(compiled.profileHotspot);
  assert.equal(compiled.profileHotspot.id, PHASE0_PARITY_BASELINE.hotspot.id);
  assert.equal(compiled.profileHotspot.profileId, PHASE0_PARITY_BASELINE.hotspot.profileId);
  assert.equal(compiled.profileHotspot.label, PHASE0_PARITY_BASELINE.hotspot.label);
  assert.equal(compiled.profileHotspot.x, PHASE0_PARITY_BASELINE.hotspot.x);
  assert.equal(compiled.profileHotspot.y, PHASE0_PARITY_BASELINE.hotspot.y);
  assert.equal(compiled.profileHotspot.z, PHASE0_PARITY_BASELINE.hotspot.z);
  assert.equal(
    compiled.profileHotspot.interactionRadius,
    PHASE0_PARITY_BASELINE.hotspot.interactionRadius,
  );
  assert.equal(compiled.hotspotPlacement?.valid, true);
  assert.equal(compiled.hotspotPlacement?.approachClear, true);
});

additionalTest('27. Independent parity baseline matches all 38 placements, 20 street models, 21 preloads, and 16 colliders', () => {
  const compiled = compileWorldRuntime(PHASE0_WORLD);

  assert.deepEqual(
    compiled.uniqueStreetAssetUrls,
    PHASE0_PARITY_BASELINE.uniqueStreetAssetPaths,
  );
  assert.equal(compiled.uniqueStreetAssetUrls.length, 20);
  assert.deepEqual(
    compiled.preloadAssetUrls,
    PHASE0_PARITY_BASELINE.preloadAssetPaths,
  );
  assert.equal(compiled.preloadAssetUrls.length, 21);

  assert.equal(compiled.placements.length, PHASE0_PARITY_BASELINE.placements.length);
  assert.equal(compiled.placements.length, 38);
  for (let i = 0; i < compiled.placements.length; i += 1) {
    const actual = compiled.placements[i];
    const expected = PHASE0_PARITY_BASELINE.placements[i];
    const expectedRot = 'rotationY' in expected ? expected.rotationY : 0;
    assert.equal(actual.id, expected.id);
    assert.equal(actual.assetUrl, expected.assetPath);
    assert.equal(actual.category, expected.category);
    assert.ok(Math.abs(actual.position[0] - expected.position[0]) < 1e-6);
    assert.ok(Math.abs(actual.position[1] - expected.position[1]) < 1e-6);
    assert.ok(Math.abs(actual.position[2] - expected.position[2]) < 1e-6);
    assert.ok(Math.abs(actual.rotationY - expectedRot) < 1e-6);
    assert.ok(Math.abs(actual.scale - expected.scale) < 1e-6);
  }

  assert.equal(
    compiled.staticColliders.length,
    PHASE0_PARITY_BASELINE.derivedWorldColliders.length,
  );
  assert.equal(compiled.staticColliders.length, 16);
  for (let i = 0; i < compiled.staticColliders.length; i += 1) {
    const actual = compiled.staticColliders[i];
    const expected = PHASE0_PARITY_BASELINE.derivedWorldColliders[i];
    assert.equal(actual.id, expected.id);
    assert.ok(Math.abs(actual.minX - expected.minX) < 1e-6);
    assert.ok(Math.abs(actual.maxX - expected.maxX) < 1e-6);
    assert.ok(Math.abs(actual.minZ - expected.minZ) < 1e-6);
    assert.ok(Math.abs(actual.maxZ - expected.maxZ) < 1e-6);
  }
});

additionalTest('28. Asset resolution rejects missing playerAssetId, unknown placement assetId, and invalid scale', () => {
  const missingPlayerWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    playerAssetId: 'does-not-exist',
  };
  assert.throws(() => compileWorldRuntime(missingPlayerWorld), /playerAssetId/);

  const missingPlacementWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    placements: [
      ...PHASE0_WORLD.placements,
      {
        id: 'orphan-prop',
        assetId: 'missing-asset',
        category: 'prop',
        position: [0, 0.16, 0],
        scale: 1,
      },
    ],
  };
  assert.throws(() => compileWorldRuntime(missingPlacementWorld), /missing-asset/);

  const badScaleWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    placements: [
      {
        id: 'bad-scale',
        assetId: 'road-end',
        category: 'road',
        position: [0, 0, 0],
        scale: 0,
      },
    ],
  };
  assert.throws(() => compileWorldRuntime(badScaleWorld), /positive scale/);
});

additionalTest('29. Ordered spawn fallback selection tries candidates in sequence and surfaces impossible spawns', () => {
  const orderedWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    id: 'ordered-spawn-test',
    bounds: { minX: -12, maxX: 12, minZ: -12, maxZ: 12 },
    defaultSpawn: { id: 'primary', position: [0, 0.25, 0], yaw: 0 },
    fallbackSpawns: [
      { id: 'fb-first', position: [0, 0.25, 4], yaw: 1.0 },
      { id: 'fb-second', position: [5, 0.5, -3], yaw: 2.0 },
    ],
    assets: {
      player: { url: '/assets/models/character/Casual_Male.gltf' },
      pad: { url: '/assets/models/roads/tile-low.glb' },
      crate: {
        url: '/assets/models/props/dumpster.glb',
        collision: { centerX: 0, centerZ: 0, halfX: 1, halfZ: 1 },
      },
    },
    playerAssetId: 'player',
    placements: [
      { id: 'block-primary', assetId: 'crate', category: 'prop', position: [0, 0, 0], scale: 1 },
      { id: 'block-fb-first', assetId: 'crate', category: 'prop', position: [0, 0, 4], scale: 1 },
    ],
    ground: {
      surfaceY: 0.25,
      plane: { position: [0, 0, 0], size: [30, 30], color: '#556677' },
    },
    profileHotspots: [],
  };

  const compiled = compileWorldRuntime(orderedWorld);
  assert.equal(compiled.spawn.valid, true);
  assert.equal(compiled.spawn.usedFallback, true);
  assert.equal(compiled.spawn.id, 'fb-second');
  assert.equal(compiled.spawn.x, 5);
  assert.equal(compiled.spawn.y, 0.5);
  assert.equal(compiled.spawn.z, -3);
  assert.equal(compiled.spawn.yaw, 2.0);

  const impossibleWorld: WorldDefinition = {
    ...orderedWorld,
    id: 'impossible-spawn-world',
    bounds: { minX: -1, maxX: 1, minZ: -1, maxZ: 1 },
    fallbackSpawns: [],
    placements: [
      { id: 'full-cover', assetId: 'crate', category: 'prop', position: [0, 0, 0], scale: 5 },
    ],
  };
  const failed = compileWorldRuntime(impossibleWorld);
  assert.equal(failed.spawn.valid, false);
  assert.equal(failed.spawn.usedFallback, true);
  assert.ok(failed.spawn.reason);
});

additionalTest('30. Synthetic alternate world compiles custom bounds, spawn, lighting, colliders, and clamps movement', () => {
  const syntheticWorld: WorldDefinition = {
    id: 'synthetic-fc-block',
    name: 'Synthetic Courtyard',
    bounds: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
    defaultSpawn: { id: 'courtyard-entry', position: [2, 0.4, 3], yaw: Math.PI / 2 },
    fallbackSpawns: [],
    playerAssetId: 'runner',
    assets: {
      runner: { url: '/assets/models/character/Casual_Male.gltf' },
      floor: { url: '/assets/models/roads/road-square.glb' },
      pillar: {
        url: '/assets/models/props/traffic-light.glb',
        collision: { centerX: 0, centerZ: 0, halfX: 0.5, halfZ: 0.5 },
      },
    },
    placements: [
      { id: 'floor-0', assetId: 'floor', category: 'road', position: [0, 0, 0], scale: 8 },
      { id: 'pillar-center', assetId: 'pillar', category: 'prop', position: [0, 0.4, 0], scale: 1 },
    ],
    ground: {
      surfaceY: 0.4,
      plane: { position: [0, -0.05, 0], size: [40, 40], color: '#445566' },
    },
    lighting: {
      backgroundColor: '#112233',
      hemisphere: { skyColor: '#ddeeff', groundColor: '#223344', intensity: 0.8 },
      directional: { position: [10, 20, -10], intensity: 1.1, castShadow: false },
    },
    profileHotspots: [
      {
        id: 'courtyard-host',
        profileId: 'synthetic-person',
        label: 'Synthetic Host',
        x: -3,
        y: 0.4,
        z: -2,
        interactionRadius: 2.5,
      },
    ],
  };

  const compiled = compileWorldRuntime(syntheticWorld);
  assert.deepEqual(compiled.bounds, { minX: -8, maxX: 8, minZ: -6, maxZ: 6 });
  assert.equal(compiled.staticColliders.length, 1);
  assert.equal(compiled.spawn.x, 2);
  assert.equal(compiled.spawn.y, 0.4);
  assert.equal(compiled.spawn.z, 3);
  assert.equal(compiled.profileHotspot?.id, 'courtyard-host');
  assert.equal(compiled.hotspotPlacement?.valid, true);

  // Verify movement clamps strictly to synthetic world bounds (not Phase 0 bounds)
  const motion = {
    x: compiled.spawn.x,
    y: compiled.spawn.y,
    z: compiled.spawn.z,
    yaw: compiled.spawn.yaw,
  };
  for (let i = 0; i < 80; i += 1) {
    stepPlayerMovement(
      motion,
      { forward: 0, right: 1 },
      0,
      -1,
      0.05,
      compiled.bounds,
      compiled.staticColliders,
    );
  }
  assert.equal(motion.x, compiled.bounds.maxX);
});

additionalTest('31. Zero hotspots supported cleanly while multiple hotspots are rejected explicitly', () => {
  const zeroHotspotWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    id: 'zero-hotspot-world',
    profileHotspots: [],
  };
  const compiledZero = compileWorldRuntime(zeroHotspotWorld);
  assert.equal(compiledZero.profileHotspot, null);
  assert.equal(compiledZero.hotspotPlacement, null);

  const noHotspotCoord = createHotspotActivationCoordinator({
    hotspot: compiledZero.profileHotspot,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isProfileIdValid: () => true,
    isModalOpen: () => false,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: () => true,
  });
  assert.deepEqual(noHotspotCoord.activate('keyboard-e'), {
    accepted: false,
    reason: 'no-hotspot',
  });

  const multiHotspotWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    id: 'multi-hotspot-world',
    profileHotspots: [
      ...PHASE0_WORLD.profileHotspots,
      {
        id: 'second-marker',
        profileId: 'other-person',
        label: 'Second Marker',
        x: 5,
        y: 0.16,
        z: 5,
        interactionRadius: 2.0,
      },
    ],
  };
  assert.throws(
    () => compileWorldRuntime(multiHotspotWorld),
    /Batch 1 supports 0 or 1 profile hotspot/,
  );
});

additionalTest('32. Decoupled profile validator fails closed when omitted and honors injected validation', () => {
  const absentValidatorCoord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isModalOpen: () => false,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: () => true,
  });
  assert.deepEqual(absentValidatorCoord.activate('keyboard-e'), {
    accepted: false,
    reason: 'invalid-profile',
  });

  const rejectingValidatorCoord = createHotspotActivationCoordinator({
    hotspot: PROFILE_HOTSPOT,
    getPlayerPosition: () => ({ x: 0, z: -5.0 }),
    isProfileIdValid: () => false,
    isModalOpen: () => false,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: () => true,
  });
  assert.deepEqual(rejectingValidatorCoord.activate('native-button'), {
    accepted: false,
    reason: 'invalid-profile',
  });

  const customCoord = createHotspotActivationCoordinator({
    hotspot: {
      id: 'custom-hotspot',
      profileId: 'injected-id',
      label: 'Injected Person',
      x: 1,
      y: 0.16,
      z: 1,
      interactionRadius: 2.0,
    },
    getPlayerPosition: () => ({ x: 1, z: 1.5 }),
    isProfileIdValid: (id) => id === 'injected-id',
    isModalOpen: () => false,
    isJoystickOwned: () => false,
    isViewportKeyboardFocused: () => true,
    ensureViewportFocusForSceneTrigger: () => {},
    ensureButtonFocusForButtonTrigger: () => {},
    onClearInputsForModalOpen: () => {},
    onOpenProfile: (req) => req.profileId === 'injected-id',
  });
  assert.deepEqual(customCoord.activate('keyboard-e'), {
    accepted: true,
    reason: null,
  });
});

additionalTest('33. Source WorldDefinition remains unmutated under recursive freeze during compilation', () => {
  const sourceCopy: WorldDefinition = deepFreezeValue(
    JSON.parse(JSON.stringify(PHASE0_WORLD)) as WorldDefinition,
  );
  const compiled = compileWorldRuntime(sourceCopy);

  assert.equal(compiled.placements.length, sourceCopy.placements.length);
  assert.notEqual(compiled.placements, sourceCopy.placements);
  assert.notEqual(compiled.bounds, sourceCopy.bounds);
  assert.notEqual(compiled.ground, sourceCopy.ground);
  assert.notEqual(compiled.lighting, sourceCopy.lighting);
});

additionalTest('34. Integrated validateWorld seam validates PHASE0_WORLD cleanly and blocks prototype-key asset lookups', () => {
  assert.deepEqual(validateWorld(PHASE0_WORLD), []);

  const protoAttackWorld: WorldDefinition = {
    ...PHASE0_WORLD,
    playerAssetId: 'constructor',
  };
  assert.ok(validateWorld(protoAttackWorld).length > 0);
  assert.throws(() => compileWorldRuntime(protoAttackWorld), /playerAssetId/);
});

console.log(`ORIGINAL_TESTS_PASSED: ${originalPassed}`);
console.log(`ADDITIONAL_TESTS_PASSED: ${additionalPassed}`);
console.log(`ALL_LOGIC_TESTS_PASSED: ${originalPassed + additionalPassed}`);
