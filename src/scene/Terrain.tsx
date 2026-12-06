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

  const channelWidth = x < -0.5 ? 6.4 : 2.95 + Math.sin(x * 0.22) * 0.25;
  const bankWidth = x < -0.5 ? 3.2 : 2.6;

  const distFromChannel = Math.max(0, absZ - channelWidth);
  const bankT = THREE.MathUtils.smoothstep(distFromChannel, 0, bankWidth);

  const bedY = x < -0.5 ? -1.35 : -0.88 - Math.max(0, x - 1.2) * 0.016;
  const terraceY = x < -0.5 ? 2.85 : 1.15;

  let y = THREE.MathUtils.lerp(bedY, terraceY, bankT);

  if (absZ > 6.8) {
    const ridgeDist = absZ - 6.8;
    const ridge =
      Math.pow(ridgeDist * 0.28, 1.35) *
      (1.1 +
        0.45 * Math.sin(x * 0.18 + z * 0.22) +
        0.3 * Math.cos(x * 0.34 - z * 0.15));
    y += Math.min(7.2, ridge);
  }

  if (x < -17.2) {
    const backT = THREE.MathUtils.smoothstep(-x - 17.2, 0, 4.5);
    y = Math.max(y, THREE.MathUtils.lerp(bedY, 4.6, backT));
  }

  if (bankT > 0.25) {
    y += Math.sin(x * 0.65) * Math.cos(z * 0.55) * 0.18 * bankT;
  }

  return y;
}

