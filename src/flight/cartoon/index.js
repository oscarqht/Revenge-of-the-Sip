import scoreUrl from './sounds/score.m4a?inline';
import engineUrl from './sounds/engine.m4a?inline';
import capitalUrl from './sounds/capital.m4a?inline';
import washUrl from './sounds/wash.m4a?inline';
import ignitionUrl from './sounds/ignition.m4a?inline';
import impactUrl from './sounds/impact.m4a?inline';
import css from './style.css?inline';
import { VIEWS, World } from './world.js';

const MANNER = { sirocco: 'Balanced', mistral: 'Agile', zonda: 'Steady' };
const TYPE = { sirocco: 'Spoon fighter', mistral: 'Sugar-tong interceptor', zonda: 'Condensed milk bomber' };

/** The breakfast fleet: painted, inked and out for dessert. */
export default {
  World, css, theme: '#211637', opening: 'Boarding the Kopi Squadron',
  sounds: { scoreUrl, engineUrl, capitalUrl, washUrl, ignitionUrl, impactUrl },
  manner: (id) => MANNER[id], type: (ship) => TYPE[ship.id],
  /** The menu shows one ship against a comic burst, with the traffic held still behind it. */
  liveMenu: false,
  icon: (world, ship) => ({ mark: world.picture.portrait(ship, VIEWS[ship.id].berth), className: 'icon' }),
};
