import { useEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Theme } from "../../lib/hooks";

/**
 * Hero scene: a "neural sphere". Nodes sit on a jittered Fibonacci sphere, linked to their
 * nearest neighbours; signal pulses travel along the links. The sphere tilts toward the
 * pointer, nodes near the pointer light up and push away, and a click/tap sends a shockwave.
 */

interface SceneProps {
  theme: Theme;
  mobile: boolean;
  reducedMotion: boolean;
  active: boolean;
  eventSource: RefObject<HTMLElement | null>;
}

const PALETTES = {
  dark: { a: "#3DA9FF", b: "#8B5CF6", c: "#E0F2FF", core: "#8B5CF6" },
  light: { a: "#1D6FD0", b: "#6D28D9", c: "#0B0D12", core: "#6D28D9" },
};

/* ------------------------------------------------------------------ shaders */

const commonVert = /* glsl */ `
  uniform float uTime;
  uniform vec2 uMouse;
  uniform float uAspect;
  uniform vec2 uClickPos;
  uniform float uClick;
  varying float vGlow;
  varying float vRing;
  varying float vDepth;

  vec4 interact(vec3 p) {
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * mv;
    vec2 ndc = clip.xy / clip.w;
    vec2 asp = vec2(uAspect, 1.0);
    float d = distance(ndc * asp, uMouse * asp);
    vGlow = smoothstep(0.42, 0.0, d);
    // push nodes away from the pointer (view space)
    vec2 dir = normalize((ndc - uMouse) * asp + 1e-5);
    mv.xy += dir * vGlow * 0.28;
    // click shockwave ring
    float dc = distance(ndc * asp, uClickPos * asp);
    float ringR = uClick * 1.6;
    vRing = smoothstep(0.16, 0.0, abs(dc - ringR)) * (1.0 - clamp(uClick / 1.3, 0.0, 1.0));
    mv.xy += normalize((ndc - uClickPos) * asp + 1e-5) * vRing * 0.18;
    vDepth = clamp(1.3 - (-mv.z - 4.6) / 5.5, 0.2, 1.0);
    return mv;
  }
`;

const nodeVert = /* glsl */ `
  ${commonVert}
  uniform float uPixelRatio;
  uniform float uSize;
  attribute float aSeed;
  attribute float aScale;
  varying float vMix;
  varying float vTwinkle;
  void main() {
    vec4 mv = interact(position);
    gl_Position = projectionMatrix * mv;
    vTwinkle = 0.65 + 0.35 * sin(uTime * 1.7 + aSeed * 6.2831);
    vMix = clamp(position.y * 0.25 + 0.5 + sin(aSeed * 12.0) * 0.15, 0.0, 1.0);
    gl_PointSize = uSize * aScale * uPixelRatio * (1.0 + vGlow * 1.4 + vRing * 2.2) / -mv.z;
  }
`;

const nodeFrag = /* glsl */ `
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uOpacity;
  varying float vGlow;
  varying float vRing;
  varying float vDepth;
  varying float vMix;
  varying float vTwinkle;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float r = length(c);
    if (r > 0.5) discard;
    float core = pow(smoothstep(0.5, 0.0, r), 1.4) + smoothstep(0.16, 0.0, r) * 0.6;
    vec3 col = mix(uColorA, uColorB, vMix);
    col = mix(col, uColorC, max(vGlow, vRing) * 0.75);
    float a = core * vDepth * vTwinkle * (1.0 + vGlow * 0.8 + vRing) * uOpacity;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

const edgeVert = /* glsl */ `
  ${commonVert}
  attribute float aT;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aMix;
  varying float vT;
  varying float vPhase;
  varying float vSpeed;
  varying float vMix;
  void main() {
    vec4 mv = interact(position);
    gl_Position = projectionMatrix * mv;
    vT = aT; vPhase = aPhase; vSpeed = aSpeed; vMix = aMix;
  }
