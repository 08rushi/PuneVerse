export type MoveKey =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right';

export interface MovementInputAxes {
  forward: number;
  right: number;
}

const CODE_TO_MOVE_KEY: Record<string, MoveKey> = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};

const KEY_TO_MOVE_KEY: Record<string, MoveKey> = {
  w: 'forward',
  arrowup: 'forward',
  s: 'backward',
  arrowdown: 'backward',
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
};

export function resolveMoveKey(
  event: Pick<KeyboardEvent, 'code' | 'key'>,
): MoveKey | null {
  if (event.code && event.code in CODE_TO_MOVE_KEY) {
    return CODE_TO_MOVE_KEY[event.code];
  }
  const normalizedKey = event.key?.toLowerCase();
  if (normalizedKey && normalizedKey in KEY_TO_MOVE_KEY) {
    return KEY_TO_MOVE_KEY[normalizedKey];
  }
  return null;
}

export function sampleAxesFromKeys(
  pressedKeys: ReadonlySet<MoveKey>,
  out: MovementInputAxes = { forward: 0, right: 0 },
): MovementInputAxes {
  const forward =
    (pressedKeys.has('forward') ? 1 : 0) -
    (pressedKeys.has('backward') ? 1 : 0);
  const right =
    (pressedKeys.has('right') ? 1 : 0) -
    (pressedKeys.has('left') ? 1 : 0);
  out.forward = forward;
  out.right = right;
  return out;
}

export interface KeyboardInputController {
  sampleAxes: (out?: MovementInputAxes) => MovementInputAxes;
  clear: () => void;
  setPaused: (paused: boolean) => void;
  setExternalOwnerActive: (active: boolean) => void;
  attach: (viewportEl: HTMLElement) => () => void;
  getPressedCount: () => number;
}

function doesViewportOwnFocus(viewportEl: HTMLElement | null): boolean {
  if (!viewportEl || typeof document === 'undefined') return false;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  if (viewportEl.contains(active)) return true;
  // Support focus handoff from the parent shell scene region (tabIndex=-1).
  const parent = viewportEl.parentElement;
  return parent !== null && active === parent;
}

export function createKeyboardInputController(): KeyboardInputController {
  const pressedKeys = new Set<MoveKey>();
  let paused = false;
  let externalOwnerActive = false;
  let attachedViewport: HTMLElement | null = null;

  const clear = () => {
    pressedKeys.clear();
  };

  const setPaused = (nextPaused: boolean) => {
    if (paused !== nextPaused) {
      paused = nextPaused;
      // Clear both on pause and on resume so fresh input is required after dismissal.
      pressedKeys.clear();
    }
  };

  const setExternalOwnerActive = (nextActive: boolean) => {
    if (externalOwnerActive !== nextActive) {
      externalOwnerActive = nextActive;
      // Clear on ownership begin and end so held keys never carry across joystick handoff.
      pressedKeys.clear();
    }
  };

  const sampleAxes = (
    out: MovementInputAxes = { forward: 0, right: 0 },
  ): MovementInputAxes => {
    if (paused || externalOwnerActive || !doesViewportOwnFocus(attachedViewport)) {
      out.forward = 0;
      out.right = 0;
      return out;
    }
    return sampleAxesFromKeys(pressedKeys, out);
  };

  const attach = (viewportEl: HTMLElement): (() => void) => {
    attachedViewport = viewportEl;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (paused || externalOwnerActive) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const moveKey = resolveMoveKey(event);
      if (!moveKey) return;

      if (!doesViewportOwnFocus(viewportEl)) return;

      event.preventDefault();
      if (event.repeat) return;

      pressedKeys.add(moveKey);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      const moveKey = resolveMoveKey(event);
      if (!moveKey) return;
      pressedKeys.delete(moveKey);
    };

    const handleWindowBlur = () => {
      pressedKeys.clear();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        pressedKeys.clear();
      }
    };

    const handleViewportFocusOut = (event: FocusEvent) => {
      const nextTarget = event.relatedTarget;
      if (
        nextTarget instanceof HTMLElement &&
        (viewportEl.contains(nextTarget) || nextTarget === viewportEl.parentElement)
      ) {
        return;
      }
      pressedKeys.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    viewportEl.addEventListener('blur', handleWindowBlur);
    viewportEl.addEventListener('focusout', handleViewportFocusOut);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      viewportEl.removeEventListener('blur', handleWindowBlur);
      viewportEl.removeEventListener('focusout', handleViewportFocusOut);
      pressedKeys.clear();
      if (attachedViewport === viewportEl) {
        attachedViewport = null;
      }
    };
  };

  return {
    sampleAxes,
    clear,
    setPaused,
    setExternalOwnerActive,
    attach,
    getPressedCount: () => pressedKeys.size,
  };
}
