# Handoff

Phase 0 and Phase 1 are in place, plus Phase 3 foundations: Vite + R3F + Rapier, player state machine, guided camera, tuning HUD, JSON level loader, and starter prefabs.

Play `games/sackboy` with `npm install && npm run dev`. Gym and `level-01` are data-driven from `levels/*.json`.

Next milestone: **Phase 2 — Craft-World Look Dev with Gemini + Antigravity**.

Keep prefab material keys (`cardboard`, `feltGreen`, `burlap`, `wood`, `buttonRed`, `greybox`) and swap `src/art/materials.ts` to CC0 craft PBR textures. Do not rewrite movement, schema, or prefab gameplay. Leave `design-systems/` untouched.
