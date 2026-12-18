// The Lanternfall rules engine: lanes, resonance, strikes and endings.
// Pure state in, events out — rendering and sound live elsewhere, so the
// same functions drive the player's turn, the rival's turn and the
// deterministic screenshot setups.

export const LANES = ["Bridge", "Market", "Shrine"];
export const STARTING_LIGHT = 20;
export const MAX_LANTERNS = 8;

export function makeDuellist(name, deck) {
  return {
    name,
    light: STARTING_LIGHT,
    lanterns: 0,
    maxLanterns: 2,
    deck,
    hand: [],
    board: [null, null, null],
  };
}

// Resonance: two or more cards of one suit standing together each gain
// +1 power. It rewards committing to a suit, and because both hands are
// face up, the rival can see the pair coming and answer the lane.
export function resonanceBonus(duellist, card) {
  // Only standing cards resonate; a card still in hand shows its printed
  // power, so the number on it never promises a bonus it has not earned.
  if (!duellist.board.includes(card)) return 0;
  const kin = duellist.board.filter((c) => c && c.suit === card.suit).length;
  return kin >= 2 ? 1 : 0;
}

export function effectivePower(duellist, card) {
  return card.power + resonanceBonus(duellist, card);
}

// What a card would do if played right now, used for ability resolution.
export function applyAbility(state, actor, foe, card, events) {
  switch (card.ability) {
    case "spark":
      foe.light -= 1;
      events.push(`${card.name} sparks the rival lantern for 1.`);
      break;
    case "spark2":
      foe.light -= 2;
      events.push(`${card.name} sparks the rival lantern for 2.`);
      break;
    case "mend":
      actor.light = Math.min(STARTING_LIGHT, actor.light + 2);
      events.push(`${card.name} mends ${actor.name} back to ${actor.light} light.`);
      break;
    case "shield":
      card.guard += 2;
      card.maxGuard += 2;
      events.push(`${card.name} raises a thorn shield (+2 guard).`);
      break;
    case "lantern":
      actor.lanterns += 1;
      events.push(`${card.name} lights one more lantern.`);
      break;
    case "bless": {
      const friends = actor.board.filter((c) => c && c !== card);
      if (friends.length > 0) {
        const target = friends.reduce((a, b) => (a.power >= b.power ? a : b));
        target.power += 2;
        events.push(`${card.name} blesses ${target.name} (+2 power).`);
      } else {
        card.power += 1;
        events.push(`${card.name} keeps its own blessing (+1 power).`);
      }
      break;
    }
    case "draw":
      events.push(`${card.name} sings a new card into hand.`);
      break;
    default:
      events.push(`${card.name} takes the lane.`);
  }
  return card.ability === "draw" ? 1 : 0;
}

export function canPlay(duellist, card, lane) {
  return (
    card.cost <= duellist.lanterns &&
    lane >= 0 && lane < LANES.length &&
    duellist.board[lane] === null
  );
}

export function playCard(state, actor, foe, handIndex, lane, events) {
  const card = actor.hand[handIndex];
  if (!card || !canPlay(actor, card, lane)) return null;
  actor.hand.splice(handIndex, 1);
  actor.lanterns -= card.cost;
  card.justPlayed = true;
  actor.board[lane] = card;
  const draws = applyAbility(state, actor, foe, card, events);
  return { card, draws };
}

// The strike: every standing card hits whatever faces it down its lane,
// or the rival's lantern light if the lane is open. Damage is simultaneous
// per lane, fallen cards leave, and the log narrates each exchange.
export function resolveStrike(attacker, defender, events) {
  const hits = [];
  for (let lane = 0; lane < LANES.length; lane++) {
    const card = attacker.board[lane];
    if (!card) continue;
    const power = effectivePower(attacker, card);
    const facing = defender.board[lane];
    if (facing) {
      hits.push({ lane, card, facing, power });
    } else {
      defender.light -= power;
      events.push(`${card.name} strikes the ${LANES[lane]} lane for ${power} light.`);
      hits.push({ lane, card, facing: null, power });
    }
  }
  for (const hit of hits) {
    if (hit.facing) {
      hit.facing.guard -= hit.power;
      events.push(
        `${hit.card.name} hits ${hit.facing.name} for ${hit.power}` +
        (hit.facing.guard <= 0 ? " — it falls." : ` (${hit.facing.guard} guard left).`),
      );
    }
  }
  for (let lane = 0; lane < LANES.length; lane++) {
    if (defender.board[lane] && defender.board[lane].guard <= 0) defender.board[lane] = null;
    if (attacker.board[lane]) attacker.board[lane].justPlayed = false;
  }
  return hits;
}

export function startTurn(duellist) {
  duellist.maxLanterns = Math.min(MAX_LANTERNS, duellist.maxLanterns + 1);
  duellist.lanterns = duellist.maxLanterns;
}

// Null while the duel runs; otherwise "player", "rival" or "draw".
export function duelOutcome(state) {
  const { player, rival } = state;
  if (player.light <= 0 && rival.light <= 0) return "draw";
  if (rival.light <= 0) return "player";
  if (player.light <= 0) return "rival";
  if (player.deck.length === 0 && rival.deck.length === 0 &&
      player.hand.length === 0 && rival.hand.length === 0) {
    if (player.light === rival.light) return "draw";
    return player.light > rival.light ? "player" : "rival";
  }
  return null;
}
