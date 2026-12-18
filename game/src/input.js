// Keyboard control, mirroring the mouse exactly: 1–7 pick a card from
// your hand, ← → move the lane cursor, Enter plays, D discards the picked
// card for a lantern, Space ends the turn, R restarts after an ending.
export function bindKeyboard(handlers) {
  window.addEventListener("keydown", (event) => {
    const key = event.key;
    if (key >= "1" && key <= "7") {
      handlers.pickCard(Number(key) - 1);
    } else if (key === "ArrowLeft") {
      handlers.moveLane(-1);
      event.preventDefault();
    } else if (key === "ArrowRight") {
      handlers.moveLane(1);
      event.preventDefault();
    } else if (key === "Enter") {
      handlers.confirmLane();
    } else if (key === " ") {
      handlers.endTurn();
      event.preventDefault();
    } else if (key === "d" || key === "D") {
      handlers.discardPicked();
    } else if (key === "r" || key === "R") {
      handlers.restart();
    } else if (key === "Escape") {
      handlers.clearPick();
    }
  });
}
