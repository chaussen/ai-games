// Rectangle helpers. A rect is { x, y, w, h }. x,y is the TOP-LEFT corner; y grows DOWNWARD.
// Task T01. Contract: docs/SPEC.md section 3.

export function overlaps(a, b) {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

export function overlapX(a, b) {
  const lo = a.x > b.x ? a.x : b.x;
  const hi = (a.x + a.w) < (b.x + b.w) ? (a.x + a.w) : (b.x + b.w);
  return hi - lo > 0 ? hi - lo : 0;
}

export function overlapY(a, b) {
  const lo = a.y > b.y ? a.y : b.y;
  const hi = (a.y + a.h) < (b.y + b.h) ? (a.y + a.h) : (b.y + b.h);
  return hi - lo > 0 ? hi - lo : 0;
}

export function isOnTopOf(upper, lower) {
  return upper.y + upper.h === lower.y && overlapX(upper, lower) > 0;
}

export function isDirectlyAhead(mover, other, dir) {
  if (dir === 1) return mover.x + mover.w === other.x && overlapY(mover, other) > 0;
  if (dir === -1) return other.x + other.w === mover.x && overlapY(mover, other) > 0;
  return false;
}