function createTerrainTextures(): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const diff = document.createElement('canvas');
  diff.width = 512;
  diff.height = 512;
  const ctx = diff.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = 512;
  bump.height = 512;
  const bCtx = bump.getContext('2d')!;

  ctx.fillStyle = '#c8cec4';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 8000; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 512;
    const py = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 512;
    const r = 1.0 + (i % 3);
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(20,32,24,0.09)';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = light ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.2)';
    bCtx.beginPath();
    bCtx.arc(px, py, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(diff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(10, 8);

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(10, 8);

  return { map, bumpMap };
}

function createCrackedBedTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6f5c45';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 1600; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 512;
    const py = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(155, 130, 102, 0.28)' : 'rgba(38, 30, 22, 0.3)';
    ctx.beginPath();
    ctx.arc(px, py, 1.2 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(22, 16, 11, 0.78)';
  ctx.lineWidth = 2.2;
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
  tex.repeat.set(7, 2);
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

const SHORE_PEBBLES = Array.from({ length: 48 }, (_, i) => {
  const side = i % 2 === 0 ? 1 : -1;
  const x = 3.2 + (i * 0.34) % 17;
  const z = side * (2.65 + ((i * 0.19) % 0.75));
  const y = getValleyHeight(x, z) + 0.04;
  const s = 0.12 + (i % 4) * 0.05;
  return { x, y, z, s, rot: i * 0.7 };
});

const RIPARIAN_REEDS = Array.from({ length: 34 }, (_, i) => {
  const side = i % 2 === 0 ? 1 : -1;
  const x = 3.5 + (i * 0.48) % 16.5;
  const z = side * (2.95 + ((i * 0.17) % 0.65));
  const y = getValleyHeight(x, z);
  const h = 0.35 + (i % 3) * 0.14;
  return { x, y, z, h, rot: i * 0.9 };
});

const DISTANT_PEAKS: Array<[number, number, number, number, number]> = [
  [-28, 3.8, -14, 10, 7.5],
  [-30, 4.5, 0, 12, 9.0],
  [-27, 4.0, 15, 10, 7.8],
  [-14, 4.2, -23, 11, 7.0],
  [4, 3.6, -24, 12, 6.2],
  [18, 3.8, -23, 10, 6.5],
  [-12, 4.2, 23, 11, 7.2],
  [6, 3.5, 24, 12, 6.0],
];

export function Terrain() {
  const scenario = useSimStore((s) => s.sim.scenario);
  const downstreamLevel = useSimStore((s) => s.sim.downstreamLevel);
  const lowGraphics = useSimStore((s) => s.lowGraphics);

  const { map: terrainTex, bumpMap: terrainBump } = useMemo(() => createTerrainTextures(), []);
  const crackedTex = useMemo(() => createCrackedBedTexture(), []);
  const isDry =
    scenario === 'DROUGHT' || scenario === 'RESERVOIR_LOW' || downstreamLevel < 0.95;

  const valleyGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(46, 32, 130, 90);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const col = new THREE.Color();

    const bedCol = new THREE.Color(isDry ? '#8c7456' : '#353d37');
    const shoreCol = new THREE.Color(isDry ? '#786246' : '#46543f');
    const grassCol = new THREE.Color(isDry ? '#625e3c' : '#265336');
    const ridgeCol = new THREE.Color(isDry ? '#564c3d' : '#32443a');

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
      {/* Continuous Sculpted Valley Mesh with Bump Relief */}
      <mesh geometry={valleyGeo} receiveShadow>
        <meshStandardMaterial
          vertexColors
          map={terrainTex}
          bumpMap={terrainBump}
          bumpScale={0.07}
          roughness={0.93}
          metalness={0.03}
        />
      </mesh>

      {/* Cracked Mud Riverbed Overlay exposed only during Drought / Low Flow */}
      {isDry && (
        <mesh position={[11.8, -0.82, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[20, 5.8]} />
          <meshStandardMaterial
            map={crackedTex}
            bumpMap={crackedTex}
            bumpScale={0.06}
            roughness={0.96}
            transparent
            opacity={0.92}
          />
        </mesh>
      )}

      {/* Distant Mountain Backdrop Silhouettes */}
      {!lowGraphics &&
        DISTANT_PEAKS.map(([x, y, z, r, h], idx) => (
          <mesh key={idx} position={[x, y, z]} rotation={[0, idx * 0.7, 0]}>
            <coneGeometry args={[r, h, 6]} />
            <meshStandardMaterial color="#374b45" roughness={0.95} metalness={0.02} />
          </mesh>
        ))}

      {/* Organic Clustered Riverbank Trees */}
      {TREE_SPOTS.map(([x, z, scale, rot], idx) => {
        const y = getValleyHeight(x, z) - 0.1;
        const primaryGreen = isDry ? '#5b663b' : idx % 2 === 0 ? '#1d5c3a' : '#236943';
        const secondaryGreen = isDry ? '#6b7546' : idx % 2 === 0 ? '#267349' : '#2b7d51';
        return (
          <group key={idx} position={[x, y, z]} rotation={[0, rot, 0]} scale={scale}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.17, 1.1, 7]} />
              <meshStandardMaterial color="#4b3525" roughness={0.94} />
            </mesh>
            <mesh position={[0, 1.35, 0]} scale={[1.05, 0.88, 1.05]} castShadow>
              <dodecahedronGeometry args={[0.72, 1]} />
              <meshStandardMaterial color={primaryGreen} roughness={0.88} />
            </mesh>
            <mesh position={[0.28, 1.75, 0.15]} scale={[0.78, 0.72, 0.78]} castShadow>
              <dodecahedronGeometry args={[0.62, 1]} />
              <meshStandardMaterial color={secondaryGreen} roughness={0.88} />
            </mesh>
            <mesh position={[-0.22, 1.98, -0.12]} scale={[0.72, 0.68, 0.72]} castShadow>
              <dodecahedronGeometry args={[0.56, 1]} />
              <meshStandardMaterial color={secondaryGreen} roughness={0.88} />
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
            scale={[s * 1.25, s * 0.76, s]}
            castShadow
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 1]} />
            <meshStandardMaterial
              map={terrainTex}
              bumpMap={terrainBump}
              bumpScale={0.05}
              color="#636c74"
              roughness={0.88}
              metalness={0.05}
            />
          </mesh>
        );
      })}

      {/* Scattered Shoreline Cobbles */}
      {!lowGraphics &&
        SHORE_PEBBLES.map((p, idx) => (
          <mesh
            key={idx}
            position={[p.x, p.y, p.z]}
            rotation={[p.rot * 0.3, p.rot, 0]}
            scale={[p.s * 1.3, p.s * 0.68, p.s]}
            receiveShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={idx % 2 === 0 ? '#576068' : '#736c63'} roughness={0.85} />
          </mesh>
        ))}

      {/* Riparian Bank Reeds / Grass Tufts */}
      {!lowGraphics &&
        RIPARIAN_REEDS.map((r, idx) => (
          <group key={idx} position={[r.x, r.y, r.z]} rotation={[0, r.rot, 0]}>
            <mesh position={[0, r.h * 0.5, 0]} rotation={[0.12, 0, 0.08]}>
              <coneGeometry args={[0.04, r.h, 4]} />
              <meshStandardMaterial color={isDry ? '#78713f' : '#2f7a47'} roughness={0.9} />
            </mesh>
            <mesh position={[0.06, r.h * 0.42, 0.04]} rotation={[-0.14, 0.5, -0.1]}>
              <coneGeometry args={[0.035, r.h * 0.85, 4]} />
              <meshStandardMaterial color={isDry ? '#827a46' : '#3a8f54'} roughness={0.9} />
            </mesh>
          </group>
        ))}
    </group>
  );
}
