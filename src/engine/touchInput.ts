import type {
  KeyboardInputController,
  MovementInputAxes,
} from './keyboardInput';

export const TOUCH_JOYSTICK_DEAD_ZONE = 0.15;

export interface JoystickKnobOffset {
  x: number;
  y: number;
}

export interface PointerCaptureTarget {
  setPointerCapture?: (pointerId: number) => void;
  releasePointerCapture?: (pointerId: number) => void;
  hasPointerCapture?: (pointerId: number) => boolean;
}

export interface TouchInputControllerOptions {
  deadZone?: number;
  onOwnershipChange?: (owned: boolean) => void;
}

export interface TouchInputController {
  beginPointer: (
    pointerId: number,
    clientX: number,
    clientY: number,
    centerX: number,
    centerY: number,
    maxRadiusPx: number,
    captureTarget?: PointerCaptureTarget | null,
  ) => boolean;
  movePointer: (pointerId: number, clientX: number, clientY: number) => boolean;
  endPointer: (pointerId?: number) => boolean;
  setPaused: (paused: boolean) => void;
  setOwnershipChangeListener: (
    listener: ((owned: boolean) => void) | null,
  ) => void;
  clear: () => void;
  isOwned: () => boolean;
  getActivePointerId: () => number | null;
  sampleAxes: (out?: MovementInputAxes) => MovementInputAxes;
  getKnobOffset: (out?: JoystickKnobOffset) => JoystickKnobOffset;
}

export function remapJoystickDeflection(
  dxPx: number,
  dyPx: number,
  maxRadiusPx: number,
  deadZone: number = TOUCH_JOYSTICK_DEAD_ZONE,
  outAxes: MovementInputAxes = { forward: 0, right: 0 },
  outKnob: JoystickKnobOffset = { x: 0, y: 0 },
): MovementInputAxes {
  if (
    !Number.isFinite(dxPx) ||
    !Number.isFinite(dyPx) ||
    !Number.isFinite(maxRadiusPx) ||
    maxRadiusPx <= 0
  ) {
    outAxes.forward = 0;
    outAxes.right = 0;
    outKnob.x = 0;
    outKnob.y = 0;
    return outAxes;
  }

  const dist = Math.hypot(dxPx, dyPx);
  if (dist <= 1e-6) {
    outAxes.forward = 0;
    outAxes.right = 0;
    outKnob.x = 0;
    outKnob.y = 0;
    return outAxes;
  }

  const clampedDeadZone = Math.min(Math.max(deadZone, 0), 0.95);
  const rawMag = Math.min(dist / maxRadiusPx, 1);
  const ux = dxPx / dist;
  const uy = dyPx / dist;

  outKnob.x = ux * rawMag;
  outKnob.y = uy * rawMag;

  if (rawMag <= clampedDeadZone) {
    outAxes.forward = 0;
    outAxes.right = 0;
    return outAxes;
  }

  const remappedMag = Math.min(
    1,
    Math.max(0, (rawMag - clampedDeadZone) / (1 - clampedDeadZone)),
  );
  // Screen X+ is camera right; screen Y- (dragging up) is camera forward.
  outAxes.right = ux * remappedMag;
  outAxes.forward = -uy * remappedMag;
  return outAxes;
}

function safeReleasePointerCapture(
  target: PointerCaptureTarget | null,
  pointerId: number | null,
): void {
  if (!target || pointerId === null) return;
  try {
    if (!target.hasPointerCapture || target.hasPointerCapture(pointerId)) {
      target.releasePointerCapture?.(pointerId);
    }
  } catch {
    // Pointer may already be released by the browser or unmounted DOM.
  }
}

