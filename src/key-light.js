// The period scene's key light, in model space (east, north, up). engraving.js lights the
// landmarks and roofs from here, so the ground shadows and banks fall away from the same sun.
export const keyLight = /** @type {const} */ ([-0.5, -0.4, 0.8])
// Ground offset of a shadow, in metres east and north, per metre of height.
export const shadowStep = /** @type {const} */ ([-keyLight[0] / keyLight[2], -keyLight[1] / keyLight[2]])
