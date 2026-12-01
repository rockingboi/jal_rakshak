import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

const FISH_COUNT = 24;

interface FishAgent {
  x: number;
  z: number;
  phase: number;
  speedScale: number;
  depthBias: number;
  dir: 1 | -1;
}

export function Fish() {
  const bodyMeshRef = useRef<THREE.InstancedMesh>(null);
  const tailMeshRef = useRef<THREE.InstancedMesh>(null);

  const agents = useMemo<FishAgent[]>(() => {
    const arr: FishAgent[] = [];
    for (let i = 0; i < FISH_COUNT; i++) {
      arr.push({
        x: 3.4 + ((i * 1.73) % 13.8),
        z: -2.1 + ((i * 0.91) % 4.2),
        phase: i * 1.17,
        speedScale: 0.75 + ((i * 0.29) % 0.55),
        depthBias: 0.15 + ((i * 0.19) % 0.45),
        dir: i % 2 === 0 ? 1 : -1,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const tailDummy = useMemo(() => new THREE.Object3D(), []);
  const healthyColor = useMemo(() => new THREE.Color('#38bdf8'), []);
  const accentColor = useMemo(() => new THREE.Color('#2dd4bf'), []);
  const stressedColor = useMemo(() => new THREE.Color('#d8b4a0'), []);
  const tmpColor = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    if (!bodyMeshRef.current || !tailMeshRef.current) return;

    const { sim } = useSimStore.getState();
    const healthNorm = THREE.MathUtils.clamp(sim.fishHealthIndex / 100, 0.08, 1);
    const doStress = THREE.MathUtils.clamp((6.0 - sim.DO) / 3.5, 0, 1);
    const riverSurfaceY = THREE.MathUtils.clamp(-0.76 + sim.downstreamLevel * 0.56, -0.68, 1.45);
    const riverBedY = -0.66;

    // Visible fish ratio drops under critical stress ("fish stress")
    const activeFishRatio = sim.fishHealthIndex < 45 ? 0.35 + healthNorm * 0.7 : 1.0;
    const visibleCount = Math.max(4, Math.round(FISH_COUNT * activeFishRatio));

    const baseSpeed = (0.35 + healthNorm * 1.55) * (sim.downstreamLevel < 0.75 ? 0.4 : 1.0);
    const t = state.clock.elapsedTime;

    for (let i = 0; i < FISH_COUNT; i++) {
      const f = agents[i];

      if (i >= visibleCount) {
        dummy.position.set(0, -10, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        bodyMeshRef.current.setMatrixAt(i, dummy.matrix);
        tailMeshRef.current.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Advance along river channel with gentle meandering
      f.x += f.dir * baseSpeed * f.speedScale * delta;
      if (f.x > 17.8) f.dir = -1;
      if (f.x < 3.4) f.dir = 1;

      const meanderZ = Math.sin(t * 0.9 + f.phase) * 0.35;
      const targetZ = THREE.MathUtils.clamp(f.z + meanderZ * delta * 2, -2.35, 2.35);
      f.z = targetZ;

      // At low DO, fish rise toward water surface gasping for oxygen
      const normalDepthY = THREE.MathUtils.lerp(riverBedY + 0.14, riverSurfaceY - 0.12, f.depthBias);
      const surfaceGaspingY = Math.max(riverBedY + 0.12, riverSurfaceY - 0.08);
      const y = THREE.MathUtils.lerp(normalDepthY, surfaceGaspingY, doStress);

      const wag = Math.sin(t * (4.0 + healthNorm * 9.0) + f.phase) * (0.14 + healthNorm * 0.16);
      const yaw = (f.dir === 1 ? 0 : Math.PI) + wag * 0.35;

      // Body transform (elongated ellipsoid via scale)
      dummy.position.set(f.x, y, f.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(0.32, 0.12, 0.1);
      dummy.updateMatrix();
      bodyMeshRef.current.setMatrixAt(i, dummy.matrix);

      // Tail fin transform offset behind body
      const tailOffset = f.dir === 1 ? -0.34 : 0.34;
      tailDummy.position.set(f.x + tailOffset, y, f.z);
      tailDummy.rotation.set(0, yaw + wag * 1.8, Math.PI / 2);
      tailDummy.scale.set(0.14, 0.18, 0.04);
      tailDummy.updateMatrix();
      tailMeshRef.current.setMatrixAt(i, tailDummy.matrix);

      // Color shifts from vibrant teal/blue to pale stressed tone when DO is low
      const baseFishCol = i % 2 === 0 ? healthyColor : accentColor;
      tmpColor.copy(baseFishCol).lerp(stressedColor, Math.max(doStress, 1 - healthNorm));
      bodyMeshRef.current.setColorAt(i, tmpColor);
      tailMeshRef.current.setColorAt(i, tmpColor);
    }

    bodyMeshRef.current.instanceMatrix.needsUpdate = true;
    tailMeshRef.current.instanceMatrix.needsUpdate = true;
    if (bodyMeshRef.current.instanceColor) bodyMeshRef.current.instanceColor.needsUpdate = true;
    if (tailMeshRef.current.instanceColor) tailMeshRef.current.instanceColor.needsUpdate = true;
  });

  return (
    <group name="fish-school">
      <instancedMesh ref={bodyMeshRef} args={[undefined, undefined, FISH_COUNT]} castShadow>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial roughness={0.35} metalness={0.15} />
      </instancedMesh>
      <instancedMesh ref={tailMeshRef} args={[undefined, undefined, FISH_COUNT]}>
        <coneGeometry args={[0.8, 1.2, 4]} />
        <meshStandardMaterial roughness={0.4} metalness={0.1} />
      </instancedMesh>
    </group>
  );
}
