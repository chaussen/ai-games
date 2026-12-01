// Level loading and checking. Task T02. Contract: docs/SPEC.md section 4.

export class LevelError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LevelError';
  }
}

/** Check raw level data and return an independent deep copy. Throws LevelError. */
export function parseLevel(data) {
  throw new Error('Not implemented yet: T02 parseLevel');
}
