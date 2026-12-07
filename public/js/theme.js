// Colours and small drawing helpers for the canvases, matching style.css.
// (Canvas can't read CSS variables cheaply on every frame, so they are copied here.)

export const COLORS = {
  ink: "#102a27",      // outlines, text on canvases (15:1 on white)
  accent: "#0f766e",   // main data line / bars
  sun: "#f2b705",      // the pendulum ball, data points
  sunLight: "#ffc928", // ball while being dragged
  coral: "#e2583e",    // a second line (fit, marker) — lines only, never small text
  sky: "#2b78b5",      // a third line (beats)
  warn: "#9a3412",     // small text in the "marker" colour (7:1 on white)
  muted: "#52606d",    // axis labels
  grid: "#dfe6e3",     // grid and axis lines
};

export const MONO = "ui-monospace, Consolas, Menlo, monospace";

/** A ceiling bar with hatching above it, centred on (x, y). */
export function drawCeiling(ctx, x, y, width = 120) {
  ctx.fillStyle = COLORS.ink;
  ctx.fillRect(x - width / 2, y - 7, width, 7);
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  for (let hx = x - width / 2 + 4; hx < x + width / 2; hx += 10) {
    ctx.beginPath();
    ctx.moveTo(hx, y - 7);
    ctx.lineTo(hx + 6, y - 15);
    ctx.stroke();
  }
}

/** A ball with an ink outline and a hard shadow (like the cards on the page). */
export function drawBall(ctx, x, y, r, fill = COLORS.sun) {
  ctx.fillStyle = COLORS.ink;
  ctx.beginPath();
  ctx.arc(x + 3, y + 3, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.fillStyle = fill;
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fill();
  ctx.stroke();
}
