import * as THREE from 'three';
import { frame } from '../assets/core/materials.js';
import { LAYER } from '../assets/core/ship.js';

const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';

const AO = /* glsl */`
uniform sampler2D tDepth; uniform mat4 uIP; uniform vec2 uTexel; uniform float uReach,uAspect; varying vec2 vUv;
vec3 vp(vec2 uv){ vec4 v=uIP*vec4(uv*2.-1.,texture2D(tDepth,uv).r*2.-1.,1.); return v.xyz/v.w; }
void main(){
  float d=texture2D(tDepth,vUv).r; if(d>=1.){ gl_FragColor=vec4(1.,1e5,0.,1.); return; }
  vec3 p=vp(vUv), l=p-vp(vUv-vec2(uTexel.x,0.)), r=vp(vUv+vec2(uTexel.x,0.))-p, b=p-vp(vUv-vec2(0.,uTexel.y)), t=vp(vUv+vec2(0.,uTexel.y))-p;
  vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t)); float R=-p.z*uReach, o=0., a0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;
  const int N=16;
  for(int i=0;i<N;i++){ float f=(float(i)+.5)/float(N), a=a0+float(i)*2.3999632, s=.012+.10*f*f; vec3 v=vp(vUv+vec2(cos(a)/uAspect,sin(a))*s)-p; float m=length(v); o+=max(0.,dot(v,n)/(m+1e-6)-.09)*(1.-smoothstep(.25,1.,m/R)); }
  gl_FragColor=vec4(clamp(1.-o/float(N)*2.5,0.,1.),-p.z,0.,1.);
}`;
const AO_BLUR = /* glsl */`
uniform sampler2D tAO; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec2 c=texture2D(tAO,vUv).rg; float s=c.r,w=1.; for(int i=-3;i<4;i++){ if(i==0) continue; vec2 q=texture2D(tAO,vUv+uDir*float(i)).rg; float k=exp(-float(i*i)*.16)*step(abs(q.g-c.g),c.g*.012); s+=q.r*k; w+=k; } gl_FragColor=vec4(s/w,c.g,0.,1.); }`;
const DOWN = /* glsl */`
uniform sampler2D tIn; uniform vec2 uTexel; uniform float uFirst; varying vec2 vUv;
vec3 s(float x,float y){ return min(texture2D(tIn,vUv+uTexel*vec2(x,y)).rgb,vec3(260.)); }
float w(vec3 c){ return mix(1.,1./(1.+max(c.r,max(c.g,c.b))*.25),uFirst); }
void main(){
  vec3 a=s(-1.,-1.),b=s(1.,-1.),c=s(-1.,1.),d=s(1.,1.),m=s(0.,0.),l=s(-2.,0.),r=s(2.,0.),u=s(0.,2.),n=s(0.,-2.),e=s(-2.,-2.),f=s(2.,-2.),g=s(-2.,2.),h=s(2.,2.);
  vec3 g0=(a+b+c+d)*.25,g1=(e+l+n+m)*.25,g2=(f+r+n+m)*.25,g3=(g+l+u+m)*.25,g4=(h+r+u+m)*.25; float w0=w(g0)*.5,w1=w(g1)*.125,w2=w(g2)*.125,w3=w(g3)*.125,w4=w(g4)*.125;
  gl_FragColor=vec4((g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4),1.); }`;
const UP = /* glsl */`
uniform sampler2D tIn,tAdd; uniform vec2 uTexel; uniform float uMix; varying vec2 vUv;
void main(){ vec3 c=vec3(0.); for(int y=-1;y<2;y++) for(int x=-1;x<2;x++) c+=texture2D(tIn,vUv+uTexel*vec2(x,y)).rgb*float((2-abs(x))*(2-abs(y))); gl_FragColor=vec4(mix(texture2D(tAdd,vUv).rgb,c/16.,uMix),1.); }`;
const FINISH_VERT = /* glsl */`
uniform sampler2D tDepth; uniform vec3 uSunAt; varying vec2 vUv; varying float vSeen;
void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); vSeen=0.;
  if(uSunAt.z>0.){ for(int k=0;k<24;k++){ float a=float(k)*2.39996,r=.0065*sqrt((float(k)+.5)/24.); vSeen+=step(.99999,textureLod(tDepth,clamp(uSunAt.xy+vec2(cos(a),sin(a))*r,.001,.999),0.).r)/24.; } vSeen*=uSunAt.z; } }`;
