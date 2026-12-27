import * as THREE from 'three';

const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;

/** Per-frame values every asset material reads. The host renderer owns and updates them. */
export const frame = {
  uTime: { value: 0 },
  uAO: { value: white }, uInvRes: { value: new THREE.Vector2(1, 1) }, uAOAmount: { value: 0 },
};

const VERT_HEAD = /* glsl */`
attribute vec4 aTint; attribute vec4 aMask;
uniform mat4 uShadowM; uniform float uShadowPush;
varying vec2 vP; varying vec4 vTint; varying vec4 vMask; varying vec3 vObj; varying vec3 vSun;
`;
const VERT_BODY = /* glsl */`
vP = uv; vTint = aTint; vMask = aMask; vObj = position;
vSun = (uShadowM * vec4(position + normal * uShadowPush, 1.)).xyz;
`;
const FRAG_HEAD = /* glsl */`
uniform sampler2D uDetail, uRelief, uAO; uniform sampler3D uVolume; uniform sampler2DShadow uShadow;
uniform float uMetres, uGrain, uBump, uAOAmount, uGrime, uWindowPower, uShadowTexel, uShadowOn, uLamps; uniform vec2 uInvRes; uniform vec3 uStencil, uBare, uWarm, uCool;
varying vec2 vP; varying vec4 vTint; varying vec4 vMask; varying vec3 vObj; varying vec3 vSun;
vec4 gDetail, gRelief; float gBare, gSoot, gDirt, gFlat, gMetal, gGrit, gSunlit;

// Tilt the surface normal by a tangent-space slope, using screen derivatives of the metre-scaled uv.
vec3 bumped(vec3 n, vec3 eye, vec2 uv, vec2 d) {
  vec3 q0 = dFdx(eye), q1 = dFdy(eye); vec2 a = dFdx(uv), b = dFdy(uv);
  vec3 p1 = cross(q1, n), p0 = cross(n, q0), T = p1 * a.x + p0 * b.x, B = p1 * a.y + p0 * b.y;
  float det = max(dot(T, T), dot(B, B)), s = det == 0. ? 0. : inversesqrt(det);
  return normalize(T * (d.x * s) + B * (d.y * s) + n * sqrt(max(.05, 1. - dot(d, d))));
}
float sunlight() {
  if (uShadowOn < .5 || abs(vSun.x - .5) > .499 || abs(vSun.y - .5) > .499 || vSun.z > .999) return 1.;
  float s = 0.;
  for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) s += texture(uShadow, vec3(vSun.xy + vec2(x, y) * uShadowTexel, vSun.z)) * float((2 - abs(x)) * (2 - abs(y)));
  return s / 16.;
}
`;
const PAINT = /* glsl */`
vec2 grad = fwidth(vP); gFlat = step(grad.x + grad.y, 1e-7);
gDetail = mix(texture2D(uDetail, vP / uMetres), vec4(.5, .5, 0., 1.), gFlat);
gRelief = mix(texture2D(uRelief, vP / uMetres), vec4(.5, .5, 0., 0.), gFlat);
vec3 q = vObj * uGrain;
float broad = texture(uVolume, q).r, trail = texture(uVolume, q * vec3(4.1, 4.1, .33) + .37).r;
gGrit = texture(uVolume, q * 13.).b; gMetal = vTint.a;
vec3 paint = vTint.rgb * vTint.rgb * gDetail.r * 2. * (.78 + .44 * broad);
paint = mix(paint, uStencil, gRelief.a * .8 * (1. - gMetal));
gDirt = clamp(clamp((trail - .44) * 2.6, 0., 1.) * (.3 + .7 * broad) + (1. - gDetail.a) * .55, 0., 1.) * uGrime * (1. - gFlat * .5);
paint *= mix(vec3(1.), vec3(.46, .41, .35), min(gDirt, 1.));
float chip = smoothstep(.60, .74, vMask.x * (.40 + .55 * gGrit) + vMask.x * (broad - .5) * .6);
gBare = max(gDetail.b * (.55 + .6 * gGrit), chip);
paint = mix(paint, uBare * (.75 + .5 * gGrit), gBare * (1. - gMetal));
gMetal = max(gMetal, gBare);
gSoot = clamp(vMask.y * (.5 + trail), 0., 1.);
paint = mix(paint, paint * .10 + .002, gSoot * .85);
diffuseColor.rgb = paint;
`;
const ROUGH = /* glsl */`
float roughnessFactor = clamp(mix(.52, .38, gMetal) + (gDetail.g - .5) * .6 + gDirt * .16 + gSoot * .3 - (vMask.w - .5) * .8 - gBare * .1, .08, 1.);
`;
const METAL = /* glsl */`
float metalnessFactor = gMetal * (1. - gSoot * .6);
`;
const NORMAL = /* glsl */`
normal = bumped(normal, -vViewPosition, vP, (gRelief.xy * 2. - 1.) * uBump * (1. - gFlat));
normal = normalize(normal + (texture(uVolume, vObj * uGrain * 2.7).rbg - .5) * .055);
`;
const GLOW = /* glsl */`
totalEmissiveRadiance += mix(uWarm, uCool, step(.60, gGrit)) * gRelief.b * vMask.z * (1. - gFlat) * uWindowPower * uLamps;
`;
const SHADE = /* glsl */`
{
  float ao = mix(1., texture2D(uAO, gl_FragCoord.xy * uInvRes).r, uAOAmount) * mix(1., gDetail.a, .7), nv = saturate(dot(geometryNormal, geometryViewDir));
  reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion(ao, material.diffuseContribution);
  reflectedLight.indirectSpecular *= computeSpecularOcclusion(nv, ao, material.roughness);
  reflectedLight.directDiffuse *= mix(1., ao, .35); reflectedLight.directSpecular *= mix(1., ao, .6);
}
`;
const LIGHTS = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', `getDirectionalLightInfo( directionalLight, directLight );
#if UNROLLED_LOOP_INDEX == 0
	directLight.color *= gSunlit;
