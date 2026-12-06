import { useMemo } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

interface ConcreteMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Generates weathered cast-concrete diffuse + bump textures with formwork seams,
 * tie-rod holes, aggregate grain, and subtle damp seepage streaks.
 */
function createConcreteTextures(): ConcreteMaps {
  const diff = document.createElement('canvas');
  diff.width = 512;
  diff.height = 512;
  const ctx = diff.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = 512;
  bump.height = 512;
  const bCtx = bump.getContext('2d')!;

  ctx.fillStyle = '#858e99';
  ctx.fillRect(0, 0, 512, 512);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 512, 512);

  // Fine mineral aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = Math.abs((Math.sin(i * 19.31) * 43758.54) % 1) * 512;
    const y = Math.abs((Math.sin(i * 91.17) * 43758.54) % 1) * 512;
    const size = 1 + (i % 3);
    const light = i % 2 === 0;
    ctx.fillStyle = light ? 'rgba(241,245,249,0.07)' : 'rgba(15,23,42,0.09)';
    ctx.fillRect(x, y, size, size);
    bCtx.fillStyle = light ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)';
    bCtx.fillRect(x, y, size, size);
  }

  // Vertical water weathering / damp streaks
  for (let i = 0; i < 42; i++) {
    const sx = ((i * 37.7) % 512);
    const sy = ((i * 13.3) % 240);
    const h = 110 + ((i * 29) % 180);
    const grad = ctx.createLinearGradient(sx, sy, sx, sy + h);
    grad.addColorStop(0, 'rgba(30, 41, 59, 0.16)');
    grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, sy, 4 + (i % 5), h);
  }

  // Formwork panel joints & tie-rod cone holes
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.34)';
  ctx.lineWidth = 2;
  bCtx.strokeStyle = 'rgba(20, 20, 20, 0.7)';
  bCtx.lineWidth = 2;
  for (let y = 64; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(512, y);
    bCtx.stroke();
  }
  for (let x = 128; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, 512);
    bCtx.stroke();

    for (let y = 32; y < 512; y += 64) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.beginPath();
      ctx.arc(x - 64, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      bCtx.fillStyle = '#181818';
      bCtx.beginPath();
      bCtx.arc(x - 64, y, 3.0, 0, Math.PI * 2);
      bCtx.fill();
    }
  }

  const map = new THREE.CanvasTexture(diff);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 2);

  return { map, bumpMap };
}

