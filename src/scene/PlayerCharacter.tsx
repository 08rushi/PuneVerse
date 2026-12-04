'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { MovementInputAxes } from '../engine/keyboardInput';
import {
  PLAYER_COLLISION_RADIUS,
  type StaticColliderBox,
} from '../engine/collision';
import {
  isWithinHotspotRange,
  type ProfileHotspotSpec,
} from '../engine/profileHotspot';
import {
  MAX_SIM_DELTA_S,
  stepPlayerMovement,
  type LocomotionState,
  type PlayerMotionState,
} from '../engine/playerMovement';
import type { WorldBounds2D } from '../types/world';
import type { ResolvedWorldSpawn } from '../engine/worldRuntime';
import {
  FOLLOW_CAMERA_OFFSET,
  computeFollowCameraTargets,
  stepFollowCamera,
  type CameraPoint3D,
} from '../engine/followCamera';

export interface PlayerHudInfo {
  locomotion: LocomotionState;
  x: number;
  z: number;
}

interface PlayerCharacterProps {
  isPaused: boolean;
  sampleInputAxes: (out?: MovementInputAxes) => MovementInputAxes;
  playerAssetUrl: string;
  spawn: ResolvedWorldSpawn;
  bounds: WorldBounds2D;
  colliders?: readonly StaticColliderBox[];
  hotspot?: ProfileHotspotSpec | null;
  onLocomotionChange?: (locomotion: LocomotionState) => void;
  onHotspotEligibilityChange?: (eligible: boolean) => void;
  onSceneError?: (message: string) => void;
  livePositionRef?: React.RefObject<{ x: number; z: number }>;
  positionRef?: React.RefObject<PlayerHudInfo>;
}

const TARGET_CHARACTER_HEIGHT_M = 1.75;
const INITIAL_ESTIMATED_SCALE = 0.525;
const CROSSFADE_SECONDS = 0.2;

