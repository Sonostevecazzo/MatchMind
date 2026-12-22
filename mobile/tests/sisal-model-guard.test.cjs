const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const script = fs.readFileSync(path.join(root, "scripts/sisal-matchmind.user.js"), "utf8");

test("Sisal userscript is a lightweight probability and color highlighter", () => {
  assert.match(script, /@version\s+4\.0\.0/);
  assert.match(script, /function calculateMatchMindForecast\(/);
  assert.match(script, /function resolveOddsButton\(btn\)/);
  assert.match(script, /function scan\(\)/);
  assert.match(script, /mm-sisal-green/);
  assert.match(script, /mm-sisal-blue/);
  assert.match(script, /mm-sisal-red/);
  assert.match(script, /mm-sisal-selected/);
});

test("Sisal userscript does not manage or submit bets", () => {
  assert.doesNotMatch(script, /autoPlayQueue|sendToMatchMind|captureIncomingPlays|mm-play-queue/);
  assert.doesNotMatch(script, /placeBet|submitBet|confirmBet|autoAddIndexes/i);
});
