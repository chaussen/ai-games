// Checks every message a player sends. Task T18. Contract: docs/SPEC.md section 9.
import { MAX_MESSAGE_CHARS } from '../shared/constants.js';

/** Returns a clean message object, or null. Must never throw. */
export function parseClientMessage(raw) {
  if (typeof raw !== 'string' || raw.length > MAX_MESSAGE_CHARS) return null;
  let sent;
  try {
    sent = JSON.parse(raw);
  } catch (badText) {
    return null;
  }
  if (typeof sent !== 'object' || sent === null || Array.isArray(sent)) return null;
  const kind = sent.t;
  if (kind === 'hello') return isInteger(sent.v) ? { t: 'hello', v: sent.v } : null;
  if (kind === 'input') {
    if (isBool(sent.left) && isBool(sent.right) && isBool(sent.jump)) {
      return { t: 'input', left: sent.left, right: sent.right, jump: sent.jump };
    }
    return null;
  }
  if (kind === 'reset') return { t: 'reset' };
  if (kind === 'ping') return isNumber(sent.id) ? { t: 'ping', id: sent.id } : null;
  return null;
}

const isInteger = (value) => Number.isInteger(value);
const isNumber = (value) => Number.isFinite(value);
const isBool = (value) => value === true || value === false;
