# Craftworld SPEC

Token-efficient map for later agents. Read this file first. Do not index `design-systems/`.

## Folder map

```
games/sackboy/
  SPEC.md HANDOFF.md README.md
  levels/gym.json levels/level-01.json
  src/main.tsx App.tsx index.css
  src/player/config.ts types.ts state.ts controller.ts interact.ts Player.tsx DropShadow.tsx
  src/engine/Game.tsx CameraRig.tsx cameraRig.ts input.ts store.ts physics.ts intents.ts
  src/level/schema.ts loader.ts catalog.ts Level.tsx registry.ts prefabs/*
  src/art/materials.ts
  src/ui/Hud.tsx TuningPanel.tsx
  tests/*.test.ts
```

## Module boundaries

- `player/config.ts` — all tunable movement, coyote, buffer, camera numbers.
- `player/state.ts` — pure state machine. No Three/Rapier imports.
- `player/controller.ts` — Rapier kinematic character + fixed step.
- `engine/cameraRig.ts` — rail follow math. `CameraRig.tsx` applies it.
- `level/schema.ts` — types + runtime validator.
- `level/prefabs/*` — one gameplay actor per file.
- `art/materials.ts` — craft palette keys only. Phase 2 swaps textures here.
- Keep every source file under ~250 lines.

## Controls

WASD/Arrows move. Space jump, hold to flutter. Shift/K roll. J/Click slap. E grab/throw. Gamepad: stick, A jump, X roll, B slap, Y grab.

States: `Idle`, `Run`, `Jump`, `FlutterHover`, `Roll`, `Slap`, `GrabCarry`, `Respawn`.

## Physics constants

Fixed timestep `1/60`. Defaults live in `DEFAULT_PLAYER`:

- runSpeed 7.2, gravity 28, jumpImpulse 11.4, jumpCut 0.42
- flutterDurationMs 900, flutterGravity 6.2, flutterFallSpeed 2.3
- rollSpeed 13.5, rollDurationMs 280, rollCooldownMs 700
- slapRange 1.7, slapCooldownMs 420, grabRange 1.55
- coyoteMs 120, jumpBufferMs 120, respawnMs 700
- cameraDistance 9.5, cameraHeight 4.2, cameraLookAhead 2.4

World gravity for crates is `[0, -28, 0]`. The player is kinematic and integrates gravity in `state.ts`.

## Level JSON schema

```
{
  id, name, spawn:[x,y,z], killY,
  cameraRail:[[x,y,z], ...],
  objects:[{ type, ... }]
}
```

Prefab types: `block`, `movingPlatform`, `bouncePad`, `crumble`, `switch`, `door`, `bridge`, `checkpoint`, `collectabell`, `orb`, `crate`, `finish`.

Material keys: `cardboard`, `feltGreen`, `burlap`, `wood`, `buttonRed`, `greybox`.

`switch.mode` is `latch` (slap/step) or `hold` (crate/player stays on pad). `target` matches a `door` or `bridge` id.

Validate with `validateLevel()` before spawning.

## Agent rules

- Work only inside `games/sackboy/`. Never edit `design-systems/`.
- Do not add binary art in Phase 1/3. Phase 2 may add CC0 textures via materials.
- Do not rewrite the state machine to add look-dev.
- Keep files modular and under ~250 lines.
- After changes run `npm test`, `npm run typecheck`, and `npm run build`.
