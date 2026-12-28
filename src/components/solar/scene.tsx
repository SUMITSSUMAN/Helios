import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { Line, OrbitControls, Stars } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { BODIES, PARADE, type BodyDef, type BodyId, type Satellite, type ViewMode } from "./data";
import { labelTexture, type PlanetTextures } from "./textures";

const TAU = Math.PI * 2;

type DaysRef = MutableRefObject<number>;
type FlagRef = MutableRefObject<boolean>;
type SpeedRef = MutableRefObject<number>;
type PosMap = Map<BodyId, THREE.Vector3>;

function noRaycast() {
  return undefined;
}

const SUN_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const SUN_FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorld;
float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
void main() {
  vec2 drift = vec2(uTime * 0.012, uTime * 0.007);
  float n1 = fbm(vUv * vec2(18.0, 9.0) + drift);
  float n2 = fbm(vUv * vec2(42.0, 22.0) - drift * 1.7);
  float g = n1 * 0.6 + n2 * 0.4;
  vec3 col = mix(vec3(0.62, 0.16, 0.02), vec3(1.0, 0.5, 0.08), smoothstep(0.32, 0.74, g));
  col = mix(col, vec3(1.0, 0.96, 0.82), smoothstep(0.66, 0.96, g));
  vec3 n = normalize(vNormalW);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float limb = pow(clamp(dot(n, viewDir), 0.0, 1.0), 0.5);
  col *= mix(0.66, 1.05, limb);
  gl_FragColor = vec4(col, 1.0);
}
`;

const AIR_VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const AIR_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSun;
uniform float uStrength;
varying vec3 vNormalW;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 viewDir = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - clamp(dot(n, viewDir), 0.0, 1.0), 2.35);
  vec3 toSun = normalize(uSun - vWorld);
  float day = clamp(dot(n, toSun) * 0.65 + 0.35, 0.0, 1.0);
  gl_FragColor = vec4(uColor, fres * uStrength * day);
}
`;

function ResponsiveFov() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useEffect(() => {
    const apply = () => {
      camera.fov = window.innerWidth < 720 ? 60 : 48;
      camera.updateProjectionMatrix();
    };
    apply();
    window.addEventListener("resize", apply);
    return () => window.removeEventListener("resize", apply);
  }, [camera]);
  return null;
}

function CameraRig({
  selected,
  view,
  positions,
  controlsRef,
}: {
  selected: BodyId | null;
  view: ViewMode;
  positions: PosMap;
  controlsRef: MutableRefObject<OrbitControlsImpl | null>;
}) {
  const camera = useThree((s) => s.camera);
  const pull = useRef<number | null>(null);
  const place = useRef<THREE.Vector3 | null>(null);
  const placeOrrery = useMemo(() => new THREE.Vector3(76, 51, 95), []);
  const placeScale = useMemo(
    () => new THREE.Vector3(PARADE.span * 0.1, PARADE.span * 0.14, PARADE.span * 0.78),
    [],
  );
  const key = useRef("");
  const prev = useRef(new THREE.Vector3());
  const focus = useRef(new THREE.Vector3());
  const ready = useRef(false);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1);
    const c = controlsRef.current;
    if (!c) return;
    if (!ready.current) {
      ready.current = true;
      prev.current.copy(c.target);
    }

    const nextKey = `${view}:${selected ?? ""}`;
    if (nextKey !== key.current) {
      key.current = nextKey;
      if (!selected && view === "scale") {
        place.current = placeScale;
        pull.current = null;
      } else if (!selected) {
        place.current = placeOrrery;
        pull.current = null;
      } else {
        place.current = null;
        const body = BODIES.find((item) => item.id === selected)!;
        const radius = view === "scale" ? PARADE.places[selected].radius : body.radius;
        const reach = body.rings ? radius * body.rings.outer : radius;
        pull.current = Math.max(reach * (view === "scale" ? 4.6 : 6.2), view === "scale" ? 1.35 : 2.4);
      }
    }

    if (selected) {
      const at = positions.get(selected);
      if (at && (selected === "sun" || at.lengthSq() > 0)) focus.current.copy(at);
    } else if (view === "scale") {
      focus.current.set(PARADE.span * 0.48, 0, 0);
    } else {
      focus.current.set(0, 0, 0);
    }

    const k = 1 - Math.exp(-3.4 * dt);
    c.target.lerp(focus.current, k);

    if (place.current) {
      camera.position.lerp(place.current, k);
      prev.current.copy(c.target);
      if (camera.position.distanceTo(place.current) < 0.35) place.current = null;
      return;
    }

    camera.position.x += c.target.x - prev.current.x;
    camera.position.y += c.target.y - prev.current.y;
    camera.position.z += c.target.z - prev.current.z;
    prev.current.copy(c.target);

    if (pull.current != null) {
      const ox = camera.position.x - c.target.x;
      const oy = camera.position.y - c.target.y;
      const oz = camera.position.z - c.target.z;
      const dist = Math.hypot(ox, oy, oz) || 1;
      const next = dist + (pull.current - dist) * (1 - Math.exp(-2.8 * dt));
      const s = next / dist;
      camera.position.set(c.target.x + ox * s, c.target.y + oy * s, c.target.z + oz * s);
      if (Math.abs(next - pull.current) < 0.2) pull.current = null;
    }
  }, -1);

  return null;
}