`;

const edgeFrag = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorC;
  uniform float uOpacity;
  uniform float uBase;
  varying float vGlow;
  varying float vRing;
  varying float vDepth;
  varying float vT;
  varying float vPhase;
  varying float vSpeed;
  varying float vMix;
  void main() {
    float isLive = step(0.55, fract(vPhase * 7.31));
    float p = fract(uTime * vSpeed + vPhase);
    float pulse = smoothstep(0.14, 0.0, abs(vT - p)) * isLive;
    vec3 col = mix(uColorA, uColorB, vMix);
    col = mix(col, uColorC, 0.15 + pulse * 0.6 + vGlow * 0.4);
    float a = (uBase + pulse * 0.85 + vGlow * 0.45 + vRing * 0.6) * vDepth * uOpacity;
    gl_FragColor = vec4(col, a);
    #include <colorspace_fragment>
  }
`;

/* --------------------------------------------------------------- geometry */

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function buildNetwork(count: number, radius: number, k: number) {
  const r = rand(42);
  const pts: THREE.Vector3[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i++) {
    const y = 1 - (i / (count - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    const jitter = radius * (0.9 + r() * 0.2);
    pts.push(new THREE.Vector3(Math.cos(th) * rad * jitter, y * jitter, Math.sin(th) * rad * jitter));
  }
  // a few interior "hidden layer" nodes
  const inner = Math.floor(count * 0.18);
  for (let i = 0; i < inner; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(radius * (0.35 + r() * 0.4));
    pts.push(v);
  }

  const nodePos = new Float32Array(pts.length * 3);
  const seeds = new Float32Array(pts.length);
  const scales = new Float32Array(pts.length);
  pts.forEach((p, i) => {
    nodePos.set([p.x, p.y, p.z], i * 3);
    seeds[i] = r();
    scales[i] = i >= count ? 0.7 + r() * 0.4 : 0.8 + r() * 0.9;
  });

  // k-nearest-neighbour edges (deduplicated)
  const seen = new Set<string>();
  const edges: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    const d = pts
      .map((p, j) => [j, p.distanceToSquared(pts[i])] as const)
      .filter(([j]) => j !== i)
      .sort((a, b) => a[1] - b[1])
      .slice(0, k);
    for (const [j] of d) {
      const key = i < j ? `${i}-${j}` : `${j}-${i}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push([i, j]);
      }
    }
  }
  const ePos = new Float32Array(edges.length * 6);
  const eT = new Float32Array(edges.length * 2);
  const ePhase = new Float32Array(edges.length * 2);
  const eSpeed = new Float32Array(edges.length * 2);
  const eMix = new Float32Array(edges.length * 2);
  edges.forEach(([a, b], i) => {
    const pa = pts[a];
    const pb = pts[b];
    ePos.set([pa.x, pa.y, pa.z, pb.x, pb.y, pb.z], i * 6);
    eT.set([0, 1], i * 2);
    const ph = r();
    const sp = 0.25 + r() * 0.5;
    const mx = (pa.y + pb.y) / (4 * radius) + 0.5;
    ePhase.set([ph, ph], i * 2);
    eSpeed.set([sp, sp], i * 2);
    eMix.set([mx, mx], i * 2);
  });

  return { nodePos, seeds, scales, ePos, eT, ePhase, eSpeed, eMix };
}

function buildDust(count: number) {
  const r = rand(7);
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const scales = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(5 + r() * 12);
    pos.set([v.x, v.y, v.z], i * 3);
    seeds[i] = r();
    scales[i] = 0.3 + r() * 0.6;
  }
  return { pos, seeds, scales };
}

function buildRing(count: number, radius: number) {
  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const scales = new Float32Array(count);
  const r = rand(99);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    pos.set([Math.cos(a) * radius, 0, Math.sin(a) * radius], i * 3);
    seeds[i] = r();
    scales[i] = i % 9 === 0 ? 1.1 : 0.32;
  }
  return { pos, seeds, scales };
}

/* ------------------------------------------------------------------ scene */

function Network({ theme, mobile, reducedMotion, eventSource }: Omit<SceneProps, "active">) {
  const group = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const ringA = useRef<THREE.Points>(null);
  const ringB = useRef<THREE.Points>(null);
  const core = useRef<THREE.LineSegments>(null);
  const dust = useRef<THREE.Points>(null);
  const mouse = useRef(new THREE.Vector2(9, 9));
  const mouseTarget = useRef(new THREE.Vector2(9, 9));
  const clickStart = useRef(-10);
  const { size, viewport, gl, camera, invalidate } = useThree();

  const net = useMemo(() => buildNetwork(mobile ? 150 : 300, 2.2, 3), [mobile]);
  const dustData = useMemo(() => buildDust(mobile ? 220 : 520), [mobile]);
  const ringAData = useMemo(() => buildRing(mobile ? 90 : 160, 3.05), [mobile]);
  const ringBData = useMemo(() => buildRing(mobile ? 70 : 120, 3.5), [mobile]);
  const coreGeo = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 1)), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(9, 9) },
      uAspect: { value: 1 },
      uClickPos: { value: new THREE.Vector2(0, 0) },
      uClick: { value: 10 },
      uPixelRatio: { value: 1 },
      uSize: { value: 110 },
      uColorA: { value: new THREE.Color() },
      uColorB: { value: new THREE.Color() },
      uColorC: { value: new THREE.Color() },
      uOpacity: { value: 1 },
      uBase: { value: 0.1 },
    }),
    [],
  );

  const light = theme === "light";
  useEffect(() => {
    const p = PALETTES[theme];
    uniforms.uColorA.value.set(p.a);
    uniforms.uColorB.value.set(p.b);
    uniforms.uColorC.value.set(p.c);
    uniforms.uBase.value = light ? 0.32 : 0.5;
    uniforms.uOpacity.value = light ? 0.72 : 1.55;
    invalidate();
  }, [theme, light, uniforms, invalidate]);

  useEffect(() => {
    uniforms.uPixelRatio.value = gl.getPixelRatio();
    uniforms.uAspect.value = size.width / size.height;
    invalidate();
  }, [gl, size, uniforms, invalidate]);

  // Pointer, touch and click handling on the hero element (canvas sits behind the text)
  useEffect(() => {
    const el = eventSource.current;
    if (!el) return;
    const toNdc = (x: number, y: number) => {
      const rect = gl.domElement.getBoundingClientRect();
      return new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    };
    const onMove = (e: PointerEvent) => {
      mouseTarget.current.copy(toNdc(e.clientX, e.clientY));
      invalidate();
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (t) mouseTarget.current.copy(toNdc(t.clientX, t.clientY));
    };
    const onLeave = () => mouseTarget.current.set(9, 9);
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a,button")) return;
      uniforms.uClickPos.value.copy(toNdc(e.clientX, e.clientY));
      clickStart.current = uniforms.uTime.value;
      invalidate();
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("touchmove", onTouch, { passive: true });
    el.addEventListener("touchend", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("touchmove", onTouch);
      el.removeEventListener("touchend", onLeave);
    };
  }, [eventSource, gl, uniforms, invalidate]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = reducedMotion ? 2.5 : state.clock.elapsedTime;
    uniforms.uTime.value = t;
    uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    uniforms.uClick.value = t - clickStart.current;

    // pointer smoothing (snap when entering)
    if (mouse.current.x > 5 && mouseTarget.current.x < 5) mouse.current.copy(mouseTarget.current);
    mouse.current.lerp(mouseTarget.current, mouseTarget.current.x > 5 ? 1 : 1 - Math.pow(0.001, dt));
    uniforms.uMouse.value.copy(mouse.current);

    const scroll = Math.min(window.scrollY / window.innerHeight, 1.2);
    const wide = size.width >= 1024;

    if (group.current) {
      const targetX = wide ? viewport.width * 0.2 : 0;
      const targetY = (wide ? 0 : viewport.height * 0.2) + scroll * 1.8;
      group.current.position.x = THREE.MathUtils.damp(group.current.position.x, targetX, 4, dt);
      group.current.position.y = THREE.MathUtils.damp(group.current.position.y, targetY, 4, dt);
      const s = (wide ? 1 : Math.min(1, viewport.width / 6.2)) * (1 - scroll * 0.25);
      group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, s, 4, dt));
      if (!reducedMotion) group.current.rotation.y += dt * (0.08 + scroll * 0.5);
    }
    if (tilt.current) {
      const mx = mouse.current.x > 5 ? 0 : mouse.current.x;
      const my = mouse.current.x > 5 ? 0 : mouse.current.y;
      tilt.current.rotation.x = THREE.MathUtils.damp(tilt.current.rotation.x, -my * 0.35, 3, dt);
      tilt.current.rotation.z = THREE.MathUtils.damp(tilt.current.rotation.z, -mx * 0.2, 3, dt);
    }
    if (!reducedMotion) {
      if (ringA.current) ringA.current.rotation.y -= dt * 0.25;
      if (ringB.current) ringB.current.rotation.y += dt * 0.18;
      if (core.current) {
        core.current.rotation.x += dt * 0.2;
        core.current.rotation.y -= dt * 0.3;
      }
      if (dust.current) dust.current.rotation.y += dt * 0.01;
    }
    camera.position.z = THREE.MathUtils.damp(camera.position.z, wide ? 7 : 8.4, 3, dt);
  });

  const blending = light ? THREE.NormalBlending : THREE.AdditiveBlending;
  const nodeMat = (
    <shaderMaterial
      key={`n-${theme}`}
      vertexShader={nodeVert}
      fragmentShader={nodeFrag}
      uniforms={uniforms}
      transparent
      depthWrite={false}
      blending={blending}
    />
  );

  return (
    <>
      <points ref={dust}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustData.pos, 3]} />
          <bufferAttribute attach="attributes-aSeed" args={[dustData.seeds, 1]} />
          <bufferAttribute attach="attributes-aScale" args={[dustData.scales, 1]} />
        </bufferGeometry>
        {nodeMat}
      </points>

      <group ref={group}>
        <group ref={tilt}>
          <lineSegments>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[net.ePos, 3]} />
              <bufferAttribute attach="attributes-aT" args={[net.eT, 1]} />
              <bufferAttribute attach="attributes-aPhase" args={[net.ePhase, 1]} />
              <bufferAttribute attach="attributes-aSpeed" args={[net.eSpeed, 1]} />
              <bufferAttribute attach="attributes-aMix" args={[net.eMix, 1]} />
            </bufferGeometry>
            <shaderMaterial
              key={`e-${theme}`}
              vertexShader={edgeVert}
              fragmentShader={edgeFrag}
              uniforms={uniforms}
              transparent
              depthWrite={false}
              blending={blending}
            />
          </lineSegments>

          <points>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[net.nodePos, 3]} />
              <bufferAttribute attach="attributes-aSeed" args={[net.seeds, 1]} />
              <bufferAttribute attach="attributes-aScale" args={[net.scales, 1]} />
            </bufferGeometry>
            {nodeMat}
          </points>

          <lineSegments ref={core} scale={0.8} geometry={coreGeo}>
            <lineBasicMaterial
              color={PALETTES[theme].core}
              transparent
              opacity={light ? 0.35 : 0.3}
              depthWrite={false}
              blending={blending}
            />
          </lineSegments>

          <points ref={ringA} rotation={[0.35, 0, 0.2]}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[ringAData.pos, 3]} />
              <bufferAttribute attach="attributes-aSeed" args={[ringAData.seeds, 1]} />
              <bufferAttribute attach="attributes-aScale" args={[ringAData.scales, 1]} />
            </bufferGeometry>
            {nodeMat}
          </points>
          <points ref={ringB} rotation={[-0.5, 0, -0.35]}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[ringBData.pos, 3]} />
              <bufferAttribute attach="attributes-aSeed" args={[ringBData.seeds, 1]} />
              <bufferAttribute attach="attributes-aScale" args={[ringBData.scales, 1]} />
            </bufferGeometry>
            {nodeMat}
          </points>
        </group>
      </group>
    </>
  );
}

export default function NeuralScene(props: SceneProps) {
  const { active, reducedMotion, mobile } = props;
  return (
    <Canvas
      camera={{ position: [0, 0, 7], fov: 50, near: 0.1, far: 60 }}
      dpr={mobile ? [1, 1.5] : [1, 1.75]}
      gl={{ antialias: !mobile, alpha: true, powerPreference: "high-performance" }}
      frameloop={!active ? "never" : reducedMotion ? "demand" : "always"}
      style={{ pointerEvents: "none" }}
      aria-hidden
    >
      <Network {...props} />
    </Canvas>
  );
}
