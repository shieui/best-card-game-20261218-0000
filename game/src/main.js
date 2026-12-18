// Lanternfall's conductor: owns the duel state, runs the turn loop
// (your plays, the strike, the Moth Keeper's answer), paints the table
// after every change, and sets up the deterministic screenshot scenes
// when the page is opened with ?shot=title|play|win|loss&seed=N.
import { summon } from "./cards.js";
import { buildDeck, drawCards, makeRng } from "./deck.js";
import {
  LANES, STARTING_LIGHT, duelOutcome, makeDuellist,
  playCard, resolveStrike, startTurn,
} from "./rules.js";
import { chooseRivalPlay, rivalIntent } from "./ai-opponent.js";
import { cardElement, emptyLaneElement, lanternPips, lightBar } from "./render-table.js";
import { bindKeyboard } from "./input.js";
import {
  hurtSound, loseDirge, playCardSound, selectTick, strikeSound, winFanfare,
} from "./sound.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

let state = null;
let picked = -1;      // index into the player's hand, -1 for none
let laneCursor = 1;   // keyboard lane cursor
let busy = false;     // true while the rival is taking her turn
let discardedThisTurn = false;
let logLines = [];

function log(message) {
  logLines.unshift(message);
  logLines = logLines.slice(0, 7);
}

function newDuel(seed) {
  const rng = makeRng(seed);
  const player = makeDuellist("You", buildDeck("you", rng));
  const rival = makeDuellist("The Moth Keeper", buildDeck("moth", rng));
  state = { player, rival, round: 1, over: false };
  drawCards(player, 5);
  drawCards(rival, 5);
  startTurn(player);
  picked = -1;
  busy = false;
  discardedThisTurn = false;
  logLines = ["Dusk falls. Both hands lie face up — read hers, then play."];
}

function render() {
  const { player, rival } = state;
  $("round-label").textContent = `ROUND ${state.round}`;
  $("player-light").textContent = Math.max(0, player.light);
  $("rival-light").textContent = Math.max(0, rival.light);
  $("player-light").classList.toggle("danger", player.light <= 6);
  $("rival-light").classList.toggle("danger", rival.light <= 6);
  $("player-light-bar").replaceChildren(lightBar(player.light, STARTING_LIGHT));
  $("rival-light-bar").replaceChildren(lightBar(rival.light, STARTING_LIGHT));
  $("player-lanterns").replaceChildren(
    document.createTextNode(`Lanterns ${player.lanterns}/${player.maxLanterns} `),
    lanternPips(player.lanterns, player.maxLanterns),
  );
  $("rival-lanterns").replaceChildren(
    document.createTextNode(`Lanterns ${rival.lanterns}/${rival.maxLanterns} `),
    lanternPips(rival.lanterns, rival.maxLanterns),
  );
  $("intent").textContent = state.over ? "The street is quiet." : rivalIntent(state);
  $("log").replaceChildren(...logLines.map((line) => {
    const div = document.createElement("div");
    div.textContent = line;
    return div;
  }));

  $("rival-hand").replaceChildren(...rival.hand.map((card) =>
    cardElement(card, rival, { size: "rival", dimmed: card.cost > rival.maxLanterns + 2 })));
  $("rival-board").replaceChildren(...rival.board.map((card, lane) =>
    card ? cardElement(card, rival, { size: "board" }) : emptyLaneElement(lane, false)));
  $("player-board").replaceChildren(...player.board.map((card, lane) => {
    if (card) return cardElement(card, player, { size: "board" });
    const targetable = picked >= 0 && !busy && !state.over;
    const slot = emptyLaneElement(lane, targetable);
    if (lane === laneCursor && picked >= 0) slot.classList.add("cursor");
    slot.addEventListener("click", () => playPickedInto(lane));
    return slot;
  }));
  $("player-hand").replaceChildren(...player.hand.map((card, index) => {
    const node = cardElement(card, player, {
      size: "hand",
      selected: index === picked,
      playable: !busy && card.cost <= player.lanterns,
      dimmed: card.cost > player.lanterns,
    });
    node.addEventListener("click", () => pickCard(index));
    return node;
  }));
  $("end-turn").disabled = busy || state.over;
  $("discard-button").disabled = busy || state.over || picked < 0 || discardedThisTurn;
}

function pickCard(index) {
  if (busy || state.over || index >= state.player.hand.length) return;
  picked = picked === index ? -1 : index;
  selectTick();
  render();
}

function playPickedInto(lane) {
  if (busy || state.over || picked < 0) return;
  const events = [];
  const result = playCard(state, state.player, state.rival, picked, lane, events);
  if (!result) {
    log("Not enough lanterns, or that lane is taken.");
    render();
    return;
  }
  if (result.draws > 0) drawCards(state.player, result.draws);
  events.forEach(log);
  picked = -1;
  playCardSound();
  render();
  checkEnding();
}

