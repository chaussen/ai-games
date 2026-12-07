// LOCKED FILE. Coders must not edit it. Only John tunes these values (see README.md and docs/PLAYTEST.md).
// All simulation numbers are INTEGERS. 100 simulation units = 1 character width.
export const U = 100;
export const TICK_HZ = 60;
export const CHAR_W = 100;
export const CHAR_H = 100;

// Tunable feel values
export const WALK_SPEED = 10;        // units per tick
export const GRAVITY = 1;            // units per tick, per tick
export const JUMP_SPEED = 17;        // units per tick. Jump height = 17+16+...+1 = 153
export const MAX_FALL = 30;          // units per tick
export const JUMP_BUFFER_TICKS = 6;  // a press this shortly before landing still jumps
export const COYOTE_TICKS = 6;       // a press this shortly after leaving a ledge still jumps

// Pushing (design rule P-3, P-4)
export const CHAR_PUSH = 1;          // strength of one walking character
export const IDLE_CHAR_LOAD = 1;     // weight of a character who is not walking
export const OPPOSING_CHAR_LOAD = 2; // weight of a character walking against the push

// Display and network
export const RENDER_SCALE = 0.4;     // 3200 x 1800 units -> 1280 x 720 pixels
export const PROTOCOL_VERSION = 2;    // 2 since P3: state carries out, key, finished
export const MAX_MESSAGE_CHARS = 1024;

// Level events (stage P3, design 5.4)
export const FALL_RETURN_TICKS = 0;   // D8: a fallen character is out for one tick, then re-enters at the top
export const BOX_RETURN_TICKS = 0;    // D8: a lost box comes back at once, once its place is clear
export const RESET_HOLD_MS = 1000;    // LAN page: hold R this long to reset the level for everyone
