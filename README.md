# Fleet showroom

A standalone page for reviewing the first fleet and the city planet before gameplay work starts. Twelve ships, six to a side, and one planet, all built in code with Three.js. No model or texture files are downloaded.

## Run it

```sh
npm install --include=dev
npm run dev        # work on it
npm run build      # one self-contained file: dist/index.html, opens without a server
npm test           # geometry, scale, silhouette and tiling checks
npm run verify     # drives the built page in desktop Chrome, writes outputs/browser-verification.txt
npm run capture    # stills and walkthrough into outputs/ (needs ffmpeg)
```

Drag to rotate, scroll to zoom. Keys: `1`–`6` allied ships, `Shift` + `1`–`6` enemy ships, `7` planet, `8` fleet, arrows and `+`/`-` move the camera, `R` auto-rotate, `S` scale, `H` hide panels. `#hollow-crown` and similar addresses open an asset directly.

## Use the assets in the game

Everything under `src/assets` is independent of the showroom page.

```js
import { AssetKit, assembleShip, byId, frame, Planet, createStars } from './src/assets/index.js';

const kit = new AssetKit();                          // shared textures, once per renderer
const ship = assembleShip(byId('sirocco'), kit);     // THREE.Group in metres, +y up, nose toward -z
scene.add(ship.group);

ship.sockets.pilot;          // seat position for a Captain Kopi pilot (Sirocco, Mistral, Zonda)
ship.sockets.gunL;           // muzzles, engines and spinal guns are named too
ship.throttle.value = 0.4;   // exhaust brightness
ship.lamps.value = 0;        // windows and running lights

const sunInShipSpace = sun.clone().applyQuaternion(ship.group.quaternion.clone().invert());
ship.shadow.render(renderer, sunInShipSpace, 2048);  // redraws only when the angle changes

const planet = new Planet(renderer, { volume: kit.volume });
planet.observer.set(0, 1.05, 0);                     // viewer position in planet radii
planet.sun.copy(sun);
frame.uTime.value = seconds;                         // drives strobes and exhaust flicker
```

The first `DirectionalLight` in the scene is treated as the sun and receives the ship shadows. Ships have no collision meshes or distance models yet; both belong to the gameplay phase.

## Where things are

| Path | What |
| --- | --- |
| `src/assets/ships` | One file per ship |
| `src/assets/core` | Hull, fittings, materials, shadows |
| `src/assets/planet` | Ring cities and roads, city tile, atmosphere, clouds, stars |
| `src/showroom` | Page, camera, lighting, fleet layouts |
