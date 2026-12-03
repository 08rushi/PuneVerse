'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

export type CharacterAnimationMode = 'idle' | 'walk';

export interface CharacterCalibrationInfo {
  measuredHeightMeters: number;
  appliedScale: number;
  spawnPosition: readonly [number, number, number];
  jointCount: number;
  clipsVerified: readonly string[];
}

interface PlayerCharacterProps {
  animationMode: CharacterAnimationMode;
  isPaused: boolean;
  onCalibrated?: (info: CharacterCalibrationInfo) => void;
}

const CHARACTER_ASSET_PATH = '/assets/models/character/Casual_Male.gltf';
const TARGET_CHARACTER_HEIGHT_M = 1.75;
const INITIAL_ESTIMATED_SCALE = 0.525;
const PAVEMENT_TOP_Y = 0.16; // Matches TILE_TOP_Y in streetLayout.ts
const SPAWN_X = 0;
const SPAWN_Z = 5.8;
const CROSSFADE_SECONDS = 0.2;
const MAX_FRAME_DELTA_S = 0.05;

useGLTF.preload(CHARACTER_ASSET_PATH);

export function PlayerCharacter({
  animationMode,
  isPaused,
  onCalibrated,
}: PlayerCharacterProps) {
  const { scene, animations } = useGLTF(CHARACTER_ASSET_PATH);
  const rootRef = useRef<THREE.Group>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const actionsRef = useRef<{
    idle: THREE.AnimationAction | null;
    walk: THREE.AnimationAction | null;
  }>({ idle: null, walk: null });
  const activeModeRef = useRef<CharacterAnimationMode>('idle');
  const requestedModeRef = useRef<CharacterAnimationMode>(animationMode);
  const isPausedRef = useRef<boolean>(isPaused);

  useEffect(() => {
    requestedModeRef.current = animationMode;
  }, [animationMode]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  const clonedScene = useMemo(() => cloneSkeleton(scene), [scene]);

  // Create mixer, calibrate static scale/spawn once in Idle pose, and clean up on unmount.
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

    group.scale.setScalar(1);
    group.position.set(0, 0, 0);
    group.rotation.set(0, 0, 0);
    group.updateMatrixWorld(true);

    const bounds = new THREE.Box3();
    const meshBox = new THREE.Box3();
    let jointCount = 0;

    clonedScene.traverse((obj) => {
      if (obj instanceof THREE.SkinnedMesh) {
        if (jointCount === 0) {
          jointCount = obj.skeleton.bones.length;
        }
        obj.computeBoundingBox();
        if (obj.boundingBox) {
          meshBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld);
          bounds.union(meshBox);
        }
      }
    });

    const rawHeight =
      Number.isFinite(bounds.max.y) && Number.isFinite(bounds.min.y)
        ? bounds.max.y - bounds.min.y
        : 0;
    const scale =
      rawHeight > 0.1 ? TARGET_CHARACTER_HEIGHT_M / rawHeight : INITIAL_ESTIMATED_SCALE;
    const minY = Number.isFinite(bounds.min.y) ? bounds.min.y : 0;
    const spawnY = PAVEMENT_TOP_Y - minY * scale;

    group.scale.setScalar(scale);
    group.position.set(SPAWN_X, spawnY, SPAWN_Z);
    group.rotation.set(0, 0, 0);
    group.updateMatrixWorld(true);

    // Apply requested mode/pause state immediately after StrictMode remount.
    const desiredMode = requestedModeRef.current;
    if (desiredMode === 'walk' && walkAction) {
      idleAction?.stop();
      walkAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      activeModeRef.current = 'walk';
    } else {
      activeModeRef.current = 'idle';
    }

    const paused = isPausedRef.current;
    mixer.timeScale = paused ? 0 : 1;
    if (idleAction) idleAction.paused = paused;
    if (walkAction) walkAction.paused = paused;

    const clipsVerified = [idleClip?.name, walkClip?.name].filter(
      (name): name is string => Boolean(name),
    );
    onCalibrated?.({
      measuredHeightMeters: Number((rawHeight * scale).toFixed(3)),
      appliedScale: Number(scale.toFixed(4)),
      spawnPosition: [SPAWN_X, Number(spawnY.toFixed(4)), SPAWN_Z],
      jointCount,
      clipsVerified,
    });

    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedScene);
      mixerRef.current = null;
      actionsRef.current = { idle: null, walk: null };
    };
  }, [animations, clonedScene, onCalibrated]);

  // Manage Idle / Walk crossfade transitions.
  useEffect(() => {
    const actions = actionsRef.current;
    const nextAction = animationMode === 'walk' ? actions.walk : actions.idle;
    const prevMode = activeModeRef.current;
    const prevAction = prevMode === 'walk' ? actions.walk : actions.idle;

    if (!nextAction || prevMode === animationMode) return;

    if (prevAction && prevAction !== nextAction) {
      nextAction.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      prevAction.crossFadeTo(nextAction, CROSSFADE_SECONDS, false);
    } else {
      nextAction.reset().fadeIn(CROSSFADE_SECONDS).play();
    }
    activeModeRef.current = animationMode;
  }, [animationMode]);

  // Explicitly pause/resume mixer without delta spikes.
  useEffect(() => {
    const mixer = mixerRef.current;
    const actions = actionsRef.current;
    if (mixer) {
      mixer.timeScale = isPaused ? 0 : 1;
    }
    if (actions.idle) actions.idle.paused = isPaused;
    if (actions.walk) actions.walk.paused = isPaused;
  }, [isPaused]);

  useFrame((_, delta) => {
    const mixer = mixerRef.current;
    if (!mixer || isPaused) return;
    mixer.update(Math.min(delta, MAX_FRAME_DELTA_S));
  });

  return (
    <group ref={rootRef} name="player-character">
      <primitive object={clonedScene} />
    </group>
  );
}
