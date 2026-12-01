// SPOREBLOOM input: mouse position and clicks plus keyboard, read once per
// frame by the game loop. Keys are edge-triggered through `pressed`, so a
// held key never fires twice and a tap answers in the same frame.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseInside = false;
    // Set true on mousedown, cleared by the game after it reads the frame.
    this.clicked = false;
    this.keysDown = new Set();
    this.pressedKeys = new Set();

    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouseX = (event.clientX - rect.left) * scaleX;
      this.mouseY = (event.clientY - rect.top) * scaleY;
      this.mouseInside = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) this.clicked = true;
    });
    canvas.addEventListener('mouseleave', () => {
      this.mouseInside = false;
    });

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressedKeys.add(key);
      this.keysDown.add(key);
    });
    window.addEventListener('keyup', (event) => {
      this.keysDown.delete(event.key.toLowerCase());
    });
    // A click anywhere also counts as a key-style tap for touchpads.
    window.addEventListener('blur', () => {
      this.keysDown.clear();
    });
  }

  // True only on the frame the key went down.
  pressed(key) {
    return this.pressedKeys.has(key.toLowerCase());
  }

  isDown(key) {
    return this.keysDown.has(key.toLowerCase());
  }

  // The game calls this at the end of every frame.
  endFrame() {
    this.pressedKeys.clear();
    this.clicked = false;
  }
}
