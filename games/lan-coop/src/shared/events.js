// Level events: returns (step 1b, T27) and step 6b: falls (T26); key and finish come in T28-T29.
// Contract: docs/SPEC.md sections 6.1, 14.3 and 14.4.

import { FALL_RETURN_TICKS, BOX_RETURN_TICKS, CHAR_W, CHAR_H } from './constants.js';
import { sortChars, freshChar, freshBox, placeTaken, placeAtSpawn } from './world.js';

/** Does this body touch the bottom edge of the world? */
function atBottom(world, body) {
  return body.y + body.h === world.level.height;
}

/** Move every body of one list that touches the bottom edge into `out`, in list order. */
function takeFrom(world, list, kind, wait) {
  const kept = [];
  for (const body of list) {
    if (atBottom(world, body)) world.out.push({ id: body.id, kind, back: world.tick + wait });
    else kept.push(body);
  }
  return kept;
}

/**
 * SPEC 14.3: with an open bottom, every body with y + h === level.height falls out:
 * characters first in list order, then boxes in list order. Returns true if anything fell.
 */
export function takeFallen(world) {
  if (world.level.bottom !== 'open') return false;
  const before = world.out.length;
  world.chars = takeFrom(world, world.chars, 'char', FALL_RETURN_TICKS);
  world.boxes = takeFrom(world, world.boxes, 'box', BOX_RETURN_TICKS);
  return world.out.length > before;
}

/** SPEC 14.4 char: a fresh character at the addCharacter place, or false when there is no room. */
function returnChar(world, id) {
  const spot = placeAtSpawn(world, id, CHAR_W, CHAR_H);
  if (!spot) return false;
  world.chars.push(freshChar(id, spot.x, spot.y));
  sortChars(world.chars);
  return true;
}

/** SPEC 14.4 box: back at its own level rect only if that rect overlaps nothing; never elsewhere. */
function returnBox(world, id) {
  const levelBoxes = world.level.boxes;
  const home = levelBoxes.find((b) => b.id === id);
  if (placeTaken(world, home)) return false;
  world.boxes.push(freshBox(home));
  const order = (b) => levelBoxes.findIndex((l) => l.id === b.id);
  world.boxes.sort((a, b) => order(a) - order(b));
  return true;
}

/** Step 1b (SPEC 14.4): every `out` entry whose time has come, in list order, comes back if it has room. */
export function bringBack(world) {
  if (world.out.length === 0) return;
  const waiting = [];
  for (const entry of world.out) {
    const due = entry.back <= world.tick;
    const back = due && (entry.kind === 'char' ? returnChar(world, entry.id) : returnBox(world, entry.id));
    if (!back) waiting.push(entry);
  }
  world.out = waiting;
}
