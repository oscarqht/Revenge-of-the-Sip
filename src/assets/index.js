import { sirocco } from './ships/sirocco.js';
import { mistral } from './ships/mistral.js';
import { zonda } from './ships/zonda.js';
import { tramontane } from './ships/tramontane.js';
import { levanter } from './ships/levanter.js';
import { harmattan } from './ships/harmattan.js';
import { caltrop } from './ships/caltrop.js';
import { billhook } from './ships/billhook.js';
import { ranseur } from './ships/ranseur.js';
import { bardiche } from './ships/bardiche.js';
import { portcullis } from './ships/portcullis.js';
import { hollowCrown } from './ships/hollowcrown.js';

const allied = { stencil: [0.05, 0.055, 0.065], bare: [0.42, 0.41, 0.395], warm: [1, 0.72, 0.42], cool: [0.78, 0.9, 1] };
const hostile = { stencil: [0.3, 0.05, 0.025], bare: [0.34, 0.32, 0.3], warm: [1, 0.44, 0.15], cool: [1, 0.66, 0.34] };

/**
 * The first fleet, in gallery order: six allied ships led by the player's, then six enemy ships from the smallest up.
 *   icon    the angle that reads best as a silhouette
 *   look    surface tile, tile sizes in metres (hull, machinery), grime scale and lamp colours
 *   views   close-ups: a point on the ship in metres, the direction to look from, and the width to frame
 */
