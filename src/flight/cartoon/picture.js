import * as THREE from 'three';
import { frame } from '../../assets/core/materials.js';
import { Pipeline } from '../../showroom/pipeline.js';

/** Layers for the player's own ship while seen from its seat: hull and fittings, then glass. */
export const SEAT = { solid: 4, clear: 5 };

// The hulls are painted in display colours (alpha zero). Only the sky and additive
// lights need exposure mapping. The depth discontinuities give an ink line even
// where two overlapping parts use the same paint.
const COMIC = /* glsl */`
  uniform sampler2D tMain, tBloom, tDepth, tInk;
  uniform vec2 uRes, uFocus;
  uniform float uFade, uBerth;
  varying vec2 vUv;
  const vec3 ink = vec3(.16, .055, .15);
  float depth(vec2 p) {
    float d = texture2D(tInk,p).r;
    return 1. - (d < 1. ? d : texture2D(tDepth,p).r);
  }
  float glint(vec2 p, float size) {
    vec2 q = abs(p) / (size * vec2(.72, 1.));
    return 1. - smoothstep(.92, 1.04, sqrt(q.x) + sqrt(q.y));
  }
  // The burst follows the model as the menu moves below it on portrait screens.
  vec3 burst(vec3 sky) {
    vec2 p = (vUv - uFocus) * uRes / min(uRes.x,uRes.y);
    float r = length(p);
    float ray = .5 + .5 * cos(atan(p.y,p.x) * 32. + sin(atan(p.y,p.x)*13.));
    float dots = length(fract(gl_FragCoord.xy / max(6., uRes.y*.009)) - .5);
    float screen = (1.-smoothstep(.17,.25,dots)) * smoothstep(.20,.62,r);
    vec3 dusk = mix(vec3(.30,.35,.69),vec3(.09,.06,.27),smoothstep(.02,.72,r));
    dusk += vec3(.075,.08,.16) * smoothstep(.95,.99,ray) * smoothstep(.21,.64,r);
    dusk -= .084 * screen;
    vec3 bg = dusk + sky * vec3(.44,.40,.38);
    float gold = glint(p - vec2(-.32,.19),.033) + glint(p - vec2(.31,-.33),.022);
    float light = glint(p - vec2(-.28,.22),.014) + glint(p - vec2(.39,.15),.025)
                + glint(p - vec2(-.21,-.3),.018);
    return mix(mix(bg, vec3(1.,.82,.31),gold), vec3(1.,.96,.83),light);
  }
  void main() {
    vec4 sample0 = texture2D(tMain, vUv);
    vec3 rgb = sample0.rgb;
    vec3 bloom = texture2D(tBloom, vUv).rgb;
    float stroke = mix(1.15, 2.35, uBerth) * max(.8, min(uRes.x,uRes.y) / 900.);
    vec2 pixel = vec2(stroke) / uRes;
    float edge = 0.;
    if (sample0.a < .98) {
      float z = depth(vUv);
      for (int i=0; i<4; i++) {
        float a = float(i) * .785398;
        vec2 d = vec2(cos(a),sin(a)) * pixel;
        float z1 = depth(vUv+d), z2 = depth(vUv-d);
        float curve = abs(z1+z2-2.*z) / max(.0001,z);
        vec4 other = texture2D(tMain,vUv+d);
        float line = smoothstep(.42,.68,length(other.rgb-rgb)) * (1.-other.a);
        edge = max(edge, max(.69 * line, smoothstep(.023,.06,curve) * step(min(z1,z2),z)));
      }
    }
    vec3 sky = pow(max(vec3(0.), 1. - exp(-rgb * .8)), vec3(.52));
    vec3 tint = mix(vec3(.11,.06,.23), vec3(.035,.13,.28), vUv.y);
    sky = sky * vec3(.97,.91,1.) + tint * (1. - sky);
    if (uBerth > .5) sky = burst(sky);
    vec3 col = mix(mix(rgb, ink, edge*.95), sky, clamp(sample0.a,0.,1.));
    gl_FragColor = vec4((col + bloom * .035) * uFade, 1.);
  }`;

/** Keep the separate near plane for the pilot and the shared orbital rendering passes. */
export class Picture extends Pipeline {
  constructor(renderer) {
    super(renderer);
    this.m.finish.fragmentShader = COMIC;
    this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.m.finish.uniforms.tInk = { value: this.main.depthTexture };
    this.m.finish.uniforms.uFocus = { value: new THREE.Vector2() };
    this.m.finish.uniforms.uBerth = { value: 0 };
  }
  /** Render each radio button's portrait from the playable mesh, at the same angle as the preview. */
  portrait(ship, [az, el]) {
    const w = 240, h = 152, renderer = this.renderer, scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, ship.radius * 6);
    const offset = new THREE.Vector3().setFromSphericalCoords(ship.radius * 3, (90 - el) * Math.PI / 180, (180 - az) * Math.PI / 180);
    camera.position.copy(ship.centre).add(offset); camera.lookAt(ship.centre); camera.updateMatrixWorld();
    const box = new THREE.Box3().setFromPoints(ship.points.map((p) => p.clone().applyMatrix4(camera.matrixWorldInverse)));
    const centre = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    const scale = Math.max(size.x / w, size.y / h) * 0.54;
    camera.left = centre.x - w * scale; camera.right = centre.x + w * scale;
    camera.top = centre.y + h * scale; camera.bottom = centre.y - h * scale;
    camera.updateProjectionMatrix(); scene.add(ship.hull.clone());
    const target = new THREE.WebGLRenderTarget(w, h), previous = renderer.getRenderTarget(), ao = frame.uAOAmount.value;
    const pixels = new Uint8Array(w * h * 4);
    frame.uAOAmount.value = 0; renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels);
    renderer.setRenderTarget(previous); target.dispose(); frame.uAOAmount.value = ao;
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d'), image = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) image.data.set(pixels.subarray(y * w * 4, (y + 1) * w * 4), (h - 1 - y) * w * 4);
    for (let i = 3; i < pixels.length; i += 4) image.data[i] = 255 - image.data[i];
    ctx.putImageData(image, 0, 0);
    const icon = new Image(); icon.alt = ''; icon.src = canvas.toDataURL();
    return icon;
  }

  render(scene, camera, o) {
    this.seat = o.seat ? { scene, camera } : null;
    this.m.finish.uniforms.uBerth.value = o.berth ? 1 : 0;
    if (o.berth) {
      const v = camera.view;
      this.m.finish.uniforms.uFocus.value.set(.5 - v.offsetX / v.fullWidth, .5 + v.offsetY / v.fullHeight);
    }
    super.render(scene, camera, o);
  }
  pass(material, target) { if (this.seat && target === this.down[0]) this.drawSeat(); super.pass(material, target); }
  drawSeat() {
    const { scene, camera } = this.seat, R = this.renderer, { near, far } = camera, mask = camera.layers.mask, ao = frame.uAOAmount.value; camera.near = 0.04; camera.far = 60; camera.updateProjectionMatrix(); frame.uAOAmount.value = 0;
    // Keep the world depth separate from the very different scale of the pilot's view.
    camera.layers.set(SEAT.solid); camera.layers.enable(SEAT.clear); R.setRenderTarget(this.main); R.clearDepth(); R.render(scene, camera);
    camera.near = near; camera.far = far; camera.layers.mask = mask; camera.updateProjectionMatrix(); frame.uAOAmount.value = ao;
  }
}
