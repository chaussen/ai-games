// Moving platforms. Task T14. Contract: docs/SPEC.md section 6.7.
// Riders come in T15: here any body in the way stops the platform.

import { overlaps } from './geom.js';

/** Is any plate listed by this platform pressed? Unknown ids are rejected by parseLevel. */
function platePressed(world, id) {
  const plate = world.plates.find((p) => p.id === id);
  return plate !== undefined && plate.pressed;
}

/** Would the platform at x,y overlap a solid, another platform or any body? */
function blockedAt(world, platform, x, y) {
  const r = { x, y, w: platform.w, h: platform.h };
  for (const solid of world.level.solids) if (overlaps(r, solid)) return true;
  for (const other of world.platforms) if (other !== platform && overlaps(r, other)) return true;
  for (const body of world.chars) if (overlaps(r, body)) return true;
  for (const body of world.boxes) if (overlaps(r, body)) return true;
  return false;
}

/** Move one platform up to `speed` single units toward target, stopping early when blocked. */
function stepToward(world, platform, speed, target) {
  const dx = Math.sign(target.x - platform.x);
  const dy = Math.sign(target.y - platform.y);
  for (let moved = 0; moved < speed; moved++) {
    if (platform.x === target.x && platform.y === target.y) return;
    const nx = platform.x + dx;
    const ny = platform.y + dy;
    if (blockedAt(world, platform, nx, ny)) return;
    platform.x = nx;
    platform.y = ny;
  }
}

/** Step 2 of a tick: read the plates (already recomputed), then move platforms in level order. */
export function movePlatforms(world) {
  for (let i = 0; i < world.platforms.length; i++) {
    const platform = world.platforms[i];
    const spec = world.level.platforms[i];
    const target = spec.plates.some((id) => platePressed(world, id)) ? spec.to : spec.from;
    stepToward(world, platform, spec.speed, target);
  }
}
