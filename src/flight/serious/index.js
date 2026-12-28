import { silhouette } from '../../showroom/icons.js';
import scoreUrl from '../sounds/score.m4a?inline';
import engineUrl from '../sounds/engine.m4a?inline';
import capitalUrl from '../sounds/capital.m4a?inline';
import washUrl from '../sounds/wash.m4a?inline';
import ignitionUrl from '../sounds/ignition.m4a?inline';
import css from './style.css?inline';
import { World } from './world.js';

const MANNER = { sirocco: 'Balanced', mistral: 'Fast and nimble', zonda: 'Heavy and steady' };

/** The original fleet: plated warships under a hard sun. */
export default {
  World, css, theme: '#05070a', opening: 'Preparing materials',
  sounds: { scoreUrl, engineUrl, capitalUrl, washUrl, ignitionUrl },
  manner: (id) => MANNER[id], type: (ship) => ship.spec.type,
  /** Lanes keep moving behind the ship while the player chooses. */
  liveMenu: true,
  /** The ship's outline, tinted by the page to show which one is chosen. */
  icon(world, ship) {
    const view = ship.spec.icon, { x, y, z } = ship.size;
    const scale = view === 'front' ? Math.min(58 / x, 40 / y) : Math.min(54 / x, 42 / z);
    const c = silhouette(world.renderer, ship, view, scale * 2), mark = document.createElement('i');
    mark.style.cssText = `--mark:url(${c.toDataURL()});width:${c.width / 2}px;height:${c.height / 2}px`;
    return { mark, className: `icon ${view}` };
  },
};
