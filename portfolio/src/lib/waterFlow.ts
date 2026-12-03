// Small, square-cell fluid grid. Velocity transports both itself and the image wake.
export function createWaterFlow(width: number, height: number) {
  const cell = Math.max(width, height) / 96;
  const columns = Math.max(12, Math.ceil(width / cell));
  const rows = Math.max(12, Math.ceil(height / cell));
  const size = columns * rows;
  let u = new Float32Array(size), v = new Float32Array(size);
  let nextU = new Float32Array(size), nextV = new Float32Array(size);
  let x = new Float32Array(size), y = new Float32Array(size);
  let nextX = new Float32Array(size), nextY = new Float32Array(size);
  let pressure = new Float32Array(size), nextPressure = new Float32Array(size);
  const divergence = new Float32Array(size);
  const pixels = new Uint8Array(size * 4);
  const sample = (field: Float32Array, px: number, py: number) => {
    px = Math.max(0, Math.min(columns - 1.001, px));
    py = Math.max(0, Math.min(rows - 1.001, py));
    const left = Math.floor(px), top = Math.floor(py);
    const a = px - left, b = py - top, i = top * columns + left;
    return (field[i] * (1 - a) + field[i + 1] * a) * (1 - b)
      + (field[i + columns] * (1 - a) + field[i + columns + 1] * a) * b;
  };
  function stir(px: number, py: number, dx: number, dy: number) {
    const cx = px / width * columns, cy = py / height * rows;
    const radius = 75 / cell;
    for (let row = Math.max(1, Math.floor(cy - radius * 2)); row < Math.min(rows - 1, cy + radius * 2); row++) {
      for (let col = Math.max(1, Math.floor(cx - radius * 2)); col < Math.min(columns - 1, cx + radius * 2); col++) {
        const weight = Math.exp(-((col - cx) ** 2 + (row - cy) ** 2) / (radius * radius));
        const i = row * columns + col;
        u[i] = Math.max(-3, Math.min(3, u[i] + dx / cell * weight * .3));
        v[i] = Math.max(-3, Math.min(3, v[i] + dy / cell * weight * .3));
      }
    }
  }
  function step(dt: number) {
    dt = Math.max(0, Math.min(2, dt));
    const friction = Math.exp(-.035 * dt), settle = Math.exp(-.022 * dt);
    // Semi-Lagrangian advection lets a stroke carry its wake along a curved path.
    for (let row = 1; row < rows - 1; row++) for (let col = 1; col < columns - 1; col++) {
      const i = row * columns + col, px = col - u[i] * dt, py = row - v[i] * dt;
      nextU[i] = sample(u, px, py) * friction;
      nextV[i] = sample(v, px, py) * friction;
    }
    [u, nextU] = [nextU, u]; [v, nextV] = [nextV, v];
    // Remove compression so the pointer pulls a current, rather than inflating a bulge.
    pressure.fill(0); nextPressure.fill(0);
    for (let row = 1; row < rows - 1; row++) for (let col = 1; col < columns - 1; col++) {
      const i = row * columns + col;
      divergence[i] = (u[i + 1] - u[i - 1] + v[i + columns] - v[i - columns]) * .5;
    }
    for (let pass = 0; pass < 12; pass++) {
      for (let row = 1; row < rows - 1; row++) for (let col = 1; col < columns - 1; col++) {
        const i = row * columns + col;
        nextPressure[i] = (pressure[i - 1] + pressure[i + 1] + pressure[i - columns] + pressure[i + columns] - divergence[i]) * .25;
      }
      [pressure, nextPressure] = [nextPressure, pressure];
    }
    for (let row = 1; row < rows - 1; row++) for (let col = 1; col < columns - 1; col++) {
      const i = row * columns + col;
      u[i] -= (pressure[i + 1] - pressure[i - 1]) * .5;
      v[i] -= (pressure[i + columns] - pressure[i - columns]) * .5;
      const px = col - u[i] * dt, py = row - v[i] * dt;
      nextX[i] = Math.max(-24, Math.min(24, (sample(x, px, py) + u[i] * cell * dt * .45) * settle));
      nextY[i] = Math.max(-24, Math.min(24, (sample(y, px, py) + v[i] * cell * dt * .45) * settle));
    }
    [x, nextX] = [nextX, x]; [y, nextY] = [nextY, y];
    for (let i = 0; i < size; i++) {
      pixels[i * 4] = Math.round(128 + x[i] / 24 * 127);
      pixels[i * 4 + 1] = Math.round(128 + y[i] / 24 * 127);
      pixels[i * 4 + 3] = 255;
    }
    return pixels;
  }
  return { columns, rows, stir, step };
}
