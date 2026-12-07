[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/longd487/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/longd487/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/c/best-space-exploration-game-20261204-1200)

# VOIDCHART — Kestrel Survey of the Vela Reach

A space exploration game for [make.fun's Best Space Exploration Game bounty](https://make.fun/c/best-space-exploration-game-20261204-1200): fly the survey ship Kestrel across an uncharted sector, chart six planets, investigate three anomalies, and bring the logbook home before the fuel runs out.

## Play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No build step, no network requests — plain static files.

- **Thrust** — WASD / arrow keys
- **Autopilot** — click anywhere to fly there
- **Scan** — press `E` when in range of a planet or anomaly
- **Pause** — `P`
- **Restart** — `R`

Survey all six planets to complete the sector. Anomalies pay data and credits. Fuel drains under thrust and refills only at Kestrel Anchorage — run dry far from home and the survey ends adrift.

## Hand in

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

<sub>Entered on make.fun — Best Space Exploration Game, December 2026.</sub>
