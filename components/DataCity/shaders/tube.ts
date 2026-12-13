export const tubeVertex = /* glsl */ `
varying vec2 vUv;
varying float vDepth;

void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`;

/**
 * Draws a tube only up to uProgress along its length, with a bright head.
 * Progress is eased (easeOutCirc) by the caller over 800ms.
 */
export const tubeFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uProgress;

varying vec2 vUv;
varying float vDepth;

void main() {
  if (vUv.x > uProgress) discard;

  float head = smoothstep(uProgress - 0.08, uProgress, vUv.x);
  vec3 col = mix(uColor, vec3(1.0), head * 0.8);

  float fade = 0.30 + 0.70 * smoothstep(0.0, 0.12, vUv.x);
  float depthFade = clamp(1.0 - vDepth / 90.0, 0.25, 1.0);

  gl_FragColor = vec4(col, fade * depthFade);
}
`;
