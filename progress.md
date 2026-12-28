Original prompt: Redesign the shared 3D fleet so the showroom and playable demo evoke the opposing fleets described from Revenge of the Sith.

Keep all twelve original names and links, three piloted craft and Captain Kopi controls. Verify geometry, collisions, scripted traffic, both built pages and desktop/touch controls. Deliver stills and a short walkthrough.

- Clean checkout. The repository already has a valid web plan for both pages. Baseline tests passed (58/58), both single-file builds succeeded.
- Reworked the three piloted craft with red split wings, a teal cranked delta and twin open trusses. First browser pass exposed an oversized picker icon and berth overlap. Refit both after the hull pass.
- Replaced the gun wheels and outriggers with plated triangular broadsides. Kept the fly-through hangar and checked the lanes again after changing the carrier and flagship.
- Completed the six droid hulls, including the spherical mothership. Adjusted distant mesh simplification and moved unsafe lanes. Shape, spacing and 420 s route checks now pass, including an extra pass every 0.25 s at the full small-craft radius.
- Updated ship types, descriptions, gallery marks, camera bearings, detail targets, formation and shared-distance line-up. Checked projected bounds and label placement again after fitting the playable craft.
- Desktop and phone layout pass. The horizontal phone gallery frees the whole screen width. Reworked pilot frames and three instrument panels, berth fitting, split engine lights and grid collisions. Focused impact test now passes for all 294 runs. New probe test caught the Zonda rear stinger at 7.88 m, so the core probes now reach it and the open gap is checked beyond the muzzle. Added touch view switches for every piloted ship.
- The stern of several hulls obscured the glow inside their engine bells. Recessed the injectors from the lip and checked visibility through all 66 nozzles. The 64 asset and flight tests pass.
- The formation on landscape phones needed more vertical room. Moved the heading over the gallery and made the labels avoid projected hulls. Both fleet layouts fit at 17 window sizes. Rechecked 12 original hash links, dragging, touch navigation, details and scale comparison.
- Checked an hour of scheduled flights at 0.25 s intervals, plus 2,058 high-speed approaches at seven frame rates. No incursions or pass-throughs were detected. Desktop flight passed 77 checks and touch emulation passed 40.
- Captured both pages from the production build. The 41.63 s walkthrough uses scripted stick input for the flyby. Both offline pages and the 46-image screenshot archive were checked.
- Final showroom run passed 101 checks, including six label placement checks across the two layouts. The two pages also worked from the extracted ZIP in Chrome's offline mode. Full results are in outputs/verification.txt.

## Enemy fleet revision from four reference images

- Left the six allied model files and Captain Kopi controls unchanged. Built an open docking ring around Hollow Crown's command sphere, a plated carrier with an aft tower for Portcullis, four cargo wings for Ranseur and paired scissor shells for Caltrop. Bardiche and Billhook use the same construction with distinct gun and wing profiles.
- Refitted the 18 droid detail views, roster silhouettes, formation and true-scale line-up. Both layouts fit at 17 viewport sizes. Verified every original ship link with touch emulation.
- Reworked bank angles, escorts and clearances. Checked 729 scheduled craft against the large hulls at 0.05 s intervals for a simulated hour. Fixed a late Mistral encounter with Bardiche and added a regression test. All 2,058 boost approaches passed without penetrating a solid hull.
- Both production builds succeeded. The final runs passed 69 asset and flight tests, 101 showroom checks, 77 desktop flight checks and 40 Chrome touch checks. Tested both extracted pages offline.
- The 50.93 s browser recording in outputs/enemy-fleet.mp4 uses scripted flight controls for the pass between the ring and the sphere. The offline pages, 53 screenshots and test results are in outputs/fleet-v2.zip, outputs/fleet-views-v2.zip and outputs/fleet-verification-v2.txt.

## Bardiche revision

- Rebuilt the 509 m escort from the supplied image. The shared hull has a blue-banded bow, exposed pipework, a raised bridge, two swept wings with twin gun mounts and a single drive. Kept the original ship ID and the other eleven models.
- Added close-ups of the bow, bridge and wing battery. Updated the line-up angle, README links, gallery and flight cover. Added regression tests for the hull profile and the room to fly past the bow before reaching either wing.
- Both production pages built. All 71 tests, 101 showroom checks, 77 desktop flight checks and 40 Chrome touch checks passed. The formation and line-up fit at 17 viewport sizes. The one-hour traffic simulation and 2,058 boost approaches found no hull penetrations.
- Republished both existing here.now sites. The published files matched the tested builds byte for byte. Opened the live Bardiche views and switched between chase and cockpit in desktop Chrome and touch emulation.
- The 23.73 s recording in outputs/bardiche/bardiche-flyby.mp4 uses scripted flight controls. Results are in outputs/bardiche/verification.txt.

## Holding a flight direction

- Reproduced the drift in all three craft. After a 0.6 s climbing right turn, Sirocco lost its 30.5° climb and turned another 13.8° over the next two seconds.
- The first fix held the nose steady but Zonda was slow to reverse a turn while its wings were banked. Separated turn and pitch rates from the roll animation. Each axis stops on release, and neutral stick aligns travel with the nose. Mouse aim picks up the current angle on each axis. Boundary and collision assists remain active.
- Confirmed the two new release tests failed on the original controls. The final build passed all 73 tests, 91 desktop flight checks, 43 Chrome touch checks and 2,880 simulated releases across eight frame rates.
- Opened outputs/direction-hold/flight.html offline. All three craft held course across view changes and pause/resume using keys, the touch stick and the fallback mouse cursor. The short before/after recording in outputs/direction-hold/flight-comparison.mp4 uses the same keyboard sequence in both builds. The telemetry overlay only appears in the recording.
