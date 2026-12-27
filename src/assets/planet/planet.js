import * as THREE from 'three';
import { rng } from '../core/random.js';
import { AIR, createTransmittance } from './atmosphere.js';
import { bakeClouds, bakeMacro, bakeSky } from './bake.js';
import { createCityTile } from './citytile.js';
import { createCityMaps } from './rings.js';

const v3 = (a) => `vec3(${a.map((x) => x.toFixed(4)).join(',')})`;

const FRAG = /* glsl */`
#define PI 3.14159265
#define TAU 6.2831853
uniform samplerCube uMacro, uClouds, uSky, uRingMap, uRoadMap; uniform sampler2D uPlan, uRelief, uTrans, uRings, uRoads; uniform sampler3D uVolume;
uniform vec3 uEye, uSun; uniform mat3 uSpin, uDrift; uniform float uSunPower, uSunDisc, uLamps, uSkyGain;
varying vec3 vDir;
const float RA = ${AIR.top.toFixed(4)}, RC = 1.0034, HR = ${AIR.rayleigh.toFixed(5)}, HM = ${AIR.mie.toFixed(5)}, BM = ${AIR.betaM.toFixed(2)};
const vec3 BR = ${v3(AIR.betaR)}, BO = ${v3(AIR.betaO)}, HAZE = vec3(1., 1.06, 1.18), GOLD = vec3(1., .69, .42), AMBER = vec3(1., .44, .11), RUST = vec3(1., .19, .05), ICE = vec3(.34, .58, 1.);

uvec3 pcg(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
vec3 hash(ivec3 c) { return vec3(pcg(uvec3(c + ivec3(4096)))) * (1. / 4294967295.); }
float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }

vec3 sunThrough(float h, float mu) { vec2 q = vec2(.5 + .5 * sign(mu) * sqrt(abs(mu)), sqrt(clamp(h / (RA - 1.), 0., 1.))); return texture2D(uTrans, (q * vec2(255., 47.) + .5) / vec2(256., 48.)).rgb; }

// Irregular districts: the nearest and second nearest scattered centres give a cell and its boundary.
void district(vec3 p, float f, out vec3 mid, out vec3 id, out float edge) {
  vec3 q = p * f; ivec3 i = ivec3(floor(q)), k = i; vec3 w = q - vec3(i), r1 = vec3(9.), r2 = vec3(9.); float d1 = 1e9, d2 = 1e9;
  for (int z = -1; z < 2; z++) for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) {
    ivec3 g = ivec3(x, y, z); vec3 r = vec3(g) + .10 + .80 * hash(i + g) - w; float d = dot(r, r);
    if (d < d1) { d2 = d1; r2 = r1; d1 = d; r1 = r; k = i + g; } else if (d < d2) { d2 = d; r2 = r; }
  }
  edge = dot(.5 * (r1 + r2), normalize(r2 - r1)) / f; mid = normalize(q + r1); id = hash(k + 77);
}
/** Roofs and plating: tan, umber, pale sandstone, rust and a cold slate. */
vec3 roof(float h) {
  vec3 c = mix(vec3(.330, .238, .160), vec3(.180, .136, .108), smoothstep(.27, .36, h)); c = mix(c, vec3(.520, .400, .270), smoothstep(.53, .60, h));
  c = mix(c, vec3(.330, .165, .090), smoothstep(.73, .78, h)); return mix(c, vec3(.215, .190, .225), smoothstep(.87, .91, h));
}
/** Share of a pixel f wide covered by a stripe of half width h whose middle is x away. */
float band(float x, float h, float f) { return max(0., min(x + f * .5, h) - max(x - f * .5, -h)) / f; }

/** A road of light: lamps strung between two thin lanes. x across it, cell counts lamps along it, f is the pixel's reach across and along. */
float road(float x, float cell, float pitch, vec2 f, float w, int id) {
  if (abs(x) > w * .8 + f.x) return 0.;
  vec3 h = hash(ivec3(int(floor(cell)), id, 3)); float far = smoothstep(.35, 1.1, f.y / pitch);
  float lamp = band((fract(cell) - .5) * pitch, pitch * (.15 + .20 * h.x), f.y) * (h.y < .15 ? .06 : .45 + h.z);
  float lit = mix(lamp, .42, far) * band(x, w * .19, f.x) + (band(x - w * .62, w * .05, f.x) + band(x + w * .62, w * .05, f.x)) * .24;
  return lit * (1. + 1.2 * smoothstep(.4, 1.6, f.x / w));
}

struct Town { vec3 lamp, base, tilt; float claim, shade; };
/** One ring city, worked out around its own centre: belts of streets bent into circles, ring roads, spokes and a core. */
Town ringCity(int id, vec3 p, vec3 gx, vec3 gy) {
  Town o = Town(vec3(0.), vec3(.25), vec3(0.), 0., 1.); vec4 C = texelFetch(uRings, ivec2(0, id), 0); float R = C.w, up = dot(p, C.xyz);
  vec3 v = p - C.xyz * up; float l = length(v), rho = l / R; if (rho > 1.45 || up < 0.) return o;
  vec4 B = texelFetch(uRings, ivec2(1, id), 0), S = texelFetch(uRings, ivec2(2, id), 0), Q = texelFetch(uRings, ivec2(3, id), 0), W = texelFetch(uRings, ivec2(4, id), 0), A = texelFetch(uRings, ivec2(5, id), 0), E = texelFetch(uRings, ivec2(6, id), 0);
  vec3 e = v / max(l, 1e-6), t = cross(C.xyz, e); vec2 er = vec2(dot(gx, e), dot(gy, e)), et = vec2(dot(gx, t), dot(gy, t)), f = vec2(length(er), length(et)) + 1e-7;
  float turn = atan(dot(v, cross(C.xyz, B.xyz)), dot(v, B.xyz)) / TAU + .5, w = B.w;
  int n = rho < Q.x ? 0 : rho < Q.y ? 1 : rho < Q.z ? 2 : rho < Q.w ? 3 : rho < 1. ? 4 : 5;
  float lo = n == 0 ? 0. : n == 5 ? 1. : Q[n - 1], hi = n == 5 ? 1.3 : n == 4 ? 1. : Q[n], busy = n < 4 ? A[n] : n == 4 ? S.w : E.z; vec3 h = hash(ivec3(id, n, 21));

  // The street tile, repeated a whole number of times around each belt.
  float reps = max(1., floor(TAU * mix(lo, hi, .5) * S.z + .5)), k1 = reps / (TAU * max(l, R * .02)), k2 = S.z / R;
  vec2 uv = vec2(turn * reps, rho * S.z) + h.xy * 7., ux = vec2(et.x * k1, er.x * k2), uy = vec2(et.y * k1, er.y * k2);
  vec4 a1 = textureGrad(uPlan, uv, ux, uy), b1 = textureGrad(uRelief, uv, ux, uy), a2 = textureGrad(uPlan, uv * 6. + .37, ux * 6., uy * 6.), b2 = textureGrad(uRelief, uv * 6. + .37, ux * 6., uy * 6.);
  float count = 4. + floor(h.z * 7.) + float(n) * 2.; vec3 g = hash(ivec3(int(floor(turn * count)), id * 8 + n, 33));
  float part = .10 + 2.1 * g.x * g.x, fade = n == 5 ? exp(-(rho - 1.) * 11.) * (.2 + 1.6 * g.y) : 1., grid = a1.a * .75 + a2.a * .65, panes = b1.z * .35 + b2.z * .75;
  vec3 hue = mix(AMBER, RUST, smoothstep(.60, .95, g.z) * .75); if (S.y > .5 && (n == 2 || n == 4 || (n == 1 && g.y > .5))) { hue = ICE; busy = max(busy, .9); }
  o.lamp = hue * (grid * grid * 3. + grid * .10 + panes * .9) * busy * part * fade * .95;

  // Ring roads, dark along some arcs, then the spokes that join them.
  float chain = 0., halo = 0.;
  for (int k = 0; k < 5; k++) {
    float rk = k < 4 ? Q[k] : 1., power = k < 4 ? W[k] : 1.1, x = l - rk * R, wk = k == 4 ? w * 1.2 : w; if (power < .05 || abs(x) > wk * 8. + f.x) continue;
    float round = max(8., floor(TAU * rk * R / (wk * 2.3) + .5)), arcs = 5. + floor(hash(ivec3(id, k, 7)).x * 9.), dice = hash(ivec3(int(floor(turn * arcs)), id * 8 + k, 41)).x;
    power *= k == 4 ? (dice < .12 ? .35 : 1.) : dice < .26 ? .05 : dice < .45 ? .45 : 1.;
    chain += road(x, turn * round, TAU * rk * R / round, f, wk, id * 8 + k) * power; halo += exp(-x * x / (wk * wk * 9. + f.x * f.x)) * power;
  }
  if (E.x > 0. && rho < 1. && rho > Q.x) {
    float near = floor(turn * E.x + .5), x = sin((turn - near / E.x) * TAU) * l; int spoke = int(mod(near, E.x)); vec3 y = hash(ivec3(spoke, id, 51));
    if (y.x < .66 && rho > (y.y < .55 ? Q.x : Q.y) && rho < (y.z < .3 ? Q.w : 1.)) { chain += road(x, l / (w * 2.3), w * 2.3, f.yx, w * .75, id * 8 + 6 + spoke * 2048) * .8; halo += exp(-x * x / (w * w * 5. + f.y * f.y)) * .4; }
  }
  o.lamp += mix(GOLD, AMBER, .15 + .5 * hash(ivec3(id, 9, 9)).x) * chain * 4.4 + AMBER * halo * .06; if (E.y < .5) o.lamp += GOLD * exp(-3.5 * rho * rho / (Q.x * Q.x)) * .7;
  o.lamp *= S.x; o.claim = rho < 1. ? 1. : smoothstep(1.3, 1., rho) * .8;

  float plate = E.y > .5 && n < 2 ? .42 : .62 + .95 * h.x;
  o.base = roof(fract(h.y * .93 + g.z * .22)) * plate * mix(1., a1.r / .358, .8) * mix(1., a2.r / .358, .8) + vec3(.200, .160, .115) * min(halo, 1.);
  o.tilt = (t * (b1.x * 2. - 1.) + e * (b1.y * 2. - 1.)) * .55 + (t * (b2.x * 2. - 1.) + e * (b2.y * 2. - 1.)) * .75; o.shade = b1.a * b2.a; return o;
}

/** Long roads between the cities, some of them twin carriageways. */
float highways(vec3 p, vec3 gx, vec3 gy) {
  ivec4 near = ivec4(textureLod(uRoadMap, p, 0.) * 255. + .5); float sum = 0.;
  for (int k = 0; k < 4; k++) {
    int id = near[k] - 1; if (id < 0) break; vec4 N = texelFetch(uRoads, ivec2(0, id), 0), A = texelFetch(uRoads, ivec2(1, id), 0), O = texelFetch(uRoads, ivec2(2, id), 0);
    float x = dot(p, N.xyz), u = atan(dot(p, cross(N.xyz, A.xyz)), dot(p, A.xyz)); if (u < 0. || u > A.w) continue; vec3 d = cross(N.xyz, p); x = O.y > 0. ? abs(x) - O.y * .5 : x;
    vec2 f = vec2(length(vec2(dot(gx, N.xyz), dot(gy, N.xyz))), length(vec2(dot(gx, d), dot(gy, d)))) + 1e-7; float pitch = N.w * 2.6, dice = hash(ivec3(int(u / (N.w * 44.)), int(O.z), 61)).x;
    sum += (road(x, u / pitch, pitch, f, N.w, 4096 + int(O.z)) + exp(-x * x / (N.w * N.w * 7. + f.x * f.x)) * .012) * O.x * (dice < .17 ? .12 : .55 + .65 * dice);
  }
  return sum;
}
float deck(vec3 p, vec3 gx, vec3 gy) {
  float c = textureGrad(uClouds, p, gx, gy).r;
  float e = textureGrad(uVolume, p * 17., gx * 17., gy * 17.).r * .5 + textureGrad(uVolume, p * 67. + .3, gx * 67., gy * 67.).r * .32 + textureGrad(uVolume, p * 260. + .6, gx * 260., gy * 260.).r * .18;
  return smoothstep(.63, .97, c + (e - .5) * .62);
}
float ggx(float nh, float a) { float a2 = a * a, d = nh * nh * (a2 - 1.) + 1.; return a2 / (PI * d * d); }

struct Land { vec3 lamp, base, tilt; float shade, settled; };
/** Open country between the cities: old plating, dark plains, and settlements that thicken in patches. */
Land country(vec3 p, vec3 gx, vec3 gy, float px, out vec3 id) {
  float near = smoothstep(.0008, .00018, px); vec4 m = textureGrad(uMacro, p, gx, gy);
  float n1 = textureGrad(uVolume, p * 11., gx * 11., gy * 11.).r - .5, n2 = textureGrad(uVolume, p * 53., gx * 53., gy * 53.).r - .5, n3 = textureGrad(uVolume, p * 270., gx * 270., gy * 270.).r - .5;
  vec3 c; float edge; district(p + n2 * .0016, 24., c, id, edge);
  vec3 a = normalize(cross(c, id * 2. - 1.)), b = cross(c, a); const float K2 = 31., K3 = 176.; mat2 bend = mat2(.8, .6, -.6, .8);
  vec2 l = vec2(dot(p - c, a), dot(p - c, b)), dx = vec2(dot(gx, a), dot(gx, b)), dy = vec2(dot(gy, a), dot(gy, b)), q2 = l * K2 + id.xy * 7., q3 = bend * l * K3 + id.yz * 7.;
  vec4 A2 = textureGrad(uPlan, q2, dx * K2, dy * K2), B2 = textureGrad(uRelief, q2, dx * K2, dy * K2), A3 = vec4(.36, .14, .33, .063), B3 = vec4(.5, .5, .087, .905);
  if (near > 0.) { A3 = mix(A3, textureGrad(uPlan, q3, bend * dx * K3, bend * dy * K3), near); B3 = mix(B3, textureGrad(uRelief, q3, bend * dx * K3, bend * dy * K3), near); }
  float dark = smoothstep(.45, .55, m.g + n1 * .10 + n2 * .07 + n3 * .05 * near + (id.z - .5) * .05); Land o; o.settled = smoothstep(.50, .78, m.r + n1 * .32 + n2 * .18 + (id.x - .5) * .20) * (1. - .7 * dark);
  o.base = mix(roof(fract(id.y * .9 + m.b * .35)), vec3(.330, .250, .180), .45) * mix(1., A2.r / .358, .85) * mix(1., A3.r / .36, .7 * near) * (.62 + .76 * m.b) * (.72 + .56 * id.z);
  o.base = mix(o.base, vec3(.092, .072, .066) * (.8 + 1.2 * m.b), dark * .86);
  vec3 a3 = a * bend[0].x + b * bend[1].x, b3 = a * bend[0].y + b * bend[1].y; o.tilt = (a * (B2.x * 2. - 1.) + b * (B2.y * 2. - 1.)) * .55 + (a3 * (B3.x * 2. - 1.) + b3 * (B3.y * 2. - 1.)) * .7 * near + (a * n2 + b * n3) * .30; o.shade = B2.a * mix(1., B3.a, near);
  // Streets where people settled, thin veins along old boundaries, and single lamps scattered everywhere else.
  vec3 h = hash(ivec3(ivec2(floor(l * 230.)), int(id.z * 900.))); vec2 spot = fract(l * 230.) - .25 - .5 * h.xy; float size = .00030 + .00045 * h.x * h.y, soft = size * size + px * px * .22;
  float vein = band(edge, .00016, px) * smoothstep(-.02, .14, n3 + n2 * .5), spark = step(h.z, .015 + .34 * o.settled) * exp(-dot(spot, spot) / (52900. * soft)) * size * size / soft * 6.;
  o.lamp = mix(RUST, AMBER, clamp(id.y * 1.5 - .1 + n2 * 2., 0., 1.)) * ((A2.a * A2.a * 1.1 + A3.a * A3.a * near * 2.4 + B2.z * .55 + B3.z * near * 1.5) * o.settled * (.25 + 1.5 * id.x) + vein * o.settled * 1.6 + spark * (.4 + .9 * h.y)); return o;
}

/** Radiance leaving the ground at p toward v; everything is in the planet's own turning frame. */
vec3 ground(vec3 p, vec3 s, vec3 v, vec3 gx, vec3 gy, float cover, out float town) {
  float px = max(length(gx), length(gy)), mu = dot(p, s), open = 1., shade = 0.; vec3 lamps = GOLD * highways(p, gx, gy) * 4.2, alb = vec3(0.), tilt = vec3(0.), id = vec3(.5);
  // From the youngest ring down, each covers what lies beneath it; whatever is still open is country.
  ivec4 ids = ivec4(textureLod(uRingMap, p, 0.) * 255. + .5); town = 0.;
  for (int k = 3; k >= 0 && open > .01; k--) { if (ids[k] == 0) continue; Town o = ringCity(ids[k] - 1, p, gx, gy); float c = o.claim * open; lamps += o.lamp * open; alb += o.base * c; tilt += o.tilt * c; shade += o.shade * c; town += .8 * c; open -= c; }
  if (open > .01) { Land o = country(p, gx, gy, px, id); lamps += o.lamp * open; alb += o.base * open; tilt += o.tilt * open; shade += o.shade * open; town += o.settled * .35 * open; }

  // Sunlight, sky light, and the faint warmth the city throws back on itself at night.
  vec3 n = normalize(p + tilt), sun = sunThrough(0., mu) * uSunPower * cover; float nl = max(0., dot(n, s)) * smoothstep(-.03, .05, mu);
  vec3 sky = uSunPower * vec3(.038, .056, .088) * smoothstep(-.16, .42, mu) * mix(.55, 1., cover) + vec3(.66, .74, 1.02);
  vec3 col = alb / PI * (sun * nl * mix(1., shade, .5) + sky * shade); float nh = max(0., dot(normalize(mix(p, n, .5)), normalize(s + v))), nv = max(.02, dot(p, v));
  col += sun * max(0., mu) * ggx(nh, .34) * .06 * .25 / max(.12, nv);
  return col + lamps * smoothstep(.065, -.075, mu + (id.z - .5) * .05) * uLamps;
}

void main() {
  vec3 rd = normalize(vDir), ro = uEye; float b = dot(ro, rd), c = dot(ro, ro), dA = b * b - c + RA * RA, sunCos = dot(rd, uSun);
  vec3 far = textureCube(uSky, rd).rgb * uSkyGain; float ang = acos(clamp(sunCos, -1., 1.));
  vec3 star = uSunDisc * vec3(1., .95, .86) * uSunPower * (52. * smoothstep(.0068, .0056, ang) + .30 * exp(-ang * 46.) + .022 * exp(-ang * 9.));
  // Hit points and their screen footprint are found before any branch so texture filtering stays exact at the limb.
  float dG = b * b - c + 1., dC = b * b - c + RC * RC, tg = -b - sqrt(max(dG, 0.)), tc = -b - sqrt(max(dC, 0.));
  vec3 pg = normalize(ro + rd * tg), pc = normalize(ro + rd * tc), gx = uSpin * dFdx(pg), gy = uSpin * dFdy(pg), cx = uDrift * dFdx(pc), cy = uDrift * dFdy(pc);
  if (dA <= 0. || -b + sqrt(dA) < 0.) { gl_FragColor = vec4(far + star, 1.); return; }
  bool hit = dG > 0. && tg > 0.; float t0 = max(0., -b - sqrt(dA)), t1 = hit ? tg : -b + sqrt(dA), jitter = ign(gl_FragCoord.xy);

  // Air between the eye and whatever lies behind it.
  vec3 thick = vec3(0.), air = vec3(0.); float phR = .0596831 * (1. + sunCos * sunCos), g = .80, phM = .0795775 * (1. - g * g) / pow(1. + g * g - 2. * g * sunCos, 1.5), last = t0; const int STEPS = 12;
  for (int k = 0; k < STEPS; k++) {
    float x = (float(k) + 1.) / float(STEPS), t = t0 + (t1 - t0) * (hit ? 1. - pow(1. - x, 1.8) : x), dt = t - last; vec3 q = ro + rd * (last + dt * (.3 + .4 * jitter)); last = t;
    float r = length(q), h = max(0., r - 1.), dR = exp(-h / HR), dM = exp(-h / HM), mu = dot(q, uSun) / r; vec3 loss = BR * dR + BM * HAZE * dM + BO * max(0., 1. - abs(h - .015) / .008), lit = sunThrough(h, mu) * (.34 + .66 * smoothstep(-.02, .34, mu)) * mix(vec3(1.50, .88, .72), vec3(1.), smoothstep(-.02, .42, mu));
    vec3 through = exp(-(thick + loss * dt * .5)); thick += loss * dt;
    air += through * dt * (lit * (BR * vec3(.80, .74, .74) * dR * phR + BM * vec3(4.6, 4.3, 4.3) * dM * phM) + sunThrough(h + .004, mu + .03) * smoothstep(-.12, .30, mu) * (BR * vec3(1., 1., 1.) * dR * .022 + BM * dM * vec3(.0300, .0282, .0280)));
  }
  air *= uSunPower; vec3 trans = exp(-thick), col = far + star, sg = uSpin * uSun; float town = 0.;

  if (hit) {
    vec3 p = uSpin * pg; float mu = dot(pg, uSun);
    vec3 over = uDrift * normalize(pg + uSun * min(.0034 / max(mu, .07), .035)); float cover = mix(1., .16, deck(over, cx, cy));
    col = ground(p, sg, -(uSpin * rd), gx, gy, cover, town);
  }
  if (dC > 0. && tc > 0.) {
    vec3 q = uDrift * pc; float mu = dot(pc, uSun), d = deck(q, cx, cy), nv = max(.10, -dot(pc, rd)); vec3 along = normalize(uSun - pc * mu + 1e-4);
    float lee = deck(uDrift * normalize(pc + along * .0050), cx, cy), wide = smoothstep(.63, .97, textureGrad(uClouds, uDrift * normalize(pc + along * .0125), cx, cy).r);
    float relief = clamp(.70 + (d - lee) * .85 + (d - wide) * .35, .16, 1.35), veil = smoothstep(.56, .90, textureGrad(uClouds, q, cx, cy).g + (textureGrad(uVolume, q * vec3(31., 90., 31.), cx * 31., cy * 31.).r - .5) * .35) * .20;
    vec3 sun = sunThrough(.0036, mu) * uSunPower, white = vec3(1.18, 1.14, 1.20) / PI * (sun * smoothstep(-.06, .10, mu) * (max(mu, 0.) * .88 + .12) * relief + uSunPower * vec3(.050, .078, .108) * smoothstep(-.15, .35, mu));
    vec3 under = textureLod(uMacro, uSpin * pc, 4.5).rgb; white += (vec3(.052, .052, .092) * relief + AMBER * under.r * .030 * (1. - d * .45) * uLamps) * smoothstep(.10, -.14, mu);
    float a = 1. - exp(-d * 2.7 / nv - veil * .55 / max(nv, .45));
    vec3 high = hit ? trans : sqrt(trans); if (!hit) { col = mix(col, white, a * .8); } else col = mix(col, white, a);
  }
  float dusk = smoothstep(.04, -.10, dot(hit ? pg : normalize(ro - rd * b), uSun));
  col = col * trans + air + vec3(1., .62, .40) * town * dusk * (1. - trans.b) * .022 * uLamps;
  if (!hit) { float low = sqrt(max(0., c - b * b)) - 1.; col += vec3(.030, .048, .125) * exp(-max(low, 0.) / .0050) * dusk; }
  gl_FragColor = vec4(min(col, vec3(420.)), 1.);
}`;

