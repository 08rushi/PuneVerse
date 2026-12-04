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
  setInteractHandler: (handler: (() => void) | null) => void;
  isViewportFocused: () => boolean;
  attach: (viewportEl: HTMLElement) => () => void;
  getPressedCount: () => number;
}

function isInteractKey(event: Pick<KeyboardEvent, 'code' | 'key'>): boolean {
  if (event.code === 'KeyE') return true;
  return event.key?.toLowerCase() === 'e';
}

export function doesViewportOwnGameplayFocus(
  viewportEl: HTMLElement | null,
): boolean {
  if (!viewportEl || typeof document === 'undefined') return false;
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return false;
  if (active === viewportEl) return true;
  // Support focus handoff from the parent shell scene region (tabIndex=-1),
  // while excluding interactive child controls such as the native hotspot button.
  const parent = viewportEl.parentElement;
  return parent !== null && active === parent;
}

export function createKeyboardInputController(): KeyboardInputController {
  const pressedKeys = new Set<MoveKey>();
  let paused = false;
  let externalOwnerActive = false;
  let interactKeyHeld = false;
  let interactHandler: (() => void) | null = null;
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

  const setInteractHandler = (handler: (() => void) | null) => {
    interactHandler = handler;
  };

  const sampleAxes = (
    out: MovementInputAxes = { forward: 0, right: 0 },
  ): MovementInputAxes => {
    if (
      paused ||
      externalOwnerActive ||
      !doesViewportOwnGameplayFocus(attachedViewport)
    ) {
      out.forward = 0;
      out.right = 0;
      return out;
    }
    return sampleAxesFromKeys(pressedKeys, out);
  };

  const attach = (viewportEl: HTMLElement): (() => void) => {
    attachedViewport = viewportEl;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isInteractKey(event)) {
        const wasHeld = interactKeyHeld;
        interactKeyHeld = true;
        if (
          paused ||
          externalOwnerActive ||
          event.ctrlKey ||
          event.altKey ||
          event.metaKey ||
          !doesViewportOwnGameplayFocus(viewportEl)
        ) {
          return;
        }
        event.preventDefault();
        if (event.repeat || wasHeld) return;
        interactHandler?.();
        return;
      }

      if (paused || externalOwnerActive) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

      const moveKey = resolveMoveKey(event);
      if (!moveKey) return;

      if (!doesViewportOwnGameplayFocus(viewportEl)) return;

      event.preventDefault();
      if (event.repeat) return;

      pressedKeys.add(moveKey);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (isInteractKey(event)) {
        interactKeyHeld = false;
      }
      const moveKey = resolveMoveKey(event);
      if (!moveKey) return;
      pressedKeys.delete(moveKey);
    };

    const handleWindowBlur = () => {
      pressedKeys.clear();
      interactKeyHeld = false;
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        pressedKeys.clear();
        interactKeyHeld = false;
      }
    };

    const handleViewportFocusOut = (event: FocusEvent) => {
      const nextTarget = event.relatedTarget;
      if (
        nextTarget instanceof HTMLElement &&
        (nextTarget === viewportEl || nextTarget === viewportEl.parentElement)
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
    setInteractHandler,
    isViewportFocused: () => doesViewportOwnGameplayFocus(attachedViewport),
    attach,
    getPressedCount: () => pressedKeys.size,
  };
}