export function createTouchInputController(
  options: TouchInputControllerOptions = {},
): TouchInputController {
  const deadZone = options.deadZone ?? TOUCH_JOYSTICK_DEAD_ZONE;
  let onOwnershipChange: ((owned: boolean) => void) | null =
    options.onOwnershipChange ?? null;

  let paused = false;
  let activePointerId: number | null = null;
  let captureTarget: PointerCaptureTarget | null = null;
  let originX = 0;
  let originY = 0;
  let radiusPx = 0;

  const axes: MovementInputAxes = { forward: 0, right: 0 };
  const knobOffset: JoystickKnobOffset = { x: 0, y: 0 };

  const endPointer = (pointerId?: number): boolean => {
    if (
      pointerId !== undefined &&
      activePointerId !== null &&
      pointerId !== activePointerId
    ) {
      return false;
    }

    const wasOwned = activePointerId !== null;
    const releasedId = activePointerId;
    const target = captureTarget;

    activePointerId = null;
    captureTarget = null;
    originX = 0;
    originY = 0;
    radiusPx = 0;
    axes.forward = 0;
    axes.right = 0;
    knobOffset.x = 0;
    knobOffset.y = 0;

    safeReleasePointerCapture(target, releasedId);
    if (wasOwned) {
      onOwnershipChange?.(false);
    }
    return wasOwned;
  };

  const beginPointer = (
    pointerId: number,
    clientX: number,
    clientY: number,
    centerX: number,
    centerY: number,
    maxRadiusPx: number,
    target: PointerCaptureTarget | null = null,
  ): boolean => {
    if (paused || activePointerId !== null) {
      return false;
    }
    if (!Number.isFinite(maxRadiusPx) || maxRadiusPx <= 0) {
      return false;
    }

    activePointerId = pointerId;
    captureTarget = target;
    originX = centerX;
    originY = centerY;
    radiusPx = maxRadiusPx;

    try {
      target?.setPointerCapture?.(pointerId);
    } catch {
      // Continue tracking safely in case synthetic event environment lacks capture.
    }

    remapJoystickDeflection(
      clientX - originX,
      clientY - originY,
      radiusPx,
      deadZone,
      axes,
      knobOffset,
    );
    onOwnershipChange?.(true);
    return true;
  };

  const movePointer = (
    pointerId: number,
    clientX: number,
    clientY: number,
  ): boolean => {
    if (paused || activePointerId === null || pointerId !== activePointerId) {
      return false;
    }
    remapJoystickDeflection(
      clientX - originX,
      clientY - originY,
      radiusPx,
      deadZone,
      axes,
      knobOffset,
    );
    return true;
  };

  const setPaused = (nextPaused: boolean) => {
    if (paused === nextPaused) return;
    paused = nextPaused;
    endPointer();
  };

  const setOwnershipChangeListener = (
    listener: ((owned: boolean) => void) | null,
  ) => {
    onOwnershipChange = listener;
  };

  const clear = () => {
    endPointer();
  };

  const sampleAxes = (
    out: MovementInputAxes = { forward: 0, right: 0 },
  ): MovementInputAxes => {
    if (paused || activePointerId === null) {
      out.forward = 0;
      out.right = 0;
      return out;
    }
    out.forward = axes.forward;
    out.right = axes.right;
    return out;
  };

  const getKnobOffset = (
    out: JoystickKnobOffset = { x: 0, y: 0 },
  ): JoystickKnobOffset => {
    out.x = knobOffset.x;
    out.y = knobOffset.y;
    return out;
  };

  return {
    beginPointer,
    movePointer,
    endPointer,
    setPaused,
    setOwnershipChangeListener,
    clear,
    isOwned: () => !paused && activePointerId !== null,
    getActivePointerId: () => activePointerId,
    sampleAxes,
    getKnobOffset,
  };
}

/**
 * Exclusive input arbitration: while joystick owns a captured pointer, joystick input
 * is sampled exclusively (even inside its dead zone); otherwise keyboard input is sampled.
 */
export function sampleExclusiveMovementAxes(
  keyboardController: KeyboardInputController | null,
  touchController: TouchInputController | null,
  out: MovementInputAxes = { forward: 0, right: 0 },
): MovementInputAxes {
  if (touchController?.isOwned()) {
    return touchController.sampleAxes(out);
  }
  if (keyboardController) {
    return keyboardController.sampleAxes(out);
  }
  out.forward = 0;
  out.right = 0;
  return out;
}