#endif`);

/** Uniforms describing one ship's own sunlight shadow. */
export const shadowUniforms = () => ({ uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowPush: { value: 0 }, uShadowTexel: { value: 1 / 2048 }, uShadowOn: { value: 0 } });

/**
 * Painted and bare metal plating. Colour, metalness, wear, soot and window masks come from the geometry;
 * seams, scratches and streaks come from the shared surface tiles and noise volume.
 */
export function platingMaterial({ surface, volume, shadow, metres = surface.metres, grain, bump = 1, grime = 0.5, windowPower = 0, stencil = [0.05, 0.05, 0.055], bare = [0.42, 0.41, 0.395], warm = [1, 0.66, 0.34], cool = [0.8, 0.9, 1], lamps = { value: 1 } }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0 });
  const own = {
    uDetail: { value: surface.detail }, uRelief: { value: surface.relief }, uVolume: { value: volume }, uMetres: { value: metres }, uGrain: { value: grain }, uBump: { value: bump }, uGrime: { value: grime },
    uWindowPower: { value: windowPower }, uStencil: { value: new THREE.Vector3(...stencil) }, uBare: { value: new THREE.Vector3(...bare) }, uWarm: { value: new THREE.Vector3(...warm) }, uCool: { value: new THREE.Vector3(...cool) }, uLamps: lamps,
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, frame, shadow);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <color_fragment>', PAINT).replace('#include <roughnessmap_fragment>', ROUGH).replace('#include <metalnessmap_fragment>', METAL)
      .replace('#include <normal_fragment_maps>', NORMAL).replace('#include <emissivemap_fragment>', GLOW)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\ngSunlit = sunlight();').replace('#include <lights_fragment_begin>', LIGHTS)
      .replace('#include <aomap_fragment>', SHADE).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = min(gl_FragColor.rgb, vec3(40.));');
  };
  m.customProgramCacheKey = () => 'plating';
  return m;
}

