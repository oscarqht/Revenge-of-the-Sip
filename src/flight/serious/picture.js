import { frame } from '../../assets/core/materials.js';
import { Pipeline } from '../../showroom/pipeline.js';

/** Layers for the player's own ship while seen from its seat: hull and fittings, then glass. */
export const SEAT = { solid: 4, clear: 5 };

/**
 * The showroom's picture, with one addition: the cockpit is drawn over the finished scene with a much closer near plane.
 * One depth range could not hold both an instrument panel at arm's length and a flagship four kilometres off.
 */
export class Picture extends Pipeline {
  render(scene, camera, o) { this.seat = o.seat ? { scene, camera } : null; super.render(scene, camera, o); }
  pass(material, target) { if (this.seat && target === this.down[0]) this.drawSeat(); super.pass(material, target); }
  drawSeat() {
    const { scene, camera } = this.seat, R = this.renderer, { near, far } = camera, mask = camera.layers.mask, ao = frame.uAOAmount.value; camera.near = 0.04; camera.far = 60; camera.updateProjectionMatrix(); frame.uAOAmount.value = 0;
    // Into the half-size depth first, so window frames block the sun's glare.
    camera.layers.set(SEAT.solid); scene.overrideMaterial = this.depthOnly; R.setRenderTarget(this.depth); R.render(scene, camera); scene.overrideMaterial = null;
    camera.layers.enable(SEAT.clear); R.setRenderTarget(this.main); R.clearDepth(); R.render(scene, camera);
    camera.near = near; camera.far = far; camera.layers.mask = mask; camera.updateProjectionMatrix(); frame.uAOAmount.value = ao;
  }
}
