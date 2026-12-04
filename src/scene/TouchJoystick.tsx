'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { TouchInputController } from '../engine/touchInput';

interface TouchJoystickProps {
  controller: TouchInputController;
  isPaused: boolean;
}

export function TouchJoystick({ controller, isPaused }: TouchJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const travelRadiusRef = useRef<number>(28);
  const knobScratchRef = useRef({ x: 0, y: 0 });

  const syncKnobVisual = useCallback(
    (active: boolean) => {
      const baseEl = baseRef.current;
      const knobEl = knobRef.current;
      if (baseEl) {
        baseEl.dataset.active = active ? 'true' : 'false';
      }
      if (!knobEl) return;

      const offset = controller.getKnobOffset(knobScratchRef.current);
      const travel = travelRadiusRef.current;
      const tx = offset.x * travel;
      const ty = offset.y * travel;
      knobEl.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
    },
    [controller],
  );

  useEffect(() => {
    if (isPaused) {
      controller.endPointer();
      syncKnobVisual(false);
    }
  }, [controller, isPaused, syncKnobVisual]);

  useEffect(() => {
    const handleGlobalRelease = () => {
      if (controller.endPointer()) {
        syncKnobVisual(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') {
        handleGlobalRelease();
      }
    };

    window.addEventListener('blur', handleGlobalRelease);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('blur', handleGlobalRelease);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      controller.endPointer();
    };
  }, [controller, syncKnobVisual]);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (isPaused) return;
      const baseEl = baseRef.current;
      if (!baseEl) return;

      const rect = baseEl.getBoundingClientRect();
      const maxRadius = rect.width * 0.5;
      if (maxRadius <= 0) return;

      const knobHalf = knobRef.current ? knobRef.current.offsetWidth * 0.5 : maxRadius * 0.36;
      travelRadiusRef.current = Math.max(0, maxRadius - knobHalf);

      const started = controller.beginPointer(
        event.pointerId,
        event.clientX,
        event.clientY,
        rect.left + maxRadius,
        rect.top + rect.height * 0.5,
        maxRadius,
        baseEl,
      );

      if (started) {
        event.stopPropagation();
        syncKnobVisual(true);
      }
    },
    [controller, isPaused, syncKnobVisual],
  );

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (controller.movePointer(event.pointerId, event.clientX, event.clientY)) {
        syncKnobVisual(true);
      }
    },
    [controller, syncKnobVisual],
  );

  const handlePointerRelease = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (controller.endPointer(event.pointerId)) {
        syncKnobVisual(false);
      }
    },
    [controller, syncKnobVisual],
  );

  return (
    <div
      ref={baseRef}
      className="pv-touch-joystick"
      data-active="false"
      data-paused={isPaused ? 'true' : 'false'}
      aria-hidden="true"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerRelease}
      onPointerCancel={handlePointerRelease}
      onLostPointerCapture={handlePointerRelease}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="pv-touch-joystick-ring" />
      <div ref={knobRef} className="pv-touch-joystick-knob" />
    </div>
  );
}
