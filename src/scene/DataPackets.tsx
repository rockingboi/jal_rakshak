import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { NODE_CATALOG, SENSOR_IDS, SensorId } from '../engine/sensorCatalog';
import { useSimStore } from '../store/useSimStore';

interface CableSpec {
  id: SensorId;
  curve: THREE.CatmullRomCurve3;
  color: string;
  phase: number;
  optional?: boolean;
}

function buildSensorCableCurve(sensorId: SensorId): THREE.CatmullRomCurve3 {
  const s = new THREE.Vector3(...NODE_CATALOG[sensorId].position);
  const esp = new THREE.Vector3(...NODE_CATALOG['HW-ESP32'].position).add(
    new THREE.Vector3(0, 0.35, 0)
  );
  // Route along dam deck edge / riverbank cleanly
  const mid = new THREE.Vector3(
    (s.x + esp.x) * 0.5,
    Math.max(s.y, esp.y) + 0.65,
    Math.min(s.z, esp.z) - 0.3
  );
  return new THREE.CatmullRomCurve3([s, mid, esp]);
}

export function DataPackets() {
  const sim = useSimStore((s) => s.sim);
  const showOptional = useSimStore((s) => s.thresholds.showOptionalSensors);
  const showLabels = useSimStore((s) => s.showLabels);
  const tourPhase = useSimStore((s) => s.sensorTour.tourPhase);
  const showPacketBadges = showLabels && (tourPhase === 'idle' || tourPhase === 'complete');

  const sensorCables = useMemo<CableSpec[]>(
    () =>
      SENSOR_IDS.map((id, idx) => ({
        id,
        curve: buildSensorCableCurve(id),
        color: NODE_CATALOG[id].color,
        phase: idx * 0.13,
        optional: NODE_CATALOG[id].optional,
      })),
    []
  );

  // Control & Power hardware link curves
  const espToLoraCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(...NODE_CATALOG['HW-ESP32'].position).add(new THREE.Vector3(0, 0.4, 0)),
        new THREE.Vector3(-1.1, 4.7, -5.9),
        new THREE.Vector3(...NODE_CATALOG['HW-LORA'].position).add(new THREE.Vector3(0, 3.6, 0)),
      ]),
    []
  );
  const loraToCloudCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(...NODE_CATALOG['HW-LORA'].position).add(new THREE.Vector3(0, 3.6, 0)),
        new THREE.Vector3(-0.9, 7.6, -6.9),
        new THREE.Vector3(...NODE_CATALOG['HW-CLOUD'].position),
      ]),
    []
  );
  const cloudToRelayCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(...NODE_CATALOG['HW-CLOUD'].position),
        new THREE.Vector3(0.4, 6.2, -4.4),
        new THREE.Vector3(...NODE_CATALOG['HW-RELAY'].position).add(new THREE.Vector3(0, 0.4, 0)),
      ]),
    []
  );
  const relayToMotorCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(...NODE_CATALOG['HW-RELAY'].position).add(new THREE.Vector3(0, 0.4, 0)),
        new THREE.Vector3(0.0, 4.35, -1.2),
        new THREE.Vector3(...NODE_CATALOG['HW-MOTOR'].position),
      ]),
    []
  );
  const solarToBatteryCurve = useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(...NODE_CATALOG['HW-SOLAR'].position).add(new THREE.Vector3(0, 1.0, 0)),
        new THREE.Vector3(-0.3, 4.3, -5.3),
        new THREE.Vector3(...NODE_CATALOG['HW-BATTERY'].position).add(new THREE.Vector3(0, 0.5, 0)),
      ]),
    []
  );

  const packetRefs = useRef<Record<string, THREE.Group | null>>({});
  const uplinkPacketRef = useRef<THREE.Mesh>(null);
  const cmdPacketRef = useRef<THREE.Mesh>(null);
  const motorCmdPacketRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const { sim: live } = useSimStore.getState();
    const t = state.clock.elapsedTime;

    sensorCables.forEach((c) => {
      const grp = packetRefs.current[c.id];
      if (!grp) return;
      const fault = live.sensorFaults[c.id];
      if (fault === 'OFFLINE') {
        grp.visible = false;
        return;
      }
      grp.visible = true;
      const speed = fault === 'DRIFT' ? 1.35 : 0.45;
      const u = (t * speed + c.phase) % 1;
      grp.position.copy(c.curve.getPointAt(u));
    });

    if (uplinkPacketRef.current) {
      uplinkPacketRef.current.visible = live.commLink;
      if (live.commLink) {
        uplinkPacketRef.current.position.copy(loraToCloudCurve.getPointAt((t * 0.6) % 1));
      }
    }
    if (cmdPacketRef.current) {
      cmdPacketRef.current.visible = live.commLink;
      if (live.commLink) {
        cmdPacketRef.current.position.copy(cloudToRelayCurve.getPointAt(((t * 0.6) + 0.35) % 1));
      }
    }
    if (motorCmdPacketRef.current) {
      motorCmdPacketRef.current.visible = live.commLink && live.mode !== 'FAIL_SAFE';
      if (motorCmdPacketRef.current.visible) {
        motorCmdPacketRef.current.position.copy(relayToMotorCurve.getPointAt((t * 0.85) % 1));
      }
    }
  });

  return (
    <group name="sensor-wiring-and-packets">
      {/* Visible TubeGeometry cables from every Sensor S1-S9 to ESP32 */}
      {sensorCables
        .filter((c) => showOptional || !c.optional)
        .map((c) => {
          const fault = sim.sensorFaults[c.id];
          const tubeColor =
            fault === 'OFFLINE' ? '#ef4444' : fault === 'DRIFT' ? '#f59e0b' : c.color;
          return (
            <group key={c.id}>
              <mesh>
                <tubeGeometry args={[c.curve, 24, 0.032, 6, false]} />
                <meshStandardMaterial
                  color={tubeColor}
                  emissive={tubeColor}
                  emissiveIntensity={fault === 'OFFLINE' ? 0.15 : 0.55}
                  transparent
                  opacity={fault === 'OFFLINE' ? 0.35 : 0.78}
                />
              </mesh>
              <group
                ref={(el) => {
                  packetRefs.current[c.id] = el;
                }}
              >
                <mesh>
                  <sphereGeometry args={[0.12, 8, 8]} />
                  <meshBasicMaterial color={fault === 'DRIFT' ? '#ef4444' : c.color} />
                </mesh>
                {showPacketBadges && (
                  <Html position={[0, 0.24, 0]} center distanceFactor={20}>
                    <span
                      className="pointer-events-none select-none rounded px-1 py-0.2 font-mono text-[8px] font-bold text-slate-950 shadow"
                      style={{ backgroundColor: fault === 'DRIFT' ? '#ef4444' : c.color }}
                    >
                      {c.id}
                    </span>
                  </Html>
                )}
              </group>
            </group>
          );
        })}

      {/* Control & Power Backbone Cables */}
      <mesh>
        <tubeGeometry args={[espToLoraCurve, 20, 0.04, 6, false]} />
        <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.5} />
      </mesh>
      <mesh>
        <tubeGeometry args={[loraToCloudCurve, 20, 0.04, 6, false]} />
        <meshStandardMaterial
          color={sim.commLink ? '#38bdf8' : '#ef4444'}
          emissive={sim.commLink ? '#0284c7' : '#ef4444'}
          emissiveIntensity={sim.commLink ? 0.6 : 0.25}
          transparent
          opacity={sim.commLink ? 0.85 : 0.35}
        />
      </mesh>
      <mesh>
        <tubeGeometry args={[cloudToRelayCurve, 20, 0.04, 6, false]} />
        <meshStandardMaterial
          color={sim.commLink ? '#fbbf24' : '#ef4444'}
          emissive={sim.commLink ? '#d97706' : '#ef4444'}
          emissiveIntensity={0.5}
          transparent
          opacity={sim.commLink ? 0.85 : 0.35}
        />
      </mesh>
      <mesh>
        <tubeGeometry args={[relayToMotorCurve, 16, 0.045, 6, false]} />
        <meshStandardMaterial color="#f59e0b" emissive="#d97706" emissiveIntensity={0.6} />
      </mesh>
      <mesh>
        <tubeGeometry args={[solarToBatteryCurve, 16, 0.04, 6, false]} />
        <meshStandardMaterial color="#facc15" emissive="#ca8a04" emissiveIntensity={0.4} />
      </mesh>

      {/* Uplink & Command Packets */}
      <mesh ref={uplinkPacketRef}>
        <sphereGeometry args={[0.17, 10, 10]} />
        <meshBasicMaterial color="#38bdf8" />
      </mesh>
      <mesh ref={cmdPacketRef}>
        <sphereGeometry args={[0.17, 10, 10]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <mesh ref={motorCmdPacketRef}>
        <sphereGeometry args={[0.16, 10, 10]} />
        <meshBasicMaterial color="#22c55e" />
      </mesh>
    </group>
  );
}
