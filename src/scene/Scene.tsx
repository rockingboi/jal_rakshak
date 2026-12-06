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
function SimulationClock({ inView }: { inView: boolean }) {
  const advanceTour = useSimStore((s) => s.advanceTour);
  const tourAccumRef = useRef(0);

  useFrame((_, delta) => {
    if (!inView) return;
    const safeDelta = Math.min(delta, 0.1);
    tourAccumRef.current += safeDelta;
    if (tourAccumRef.current >= 0.05) {
      advanceTour(tourAccumRef.current);
      tourAccumRef.current = 0;
    }
  });

  return null;
}

export interface SceneProps {
  inView?: boolean;
}

export function Scene({ inView = true }: SceneProps) {
  const lowGraphics = useSimStore((s) => s.lowGraphics);
  const selectNode = useSimStore((s) => s.selectNode);

  return (
    <div className="relative h-full w-full">
      <Canvas
        frameloop={inView ? 'always' : 'never'}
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
        <SimulationClock inView={inView} />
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
