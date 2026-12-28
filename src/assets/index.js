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
const hostile = { stencil: [0.12, 0.15, 0.195], bare: [0.38, 0.385, 0.407], warm: [1, 0.83, 0.56], cool: [0.72, 0.84, 1] };

/**
 * The first fleet, in gallery order: six allied ships led by the player's, then six enemy ships from the smallest up.
 *   type, icon, quarter    display name, silhouette and opening azimuth/elevation in degrees
 *   look    surface tile, tile sizes in metres (hull, machinery), grime scale and lamp colours
 *   views   close-ups: a point on the ship in metres, the direction to look from, and the width to frame
 */
export const FLEET = [
  {
    id: 'sirocco', name: 'Sirocco', role: 'Player strike fighter', fleet: 'allied', seed: 5, build: sirocco, icon: 'front',
    type: 'Split-wing fighter', quarter: [-25, 10],
    about: 'Four scarlet wings open into an X around the cockpit. A long cannon runs along each tip, clear of the four drive nozzles.',
    look: { ...allied, surface: 'fighter', metres: 4, mech: 3, grain: 0.11, windowPower: 0 },
    views: [
      { id: 'cockpit', label: 'Cockpit', at: [0, 0.7, -3], from: [-0.7, 0.55, -0.8], span: 5.3 },
      { id: 'engines', label: 'Engines', at: [0, 0, 5.4], from: [-0.48, 0.3, 1], span: 8.8 },
      { id: 'gun', label: 'Wing gun', at: [-7.38, 3, 0.7], from: [-0.93, 0.36, -0.74], span: 7.6 },
    ],
  },
  {
    id: 'mistral', name: 'Mistral', role: 'Allied interceptor', fleet: 'allied', seed: 6, build: mistral, icon: 'top',
    type: 'Delta interceptor', quarter: [-43, 21],
    about: 'The needle nose sits inside a single turbine intake. Two teal-tipped fins rise from the swept delta, close to the engine.',
    look: { ...allied, surface: 'fighter', metres: 3.6, mech: 2.8, grain: 0.13, windowPower: 0 },
    views: [
      { id: 'cockpit', label: 'Cockpit', at: [0, 0.4, -2.2], from: [-0.75, 0.5, -0.75], span: 5 },
      { id: 'intake', label: 'Intake', at: [0, 0.2, 0.4], from: [-0.62, 0.3, -0.95], span: 5 },
      { id: 'engines', label: 'Engine', at: [0, 0.4, 4.6], from: [-0.55, 0.32, 0.95], span: 7 },
    ],
  },
  {
    id: 'zonda', name: 'Zonda', role: 'Allied heavy bomber', fleet: 'allied', seed: 21, build: zonda, icon: 'top',
    type: 'Twin-boom bomber', quarter: [-47, 28],
    about: 'A glass flight pod rides ahead of two long drive booms. Four torpedoes hang below the crossbeam, between the exposed trusses.',
    look: { ...allied, surface: 'fighter', metres: 4, mech: 3, grain: 0.085, windowPower: 0 },
    views: [
      { id: 'nose', label: 'Glass nose', at: [0, 0.1, -9.2], from: [-0.75, 0.38, -0.9], span: 9 },
      { id: 'torpedoes', label: 'Torpedoes', at: [-2.6, -0.8, 0], from: [-0.5, -0.42, -0.9], span: 12 },
      { id: 'engines', label: 'Drive booms', at: [-5.6, 0.3, 8.8], from: [-0.63, 0.48, 0.82], span: 13 },
    ],
  },
  {
    id: 'tramontane', name: 'Tramontane', role: 'Allied flak corvette', fleet: 'allied', seed: 22, build: tramontane, icon: 'top',
    type: 'Flak corvette', quarter: [-36, 23],
    about: 'The shortest of the three arrowheads has a low forward bridge. Paired flak towers cover the space above and below its broad stern.',
    look: { ...allied, surface: 'capital', metres: 40, mech: 10, grain: 0.022, windowPower: 3.2, grime: 0.5 },
    views: [
      { id: 'wheel', label: 'Flak tower', at: [-18.4, 12, 15], from: [-0.7, 0.52, -0.8], span: 24 },
      { id: 'bridge', label: 'Bridge', at: [0, 8, -9], from: [-0.78, 0.4, -0.8], span: 24 },
      { id: 'engines', label: 'Engines', at: [0, 0.4, 35], from: [-0.55, 0.3, 0.95], span: 28 },
    ],
  },
  {
    id: 'levanter', name: 'Levanter', role: 'Allied frigate', fleet: 'allied', seed: 7, build: levanter, icon: 'top',
    type: 'Escort frigate', quarter: [-50, 22],
    about: 'Twin guns rise in steps above the bow. A fighter can dock on either shoulder of the wedge while a search array scans below the keel.',
    look: { ...allied, surface: 'capital', metres: 64, mech: 18, grain: 0.012, windowPower: 3.2, grime: 0.55 },
    views: [
      { id: 'bridge', label: 'Bridge', at: [2, 20, 8], from: [-0.8, 0.38, -0.8], span: 44 },
      { id: 'dock', label: 'Docked fighter', at: [-21.4, 8, 10], from: [-0.45, 0.76, -0.7], span: 37 },
      { id: 'engines', label: 'Engines', at: [0, 0, 74], from: [-0.55, 0.3, 0.95], span: 84 },
    ],
  },
  {
    id: 'harmattan', name: 'Harmattan', role: 'Allied fleet carrier', fleet: 'allied', seed: 23, build: harmattan, icon: 'top',
    type: 'Fleet carrier', quarter: [-36, 26],
    about: 'Twenty-four fighters line the red flight deck. Beneath the twin catapults, an open hangar runs the length of the carrier. You can fly straight through it.',
    look: { ...allied, surface: 'titan', metres: 190, mech: 130, grain: 0.0018, windowPower: 3.2, grime: 0.45 },
    views: [
      { id: 'deck', label: 'Flight deck', at: [-65, 74, -213], from: [-0.42, 0.68, -0.8], span: 188 },
      { id: 'tunnel', label: 'Hangar tunnel', at: [0, 8, -410], from: [-0.06, 0.035, -1], span: 320 },
      { id: 'island', label: 'Island', at: [0, 150, 230], from: [-0.8, 0.34, -0.8], span: 250 },
    ],
  },
  {
    id: 'caltrop', name: 'Caltrop', role: 'Enemy swarm drone', fleet: 'hostile', seed: 24, build: caltrop, icon: 'front',
    type: 'Scissor drone', quarter: [-37, 18],
    about: 'Two red sensors scan the space between the wingtips. Each tip carries a pair of curved shells around an exposed hinge and two guns.',
    look: { ...hostile, surface: 'fighter', metres: 4.4, mech: 2.2, grain: 0.2, windowPower: 0, grime: 0.24, bump: 0.52 },
    views: [
      { id: 'eye', label: 'Sensor hood', at: [0, 0.39, -0.26], from: [-0.48, 0.45, -1], span: 2.9 },
      { id: 'lance', label: 'Wing hinge', at: [-4.18, 0, -0.54], from: [-0.87, 0.19, -0.57], span: 4.35 },
      { id: 'engines', label: 'Drive', at: [0, 0.09, 0.87], from: [-0.45, 0.24, 1], span: 2.9 },
    ],
  },
  {
    id: 'billhook', name: 'Billhook', role: 'Enemy fighter', fleet: 'hostile', seed: 8, build: billhook, icon: 'front',
    type: 'Hook fighter', quarter: [-34, 17],
    about: 'The hunter keeps its upper blades extended and folds the lower pair aft. Two independent drives let it turn tightly enough to follow a swarm.',
    look: { ...hostile, surface: 'fighter', metres: 5.2, mech: 3, grain: 0.12, windowPower: 0, grime: 0.32, bump: 0.66 },
    views: [
      { id: 'sensors', label: 'Sensors', at: [0, 0.72, -1.91], from: [-0.59, 0.36, -0.96], span: 5.2 },
      { id: 'blade', label: 'Forward hook', at: [-5.63, 1.23, -2.17], from: [-0.97, 0.25, -0.41], span: 9.8 },
      { id: 'engines', label: 'Drives', at: [0, 0, 2.55], from: [-0.36, 0.36, 1], span: 9.5 },
    ],
  },
  {
    id: 'ranseur', name: 'Ranseur', role: 'Enemy missile frigate', fleet: 'hostile', seed: 25, build: ranseur, icon: 'top',
    type: 'Missile transport', quarter: [-140, 25],
    about: 'Four bronze wings carry the weight of a deep cargo keel. A pair of rotary missile launchers sits above the forward wing roots.',
    look: { ...hostile, surface: 'capital', metres: 64, mech: 34, grain: 0.0085, windowPower: 2.7, grime: 0.33, bump: 0.64 },
    views: [
      { id: 'cells', label: 'Missile cells', at: [-30, 20, -59], from: [-0.68, 0.64, -0.82], span: 62 },
      { id: 'lance', label: 'Cargo keel', at: [0, -25, -10], from: [-0.94, -0.32, -0.52], span: 146 },
      { id: 'engines', label: 'Thrusters', at: [-9, -2, 92], from: [-0.46, -0.29, 1], span: 102 },
    ],
  },
  {
    id: 'bardiche', name: 'Bardiche', role: 'Enemy escort cruiser', fleet: 'hostile', seed: 9, build: bardiche, icon: 'top',
    type: 'Winged escort', quarter: [-36, 28],
    about: 'Blue bands wrap around the blunt bow. A raised bridge overlooks the exposed pipes along the spine. Each swept wing carries a twin gun mount.',
    look: { ...hostile, surface: 'titan', metres: 70, mech: 37, grain: 0.011, windowPower: 3.1, grime: 0.74, bump: 0.94 },
    views: [
      { id: 'bow', label: 'Bow armour', at: [0, 5, -213], from: [-0.46, 0.69, -1], span: 160 },
      { id: 'bridge', label: 'Bridge', at: [0, 55, 146], from: [-0.92, 0.46, -0.62], span: 102 },
      { id: 'battery', label: 'Wing battery', at: [-74, 20, 145], from: [-0.54, 0.7, -1], span: 106 },
    ],
  },
  {
    id: 'portcullis', name: 'Portcullis', role: 'Enemy drone carrier', fleet: 'hostile', seed: 26, build: portcullis, icon: 'side',
    type: 'Drone carrier', quarter: [-33, 25],
    about: 'A bright gallery wraps around the tapered bow. Drone squadrons launch from the waist between two banks of curved armour, below the high stern bridge.',
    look: { ...hostile, surface: 'titan', metres: 143, mech: 87, grain: 0.0024, windowPower: 3.2, grime: 0.38, bump: 0.74 },
    views: [
      { id: 'racks', label: 'Drone docks', at: [-115, 31, 35], from: [-1, 0.15, -0.19], span: 171 },
      { id: 'gatehouse', label: 'Bow gallery', at: [-44, 2, -375], from: [-0.84, 0.32, -0.78], span: 295 },
      { id: 'spikes', label: 'Stern bridge', at: [0, 193, 235], from: [-0.72, 0.32, -0.74], span: 334 },
    ],
  },
  {
    id: 'hollow-crown', name: 'Hollow Crown', role: 'Enemy flagship', fleet: 'hostile', seed: 10, build: hollowCrown, icon: 'top',
    type: 'Droid mothership', quarter: [-22, 22],
    about: 'A command sphere hangs in the open centre of the fleet’s largest ship. Two flight decks face each other across the break in its armoured ring.',
    look: { ...hostile, surface: 'titan', metres: 242, mech: 128, grain: 0.0014, windowPower: 3.1, grime: 0.24, bump: 0.55 },
    views: [
      { id: 'citadel', label: 'Command sphere', at: [0, 58, 0], from: [-0.23, 0.5, -1], span: 570 },
      { id: 'spires', label: 'Launch bays', at: [213, 0, -595], from: [-0.8, 0.19, -0.68], span: 470 },
      { id: 'prow', label: 'Relay towers', at: [0, 177, 640], from: [-0.78, 0.49, 0.91], span: 512 },
    ],
  },
];

export const byId = (id) => FLEET.find((s) => s.id === id);
export { AssetKit, assembleShip, LAYER } from './core/ship.js';
export { Planet, createStars } from './planet/planet.js';
export { frame } from './core/materials.js';
