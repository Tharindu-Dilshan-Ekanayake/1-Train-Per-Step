import { Color } from 'three'

import { SKY } from './sceneStyle'

/** Sky shader uniforms, module-level: the dome is the only thing that reads them. */
export const skyUniforms = {
  topColor: { value: new Color(SKY.top).convertLinearToSRGB() },
  horizonColor: { value: new Color(SKY.horizon).convertLinearToSRGB() },
  /** How much of the clouds shows: none on the moon. */
  clouds: { value: 0.92 },
}

/** The sky over each stage, `{ top, horizon, clouds }`; the road brings them along when it loads (world/Road.jsx). */
export const stageSkies = []
