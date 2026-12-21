# Craftworld (Sackboy-style foundation)

Playable greybox 3D craft-world platformer built with Vite, React Three Fiber, and Rapier.

## Quickstart

```bash
cd games/sackboy
npm install
npm run dev
```

Open the local URL Vite prints (default `http://localhost:5173`).

```bash
npm test
npm run typecheck
npm run build
```

## Controls

| Action | Keyboard / mouse | Gamepad |
| --- | --- | --- |
| Move | WASD or arrows | Left stick |
| Jump / hold to flutter | Space | A / Cross |
| Roll | Shift or K | X / Square |
| Slap | J or left click | B / Circle |
| Grab / throw crate | E | Y / Triangle |

The camera follows a level rail. Use the HUD to switch between `gym` and `level-01`. Open **Show tuning** to tweak speed, gravity, jump, coyote time, and camera framing.

See `SPEC.md` for module boundaries and `HANDOFF.md` for the next milestone.
