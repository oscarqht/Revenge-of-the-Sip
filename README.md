# Captain Kopi: Revenge of the Sip

Fly above the city planet Tessera in two versions of the same free-flight demo. **Serious** puts you among the showroom’s armoured warships. In **Cartoon**, join the Kopi Squadron and weave through the Dessert Raiders.

[Play Serious](https://azure-onyx-m8ex.here.now/?version=serious) · [Play Cartoon](https://azure-onyx-m8ex.here.now/?version=cartoon) · [Open the fleet showroom](https://gentle-portal-kc7f.here.now/)

[![Choose a version of Captain Kopi. Serious shows Sirocco flying past Bardiche. Cartoon shows Mistral approaching the Donut Queen.](docs/screenshots/flight-versions.jpg)](https://azure-onyx-m8ex.here.now/)

[Compare screenshots](#flight-demo) · [Flight controls](#flight-controls) · [All twelve ships](#fleet) · [Droid fleet](#droid-fleet) · [Tessera](#planet)

## Run it

```sh
npm install --include=dev
npm run dev        # work on it
npm run build      # two self-contained files, dist/index.html and dist/flight.html; both open without a server
npm test           # geometry, scale, silhouette, tiling, flight and collision checks
npm run verify     # drives the built showroom in desktop Chrome, writes outputs/browser-verification.txt
npm run capture    # stills and walkthrough into outputs/ (needs ffmpeg)
```

The dev server opens the flight demo at `/`. Use `/?version=serious` or `/?version=cartoon` to go straight to ship selection. After a build, open `dist/flight.html` to play either version offline.

For the **fleet showroom**, open `/index.html` or `dist/index.html`. Drag to rotate, scroll to zoom. Keys: `1`–`6` allied ships, `Shift` + `1`–`6` droid ships, `7` planet, `8` fleet, arrows and `+`/`-` move the camera, `R` auto-rotate, `S` scale, `H` hide panels. Use `#hollow-crown` or another ship’s ID to open it directly. On a narrow phone, swipe the roster sideways to reach the second fleet. Choose **Full fleet** for the formation or **Line-up** to compare lengths at one scale.

## Use the assets in the game

Everything under `src/assets` is independent of the showroom page.

```js
import { AssetKit, assembleShip, byId, frame, Planet, createStars } from './src/assets/index.js';

const kit = new AssetKit();                          // shared textures, once per renderer
const ship = assembleShip(byId('sirocco'), kit);     // THREE.Group in metres, +y up, nose toward -z
scene.add(ship.group);

ship.sockets.pilot;          // seat position for a Captain Kopi pilot (Sirocco, Mistral, Zonda)
ship.sockets.gunL;           // named gun muzzles and engine mounts
ship.throttle.value = 0.4;   // exhaust brightness
ship.lamps.value = 0;        // windows and running lights

const sunInShipSpace = sun.clone().applyQuaternion(ship.group.quaternion.clone().invert());
ship.shadow.render(renderer, sunInShipSpace, 2048);  // redraws only when the angle changes

const planet = new Planet(renderer, { volume: kit.volume });
planet.observer.set(0, 1.05, 0);                     // viewer position in planet radii
planet.sun.copy(sun);
frame.uTime.value = seconds;                         // drives strobes and exhaust flicker
```

The first `DirectionalLight` in the scene is treated as the sun and receives the ship shadows. Collision shapes and distance models live with the flight demo, in `src/flight/hull.js` and `src/flight/lighter.js`.

## Flight demo

[Choose a version](https://azure-onyx-m8ex.here.now/) and pick a ship. Both versions share the same handling and controls. In Cartoon, Sirocco becomes a spoon fighter, Mistral a sugar-tong interceptor and Zonda a condensed milk bomber.

| View | Serious | Cartoon |
| --- | --- | --- |
| Ship selection | ![Sirocco with its split wings open above Tessera](docs/screenshots/flight-choose-ship.jpg) | ![Captain Kopi at the controls of Sirocco, the spoon fighter](docs/screenshots/kopi-select.jpg) |
| Chase | ![Mistral boosting toward Hollow Crown](docs/screenshots/droid-chase.jpg) | ![Mistral boosting toward the Donut Queen](docs/screenshots/kopi-boost.jpg) |
| Cockpit | ![Hollow Crown through Sirocco’s canopy](docs/screenshots/droid-cockpit.jpg) | ![The waffle carrier and Donut Queen beyond Sirocco’s spoon](docs/screenshots/kopi-cockpit.jpg) |
| Phone controls | ![Zonda’s twin booms between the touch controls](docs/screenshots/flight-phone-side.jpg) | ![Zonda’s milk tin between the touch controls](docs/screenshots/kopi-touch.jpg) |

**Switch versions** with `M`, the button at the top right or the pause menu. You take off again from the start point in the same ship and camera view. In the ship menu, select **Change version** to return to the opening screen.

### Flight controls

Use a keyboard and mouse, or fly with both thumbs on a phone or tablet in portrait or landscape.

Release the steering keys or the thumbstick to keep flying where the nose points. The wings roll level while the ship holds its heading and pitch. To level off, bring the nose back to the horizon and release again. Near the edge of the flying area, the ship still turns back automatically.

| Keyboard and mouse | Does |
| --- | --- |
| `W` `S` or `↑` `↓` | Climb and dive |
| `A` `D` or `←` `→` | Bank and turn |
| Mouse | Point the ship |
| `E` `Q` | More or less power |
| `Shift` | Boost, for as long as there is kopi in the cup |
| `Space` | Brake |
| `C` | Chase or cockpit view |
| `R` | Back to the start point |
| `M` | Switch between Serious and Cartoon |
| `Esc` | Pause or resume. The pause menu also lets you restart, change ship, switch versions, mute audio or invert vertical controls. |

| Touchscreen | Does |
| --- | --- |
| Stick, left thumb | Climb, dive, bank and turn; it comes to wherever the thumb lands |
| Boost, Brake | Hold; a thumb can slide from one to the other |
| Power − + | Hold for less or more power |
| View | Chase or cockpit view |
| Cartoon or Serious, top right | Switch to that version |
| Pause, top right | The menu, with a way back to the start point |

The thumb controls appear on a touchscreen and step aside when a mouse or key is used. On touch devices, distant ships use simpler meshes. To try a phone on the same network, run `npm run dev -- --host` and open the network address it prints, followed by `/flight.html`.

Sirocco is balanced, Mistral fast and nimble, Zonda heavy and steady. Their handling values are in `src/flight/craft.js`. Around 740 ships share the sky. In the serious version, follow the fighters through Harmattan’s lit hangar. In the cartoon version, follow them over the waffle carrier’s flight deck or fly up to the striped straw on the Donut Queen. Touching a ship bounces you off it, and nothing is destroyed.

```sh
npm run verify:versions  # chooses and switches versions in the built page, saves stills in outputs/versions
npm run verify:flight    # flies both versions with real keys and mouse, writes outputs/flight-verification-<version>.txt
npm run verify:touch     # flies both with several fingers in Chrome set up as a phone and a tablet, writes outputs/touch-verification-<version>.txt
npm run capture:flight   # stills and a recording into outputs/ (needs ffmpeg)
```

## Where things are

| Path | What |
| --- | --- |
| `src/assets/ships` | One file per ship |
| `src/assets/core` | Hull, fittings, materials, shadows |
| `src/assets/planet` | Ring cities and roads, city tile, atmosphere, clouds, stars |
| `src/showroom` | Page, camera, lighting, fleet layouts |
| `src/flight` | Flight page: handling, collisions, traffic lanes, distance models, cameras, controls |
| `src/flight/serious` and `src/flight/cartoon` | Each version’s rendering, page style and audio setup. The build includes all twelve GLB models from `src/flight/cartoon/models`. |
| `src/flight/traffic.js` | Traffic layouts for both versions |

## More screenshots

### Fleet

The showroom displays the original twelve ships, built locally in Three.js. The allied fleet pairs three broad triangular warships with Sirocco’s split wings, Mistral’s delta and Zonda’s twin booms. Hollow Crown carries its spherical command core inside an open ring. [Bardiche](https://gentle-portal-kc7f.here.now/#bardiche) escorts it with a pair of gun turrets on swept wings. The long carrier Portcullis, the four-winged transport Ranseur and two red-eyed fighters complete the droid fleet.

![All twelve ships, each with its name, role and length](docs/screenshots/fleet-roster.jpg)

| Formation | Line-up at true scale |
| --- | --- |
| ![All twelve ships in formation](docs/screenshots/fleet-formation.jpg) | ![All twelve ships lined up at true relative scale](docs/screenshots/fleet-line-up.jpg) |

| Allied close-ups | Droid close-ups |
| --- | --- |
| ![Three close-ups of each allied ship](docs/screenshots/close-ups-allied.jpg) | ![Three close-ups of each droid ship](docs/screenshots/close-ups-enemy.jpg) |
| Top to bottom: Sirocco, Mistral, Zonda, Tramontane, Levanter, Harmattan | Top to bottom: Caltrop, Billhook, Ranseur, Bardiche, Portcullis, Hollow Crown |

### Ships

| Allied fleet | Droid fleet |
| --- | --- |
| ![Zonda in the showroom](docs/screenshots/ship-zonda.jpg)<br>Zonda, twin-boom bomber | ![Caltrop in the showroom](docs/screenshots/ship-caltrop.jpg)<br>Caltrop, scissor drone |
| ![Tramontane in the showroom](docs/screenshots/ship-tramontane.jpg)<br>Tramontane, flak corvette | ![Ranseur in the showroom](docs/screenshots/ship-ranseur.jpg)<br>Ranseur, missile transport |
| ![Harmattan in the showroom](docs/screenshots/ship-harmattan.jpg)<br>Harmattan, fleet carrier | ![Portcullis in the showroom](docs/screenshots/ship-portcullis.jpg)<br>Portcullis, drone carrier |

### Droid fleet

[Open Bardiche](https://gentle-portal-kc7f.here.now/#bardiche) and select **Bow armour**, **Bridge** or **Wing battery** to inspect the 509 m escort up close.

![Bardiche in the showroom, with blue bands around its rounded bow, exposed pipes along the spine and a raised bridge between two swept wings](docs/screenshots/ship-bardiche.jpg)

![Droid fleet roster showing Hollow Crown, Caltrop, Portcullis, Ranseur, Bardiche and Billhook](docs/screenshots/enemy-roster.jpg)

| Hollow Crown | Inside the ring |
| --- | --- |
| ![Hollow Crown’s twin hangars facing each other across the opening in the ring](docs/screenshots/ship-hollow-crown.jpg) | ![Sirocco flying between the command sphere and the inner edge of the ring](docs/screenshots/flight-command-sphere.jpg) |

### Planet

![The city planet Tessera, where day meets night](docs/screenshots/planet-terminator.jpg)

| Day | Night |
| --- | --- |
| ![Day side of Tessera](docs/screenshots/planet-day.jpg)<br>Day side | ![Night side of Tessera](docs/screenshots/planet-night.jpg)<br>Night side |
| ![Tessera from low orbit by day](docs/screenshots/planet-low-orbit-day.jpg)<br>Low orbit | ![Tessera from low orbit by night](docs/screenshots/planet-low-orbit-night.jpg)<br>Low orbit |
