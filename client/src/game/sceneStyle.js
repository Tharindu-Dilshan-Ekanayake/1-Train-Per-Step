/**
 * The scene's light in one place, and the sky over the lobby: turquoise, with puffy clouds.
 * What the lobby and each stage are painted in is in world/lobby.js and world/themes.js.
 *
 * Colours are sRGB hex, exactly as you would pick them in an image editor.
 *
 * Light intensities are three.js physical units: a light of intensity PI (~3.14) lights
 * a surface facing it to its full colour. The sky fill plus the sun add up to a little
 * over that on the ground, which keeps the colours vivid without tone mapping.
 */

/** (skyColor and fogColor in shared/knobs.js start from the same two.) */
export const SKY = {
  top: '#0aa6ee',
  /** At eye level. Fog uses the same colour, so far hills melt into the sky. */
  horizon: '#93e6f2',
}

export const LIGHTS = {
  hemiSky: '#e8f8ff',
  hemiGround: '#a9b98f',
  hemiIntensity: 1.8,
  sunColor: '#fff4dc',
  sunIntensity: 2.2,
  /** From the south-west and high up: what faces you as you run north is in the light. */
  sunDirection: [-0.42, 0.78, 0.55],
  shadowSoftness: 2,
  shadowIntensity: 0.5,
}
