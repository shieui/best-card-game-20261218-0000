// Rendering the table: one DOM element per card, built from suit colour
// and shape so values read at a glance. Cost sits in a lantern badge at
// the top corner, power and guard are the two big numbers at the foot,
// and a resonance glow marks cards standing with a suit-mate.
import { SUITS } from "./cards.js";
import { LANES, effectivePower, resonanceBonus } from "./rules.js";

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// A single face-up card. size is "hand" (yours, large), "rival" (her open
// hand, smaller) or "board" (standing in a lane).
export function cardElement(card, owner, options = {}) {
  const suit = SUITS[card.suit];
  const node = el("div", `card suit-${card.suit} size-${options.size || "hand"}`);
  node.style.setProperty("--suit", suit.colour);
  node.style.setProperty("--suit-deep", suit.deep);
  if (options.selected) node.classList.add("selected");
  if (options.playable) node.classList.add("playable");
  if (options.dimmed) node.classList.add("dimmed");
  if (card.justPlayed && options.size === "board") node.classList.add("just-played");
  node.dataset.uid = card.uid;

  const head = el("div", "card-head");
  head.append(el("span", "card-cost", String(card.cost)));
  head.append(el("span", "card-glyph", suit.glyph));
  head.append(el("span", "card-suit-name", suit.name));
  node.append(head);

  node.append(el("div", "card-art", suit.glyph));
  node.append(el("div", "card-name", card.name));
  if (options.size !== "rival") node.append(el("div", "card-text", card.text));

  const bonus = owner ? resonanceBonus(owner, card) : 0;
  const power = owner ? effectivePower(owner, card) : card.power;
  const foot = el("div", "card-foot");
  const powerBox = el("span", "stat power", `⚔ ${power}`);
  if (bonus > 0) powerBox.classList.add("resonant");
  const guardBox = el("span", "stat guard", `⛨ ${card.guard}`);
  if (card.guard < card.maxGuard) guardBox.classList.add("wounded");
  foot.append(powerBox, guardBox);
  node.append(foot);
  if (bonus > 0 && options.size === "board") {
    node.append(el("div", "resonance-tag", "RESONANCE +1"));
  }
  return node;
}

// An empty lane slot, labelled with the lane it guards.
export function emptyLaneElement(lane, targetable) {
  const node = el("div", "lane-slot" + (targetable ? " targetable" : ""));
  node.append(el("div", "lane-name", LANES[lane]));
  node.append(el("div", "lane-hint", targetable ? "play here" : "open lane"));
  return node;
}

export function lanternPips(lit, total) {
  const wrap = el("span", "lantern-pips");
  for (let i = 0; i < total; i++) {
    wrap.append(el("span", "pip" + (i < lit ? " lit" : ""), "✦"));
  }
  return wrap;
}

export function lightBar(light, max) {
  const wrap = el("div", "light-bar");
  const fill = el("div", "light-fill");
  fill.style.width = `${Math.max(0, Math.min(100, (light / max) * 100))}%`;
  if (light <= 6) fill.classList.add("danger");
  wrap.append(fill);
  return wrap;
}