function SimClock({
  daysRef,
  speedRef,
  pausedRef,
  onDays,
}: {
  daysRef: DaysRef;
  speedRef: SpeedRef;
  pausedRef: FlagRef;
  onDays: (days: number) => void;
}) {
  const acc = useRef(0);
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1);
    if (!pausedRef.current) daysRef.current += speedRef.current * dt;
    acc.current += dt;
    if (acc.current >= 0.25) {
      acc.current = 0;
      onDays(daysRef.current);
    }
  });
  return null;
}

function OrbitLine({ radius, color, hot }: { radius: number; color: string; hot: boolean }) {
  const points = useMemo(() => {
    const pts: [number, number, number][] = [];
    const n = 220;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      pts.push([Math.cos(a) * radius, 0, Math.sin(a) * radius]);
    }
    return pts;
  }, [radius]);
  return <Line points={points} color={color} transparent opacity={hot ? 0.9 : 0.34} lineWidth={1} />;
}

const _labelPos = new THREE.Vector3();

function Label({
  name,
  radius,
  selected,
  fontEpoch,
}: {
  name: string;
  radius: number;
  selected: boolean;
  fontEpoch: number;
}) {
  const ref = useRef<THREE.Sprite>(null);
  const map = useMemo(() => labelTexture(name, selected, fontEpoch), [name, selected, fontEpoch]);
  useFrame(({ camera }) => {
    const sprite = ref.current;
    const parent = sprite?.parent;
    if (!sprite || !parent) return;
    const dist = camera.position.distanceTo(parent.getWorldPosition(_labelPos));
    const w = THREE.MathUtils.clamp(dist * 0.03, 0.16, 7);
    sprite.scale.set(w * 2.5, w * 0.62, 1);
    sprite.position.y = radius + w * 0.42;
  });
  return (
    <sprite ref={ref} renderOrder={3} raycast={noRaycast}>
      <spriteMaterial map={map} transparent depthWrite={false} depthTest toneMapped={false} />
    </sprite>
  );
}

function Atmosphere({
  radius,
  color,
  strength,
  sun,
}: {
  radius: number;
  color: string;
  strength: number;
  sun: THREE.Vector3;
}) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const tint = useMemo(() => new THREE.Color(color), [color]);
  useFrame(() => {
    const uniforms = mat.current?.uniforms;
    if (!uniforms) return;
    uniforms.uSun.value.copy(sun);
  });
  return (
    <mesh raycast={noRaycast}>
      <sphereGeometry args={[radius, 48, 32]} />
      <shaderMaterial
        ref={mat}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        vertexShader={AIR_VERT}
        fragmentShader={AIR_FRAG}
        uniforms={{
          uColor: { value: tint },
          uSun: { value: sun.clone() },
          uStrength: { value: strength },
        }}
      />
    </mesh>
  );
}

