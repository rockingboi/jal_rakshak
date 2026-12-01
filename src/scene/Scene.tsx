import { Canvas, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';
import { Bubbles } from './Bubbles';
import { CameraRig } from './CameraRig';
import { Dam } from './Dam';
import { DataPackets } from './DataPackets';
import { Fish } from './Fish';
import { Gate } from './Gate';
import { Sensors } from './Sensors';
import { Terrain } from './Terrain';
import { Water } from './Water';
import { Weather } from './Weather';

/**
 * Drives the simulation clock smoothly at ~2 Hz (every 0.5s wall time)
 * inside R3F's animation loop so charts, sensors, and 3D scene stay synchronized.
 */
function SimulationClock() {
  const tick = useSimStore((s) => s.tick);
  const advanceTour = useSimStore((s) => s.advanceTour);
  const accumRef = useRef(0);
  const tourAccumRef = useRef(0);

  useFrame((_, delta) => {
    const safeDelta = Math.min(delta, 0.1);
    tourAccumRef.current += safeDelta;
    if (tourAccumRef.current >= 0.05) {
      advanceTour(tourAccumRef.current);
      tourAccumRef.current = 0;
    }

    accumRef.current += delta;
    if (accumRef.current >= 0.5) {
      const dt = Math.min(accumRef.current, 1.0);
      accumRef.current = 0;
      tick(dt);
    }
  });

  return null;
}

export function Scene() {
  const lowGraphics = useSimStore((s) => s.lowGraphics);
  const selectNode = useSimStore((s) => s.selectNode);

  return (
    <div className="fixed inset-0 z-0 h-screen w-screen">
      <Canvas
        shadows={!lowGraphics}
        dpr={lowGraphics ? 1 : [1, 1.75]}
        camera={{ position: [0.5, 13.5, 23.5], fov: 46, near: 0.2, far: 180 }}
        gl={{
          antialias: !lowGraphics,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        onPointerMissed={() => selectNode(null, false)}
      >
        <SimulationClock />
        <Weather />
        <CameraRig />

        <Terrain />
        <Water />
        <Dam />
        <Gate />
        <Fish />
        <Bubbles />
        <Sensors />
        <DataPackets />

        {!lowGraphics && (
          <EffectComposer multisampling={0}>
            <Bloom
              intensity={0.35}
              luminanceThreshold={0.75}
              luminanceSmoothing={0.25}
              mipmapBlur
            />
            <Vignette eskil={false} offset={0.18} darkness={0.42} />
          </EffectComposer>
        )}
      </Canvas>
    </div>
  );
}
