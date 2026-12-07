// VOIDCHART — keyboard and mouse. Tracks held keys, edge-triggered presses
// (E to scan, R to restart, P to pause) and the last click in screen pixels;
// main.js turns screen clicks into world waypoints through the camera.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let click = null; // { sx, sy } in canvas pixels, consumed by main.js
  let mouse = { sx: 0, sy: 0 };

  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') event.preventDefault();
    const action = KEYMAP[event.code];
    if (action) {
      keys.add(action);
      event.preventDefault();
    }
    if (event.code === 'KeyE' || event.code === 'KeyR' || event.code === 'KeyP') {
      if (!event.repeat) pressed.add(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    const action = KEYMAP[event.code];
    if (action) keys.delete(action);
  });
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    mouse = { sx: event.clientX - rect.left, sy: event.clientY - rect.top };
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    click = { sx: event.clientX - rect.left, sy: event.clientY - rect.top };
  });

  return {
    get up() { return keys.has('up'); },
    get down() { return keys.has('down'); },
    get left() { return keys.has('left'); },
    get right() { return keys.has('right'); },
    get mouse() { return mouse; },
    takeClick() {
      const c = click;
      click = null;
      return c;
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    endFrame() {
      pressed.clear();
    },
  };
}
