/*
 * One clock for the flow of the dust, shared by the hero and the page.
 * The stream that pours out of the tablet and the river that carries on
 * down the paper read the same phase, so they move at the same speed on
 * both sides of the hero's edge. Scrolling speeds the flow up with a
 * quick attack and a slow release; at rest it keeps a gentle drift.
 *
 * Both animation loops call stepFlow() with their frame time; the clock
 * advances once per frame however many loops ask.
 */

/* drift at rest and the extra speed per px/ms of scroll, in px per ms */
const IDLE = 0.034;
const GAIN = 0.12;
/* a scroll jump (an anchor link, find in page) is not a fling */
const VMAX = 6;

export const FLOW = {
  /* distance travelled along the stream, in px */
  phase: 0,
  /* smoothed scroll speed, px per ms */
  vel: 0,
  /* 0 at rest, 1 at a brisk scroll */
  energy: 0,
};

let lastT = 0;
let lastY = 0;

/** @param {number} now frame time from requestAnimationFrame */
export function stepFlow(now) {
  if (now === lastT) return FLOW;
  const y = window.scrollY;
  /* the first frame after a pause starts from rest */
  if (!lastT || now - lastT > 250) {
    lastT = now;
    lastY = y;
    return FLOW;
  }
  const dt = Math.min(64, now - lastT);
  lastT = now;
  let v = Math.abs(y - lastY) / dt;
  lastY = y;
  if (v > VMAX) v = 0;
  FLOW.vel += (v - FLOW.vel) * (v > FLOW.vel ? 0.3 : 0.045);
  if (FLOW.vel < 0.0005) FLOW.vel = 0;
  FLOW.energy = Math.min(1, FLOW.vel / 2.2);
  FLOW.phase += (IDLE + GAIN * FLOW.vel) * dt;
  return FLOW;
}
