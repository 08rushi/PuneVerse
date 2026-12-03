'use client';

export function EnvironmentSetup() {
  return (
    <>
      <color attach="background" args={['#cfe4f7']} />
      <hemisphereLight args={['#eef6ff', '#6c7464', 1.0]} />
      <directionalLight position={[26, 40, 22]} intensity={1.35} castShadow={false} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[140, 140]} />
        <meshLambertMaterial color="#879b77" />
      </mesh>
    </>
  );
}