/**
 * Tessera, the city planet, together with the sky behind it. It is traced per pixel, so the limb is
 * exact at any distance. Place the viewer with `observer` in planet radii from its centre.
 */
export class Planet {
  constructor(renderer, { volume, sunPower = 10 } = {}) {
    this.bakes = [bakeMacro(renderer), bakeClouds(renderer), bakeSky(renderer)];
    const [plan, relief] = createCityTile(), maps = createCityMaps();
    this.uniforms = {
      uMacro: { value: this.bakes[0].texture }, uClouds: { value: this.bakes[1].texture }, uSky: { value: this.bakes[2].texture }, uPlan: { value: plan }, uRelief: { value: relief }, uTrans: { value: createTransmittance() }, uVolume: { value: volume },
      uRingMap: { value: maps.ringMap }, uRoadMap: { value: maps.roadMap }, uRings: { value: maps.rings }, uRoads: { value: maps.roads },
      uEye: { value: new THREE.Vector3(0, 1.045, 0) }, uSun: { value: new THREE.Vector3(0, 0, 1) }, uSpin: { value: new THREE.Matrix3() }, uDrift: { value: new THREE.Matrix3() },
      uSunPower: { value: sunPower }, uSunDisc: { value: 1 }, uLamps: { value: 1 }, uSkyGain: { value: 1 },
    };
    const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.mesh = new THREE.Mesh(tri, new THREE.ShaderMaterial({
      uniforms: this.uniforms, depthWrite: false, depthFunc: THREE.LessEqualDepth, fragmentShader: FRAG,
      vertexShader: 'varying vec3 vDir; void main(){ vec4 v=inverse(projectionMatrix)*vec4(position.xy,1.,1.); vDir=transpose(mat3(viewMatrix))*(v.xyz/v.w); gl_Position=vec4(position.xy,1.,1.); }',
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.name = 'tessera';
    this.pole = new THREE.Quaternion(); this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._y = new THREE.Vector3(0, 1, 0);
    this.turn(0);
  }
  get observer() { return this.uniforms.uEye.value; }
  get sun() { return this.uniforms.uSun.value; }

  /** Rotate the globe and its weather. `pole` tilts the planet so a chosen region faces the viewer. */
  turn(angle, drift = angle * 1.18) {
    const set = (m, a) => m.setFromMatrix4(this._m.makeRotationFromQuaternion(this._q.setFromAxisAngle(this._y, a).multiply(this.pole)));
    set(this.uniforms.uSpin.value, angle); set(this.uniforms.uDrift.value, drift);
  }
  dispose() { this.bakes.forEach((b) => b.dispose()); this.mesh.geometry.dispose(); this.mesh.material.dispose(); for (const k of ['uPlan', 'uRelief', 'uTrans', 'uRingMap', 'uRoadMap', 'uRings', 'uRoads']) this.uniforms[k].value.dispose(); }
}

/** Point stars with a natural spread of brightness and temperature, hidden behind the planet and its air. */
export function createStars(planet, count = 9000) {
  const r = rng(90210), pos = new Float32Array(count * 3), col = new Float32Array(count * 4);
  for (let k = 0; k < count; k++) {
    let z = r() * 2 - 1, a = r() * Math.PI * 2, q = Math.sqrt(1 - z * z), p = [Math.cos(a) * q, z, Math.sin(a) * q];
    if (k % 3 === 0) { const n = [0.42, 0.78, -0.46], l = Math.hypot(...n), h = p.reduce((s, v, i) => s + (v * n[i]) / l, 0), keep = h * 0.18; p = p.map((v, i) => v - (n[i] / l) * (h - keep)); const m = Math.hypot(...p); p = p.map((v) => v / m); }
    pos.set(p, k * 3);
    const mag = Math.min(1, 0.012 / (r() * 0.985 + 0.004) ** 0.78), t = r(), tint = t < 0.22 ? [1, 0.72, 0.5] : t < 0.6 ? [1, 0.94, 0.86] : t < 0.85 ? [0.86, 0.92, 1] : [0.66, 0.78, 1];
    col.set([...tint, mag], k * 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aStar', new THREE.BufferAttribute(col, 4));
  const uniforms = { uEye: planet.uniforms.uEye, uPx: { value: 1 }, uGain: { value: 1 } };
  const m = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`attribute vec4 aStar; uniform vec3 uEye; uniform float uPx,uGain; varying vec3 vC;
      void main(){ vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=vec4(p.xy,p.w*.999999,p.w);
        float b=dot(uEye,position), clear=b>0. ? 1. : smoothstep(1.004,1.030,sqrt(max(0.,dot(uEye,uEye)-b*b))), m=aStar.w;
        gl_PointSize=(2.6+2.6*sqrt(m))*uPx; vC=aStar.rgb*(.05+m*2.6)*clear*uGain; if(clear<=0.) gl_Position=vec4(2.,2.,2.,1.); }`,
    fragmentShader: 'varying vec3 vC; void main(){ vec2 d=gl_PointCoord*2.-1.; float f=dot(d,d); gl_FragColor=vec4(vC*exp(-f*4.6)*step(f,1.),1.); }',
  });
  const stars = new THREE.Points(g, m); stars.frustumCulled = false; stars.renderOrder = 3; stars.name = 'stars';
  return stars;
}
