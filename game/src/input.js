// Keyboard + pointer input. One job: tell the game what the player is doing.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set(); // edge-triggered keys, consumed once per frame
  let pointerX = null;
  let pointerActive = false;
  let pointerDown = false;

  const codeOf = (e) => e.code;
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(e.code)) e.preventDefault();
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => { keys.clear(); pointerActive = false; });

  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * 1280;
    pointerActive = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    pointerX = ((e.clientX - r.left) / r.width) * 1280;
    pointerActive = true;
    pointerDown = true;
  });
  canvas.addEventListener('pointerup', () => { pointerDown = false; });

  return {
    get left() { return keys.has('ArrowLeft') || keys.has('KeyA'); },
    get right() { return keys.has('ArrowRight') || keys.has('KeyD'); },
    get pointerX() { return pointerX; },
    get pointerActive() { return pointerActive; },
    get pointerDown() { return pointerDown; },
    consumePointerDown() { const d = pointerDown; pointerDown = false; return d; },
    // True once, the frame the key went down.
    wasPressed(code) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
      return false;
    },
    endFrame() { pressed.clear(); },
  };
}
