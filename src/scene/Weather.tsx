import { Environment, Lightformer, Sky, Stars } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

const RAIN_COUNT = 380;

interface RainDrop {
  x: number;
  y: number;
  z: number;
  speed: number;
}

export function Weather() {
  const isNight = useSimStore((s) => s.isNight);
  const lowGraphics = useSimStore((s) => s.lowGraphics);
  const floodStatus = useSimStore((s) => s.sim.floodStatus);
  const rainfallInflow = useSimStore((s) => s.sim.rainfallInflow);

  const rainRef = useRef<THREE.InstancedMesh>(null);
  const isRaining = floodStatus || rainfallInflow >= 2.2;

  const drops = useMemo<RainDrop[]>(() => {
    const arr: RainDrop[] = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      arr.push({
        x: -18 + ((i * 2.31) % 38),
        y: 1 + ((i * 1.13) % 15),
        z: -12 + ((i * 1.77) % 24),
        speed: 16 + ((i * 0.71) % 9),
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, delta) => {
    if (!rainRef.current) return;
    if (!isRaining) {
      rainRef.current.visible = false;
      return;
    }
    rainRef.current.visible = true;
    const activeCount = lowGraphics ? 140 : RAIN_COUNT;

    for (let i = 0; i < RAIN_COUNT; i++) {
      if (i >= activeCount) {
        dummy.position.set(0, -20, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        rainRef.current.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const d = drops[i];
      d.y -= d.speed * delta;
      if (d.y < -1.0) {
        d.y = 15.0;
      }
      dummy.position.set(d.x, d.y, d.z);
      dummy.rotation.set(0, 0, -0.09);
      dummy.scale.set(0.024, 0.78, 0.024);
      dummy.updateMatrix();
      rainRef.current.setMatrixAt(i, dummy.matrix);
    }
    rainRef.current.instanceMatrix.needsUpdate = true;
  });

  const fogColor = isNight ? '#040914' : isRaining ? '#334155' : '#8ecae6';

  return (
    <group name="weather-environment">
      <color attach="background" args={[isNight ? '#040914' : isRaining ? '#1e293b' : '#5ea7d8']} />
      <fogExp2 attach="fog" args={[fogColor, isRaining ? 0.018 : isNight ? 0.015 : 0.0085]} />

      {/* Realistic Atmospheric Sky Dome during Day */}
      {!isNight && (
        <Sky
          distance={4500}
          sunPosition={isRaining ? [10, 8, 12] : [22, 18, 16]}
          turbidity={isRaining ? 12 : 4.2}
          rayleigh={isRaining ? 1.8 : 1.1}
          mieCoefficient={0.005}
          mieDirectionalG={0.82}
        />
      )}

      {/* Procedural IBL Environment Reflections (zero external HDRI network fetch) */}
      {!lowGraphics && (
        <Environment resolution={128}>
          <Lightformer
            form="rect"
            intensity={isNight ? 0.5 : 2.2}
            color={isNight ? '#60a5fa' : '#e0f2fe'}
            position={[0, 10, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[25, 25, 1]}
          />
          <Lightformer
            form="circle"
            intensity={isNight ? 0.35 : 3.0}
            color={isNight ? '#93c5fd' : '#fef3c7'}
            position={[15, 12, 10]}
            scale={6}
          />
          <Lightformer
            form="rect"
            intensity={0.6}
            color="#0f766e"
            position={[0, -6, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            scale={[25, 25, 1]}
          />
        </Environment>
      )}

      {/* Ambient + Hemisphere Fill */}
      <hemisphereLight
        args={[
          isNight ? '#334155' : isRaining ? '#94a3b8' : '#bae6fd',
          isNight ? '#0f172a' : '#26422f',
          isNight ? 0.55 : isRaining ? 0.75 : 0.95,
        ]}
      />

      {/* Main Directional Sunlight / Moonlight */}
      <directionalLight
        position={isNight ? [-12, 18, -10] : [20, 24, 16]}
        intensity={isNight ? 0.65 : isRaining ? 0.95 : 1.95}
        color={isNight ? '#93c5fd' : '#fffbeb'}
        castShadow={!lowGraphics}
        shadow-bias={-0.0004}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-camera-left={-23}
        shadow-camera-right={23}
        shadow-camera-top={17}
        shadow-camera-bottom={-17}
      />

      {/* Moon & Stars at Night */}
      {isNight && (
        <>
          <mesh position={[-24, 24, -22]}>
            <sphereGeometry args={[1.6, 16, 16]} />
            <meshBasicMaterial color="#e0f2fe" />
          </mesh>
          {!lowGraphics && (
            <Stars radius={70} depth={30} count={1100} factor={3.2} saturation={0.2} fade speed={0.35} />
          )}
        </>
      )}

      {/* Rain Particles during Flood / Storm */}
      <instancedMesh ref={rainRef} args={[undefined, undefined, RAIN_COUNT]}>
        <cylinderGeometry args={[0.5, 0.5, 1, 4]} />
        <meshBasicMaterial color="#cbd5e1" transparent opacity={0.48} />
      </instancedMesh>
    </group>
  );
}
