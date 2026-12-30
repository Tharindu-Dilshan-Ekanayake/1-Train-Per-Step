import { Color, MeshBasicMaterial, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking, Vector3, Vector4 } from 'three'

import { getQuality } from '../../store/quality'
import { lightGLSL } from '../materials'

/**
 * Bends and swings a body (avatar.js) in its vertex shader. Limb angles are radians, forward
 * and outward positive; people.js writes them once a frame.
 */
const bodyGLSL = /* glsl */ `
  attribute vec3 aBig;
  attribute vec3 aBigN;
  attribute vec4 aSpot;
  uniform float uBulk;
  // Where the limbs turn: shoulder x, shoulder y, hip x, hip y; elbow, knee, neck, waist.
  uniform vec4 uJoint;
  uniform vec4 uBend;
  // forward, outward, how bent.
  uniform vec3 uArmL;
  uniform vec3 uArmR;
  uniform vec3 uLegL;
  uniform vec3 uLegR;
  // Nod, turn, tilt; and the body from the waist up: lean, twist, tilt.
  uniform vec3 uHead;
  uniform vec3 uLean;

  void swing(inout vec3 p, inout vec3 n, float y, float a) {
    float s = sin(a), c = cos(a);
    p.yz = vec2(y, 0.0) + mat2(c, -s, s, c) * (p.yz - vec2(y, 0.0));
    n.yz = mat2(c, -s, s, c) * n.yz;
  }
  void tilt(inout vec3 p, inout vec3 n, vec2 at, float a) {
    float s = sin(a), c = cos(a);
    p.xy = at + mat2(c, s, -s, c) * (p.xy - at);
    n.xy = mat2(c, s, -s, c) * n.xy;
  }
  void turn(inout vec3 p, inout vec3 n, float a) {
    float s = sin(a), c = cos(a);
    p.xz = mat2(c, -s, s, c) * p.xz;
    n.xz = mat2(c, -s, s, c) * n.xz;
  }

  void bodyShape(inout vec3 p, inout vec3 n) {
    p = mix(p, aBig, uBulk);
    n = normalize(mix(n, aBigN, uBulk));
    float part = floor(aSpot.w + 0.5);
    if (part > 3.5) {
      bool left = part < 4.5;
      vec3 leg = left ? uLegL : uLegR;
      float side = p.x > 0.0 ? 1.0 : -1.0;
      swing(p, n, uBend.y, -leg.z * smoothstep(0.08, -0.08, p.y - uBend.y));
      swing(p, n, uJoint.w, leg.x);
      tilt(p, n, vec2(side * uJoint.z, uJoint.w), side * leg.y);
      return;
    }
    if (part > 1.5) {
      vec3 arm = part < 2.5 ? uArmL : uArmR;
      float side = p.x > 0.0 ? 1.0 : -1.0;
      swing(p, n, uBend.x, arm.z * smoothstep(0.08, -0.08, p.y - uBend.x));
      swing(p, n, uJoint.y, arm.x);
      tilt(p, n, vec2(side * uJoint.x, uJoint.y), side * arm.y);
    } else if (part > 0.5) {
      swing(p, n, uBend.z, -uHead.x);
      tilt(p, n, vec2(0.0, uBend.z), uHead.z);
      turn(p, n, uHead.y);
    }
    // The torso bends at the waist and takes arms and head along.
    float up = part > 0.5 ? 1.0 : smoothstep(0.0, 0.5, aSpot.y);
    turn(p, n, uLean.y * up);
    swing(p, n, uBend.w, -uLean.x * up);
    tilt(p, n, vec2(0.0, uBend.w), uLean.z * up);
  }
`

