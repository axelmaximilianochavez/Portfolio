import { NOTEBOOK } from "./dimensions";
import { useNotebookTexture } from "./useNotebookTexture";

/**
 * Open A5 sketchbook with UI mockups on the pages, and a pen laid across it.
 *
 * The page texture is lit by a standard material, not emissive: paper is the one
 * surface here that should pick up the screen bar's beam and cast the scene's
 * warmth back. Making it self-lit would read as a tablet, not paper.
 */
export function Notebook() {
  const pages = useNotebookTexture();

  return (
    <group position={[NOTEBOOK.x, 0, NOTEBOOK.z]} rotation={[0, NOTEBOOK.yaw, 0]}>
      {/* Page block */}
      <mesh position={[0, NOTEBOOK.thickness / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[NOTEBOOK.width, NOTEBOOK.thickness, NOTEBOOK.depth]} />
        <meshStandardMaterial color="#e8e2d6" roughness={0.9} />
      </mesh>

      {/* Printed page surface, a hair above the block to avoid z-fighting */}
      <mesh
        position={[0, NOTEBOOK.thickness + 0.0004, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[NOTEBOOK.width, NOTEBOOK.depth]} />
        <meshStandardMaterial map={pages} roughness={0.92} />
      </mesh>

      {/* Spine crease down the middle */}
      <mesh position={[0, NOTEBOOK.thickness + 0.0008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.004, NOTEBOOK.depth * 0.97]} />
        <meshStandardMaterial color="#b9b0a0" roughness={0.95} />
      </mesh>

      {/* Pen, resting diagonally across the right page */}
      <group position={[0.07, NOTEBOOK.thickness + 0.006, 0.012]} rotation={[0, 0.5, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.0052, 0.0052, 0.125, 14]} />
          <meshStandardMaterial color="#1b1d22" roughness={0.35} metalness={0.35} />
        </mesh>
        {/* Tapered nose */}
        <mesh position={[0, 0, -0.072]} rotation={[-Math.PI / 2, 0, 0]} castShadow>
          <coneGeometry args={[0.0052, 0.02, 14]} />
          <meshStandardMaterial color="#2a2d34" roughness={0.4} metalness={0.4} />
        </mesh>
        {/* Clip */}
        <mesh position={[0.005, 0.002, 0.042]} castShadow>
          <boxGeometry args={[0.002, 0.005, 0.026]} />
          <meshStandardMaterial color="#5a6070" roughness={0.3} metalness={0.7} />
        </mesh>
      </group>
    </group>
  );
}
