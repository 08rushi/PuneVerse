'use client';

import type { WorldGround, WorldLighting } from '../types/world';
import { PHASE0_WORLD } from '../world/phase0World';

interface EnvironmentSetupProps {
  ground?: WorldGround;
  lighting?: WorldLighting;
}

export function EnvironmentSetup({
  ground = PHASE0_WORLD.ground,
  lighting = PHASE0_WORLD.lighting,
}: EnvironmentSetupProps) {
  return (
    <>
      <color attach="background" args={[lighting.backgroundColor]} />
      <hemisphereLight
        args={[
          lighting.hemisphere.skyColor,
          lighting.hemisphere.groundColor,
          lighting.hemisphere.intensity,
        ]}
      />
      <directionalLight
        position={lighting.directional.position}
        intensity={lighting.directional.intensity}
        castShadow={lighting.directional.castShadow}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={ground.plane.position}>
        <planeGeometry args={ground.plane.size} />
        <meshLambertMaterial color={ground.plane.color} />
      </mesh>
    </>
  );
}
