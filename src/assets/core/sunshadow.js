import * as THREE from 'three';

const depthOnly = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 4 });
const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

/**
 * One ship's sunlight shadow, fitted tightly to that ship in its own space. Ships of any size keep
 * crisp shadows, and the map is only redrawn when the sun or the ship turns.
 */
export class SunShadow {
  constructor(geometries, box, uniforms) {
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false;
    for (const g of geometries) { const m = new THREE.Mesh(g, depthOnly); m.frustumCulled = false; this.scene.add(m); }
    this.box = box; this.uniforms = uniforms; this.camera = new THREE.OrthographicCamera(); this.size = 0; this.last = new THREE.Vector3(9, 9, 9);
  }

  /** @param {THREE.Vector3} sun direction to the sun in ship space */
  render(renderer, sun, size = 2048) {
    if (this.size === size && this.last.distanceToSquared(sun) < 1e-8) return false;
    if (this.size !== size) {
      this.target?.dispose();
      const depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
      depthTexture.compareFunction = THREE.LessEqualCompare; depthTexture.minFilter = depthTexture.magFilter = THREE.LinearFilter;
      this.target = new THREE.WebGLRenderTarget(size, size, { depthTexture, format: THREE.RedFormat, generateMipmaps: false }); this.size = size;
    }
    this.last.copy(sun);
    const c = this.box.getCenter(new THREE.Vector3()), R = this.box.getSize(new THREE.Vector3()).length() * 0.5, cam = this.camera, v = new THREE.Vector3();
    cam.position.copy(c).addScaledVector(sun, R * 2); cam.up.set(Math.abs(sun.z) > 0.9 ? 1 : 0, 0, Math.abs(sun.z) > 0.9 ? 0 : 1); cam.lookAt(c); cam.updateMatrixWorld();
    const lo = new THREE.Vector3(1e9, 1e9, 1e9), hi = new THREE.Vector3(-1e9, -1e9, -1e9);
    for (let k = 0; k < 8; k++) { v.set(k & 1 ? this.box.max.x : this.box.min.x, k & 2 ? this.box.max.y : this.box.min.y, k & 4 ? this.box.max.z : this.box.min.z).applyMatrix4(cam.matrixWorldInverse); lo.min(v); hi.max(v); }
    const w = hi.x - lo.x, h = hi.y - lo.y, pad = 0.01;
    cam.left = lo.x - w * pad; cam.right = hi.x + w * pad; cam.bottom = lo.y - h * pad; cam.top = hi.y + h * pad; cam.near = -hi.z - R * 0.02; cam.far = -lo.z + R * 0.02; cam.updateProjectionMatrix();
    const old = renderer.getRenderTarget(), auto = renderer.autoClear;
    renderer.autoClear = true; renderer.setRenderTarget(this.target); renderer.render(this.scene, cam); renderer.setRenderTarget(old); renderer.autoClear = auto;
    const u = this.uniforms; u.uShadow.value = this.target.depthTexture; u.uShadowM.value.copy(BIAS).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    u.uShadowPush.value = (Math.max(w, h) / size) * 1.5; u.uShadowTexel.value = 1.1 / size; u.uShadowOn.value = 1;
    return true;
  }

  dispose() { this.target?.dispose(); this.target = null; this.size = 0; this.last.set(9, 9, 9); this.uniforms.uShadowOn.value = 0; }
}
