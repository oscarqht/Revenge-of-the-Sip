import * as THREE from 'three';

const NOISE = /* glsl */`
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
vec3 rnd(ivec3 c){ return vec3(pcg(uvec3(c+ivec3(4096))))*(2./4294967295.)-1.; }
float gnoise(vec3 p){ ivec3 i=ivec3(floor(p)); vec3 f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); float s=0.;
  for(int k=0;k<8;k++){ ivec3 c=ivec3(k&1,(k>>1)&1,k>>2); vec3 w=mix(1.-u,u,vec3(c)); s+=w.x*w.y*w.z*dot(normalize(rnd(i+c)+1e-4),f-vec3(c)); } return s*1.35; }
float fbm(vec3 p,int n){ float s=0.,a=.5; for(int k=0;k<n;k++){ s+=a*gnoise(p); p=p*2.03+vec3(11.3,4.7,8.1); a*=.5; } return s; }
float ridge(vec3 p,int n){ float s=0.,a=.5,w=1.; for(int k=0;k<n;k++){ float r=1.-abs(gnoise(p))*1.7; r*=r*w; w=clamp(r*1.6,0.,1.); s+=a*r; p=p*2.07+vec3(3.1,9.2,5.4); a*=.5; } return s; }
`;

/** Broad features between the ring cities. R how settled, G dark plains (above .5), B colour drift, A old high ground. */
const MACRO = /* glsl */`
vec4 bake(vec3 p){
  vec3 w=vec3(fbm(p*1.7+11.,5),fbm(p*1.7+23.,5),fbm(p*1.7+37.,5));
  float plains=.47+fbm(p*2.9+w*1.4,9)*1.05+fbm(p*11.+w*2.+5.,7)*.42;
  float settled=.5+fbm(p*4.4+w*1.2+71.,8)*1.25;
  return vec4(clamp(settled,0.,1.),clamp(plains,0.,1.),.5+fbm(p*2.3+w*1.6+91.,6)*1.1,clamp(pow(ridge(p*3.4+w*.7,8),2.),0.,1.));
}`;

/** Weather. R cloud decks, G high thin cloud. Both are fields to be thresholded at view time. */
const CLOUDS = /* glsl */`
vec3 swirl(vec3 p,vec3 c,float s,float r){ c=normalize(c); float d=acos(clamp(dot(p,c),-1.,1.)), a=s*exp(-d*d/(r*r)); return p*cos(a)+cross(c,p)*sin(a)+c*dot(c,p)*(1.-cos(a)); }
vec4 bake(vec3 p){
  float eye=1.;
  vec3 q=p;
  vec3 C[7]=vec3[7](vec3(.8,.35,.5),vec3(-.6,.42,.7),vec3(.3,-.45,-.85),vec3(-.85,-.38,-.3),vec3(.45,.72,-.5),vec3(-.2,-.7,.68),vec3(.95,-.3,-.05));
  for(int i=0;i<7;i++){ float r=.16+.05*float(i%3), s=(C[i].y>0.?1.:-1.)*(3.6-.4*float(i%4)); q=swirl(q,C[i],s,r); float d=acos(clamp(dot(p,normalize(C[i])),-1.,1.)); eye*=1.-.9*exp(-d*d/.00018); }
  q.xz+=vec2(.10*sin(q.y*7.),.10*cos(q.y*6.));
  vec3 w=vec3(fbm(q*2.1+3.,5),fbm(q*2.1+17.,5),fbm(q*2.1+29.,5));
  float base=fbm(q*2.6+w*1.5,9), cell=fbm(q*9.+w*3.+7.,7), bands=.5+.5*cos(p.y*9.4+w.y*2.);
  float d=.47+base*1.25+cell*.36+(bands-.5)*.16;
  float thin=.5+fbm(vec3(q.x*3.,q.y*9.,q.z*3.)+w*2.2+43.,8)*1.5;
  return vec4(clamp(d,0.,1.)*eye,clamp(thin,0.,1.),0.,1.);
}`;

/** Deep sky: a dust-laned galactic band and faint colour, kept dim so the stars and planet lead. */
const SKY = /* glsl */`
vec4 bake(vec3 p){
  vec3 n=normalize(vec3(.42,.78,-.46)); float h=dot(p,n); vec3 w=vec3(fbm(p*2.+3.,5),fbm(p*2.+13.,5),fbm(p*2.+31.,5));
  float band=exp(-pow((h+w.x*.12)/.17,2.)), dust=smoothstep(-.02,.30,fbm(p*4.2+w*1.6,8))*exp(-pow((h+w.y*.05)/.10,2.)), core=exp(-pow(distance(p,normalize(cross(n,vec3(.3,.2,.9))))/.75,2.));
  vec3 c=vec3(.0105,.0115,.0150)*band*(1.+1.9*core)*(.7+.9*max(0.,fbm(p*9.+w,7)+.25));
  c*=1.-.86*dust; c+=vec3(.0062,.0036,.0024)*core*band*(1.-dust*.6);
  float cloud=pow(max(0.,fbm(p*1.6+w*1.2+51.,7)+.06),2.2); c+=mix(vec3(.004,.010,.016),vec3(.016,.006,.006),smoothstep(-.3,.3,w.z))*cloud*.8;
  return vec4(c+vec3(.0006,.0008,.0012),1.);
}`;

const FACES = ['vec3(1.,-t,-s)', 'vec3(-1.,-t,s)', 'vec3(s,1.,t)', 'vec3(s,-1.,-t)', 'vec3(s,-t,1.)', 'vec3(-s,-t,-1.)'];

function bakeCube(renderer, body, size, type) {
  const target = new THREE.WebGLCubeRenderTarget(size, { type, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
  const scene = new THREE.Scene(), cam = new THREE.Camera(), tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uFace: { value: 0 } }, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 vP; uniform int uFace;\n${NOISE}\n${body}\nvoid main(){ float s=vP.x,t=vP.y; vec3 d=${FACES.slice(0, 5).map((f, k) => `uFace==${k}?${f}:`).join('')}${FACES[5]}; gl_FragColor=bake(normalize(d)); }`,
  });
  const quad = new THREE.Mesh(tri, mat); quad.frustumCulled = false; scene.add(quad);
  const old = renderer.getRenderTarget();
  for (let f = 0; f < 6; f++) { mat.uniforms.uFace.value = f; renderer.setRenderTarget(target, f); renderer.render(scene, cam); }
  renderer.setRenderTarget(old); mat.dispose(); tri.dispose();
  return target;
}

export const bakeMacro = (renderer, size = 1024) => bakeCube(renderer, MACRO, size, THREE.HalfFloatType);
export const bakeClouds = (renderer, size = 1024) => bakeCube(renderer, CLOUDS, size, THREE.UnsignedByteType);
export const bakeSky = (renderer, size = 768) => bakeCube(renderer, SKY, size, THREE.HalfFloatType);
