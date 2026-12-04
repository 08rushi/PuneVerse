'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type {
  MarkerGestureTracker,
  ProfileHotspotSpec,
} from '../engine/profileHotspot';

interface ProfileHotspotProps {
  hotspot: ProfileHotspotSpec;
  isEligible: boolean;
  isPaused: boolean;
  gestureTracker: MarkerGestureTracker;
  canStartGesture: () => boolean;
  isGestureStillValid: () => boolean;
  onActivate: (inputMethod: 'click' | 'touch') => void;
}

const BEACON_BASE_Y = 1.08;

export function ProfileHotspot({
  hotspot,
  isEligible,
  isPaused,
  gestureTracker,
  canStartGesture,
  isGestureStillValid,
  onActivate,
}: ProfileHotspotProps) {
  const beaconRef = useRef<THREE.Mesh>(null);
  const pulsePhaseRef = useRef<number>(0);
  const detachWindowListenersRef = useRef<(() => void) | null>(null);

  const detachWindowListeners = useCallback(() => {
    detachWindowListenersRef.current?.();
    detachWindowListenersRef.current = null;
  }, []);

  useEffect(() => {
    if (isPaused) {
      gestureTracker.cancel();
      detachWindowListeners();
    }
  }, [detachWindowListeners, gestureTracker, isPaused]);

  useEffect(() => {
    return () => {
      gestureTracker.cancel();
      detachWindowListeners();
    };
  }, [detachWindowListeners, gestureTracker]);

  useFrame((_, delta) => {
    const beacon = beaconRef.current;
    if (!beacon || isPaused) return;
    pulsePhaseRef.current += Math.min(Math.max(delta, 0), 0.05) * 2.2;
    beacon.rotation.y += Math.min(Math.max(delta, 0), 0.05) * 1.4;
    beacon.position.y = BEACON_BASE_Y + Math.sin(pulsePhaseRef.current) * 0.08;
  });

  const handlePointerDown = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      const native = event.nativeEvent;
      const started = gestureTracker.begin(
        native.pointerId,
        native.clientX,
        native.clientY,
        native.pointerType || 'mouse',
        canStartGesture(),
      );
      if (!started) return;

      detachWindowListeners();

      const onWindowMove = (moveEvent: PointerEvent) => {
        const stillValid = gestureTracker.move(
          moveEvent.pointerId,
          moveEvent.clientX,
          moveEvent.clientY,
          isGestureStillValid(),
        );
        if (!stillValid && !gestureTracker.isActive()) {
          detachWindowListeners();
        }
      };

      const onWindowCancelOrMiss = (endEvent: PointerEvent) => {
        if (gestureTracker.cancel(endEvent.pointerId)) {
          detachWindowListeners();
        }
      };

      const onWindowBlur = () => {
        gestureTracker.cancel();
        detachWindowListeners();
      };

      window.addEventListener('pointermove', onWindowMove);
      window.addEventListener('pointerup', onWindowCancelOrMiss);
      window.addEventListener('pointercancel', onWindowCancelOrMiss);
      window.addEventListener('blur', onWindowBlur);

      detachWindowListenersRef.current = () => {
        window.removeEventListener('pointermove', onWindowMove);
        window.removeEventListener('pointerup', onWindowCancelOrMiss);
        window.removeEventListener('pointercancel', onWindowCancelOrMiss);
        window.removeEventListener('blur', onWindowBlur);
      };
    },
    [
      canStartGesture,
      detachWindowListeners,
      gestureTracker,
      isGestureStillValid,
    ],
  );

  const handlePointerUp = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      const native = event.nativeEvent;
      const completion = gestureTracker.complete(
        native.pointerId,
        native.clientX,
        native.clientY,
        isGestureStillValid(),
      );
      detachWindowListeners();
      if (!completion.accepted) return;

      onActivate(completion.pointerType === 'touch' ? 'touch' : 'click');
    },
    [
      detachWindowListeners,
      gestureTracker,
      isGestureStillValid,
      onActivate,
    ],
  );

  const accentColor = isEligible ? '#98efd0' : '#4ec29b';
  const emissiveColor = isEligible ? '#34d399' : '#1b7a5e';

  return (
    <group name="profile-hotspot" position={[hotspot.x, hotspot.y, hotspot.z]}>
      {/* Ground 2.0m perimeter boundary ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry
          args={[hotspot.interactionRadius - 0.05, hotspot.interactionRadius, 48]}
        />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={isEligible ? 0.65 : 0.28}
        />
      </mesh>

      {/* Inner pedestal pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.016, 0]}>
        <ringGeometry args={[0.3, 0.48, 32]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={isEligible ? 0.92 : 0.55}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.014, 0]}>
        <circleGeometry args={[0.26, 24]} />
        <meshBasicMaterial color="#17382e" transparent opacity={0.85} />
      </mesh>

      {/* Floating procedural beacon */}
      <mesh ref={beaconRef} position={[0, BEACON_BASE_Y, 0]}>
        <octahedronGeometry args={[0.26, 0]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={emissiveColor}
          emissiveIntensity={isEligible ? 0.7 : 0.3}
          roughness={0.35}
          metalness={0.15}
        />
      </mesh>

      {/* Generous invisible pointer hit volume for reliable click/tap */}
      <mesh
        position={[0, 0.9, 0]}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
      >
        <cylinderGeometry args={[0.68, 0.68, 1.8, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
