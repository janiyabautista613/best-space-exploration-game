// Keyboard and mouse input for Starfall Frontier. Keys are tracked as a live set
// so holding thrust and steering together works; mouse clicks aim the blaster.

export function createInput(canvas) {
  const input = {
    thrust: false, left: false, right: false, brake: false, scan: false,
    mouseX: 0, mouseY: 0, mouseWorldX: 0, mouseWorldY: 0,
    clicked: false, // consumed by the game loop once per click
    paused: false,
  };

  const keyMap = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyS: 'brake', ArrowDown: 'brake',
    KeyE: 'scan',
  };

  function onKeyDown(e) {
    if (keyMap[e.code] !== undefined) {
      input[keyMap[e.code]] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') e.preventDefault();
  }
  function onKeyUp(e) {
    if (keyMap[e.code] !== undefined) input[keyMap[e.code]] = false;
  }
  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = e.clientX - rect.left;
    input.mouseY = e.clientY - rect.top;
  }
  function onMouseDown(e) {
    onMouseMove(e);
    input.clicked = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);

  input.detach = () => {
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    canvas.removeEventListener('mousemove', onMouseMove);
    canvas.removeEventListener('mousedown', onMouseDown);
  };
  return input;
}
