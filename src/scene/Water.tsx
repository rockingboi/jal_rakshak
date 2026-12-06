import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSimStore } from '../store/useSimStore';

const WATER_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uWaveAmp;
  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorldPos;
  varying vec3 vNormalApprox;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float t = uTime * uSpeed;

    // Multi-octave directional swells + cross-ripples
    float w1 = sin(pos.x * 1.45 - t * 2.6 + pos.y * 0.85) * uWaveAmp;
    float w2 = cos(pos.x * 2.95 - t * 3.9 - pos.y * 1.65) * (uWaveAmp * 0.45);
    float w3 = sin(pos.y * 4.2 + pos.x * 0.65 - t * 2.1) * (uWaveAmp * 0.28);
    float h = w1 + w2 + w3;
    pos.z += h;
    vWave = h;

    float dx = cos(pos.x * 1.45 - t * 2.6 + pos.y * 0.85) * 1.45 * uWaveAmp
             - sin(pos.x * 2.95 - t * 3.9 - pos.y * 1.65) * 2.95 * uWaveAmp * 0.45;
    float dy = cos(pos.y * 4.2 + pos.x * 0.65 - t * 2.1) * 4.2 * uWaveAmp * 0.28;
    vec3 localNormal = normalize(vec3(-dx, -dy, 1.0));
    vNormalApprox = normalize(normalMatrix * localNormal);

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSpeed;
  uniform float uTurbulence;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uSkyColor;
  uniform vec3 uSunDir;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorldPos;
  varying vec3 vNormalApprox;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.07;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float t = uTime * uSpeed;

    // Depth-like bank-to-thalweg shading
    float centerFactor = sin(vUv.y * 3.14159);
    vec3 baseWater = mix(uShallowColor, uDeepColor, clamp(pow(centerFactor, 0.78) * 1.12, 0.0, 1.0));

    // Capillary micro-ripple normal perturbation in fragment space for crisp sun sparkles
    vec2 flowUv1 = vec2(vWorldPos.x * 1.35 - t * 0.9, vWorldPos.z * 1.75 + t * 0.25);
    vec2 flowUv2 = vec2(vWorldPos.x * 2.6 - t * 1.45, vWorldPos.z * 2.3 - t * 0.35);
    float r1 = fbm(flowUv1);
    float r2 = fbm(flowUv2);
    vec3 microPerturb = vec3((r1 - 0.5) * 0.36 + (r2 - 0.5) * 0.24, 0.0, (r2 - 0.5) * 0.38);

    // Subtle shallow caustic shimmer near riverbanks
    float causticBand = (1.0 - smoothstep(0.18, 0.72, centerFactor)) * smoothstep(0.55, 0.88, r1 * 0.55 + r2 * 0.45);
    baseWater += vec3(0.08, 0.2, 0.22) * causticBand * 0.55;

    // Flowing surface foam & hydraulic jump whitewater at dam stilling basin
    float n1 = noise(vec2(vUv.x * 22.0 - t * 2.1, vUv.y * 10.0));
    float n2 = noise(vec2(vUv.x * 42.0 - t * 3.3, vUv.y * 18.0));
    float streak = smoothstep(0.6, 0.91, n1 * 0.58 + n2 * 0.42);
    float spillwayZone = (1.0 - smoothstep(0.0, 0.23, vUv.x)) * uTurbulence;
    float shoreFoam = (1.0 - smoothstep(0.0, 0.085, min(vUv.y, 1.0 - vUv.y))) * 0.26;
    float foam = clamp(
      streak * (0.1 + uTurbulence * 0.38) + spillwayZone * (0.48 + n2 * 0.52) + shoreFoam,
      0.0,
      0.94
    );

    // Fresnel sky reflection + multi-lobe sun specular glints
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vec3(vNormalApprox.x * 0.38, 1.0, vNormalApprox.y * 0.38) + microPerturb);
    float fresnel = pow(1.0 - max(dot(viewDir, N), 0.0), 3.4);
    vec3 reflDir = reflect(-normalize(uSunDir), N);
    float specSharp = pow(max(dot(viewDir, reflDir), 0.0), 96.0);
    float specBroad = pow(max(dot(viewDir, reflDir), 0.0), 18.0);

    vec3 col = mix(baseWater, uSkyColor, clamp(fresnel * 0.58, 0.05, 0.65));
    col += vec3(1.0, 0.96, 0.86) * (specSharp * 0.85 + specBroad * 0.16);
    col = mix(col, vec3(0.94, 0.98, 1.0), foam * 0.8);

    float edgeAlpha = mix(uOpacity * 0.84, uOpacity, smoothstep(0.0, 0.14, centerFactor));
    gl_FragColor = vec4(col, clamp(edgeAlpha + foam * 0.14, 0.0, 0.97));
  }
