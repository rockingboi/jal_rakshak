import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { NODE_CATALOG } from '../engine/sensorCatalog';
import {
  CameraPreset,
  TOUR_FLY_DURATION_SEC,
  useSimStore,
} from '../store/useSimStore';

const PRESET_VIEWS: Record<
  Exclude<CameraPreset, 'FOCUS_NODE' | 'SENSOR_TOUR'>,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  OVERVIEW: {
    pos: [0.5, 13.5, 23.5],
    target: [0.5, 0.6, 0],
  },
  DAM_GATE: {
    pos: [6.2, 4.6, 7.6],
    target: [0.2, 1.5, 0],
  },
  FISH_VIEW: {
    pos: [9.5, 2.2, 7.4],
    target: [9.5, -0.1, 0],
  },
  CONTROL_ROOM: {
    pos: [-4.8, 7.4, -13.0],
    target: [-0.6, 4.4, -5.2],
  },
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function CameraRig() {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);

  const cameraPreset = useSimStore((s) => s.cameraPreset);
  const cameraTriggerNonce = useSimStore((s) => s.cameraTriggerNonce);
  const selectedNodeId = useSimStore((s) => s.selectedNodeId);
  const tourSensorId = useSimStore((s) => s.sensorTour.currentSensorId);
  const tourPhase = useSimStore((s) => s.sensorTour.tourPhase);
  const tourSpeed = useSimStore((s) => s.sensorTour.speed);
  const onTourCameraArrived = useSimStore((s) => s.onTourCameraArrived);

  const isTransitioning = useRef(false);
  const isEaseFly = useRef(false);
  const flyElapsed = useRef(0);
  const startPos = useRef(new THREE.Vector3(...PRESET_VIEWS.OVERVIEW.pos));
  const startTarget = useRef(new THREE.Vector3(...PRESET_VIEWS.OVERVIEW.target));
  const desiredPos = useRef(new THREE.Vector3(...PRESET_VIEWS.OVERVIEW.pos));
  const desiredTarget = useRef(new THREE.Vector3(...PRESET_VIEWS.OVERVIEW.target));
  const projVec = useRef(new THREE.Vector3());

  useEffect(() => {
    startPos.current.copy(camera.position);
    if (controlsRef.current) {
      startTarget.current.copy(controlsRef.current.target);
    }
    flyElapsed.current = 0;

    if (cameraPreset === 'SENSOR_TOUR' && tourSensorId) {
      const meta = NODE_CATALOG[tourSensorId];
      desiredPos.current.set(...meta.cameraOffset);
      desiredTarget.current.set(...meta.position);
      isTransitioning.current = true;
      isEaseFly.current = true;
      return;
    }

    isEaseFly.current = false;

    if (cameraPreset === 'FOCUS_NODE' && selectedNodeId) {
      const meta = NODE_CATALOG[selectedNodeId];
      desiredPos.current.set(...meta.cameraOffset);
      desiredTarget.current.set(...meta.position);
      isTransitioning.current = true;
      return;
    }

    if (cameraPreset in PRESET_VIEWS) {
      const view =
        PRESET_VIEWS[cameraPreset as Exclude<CameraPreset, 'FOCUS_NODE' | 'SENSOR_TOUR'>];
      desiredPos.current.set(...view.pos);
      desiredTarget.current.set(...view.target);
      isTransitioning.current = true;
    }
  }, [camera, cameraPreset, cameraTriggerNonce, selectedNodeId, tourSensorId]);

  useFrame((_, delta) => {
    const storeState = useSimStore.getState();

    // Project active tour sensor position to 2D viewport coords for SVG connector line & spotlight
    const activeSensor = storeState.sensorTour.currentSensorId;
    if (activeSensor && storeState.sensorTour.active) {
      const p = NODE_CATALOG[activeSensor].position;
      projVec.current.set(p[0], p[1], p[2]).project(camera);
      const sx = ((projVec.current.x + 1) * 0.5) * size.width;
      const sy = ((-projVec.current.y + 1) * 0.5) * size.height;
      document.documentElement.style.setProperty('--tour-sx', `${sx.toFixed(1)}px`);
      document.documentElement.style.setProperty('--tour-sy', `${sy.toFixed(1)}px`);
    }

    if (!isTransitioning.current || !controlsRef.current) return;

    if (isEaseFly.current) {
      const duration = TOUR_FLY_DURATION_SEC / tourSpeed;
      flyElapsed.current += delta;
      const rawT = Math.min(1, flyElapsed.current / duration);
      const eased = easeInOutCubic(rawT);

      camera.position.lerpVectors(startPos.current, desiredPos.current, eased);
      controlsRef.current.target.lerpVectors(startTarget.current, desiredTarget.current, eased);
      controlsRef.current.update();

      const arrived =
        rawT >= 1 &&
        camera.position.distanceTo(desiredPos.current) < 0.08 &&
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08;

      if (arrived) {
        camera.position.copy(desiredPos.current);
        controlsRef.current.target.copy(desiredTarget.current);
        controlsRef.current.update();
        isTransitioning.current = false;
        isEaseFly.current = false;
        if (tourPhase === 'flying') {
          onTourCameraArrived();
        }
      }
      return;
    }

    const alpha = Math.min(1, delta * 3.8);
    camera.position.lerp(desiredPos.current, alpha);
    controlsRef.current.target.lerp(desiredTarget.current, alpha);
    controlsRef.current.update();

    if (
      camera.position.distanceTo(desiredPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(desiredTarget.current) < 0.08
    ) {
      isTransitioning.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      minDistance={3.5}
      maxDistance={42}
      maxPolarAngle={Math.PI / 2 - 0.05}
      minPolarAngle={0.15}
      onStart={() => {
        isTransitioning.current = false;
      }}
    />
  );
}
