import { emptyInput, type PlayerInput } from '../player/state'

const keys = new Set<string>()
let jumpHeldPrev = false
let pointerSlap = false
let grabQueued = false
let slapQueued = false
let rollQueued = false
let jumpQueued = false

function down(code: string): boolean {
  return keys.has(code)
}

function axis(neg: boolean, pos: boolean): number {
  return (pos ? 1 : 0) - (neg ? 1 : 0)
}

function gamepad(): Gamepad | null {
  const pads = navigator.getGamepads?.() ?? []
  return pads[0] ?? pads[1] ?? null
}

function pressed(pad: Gamepad | null, index: number): boolean {
  return Boolean(pad?.buttons[index]?.pressed)
}

export function bindInput(target: Window | HTMLElement = window): () => void {
  const onKeyDown = (event: KeyboardEvent) => {
    keys.add(event.code)
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault()
    }
    if (event.code === 'Space') jumpQueued = true
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'KeyK') rollQueued = true
    if (event.code === 'KeyJ') slapQueued = true
    if (event.code === 'KeyE') grabQueued = true
  }
  const onKeyUp = (event: KeyboardEvent) => {
    keys.delete(event.code)
  }
  const onPointer = (event: PointerEvent) => {
    if (event.button === 0) {
      pointerSlap = true
      slapQueued = true
    }
  }
  const onBlur = () => keys.clear()

  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)
  window.addEventListener('blur', onBlur)
  target.addEventListener('pointerdown', onPointer as EventListener)

  return () => {
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    window.removeEventListener('blur', onBlur)
    target.removeEventListener('pointerdown', onPointer as EventListener)
  }
}

export function pollInput(): PlayerInput {
  const pad = gamepad()
  const stickX = pad?.axes[0] ?? 0
  const stickY = pad?.axes[1] ?? 0
  const moveX = axis(down('KeyA') || down('ArrowLeft'), down('KeyD') || down('ArrowRight')) + (Math.abs(stickX) > 0.18 ? stickX : 0)
  const moveZ = axis(down('KeyS') || down('ArrowDown'), down('KeyW') || down('ArrowUp')) + (Math.abs(stickY) > 0.18 ? -stickY : 0)

  const jumpHeld = down('Space') || pressed(pad, 0)
  const jumpPressed = jumpQueued || (jumpHeld && !jumpHeldPrev) || pressed(pad, 0) && !jumpHeldPrev
  const jumpReleased = !jumpHeld && jumpHeldPrev
  jumpHeldPrev = jumpHeld
  jumpQueued = false

  const rollPressed = rollQueued || pressed(pad, 2)
  const slapPressed = slapQueued || pointerSlap || pressed(pad, 1)
  const grabPressed = grabQueued || pressed(pad, 3)
  rollQueued = false
  slapQueued = false
  grabQueued = false
  pointerSlap = false

  const input = emptyInput()
  input.moveX = Math.max(-1, Math.min(1, moveX))
  input.moveZ = Math.max(-1, Math.min(1, moveZ))
  input.jumpPressed = jumpPressed
  input.jumpHeld = jumpHeld
  input.jumpReleased = jumpReleased
  input.rollPressed = rollPressed
  input.slapPressed = slapPressed
  input.grabPressed = grabPressed
  return input
}