export function PlayerCharacter({
  isPaused,
  sampleInputAxes,
  playerAssetUrl,
  spawn,
  bounds,
  colliders = [],
  hotspot = null,
  onLocomotionChange,
  onHotspotEligibilityChange,
  onSceneError,
  livePositionRef,
  positionRef,
}: PlayerCharacterProps) {
  const { scene, animations } = useGLTF(playerAssetUrl);
  const camera = useThree((state) => state.camera);

  const rootRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<{
    idle: THREE.AnimationAction | null;
    walk: THREE.AnimationAction | null;
  }>({ idle: null, walk: null });

  const activeModeRef = useRef<LocomotionState>('idle');
  const isPausedRef = useRef<boolean>(isPaused);

  const motionStateRef = useRef<PlayerMotionState>({
    x: spawn.x,
    y: spawn.y,
    z: spawn.z,
    yaw: spawn.yaw,
  });

  const lastHotspotEligibleRef = useRef<boolean | null>(null);
  const reportedErrorRef = useRef<boolean>(false);

  useEffect(() => {
    if (!spawn.valid) {
      if (!reportedErrorRef.current) {
        reportedErrorRef.current = true;
        onSceneError?.(
          spawn.reason ??
            'Failed to find a collision-free player spawn position.',
        );
      }
      return;
    }
    if (spawn.usedFallback && spawn.reason) {
      console.warn(`[PlayerCharacter] ${spawn.reason}`);
    }
  }, [onSceneError, spawn]);

  const camPosRef = useRef<CameraPoint3D>({ x: 0, y: 0, z: 0 });
  const camTargetRef = useRef<CameraPoint3D>({ x: 0, y: 0, z: 0 });
  const camInitializedRef = useRef(false);
  const calibratedRef = useRef(false);

  // Reusable per-frame scratch values to avoid heap allocations.
  const axesScratchRef = useRef<MovementInputAxes>({ forward: 0, right: 0 });
  // Stable horizontal camera heading derived from fixed camera offset (target - offset).
  const camForwardX = -FOLLOW_CAMERA_OFFSET[0];
  const camForwardZ = -FOLLOW_CAMERA_OFFSET[2];

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);

  useLayoutEffect(() => {
    const group = rootRef.current;
    if (!group) return;

    const mixer = new THREE.AnimationMixer(clonedScene);
    const idleClip = THREE.AnimationClip.findByName(animations, 'Idle');
    const walkClip = THREE.AnimationClip.findByName(animations, 'Walk');
    const idleAction = idleClip ? mixer.clipAction(idleClip) : null;
    const walkAction = walkClip ? mixer.clipAction(walkClip) : null;

    mixerRef.current = mixer;
    actionsRef.current = { idle: idleAction, walk: walkAction };

    if (idleAction) {
      idleAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      mixer.update(0);
    }

    if (!calibratedRef.current) {
      group.scale.setScalar(1);
      group.position.set(0, 0, 0);
      group.rotation.set(0, 0, 0);
      group.updateMatrixWorld(true);

      const modelBounds = new THREE.Box3();
      const meshBox = new THREE.Box3();
      clonedScene.traverse((obj) => {
        if (obj instanceof THREE.SkinnedMesh) {
          obj.computeBoundingBox();
          if (obj.boundingBox) {
            meshBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld);
            modelBounds.union(meshBox);
          }
        }
      });

      const rawHeight =
        Number.isFinite(modelBounds.max.y) && Number.isFinite(modelBounds.min.y)
          ? modelBounds.max.y - modelBounds.min.y
          : 0;
      const scale =
        rawHeight > 0.1 ? TARGET_CHARACTER_HEIGHT_M / rawHeight : INITIAL_ESTIMATED_SCALE;
      const minY = Number.isFinite(modelBounds.min.y) ? modelBounds.min.y : 0;
      const spawnY = spawn.y - minY * scale;

      group.scale.setScalar(scale);
      motionStateRef.current.y = spawnY;
      calibratedRef.current = true;
    }

    const motion = motionStateRef.current;
    group.position.set(motion.x, motion.y, motion.z);
    group.rotation.set(0, motion.yaw, 0);
    group.updateMatrixWorld(true);

    if (!camInitializedRef.current) {
      computeFollowCameraTargets(
        motion.x,
        motion.y,
        motion.z,
        camPosRef.current,
        camTargetRef.current,
      );
      camera.position.set(
        camPosRef.current.x,
        camPosRef.current.y,
        camPosRef.current.z,
      );
      camera.lookAt(
        camTargetRef.current.x,
        camTargetRef.current.y,
        camTargetRef.current.z,
      );
      camera.updateProjectionMatrix();
      camInitializedRef.current = true;
    }

    activeModeRef.current = 'idle';
    if (livePositionRef?.current) {
      livePositionRef.current.x = motion.x;
      livePositionRef.current.z = motion.z;
    }
    if (positionRef?.current) {
      positionRef.current.locomotion = 'idle';
      positionRef.current.x = motion.x;
      positionRef.current.z = motion.z;
    }

    const initialEligible =
      hotspot !== null && isWithinHotspotRange(motion.x, motion.z, hotspot);
    if (lastHotspotEligibleRef.current !== initialEligible) {
      lastHotspotEligibleRef.current = initialEligible;
      onHotspotEligibilityChange?.(initialEligible);
    }

    const paused = isPausedRef.current;
    mixer.timeScale = paused ? 0 : 1;
    if (idleAction) idleAction.paused = paused;
    if (walkAction) walkAction.paused = paused;

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedScene);
      mixerRef.current = null;
      actionsRef.current = { idle: null, walk: null };
    };
  }, [
    animations,
    camera,
    clonedScene,
    hotspot,
    livePositionRef,
    onHotspotEligibilityChange,
    positionRef,
    spawn.y,
  ]);

  useEffect(() => {
    const mixer = mixerRef.current;
    const actions = actionsRef.current;
    if (mixer) {
      mixer.timeScale = isPaused ? 0 : 1;
    }
    if (actions.idle) actions.idle.paused = isPaused;
    if (actions.walk) actions.walk.paused = isPaused;
  }, [isPaused]);

  // Coordinated frame sequence: input -> camera dir -> movement -> collision/bounds ->
  // transform -> displacement locomotion -> mixer -> follow camera.
  useFrame((_, delta) => {
    const group = rootRef.current;
    const mixer = mixerRef.current;
    if (!group || !mixer || isPaused) return;

    const dt = Math.min(Math.max(delta, 0), MAX_SIM_DELTA_S);
    const axes = sampleInputAxes(axesScratchRef.current);

    const motion = motionStateRef.current;
    const step = stepPlayerMovement(
      motion,
      axes,
      camForwardX,
      camForwardZ,
      dt,
      bounds,
      colliders,
      PLAYER_COLLISION_RADIUS,
    );

    if (!step.valid) {
      if (!reportedErrorRef.current) {
        reportedErrorRef.current = true;
        onSceneError?.(
          'Player collision state could not recover a valid street position.',
        );
      }
      return;
    }

    group.position.set(motion.x, motion.y, motion.z);
    group.rotation.y = motion.yaw;

    if (livePositionRef?.current) {
      livePositionRef.current.x = motion.x;
      livePositionRef.current.z = motion.z;
    }

    const nextEligible =
      hotspot !== null && isWithinHotspotRange(motion.x, motion.z, hotspot);
    if (nextEligible !== lastHotspotEligibleRef.current) {
      lastHotspotEligibleRef.current = nextEligible;
      onHotspotEligibilityChange?.(nextEligible);
    }

    const nextMode = step.locomotion;
    if (nextMode !== activeModeRef.current) {
      const actions = actionsRef.current;
      const prevAction =
        activeModeRef.current === 'walk' ? actions.walk : actions.idle;
      const nextAction = nextMode === 'walk' ? actions.walk : actions.idle;

      if (nextAction) {
        if (prevAction && prevAction !== nextAction) {
          nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
          prevAction.crossFadeTo(nextAction, CROSSFADE_SECONDS, false);
        } else {
          nextAction.reset().fadeIn(CROSSFADE_SECONDS).play();
        }
      }
      activeModeRef.current = nextMode;
      onLocomotionChange?.(nextMode);
    }

    if (positionRef?.current) {
      positionRef.current.locomotion = nextMode;
      positionRef.current.x = motion.x;
      positionRef.current.z = motion.z;
    }

    mixer.update(dt);

    stepFollowCamera(
      camPosRef.current,
      camTargetRef.current,
      motion.x,
      motion.y,
      motion.z,
      dt,
    );
    camera.position.set(
      camPosRef.current.x,
      camPosRef.current.y,
      camPosRef.current.z,
    );
    camera.lookAt(
      camTargetRef.current.x,
      camTargetRef.current.y,
      camTargetRef.current.z,
    );
  });

  return (
    <group ref={rootRef} name="player-character">
      <primitive object={clonedScene} />
    </group>
  );
}
