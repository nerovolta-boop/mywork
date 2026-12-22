# Handoff

## Completed (Phases 0, 1 & 2)
- **Engine & Movement (Phase 0–1)**: Vite + R3F + Rapier fixed-step kinematic character controller, pure state machine (`Idle`, `Run`, `Jump`, `FlutterHover`, `Roll`, `Slap`, `GrabCarry`, `Respawn`), guided rail camera, tuning HUD, JSON level validator/loader, and starter gameplay prefabs.
- **Craft-World Look Dev (Phase 2)**:
  - `src/art/proceduralTextures.ts` + `src/art/materials.ts`: Cached, tileable procedural canvas PBR maps (albedo, normal, roughness) for all 6 craft keys (`cardboard`, `feltGreen`, `burlap`, `wood`, `buttonRed`, `greybox`) with zero external network fetches.
  - `src/art/StudioLighting.tsx` + `src/engine/Game.tsx`: Warm tabletop miniature-diorama studio lighting (golden-white soft-shadow key light, cool-blue hemisphere fill, warm rim light, gentle depth fog, and seamless studio backdrop).
  - `src/art/heroKnit.ts` + `src/player/PlushMesh.tsx` + `src/player/plushAnim.ts` + `src/art/slapSound.ts`: Dark-chocolate V-stitch knitted Sackboy hero (flat-topped pillow-sack head, wide-set glossy black bead eyes, recessed open mouth with tongue, silver zipper + slotted pull-tab, tan whip-stitches, extended 5-finger open-palm slap + Web Audio slap/grab/throw foley).

## Run & Verify
```bash
cd games/sackboy && npm install && npm run dev
npm test && npm run typecheck && npm run build
```

## Next Milestone: Phase 3 — Level Authoring & Gameplay Set-Pieces
- Author full multi-beat craft stages in `levels/*.json` using validated prefab types (`block`, `movingPlatform`, `bouncePad`, `crumble`, `switch`, `door`, `bridge`, `checkpoint`, `collectabell`, `orb`, `crate`, `finish`) and the 6 tactile craft material keys.
- Keep movement physics, state machine contracts, and `design-systems/` untouched, and keep every file modular (<250 lines).
