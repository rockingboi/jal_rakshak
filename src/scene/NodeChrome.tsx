import { Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { NODE_CATALOG, SceneNodeId } from '../engine/sensorCatalog';
import { useSimStore } from '../store/useSimStore';

export type NodeVisualStatus = 'green' | 'amber' | 'red' | 'grey';

interface NodeChromeProps {
  id: SceneNodeId;
  valueText: string;
  status: NodeVisualStatus;
  offline?: boolean;
  drifting?: boolean;
  labelOffset?: [number, number, number];
  ringRadius?: number;
}

/**
 * Shared floating 3D label, fault indicator, and pulsing selection / tour spotlight ring.
 */
export function NodeChrome({
  id,
  valueText,
  status,
  offline = false,
  drifting = false,
  labelOffset,
  ringRadius = 0.65,
}: NodeChromeProps) {
  const showLabels = useSimStore((s) => s.showLabels);
  const selectedNodeId = useSimStore((s) => s.selectedNodeId);
  const sensorTour = useSimStore((s) => s.sensorTour);
  const selectNode = useSimStore((s) => s.selectNode);
  const setHoveredNode = useSimStore((s) => s.setHoveredNode);

  const meta = NODE_CATALOG[id];
  const offset = labelOffset ?? meta.labelOffset;

  const isTourRunning =
    sensorTour.active &&
    sensorTour.tourPhase !== 'idle' &&
    sensorTour.tourPhase !== 'complete';
  const isTourFocus = isTourRunning && sensorTour.currentSensorId === id;
  const isTourSpotlightOrCard =
    isTourFocus && (sensorTour.tourPhase === 'spotlight' || sensorTour.tourPhase === 'card');

  const isSelected = selectedNodeId === id || isTourSpotlightOrCard;

  const ringRef = useRef<THREE.Mesh>(null);
  const glowSphereRef = useRef<THREE.Mesh>(null);
  const sparkRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      ringRef.current.visible = isSelected;
      if (isSelected) {
        const s = 1 + Math.sin(t * 5.5) * (isTourSpotlightOrCard ? 0.22 : 0.14);
        ringRef.current.scale.set(s, s, s);
      }
    }
    if (glowSphereRef.current) {
      glowSphereRef.current.visible = isTourSpotlightOrCard;
      if (isTourSpotlightOrCard) {
        const s = 1.15 + Math.sin(t * 4.5) * 0.18;
        glowSphereRef.current.scale.set(s, s, s);
      }
    }
    if (sparkRef.current) {
      sparkRef.current.visible = offline || drifting;
      if (offline || drifting) {
        sparkRef.current.rotation.y = t * 5.0;
        sparkRef.current.position.y = 0.75 + Math.sin(t * 14) * 0.12;
      }
    }
  });

  const dotColor =
    offline || status === 'grey'
      ? 'var(--status-offline)'
      : status === 'red'
        ? 'var(--status-critical)'
        : status === 'amber'
          ? 'var(--status-warning)'
          : 'var(--status-normal)';

  const labelBorderColor = isSelected
    ? 'var(--accent)'
    : offline || status === 'red'
      ? 'var(--status-critical)'
      : drifting || status === 'amber'
        ? 'var(--status-warning)'
        : 'var(--border)';

  // During Tour: only show the spotlighted sensor's label in spotlight/card phases
  const shouldRenderLabel = isTourRunning ? isTourSpotlightOrCard : showLabels;

  return (
    <>
      {/* Pulsing Selection / Tour Spotlight Outline Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <ringGeometry args={[ringRadius, ringRadius + 0.16, 32]} />
        <meshBasicMaterial
          color={isTourSpotlightOrCard ? '#38bdf8' : '#2dd4bf'}
          side={THREE.DoubleSide}
          transparent
          opacity={0.95}
        />
      </mesh>

      {/* Soft Tour Spotlight Aura */}
      <mesh ref={glowSphereRef} position={[0, 0.25, 0]}>
        <sphereGeometry args={[ringRadius * 0.9, 16, 16]} />
        <meshBasicMaterial
          color={offline ? '#ef4444' : meta.color}
          transparent
          opacity={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* Fault Spark / Warning Icon */}
      <group ref={sparkRef} position={[0, 0.75, 0]}>
        <mesh position={[0.18, 0.12, 0]}>
          <octahedronGeometry args={[0.11, 0]} />
          <meshBasicMaterial color={offline ? '#ef4444' : '#f59e0b'} />
        </mesh>
        <mesh position={[-0.18, -0.05, 0.1]}>
          <octahedronGeometry args={[0.09, 0]} />
          <meshBasicMaterial color="#fde047" />
        </mesh>
      </group>

      {/* Always-visible scaled Html label (or sole spotlight label during Sensor Tour) */}
      {shouldRenderLabel && (
        <Html position={offset} center distanceFactor={19} zIndexRange={[20, 0]}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              selectNode(id, true);
            }}
            onMouseEnter={() => setHoveredNode(id)}
            onMouseLeave={() => setHoveredNode(null)}
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: labelBorderColor,
              color: 'var(--text)',
            }}
            className="cursor-pointer select-none rounded-lg border px-2 py-1 text-left shadow-md transition hover:scale-105 whitespace-nowrap"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-semibold" style={{ color: 'var(--text)' }}>
              <span
                className={`h-2 w-2 shrink-0 rounded-full ${status === 'red' ? 'animate-ping' : ''}`}
                style={{ backgroundColor: dotColor }}
              />
              <span
                className="rounded px-1 py-0.2 font-mono text-[9px] font-bold text-slate-950"
                style={{ backgroundColor: offline ? '#94a3b8' : meta.color }}
              >
                {id}
              </span>
              <span className="max-w-[145px] truncate">{meta.shortName}</span>
            </div>
            {!isTourSpotlightOrCard && (
              <div className="mt-0.5 flex items-center justify-between gap-2 font-mono text-[10px] tabular-nums">
                {offline ? (
                  <span className="font-bold" style={{ color: 'var(--status-critical)' }}>
                    OFFLINE / NO DATA
                  </span>
                ) : drifting ? (
                  <span className="font-bold" style={{ color: 'var(--status-warning)' }}>
                    {valueText} (DRIFT)
                  </span>
                ) : (
                  <span className="font-bold" style={{ color: 'var(--text)' }}>
                    {valueText}
                  </span>
                )}
              </div>
            )}
          </button>
        </Html>
      )}
    </>
  );
}