function discardPicked() {
  if (busy || state.over || picked < 0 || discardedThisTurn) return;
  const [gone] = state.player.hand.splice(picked, 1);
  state.player.lanterns += 1;
  discardedThisTurn = true;
  picked = -1;
  log(`You feed ${gone.name} to the brazier: +1 lantern.`);
  playCardSound();
  render();
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function endTurn() {
  if (busy || state.over) return;
  busy = true;
  picked = -1;
  const strikeEvents = [];
  resolveStrike(state.player, state.rival, strikeEvents);
  strikeEvents.forEach(log);
  if (strikeEvents.length > 0) strikeSound();
  render();
  if (checkEnding()) return;
  await wait(shotMode ? 0 : 900);

  // The Moth Keeper answers: lanterns up, a card drawn, then she plays
  // her best-scoring cards one at a time so you can watch her think.
  const { player, rival } = state;
  startTurn(rival);
  drawCards(rival, 1);
  render();
  for (let guard = 0; guard < 6; guard++) {
    const move = chooseRivalPlay(state);
    if (!move) break;
    const events = [];
    const result = playCard(state, rival, player, move.handIndex, move.lane, events);
    if (!result) break;
    if (result.draws > 0) drawCards(rival, result.draws);
    events.forEach(log);
    playCardSound();
    render();
    if (checkEnding()) return;
    await wait(shotMode ? 0 : 750);
  }
  const rivalEvents = [];
  resolveStrike(rival, player, rivalEvents);
  rivalEvents.forEach(log);
  if (rivalEvents.length > 0) hurtSound();
  render();
  if (checkEnding()) return;
  await wait(shotMode ? 0 : 700);

  state.round += 1;
  discardedThisTurn = false;
  startTurn(player);
  drawCards(player, 1);
  busy = false;
  log(`Round ${state.round}: your lanterns refill to ${player.lanterns}. Her hand is still open — read it.`);
  render();
}

function checkEnding() {
  const outcome = duelOutcome(state);
  if (!outcome) return false;
  state.over = true;
  busy = false;
  const won = outcome === "player";
  $("end-title").textContent = won ? "🏮 VICTORY" : outcome === "draw" ? "BOTH LANTERNS FALL" : "🦋 DEFEAT";
  $("end-title").classList.toggle("win-title", won);
  $("end-text").textContent = won
    ? "The Moth Keeper's lantern gutters and goes dark. Lantern Street glows on — because you read every card she held and answered it."
    : outcome === "draw"
      ? "Two lanterns, one gust of wind. The street applauds both duellists and demands a rematch."
      : "Your lantern sinks into moth-grey dark. She read your open hand better this time — shuffle up and read hers harder.";
  $("final-score").textContent =
    `Final light — You ${Math.max(0, state.player.light)} · Moth Keeper ${Math.max(0, state.rival.light)} · ${state.round} rounds`;
  $("end-overlay").classList.remove("hidden");
  if (won) winFanfare(); else loseDirge();
  render();
  return true;
}

function restart() {
  $("end-overlay").classList.add("hidden");
  $("title-overlay").classList.add("hidden");
  newDuel(Math.floor(Math.random() * 1e9));
  render();
}

// ---- deterministic scenes for screenshots (real renders, set state) ----
function place(duellist, lane, id, tweak) {
  const card = summon(id, duellist.name);
  card.justPlayed = false;
  if (tweak) tweak(card);
  duellist.board[lane] = card;
  return card;
}
function hold(duellist, ids) {
  duellist.hand = ids.map((id) => summon(id, duellist.name));
}

function setupShot(kind) {
  document.body.classList.add("shot");
  newDuel(Number(params.get("seed") || 7));
  const { player, rival } = state;
  if (kind === "title") {
    render();
    return; // title overlay stays up over the dealt table
  }
  $("title-overlay").classList.add("hidden");
  state.round = 5;
  player.light = 14;
  rival.light = 11;
  player.maxLanterns = 6; player.lanterns = 5;
  rival.maxLanterns = 6; rival.lanterns = 2;
  place(rival, 0, "pyre-herald");
  place(rival, 1, "tide-keeper", (c) => { c.guard = 2; });
  place(player, 0, "ash-dancer");
  place(player, 1, "hedge-knight", (c) => { c.guard = 6; c.maxGuard = 6; });
  place(player, 2, "cinder-fox");
  hold(rival, ["aurora-queen", "mist-archer", "briar-scout", "star-lamplighter", "deep-oracle"]);
  hold(player, ["ember-titan", "river-singer", "thorn-witch", "comet-rider", "dawn-herald"]);
  picked = 2; // Thorn Witch raised, lanes glowing
  logLines = [
    "Ash Dancer and Cinder Fox resonate: +1 ⚔ each.",
    "Pyre Herald sparked your lantern for 2.",
    "Her Shrine lane is open — Cinder Fox will strike for 3.",
  ];
  if (kind === "win") {
    rival.light = 0;
    player.light = 9;
    picked = -1;
    place(player, 2, "ember-titan");
    logLines = ["Ember Titan strikes the Shrine lane for 7 — her lantern goes dark."];
    render();
    checkEnding();
    return;
  }
  if (kind === "loss") {
    player.light = 0;
    rival.light = 8;
    picked = -1;
    place(rival, 2, "aurora-queen");
    logLines = ["Aurora Queen strikes the Shrine lane — your lantern goes dark."];
    render();
    checkEnding();
    return;
  }
  render();
}

// ---- wiring ----
$("start-button").addEventListener("click", () => {
  $("title-overlay").classList.add("hidden");
  playCardSound();
  render();
});
$("again-button").addEventListener("click", restart);
$("restart-button").addEventListener("click", restart);
$("end-turn").addEventListener("click", endTurn);
$("discard-button").addEventListener("click", discardPicked);
$("help-button").addEventListener("click", () => $("help-overlay").classList.remove("hidden"));
$("help-close").addEventListener("click", () => $("help-overlay").classList.add("hidden"));
bindKeyboard({
  pickCard,
  moveLane: (delta) => { laneCursor = (laneCursor + delta + LANES.length) % LANES.length; render(); },
  confirmLane: () => playPickedInto(laneCursor),
  endTurn,
  discardPicked,
  restart: () => { if (state.over) restart(); },
  clearPick: () => { picked = -1; render(); },
});

if (shotMode) setupShot(shotMode);
else { newDuel(Math.floor(Math.random() * 1e9)); render(); }