const FINISH = /* glsl */`
uniform sampler2D tMain,tBloom; uniform vec3 uSunAt,uSunTint; uniform vec2 uRes; uniform float uExposure,uBloom,uFade,uTime,uAspect; varying vec2 vUv; varying float vSeen;
const mat3 IN=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), OUT=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
vec3 film(vec3 c){ c=IN*(c/.6); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(OUT*c,0.,1.); }
float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float iris(vec2 p,float r,float soft){ float a=atan(p.y,p.x),k=1.0472; float d=cos(floor(.5+a/k)*k-a)*length(p); return smoothstep(r,r*(1.-soft),d); }
vec3 flare(vec2 uv){ vec2 s=uSunAt.xy-.5,p=uv-.5,A=vec2(uAspect,1.); vec3 c=vec3(0.); float d=length((p-s)*A);
  c+=vec3(1.,.90,.74)*(.020/(d*d*26.+.10)); vec2 q=(p-s)*A; c+=vec3(.42,.62,1.)*.13*exp(-abs(q.y)*150.)*exp(-abs(q.x)*2.8);
  c+=vec3(.16,.42,.52)*.030*iris((p+s*.42)*A,.055,.10); c+=vec3(.62,.30,.12)*.026*iris((p+s*.86)*A,.022,.2); c+=vec3(.22,.24,.62)*.018*iris((p+s*1.35)*A,.10,.06); c+=vec3(.20,.55,.30)*.022*iris((p-s*.45)*A,.014,.3);
  float ring=abs(length((p+s*.18)*A)-.34); c+=vec3(.42,.30,.18)*.012*smoothstep(.03,0.,ring); return c; }
void main(){ vec2 q=vUv-.5; float edge=dot(q,q); vec2 o=q*edge*.0042;
  vec3 c=vec3(texture2D(tMain,vUv+o).r,texture2D(tMain,vUv).g,texture2D(tMain,vUv-o).b); c=mix(c,texture2D(tBloom,vUv).rgb,uBloom);
  if(vSeen>0.) c+=flare(vUv)*vSeen*uSunTint; c*=1.-edge*.62; c=film(c*uExposure*uFade);
  c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); float g=hash(gl_FragCoord.xy+fract(uTime)*317.)-.5; c+=g*(.012*(1.-dot(c,vec3(.333))*.6)+.004); gl_FragColor=vec4(c,1.); }`;

