import { cnoise } from "./noise";

/**
 * Bar fragment shader — light gradient, glowing inset edges, and a
 * depth/noise fog term (fake volumetric: cheap enough for a phone GPU).
 *
 * NOTE ON THE BRIEF'S EDGE TRICK:
 *   step(0.01, 1.0 - distance(vUv.xy, vec2(0.5)))
 * evaluates to a constant 1.0 everywhere: distance() never exceeds 0.708, so
 * 1.0 - d is always >= 0.29 and step() always returns 1. It cannot produce an
 * edge, so the equivalent inset-edge mask below is used instead, wired to the
 * same #3a7bff accent.
 */
export const barFragment = /* glsl */ `
uniform vec3 uLow;
uniform vec3 uHigh;
uniform vec3 uHit;
uniform vec3 uEdge;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uFogOn;
uniform float uTime;

varying vec2 vUv;
varying float vHeightFrac;
varying float vHighlight;
varying float vViewDepth;
varying vec3 vWorld;
varying float vSeed;
varying float vTop;

${cnoise}

void main() {
  // Vertical light gradient: #e0e8f0 -> #3a7bff
  float g = pow(clamp(vHeightFrac, 0.0, 1.0), 0.75);
  vec3 col = mix(uLow, uHigh, g);

  // Inset edge glow
  float d = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  float edge = 1.0 - smoothstep(0.0, 0.055, d);
  col = mix(col, uEdge, edge * 0.85);

  // Insight highlight (#00c49f)
  col = mix(col, uHit, vHighlight * 0.82);

  // Depth fog with a slow noise breath so it reads as volume, not a curve.
  float fog = 1.0 - exp(-uFogDensity * uFogDensity * vViewDepth * vViewDepth);
  float n = cnoise(vec3(vWorld.xz * 0.055, uTime * 0.06));
  fog *= 0.82 + 0.30 * (n * 0.5 + 0.5);
  fog = clamp(fog, 0.0, 1.0) * uFogOn;
  col = mix(col, uFogColor, fog);

  // Slight top lift so neighbouring towers separate.
  col *= 0.94 + 0.12 * smoothstep(0.55, 1.0, vUv.y);

  gl_FragColor = vec4(col, 1.0);
}
`;
