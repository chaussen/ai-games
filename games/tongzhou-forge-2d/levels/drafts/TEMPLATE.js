// Copy this file to levels/drafts/<id>.js (the id on your card) and fill it in. Run:
//   node tools/check-level.mjs --show levels/drafts/<id>.js
// Everything between "FIXED" markers comes from your card; do not change it.
module.exports = {
  // ---- FIXED (copy from the card)
  id: 'CHANGE-ME', name: 'Change Me', cn: '同舟', want: '林', pal: 'dusk', biome: 'wood',
  // ---- yours
  regrow: true,                      // keep true unless the card says otherwise
  tip: 'One or two sentences, shown once when the isle opens. Name any new character with pinyin and meaning: 金 jīn metal chops wood.',
  signature: 'One sentence: the moment a player will remember.',
  // Rows top to bottom, all the same length. Start with: node tools/assemble-modules.mjs <ids> --height N [--mirror]
  map: [
    '......................................',
    '......................................',
    '......................................',
    '......................................',
    '......................................',
    '......................................',
    'bbbb##################################',
    '~~~~##################################',
    '~~~~##################################',
    '~~~~##################################',
  ],
  spawn: 1.5,                        // x over the deck
  pavilion: 35.5,                    // x on level ground, 3 free cells above
  stones: [['木', 10.5], ['木', 20.5]],   // [character, x]
  write: [],                         // only on the two writing isles
  gems: [[8, 6], [18, 6], [28, 6]],  // [x, y] in the air
  glow: [],                          // [x, y] dusk-only gems, only if the card says so
  clouds: [],                        // always empty
  beats: ['bank', 'gap', 'climb'],   // 3-5 names, see the cheat sheet
  answers: {},                       // cliffs: { '16': ['木'] } keyed by the leftmost column of each C block
};
