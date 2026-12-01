import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

const BUBBLE_COUNT = 130;

interface BubbleSeed {
  x: number;
  y: number;
  z: number;
  speed: number;
  radius: number;
}

export function Bubbles() {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const lowGraphics = useSimStore((s) => s.lowGraphics);

  const seeds = useMemo<BubbleSeed[]>(() => {
    const arr: BubbleSeed[] = [];
    for (let i = 0; i < BUBBLE_COUNT; i++) {
      // Cluster first 35 bubbles near the spillway aeration plunge pool
      const isPlunge = i < 35;
      arr.push({
        x: isPlunge ? 2.4 + ((i * 0.27) % 2.6) : 3.2 + ((i * 1.43) % 15.0),
        y: -0.68 + ((i * 0.13) % 0.8),
        z: -2.2 + ((i * 0.89) % 4.4),
        speed: 0.45 + ((i * 0.17) % 0.85),
        radius: 0.03 + ((i * 0.011) % 0.035),
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((state, delta) => {
    if (!meshRef.current) return;

    const { sim } = useSimStore.getState();
    const surfaceY = THREE.MathUtils.clamp(-0.76 + sim.downstreamLevel * 0.56, -0.68, 1.45);
    const bedY = -0.68;

    // More Dissolved Oxygen -> more visible bubbles
    const doFrac = THREE.MathUtils.clamp((sim.DO - 1.5) / 8.5, 0.05, 1.0);
    const maxCap = lowGraphics ? 45 : BUBBLE_COUNT;
    const activeCount = Math.round(maxCap * doFrac);
    const t = state.clock.elapsedTime;

    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const b = seeds[i];
      if (i >= activeCount || surfaceY <= bedY + 0.08) {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        meshRef.current.setMatrixAt(i, dummy.matrix);
        continue;
      }

      b.y += b.speed * (0.6 + doFrac * 0.8) * delta;
      if (b.y > surfaceY - 0.03) {
        b.y = bedY;
      }

      const wobbleX = Math.sin(t * 3 + i) * 0.06;
      const wobbleZ = Math.cos(t * 2.5 + i) * 0.06;

      dummy.position.set(b.x + wobbleX, b.y, b.z + wobbleZ);
      dummy.scale.setScalar(b.radius);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, BUBBLE_COUNT]}>
      <sphereGeometry args={[1, 8, 8]} />
      <meshStandardMaterial
        color="#e0f2fe"
        emissive="#38bdf8"
        emissiveIntensity={0.45}
        transparent
        opacity={0.7}
      />
    </instancedMesh>
  );
}
