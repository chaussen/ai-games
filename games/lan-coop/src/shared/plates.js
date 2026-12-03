// Floor plates: report when a body is on them. Task T13. Contract: docs/SPEC.md section 6.7.

import { overlaps } from './geom.js';

/** Set `pressed` on every plate: some character or box overlaps it. Touching edges does not count. */
export function recomputePlates(world) {
  const bodies = [...world.chars, ...world.boxes];
  for (const plate of world.plates) plate.pressed = bodies.some((body) => overlaps(plate, body));
}
