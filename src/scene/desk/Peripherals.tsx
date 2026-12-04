
/**
 * The small objects that make a desk read as lived-in rather than as a product
 * shot: mug and plant. The mouse, speakers, headphones and notebook each got
 * their own component once they grew past a couple of primitives.
 *
 * The desk lamp used to live here and provided the scene's warm key light. It's
 * been replaced by the monitor light bar in ScreenBar.tsx, which is now what
 * lights the desk surface.
 */
export function Peripherals() {
  return (
    <group>
      {/* Mug */}
      <group position={[-0.4, 0, 0.19]}>
        <mesh position={[0, 0.045, 0]} castShadow>
          <cylinderGeometry args={[0.042, 0.036, 0.09, 24]} />
          <meshStandardMaterial color="#3d3936" roughness={0.35} />
        </mesh>
        {/* Coffee */}
        <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.038, 24]} />
          <meshStandardMaterial color="#1a1008" roughness={0.15} />
        </mesh>
        <mesh position={[0.05, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.022, 0.006, 10, 20]} />
          <meshStandardMaterial color="#3d3936" roughness={0.35} />
        </mesh>
      </group>

      {/* Plant */}
      <group position={[-0.8, 0, -0.31]}>
        <mesh position={[0, 0.055, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.042, 0.11, 20]} />
          <meshStandardMaterial color="#2e2a26" roughness={0.8} />
        </mesh>
        {[
          [0, 0.17, 0, 0.06],
          [0.035, 0.15, 0.02, 0.045],
          [-0.03, 0.155, -0.025, 0.05],
          [0.01, 0.2, -0.03, 0.04],
        ].map(([x, y, z, r]) => (
          <mesh key={`${x}:${y}:${z}`} position={[x, y, z]} castShadow>
            <icosahedronGeometry args={[r, 0]} />
            <meshStandardMaterial color="#1f3329" roughness={0.85} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
