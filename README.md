# Helios

Helios is an interactive solar-system orrery built around Kepler's laws. The Sun sits at the occupied focus of each planet's ellipse; you watch the planets move, focus on one at a time, and read its live orbital numbers off the HUD. Two simulation modes run side by side: the analytic two-body Kepler solution, and a perturbed mode where every planet pulls on every other and the ellipses precess.

It's React 19 + TanStack Start, rendered on a 2D canvas with a projected (yaw/pitch) camera. Simulation state lives in a zustand store; your speed, label and trail preferences persist in `localStorage` (`helios-prefs-v2`).

## Run it

```sh
npm ci
npm run dev   # http://localhost:8090
```

Development prefers port 8090, with fallback to an available port. `PORT` is authoritative; a CLI `--port` or `DEV_PORT` is honoured when `PORT` is absent, and an explicit port that's already taken fails rather than moving. Start it through `startup.sh`, `node scripts/dev-server.mjs`, or `npm run dev` — the full launch contract is in `docs/dev-launcher.md` and `AGENTS.project.md`.

## What you can do

- **Focus any of the nine bodies** (Sun plus eight planets) from the picker, the number keys `0`–`8`, or by clicking a planet in the view. The camera eases to the focused body and the info panel follows it.
- **Run time** at 0.25×–16× (at 1×, one Earth year takes 22 seconds), pause with the transport button or `Space`/`K`, and watch the elapsed-years clock.
- **Toggle labels and orbit trails.**
- **Perturb mode** (on by default): switch between the Kepler ellipse and the N-body integration and compare them live.
- **Resonant mode** (on by default): adds the asteroid belt, Pluto, the Galilean moons around Jupiter, and conjunction readouts for the named resonances.
- Keyboard: `L` labels, `T` trails, `P` perturb, `M` resonant, `R`/`Esc` reset view, `[` / `]` speed down/up. If your system prefers reduced motion, the simulation starts paused.

## The data

`src/lib/solar/bodies.ts` defines each body with real orbital elements — semi-major axis (as scene radius and in AU), eccentricity, inclination, longitude of ascending node, argument of periapsis, mean anomaly at epoch, axial tilt and rotation period — plus the facts the HUD shows: diameter in km, surface gravity, moon count, year and day labels, and a one-paragraph summary written around that planet's Keplerian behaviour (Mercury's 0.206 eccentricity, Mars as "the orbit Kepler actually solved", and so on). Earth carries its Moon and Saturn its rings as body data.

## How the simulation works

### Kepler mode (`src/lib/solar/kepler.ts`)

Positions are analytic. Kepler's equation `M = E − e sin E` is solved by Newton–Raphson (to 1e-9), the eccentric anomaly gives a perifocal position, and a rotation by argument of periapsis, inclination and longitude of node places it in the world with the Sun at the occupied focus. `keplerLive()` derives the numbers in the info panel from the same state: current radius in AU, perihelion and aphelion, orbital speed relative to a circular orbit, true anomaly, and the third-law check `P² / a³`.

### Perturbed mode (`src/lib/solar/nbody.ts`)

This is a velocity-Verlet N-body integration of all eight planets, initialised from the same Keplerian elements, in AU and days with the Gaussian gravitational constant (`MU_SUN`). Planetary masses (in Earth masses, Jupiter 317.83 down to Mercury 0.0553) are boosted so the perturbations are visible on screen, and Mercury's general-relativistic precession term is exaggerated for the same reason — the panel says so. The HUD then shows, for the focused planet, its actual N-body radius, the Δ against the Kepler radius, and which planet is tugging it hardest right now. The dashed Kepler ellipse stays drawn underneath so you can see the drift.

### Resonances (`src/lib/solar/resonance.ts`)

Three named commensurabilities are tracked live from the planets' longitudes:

| Pair | Ratio | Note in the panel |
| --- | --- | --- |
| Venus – Earth | 13 : 8 | Eight Earth years ≈ thirteen Venus years |
| Jupiter – Saturn | 5 : 2 | The Great Inequality; conjunctions drift over ~59 yr |
| Uranus – Neptune | 2 : 1 | Near 2:1, not locked |

For each one, the panel shows the actual period ratio, its percentage offset from the ideal ratio, the synodic period, and the current conjunction angle. The belt is 420 seeded asteroids between 2.06 and 3.34 AU with the five Kirkwood gaps (4:1, 3:1, 5:2, 7:3, 2:1 against Jupiter) left empty by construction, and Pluto runs on its own 3:2-with-Neptune orbit.

### Rendering

The shipped view is `Orrery2D` (`src/components/solar/orrery-2d.tsx`): a canvas renderer that projects the 3D positions through a yaw/pitch camera — drag to orbit, scroll state and focus distance are handled there — and draws globes, orbit paths, trails, the belt and labels each frame. The repository also contains a react-three-fiber scene (`scene.tsx`, `canvas.tsx`) with procedurally painted planet textures (`textures.ts` — value-noise/fbm surfaces per planet, plus night and cloud maps) and custom shader materials (`planet-material.ts`), including a Kepler sweep wedge, radius vector and apsides guides; it is not the component the current route mounts.

## Files

```
src/
├── routes/index.tsx            The single route; mounts HeliosApp
├── components/
│   ├── helios-app.tsx          Orrery + overlay, prefs hydration
│   ├── hud/overlay.tsx         Info panel, transport, planet picker, keys
│   └── solar/
│       ├── orrery-2d.tsx       Canvas renderer (the live view)
│       ├── scene.tsx           three.js scene (see Rendering, above)
│       └── canvas.tsx          react-three-fiber canvas wrapper
├── lib/solar/
│   ├── bodies.ts               Body data and orbital elements
│   ├── kepler.ts               Kepler solver, positions, live readouts
│   ├── nbody.ts                Verlet N-body, perturbation readouts
│   ├── resonance.ts            Named resonances, Kirkwood gaps, belt, Pluto
│   ├── sim.ts                  Shared simulation clock
│   ├── store.ts                zustand store + persisted prefs
│   ├── textures.ts             Procedural planet textures
│   └── planet-material.ts      Shader materials for the 3D scene
└── lib/                        App scaffold: auth, app-data, db helpers
scripts/                        Dev launcher, preview, smoke and check tools
docs/dev-launcher.md            Port selection and launcher behaviour
```

The `src/lib/auth`, `src/lib/app-data` and `scripts/` trees are the shared App Builder scaffold this project was exported with; the orrery itself keeps its state in the browser and doesn't need an account or a database.

## Quality checks

```sh
npm test            # node --test over scripts/**/*.test.mjs, plus the
                    # app-data and auth TypeScript tests
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm run check:auth  # auth-invariant check over the scaffold
```

Focused launcher checks (from `docs/dev-launcher.md`):

```sh
node --test scripts/dev-ports.test.mjs scripts/dev-launch.test.mjs
node --test scripts/with-app-env.test.mjs scripts/preview.test.mjs
```

The `Dev launcher` GitHub workflow runs the launcher tests on Linux and Windows on pushes to `main` and on pull requests that touch `startup.sh`, `package.json`, `scripts/**` or the workflow itself.

---

This project started as a Grok App Builder export.