`;

export function Water() {
  const reservoirMeshRef = useRef<THREE.Mesh>(null);
  const riverMeshRef = useRef<THREE.Mesh>(null);

  const reservoirMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WATER_VERTEX,
        fragmentShader: WATER_FRAGMENT,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: 0.32 },
          uWaveAmp: { value: 0.032 },
          uTurbulence: { value: 0.04 },
          uShallowColor: { value: new THREE.Color('#0ea5b7') },
          uDeepColor: { value: new THREE.Color('#07364d') },
          uSkyColor: { value: new THREE.Color('#8cd9ff') },
          uSunDir: { value: new THREE.Vector3(0.6, 0.78, 0.5) },
          uOpacity: { value: 0.88 },
        },
      }),
    []
  );

  const riverMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WATER_VERTEX,
        fragmentShader: WATER_FRAGMENT,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uSpeed: { value: 1.2 },
          uWaveAmp: { value: 0.045 },
          uTurbulence: { value: 0.15 },
          uShallowColor: { value: new THREE.Color('#14b8a6') },
          uDeepColor: { value: new THREE.Color('#084359') },
          uSkyColor: { value: new THREE.Color('#8cd9ff') },
          uSunDir: { value: new THREE.Vector3(0.6, 0.78, 0.5) },
          uOpacity: { value: 0.86 },
        },
      }),
    []
  );

  const clearShallow = useMemo(() => new THREE.Color('#14b8a6'), []);
  const clearDeep = useMemo(() => new THREE.Color('#084359'), []);
  const muddyShallow = useMemo(() => new THREE.Color('#8f6834'), []);
  const muddyDeep = useMemo(() => new THREE.Color('#5a3e1d'), []);
  const acidTint = useMemo(() => new THREE.Color('#65a30d'), []);
  const daySky = useMemo(() => new THREE.Color('#93dcff'), []);
  const nightSky = useMemo(() => new THREE.Color('#183052'), []);

  useFrame((_, delta) => {
    const { sim, isNight } = useSimStore.getState();

    const targetResY = -0.35 + (sim.reservoirLevel / 100) * 3.1;
    if (reservoirMeshRef.current) {
      reservoirMeshRef.current.position.y = THREE.MathUtils.lerp(
        reservoirMeshRef.current.position.y,
        targetResY,
        Math.min(1, delta * 4)
      );
    }
    reservoirMat.uniforms.uTime.value += delta;
    reservoirMat.uniforms.uSkyColor.value.copy(isNight ? nightSky : daySky);
    reservoirMat.uniforms.uSunDir.value.set(isNight ? -0.45 : 0.6, 0.78, isNight ? -0.4 : 0.5);

    const targetRiverY = THREE.MathUtils.clamp(-0.76 + sim.downstreamLevel * 0.56, -0.7, 1.55);
    if (riverMeshRef.current) {
      riverMeshRef.current.position.y = THREE.MathUtils.lerp(
        riverMeshRef.current.position.y,
        targetRiverY,
        Math.min(1, delta * 5)
      );
    }

    const speedNorm = THREE.MathUtils.clamp(0.35 + sim.flowRate / 20.0, 0.25, 4.4);
    const gateFrac = THREE.MathUtils.clamp(sim.gateOpening / 100, 0, 1);
    riverMat.uniforms.uTime.value += delta;
    riverMat.uniforms.uSpeed.value = speedNorm;
    riverMat.uniforms.uWaveAmp.value = THREE.MathUtils.clamp(
      0.02 + sim.flowRate * 0.0014,
      0.015,
      0.13
    );
    riverMat.uniforms.uTurbulence.value = THREE.MathUtils.clamp(
      0.08 + gateFrac * 0.92 + (sim.floodStatus ? 0.4 : 0),
      0.05,
      1.25
    );
    riverMat.uniforms.uSkyColor.value.copy(isNight ? nightSky : daySky);
    riverMat.uniforms.uSunDir.value.set(isNight ? -0.45 : 0.6, 0.78, isNight ? -0.4 : 0.5);

    const turbFactor = THREE.MathUtils.clamp((sim.turbidity - 10) / 65, 0, 1);
    const shallow = clearShallow.clone().lerp(muddyShallow, turbFactor);
    const deep = clearDeep.clone().lerp(muddyDeep, turbFactor);

    if (sim.pH < 6.5 || sim.pH > 8.5) {
      shallow.lerp(acidTint, 0.25);
    }

    riverMat.uniforms.uShallowColor.value.copy(shallow);
    riverMat.uniforms.uDeepColor.value.copy(deep);
  });

  return (
    <group name="water-bodies">
      {/* Upstream Reservoir Surface */}
      <mesh
        ref={reservoirMeshRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-9.5, 1.88, 0]}
        material={reservoirMat}
      >
        <planeGeometry args={[17.2, 13.0, 48, 32]} />
      </mesh>

      {/* Downstream River Surface */}
      <mesh
        ref={riverMeshRef}
        rotation={[-Math.PI / 2, 0, -0.015]}
        position={[10.5, 0.16, 0]}
        material={riverMat}
      >
        <planeGeometry args={[19.2, 6.4, 64, 24]} />
      </mesh>
    </group>
  );
}
