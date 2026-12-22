# Handoff

## Completed (Phases 0, 1, 2 & 3)
- **Engine & Movement (Phase 0–1)**: Vite + R3F + Rapier fixed-step character controller, pure state machine (`Idle`, `Run`, `Jump`, `FlutterHover`, `Roll`, `Slap`, `GrabCarry`, `Respawn`), guided rail camera, tuning HUD, and JSON level loader.
- **Craft-World Look Dev (Phase 2)**: Cached procedural canvas PBR maps for all 6 craft keys (`cardboard`, `feltGreen`, `burlap`, `wood`, `buttonRed`, `greybox`), miniature-diorama studio lighting, dark V-knit Sackboy hero, extended open-hand slap, and Web Audio slap/grab/throw foley.
- **Level 1 & Enemy Set-Pieces (Phase 3)**:
  - `src/level/prefabs/PatrolEnemy.tsx` + `SpikeHazard.tsx` + `src/level/enemyLogic.ts`: Stomp/slap-defeatable patrolling chaser and telegraphing pop-up spike hazard with checkpoint respawn, validated in `schema.ts` and spawned via `loader.ts` + `Level.tsx`.
  - `levels/level-01.json`: Full 5-beat *Cardboard Gardens* stage (intro bounce, moving platforms + felt crumbles, crate/switch workshop puzzle, enemy/spike gauntlet + hidden bonus orb alcove, and dual bounce-pad summit ascent) with framed `cameraRail`.

## Run & Verify
```bash
cd games/sackboy && npm install && npm run dev
npm test && npm run typecheck && npm run build
```

## Next Milestone: Phase 4 — Audio, Music Level, Costumes & Local Co-op
- Add layered reactive background craft-music stems + beat-synced musical stage set-pieces, collectable craft costume pieces/pins for the plush hero, and 2-player local co-op camera & input support.
- Keep `design-systems/` and core single-player state contracts intact, and keep every file modular (<250 lines).
