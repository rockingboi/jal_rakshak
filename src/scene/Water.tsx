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

    // Multi-octave flowing river ripples
    float w1 = sin(pos.x * 1.6 - t * 2.8 + pos.y * 0.9) * uWaveAmp;
    float w2 = cos(pos.x * 3.1 - t * 4.1 - pos.y * 1.7) * (uWaveAmp * 0.45);
    float w3 = sin(pos.y * 4.5 + pos.x * 0.7 - t * 2.2) * (uWaveAmp * 0.28);
    float h = w1 + w2 + w3;
    pos.z += h;
    vWave = h;

    // Approximate perturbed surface normal for specular glints
    float dx = cos(pos.x * 1.6 - t * 2.8 + pos.y * 0.9) * 1.6 * uWaveAmp
             - sin(pos.x * 3.1 - t * 4.1 - pos.y * 1.7) * 3.1 * uWaveAmp * 0.45;
    float dy = cos(pos.y * 4.5 + pos.x * 0.7 - t * 2.2) * 4.5 * uWaveAmp * 0.28;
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

  void main() {
    float t = uTime * uSpeed;

    // Edge-to-center depth gradient (darker deep channel, lighter shallows)
    float centerFactor = sin(vUv.y * 3.14159);
    vec3 baseWater = mix(uShallowColor, uDeepColor, clamp(centerFactor * 1.15, 0.0, 1.0));

    // Procedural flowing foam streaks
    float n1 = noise(vec2(vUv.x * 18.0 - t * 1.8, vUv.y * 9.0));
    float n2 = noise(vec2(vUv.x * 34.0 - t * 2.9, vUv.y * 16.0));
    float streak = smoothstep(0.62, 0.92, n1 * 0.6 + n2 * 0.4);

    // Extra churning whitewater near dam spillway apron (left edge vUv.x < 0.16)
    float spillwayZone = (1.0 - smoothstep(0.0, 0.19, vUv.x)) * uTurbulence;
    float shoreFoam = (1.0 - smoothstep(0.0, 0.09, min(vUv.y, 1.0 - vUv.y))) * 0.22;
    float foam = clamp(streak * (0.12 + uTurbulence * 0.35) + spillwayZone * (0.45 + n2 * 0.55) + shoreFoam, 0.0, 0.92);

    // Fresnel sky reflection & sun specular glint
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 N = normalize(vec3(vNormalApprox.x * 0.4, 1.0, vNormalApprox.y * 0.4));
    float fresnel = pow(1.0 - max(dot(viewDir, N), 0.0), 3.0);
    vec3 reflDir = reflect(-normalize(uSunDir), N);
    float spec = pow(max(dot(viewDir, reflDir), 0.0), 42.0);

    vec3 col = mix(baseWater, uSkyColor, fresnel * 0.42);
    col += vec3(1.0, 0.97, 0.9) * spec * 0.55;
    col = mix(col, vec3(0.92, 0.97, 1.0), foam * 0.78);

    gl_FragColor = vec4(col, clamp(uOpacity + foam * 0.12, 0.0, 0.96));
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
          uSpeed: { value: 0.35 },
          uWaveAmp: { value: 0.035 },
          uTurbulence: { value: 0.05 },
          uShallowColor: { value: new THREE.Color('#0ea5b7') },
          uDeepColor: { value: new THREE.Color('#09415c') },
          uSkyColor: { value: new THREE.Color('#7dd3fc') },
          uSunDir: { value: new THREE.Vector3(0.6, 0.8, 0.5) },
          uOpacity: { value: 0.86 },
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
          uDeepColor: { value: new THREE.Color('#0b5369') },
          uSkyColor: { value: new THREE.Color('#7dd3fc') },
          uSunDir: { value: new THREE.Vector3(0.6, 0.8, 0.5) },
          uOpacity: { value: 0.85 },
        },
      }),
    []
  );

  const clearShallow = useMemo(() => new THREE.Color('#14b8a6'), []);
  const clearDeep = useMemo(() => new THREE.Color('#0a4d66'), []);
  const muddyShallow = useMemo(() => new THREE.Color('#8f6834'), []);
  const muddyDeep = useMemo(() => new THREE.Color('#5a3e1d'), []);
  const acidTint = useMemo(() => new THREE.Color('#65a30d'), []);
  const daySky = useMemo(() => new THREE.Color('#8ad8ff'), []);
  const nightSky = useMemo(() => new THREE.Color('#1e3a5f'), []);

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
        <planeGeometry args={[17.2, 13.0, 40, 28]} />
      </mesh>

      {/* Downstream River Surface */}
      <mesh
        ref={riverMeshRef}
        rotation={[-Math.PI / 2, 0, -0.015]}
        position={[10.5, 0.16, 0]}
        material={riverMat}
      >
        <planeGeometry args={[19.2, 6.4, 56, 20]} />
      </mesh>
    </group>
  );
}
