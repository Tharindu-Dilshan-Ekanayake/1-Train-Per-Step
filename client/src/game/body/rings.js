import { BufferAttribute, BufferGeometry, DoubleSide, ShaderMaterial, Vector3, Vector4 } from 'three'

/** How many people can have rings of light at once: you and the closest four. */
export const RINGED = 5
const RINGS = 3
const SIDES = 32

/**
 * The rings of a grown aura: one flat round the feet (second form), another inside it and a
 * great upright one turning round the body (final form). One draw call for everybody; the
 * GPU turns them, the CPU only says who stands where.
 */
export function createRings() {
  const geometry = new BufferGeometry()
  const position = []
  const ring = []
  const index = []
  for (let who = 0; who < RINGED; who += 1) {
    for (let k = 0; k < RINGS; k += 1) {
      const v = position.length / 3
      for (let i = 0; i <= SIDES; i += 1) {
        const a = (i / SIDES) * Math.PI * 2
        for (const side of [-1, 1]) {
          position.push(Math.cos(a), Math.sin(a), side)
          ring.push(who, k, a)
        }
      }
      for (let i = 0; i < SIDES; i += 1) index.push(v + i * 2, v + i * 2 + 1, v + i * 2 + 2, v + i * 2 + 1, v + i * 2 + 3, v + i * 2 + 2)
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('aRing', new BufferAttribute(new Float32Array(ring), 3))
  geometry.setIndex(index)
  geometry.setDrawRange(0, 0)
  return geometry
}
/** Corners to draw for `n` people. */
export const ringCorners = (n) => n * RINGS * SIDES * 6

export const ringMaterial = () =>
  new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      /** Feet and size, by person; and their colour and how many rings they have. */
      uWho: { value: Array.from({ length: RINGED }, () => new Vector4()) },
      uTint: { value: Array.from({ length: RINGED }, () => new Vector3()) },
      uCount: { value: new Array(RINGED).fill(0) },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aRing;
      uniform float uTime;
      uniform vec4 uWho[${RINGED}];
      uniform vec3 uTint[${RINGED}];
      uniform float uCount[${RINGED}];
      varying vec3 vTint;
      varying float vSide;
      varying float vAngle;
      void main() {
        int who = int(aRing.x + 0.5);
        vec4 w = uWho[who];
        vTint = uTint[who];
        vSide = position.z;
        if (aRing.y + 0.5 > uCount[who]) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        vec3 at;
        if (aRing.y < 1.5) {
          float r = (aRing.y < 0.5 ? 1.55 : 1.05) + position.z * 0.07;
          at = vec3(position.x * r, 0.12, position.y * r);
          vAngle = aRing.z * 6.0 + uTime * (aRing.y < 0.5 ? 5.0 : -7.0);
        } else {
          float r = 1.4 + position.z * 0.055;
          float turn = uTime * 1.5;
          at = vec3(position.x * cos(turn) * r, 1.25 + position.y * r, position.x * sin(turn) * r);
          vAngle = aRing.z * 3.0 - uTime * 6.0;
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(w.xyz + at * w.w, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vTint;
      varying float vSide;
      varying float vAngle;
      void main() {
        float across = 1.0 - abs(vSide);
        gl_FragColor = vec4(mix(vTint, vec3(1.0), across * 0.55), min(1.0, across * 1.7) * (0.68 + 0.32 * sin(vAngle)));
      }
    `,
  })
