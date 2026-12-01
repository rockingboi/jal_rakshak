import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

/**
 * Computes continuous valley height (Y) at world (x, z) so that:
 * - Upstream (x < -1.2) carves a wide reservoir basin (floor y ~ -1.35)
 * - Downstream (x > 1.2) carves a gentle river channel (floor y ~ -0.95)
 * - Side slopes rise organically into rolling hills (up to y ~ +6.5)
 * - Anchor points (S9 at [3.6, 5.6], HW-LORA at [-1.7, -7.2]) sit cleanly on ground
 */
function getValleyHeight(x: number, z: number): number {
  const absZ = Math.abs(z);

  // Channel half-width: wide lake upstream, narrower river downstream
  const channelWidth = x < -0.5 ? 6.4 : 2.95 + Math.sin(x * 0.22) * 0.25;
  const bankWidth = x < -0.5 ? 3.2 : 2.6;

  // Smooth bank rise from riverbed (0) to valley terrace (1)
  const distFromChannel = Math.max(0, absZ - channelWidth);
  const bankT = THREE.MathUtils.smoothstep(distFromChannel, 0, bankWidth);

  // Base riverbed depth slopes gently downstream
  const bedY = x < -0.5 ? -1.35 : -0.88 - Math.max(0, x - 1.2) * 0.016;
  const terraceY = x < -0.5 ? 2.85 : 1.15;

  let y = THREE.MathUtils.lerp(bedY, terraceY, bankT);

  // Rolling mountain ridges beyond the riverbanks (|z| > 7)
  if (absZ > 6.8) {
    const ridgeDist = absZ - 6.8;
    const ridge =
      Math.pow(ridgeDist * 0.28, 1.35) *
      (1.1 +
        0.45 * Math.sin(x * 0.18 + z * 0.22) +
        0.3 * Math.cos(x * 0.34 - z * 0.15));
    y += Math.min(7.2, ridge);
  }

  // Upstream back-basin enclosure ridge (x < -17.5)
  if (x < -17.2) {
    const backT = THREE.MathUtils.smoothstep(-x - 17.2, 0, 4.5);
    y = Math.max(y, THREE.MathUtils.lerp(bedY, 4.6, backT));
  }

  // Subtle organic micro-undulation on land (keep riverbed smooth)
  if (bankT > 0.25) {
    y += (Math.sin(x * 0.65) * Math.cos(z * 0.55)) * 0.18 * bankT;
  }

  return y;
}

function createCrackedBedTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#685742';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1400; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 512;
    const py = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(155, 130, 102, 0.26)' : 'rgba(38, 30, 22, 0.28)';
    ctx.beginPath();
    ctx.arc(px, py, 1.2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(22, 16, 11, 0.72)';
  ctx.lineWidth = 2.0;
  const grid = 7;
  const step = 512 / grid;
  const pts: Array<[number, number]> = [];
  for (let gx = 0; gx <= grid; gx++) {
    for (let gy = 0; gy <= grid; gy++) {
      pts.push([
        gx * step + Math.sin(gx * 31 + gy * 17) * step * 0.28,
        gy * step + Math.cos(gx * 19 + gy * 43) * step * 0.28,
      ]);
    }
  }
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const idx = gx * (grid + 1) + gy;
      const p = pts[idx];
      const pR = pts[(gx + 1) * (grid + 1) + gy];
      const pD = pts[gx * (grid + 1) + gy + 1];
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(pR[0], pR[1]);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(pD[0], pD[1]);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 6);
  return tex;
}

const TREE_SPOTS: Array<[number, number, number, number]> = [
  [-14.5, -9.2, 1.15, 0.3],
  [-11.2, -10.5, 1.35, 1.2],
  [-7.5, -9.6, 1.0, 2.1],
  [-4.4, -10.2, 1.25, 0.8],
  [4.8, -7.8, 1.15, 1.7],
  [8.4, -8.5, 1.3, 0.5],
  [12.2, -7.5, 1.05, 2.4],
  [16.0, -8.8, 1.25, 1.1],
  [-15.0, 9.4, 1.2, 1.9],
  [-9.5, 10.2, 1.4, 0.4],
  [-4.8, 9.2, 1.05, 2.6],
  [6.2, 7.8, 1.15, 1.4],
  [10.5, 8.9, 1.35, 0.9],
  [15.2, 7.6, 1.1, 2.2],
  [18.2, 9.5, 1.25, 0.7],
];

