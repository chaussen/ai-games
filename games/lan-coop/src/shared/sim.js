// The ONLY public door into the physics. Tests, host and pages import from here.
// You may split the inside into other files in src/shared/. Contract: docs/SPEC.md sections 5 and 6.

export function createWorld(level, options = {}) {
  throw new Error('Not implemented yet: T02 createWorld');
}

/** Advance the world by exactly one tick. Changes `world` and returns it. */
export function step(world, inputs = {}) {
  throw new Error('Not implemented yet: T02 step');
}

export function snapshot(world) {
  throw new Error('Not implemented yet: T02 snapshot');
}

export function addCharacter(world, id) {
  throw new Error('Not implemented yet: T02 addCharacter');
}

export function removeCharacter(world, id) {
  throw new Error('Not implemented yet: T02 removeCharacter');
}

export function resetWorld(world) {
  throw new Error('Not implemented yet: T02 resetWorld');
}
