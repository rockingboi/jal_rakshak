import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';
import { NodeChrome } from './NodeChrome';

const SPRAY_COUNT = 130;
const MIST_COUNT = 18;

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
  const mistRef = useRef<THREE.InstancedMesh>(null);

  const spraySeeds = useMemo<SpraySeed[]>(() => {
    const arr: SpraySeed[] = [];
    for (let i = 0; i < SPRAY_COUNT; i++) {
      arr.push({
        x: 1.4 + ((i * 0.19) % 2.4),
        y: -0.65,
        z: -1.55 + ((i * 0.37) % 3.1),
        vx: 1.7 + ((i * 0.23) % 2.5),
        vy: 1.15 + ((i * 0.29) % 1.9),
        phase: (i * 0.13) % 1,
      });
    }
    return arr;
  }, []);

  const mistSeeds = useMemo(() => {
    return Array.from({ length: MIST_COUNT }, (_, i) => ({
      x: 2.3 + ((i * 0.43) % 2.6),
      z: -1.4 + ((i * 0.59) % 2.8),
      phase: (i * 0.17) % 1,
      scale: 0.45 + (i % 4) * 0.18,
    }));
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
            float streak1 = sin(vUv.y * 28.0 + uTime * 20.0) * 0.5 + 0.5;
            float streak2 = cos(vUv.y * 54.0 - uTime * 15.0 + vUv.x * 12.0) * 0.5 + 0.5;
            float foam = smoothstep(0.32, 0.92, streak1 * 0.65 + streak2 * 0.35) * 0.62 + (1.0 - vUv.x) * 0.32;
            vec3 waterCol = mix(vec3(0.06, 0.56, 0.78), vec3(0.95, 0.99, 1.0), foam);
            float edgeFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
            float alpha = clamp((0.35 + uStrength * 0.6) * (0.72 + 0.28 * streak1) * edgeFade, 0.0, 0.92);
            gl_FragColor = vec4(waterCol, alpha);
          }
        `,
      }),
    []
  );

  // Curved cascade mesh geometry
  const jetGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(3.2, 3.3, 20, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = (pos.getX(i) + 1.6) / 3.2;
      const z = pos.getY(i);
      const x = u * 3.25;
      const y = -Math.pow(u, 1.75) * 1.18;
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
      foamPoolRef.current.scale.set(0.65 + jetStrength * 0.95, 1, 0.72 + openFrac * 0.42);
      (foamPoolRef.current.material as THREE.MeshBasicMaterial).opacity =
        0.2 + jetStrength * 0.52;
    }

    // Churning whitewater spray droplets at stilling basin
    if (sprayRef.current) {
      if (jetStrength <= 0.03) {
        sprayRef.current.visible = false;
      } else {
        sprayRef.current.visible = true;
        const cap = lowGraphics ? 42 : SPRAY_COUNT;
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
          const life = (t * (1.25 + jetStrength * 1.45) + s.phase) % 1;
          const px = 1.65 + life * s.vx * (0.72 + jetStrength);
          const py = -0.65 + Math.sin(life * Math.PI) * s.vy * (0.45 + jetStrength * 0.85);
          const pz = s.z * (0.8 + life * 0.25);
          dummy.position.set(px, py, pz);
          dummy.scale.setScalar((1 - life * 0.45) * (0.042 + jetStrength * 0.05));
          dummy.updateMatrix();
          sprayRef.current.setMatrixAt(i, dummy.matrix);
        }
        sprayRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // Soft rising mist clouds above stilling basin
    if (mistRef.current) {
      if (jetStrength <= 0.06 || lowGraphics) {
        mistRef.current.visible = false;
      } else {
        mistRef.current.visible = true;
        for (let i = 0; i < MIST_COUNT; i++) {
          const m = mistSeeds[i];
          const life = (t * 0.42 + m.phase) % 1;
          const px = m.x + life * 1.25;
          const py = -0.35 + life * (0.85 + jetStrength * 0.9);
          const pz = m.z + Math.sin(t * 0.8 + i) * 0.18;
          const s = m.scale * (0.6 + life * 0.9) * Math.min(1, jetStrength * 1.4);
          dummy.position.set(px, py, pz);
          dummy.scale.set(s * 1.2, s * 0.65, s);
          dummy.updateMatrix();
          mistRef.current.setMatrixAt(i, dummy.matrix);
        }
        mistRef.current.instanceMatrix.needsUpdate = true;
      }
    }
  });

  const motorMoving =
    Math.abs(sim.targetGateOpening - sim.gateOpening) > 0.5 && sim.mode !== 'FAIL_SAFE';

  return (
    <group name="sluice-gate">
      {/* Motorized Steel Sluice Gate Leaf + Stiffener Ribs + Lifting Lead Screw */}
      <group ref={gatePlateRef} position={[0, 0.72, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.38, 2.45, 3.55]} />
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.28} />
        </mesh>
        {/* Horizontal I-beam ribs */}
        {[-0.75, 0, 0.75].map((yOff, i) => (
          <mesh key={i} position={[0.21, yOff, 0]} castShadow>
            <boxGeometry args={[0.1, 0.14, 3.42]} />
            <meshStandardMaterial color="#38bdf8" metalness={0.6} roughness={0.32} />
          </mesh>
        ))}
        {/* Vertical structural ribs */}
        {[-1.2, 0, 1.2].map((zOff, i) => (
          <mesh key={i} position={[0.21, 0, zOff]} castShadow>
            <boxGeometry args={[0.09, 2.35, 0.12]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.32} />
          </mesh>
        ))}
        {/* Rubber side water-seal strips */}
        {[-1.76, 1.76].map((zSeal, i) => (
          <mesh key={i} position={[0, 0, zSeal]}>
            <boxGeometry args={[0.42, 2.46, 0.05]} />
            <meshStandardMaterial color="#0f172a" roughness={0.92} />
          </mesh>
        ))}
        {/* Lifting Screw-Jack Stem + Clevis Collar */}
        <mesh position={[0, 1.28, 0]} castShadow>
          <boxGeometry args={[0.28, 0.18, 0.42]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.25, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.085, 2.7, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.88} roughness={0.2} />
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
          <meshStandardMaterial color="#0f172a" metalness={0.62} roughness={0.35} />
        </mesh>
        {/* Motor Drive Sleeve */}
        <mesh position={[0, -0.52, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 0.35, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.15, 0.95]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.32, 0.6, 14]} />
          <meshStandardMaterial color="#334155" metalness={0.78} roughness={0.26} />
        </mesh>
        <mesh ref={gearRef} position={[0.72, 0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.34, 0.08, 8, 14]} />
          <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.22} />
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
      <mesh ref={foamPoolRef} position={[3.35, -0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.85, 24]} />
        <meshBasicMaterial color="#e0f2fe" transparent opacity={0.42} />
      </mesh>

      {/* Instanced Spray Droplets */}
      <instancedMesh ref={sprayRef} args={[undefined, undefined, SPRAY_COUNT]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshBasicMaterial color="#f0f9ff" transparent opacity={0.78} />
      </instancedMesh>

      {/* Soft Rising Spillway Mist */}
      <instancedMesh ref={mistRef} args={[undefined, undefined, MIST_COUNT]}>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color="#f8fafc" transparent opacity={0.14} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
