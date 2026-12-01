import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { NODE_CATALOG } from '../engine/sensorCatalog';
import { getEffectiveThresholds } from '../engine/thresholds';
import { useSimStore } from '../store/useSimStore';
import { NodeChrome, NodeVisualStatus } from './NodeChrome';

function statusColor(
  fault: 'OK' | 'OFFLINE' | 'DRIFT',
  warnCond: boolean,
  critCond: boolean
): NodeVisualStatus {
  if (fault === 'OFFLINE') return 'grey';
  if (fault === 'DRIFT' || critCond) return 'red';
  if (warnCond) return 'amber';
  return 'green';
}

export function Sensors() {
  const sim = useSimStore((s) => s.sim);
  const thresholds = useSimStore((s) => s.thresholds);
  const isNight = useSimStore((s) => s.isNight);
  const selectNode = useSimStore((s) => s.selectNode);
  const setHoveredNode = useSimStore((s) => s.setHoveredNode);

  const eff = getEffectiveThresholds(thresholds, sim.season);

  // Refs for dynamic sensor animations
  const s1ConeRef = useRef<THREE.Mesh>(null);
  const s3TurbineRef = useRef<THREE.Group>(null);
  const s4HaloRef = useRef<THREE.Group>(null);
  const s5TipRef = useRef<THREE.Mesh>(null);
  const s6BulbRef = useRef<THREE.Mesh>(null);
  const s7BeamRef = useRef<THREE.Mesh>(null);
  const s8SliderRef = useRef<THREE.Mesh>(null);
  const s9BucketRef = useRef<THREE.Group>(null);

  const espLedRef = useRef<THREE.Mesh>(null);
  const loraRing1Ref = useRef<THREE.Mesh>(null);
  const loraRing2Ref = useRef<THREE.Mesh>(null);
  const relayArmRef = useRef<THREE.Group>(null);
  const relayLedRef = useRef<THREE.Mesh>(null);
  const solarPanelRef = useRef<THREE.Mesh>(null);
  const batteryBarRef = useRef<THREE.Mesh>(null);

  const tempCold = useMemo(() => new THREE.Color('#38bdf8'), []);
  const tempWarm = useMemo(() => new THREE.Color('#f59e0b'), []);
  const tempHot = useMemo(() => new THREE.Color('#ef4444'), []);
  const tmpCol = useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const { sim: live, isNight: nightNow } = useSimStore.getState();
    const t = state.clock.elapsedTime;

    // S1 Ultrasonic sound-wave cone pulse
    if (s1ConeRef.current) {
      const s1Ok = live.sensorFaults.S1 !== 'OFFLINE';
      s1ConeRef.current.visible = s1Ok;
      if (s1Ok) {
        const pulse = 0.85 + Math.sin(t * 5.0) * 0.15;
        s1ConeRef.current.scale.set(pulse, 1, pulse);
      }
    }

    // S3 Inline turbine RPM proportional to flowRate
    if (s3TurbineRef.current && live.sensorFaults.S3 !== 'OFFLINE') {
      const spinSpeed = 1.2 + (live.flowRate / 18.0) * 5.5;
      s3TurbineRef.current.rotation.x += delta * spinSpeed;
    }

    // S4 DO bubble halo grows with DO
    if (s4HaloRef.current) {
      const s4Ok = live.sensorFaults.S4 !== 'OFFLINE';
      s4HaloRef.current.visible = s4Ok;
      if (s4Ok) {
        const doScale = THREE.MathUtils.clamp(0.45 + (live.DO / 8.5) * 0.95, 0.4, 1.5);
        s4HaloRef.current.scale.setScalar(doScale);
        s4HaloRef.current.rotation.y += delta * 1.4;
      }
    }

    // S5 Temperature probe color tip (blue -> amber -> red)
    if (s5TipRef.current) {
      const mat = s5TipRef.current.material as THREE.MeshStandardMaterial;
      if (live.sensorFaults.S5 === 'OFFLINE') {
        mat.color.set('#64748b');
        mat.emissive.set('#ef4444');
      } else {
        const tf = THREE.MathUtils.clamp((live.temperature - 16) / 22, 0, 1);
        if (tf < 0.5) {
          tmpCol.copy(tempCold).lerp(tempWarm, tf * 2);
        } else {
          tmpCol.copy(tempWarm).lerp(tempHot, (tf - 0.5) * 2);
        }
        mat.color.copy(tmpCol);
        mat.emissive.copy(tmpCol);
      }
    }

    // S6 pH glass bulb glow on pH color scale
    if (s6BulbRef.current) {
      const mat = s6BulbRef.current.material as THREE.MeshStandardMaterial;
      if (live.sensorFaults.S6 === 'OFFLINE') {
        mat.color.set('#64748b');
        mat.emissive.set('#ef4444');
      } else {
        const phCol =
          live.pH < 6.5 ? '#ef4444' : live.pH > 8.5 ? '#a855f7' : '#22c55e';
        mat.color.set(phCol);
        mat.emissive.set(phCol);
      }
    }

    // S7 Turbidity optical beam dims as water gets muddy
    if (s7BeamRef.current) {
      const mat = s7BeamRef.current.material as THREE.MeshBasicMaterial;
      if (live.sensorFaults.S7 === 'OFFLINE') {
        s7BeamRef.current.visible = false;
      } else {
        s7BeamRef.current.visible = true;
        const clarity = THREE.MathUtils.clamp(1 - (live.turbidity - 5) / 85, 0.12, 0.95);
        mat.opacity = clarity;
        mat.color.set(live.turbidity > 45 ? '#d97706' : '#fef08a');
      }
    }

    // S8 Gate Encoder slider tracks gateOpening %
    if (s8SliderRef.current) {
      const frac = THREE.MathUtils.clamp(live.gateOpening / 100, 0, 1);
      s8SliderRef.current.position.y = -0.8 + frac * 1.65;
    }

    // S9 Tipping bucket animation driven by rainRateMmH
    if (s9BucketRef.current && live.sensorFaults.S9 !== 'OFFLINE') {
      const tipFreq = live.rainRateMmH > 1 ? 0.8 + live.rainRateMmH * 0.09 : 0;
      s9BucketRef.current.rotation.z = tipFreq > 0 ? Math.sin(t * tipFreq) * 0.42 : 0;
    }

    // HW-ESP32 blinking status LED
    if (espLedRef.current) {
      const mat = espLedRef.current.material as THREE.MeshStandardMaterial;
      const anyFault = Object.values(live.sensorFaults).some((f) => f !== 'OK');
      if (!live.commLink || anyFault) {
        mat.color.set('#ef4444');
        mat.emissive.set('#ef4444');
        mat.emissiveIntensity = 1.4 + Math.sin(t * 10) * 1.1;
      } else {
        mat.color.set('#2dd4bf');
        mat.emissive.set('#2dd4bf');
        mat.emissiveIntensity = Math.sin(t * 6) > 0 ? 2.5 : 0.25;
      }
    }

    // HW-LORA rings
    const animRing = (mesh: THREE.Mesh | null, offset: number) => {
      if (!mesh) return;
      mesh.visible = live.commLink;
      if (!live.commLink) return;
      const p = (t * 0.7 + offset) % 1;
      mesh.scale.setScalar(0.45 + p * 2.3);
      (mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.72;
    };
    animRing(loraRing1Ref.current, 0);
    animRing(loraRing2Ref.current, 0.5);

    // HW-RELAY toggle arm & LED click animation
    if (relayArmRef.current) {
      const targetAngle = live.relayActive ? 0.55 : -0.35;
      relayArmRef.current.rotation.z = THREE.MathUtils.lerp(
        relayArmRef.current.rotation.z,
        targetAngle,
        Math.min(1, delta * 14)
      );
    }
    if (relayLedRef.current) {
      const mat = relayLedRef.current.material as THREE.MeshStandardMaterial;
      mat.color.set(live.relayActive ? '#f59e0b' : '#22c55e');
      mat.emissive.set(live.relayActive ? '#f59e0b' : '#22c55e');
      mat.emissiveIntensity = live.relayActive ? 2.4 : 0.7;
    }

    // HW-SOLAR tilts gently toward sun angle
    if (solarPanelRef.current) {
      const targetTilt = nightNow ? 0.15 : 0.45 + Math.sin(t * 0.25) * 0.08;
      solarPanelRef.current.rotation.x = THREE.MathUtils.lerp(
        solarPanelRef.current.rotation.x,
        targetTilt,
        Math.min(1, delta * 2)
      );
    }

    // HW-BATTERY charge bar scale
    if (batteryBarRef.current) {
      const bf = THREE.MathUtils.clamp(live.batteryLevel / 100, 0.05, 1);
      batteryBarRef.current.scale.y = bf;
      batteryBarRef.current.position.y = 0.08 + bf * 0.35;
      const mat = batteryBarRef.current.material as THREE.MeshStandardMaterial;
      const bCol = bf < 0.25 ? '#ef4444' : bf < 0.45 ? '#f59e0b' : '#22c55e';
      mat.color.set(bCol);
      mat.emissive.set(bCol);
    }
  });

  const interactProps = (id: keyof typeof NODE_CATALOG) => ({
    onClick: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      selectNode(id, true);
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      setHoveredNode(id);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      setHoveredNode(null);
      document.body.style.cursor = 'auto';
    },
  });

  const s1Val = sim.reportedReadings.S1;
  const s2Val = sim.reportedReadings.S2;
  const s3Val = sim.reportedReadings.S3;
  const s4Val = sim.reportedReadings.S4;
  const s5Val = sim.reportedReadings.S5;
  const s6Val = sim.reportedReadings.S6;
  const s7Val = sim.reportedReadings.S7;
  const s8Val = sim.reportedReadings.S8;
  const s9Val = sim.reportedReadings.S9;

  const anyFault = Object.values(sim.sensorFaults).some((f) => f !== 'OK');

  return (
    <group name="sensors-and-hardware">
      {/* ═══ S1: Reservoir Water Level Sensor (Ultrasonic on dam wall + cone) ═══ */}
      <group position={NODE_CATALOG.S1.position} {...interactProps('S1')}>
        {/* Dam bracket arm extending over lake */}
        <mesh position={[0.25, 0.2, 0]} castShadow>
          <boxGeometry args={[0.9, 0.12, 0.16]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} />
        </mesh>
        {/* Ultrasonic Sensor Housing */}
        <mesh position={[-0.2, 0.1, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.22, 0.3, 12]} />
          <meshStandardMaterial
            color={sim.sensorFaults.S1 === 'OFFLINE' ? '#64748b' : '#60a5fa'}
            roughness={0.35}
          />
        </mesh>
        {/* Visible Downward Ultrasonic Cone */}
        <mesh ref={s1ConeRef} position={[-0.2, -0.75, 0]}>
          <coneGeometry args={[0.72, 1.4, 16, 1, true]} />
          <meshBasicMaterial
            color="#38bdf8"
            transparent
            opacity={0.22}
            side={THREE.DoubleSide}
          />
        </mesh>
        <NodeChrome
          id="S1"
          valueText={`${s1Val.toFixed(1)} %`}
          offline={sim.sensorFaults.S1 === 'OFFLINE'}
          drifting={sim.sensorFaults.S1 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S1,
            sim.reservoirLevel < thresholds.reservoirSafeMin + 12,
            sim.reservoirLevel <= thresholds.reservoirSafeMin
          )}
        />
      </group>

      {/* ═══ S2: Downstream Water Level Sensor (Pole + Measurement Ruler) ═══ */}
      <group position={NODE_CATALOG.S2.position} {...interactProps('S2')}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.08, 2.1, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.6} />
        </mesh>
        {/* Ultrasonic/Pressure Transmitter Head */}
        <mesh position={[0, 1.85, 0.22]} castShadow>
          <boxGeometry args={[0.32, 0.25, 0.42]} />
          <meshStandardMaterial
            color={sim.sensorFaults.S2 === 'OFFLINE' ? '#64748b' : '#38bdf8'}
          />
        </mesh>
        {/* Submerged Measurement Ruler with tick marks */}
        <group position={[0, -0.1, 0.38]}>
          <mesh>
            <boxGeometry args={[0.14, 1.8, 0.06]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.4} />
          </mesh>
          {[-0.6, -0.3, 0, 0.3, 0.6].map((ry, idx) => (
            <mesh key={idx} position={[0, ry, 0.035]}>
              <boxGeometry args={[0.15, 0.06, 0.02]} />
              <meshStandardMaterial color={idx % 2 === 0 ? '#0284c7' : '#ef4444'} />
            </mesh>
          ))}
        </group>
        <NodeChrome
          id="S2"
          valueText={`${s2Val.toFixed(2)} m`}
          offline={sim.sensorFaults.S2 === 'OFFLINE'}
          drifting={sim.sensorFaults.S2 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S2,
            sim.downstreamLevel < eff.closeDownstreamLevel,
            sim.downstreamLevel < eff.minDownstreamLevel ||
              sim.downstreamLevel >= thresholds.floodLevel
          )}
        />
      </group>

      {/* ═══ S3: Water Flow Rate Sensor (Spinning Inline Turbine) ═══ */}
      <group position={NODE_CATALOG.S3.position} {...interactProps('S3')}>
        {/* Support Strut */}
        <mesh position={[0, 0.55, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 1.4, 8]} />
          <meshStandardMaterial color="#64748b" metalness={0.6} />
        </mesh>
        {/* Inline Turbine Shroud + Spinning Blades */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 0.44, 12, 1, true]} />
          <meshStandardMaterial
            color={sim.sensorFaults.S3 === 'OFFLINE' ? '#64748b' : '#0f766e'}
            side={THREE.DoubleSide}
          />
        </mesh>
        <group ref={s3TurbineRef}>
          {[0, Math.PI / 2].map((ang, i) => (
            <mesh key={i} rotation={[ang, 0, 0]}>
              <boxGeometry args={[0.28, 0.52, 0.05]} />
              <meshStandardMaterial color="#2dd4bf" metalness={0.4} />
            </mesh>
          ))}
        </group>
        <NodeChrome
          id="S3"
          valueText={`${s3Val.toFixed(1)} m³/s`}
          offline={sim.sensorFaults.S3 === 'OFFLINE'}
          drifting={sim.sensorFaults.S3 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S3,
            sim.flowRate < eff.closeFlowRate,
            sim.flowRate < eff.minFlowRate
          )}
        />
      </group>

      {/* ═══ S4: Dissolved Oxygen (DO) Sensor (Probe + Bubble Halo) ═══ */}
      <group position={NODE_CATALOG.S4.position} {...interactProps('S4')}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.06, 1.75, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} />
        </mesh>
        <mesh position={[0, -0.22, 0]}>
          <cylinderGeometry args={[0.14, 0.12, 0.55, 12]} />
          <meshStandardMaterial
            color={sim.sensorFaults.S4 === 'OFFLINE' ? '#64748b' : '#10b981'}
          />
        </mesh>
        {/* Growing Bubble Halo */}
        <group ref={s4HaloRef} position={[0, -0.15, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const a = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.34, (i % 3) * 0.14 - 0.1, Math.sin(a) * 0.34]}>
                <sphereGeometry args={[0.065, 8, 8]} />
                <meshBasicMaterial color="#6ee7b7" transparent opacity={0.85} />
              </mesh>
            );
          })}
        </group>
        <NodeChrome
          id="S4"
          valueText={`${s4Val.toFixed(1)} mg/L`}
          offline={sim.sensorFaults.S4 === 'OFFLINE'}
          drifting={sim.sensorFaults.S4 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S4,
            sim.DO < eff.closeDO,
            sim.DO < eff.minDO
          )}
        />
      </group>

      {/* ═══ S5: Temperature Sensor (Color-Changing Tip) ═══ */}
      <group position={NODE_CATALOG.S5.position} {...interactProps('S5')}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 1.65, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.6} />
        </mesh>
        <mesh ref={s5TipRef} position={[0, -0.22, 0]}>
          <sphereGeometry args={[0.14, 12, 12]} />
          <meshStandardMaterial color="#fb923c" emissive="#fb923c" emissiveIntensity={1.4} />
        </mesh>
        <NodeChrome
          id="S5"
          valueText={`${s5Val.toFixed(1)} °C`}
          offline={sim.sensorFaults.S5 === 'OFFLINE'}
          drifting={sim.sensorFaults.S5 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S5,
            sim.temperature > 29.5,
            sim.temperature > 34
          )}
        />
      </group>

      {/* ═══ S6: pH Sensor (Glowing Glass Bulb) ═══ */}
      <group position={NODE_CATALOG.S6.position} {...interactProps('S6')}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 1.7, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} />
        </mesh>
        <mesh ref={s6BulbRef} position={[0, -0.24, 0]}>
          <sphereGeometry args={[0.15, 12, 12]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.5} />
        </mesh>
        <NodeChrome
          id="S6"
          valueText={`${s6Val.toFixed(2)} pH`}
          offline={sim.sensorFaults.S6 === 'OFFLINE'}
          drifting={sim.sensorFaults.S6 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S6,
            sim.pH < thresholds.phMin + 0.3 || sim.pH > thresholds.phMax - 0.3,
            sim.pH < thresholds.phMin || sim.pH > thresholds.phMax
          )}
        />
      </group>

      {/* ═══ S7: Turbidity Sensor (Optical Light Beam) ═══ */}
      <group position={NODE_CATALOG.S7.position} {...interactProps('S7')}>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 1.7, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.5} />
        </mesh>
        {/* U-shaped Optical Fork */}
        <mesh position={[0, -0.18, 0]}>
          <boxGeometry args={[0.38, 0.14, 0.16]} />
          <meshStandardMaterial
            color={sim.sensorFaults.S7 === 'OFFLINE' ? '#64748b' : '#fbbf24'}
          />
        </mesh>
        <mesh ref={s7BeamRef} position={[0, -0.28, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 0.34, 8]} />
          <meshBasicMaterial color="#fef08a" transparent opacity={0.9} />
        </mesh>
        <NodeChrome
          id="S7"
          valueText={`${s7Val.toFixed(0)} NTU`}
          offline={sim.sensorFaults.S7 === 'OFFLINE'}
          drifting={sim.sensorFaults.S7 === 'DRIFT'}
          status={statusColor(
            sim.sensorFaults.S7,
            sim.turbidity > thresholds.turbidityMax * 0.7,
            sim.turbidity > thresholds.turbidityMax
          )}
        />
      </group>

      {/* ═══ Optional S8: Gate Position Feedback Sensor ═══ */}
      {thresholds.showOptionalSensors && (
        <group position={NODE_CATALOG.S8.position} {...interactProps('S8')}>
          {/* Vertical Encoder Rail */}
          <mesh castShadow>
            <boxGeometry args={[0.12, 1.9, 0.12]} />
            <meshStandardMaterial color="#475569" metalness={0.7} />
          </mesh>
          {/* Sliding Potentiometer Block */}
          <mesh ref={s8SliderRef} position={[0, -0.8, 0.08]}>
            <boxGeometry args={[0.24, 0.24, 0.2]} />
            <meshStandardMaterial
              color={sim.sensorFaults.S8 === 'OFFLINE' ? '#64748b' : '#818cf8'}
              emissive="#4f46e5"
              emissiveIntensity={0.6}
            />
          </mesh>
          <NodeChrome
            id="S8"
            valueText={`${s8Val.toFixed(0)} %`}
            offline={sim.sensorFaults.S8 === 'OFFLINE'}
            drifting={sim.sensorFaults.S8 === 'DRIFT'}
            status={statusColor(sim.sensorFaults.S8, false, false)}
          />
        </group>
      )}

      {/* ═══ Optional S9: Flood / Rain Warning Tipping-Bucket Sensor ═══ */}
      {thresholds.showOptionalSensors && (
        <group position={NODE_CATALOG.S9.position} {...interactProps('S9')}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 0.9, 8]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.6} />
          </mesh>
          {/* Funnel Collector */}
          <mesh position={[0, 0.98, 0]} castShadow>
            <cylinderGeometry args={[0.34, 0.14, 0.35, 12]} />
            <meshStandardMaterial
              color={sim.sensorFaults.S9 === 'OFFLINE' ? '#64748b' : '#0ea5e9'}
            />
          </mesh>
          {/* Animated Tipping Bucket */}
          <group ref={s9BucketRef} position={[0, 0.72, 0.22]}>
            <mesh>
              <boxGeometry args={[0.34, 0.12, 0.16]} />
              <meshStandardMaterial color="#38bdf8" />
            </mesh>
          </group>
          <NodeChrome
            id="S9"
            valueText={`${s9Val.toFixed(0)} mm/h`}
            offline={sim.sensorFaults.S9 === 'OFFLINE'}
            drifting={sim.sensorFaults.S9 === 'DRIFT'}
            status={statusColor(
              sim.sensorFaults.S9,
              sim.rainRateMmH > thresholds.floodRainMmH * 0.65,
              sim.rainRateMmH >= thresholds.floodRainMmH
            )}
          />
        </group>
      )}

      {/* ═══ HW-ESP32: ESP32 Controller Enclosure ═══ */}
      <group position={NODE_CATALOG['HW-ESP32'].position} {...interactProps('HW-ESP32')}>
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[0.92, 0.72, 0.72]} />
          <meshStandardMaterial color="#1e293b" metalness={0.5} roughness={0.35} />
        </mesh>
        <mesh ref={espLedRef} position={[0.48, 0.56, 0.16]}>
          <sphereGeometry args={[0.08, 10, 10]} />
          <meshStandardMaterial color="#2dd4bf" emissive="#2dd4bf" emissiveIntensity={2} />
        </mesh>
        <NodeChrome
          id="HW-ESP32"
          valueText={anyFault ? 'FAULT WATCH' : '2 Hz Polling'}
          status={!sim.commLink || anyFault ? 'red' : 'green'}
          ringRadius={0.85}
        />
      </group>

      {/* ═══ HW-LORA: LoRa/GSM Module & Tower ═══ */}
      <group position={NODE_CATALOG['HW-LORA'].position} {...interactProps('HW-LORA')}>
        <mesh position={[0, 1.8, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.15, 3.6, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.7} />
        </mesh>
        <mesh position={[0, 3.3, 0]}>
          <boxGeometry args={[0.85, 0.08, 0.08]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} />
        </mesh>
        <mesh position={[0, 3.7, 0]}>
          <sphereGeometry args={[0.16, 10, 10]} />
          <meshStandardMaterial
            color={sim.commLink ? '#38bdf8' : '#ef4444'}
            emissive={sim.commLink ? '#38bdf8' : '#ef4444'}
            emissiveIntensity={2}
          />
        </mesh>
        <mesh ref={loraRing1Ref} position={[0, 3.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.45, 0.025, 8, 24]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.6} />
        </mesh>
        <mesh ref={loraRing2Ref} position={[0, 3.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.45, 0.025, 8, 24]} />
          <meshBasicMaterial color="#2dd4bf" transparent opacity={0.6} />
        </mesh>
        <NodeChrome
          id="HW-LORA"
          valueText={sim.commLink ? '-64 dBm' : 'LINK LOST'}
          offline={!sim.commLink}
          status={sim.commLink ? 'green' : 'grey'}
          ringRadius={0.7}
        />
      </group>

      {/* ═══ HW-RELAY: Motor Driver + Relay ═══ */}
      <group position={NODE_CATALOG['HW-RELAY'].position} {...interactProps('HW-RELAY')}>
        <mesh position={[0, 0.25, 0]} castShadow>
          <boxGeometry args={[0.62, 0.45, 0.5]} />
          <meshStandardMaterial color="#334155" metalness={0.5} />
        </mesh>
        {/* Clicking Relay Switch Lever */}
        <group ref={relayArmRef} position={[0, 0.5, 0]}>
          <mesh position={[0, 0.16, 0]}>
            <boxGeometry args={[0.08, 0.34, 0.1]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.6} />
          </mesh>
        </group>
        <mesh ref={relayLedRef} position={[0.33, 0.35, 0]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
        </mesh>
        <NodeChrome
          id="HW-RELAY"
          valueText={sim.relayActive ? `ACTIVE (${sim.relayClicks})` : 'IDLE'}
          status={sim.mode === 'FAIL_SAFE' ? 'red' : sim.relayActive ? 'amber' : 'green'}
        />
      </group>

      {/* ═══ HW-SOLAR: Tilting Solar Panel ═══ */}
      <group position={NODE_CATALOG['HW-SOLAR'].position} {...interactProps('HW-SOLAR')}>
        <mesh position={[0, 0.85, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 1.7, 8]} />
          <meshStandardMaterial color="#94a3b8" metalness={0.7} />
        </mesh>
        <mesh ref={solarPanelRef} position={[0, 1.72, 0]} rotation={[0.45, 0.25, 0]} castShadow>
          <boxGeometry args={[1.6, 0.07, 1.05]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.55} roughness={0.2} />
        </mesh>
        <NodeChrome
          id="HW-SOLAR"
          valueText={`${sim.solarInput.toFixed(1)} W`}
          status={isNight || sim.solarInput < 3 ? 'amber' : 'green'}
          ringRadius={0.85}
        />
      </group>

      {/* ═══ HW-BATTERY: Battery Backup with 3D Charge Bar ═══ */}
      <group position={NODE_CATALOG['HW-BATTERY'].position} {...interactProps('HW-BATTERY')}>
        <mesh position={[0, 0.42, 0]} castShadow>
          <boxGeometry args={[0.68, 0.84, 0.56]} />
          <meshStandardMaterial color="#1e293b" metalness={0.4} />
        </mesh>
        {/* Glowing Vertical Charge Level Bar */}
        <mesh ref={batteryBarRef} position={[0.36, 0.43, 0]}>
          <boxGeometry args={[0.08, 0.7, 0.28]} />
          <meshStandardMaterial color="#22c55e" emissive="#22c55e" emissiveIntensity={1.2} />
        </mesh>
        <NodeChrome
          id="HW-BATTERY"
          valueText={`${sim.batteryLevel.toFixed(0)} %`}
          status={
            sim.batteryLevel < 25 ? 'red' : sim.batteryLevel < 45 ? 'amber' : 'green'
          }
        />
      </group>

      {/* ═══ HW-CLOUD: Cloud Server + Decision Engine ═══ */}
      <group position={NODE_CATALOG['HW-CLOUD'].position} {...interactProps('HW-CLOUD')}>
        <mesh>
          <sphereGeometry args={[0.68, 14, 14]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.65}
            transparent
            opacity={0.85}
          />
        </mesh>
        <mesh position={[-0.6, -0.15, 0]}>
          <sphereGeometry args={[0.48, 12, 12]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.65}
            transparent
            opacity={0.85}
          />
        </mesh>
        <mesh position={[0.62, -0.12, 0]}>
          <sphereGeometry args={[0.5, 12, 12]} />
          <meshStandardMaterial
            color="#38bdf8"
            emissive="#0284c7"
            emissiveIntensity={0.65}
            transparent
            opacity={0.85}
          />
        </mesh>
        <NodeChrome
          id="HW-CLOUD"
          valueText={sim.mode}
          status={
            sim.mode === 'FAIL_SAFE'
              ? 'red'
              : sim.gateOpening > 0
              ? 'amber'
              : 'green'
          }
          ringRadius={1.0}
        />
      </group>
    </group>
  );
}