/** Lamps, screens and engine throats: radiance is encoded per vertex. */
export function lampMaterial(lamps = { value: 1 }) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: frame.uTime, uLamps: lamps },
    vertexShader: 'attribute vec4 aTint,aMask; varying vec4 vT,vM; void main(){ vT=aTint; vM=aMask; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform float uTime,uLamps; varying vec4 vT,vM;
      void main(){ float ph=fract(uTime/1.9+vM.y*3.1), on=vM.y>.01 ? smoothstep(0.,.02,ph)*smoothstep(.12,.05,ph)+.03 : 1.;
        gl_FragColor=vec4(vT.rgb*vT.rgb*exp2(vM.w*10.-4.)*on*uLamps,1.); }`,
  });
}

/** Coated canopy glass. Reflections stay at full strength while the interior shows through. */
export function glassMaterial({ shadow }) {
  const m = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, frame, shadow, { uVolume: { value: null } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT_HEAD}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTint;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nvec3 coat=vTint.rgb*vTint.rgb; material.specularColor=vec3(.05)+coat*.30; material.specularColorBlended=material.specularColor;')
      .replace('#include <opaque_fragment>', /* glsl */`
        float nv=saturate(dot(geometryNormal,geometryViewDir)), rim=pow(1.-nv,4.);
        gl_FragColor=vec4(min(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(24.))+coat*.012,mix(.34,.93,rim));`);
  };
  m.customProgramCacheKey = () => 'canopy';
  return m;
}

/** Ion exhaust: two nested sleeves per engine, brightest along the line of sight through the core. */
export function createPlumes(engines, throttle = { value: 1 }) {
  const pos = [], nrm = [], dat = [], col = [], idx = [], V = new THREE.Vector3(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const SEG = 28, RINGS = 14;
  engines.forEach((e, n) => {
    Q.setFromUnitVectors(Z, V.fromArray(e.dir));
    for (const [wide, long, kind] of [[1.12, 1, 0], [0.62, 0.62, 1]]) {
      const base = pos.length / 3;
      for (let k = 0; k <= RINGS; k++) {
        const t = k / RINGS, r = e.r * wide * (0.86 + 0.14 * Math.sin(Math.min(1, t * 4) * Math.PI)) * (1 - t) ** (kind ? 0.75 : 0.5), z = t * t * 0.35 * e.len * long + t * 0.65 * e.len * long;
        for (let j = 0; j <= SEG; j++) {
          const a = (j / SEG) * Math.PI * 2;
          V.set(Math.cos(a) * r, Math.sin(a) * r, z).applyQuaternion(Q); N.set(Math.cos(a), Math.sin(a), 0.06).applyQuaternion(Q);
          pos.push(V.x + e.at[0], V.y + e.at[1], V.z + e.at[2]); nrm.push(N.x, N.y, N.z); dat.push(t, kind, n * 0.37); col.push(...e.color);
        }
      }
      for (let k = 0; k < RINGS; k++) for (let j = 0; j < SEG; j++) { const a = base + k * (SEG + 1) + j, d = a + SEG + 1; idx.push(a, a + 1, d, a + 1, d + 1, d); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('aData', new THREE.Float32BufferAttribute(dat, 3)); g.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: frame.uTime, uThrottle: throttle },
    vertexShader: /* glsl */`attribute vec3 aData,aColor; varying vec3 vN,vV,vD,vC;
      void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; vD=aData; vC=aColor; gl_Position=projectionMatrix*p; }`,
    fragmentShader: /* glsl */`uniform float uTime,uThrottle; varying vec3 vN,vV,vD,vC;
      void main(){ float f=abs(dot(normalize(vN),normalize(vV))), t=vD.x, beat=.92+.05*sin(uTime*31.+vD.z*17.)+.03*sin(uTime*53.+t*9.);
        float body=vD.y<.5 ? pow(f,1.5)*pow(1.-t,2.)*1.15 : pow(f,2.2)*pow(1.-t,1.35)*(3.6+.5*sin(t*34.-uTime*9.));
        vec3 c=mix(vC,vec3(1.),vD.y<.5 ? 0. : .42*pow(f,3.)*(1.-t));
        gl_FragColor=vec4(c*body*beat*uThrottle*smoothstep(0.,.03,t+.012),1.); }`,
  });
  return new THREE.Mesh(g, m);
}
