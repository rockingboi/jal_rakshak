import { useMemo } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

/**
 * Generates a subtle weathered concrete texture for the dam structure.
 */
function createConcreteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#7c8591';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1600; i++) {
    const x = Math.abs((Math.sin(i * 19.31) * 43758.54) % 1) * 256;
    const y = Math.abs((Math.sin(i * 91.17) * 43758.54) % 1) * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle concrete panel joints
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.25)';
  ctx.lineWidth = 1.5;
  for (let y = 32; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export function Dam() {
  const isNight = useSimStore((s) => s.isNight);
  const concreteTex = useMemo(() => createConcreteTexture(), []);

  return (
    <group name="dam-structure">
      {/* Left Dam Wing */}
      <mesh position={[0, 1.05, -5.45]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 5.2, 7.1]} />
        <meshStandardMaterial map={concreteTex} color="#79828f" roughness={0.88} metalness={0.06} />
      </mesh>

      {/* Right Dam Wing */}
      <mesh position={[0, 1.05, 5.45]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 5.2, 7.1]} />
        <meshStandardMaterial map={concreteTex} color="#79828f" roughness={0.88} metalness={0.06} />
      </mesh>

      {/* Sloped Downstream Structural Buttresses */}
      {[-6.2, -3.5, 3.5, 6.2].map((zPos, i) => (
        <mesh key={i} position={[1.35, 0.55, zPos]} rotation={[0, 0, -0.32]} castShadow receiveShadow>
          <boxGeometry args={[1.1, 4.3, 0.65]} />
          <meshStandardMaterial map={concreteTex} color="#6b7480" roughness={0.9} />
        </mesh>
      ))}

      {/* Central Spillway Sill */}
      <mesh position={[0, -0.98, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 1.08, 3.85]} />
        <meshStandardMaterial map={concreteTex} color="#525b68" roughness={0.9} />
      </mesh>

      {/* Stepped Spillway Chute into Stilling Basin */}
      {[0, 1, 2].map((step) => (
        <mesh
          key={step}
          position={[1.35 + step * 0.55, -0.58 - step * 0.14, 0]}
          receiveShadow
        >
          <boxGeometry args={[0.6, 0.35, 3.8]} />
          <meshStandardMaterial color="#4b5563" roughness={0.92} />
        </mesh>
      ))}

      {/* Overhead Dam Bridge Deck */}
      <mesh position={[0, 3.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.85, 16.6]} />
        <meshStandardMaterial map={concreteTex} color="#9aa4b2" roughness={0.8} metalness={0.1} />
      </mesh>

      {/* Steel Bridge Guardrails + Posts */}
      {[-1.25, 1.25].map((xRail, rIdx) => (
        <group key={rIdx}>
          <mesh position={[xRail, 3.92, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 16.4]} />
            <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.35} />
          </mesh>
          {[-7.5, -5, -2.5, 2.5, 5, 7.5].map((zPost, pIdx) => (
            <mesh key={pIdx} position={[xRail, 3.74, zPost]} castShadow>
              <boxGeometry args={[0.08, 0.42, 0.08]} />
              <meshStandardMaterial color="#334155" metalness={0.6} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Dam Walkway Lamps (glow warmly at night) */}
      {[-6.5, 3.4, 6.5].map((zLamp, idx) => (
        <group key={idx} position={[1.15, 3.6, zLamp]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 1.3, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.7} />
          </mesh>
          <mesh position={[-0.12, 1.32, 0]}>
            <sphereGeometry args={[0.1, 8, 8]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fbbf24"
              emissiveIntensity={isNight ? 2.4 : 0.25}
            />
          </mesh>
          {isNight && (
            <pointLight position={[-0.2, 1.25, 0]} intensity={1.1} distance={8} color="#fde68a" />
          )}
        </group>
      ))}

      {/* Gate Guide Piers */}
      <mesh position={[0, 1.3, -1.95]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 4.5, 0.44]} />
        <meshStandardMaterial color="#475569" roughness={0.75} metalness={0.18} />
      </mesh>
      <mesh position={[0, 1.3, 1.95]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 4.5, 0.44]} />
        <meshStandardMaterial color="#475569" roughness={0.75} metalness={0.18} />
      </mesh>

      {/* Reservoir Safety Buoy Line */}
      {[-3.8, -1.9, 0, 1.9, 3.8].map((zB, i) => (
        <mesh key={i} position={[-3.2, 1.85, zB]}>
          <sphereGeometry args={[0.13, 8, 8]} />
          <meshStandardMaterial color={i % 2 === 0 ? '#f97316' : '#f8fafc'} roughness={0.4} />
        </mesh>
      ))}

      {/* Downstream Concrete Stilling Basin Apron */}
      <mesh position={[2.6, -0.84, 0]} receiveShadow>
        <boxGeometry args={[2.8, 0.35, 4.4]} />
        <meshStandardMaterial color="#475569" roughness={0.92} />
      </mesh>
    </group>
  );
}
