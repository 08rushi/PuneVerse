'use client';

import { useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  STREET_PLACEMENTS,
  UNIQUE_STREET_ASSET_PATHS,
  type StreetPlacement,
} from './streetLayout';

for (const assetPath of UNIQUE_STREET_ASSET_PATHS) {
  useGLTF.preload(assetPath);
}

function StreetAssetInstance({ item }: { item: StreetPlacement }) {
  const { scene } = useGLTF(item.assetPath);

  const clonedScene = useMemo(() => scene.clone(true), [scene]);

  return (
    <primitive
      object={clonedScene}
      position={item.position}
      rotation={[0, item.rotationY ?? 0, 0]}
      scale={item.scale}
    />
  );
}

export function CityStreet() {
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    invalidate();
  }, [invalidate]);

  return (
    <group name="pune-static-street">
      {STREET_PLACEMENTS.map((item) => (
        <StreetAssetInstance key={item.id} item={item} />
      ))}
    </group>
  );
}