const SHORE_BOULDERS: Array<[number, number, number, number]> = [
  [3.5, 2.85, 0.46, 0.3],
  [5.4, -2.75, 0.52, 1.1],
  [7.8, 2.9, 0.42, 2.0],
  [10.4, -2.8, 0.58, 0.8],
  [13.5, 2.75, 0.48, 1.7],
  [16.1, -2.7, 0.62, 2.5],
  [-5.8, 6.2, 0.55, 0.6],
  [-10.8, -6.1, 0.68, 1.5],
  [-14.2, 5.9, 0.58, 2.3],
];

export function Terrain() {
  const scenario = useSimStore((s) => s.sim.scenario);
  const downstreamLevel = useSimStore((s) => s.sim.downstreamLevel);

  const crackedTex = useMemo(() => createCrackedBedTexture(), []);
  const isDry =
    scenario === 'DROUGHT' || scenario === 'RESERVOIR_LOW' || downstreamLevel < 0.95;

  // Sculpted continuous valley geometry with vertex colors
  const valleyGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(46, 32, 110, 80);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    const bedCol = new THREE.Color(isDry ? '#8c7456' : '#3e443b');
    const shoreCol = new THREE.Color(isDry ? '#786246' : '#4f5d47');
    const grassCol = new THREE.Color(isDry ? '#5e5b3a' : '#265336');
    const ridgeCol = new THREE.Color(isDry ? '#544a3a' : '#2f4538');

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getValleyHeight(x, z);
      pos.setY(i, y);

      if (y < -0.35) {
        col.copy(bedCol);
      } else if (y < 0.85) {
        const t = THREE.MathUtils.clamp((y + 0.35) / 1.2, 0, 1);
        col.copy(bedCol).lerp(shoreCol, t);
      } else if (y < 3.4) {
        const t = THREE.MathUtils.clamp((y - 0.85) / 2.55, 0, 1);
        col.copy(shoreCol).lerp(grassCol, t);
      } else {
        const t = THREE.MathUtils.clamp((y - 3.4) / 3.8, 0, 1);
        col.copy(grassCol).lerp(ridgeCol, t);
      }

      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [isDry]);

  useEffect(() => {
    return () => {
      valleyGeo.dispose();
    };
  }, [valleyGeo]);

  return (
    <group name="terrain">
      {/* Continuous Sculpted Valley Mesh */}
      <mesh geometry={valleyGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={crackedTex}
          roughness={0.94}
          metalness={0.04}
        />
      </mesh>

      {/* Multi-Tiered Riverbank Trees */}
      {TREE_SPOTS.map(([x, z, scale, rot], idx) => {
        const y = getValleyHeight(x, z) - 0.1;
        return (
          <group key={idx} position={[x, y, z]} rotation={[0, rot, 0]} scale={scale}>
            <mesh position={[0, 0.45, 0]} castShadow>
              <cylinderGeometry args={[0.1, 0.16, 0.9, 7]} />
              <meshStandardMaterial color="#4b3525" roughness={0.92} />
            </mesh>
            <mesh position={[0, 1.2, 0]} castShadow>
              <coneGeometry args={[0.78, 1.35, 7]} />
              <meshStandardMaterial
                color={isDry ? '#576138' : '#1b5737'}
                roughness={0.86}
              />
            </mesh>
            <mesh position={[0, 1.85, 0]} castShadow>
              <coneGeometry args={[0.58, 1.15, 7]} />
              <meshStandardMaterial
                color={isDry ? '#666f42' : '#226b44'}
                roughness={0.86}
              />
            </mesh>
            <mesh position={[0, 2.38, 0]} castShadow>
              <coneGeometry args={[0.36, 0.85, 7]} />
              <meshStandardMaterial
                color={isDry ? '#727b4b' : '#2a7d50'}
                roughness={0.86}
              />
            </mesh>
          </group>
        );
      })}

      {/* Natural Shoreline Boulders */}
      {SHORE_BOULDERS.map(([x, z, s, rot], idx) => {
        const y = getValleyHeight(x, z) + s * 0.15;
        return (
          <mesh
            key={idx}
            position={[x, y, z]}
            rotation={[rot * 0.5, rot, rot * 0.3]}
            scale={[s * 1.2, s * 0.78, s]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#646d75" roughness={0.88} metalness={0.06} />
          </mesh>
        );
      })}
    </group>
  );
}