/** Muscles, drawn on with a little shade where one ends and the next begins. */
const muscleGLSL = /* glsl */ `
  float crease(float d, float w) {
    return 1.0 - smoothstep(0.0, w, abs(d));
  }
  float muscles(vec4 spot, float side) {
    float part = floor(spot.w + 0.5);
    float u = spot.x, t = spot.y;
    float x = abs(u);
    if (part < 0.5) {
      if (spot.z < 0.0) {
        // The back: a spine, and the blades either side of it.
        return max(crease(x, 0.09) * step(0.15, t), crease(t - 0.62 - 0.14 * x, 0.05) * step(0.12, x) * 0.8);
      }
      float chest = crease(t - 0.555 - 0.07 * x * x, 0.045) * step(x, 0.86);
      float split = crease(x, 0.05) * step(0.12, t) * step(t, 0.92);
      float rows = max(crease(t - 0.42, 0.028), max(crease(t - 0.29, 0.028), crease(t - 0.16, 0.028))) * step(x, 0.42);
      float sides = crease(x - 0.44, 0.05) * step(0.08, t) * step(t, 0.5);
      return max(max(chest, split * 0.8), max(rows * 0.85, sides * 0.7));
    }
    if (part > 1.5 && part < 3.5) {
      return max(crease(t - 0.77 - 0.05 * x, 0.03), max(crease(t - 0.47, 0.03) * 0.8, crease(spot.z - 0.05, 0.12) * step(0.5, t) * step(t, 0.75) * 0.6));
    }
    if (part > 3.5) return max(crease(t - 0.5, 0.03) * 0.7, crease(u - 0.1, 0.1) * step(0.56, t) * step(0.0, spot.z) * 0.5);
    return 0.0;
  }
`

const shared = {
  red: new Color('#ff2a2a'),
}

/**
 * One player's material. Each has its own (texture and pose), but they all run the one
 * shader program: what differs is only numbers.
 */
export function createBodyMaterial() {
  const lit = getQuality().shadows === 'realtime'
  const pose = {
    uBulk: { value: 0 },
    uJoint: { value: new Vector4(0.4, 1.7, 0.2, 0.9) },
    uBend: { value: new Vector4(1.3, 0.45, 1.8, 1.05) },
    uArmL: { value: new Vector3() },
    uArmR: { value: new Vector3() },
    uLegL: { value: new Vector3() },
    uLegR: { value: new Vector3() },
    uHead: { value: new Vector3() },
    uLean: { value: new Vector3() },
    /** 0-1: out of breath, red in the face. */
    uHot: { value: 0 },
  }
  const material = lit ? new MeshLambertMaterial() : new MeshBasicMaterial()
  if (lit) material.defines = { BODY_LIT: 1 }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, pose)
    shader.uniforms.uRed = { value: shared.red }
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>\n${bodyGLSL}\nvarying vec4 vSpot;\n#ifndef BODY_LIT\nvarying vec3 vLight;\n${lightGLSL}\n#endif`,
    )
    if (lit) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 bodyAt = position;\nvec3 objectNormal = normal;\nbodyShape(bodyAt, objectNormal);\nvSpot = aSpot;')
        .replace('#include <begin_vertex>', 'vec3 transformed = bodyAt;')
    } else {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        'vec3 transformed = position;\nvec3 bodyN = normal;\nbodyShape(transformed, bodyN);\nvSpot = aSpot;\nvLight = toyLight(normalize(mat3(modelMatrix) * bodyN));',
      )
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vSpot;\nuniform float uBulk;\nuniform float uHot;\nuniform vec3 uRed;\n#ifndef BODY_LIT\nvarying vec3 vLight;\n#endif\n${muscleGLSL}`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.08, 0.5, uBulk) * muscles(vSpot, 0.0);
        if (vSpot.w > 0.5 && vSpot.w < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, uRed, uHot * 0.4);
        #ifndef BODY_LIT
          diffuseColor.rgb *= vLight;
        #endif`,
      )
  }
  material.customProgramCacheKey = () => `body-v1-${lit ? 'lit' : 'flat'}`

  let depth = null
  if (lit) {
    depth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking })
    depth.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, pose)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${bodyGLSL}`)
        .replace('#include <begin_vertex>', 'vec3 transformed = position;\nvec3 bodyN = vec3(0.0, 1.0, 0.0);\nbodyShape(transformed, bodyN);')
    }
    depth.customProgramCacheKey = () => 'body-depth-v1'
  }
  return { material, depth, pose }
}
