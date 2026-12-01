// The page each LAN player sees. Task T22. Contract: docs/SPEC.md section 13.
// Must be importable in Node: never touch window/document at the top level of this file.

/** Returns { stop() }. */
export function startLan({ window, canvas, hud, WebSocketImpl, url }) {
  throw new Error('Not implemented yet: T22 startLan');
}
