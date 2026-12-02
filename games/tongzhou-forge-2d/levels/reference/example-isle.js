// A WORKED EXAMPLE of a finished draft. Not on the ramp (id "example"); the checker runs it with `node tools/check-level.mjs --example`.
// It was started with:  node tools/assemble-modules.mjs S1 C1 B1 P1 --height 12
// and then edited by hand: a step added at x 28-32, the far bank raised in two steps to a plateau for the pavilion (the assembled rows were flat for 9 cells).
// Copy the SHAPE of this file, not its terrain: your card gives you a different isle.
module.exports = {
  id: 'example', name: 'Example', cn: '双木成林', want: '林', pal: 'dusk', regrow: true, biome: 'wood',
  // The tip is shown once when the isle opens. One or two sentences. Name any new character with pinyin and meaning, say what to try.
  tip: 'The thorn hedge in the hollow fears 火 huǒ fire: carry it down and set it beside the hedge. A gap wants 木 mù tree: it grows a bridge.',
  signature: 'A lantern-lit hollow whose floor is choked with thorns; you see the 火 on the rim above before you reach them.',
  map: [
    '..................................................',
    '..................................................',
    '..................................................',
    '.............................................#####',
    '........................................##########',
    '..................TT........#####___##############',
    '........######....TT....#########~~~##############',
    'bbbb############..TT..###########~~~##############',
    '~~~~#############################~~~##############',
    '~~~~#############################~~~##############',
    '~~~~#############################~~~##############',
    '~~~~#############################~~~##############',
  ],
  spawn: 1.5,            // over the deck "bbbb" (columns 0-3)
  pavilion: 47.5,        // on the plateau at the far end: level ground, 3 free cells above
  stones: [['火', 5.5], ['木', 11.5], ['木', 26.5]],      // [character, x]: they fall onto the ground under them
  gems: [[16.5, 6.2], [30.5, 8.4], [41.5, 9.4]],        // [x, y] in the air, y up from the bottom: breadcrumbs, and a 轻功 refill
  glow: [],              // dusk-only gems
  clouds: [],            // always empty (retired)
  beats: ['bank', 'drop', 'thorns', 'gap', 'climb'],
};