/** Draws a frame: contact shading, multisampled HDR scene, bloom, then lens and film response. */
export class Pipeline {
  constructor(renderer) {
    this.renderer = renderer; renderer.autoClear = false; renderer.toneMapping = THREE.NoToneMapping;
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    this.quad = new THREE.Mesh(tri); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad); this.cam = new THREE.Camera();
    const HDR = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { ...HDR, ...o });
    this.main = rt({ depthBuffer: true, samples: 4 }); this.depth = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType), format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.ao = [rt({ format: THREE.RGFormat, minFilter: THREE.LinearFilter }), rt({ format: THREE.RGFormat })]; this.down = Array.from({ length: 7 }, () => rt()); this.up = Array.from({ length: 6 }, () => rt());
    const mat = (fragmentShader, uniforms, vertexShader = VERT) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false });
    this.m = {
      ao: mat(AO, { tDepth: { value: this.depth.depthTexture }, uIP: { value: new THREE.Matrix4() }, uTexel: { value: new THREE.Vector2() }, uReach: { value: 0.075 }, uAspect: { value: 1 } }), blur: mat(AO_BLUR, { tAO: { value: null }, uDir: { value: new THREE.Vector2() } }),
      down: mat(DOWN, { tIn: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } }), up: mat(UP, { tIn: { value: null }, tAdd: { value: null }, uTexel: { value: new THREE.Vector2() }, uMix: { value: 0.6 } }),
      finish: mat(FINISH, { tMain: { value: this.main.texture }, tBloom: { value: this.up[0].texture }, tDepth: { value: this.depth.depthTexture }, uSunAt: { value: new THREE.Vector3() }, uSunTint: { value: new THREE.Vector3(1, 1, 1) }, uRes: { value: new THREE.Vector2() }, uExposure: { value: 0.45 }, uBloom: { value: 0.055 }, uFade: { value: 1 }, uTime: { value: 0 }, uAspect: { value: 1 } }, FINISH_VERT),
    };
    this.depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false }); this.v = new THREE.Vector3();
  }

  setSize(w, h) {
    this.w = w; this.h = h; const u = this.m; this.main.setSize(w, h); const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2); this.depth.setSize(hw, hh); this.ao.forEach((t) => t.setSize(hw, hh));
    this.down.forEach((t, k) => t.setSize(Math.max(2, w >> (k + 1)), Math.max(2, h >> (k + 1)))); this.up.forEach((t, k) => t.setSize(Math.max(2, w >> (k + 1)), Math.max(2, h >> (k + 1))));
    u.ao.uniforms.uTexel.value.set(1 / hw, 1 / hh); u.ao.uniforms.uAspect.value = u.finish.uniforms.uAspect.value = w / h; u.finish.uniforms.uRes.value.set(w, h); frame.uInvRes.value.set(1 / w, 1 / h);
  }

  pass(material, target) { this.quad.material = material; this.renderer.setRenderTarget(target); this.renderer.render(this.flat, this.cam); }

  /** @param {{ sun: THREE.Vector3, sunSeen: number, solid: boolean, fade: number, time: number }} o */
  render(scene, camera, { sun, sunSeen = 1, solid = true, fade = 1, time = 0, target = null }) {
    const R = this.renderer, m = this.m;
    R.setRenderTarget(this.depth); R.clear();
    if (solid) {
      camera.layers.set(LAYER.solid); scene.overrideMaterial = this.depthOnly; R.render(scene, camera); scene.overrideMaterial = null;
      m.ao.uniforms.uIP.value.copy(camera.projectionMatrixInverse); this.pass(m.ao, this.ao[0]);
      m.blur.uniforms.tAO.value = this.ao[0].texture; m.blur.uniforms.uDir.value.set(m.ao.uniforms.uTexel.value.x, 0); this.pass(m.blur, this.ao[1]);
      m.blur.uniforms.tAO.value = this.ao[1].texture; m.blur.uniforms.uDir.value.set(0, m.ao.uniforms.uTexel.value.y); this.pass(m.blur, this.ao[0]);
    }
    frame.uAO.value = this.ao[0].texture; frame.uAOAmount.value = solid ? 1 : 0; frame.uTime.value = time;
    camera.layers.enable(LAYER.clear); camera.layers.enable(LAYER.sky);
    R.setRenderTarget(this.main); R.clear(); R.render(scene, camera);
    let src = this.main.texture, sw = this.w, sh = this.h;
    this.down.forEach((t, k) => { m.down.uniforms.tIn.value = src; m.down.uniforms.uTexel.value.set(1 / sw, 1 / sh); m.down.uniforms.uFirst.value = k === 0 ? 1 : 0; this.pass(m.down, t); src = t.texture; sw = t.width; sh = t.height; });
    for (let k = this.up.length - 1; k >= 0; k--) { const from = k === this.up.length - 1 ? this.down[k + 1] : this.up[k + 1]; m.up.uniforms.tIn.value = from.texture; m.up.uniforms.tAdd.value = this.down[k].texture; m.up.uniforms.uTexel.value.set(1 / from.width, 1 / from.height); this.pass(m.up, this.up[k]); }
    const f = m.finish.uniforms, s = this.v.copy(sun).transformDirection(camera.matrixWorldInverse), ahead = s.z < 0; s.multiplyScalar(1000).applyMatrix4(camera.projectionMatrix);
    const x = s.x * 0.5 + 0.5, y = s.y * 0.5 + 0.5, off = Math.max(Math.abs(s.x), Math.abs(s.y)); f.uSunAt.value.set(x, y, ahead ? sunSeen * Math.min(1, Math.max(0, (1.12 - off) / 0.14)) : 0);
    f.uFade.value = fade; f.uTime.value = time; this.pass(m.finish, target);
  }
}
