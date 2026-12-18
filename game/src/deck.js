// Deck building and the seeded shuffle. A seed makes screenshot setups
// and rematches reproducible; ordinary play seeds from the clock.
import { CARD_POOL, summon } from "./cards.js";

// Small fast deterministic generator (mulberry32) — enough for shuffling.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled(items, rng) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Each duellist brings thirty cards: cheap openers twice over, the big
// finishers once. The curve means early turns are about lanes, late turns
// about which finisher the open hand has been threatening all along.
const RECIPE = [
  ["cinder-fox", 2], ["ash-dancer", 2], ["kiln-warden", 2], ["pyre-herald", 1], ["ember-titan", 1],
  ["tide-keeper", 2], ["river-singer", 2], ["mist-archer", 2], ["deep-oracle", 1], ["tide-serpent", 1],
  ["briar-scout", 2], ["hedge-knight", 2], ["thorn-witch", 2], ["oak-sentinel", 1],
  ["star-lamplighter", 2], ["comet-rider", 2], ["dawn-herald", 2], ["star-cartographer", 1], ["aurora-queen", 1],
];

export function buildDeck(owner, rng) {
  const ids = [];
  for (const [id, copies] of RECIPE) {
    for (let n = 0; n < copies; n++) ids.push(id);
  }
  return shuffled(ids, rng).map((id) => summon(id, owner));
}

export function drawCards(duellist, count) {
  const drawn = [];
  for (let n = 0; n < count && duellist.deck.length > 0; n++) {
    drawn.push(duellist.deck.pop());
  }
  duellist.hand.push(...drawn);
  return drawn;
}

export function poolSize() {
  return CARD_POOL.length;
}