function Moon({
  sat,
  daysRef,
  texture,
}: {
  sat: Satellite;
  daysRef: DaysRef;
  texture?: THREE.CanvasTexture;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const ang = sat.phase + (daysRef.current / sat.periodDays) * TAU;
    mesh.position.set(Math.cos(ang) * sat.orbit, 0, Math.sin(ang) * sat.orbit);
    mesh.rotation.y += 0.002;
  });
  return (
    <mesh ref={ref} raycast={noRaycast}>
      <sphereGeometry args={[sat.radius, 28, 20]} />
      {texture ? (
        <meshStandardMaterial map={texture} roughness={0.95} metalness={0} />
      ) : (
        <meshStandardMaterial color={sat.color} roughness={0.92} metalness={0} />
      )}
    </mesh>
  );
}

function Sun({ radius, glow, onSelect }: { radius: number; glow: THREE.Texture; onSelect: () => void }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const gl = useThree((s) => s.gl);
  const showGlow = radius < 8;
  useFrame((_, raw) => {
    if (mat.current) mat.current.uniforms.uTime.value += Math.min(raw, 0.1);
  });
  return (
    <group>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect();
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          gl.domElement.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          gl.domElement.style.cursor = "";
        }}
      >
        <sphereGeometry args={[radius, 72, 48]} />
        <shaderMaterial ref={mat} toneMapped={false} vertexShader={SUN_VERT} fragmentShader={SUN_FRAG} uniforms={{ uTime: { value: 0 } }} />
      </mesh>
      {showGlow ? (
        <>
          <sprite scale={[radius * 4.2, radius * 4.2, 1]} raycast={noRaycast}>
            <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} opacity={0.85} />
          </sprite>
          <sprite scale={[radius * 8, radius * 8, 1]} raycast={noRaycast}>
            <spriteMaterial map={glow} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} opacity={0.28} />
          </sprite>
        </>
      ) : null}
      <pointLight intensity={radius < 8 ? 8 : 2.2} decay={0} color="#fff3d6" distance={0} />
    </group>
  );
}