export function Dam() {
  const isNight = useSimStore((s) => s.isNight);
  const { map: concreteTex, bumpMap: concreteBump } = useMemo(() => createConcreteTextures(), []);

  return (
    <group name="dam-structure">
      {/* Left Dam Wing */}
      <mesh position={[0, 1.05, -5.45]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 5.2, 7.1]} />
        <meshStandardMaterial
          map={concreteTex}
          bumpMap={concreteBump}
          bumpScale={0.04}
          color="#838d9a"
          roughness={0.86}
          metalness={0.05}
        />
      </mesh>

      {/* Right Dam Wing */}
      <mesh position={[0, 1.05, 5.45]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 5.2, 7.1]} />
        <meshStandardMaterial
          map={concreteTex}
          bumpMap={concreteBump}
          bumpScale={0.04}
          color="#838d9a"
          roughness={0.86}
          metalness={0.05}
        />
      </mesh>

      {/* Wing Dam Crest Coping Trim */}
      {[-5.45, 5.45].map((zPos, idx) => (
        <mesh key={idx} position={[0, 3.68, zPos]} castShadow receiveShadow>
          <boxGeometry args={[2.7, 0.18, 7.15]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.75} metalness={0.08} />
        </mesh>
      ))}

      {/* Sloped Downstream Structural Buttresses */}
      {[-6.2, -3.5, 3.5, 6.2].map((zPos, i) => (
        <mesh key={i} position={[1.38, 0.55, zPos]} rotation={[0, 0, -0.32]} castShadow receiveShadow>
          <boxGeometry args={[1.15, 4.35, 0.72]} />
          <meshStandardMaterial
            map={concreteTex}
            bumpMap={concreteBump}
            bumpScale={0.035}
            color="#6f7885"
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Central Spillway Sill & Ogee Crest */}
      <mesh position={[0, -0.98, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.6, 1.08, 3.85]} />
        <meshStandardMaterial
          map={concreteTex}
          bumpMap={concreteBump}
          bumpScale={0.03}
          color="#55606e"
          roughness={0.88}
        />
      </mesh>

      {/* Upstream Steel Intake Trash Rack Screen */}
      <group position={[-1.36, 0.55, 0]}>
        {[-1.4, -1.0, -0.6, -0.2, 0.2, 0.6, 1.0, 1.4].map((zBar, idx) => (
          <mesh key={idx} position={[0, 0, zBar]} castShadow>
            <boxGeometry args={[0.06, 2.5, 0.05]} />
            <meshStandardMaterial color="#334155" metalness={0.72} roughness={0.35} />
          </mesh>
        ))}
        {[-0.8, 0.2, 1.2].map((yBar, idx) => (
          <mesh key={idx} position={[0, yBar, 0]}>
            <boxGeometry args={[0.07, 0.06, 3.3]} />
            <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.4} />
          </mesh>
        ))}
      </group>

      {/* Stepped Spillway Chute into Stilling Basin */}
      {[0, 1, 2].map((step) => (
        <mesh
          key={step}
          position={[1.35 + step * 0.55, -0.58 - step * 0.14, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.6, 0.35, 3.8]} />
          <meshStandardMaterial
            map={concreteTex}
            bumpMap={concreteBump}
            bumpScale={0.03}
            color="#4b5563"
            roughness={0.9}
          />
        </mesh>
      ))}

      {/* Downstream Concrete Stilling Basin Apron + Retaining Training Walls */}
      <mesh position={[2.8, -0.84, 0]} receiveShadow>
        <boxGeometry args={[3.2, 0.35, 4.6]} />
        <meshStandardMaterial
          map={concreteTex}
          bumpMap={concreteBump}
          bumpScale={0.03}
          color="#475569"
          roughness={0.92}
        />
      </mesh>
      {[-2.18, 2.18].map((zWall, idx) => (
        <mesh key={idx} position={[2.8, -0.35, zWall]} castShadow receiveShadow>
          <boxGeometry args={[3.15, 0.95, 0.32]} />
          <meshStandardMaterial
            map={concreteTex}
            bumpMap={concreteBump}
            bumpScale={0.03}
            color="#64748b"
            roughness={0.86}
          />
        </mesh>
      ))}

      {/* Concrete Energy-Dissipating Baffle Blocks in Stilling Basin */}
      {[-1.2, -0.4, 0.4, 1.2].map((zBlock, idx) => (
        <mesh key={idx} position={[3.35, -0.55, zBlock]} castShadow receiveShadow>
          <boxGeometry args={[0.38, 0.42, 0.36]} />
          <meshStandardMaterial color="#3f4a59" roughness={0.9} />
        </mesh>
      ))}

      {/* Overhead Dam Bridge Deck */}
      <mesh position={[0, 3.18, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.85, 16.6]} />
        <meshStandardMaterial
          map={concreteTex}
          bumpMap={concreteBump}
          bumpScale={0.035}
          color="#9aa4b2"
          roughness={0.78}
          metalness={0.1}
        />
      </mesh>

      {/* Bridge Roadway Asphalt Strip + Centerline Markings */}
      <mesh position={[0, 3.61, 0]} receiveShadow>
        <boxGeometry args={[1.95, 0.03, 16.4]} />
        <meshStandardMaterial color="#334155" roughness={0.92} />
      </mesh>
      {[-6.5, -4.0, -1.5, 1.5, 4.0, 6.5].map((zDash, idx) => (
        <mesh key={idx} position={[0, 3.63, zDash]}>
          <boxGeometry args={[0.07, 0.01, 1.1]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.6} />
        </mesh>
      ))}

      {/* Steel Bridge Guardrails + Posts */}
      {[-1.25, 1.25].map((xRail, rIdx) => (
        <group key={rIdx}>
          <mesh position={[xRail, 3.92, 0]} castShadow>
            <boxGeometry args={[0.08, 0.08, 16.4]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.32} />
          </mesh>
          <mesh position={[xRail, 3.74, 0]} castShadow>
            <boxGeometry args={[0.05, 0.05, 16.4]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.35} />
          </mesh>
          {[-7.5, -5, -2.5, 2.5, 5, 7.5].map((zPost, pIdx) => (
            <mesh key={pIdx} position={[xRail, 3.74, zPost]} castShadow>
              <boxGeometry args={[0.08, 0.42, 0.08]} />
              <meshStandardMaterial color="#334155" metalness={0.65} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Dam Walkway Lamps (glow warmly at night) */}
      {[-6.5, 3.4, 6.5].map((zLamp, idx) => (
        <group key={idx} position={[1.15, 3.6, zLamp]}>
          <mesh position={[0, 0.65, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, 1.3, 8]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[-0.1, 1.28, 0]} rotation={[0, 0, 0.35]}>
            <boxGeometry args={[0.26, 0.05, 0.06]} />
            <meshStandardMaterial color="#334155" metalness={0.75} />
          </mesh>
          <mesh position={[-0.2, 1.22, 0]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshStandardMaterial
              color="#fef08a"
              emissive="#fbbf24"
              emissiveIntensity={isNight ? 2.6 : 0.2}
            />
          </mesh>
          {isNight && (
            <pointLight position={[-0.25, 1.15, 0]} intensity={1.35} distance={9} color="#fde68a" />
          )}
        </group>
      ))}

      {/* Gate Guide Piers with Hazard Stripe Trim */}
      {[-1.95, 1.95].map((zPier, idx) => (
        <group key={idx} position={[0, 1.3, zPier]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[2.75, 4.5, 0.46]} />
            <meshStandardMaterial
              map={concreteTex}
              bumpMap={concreteBump}
              bumpScale={0.03}
              color="#475569"
              roughness={0.76}
              metalness={0.16}
            />
          </mesh>
          {/* Steel Guide Slot Flange */}
          <mesh position={[0, 0, zPier < 0 ? 0.25 : -0.25]}>
            <boxGeometry args={[0.26, 4.2, 0.06]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.28} />
          </mesh>
          {/* Safety Warning Strip */}
          <mesh position={[1.39, 0.8, 0]}>
            <boxGeometry args={[0.03, 0.55, 0.36]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.45} />
          </mesh>
        </group>
      ))}

      {/* Reservoir Safety Buoy Line with Rope Cable */}
      <mesh position={[-3.2, 1.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 9.6, 6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.6} />
      </mesh>
      {[-3.8, -1.9, 0, 1.9, 3.8].map((zB, i) => (
        <mesh key={i} position={[-3.2, 1.85, zB]} castShadow>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#f97316' : '#f8fafc'}
            roughness={0.35}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  );
}
