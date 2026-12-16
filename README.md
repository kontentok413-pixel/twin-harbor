[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/kontentok413-pixel/twin-harbor/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/kontentok413-pixel/twin-harbor/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

# Twin Harbor

**Twin Harbor** is an original, offline-first spot-the-difference puzzle game built with pure HTML5 Canvas procedural vector art, WebAudio chimes, and zero external dependencies. Inspect three hand-crafted waterfront scenes—*Harbor at Dawn*, *Lantern Night Market*, and *Observatory Terrace*—side by side and uncover all 7 subtle differences per scene before time runs out.

## Features
- **3 Hand-Authored Procedural Scenes**: Rich layered gradients, maritime props, signage, reflections, and 7 fair, distinct differences per scene (21 total).
- **Mouse & Keyboard Play**: Click either panel to mark a difference, hover for a subtle magnifier loupe, or navigate with `WASD`/Arrow keys and `Space`/`Enter` to inspect.
- **Full Game Loop**: Countdown timer with urgency bar, streak scoring, mistake penalties, pulsing hint locator (`H`), pause (`P`), restart (`R`), scene select, and star ratings.
- **Procedural WebAudio**: Original synthesized chimes, mistake thuds, hint pings, completion fanfares, and mute toggle (`M`).

## Run Locally

Serve the static game locally with Node 22+:

```bash
node serve.ts --port 8080
```

Then open [http://localhost:8080](http://localhost:8080) in a desktop browser.

## Build Output & Dossier

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Entered on [make.fun](https://make.fun/?ref=x941ctam&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
