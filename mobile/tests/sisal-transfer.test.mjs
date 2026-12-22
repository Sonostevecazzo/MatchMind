import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = readFileSync(resolve(ROOT, "scripts/sisal-matchmind.user.js"), "utf8");
const bets = readFileSync(resolve(ROOT, "bets.js"), "utf8");
const betsHtml = readFileSync(resolve(ROOT, "bets.html"), "utf8");
const bridge = readFileSync(resolve(ROOT, "sisal-bridge.js"), "utf8");

test("Sisal userscript v4.0.0 has valid install and update metadata", () => {
  assert.doesNotMatch(script, /\[truncated/i);
  assert.doesNotThrow(() => new Function(script));
  assert.match(script, /^\/\/ @version\s+4\.0\.0$/m);
  assert.match(script, /^\/\/ @updateURL\s+https:\/\/raw\.githubusercontent\.com\/Sonostevecazzo\/MatchMind\/main\/mobile\/scripts\/sisal-matchmind\.user\.js$/m);
  assert.match(script, /^\/\/ @downloadURL\s+https:\/\/raw\.githubusercontent\.com\/Sonostevecazzo\/MatchMind\/main\/mobile\/scripts\/sisal-matchmind\.user\.js$/m);
  assert.match(script, /^\/\/ @match\s+https:\/\/www\.sisal\.it\/scommesse\*/m);
  assert.match(script, /const VERSION = "4\.0\.0"/);
});

function getModelApi() {
  const aliasesStart = script.indexOf("  const TEAM_ALIASES =");
  const modelStart = script.indexOf("  const norm =", aliasesStart);
  const modelEnd = script.indexOf("  function getMarketContext(btn)", modelStart);
  assert.ok(aliasesStart >= 0 && modelStart > aliasesStart && modelEnd > modelStart, "model source boundaries exist");
  const declarations = script.slice(aliasesStart, modelStart);
  const model = script.slice(modelStart, modelEnd);
  return new Function(declarations + model + "; return {calculateMatchMindForecast,isKnownTeamName,poisson,canonicalTeam};")();
}

test("Poisson model returns finite probabilities and caches forecasts", () => {
  const { calculateMatchMindForecast, poisson } = getModelApi();
  assert.ok(Math.abs(poisson(1.2, 0) - Math.exp(-1.2)) < 1e-12);
  const first = calculateMatchMindForecast("Roma", "Inter");
  const second = calculateMatchMindForecast("Roma", "Inter");
  assert.equal(first, second, "identical fixture forecasts should reuse the cache");
  for (const key of ["home", "draw", "away", "dc1X", "dcX2", "dc12", "over15", "under15", "over25", "under25", "over35", "under35", "bttsYes", "bttsNo"]) {
    assert.ok(Number.isFinite(first.probabilities[key]), key + " must be finite");
    assert.ok(first.probabilities[key] >= 0 && first.probabilities[key] <= 1, key + " must be in [0,1]");
  }
  const total = first.probabilities.home + first.probabilities.draw + first.probabilities.away;
  assert.ok(total > 0.98 && total <= 1.000001, "truncated Poisson matrix should retain almost all probability mass");
});

test("team matching accepts configured teams and rejects generic page labels", () => {
  const { isKnownTeamName, canonicalTeam } = getModelApi();
  assert.equal(isKnownTeamName("Roma"), true);
  assert.equal(isKnownTeamName("Inter"), true);
  assert.equal(isKnownTeamName("Scommesse Italia"), false);
  assert.equal(isKnownTeamName("Evento principale"), false);
  assert.equal(canonicalTeam("A.S. Roma"), "roma");
});

test("market resolver supports full-time football markets and excludes unsupported markets", () => {
  assert.match(script, /function resolveOddsButton\(btn\)/);
  for (const key of ["dc1X", "dcX2", "dc12", "bttsYes", "bttsNo", "over15", "under15", "over25", "under25", "over35", "under35", "home", "draw", "away"]) {
    assert.ok(script.includes('key: "' + key + '"'), "resolver must map " + key);
  }
  for (const exclusion of ["primo tempo", "secondo tempo", "handicap", "corner", "cartellin", "marcatore", "rigore"]) {
    assert.ok(script.includes('mNorm.includes("' + exclusion + '")'), "resolver must exclude " + exclusion);
  }
});

test("single and multiple match detection require known teams before scanning odds", () => {
  assert.match(script, /function detectSingleMatch\(\)/);
  assert.match(script, /function detectMultipleMatches\(\)/);
  assert.match(script, /detectMultipleMatches\(\)\.filter\(m=>isKnownTeamName\(m\.home\)&&isKnownTeamName\(m\.away\)\)/);
  assert.match(script, /if \(match && isKnownTeamName\(match\.home\) && isKnownTeamName\(match\.away\)\)/);
  assert.match(script, /function scanContainer\(container, home, away\)/);
});

test("probability badges and market colors are calculated within the same event and market", () => {
  assert.match(script, /function classify\(rows\)/);
  assert.match(script, /const key=\[canonicalTeam\(row\.home\),canonicalTeam\(row\.away\),groupKey\]\.join\("\\|"\)/);
  assert.match(script, /if \(ev>=0\.03\) color="green"/);
  assert.match(script, /else if \(ev<0\) color="red"/);
  assert.match(script, /row\.odd===maxOdd && group\.length>1/);
  for (const cls of ["mm-sisal-green", "mm-sisal-blue", "mm-sisal-red", "mm-sisal-neutral", "mm-sisal-selected"]) {
    assert.ok(script.includes(cls), cls + " styling must exist");
  }
  assert.match(script, /Probabilità MatchMind/);
  assert.match(script, /EV stimato/);
});

test("scanner is mutation-driven and avoids observing its own probability badges", () => {
  assert.match(script, /function scan\(\)/);
  assert.match(script, /function scheduleScan\(delay=500\)/);
  assert.match(script, /new MutationObserver\(mutations=>/);
  assert.match(script, /target\.closest && target\.closest\("\."\+TAG_CLASS\)/);
  assert.match(script, /node\.matches\("\."\+TAG_CLASS\) \|\| node\.querySelector\("\."\+TAG_CLASS\)/);
  assert.match(script, /scheduleScan\(700\)/);
});

test("Sisal highlighter is read-only and does not create legacy widgets or submit bets", () => {
  assert.doesNotMatch(script, /autoPlayQueue|sendToMatchMind|captureIncomingPlays|MATCHMIND_SISAL_ODDS/);
  assert.doesNotMatch(script, /\.click\(\)|\.submit\(\)|requestSubmit\(/);
  assert.doesNotMatch(script, /widget\.id\s*=\s*["']mm-widget["']/);
  assert.match(script, /pointer-events:none/);
  assert.match(script, /btn\.appendChild\(tag\)/);
});

test("NBA selections remain excluded from the football-only Sisal bridge", () => {
  assert.match(bets, /row\.sport!=="nba"/);
  assert.match(bets, /Trasferimento NBA non disponibile/);
  assert.match(bridge, /if \(row && row\.sport === "nba"\) return/);
  assert.match(bridge, /base \+ "#mmplay=" \+ encoded/);
  assert.match(betsHtml, /id="nbaBuilderView"/);
});
