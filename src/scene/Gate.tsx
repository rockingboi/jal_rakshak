import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';
import { NodeChrome } from './NodeChrome';

const SPRAY_COUNT = 90;

interface SpraySeed {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  phase: number;
}

export function Gate() {
  const sim = useSimStore((s) => s.sim);
  const lowGraphics = useSimStore((s) => s.lowGraphics);
  const selectNode = useSimStore((s) => s.selectNode);
  const setHoveredNode = useSimStore((s) => s.setHoveredNode);

  const gatePlateRef = useRef<THREE.Group>(null);
  const gearRef = useRef<THREE.Mesh>(null);
  const statusLightRef = useRef<THREE.Mesh>(null);
  const jetMeshRef = useRef<THREE.Mesh>(null);
  const foamPoolRef = useRef<THREE.Mesh>(null);
  const sprayRef = useRef<THREE.InstancedMesh>(null);

  const spraySeeds = useMemo<SpraySeed[]>(() => {
    const arr: SpraySeed[] = [];
    for (let i = 0; i < SPRAY_COUNT; i++) {
      arr.push({
        x: 1.4 + ((i * 0.19) % 2.4),
        y: -0.65,
        z: -1.5 + ((i * 0.37) % 3.0),
        vx: 1.6 + ((i * 0.23) % 2.2),
        vy: 1.1 + ((i * 0.29) % 1.8),
        phase: (i * 0.13) % 1,
      });
    }
    return arr;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Curved parabolic spillway waterfall shader material
  const jetMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uStrength: { value: 0 },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          uniform float uStrength;
          varying vec2 vUv;
          void main() {
            float streak = sin(vUv.y * 24.0 + uTime * 18.0) * 0.5 + 0.5;
            float foam = smoothstep(0.35, 0.95, streak) * 0.55 + (1.0 - vUv.x) * 0.35;
            vec3 waterCol = mix(vec3(0.08, 0.65, 0.85), vec3(0.92, 0.98, 1.0), foam);
            float alpha = clamp((0.35 + uStrength * 0.6) * (0.75 + 0.25 * streak), 0.0, 0.9);
            gl_FragColor = vec4(waterCol, alpha);
          }
        `,
      }),
    []
  );

  // Curved cascade mesh geometry
  const jetGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(3.2, 3.3, 18, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + 1.6) / 3.2; // 0 (dam) -> 1 (basin)
      const z = pos.getY(i);
      // Parabolic drop from sluice sill into stilling basin
      const x = u * 3.1;
      const y = -Math.pow(u, 1.75) * 1.15;
      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  const statusMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#22c55e',
        emissive: '#22c55e',
        emissiveIntensity: 2.2,
      }),
    []
  );

  const prevOpening = useRef(0);

  useFrame((state, delta) => {
    const { sim: live } = useSimStore.getState();
    const openFrac = THREE.MathUtils.clamp(live.gateOpening / 100, 0, 1);
    const t = state.clock.elapsedTime;

    const targetY = 0.72 + openFrac * 1.83;
    if (gatePlateRef.current) {
      gatePlateRef.current.position.y = THREE.MathUtils.lerp(
        gatePlateRef.current.position.y,
        targetY,
        Math.min(1, delta * 8)
      );
    }

    const speedDelta = Math.abs(live.gateOpening - prevOpening.current);
    prevOpening.current = live.gateOpening;
    if (
      gearRef.current &&
      (speedDelta > 0.02 || Math.abs(live.targetGateOpening - live.gateOpening) > 0.5)
    ) {
      gearRef.current.rotation.z += delta * 6.5;
    }

    let beaconColor = '#22c55e';
    if (live.mode === 'FAIL_SAFE' || live.floodStatus || live.activeAlert?.severity === 'critical') {
      beaconColor = '#ef4444';
    } else if (live.mode === 'MANUAL') {
      beaconColor = '#3b82f6';
    } else if (live.gateOpening > 2 || live.activeAlert) {
      beaconColor = '#f59e0b';
    }
    statusMat.color.set(beaconColor);
    statusMat.emissive.set(beaconColor);
    statusMat.emissiveIntensity =
      beaconColor === '#ef4444'
        ? 1.4 + Math.sin(t * 8) * 1.1
        : 1.8 + Math.sin(t * 2.5) * 0.4;

    if (statusLightRef.current) {
      statusLightRef.current.scale.setScalar(beaconColor === '#ef4444' ? 1.15 : 1.0);
    }

    const headFrac = THREE.MathUtils.clamp((live.reservoirLevel - 10) / 80, 0.15, 1);
    const jetStrength = openFrac * headFrac;

    jetMat.uniforms.uTime.value = t;
    jetMat.uniforms.uStrength.value = jetStrength;

    if (jetMeshRef.current) {
      jetMeshRef.current.visible = jetStrength > 0.02;
      jetMeshRef.current.scale.set(0.7 + jetStrength * 0.45, 0.5 + jetStrength * 0.65, 1);
    }

    if (foamPoolRef.current) {
      foamPoolRef.current.visible = jetStrength > 0.03;
      foamPoolRef.current.scale.set(0.6 + jetStrength * 0.9, 1, 0.7 + openFrac * 0.4);
      (foamPoolRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.18 + jetStrength * 0.48;
    }

    // Churning whitewater spray droplets at stilling basin
    if (sprayRef.current) {
      if (jetStrength <= 0.03) {
        sprayRef.current.visible = false;
      } else {
        sprayRef.current.visible = true;
        const cap = lowGraphics ? 35 : SPRAY_COUNT;
        const active = Math.round(cap * jetStrength);
        for (let i = 0; i < SPRAY_COUNT; i++) {
          if (i >= active) {
            dummy.position.set(0, -15, 0);
            dummy.scale.setScalar(0.001);
            dummy.updateMatrix();
            sprayRef.current.setMatrixAt(i, dummy.matrix);
            continue;
          }
          const s = spraySeeds[i];
          const life = (t * (1.2 + jetStrength * 1.4) + s.phase) % 1;
          const px = 1.6 + life * s.vx * (0.7 + jetStrength);
          const py = -0.65 + Math.sin(life * Math.PI) * s.vy * (0.4 + jetStrength * 0.8);
          const pz = s.z * (0.8 + life * 0.25);
          dummy.position.set(px, py, pz);
          dummy.scale.setScalar((1 - life * 0.5) * (0.045 + jetStrength * 0.05));
          dummy.updateMatrix();
          sprayRef.current.setMatrixAt(i, dummy.matrix);
        }
        sprayRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const motorMoving =
    Math.abs(sim.targetGateOpening - sim.gateOpening) > 0.5 && sim.mode !== 'FAIL_SAFE';

  return (
    <group name="sluice-gate">
      {/* Motorized Sluice Gate Leaf + Lifting Stem */}
      <group ref={gatePlateRef} position={[0, 0.72, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.38, 2.45, 3.55]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.32} />
        </mesh>
        {[-0.7, 0, 0.7].map((yOff, i) => (
          <mesh key={i} position={[0.21, yOff, 0]} castShadow>
            <boxGeometry args={[0.1, 0.14, 3.4]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.55} roughness={0.35} />
          </mesh>
        ))}
        <mesh position={[0, 2.15, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.09, 2.5, 10]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.85} roughness={0.22} />
        </mesh>
      </group>

      {/* HW-MOTOR: Overhead Actuator / Motor Housing */}
      <group
        position={[0, 4.15, 0]}
        onClick={(e) => {
          e.stopPropagation();
          selectNode('HW-MOTOR', true);
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHoveredNode('HW-MOTOR');
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHoveredNode(null);
          document.body.style.cursor = 'auto';
        }}
      >
        <mesh castShadow>
          <boxGeometry args={[1.25, 0.95, 1.65]} />
          <meshStandardMaterial color="#0f172a" metalness={0.55} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.15, 0.95]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.6, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.28} />
        </mesh>
        <mesh ref={gearRef} position={[0.72, 0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.34, 0.08, 8, 12]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.75} roughness={0.25} />
        </mesh>
        <mesh ref={statusLightRef} position={[0, 0.68, 0]} material={statusMat}>
          <sphereGeometry args={[0.22, 16, 16]} />
        </mesh>

        <NodeChrome
          id="HW-MOTOR"
          valueText={motorMoving ? '48 RPM' : `${sim.gateOpening.toFixed(0)}% Hold`}
          status={sim.mode === 'FAIL_SAFE' ? 'red' : motorMoving ? 'amber' : 'green'}
          ringRadius={1.05}
        />
      </group>

      {/* Curved Parabolic Outflow Cascade */}
      <mesh
        ref={jetMeshRef}
        position={[0.6, 0.35, 0]}
        geometry={jetGeo}
        material={jetMat}
      />

      {/* Whitewater Churning Foam Pool */}
      <mesh ref={foamPoolRef} position={[3.3, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.8, 20]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.4} />
      </mesh>

      {/* Instanced Spray Mist Particles */}
      <instancedMesh ref={sprayRef} args={[undefined, undefined, SPRAY_COUNT]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#f0f9ff" transparent opacity={0.75} />
      </instancedMesh>
    </group>
  );
}