export const FLEET = [
  {
    id: 'sirocco', name: 'Sirocco', role: 'Player strike fighter', fleet: 'allied', seed: 5, build: sirocco, icon: 'top',
    about: 'Forward-raked wings carry a long gun on each tip. Saffron bands pick out the player’s ship in a crowded sky.',
    look: { ...allied, surface: 'fighter', metres: 4, mech: 3, grain: 0.11, windowPower: 0 },
    views: [{ id: 'cockpit', label: 'Cockpit', at: [0, 0.7, -3.0], from: [-0.7, 0.55, -0.8], span: 6 }, { id: 'engines', label: 'Engines', at: [0, 0.3, 5.4], from: [-0.6, 0.38, 0.9], span: 8.5 }, { id: 'gun', label: 'Wing gun', at: [-6.3, -0.4, -2.4], from: [-0.85, 0.42, -0.62], span: 7 }],
  },
  {
    id: 'mistral', name: 'Mistral', role: 'Allied interceptor', fleet: 'allied', seed: 6, build: mistral, icon: 'top',
    about: 'A needle nose runs through an annular intake, held inside a closed diamond of joined wings.',
    look: { ...allied, surface: 'fighter', metres: 3.6, mech: 2.8, grain: 0.13, windowPower: 0 },
    views: [{ id: 'cockpit', label: 'Cockpit', at: [0, 0.4, -2.2], from: [-0.75, 0.5, -0.75], span: 5 }, { id: 'intake', label: 'Intake', at: [0, 0.2, 0.4], from: [-0.62, 0.3, -0.95], span: 5 }, { id: 'engines', label: 'Engine', at: [0, 0.4, 4.6], from: [-0.55, 0.32, 0.95], span: 7 }],
  },
  {
    id: 'zonda', name: 'Zonda', role: 'Allied heavy bomber', fleet: 'allied', seed: 21, build: zonda, icon: 'top',
    about: 'Two long engine booms carry the wing, and the crew ride in a glass-nosed pod between them. Four heavy torpedoes hang in the gaps.',
    look: { ...allied, surface: 'fighter', metres: 4, mech: 3, grain: 0.085, windowPower: 0 },
    views: [{ id: 'nose', label: 'Glass nose', at: [0, 0.1, -9.2], from: [-0.75, 0.38, -0.9], span: 9 }, { id: 'torpedoes', label: 'Torpedoes', at: [-2.6, -0.8, 0], from: [-0.5, -0.42, -0.9], span: 12 }, { id: 'engines', label: 'Engines', at: [-3.4, 1.2, 12], from: [-0.6, 0.36, 0.9], span: 14 }],
  },
  {
    id: 'tramontane', name: 'Tramontane', role: 'Allied flak corvette', fleet: 'allied', seed: 22, build: tramontane, icon: 'side',
    about: 'Two great wheels stand on either side of the hull. Each carries twenty flak mounts around its rim, so fighters find no blind side.',
    look: { ...allied, surface: 'capital', metres: 40, mech: 10, grain: 0.022, windowPower: 3.2, grime: 0.5 },
    views: [{ id: 'wheel', label: 'Gun wheel', at: [-10.4, 1, 2], from: [-0.92, 0.24, -0.42], span: 40 }, { id: 'bridge', label: 'Bridge', at: [0, 8, -9], from: [-0.78, 0.4, -0.8], span: 24 }, { id: 'engines', label: 'Engines', at: [0, 0.4, 35], from: [-0.55, 0.3, 0.95], span: 28 }],
  },
  {
    id: 'levanter', name: 'Levanter', role: 'Allied frigate', fleet: 'allied', seed: 7, build: levanter, icon: 'top',
    about: 'A raked keel and two outriggers. Fighters dock on the open pylons between them, so its size reads at a glance.',
    look: { ...allied, surface: 'capital', metres: 64, mech: 18, grain: 0.012, windowPower: 3.2, grime: 0.55 },
    views: [{ id: 'bridge', label: 'Bridge', at: [2, 18, 10], from: [-0.8, 0.34, -0.8], span: 52 }, { id: 'dock', label: 'Docked fighter', at: [-20, 2, 15], from: [-0.55, 0.62, -0.7], span: 42 }, { id: 'engines', label: 'Engines', at: [0, 0, 74], from: [-0.55, 0.3, 0.95], span: 84 }],
  },
  {
    id: 'harmattan', name: 'Harmattan', role: 'Allied fleet carrier', fleet: 'allied', seed: 23, build: harmattan, icon: 'top',
    about: 'Two hulls share one flight deck. The tunnel between them is the hangar, open from bow to stern, and forty fighters wait above it.',
    look: { ...allied, surface: 'titan', metres: 190, mech: 130, grain: 0.0018, windowPower: 3.2, grime: 0.45 },
    views: [{ id: 'deck', label: 'Flight deck', at: [-60, 74, -230], from: [-0.42, 0.52, -0.8], span: 230 }, { id: 'tunnel', label: 'Hangar tunnel', at: [0, 6, -380], from: [-0.2, 0.02, -1], span: 400 }, { id: 'island', label: 'Island', at: [0, 150, 230], from: [-0.8, 0.34, -0.8], span: 250 }],
  },
  {
    id: 'caltrop', name: 'Caltrop', role: 'Enemy swarm drone', fleet: 'hostile', seed: 24, build: caltrop, icon: 'front',
    about: 'Four spikes around one burning eye. However it tumbles, a point is always aimed at you.',
    look: { ...hostile, surface: 'fighter', metres: 3, mech: 2.2, grain: 0.2, windowPower: 0, grime: 0.35 },
    views: [{ id: 'eye', label: 'Eye', at: [0, 0, -1.3], from: [-0.7, 0.3, -0.9], span: 3.6 }, { id: 'lance', label: 'Lance', at: [0, 0.05, -2.8], from: [-0.92, 0.2, -0.45], span: 4.6 }, { id: 'engines', label: 'Engines', at: [0, 0.2, 1.1], from: [-0.5, 0.32, 0.95], span: 5 }],
  },
  {
    id: 'billhook', name: 'Billhook', role: 'Enemy fighter', fleet: 'hostile', seed: 8, build: billhook, icon: 'side',
    about: 'A crewless reactor pod between a swept crest and a hooked keel blade. Enemy hulls stand tall where allied hulls lie flat.',
    look: { ...hostile, surface: 'fighter', metres: 4, mech: 3, grain: 0.12, windowPower: 0, grime: 0.4 },
    views: [{ id: 'sensors', label: 'Sensor slits', at: [0, 0, -1.9], from: [-0.75, 0.16, -0.85], span: 5.4 }, { id: 'blade', label: 'Hook blade', at: [0, -4.2, -2.6], from: [-0.95, 0.12, -0.42], span: 8.5 }, { id: 'engines', label: 'Engines', at: [0, 0, 3.2], from: [-0.62, 0.3, 0.92], span: 7 }],
  },
  {
    id: 'ranseur', name: 'Ranseur', role: 'Enemy missile frigate', fleet: 'hostile', seed: 25, build: ranseur, icon: 'side',
    about: 'An upright trident. Missile cells cover both faces of its two curved tines, with a steel lance between them.',
    look: { ...hostile, surface: 'capital', metres: 72, mech: 34, grain: 0.0085, windowPower: 3.4, grime: 0.5 },
    views: [{ id: 'cells', label: 'Missile cells', at: [0, 54, 8], from: [-0.94, 0.16, -0.36], span: 84 }, { id: 'lance', label: 'Lance', at: [0, 0, -112], from: [-0.85, 0.22, -0.6], span: 100 }, { id: 'engines', label: 'Engines', at: [0, 4, 88], from: [-0.62, 0.26, 0.92], span: 62 }],
  },
  {
    id: 'bardiche', name: 'Bardiche', role: 'Enemy escort cruiser', fleet: 'hostile', seed: 9, build: bardiche, icon: 'side',
    about: 'A spinal gun runs the length of the hull above an axe-blade keel. Its radiator fins climb toward the stern.',
    look: { ...hostile, surface: 'capital', metres: 84, mech: 60, grain: 0.0042, windowPower: 3.4, grime: 0.5 },
    views: [{ id: 'gun', label: 'Spinal gun', at: [0, 2, -262], from: [-0.8, 0.22, -0.72], span: 130 }, { id: 'fins', label: 'Radiator fins', at: [0, 62, 90], from: [-0.8, 0.42, -0.62], span: 210 }, { id: 'keel', label: 'Keel blade', at: [0, -96, -70], from: [-0.92, -0.08, -0.5], span: 230 }],
  },
  {
    id: 'portcullis', name: 'Portcullis', role: 'Enemy drone carrier', fleet: 'hostile', seed: 26, build: portcullis, icon: 'side',
    about: 'A castle gate hung from a spine. Caltrop drones wait in racks between the bars, and the empty bays show where some have launched.',
    look: { ...hostile, surface: 'titan', metres: 170, mech: 110, grain: 0.0024, windowPower: 3.6, grime: 0.45 },
    views: [{ id: 'racks', label: 'Drone racks', at: [-40, 28, -90], from: [-0.92, 0.1, -0.42], span: 170 }, { id: 'gatehouse', label: 'Gatehouse', at: [0, 215, -312], from: [-0.75, 0.25, -0.85], span: 230 }, { id: 'spikes', label: 'Spikes', at: [-30, -165, -40], from: [-0.85, -0.22, -0.55], span: 270 }],
  },
  {
    id: 'hollow-crown', name: 'Hollow Crown', role: 'Enemy flagship', fleet: 'hostile', seed: 10, build: hollowCrown, icon: 'front',
    about: 'A cleft lance driven through a broken ring. A citadel rises in the gap, and a city of spires hangs beneath the keel.',
    look: { ...hostile, surface: 'titan', metres: 200, mech: 150, grain: 0.0014, windowPower: 3.6, grime: 0.45 },
    views: [{ id: 'citadel', label: 'Citadel', at: [0, 260, 180], from: [-0.8, 0.2, -0.8], span: 430 }, { id: 'spires', label: 'Spires', at: [0, -170, 30], from: [-0.85, -0.2, -0.62], span: 480 }, { id: 'prow', label: 'Prow gun', at: [0, 0, -760], from: [-0.72, 0.12, -0.82], span: 380 }],
  },
];

export const byId = (id) => FLEET.find((s) => s.id === id);
export { AssetKit, assembleShip, LAYER } from './core/ship.js';
export { Planet, createStars } from './planet/planet.js';
export { frame } from './core/materials.js';
