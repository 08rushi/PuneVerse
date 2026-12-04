'use client';

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { ResolvedWorldPlacement } from '../engine/worldRuntime';

function StreetAssetInstance({ item }: { item: ResolvedWorldPlacement }) {
  const { scene } = useGLTF(item.assetUrl);

  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  return (
    <primitive
      object={clonedScene}
      position={item.position}
      rotation={[0, item.rotationY, 0]}
      scale={item.scale}
    />
  );
}

interface CityStreetProps {
  placements: readonly ResolvedWorldPlacement[];
  uniqueAssetUrls: readonly string[];
}

export function CityStreet({ placements, uniqueAssetUrls }: CityStreetProps) {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    for (const assetUrl of uniqueAssetUrls) {
      useGLTF.preload(assetUrl);
    }
    invalidate();
  }, [invalidate, uniqueAssetUrls]);

  return (
    <group name="pune-static-street">
      {placements.map((item) => (
        <StreetAssetInstance key={item.id} item={item} />
      ))}
    </group>
  );
}