function Body({
  body,
  view,
  textures,
  daysRef,
  pausedRef,
  positions,
  selected,
  showLabels,
  fontEpoch,
  onSelect,
}: {
  body: BodyDef;
  view: ViewMode;
  textures: PlanetTextures;
  daysRef: DaysRef;
  pausedRef: FlagRef;
  positions: PosMap;
  selected: boolean;
  showLabels: boolean;
  fontEpoch: number;
  onSelect: (id: BodyId) => void;
}) {
  const pivot = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const clouds = useRef<THREE.Group>(null);
  const gl = useThree((s) => s.gl);
  const radius = view === "scale" ? PARADE.places[body.id].radius : body.radius;
  const map = surfaceMap(textures, body.id);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.1);
    const node = pivot.current;
    if (!node) return;
    if (view === "scale") {
      node.position.set(PARADE.places[body.id].x, 0, 0);
    } else if (body.orbit === 0) {
      node.position.set(0, 0, 0);
    } else {
      const ang = body.phase + (daysRef.current / body.periodDays) * TAU;
      node.position.set(Math.cos(ang) * body.orbit, 0, Math.sin(ang) * body.orbit);
    }
    node.updateMatrixWorld(true);
    node.getWorldPosition(positions.get(body.id)!);
    if (!pausedRef.current) {
      if (spin.current) spin.current.rotation.y += dt * body.spin;
      if (clouds.current) clouds.current.rotation.y += dt * (body.spin * 1.15 + 0.02);
    }
  });

  const ringMap = body.id === "saturn" ? textures.saturnRings : body.id === "uranus" ? textures.uranusRings : null;

  return (
    <group rotation={view === "orrery" ? [body.orbitIncl, 0, 0] : [0, 0, 0]}>
      {view === "orrery" && body.orbit > 0 ? <OrbitLine radius={body.orbit} color={body.color} hot={selected} /> : null}
      <group ref={pivot}>
        <group rotation={[0, 0, body.axialTilt]}>
          {body.id === "sun" ? (
            <Sun radius={radius} glow={textures.glow} onSelect={() => onSelect(body.id)} />
          ) : (
            <group ref={spin}>
              <mesh
                onClick={(event) => {
                  event.stopPropagation();
                  onSelect(body.id);
                }}
                onPointerOver={(event) => {
                  event.stopPropagation();
                  gl.domElement.style.cursor = "pointer";
                }}
                onPointerOut={() => {
                  gl.domElement.style.cursor = "";
                }}
              >
                <sphereGeometry args={[radius, 64, 48]} />
                <meshStandardMaterial map={map} roughness={body.roughness} metalness={0.02} />
              </mesh>
            </group>
          )}
          {body.clouds ? (
            <group ref={clouds}>
              <mesh raycast={noRaycast}>
                <sphereGeometry args={[radius * 1.02, 56, 40]} />
                <meshStandardMaterial
                  map={textures.clouds}
                  transparent
                  depthWrite={false}
                  roughness={0.7}
                  metalness={0}
                />
              </mesh>
            </group>
          ) : null}
          {body.rings && ringMap ? (
            <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
              <ringGeometry args={[radius * body.rings.inner, radius * body.rings.outer, 160]} />
              <meshBasicMaterial map={ringMap} transparent side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
            </mesh>
          ) : null}
          {body.atmosphere ? (
            <Atmosphere
              radius={radius * 1.08}
              color={body.atmosphere}
              strength={body.atmosphereStrength ?? 0.5}
              sun={positions.get("sun")!}
            />
          ) : null}
        </group>
        {selected ? (
          <mesh rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
            <torusGeometry args={[radius * 1.55, Math.max(radius * 0.018, 0.01), 10, 80]} />
            <meshBasicMaterial color={body.color} transparent opacity={0.8} toneMapped={false} />
          </mesh>
        ) : null}
        {view === "orrery"
          ? body.satellites?.map((sat) => (
              <Moon key={sat.name} sat={sat} daysRef={daysRef} texture={sat.textured ? textures.moon : undefined} />
            ))
          : null}
        {showLabels ? (
          <Label name={body.name} radius={radius} selected={selected} fontEpoch={fontEpoch} />
        ) : null}
      </group>
    </group>
  );
}

function Belt({
  inner,
  outer,
  count,
  ySpread,
  seed,
  color,
  daysRef,
}: {
  inner: number;
  outer: number;
  count: number;
  ySpread: number;
  seed: number;
  color: string;
  daysRef: DaysRef;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const geom = useMemo(() => new THREE.DodecahedronGeometry(1, 0), []);
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0.04 }),
    [color],
  );
  const rocks = useMemo(() => {
    let s = seed >>> 0;
    const rand = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    return Array.from({ length: count }, () => ({
      base: rand() * TAU,
      period: 700 + rand() * 1600,
      radius: inner + rand() * (outer - inner),
      y: (rand() - 0.5) * ySpread,
      tilt: rand() * Math.PI,
      spin: rand() * TAU,
      scale: 0.035 + rand() * 0.1,
    }));
  }, [count, inner, outer, seed, ySpread]);

  useEffect(() => {
    return () => {
      geom.dispose();
      material.dispose();
    };
  }, [geom, material]);

  useFrame(() => {
    const inst = mesh.current;
    if (!inst) return;
    const days = daysRef.current;
    for (let i = 0; i < rocks.length; i++) {
      const rock = rocks[i]!;
      const ang = rock.base + (days / rock.period) * TAU;
      dummy.position.set(Math.cos(ang) * rock.radius, rock.y, Math.sin(ang) * rock.radius);
      dummy.rotation.set(rock.tilt, ang * 2, rock.spin + ang);
      dummy.scale.setScalar(rock.scale);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geom, material, count]} frustumCulled={false} />;
}

