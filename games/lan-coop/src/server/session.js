// Players and their characters. No networking in this file. Task T19; P3 amends per SPEC §17.

import { createWorld, step, snapshot, resetWorld, addCharacter, removeCharacter, allCharIds } from '../shared/sim.js';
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

/** Every character id, in play or out (§17: out ones count too). */
function existingIds(session) {
  return allCharIds(session.world);
}

export function join(session, clientId) {
  const existing = session.players.get(clientId);
  if (existing) return existing.charId;

  const owned = ownedIds(session);
  const ids = existingIds(session);
  // An out character can be taken as it is: the return rule (§14.4) puts it back in play.
  for (const id of ids) {
    if (owned.has(id)) continue;
    session.players.set(clientId, { charId: id, latch: createInputLatch() });
    return id;
  }

  if (ids.length >= session.level.maxCharacters) return null;
  const used = new Set(ids);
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
  if (existingIds(session).length > session.level.minCharacters) removeCharacter(session.world, player.charId);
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
