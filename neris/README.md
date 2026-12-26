# Neris · Echoes Below

Pilot a research sub through ten ocean basins on an alien planet. Follow the three light rings in each basin, or leave the route to chart shipwrecks, skeletons, dead leviathans and ancient structures. The ship can catalogue 24 animal species and 10 types of site.

![A sailwhale crosses above the sub and the first light ring in Prism Reef](docs/prism-reef.webp)

## Run locally

With Node.js 22 or later and npm installed, run these commands from the repository root.

```sh
cd neris
npm ci
npm start
```

Open [Neris on localhost](http://127.0.0.1:4182/) in a WebGL 2 browser. For a static release, run `npm run build` and serve the resulting `dist` directory over HTTP. The build uses relative paths and includes the game, fonts, material maps and title artwork. The game needs no server-side API.

## Pilot guide

| Action | Control |
| --- | --- |
| Swim forward, back or sideways | W, S, A, D |
| Aim the sub | Drag the water or use the arrow keys |
| Rise or dive vertically | Space or C |
| Boost | Hold Shift while moving |
| Switch between chase, cockpit and open views | V |
| Ping sonar and repel hunters | E |
| Follow the active ring | R |
| Toggle the headlamp | F |
| Open the Dive Atlas or Field Log | M or L |
| Pause and change settings | Escape or P |
| View controls | H |

On touch screens, steer with a drag, move with the left stick and use the right arrows to change depth. Push the stick past the rim to boost. The eye, sonar, pointer and lamp buttons provide the other flight controls.

- **Follow the signal.** Cross both cyan rings to open a tunnel leading to the golden passage. Passing through the golden ring takes you to the next basin. R engages autopilot for one ring. Manual steering disengages it. If a structure blocks the path, rise clear of it and try again. The pause menu can return you to the basin entrance.
- **Find a side route.** Each basin spans 1.3 km across and contains five sites. Sonar marks signals in view. Select a diamond in the active basin on the atlas to track it. The guide returns to the ring when you reach the site or engage autopilot.
- **Record a discovery.** Bring a creature or site into the center of your view for about half a second. The computer displays a description and stores an animated model in the field log. Open view removes the sub and its cockpit while keeping the scanner. Sonar scatters small shoals and turns pursuing predators away. The expedition has no oxygen timer or death penalty.
- **Come back later.** The browser saves your current position, unlocked basins, activated rings, log and settings under `neris.v1` in local storage. Use the same browser profile and address when returning. Switching basins in the atlas starts you at the selected basin's entry point and retains ring progress.

## Reading the cockpit

![The pressure window, sonar and instruments in the sub](docs/cockpit.webp)

The center display tracks your selected destination in amber. Large animals within roughly 160 m appear in turquoise and predators in red. The left screen shows elevation above the seabed and the pitch of the sub. The right screen shows the distance to your destination and your heading. The two readouts in the lower left of the window show depth below the surface and speed.

## Implementation and tests

The game uses Three.js, WebGL 2, Web Audio, JavaScript modules and Vite. Geometry, shaders, motion, sounds and game logic are made for Neris. The [art notes](ART.md) cover the menu illustration and sources for the surface textures.

- `src/ocean.js` defines the hand-plotted ring routes, seeded terrain, site placement and progress rules.
- `src/dive.js` runs the simulation. `src/ecosystem.js` handles populations, sensing, shoal behavior and hunters.
- `src/fauna/`, `src/flora/` and `src/relics/` generate the 3D models. `src/passage.js` builds the tunnels.
- `src/geology.js` builds the seabed and streams instances of outcrops, chimneys, crystals and smaller debris near the camera.
- `src/vessel.js` builds the hull, impellers and bubble wake. `src/cockpit.js` draws a separate near-field instrument panel in cockpit view.
- `src/water.js` and `src/render/optics.js` compute underwater light absorption, moving caustics, contact shadows, light shafts, headlamp scatter, the portal field and sonar. The renderer uses high dynamic range when supported and a standard 8-bit target otherwise.
- `src/main.js` coordinates the controls, save state, menus and frame loop.

Run `npm test` to check save recovery, catalogue coverage, portal geometry, camera clearance, local terrain loading and travel through all 30 rings using the live simulation. On slower graphics hardware, select **Performance** in Settings. Collisions approximate the major structures. Small decorative parts and plant fronds are passable.
