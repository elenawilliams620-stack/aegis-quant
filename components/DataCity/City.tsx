"use client";
/* eslint-disable react-hooks/immutability --
 * three.js is imperative: the frame loop writes shader uniforms, instance
 * attributes and camera transforms in place every frame. Those writes are the
 * intended use of useMemo-built GPU objects, not render-time state. */

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useCityData } from "@/hooks/useCityData";
import { isHighlightLive, signals } from "@/lib/citySignals";
import { barFragment } from "./shaders/barFragment";
import { barVertex } from "./shaders/barVertex";
import { backdropFragment, backdropVertex } from "./shaders/backdrop";
import { tubeFragment, tubeVertex } from "./shaders/tube";

type CityProps = {
  count: number;
  mobile: boolean;
  reduced: boolean;
};

const UP = new THREE.Vector3(0, 1, 0);
const TARGET = new THREE.Vector3(0, 2.2, 0);
const OFFSET = new THREE.Vector3(0, 12.6, 29);
const NDC = new THREE.Vector2();

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** easeInOutQuad */
const inOutQuad = (k: number) =>
  k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

/** easeOutCirc */
const outCirc = (k: number) => Math.sqrt(Math.max(0, 1 - Math.pow(1 - k, 2)));

export function City({ count, mobile, reduced }: CityProps) {
  const data = useCityData(count);
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const lineRefs = useRef<(THREE.Mesh | null)[]>([]);

  const { camera, raycaster, invalidate } = useThree();

  /** Per-instance attribute buffers. */
  const buffers = useMemo(() => {
    const n = data.bars.length;
    const height = new Float32Array(n);
    const top = new Float32Array(n);
    const delay = new Float32Array(n);
    const seed = new Float32Array(n);
    const highlight = new Float32Array(n);
    const highlightTarget = new Float32Array(n);

    data.bars.forEach((bar, i) => {
      height[i] = bar.h;
      top[i] = bar.top ? 1 : 0;
      delay[i] = bar.delay;
      seed[i] = bar.seed;
    });

    return { height, top, delay, seed, highlight, highlightTarget };
  }, [data]);

  const geometry = useMemo(() => {
    const geo = new THREE.BoxGeometry(0.8, 0.8, 1);
    // Shift so the origin is the bar's base: height scaling grows upward.
    geo.translate(0, 0.4, 0);

    geo.setAttribute(
      "aHeight",
      new THREE.InstancedBufferAttribute(buffers.height, 1),
    );
    geo.setAttribute("aTop", new THREE.InstancedBufferAttribute(buffers.top, 1));
    geo.setAttribute(
      "aDelay",
      new THREE.InstancedBufferAttribute(buffers.delay, 1),
    );
    geo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(buffers.seed, 1));
    geo.setAttribute(
      "aHighlight",
      new THREE.InstancedBufferAttribute(buffers.highlight, 1),
    );

    return geo;
  }, [buffers]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: barVertex,
        fragmentShader: barFragment,
        uniforms: {
          uTime: { value: 0 },
          uGrowth: { value: 0 },
          uSecurity: { value: 0 },
          uLow: { value: new THREE.Color("#e0e8f0") },
          uHigh: { value: new THREE.Color("#3a7bff") },
          uHit: { value: new THREE.Color("#00c49f") },
          uEdge: { value: new THREE.Color("#3a7bff") },
          uFogColor: { value: new THREE.Color("#eef4fb") },
          uFogDensity: { value: 0.03 },
          uFogOn: { value: mobile ? 0 : 1 },
        },
      }),
    // mobile only affects uFogOn, which is synced in an effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => {
    material.uniforms.uFogOn.value = mobile ? 0 : 1;
  }, [material, mobile]);

  /** Data lines: TubeGeometry along a straight curve, radius 0.02. */
  const lines = useMemo(
    () =>
      data.connections.map((c) => {
        const curve = new THREE.LineCurve3(
          new THREE.Vector3(c.a[0], c.a[1], c.a[2]),
          new THREE.Vector3(c.b[0], c.b[1], c.b[2]),
        );
        const geo = new THREE.TubeGeometry(curve, 28, 0.035, 6, false);
        const mat = new THREE.ShaderMaterial({
          vertexShader: tubeVertex,
          fragmentShader: tubeFragment,
          uniforms: {
            uColor: { value: new THREE.Color("#00c49f") },
            uProgress: { value: 0 },
          },
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        return { geo, mat };
      }),
    [data],
  );

  // Placement pass: instanceMatrix carries x/z only, height lives in the shader.
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const m = new THREE.Matrix4();
    data.bars.forEach((bar, i) => {
      m.makeTranslation(bar.x, 0, bar.z);
      mesh.setMatrixAt(i, m);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [data]);

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
      lines.forEach((line) => {
        line.geo.dispose();
        line.mat.dispose();
      });
    },
    [geometry, material, lines],
  );

  // Normalised pointer feed for both the cursor tilt and the bar raycast. It
  // lives here rather than in R3F state so no React render happens on move.
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      signals.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
      signals.pointer.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onLeave = () => {
      signals.pointer.x = 0;
      signals.pointer.y = 0;
      signals.hoveredBar = null;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const anim = useRef({
    t: 0,
    growth: 0,
    security: 0,
    secFrom: 0,
    secTo: 0,
    secClock: 1,
    tiltX: 0,
    tiltY: 0,
    lastRay: -1,
  });

  const backdropMat = useRef<THREE.ShaderMaterial>(null);

  useFrame((_, rawDelta) => {
    const s = anim.current;
    if (signals.debug) signals.frame += 1;
    const dt = Math.min(rawDelta, 0.05) * signals.speed;
    s.t += dt;

    // --- scroll-driven growth (lags the pointer/scrub slightly) -----------
    if (reduced) {
      s.growth = signals.growth;
    } else {
      s.growth += (signals.growth - s.growth) * (1 - Math.exp(-6 * dt));
    }

    // --- Security morph: 600ms easeInOutQuad to the 4.0 ceiling -----------
    if (s.secTo !== signals.security) {
      s.secFrom = s.security;
      s.secTo = signals.security;
      s.secClock = reduced ? 1 : 0;
    }
    if (s.secClock < 1) {
      s.secClock = Math.min(1, s.secClock + dt / 0.6);
      s.security = s.secFrom + (s.secTo - s.secFrom) * inOutQuad(s.secClock);
    } else {
      s.security = s.secTo;
    }

    const clock = reduced ? 8 : s.t;

    material.uniforms.uTime.value = clock;
    material.uniforms.uGrowth.value = s.growth;
    material.uniforms.uSecurity.value = s.security;

    if (backdropMat.current) {
      backdropMat.current.uniforms.uTime.value = clock;
    }

    // --- camera: 15° Y orbit synced to growth, slow auto-sway on mobile ---
    const orbit =
      THREE.MathUtils.degToRad(15) * s.growth +
      (mobile && !reduced ? Math.sin(s.t * 0.18) * THREE.MathUtils.degToRad(7) : 0);

    // Narrow viewports need a longer lens distance: the grid is 60 units wide
    // in both cases, so pulling back keeps bars from swallowing the copy.
    TARGET.set(0, 3.2, 0);
    OFFSET.set(0, mobile ? 19.5 : 15.5, mobile ? 64 : 44).applyAxisAngle(UP, orbit);
    camera.position.set(
      TARGET.x + OFFSET.x,
      OFFSET.y,
      TARGET.z + OFFSET.z,
    );
    camera.lookAt(TARGET);

    // --- cursor tilt (+/- 3°, lerp 0.08) ---------------------------------
    const g = groupRef.current;
    if (g) {
      const tx = reduced ? 0 : -signals.pointer.y * 0.052;
      const ty = reduced ? 0 : signals.pointer.x * 0.052;
      s.tiltX += (tx - s.tiltX) * 0.08;
      s.tiltY += (ty - s.tiltY) * 0.08;
      g.rotation.x = s.tiltX;
      g.rotation.y = s.tiltY;
    }

    // --- insight highlight lerp (charts + raycaster hover -> bars) -------
    const live = isHighlightLive();
    const attr = geometry.getAttribute("aHighlight") as THREE.InstancedBufferAttribute;
    const arr = attr.array as Float32Array;
    let dirty = false;
    // ~400ms to settle, per the brief.
    const k = 1 - Math.exp(-12 * dt);
    for (let i = 0; i < arr.length; i += 1) {
      const want =
        (live && signals.highlight.has(i)) || signals.hoveredBar === i ? 1 : 0;
      if (arr[i] !== want) {
        const next = arr[i] + (want - arr[i]) * k;
        arr[i] = Math.abs(next - want) < 0.01 ? want : next;
        dirty = true;
      }
    }
    if (dirty) attr.needsUpdate = true;

    // --- data lines: 800ms easeOutCirc growth ----------------------------
    for (let i = 0; i < lines.length; i += 1) {
      const p = clamp01((s.growth - i * 0.035) / 0.55);
      const eased = outCirc(p);
      lines[i].mat.uniforms.uProgress.value = eased;
      const mesh = lineRefs.current[i];
      if (mesh) mesh.visible = eased > 0.004 && s.security < 0.55;
    }

    // --- raycaster hover on the bars (desktop, motion allowed) -----------
    // Suppressed while a chart owns the highlight so the two channels can't
    // fight over the same instance buffer.
    if (
      !mobile &&
      !reduced &&
      s.t - s.lastRay > 0.14 &&
      meshRef.current &&
      signals.highlight.size === 0
    ) {
      s.lastRay = s.t;
      NDC.set(signals.pointer.x, signals.pointer.y);
      raycaster.setFromCamera(NDC, camera);
      const hit = raycaster.intersectObject(meshRef.current, false)[0];
      signals.hoveredBar = hit && hit.instanceId != null ? hit.instanceId : null;
    }
  });

  // Under reduced motion the canvas is on-demand, so refresh a couple of
  // times per second instead of spinning a 60fps loop for a static image.
  // (Section signals arrive from IntersectionObservers, not only scroll.)
  useEffect(() => {
    if (!reduced) return;
    invalidate();
    const id = window.setInterval(() => invalidate(), 500);
    return () => window.clearInterval(id);
  }, [reduced, invalidate]);

  return (
    <group>
      <group ref={groupRef}>
        <instancedMesh
          ref={meshRef}
          args={[geometry, material, data.bars.length]}
          frustumCulled={false}
        />
        {lines.map((line, i) => (
          <mesh
            key={i}
            ref={(node) => {
              lineRefs.current[i] = node;
            }}
            geometry={line.geo}
            material={line.mat}
            visible={false}
            frustumCulled={false}
          />
        ))}
      </group>

      {!mobile && (
        <mesh position={[0, 6, -42]} frustumCulled={false}>
          <planeGeometry args={[190, 120]} />
          <shaderMaterial
            ref={backdropMat}
            vertexShader={backdropVertex}
            fragmentShader={backdropFragment}
            uniforms={{ uTime: { value: 0 } }}
            transparent
            depthWrite={false}
            depthTest={false}
          />
        </mesh>
      )}
    </group>
  );
}