function SceneContents({
  view,
  selected,
  showLabels,
  textures,
  daysRef,
  speedRef,
  pausedRef,
  reduce,
  onSelect,
  onDays,
}: {
  view: ViewMode;
  selected: BodyId | null;
  showLabels: boolean;
  textures: PlanetTextures;
  daysRef: DaysRef;
  speedRef: SpeedRef;
  pausedRef: FlagRef;
  reduce: boolean;
  onSelect: (id: BodyId | null) => void;
  onDays: (days: number) => void;
}) {
  const positions = useMemo(() => {
    const map: PosMap = new Map();
    for (const body of BODIES) map.set(body.id, new THREE.Vector3());
    return map;
  }, []);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const [fontEpoch, setFontEpoch] = useState(0);
  useEffect(() => {
    let live = true;
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (live) setFontEpoch(1);
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <color attach="background" args={[SPACE_COLOR]} />
      <ambientLight intensity={0.2} color="#c5d0e4" />
      <hemisphereLight args={["#d5e2f4", "#2a2118", 0.28]} />
      <Stars radius={520} depth={140} count={1600} factor={3.4} saturation={0} fade speed={reduce ? 0 : 0.25} />
      <SimClock daysRef={daysRef} speedRef={speedRef} pausedRef={pausedRef} onDays={onDays} />
      <CameraRig selected={selected} view={view} positions={positions} controlsRef={controlsRef} />
      <ResponsiveFov />
      {view === "orrery" ? (
        <>
          <Belt inner={20.4} outer={24.8} count={460} ySpread={1.15} seed={4} color="#8d8478" daysRef={daysRef} />
          <Belt inner={66} outer={74} count={180} ySpread={2.4} seed={12} color="#6a645c" daysRef={daysRef} />
        </>
      ) : null}
      {BODIES.map((body) => (
        <Body
          key={body.id}
          body={body}
          view={view}
          textures={textures}
          daysRef={daysRef}
          pausedRef={pausedRef}
          positions={positions}
          selected={selected === body.id}
          showLabels={showLabels}
          fontEpoch={fontEpoch}
          onSelect={(id) => onSelect(id)}
        />
      ))}
      <OrbitControls
        ref={controlsRef}
        enableDamping
        dampingFactor={0.08}
        enablePan={false}
        minDistance={0.35}
        maxDistance={view === "scale" ? 520 : 280}
        maxPolarAngle={Math.PI * 0.94}
        minPolarAngle={0.06}
        rotateSpeed={0.72}
        zoomSpeed={0.85}
        autoRotate={view === "orrery" && !selected && !reduce}
        autoRotateSpeed={0.38}
      />
    </>
  );
}

const SPACE_COLOR = "#07080d";

function surfaceMap(textures: PlanetTextures, id: BodyId) {
  if (id === "sun") return null;
  return textures[id];
}

export function SolarScene(props: {
  view: ViewMode;
  selected: BodyId | null;
  showLabels: boolean;
  textures: PlanetTextures;
  daysRef: DaysRef;
  speedRef: SpeedRef;
  pausedRef: FlagRef;
  reduce: boolean;
  onSelect: (id: BodyId | null) => void;
  onDays: (days: number) => void;
}) {
  return (
    <Canvas
      camera={{ position: [76, 51, 95], fov: 48, near: 0.02, far: 4000 }}
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      onPointerMissed={() => props.onSelect(null)}
    >
      <SceneContents {...props} />
    </Canvas>
  );
}
