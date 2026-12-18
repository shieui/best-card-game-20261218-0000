// The Moth Keeper, Lanternfall's rival. Her hand is face up like yours,
// and her intent is announced before she acts, so every move she makes is
// one you could read a turn early and counter: block the lane she names,
// race her when she mends, or bait the spark onto a shielded card.
import { LANES, canPlay, effectivePower } from "./rules.js";

// Score one possible play: face damage now, a blocker where you are
// threatening lethal, resonance pairs, and not wasting lanterns.
function scorePlay(state, handIndex, lane) {
  const { player, rival } = state;
  const card = rival.hand[handIndex];
  if (!canPlay(rival, card, lane)) return -Infinity;
  let score = card.power * 2 + card.guard;
  const facing = player.board[lane];
  if (!facing) score += card.power * 3;               // open lane = light damage
  if (facing && card.power >= facing.guard) score += 6; // trades up, clears the lane
  if (facing && effectivePower(player, facing) >= 4) score += 5; // block a heavy hitter
  const kin = rival.board.filter((c) => c && c.suit === card.suit).length;
  if (kin === 1) score += 4;                           // completes a resonance pair
  if (card.ability === "spark" || card.ability === "spark2") {
    score += player.light <= 4 ? 8 : 2;                // smells lethal
  }
  if (card.ability === "mend" && rival.light <= 8) score += 5;
  if (card.ability === "draw" && rival.hand.length <= 2) score += 3;
  score -= (rival.lanterns - card.cost) * 0.4;         // prefer spending the turn
  return score;
}

// The single best play available, or null when she should hold.
export function chooseRivalPlay(state) {
  let best = null;
  for (let i = 0; i < state.rival.hand.length; i++) {
    for (let lane = 0; lane < LANES.length; lane++) {
      const score = scorePlay(state, i, lane);
      if (score > -Infinity && (!best || score > best.score)) {
        best = { handIndex: i, lane, score };
      }
    }
  }
  return best;
}

// The sentence shown above her board. It is honest: it names the lane of
// her strongest standing card, or the card she is saving lanterns for.
export function rivalIntent(state) {
  const { player, rival } = state;
  let strongest = null;
  for (let lane = 0; lane < LANES.length; lane++) {
    const card = rival.board[lane];
    if (card && (!strongest || effectivePower(rival, card) > effectivePower(rival, strongest.card))) {
      strongest = { card, lane };
    }
  }
  if (strongest && !player.board[strongest.lane]) {
    return `The Moth Keeper will strike your open ${LANES[strongest.lane]} lane for ${effectivePower(rival, strongest.card)}. Block it or race her.`;
  }
  if (strongest) {
    return `The Moth Keeper's ${strongest.card.name} is chewing through your ${LANES[strongest.lane]} guard.`;
  }
  const threat = rival.hand
    .filter((c) => c.cost > rival.maxLanterns)
    .sort((a, b) => b.power - a.power)[0];
  if (threat) {
    return `The Moth Keeper is saving lanterns for ${threat.name} (${threat.power} power). Finish a lane before it lands.`;
  }
  return "The Moth Keeper watches your open hand, waiting for a lane to open.";
}
