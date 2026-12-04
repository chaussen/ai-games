// Players and their characters. No networking in this file. Task T19. Contract: docs/SPEC.md section 10.

import { createWorld, step, snapshot, resetWorld, addCharacter, removeCharacter } from '../shared/sim.js';
import { createInputLatch } from '../shared/input.js';

export function createSession(level) {
  return { level, world: createWorld(level), players: new Map(), resetPending: false };
}

/** Character ids that already have an owner. */
function ownedIds(session) {
  const ids = new Set();
  for (const player of session.players.values()) ids.add(player.charId);
  return ids;
}

export function join(session, clientId) {
  const existing = session.players.get(clientId);
  if (existing) return existing.charId;

  const owned = ownedIds(session);
  const free = session.world.chars.find((c) => !owned.has(c.id));
  if (free) {
    session.players.set(clientId, { charId: free.id, latch: createInputLatch() });
    return free.id;
  }

  if (session.world.chars.length >= session.level.maxCharacters) return null;
  const used = new Set(session.world.chars.map((c) => c.id));
  for (let n = 1; n <= session.level.maxCharacters; n++) {
    const id = `c${n}`;
    if (used.has(id)) continue;
    // addCharacter throws when every spawn column is filled to the top; that player is told "full"
    // instead of the exception escaping a socket handler and stopping the host for everyone.
    try {
      addCharacter(session.world, id);
    } catch (noRoom) {
      return null;
    }
    session.players.set(clientId, { charId: id, latch: createInputLatch() });
    return id;
  }
  return null;
}

export function leave(session, clientId) {
  const player = session.players.get(clientId);
  if (!player) return;
  session.players.delete(clientId);
  if (session.world.chars.length > session.level.minCharacters) removeCharacter(session.world, player.charId);
}

export function setInput(session, clientId, input) {
  const player = session.players.get(clientId);
  if (player) player.latch.set(input);
}

export function requestReset(session) {
  session.resetPending = true;
}

export function tickSession(session) {
  if (session.resetPending) {
    session.world = resetWorld(session.world);
    session.resetPending = false;
  }
  const inputs = {};
  for (const player of session.players.values()) inputs[player.charId] = player.latch.take();
  step(session.world, inputs);
  return snapshot(session.world);
}

/** Owned character ids, sorted by number (c2 before c10). */
export function listPlayers(session) {
  return [...session.players.values()]
    .map((player) => player.charId)
    .sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}
