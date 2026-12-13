/**
 * Bar vertex shader — instanced.
 *
 * The instanceMatrix holds only x/z placement (the grid), so all vertical
 * motion happens here: a 1.8s easeOutCubic rise with a per-instance delay,
 * the +2.0 growth on the tallest 20%, and the Security lock to 4.0 units.
 */
export const barVertex = /* glsl */ `
attribute float aHeight;
attribute float aTop;
attribute float aDelay;
attribute float aHighlight;
attribute float aSeed;

uniform float uTime;
uniform float uGrowth;
uniform float uSecurity;

varying vec2 vUv;
varying float vHeightFrac;
varying float vHighlight;
varying float vViewDepth;
varying vec3 vWorld;
varying float vSeed;
varying float vTop;

void main() {
  vUv = uv;
  vSeed = aSeed;
  vTop = aTop;

  // 1.8s rise, easeOutCubic, launched by aDelay (50ms buckets).
  float t = clamp((uTime - aDelay) / 1.8, 0.0, 1.0);
  float rise = 1.0 - pow(1.0 - t, 3.0);

  float h = aHeight * rise;

  // Growth Metrics: tallest 20% gain 2.0 units.
  h += aTop * 2.0 * uGrowth;

  // Security & Trust: every bar locks to the ceiling.
  h = mix(h, 4.0, uSecurity);

  vec3 p = position;
  p.y *= h / 0.8;                    // geometry base sits at y = 0
  p.xz *= 1.0 + 0.2 * aHighlight;    // insight-hover pop (1.2x footprint)

  vec4 local = instanceMatrix * vec4(p, 1.0);
  vec4 mv = modelViewMatrix * local;

  vWorld = local.xyz;
  vViewDepth = -mv.z;
  vHeightFrac = clamp(h / 4.0, 0.0, 1.0);
  vHighlight = aHighlight;

  gl_Position = projectionMatrix * mv;
}
`;
