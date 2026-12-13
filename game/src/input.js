// input.js — mouse and keyboard, both complete ways to play.
// Hold/release is the one verb: charge the cast, strike, reel.

export function attachInput(canvas, input, handlers) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toGameCoords(event);
    input.mouseX = x;
    input.mouseY = y;
  });

  canvas.addEventListener('mousedown', (event) => {
    const { x, y } = toGameCoords(event);
    input.mouseX = x;
    input.mouseY = y;
    input.held = true;
    handlers.onClick(x, y);
    handlers.onPress();
  });

  window.addEventListener('mouseup', () => {
    if (input.held) handlers.onRelease();
    input.held = false;
  });

  canvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const touch = event.touches[0];
    const { x, y } = toGameCoords(touch);
    input.mouseX = x;
    input.mouseY = y;
    input.held = true;
    handlers.onClick(x, y);
    handlers.onPress();
  }, { passive: false });

  canvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    const { x, y } = toGameCoords(event.touches[0]);
    input.mouseX = x;
    input.mouseY = y;
  }, { passive: false });

  canvas.addEventListener('touchend', (event) => {
    event.preventDefault();
    if (input.held) handlers.onRelease();
    input.held = false;
  }, { passive: false });

  const heldKeys = new Set();
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    heldKeys.add(key);
    if (key === ' ') {
      input.held = true;
      handlers.onPress();
      handlers.onKey(' ');
    } else {
      handlers.onKey(key);
    }
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    heldKeys.delete(key);
    if (key === ' ') {
      handlers.onRelease();
      input.held = false;
    }
  });

  window.addEventListener('blur', () => {
    heldKeys.clear();
    input.held = false;
  });
}
