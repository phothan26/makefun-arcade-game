// Keyboard and mouse input for the reef courier.
// Arrow keys / WASD steer, Space or Shift dashes, P pauses, M mutes,
// R or Enter restarts from the game-over screen, Enter starts a dive.
// The mouse steers too: the sub glides toward the pointer while it moves.

export function createInput(canvas) {
  const keys = new Set();
  const state = {
    keys,
    mouse: { x: null, y: null, active: false, down: false },
    // Edge-triggered actions: consumed once by the game loop each frame.
    pressed: new Set(),
    clicked: false,
  };

  const codeOf = (event) => event.code;

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) state.pressed.add(codeOf(event));
    keys.add(codeOf(event));
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(codeOf(event));
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.mouse.active = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.mouse.active = true;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    state.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
    state.mouse.active = true;
    state.mouse.down = true;
    state.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    state.mouse.down = false;
  });

  return state;
}

// True while any of the given codes is held down.
export function held(input, ...codes) {
  return codes.some((code) => input.keys.has(code));
}

// True once for a key pressed since the last frame; the loop clears it.
export function wasPressed(input, ...codes) {
  return codes.some((code) => input.pressed.has(code));
}

export function endFrame(input) {
  input.pressed.clear();
  input.clicked = false;
}
