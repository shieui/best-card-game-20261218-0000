// The four Lanternfall suits. Each suit has its own colour AND its own
// shape, so a card can be read at thumbnail size without relying on text:
// Ember is a red flame triangle, Tide a blue droplet, Thorn a green leaf,
// Star a gold four-point spark. The glyph is drawn with plain characters.
export const SUITS = {
  ember: { name: "Ember", glyph: "▲", colour: "#e2483d", deep: "#7c1d16", verb: "Burn" },
  tide:  { name: "Tide",  glyph: "●", colour: "#2f7fd0", deep: "#174a7d", verb: "Mend" },
  thorn: { name: "Thorn", glyph: "◆", colour: "#3da35d", deep: "#1d5c33", verb: "Guard" },
  star:  { name: "Star",  glyph: "★", colour: "#e8a812", deep: "#8a5f04", verb: "Shine" },
};

// Every card in the game. cost = lanterns to play, power = damage dealt
// down its lane each strike, guard = damage it can take before falling.
// ability fires once, the moment the card is played, so timing a card is
// a decision separate from where it stands. All names are invented here.
export const CARD_POOL = [
  { id: "cinder-fox",    name: "Cinder Fox",    suit: "ember", cost: 1, power: 2, guard: 1, ability: "spark",  text: "Spark: deal 1 to the rival lantern." },
  { id: "ash-dancer",    name: "Ash Dancer",    suit: "ember", cost: 2, power: 3, guard: 2, ability: "spark",  text: "Spark: deal 1 to the rival lantern." },
  { id: "kiln-warden",   name: "Kiln Warden",   suit: "ember", cost: 3, power: 3, guard: 4, ability: "none",   text: "A wall that bites back." },
  { id: "pyre-herald",   name: "Pyre Herald",   suit: "ember", cost: 4, power: 5, guard: 3, ability: "spark2", text: "Spark: deal 2 to the rival lantern." },
  { id: "ember-titan",   name: "Ember Titan",   suit: "ember", cost: 6, power: 7, guard: 6, ability: "none",   text: "The whole street glows." },
  { id: "tide-keeper",   name: "Tide Keeper",   suit: "tide",  cost: 1, power: 1, guard: 3, ability: "mend",   text: "Mend: restore 2 lantern light." },
  { id: "river-singer",  name: "River Singer",  suit: "tide",  cost: 2, power: 2, guard: 3, ability: "draw",   text: "Draw a card." },
  { id: "mist-archer",   name: "Mist Archer",   suit: "tide",  cost: 3, power: 4, guard: 2, ability: "none",   text: "Arrows out of fog." },
  { id: "deep-oracle",   name: "Deep Oracle",   suit: "tide",  cost: 4, power: 3, guard: 5, ability: "draw",   text: "Draw a card." },
  { id: "tide-serpent",  name: "Tide Serpent",  suit: "tide",  cost: 6, power: 6, guard: 7, ability: "mend",   text: "Mend: restore 2 lantern light." },
  { id: "briar-scout",   name: "Briar Scout",   suit: "thorn", cost: 1, power: 2, guard: 2, ability: "none",   text: "Thorns first, questions later." },
  { id: "hedge-knight",  name: "Hedge Knight",  suit: "thorn", cost: 2, power: 2, guard: 4, ability: "shield", text: "Shield: gain +2 guard." },
  { id: "thorn-witch",   name: "Thorn Witch",   suit: "thorn", cost: 3, power: 4, guard: 3, ability: "none",   text: "Her garden keeps secrets." },
  { id: "oak-sentinel",  name: "Oak Sentinel",  suit: "thorn", cost: 5, power: 4, guard: 8, ability: "shield", text: "Shield: gain +2 guard." },
  { id: "star-lamplighter", name: "Lamplighter", suit: "star", cost: 1, power: 1, guard: 2, ability: "lantern", text: "Gain 1 lantern this turn." },
  { id: "comet-rider",   name: "Comet Rider",   suit: "star",  cost: 2, power: 3, guard: 2, ability: "none",   text: "Fast as a falling wish." },
  { id: "dawn-herald",   name: "Dawn Herald",   suit: "star",  cost: 3, power: 3, guard: 3, ability: "bless",  text: "Bless: a friendly card gains +2 power." },
  { id: "star-cartographer", name: "Cartographer", suit: "star", cost: 4, power: 4, guard: 4, ability: "lantern", text: "Gain 1 lantern this turn." },
  { id: "aurora-queen",  name: "Aurora Queen",  suit: "star",  cost: 6, power: 6, guard: 6, ability: "bless",  text: "Bless: a friendly card gains +2 power." },
];

export function cardById(id) {
  return CARD_POOL.find((card) => card.id === id);
}

// A live copy of a pool card, with its own current guard and power bonus,
// so damage and blessings never mutate the shared pool definitions.
export function summon(id, owner) {
  const base = cardById(id);
  return {
    uid: `${owner}-${id}-${Math.floor(Math.random() * 1e9)}`,
    id: base.id,
    name: base.name,
    suit: base.suit,
    cost: base.cost,
    power: base.power,
    guard: base.guard,
    maxGuard: base.guard,
    ability: base.ability,
    text: base.text,
    owner,
    justPlayed: true,
  };
}
