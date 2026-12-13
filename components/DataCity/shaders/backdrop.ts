import { cnoise } from "./noise";

export const backdropVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/**
 * Soft volumetric haze behind the city: a light field with horizon falloff,
 * breathing via cnoise. Disabled below 768px (mobile) per the brief.
 */
export const backdropFragment = /* glsl */ `
uniform float uTime;
varying vec2 vUv;

${cnoise}

void main() {
  float n = cnoise(vec3(vUv * 3.2, uTime * 0.045));

  // Horizon-weighted light: brightest just above the city base.
  float horizon = smoothstep(0.0, 0.95, vUv.y) * smoothstep(1.0, 0.62, vUv.y * 1.15);
  float column = exp(-pow((vUv.x - 0.5) * 2.4, 2.0));

  float field = column * horizon * (0.72 + 0.28 * (n * 0.5 + 0.5));
  vec3 col = mix(vec3(0.878, 0.910, 0.941), vec3(1.0), field);
  float alpha = field * 0.75;

  gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}
`;
