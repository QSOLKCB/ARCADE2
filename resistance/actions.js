// The first six values match the shared aggregator. The expansion reserves
// bit 4 for secondary fire in place of Flow's dash.
export const B = Object.freeze({
  jump:1, fire:2, secondary:4, crouch:8, up:16, down:32, ccw:64, cw:128, use:256
});
