"""Structural and regression checks for the MatchMind mobile PWA."""
import json, subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parent
manifest=json.loads((ROOT/"manifest.webmanifest").read_text(encoding="utf-8"))
assert manifest.get("name") and manifest.get("display")=="standalone"
required=["index.html","matches.html","live.html","explore.html","league.html","team.html","match.html","players.html","analysis-lab.html","bets.html","data.html","settings.html"]
for name in required:
    path=ROOT/name
    assert path.is_file(), f"Missing screen: {name}"
    html=path.read_text(encoding="utf-8")
    assert '<html lang="it">' in html, f"{name} must declare Italian"
for name in ["site-core.js","sports-switch.js","bets.js","bets-engine.js","nba-builder.js","nba-builder-ui.js","ai-engine.js","elo.js","live.js","site-pages.js","sisal-bridge.js","sw.js"]:
    subprocess.run(["node","--check",str(ROOT/name)],check=True)
subprocess.run(["node","--check",str(ROOT/"nba-engine.mjs")],check=True)
nba_api=(ROOT/"functions"/"api"/"public"/"nba.js").read_text(encoding="utf-8")
subprocess.run(["node","--input-type=module","--check"],input=nba_api,text=True,check=True)
subprocess.run(["node","--check",str(ROOT/"scripts"/"sisal-matchmind.user.js")],check=True)
bets=(ROOT/"bets.js").read_text(encoding="utf-8")
bets_html=(ROOT/"bets.html").read_text(encoding="utf-8")
sw=(ROOT/"sw.js").read_text(encoding="utf-8")
sisal=(ROOT/"scripts"/"sisal-matchmind.user.js").read_text(encoding="utf-8")
settings=(ROOT/"settings.html").read_text(encoding="utf-8")
pages=(ROOT/"site-pages.js").read_text(encoding="utf-8")
readme=(ROOT/"README.md").read_text(encoding="utf-8")

# NBA builder integration: one shared local slip, no fake odds, football-only Sisal bridge.
assert "nba-builder-ui.js" in bets_html and "nba-builder.js" in bets_html
assert 'data-builder-sport="nba"' in bets_html and 'id="nbaBuilderView"' in bets_html
assert "return footballRows.concat(nbaRows);" in bets, "NBA and football must render in the same shared slip"
assert "const rows=selectedRows();" in bets and "count.textContent=String(rows.length)" in bets, "Shared slip count must include football and NBA"
nba_ui=(ROOT/"nba-builder-ui.js").read_text(encoding="utf-8")
nba_builder=(ROOT/"nba-builder.js").read_text(encoding="utf-8")
assert 'localStorage.setItem(KEY,JSON.stringify(rows))' in nba_ui, "NBA builder must persist in the existing shared selections store"
assert 'timeZone:"Europe/Rome"' in nba_ui and 'timeZone:"Europe/Rome"' in nba_builder, "NBA date labels and proposals must use Europe/Rome"
assert 'game.status!=="NS"' in nba_builder and 'g.status==="NS"' in nba_ui and "kickoff<=now" in nba_builder and "Date.parse(g.start)>now" in nba_ui, "Only future scheduled NBA fixtures may be selected"
assert "isRegularSeasonGame" in (ROOT/"nba-engine.mjs").read_text(encoding="utf-8") and "STATUS_POSTPONED" not in (ROOT/"nba-engine.mjs").read_text(encoding="utf-8"), "NBA model must exclude preseason and never map postponed fixtures to scheduled"
assert "function settleResult(game,side)" in nba_builder and "settleResult(game,selection.side)" in bets, "NBA archive must validate scores before settling"
assert "Trasferimento NBA non disponibile" in bets, "NBA must not be sent to the football-only Sisal bridge"
assert "matchmind-pwa-v163-nba-pregame-corrections" in sw and "./nba-builder-ui.js?v=20261222-nba-builder-3" in sw, "PWA cache must include the current NBA builder assets"
assert bets.count('data-duplicate-ticket=') == 2, "Both open and archived tickets must expose duplication"
assert "function duplicateTicket(ticket)" in bets and 'status:"Da giocare",result:null' in bets

assert bets.count('data-duplicate-ticket=') == 2, "Both open and archived tickets must expose duplication"
assert "function duplicateTicket(ticket)" in bets and 'status:"Da giocare",result:null' in bets
assert "// @version      4.0.0" in sisal and 'const VERSION = "4.0.0"' in sisal, "Sisal highlighter release metadata must match"
assert "function calculateMatchMindForecast(" in sisal and "function resolveOddsButton(btn)" in sisal
assert "function scan()" in sisal and "mm-sisal-green" in sisal and "mm-sisal-blue" in sisal and "mm-sisal-red" in sisal
assert "autoPlayQueue" not in sisal and "sendToMatchMind" not in sisal and 'widget.id = "mm-widget"' not in sisal, "Sisal script must not create the legacy widget or submit bets"
assert "non sono integrati: non è stato verificato un endpoint pubblico gratuito e stabile" in pages, "Unverified model providers must not be presented as active"
assert "does not call OddsPapi or any paid odds service" in readme and "returned by OddsPapi" not in readme, "Do not document a paid/unverified odds integration as active"
assert "Il Live funziona solo se API_FOOTBALL_KEY" not in settings, "ESPN must remain available without API keys"
core=(ROOT/"site-core.js").read_text(encoding="utf-8")
api=(ROOT/"functions"/"api"/"competition-calendar.js").read_text(encoding="utf-8")
assert all(name in core for name in ['"serie-a"','"champions-league"','"europa-league"','"nations-league"'])
assert all(name in api for name in ['"serie-a"','"champions-league"','"europa-league"','"nations-league"'])
assert 'slug: "uefa.nations"' in api
assert "fetchDirectNationsLeague" in core and "fetchCompetitionFromEspn" in api and "slug: \"uefa.nations\"" in api
assert "matchmind-multipage-cache-v16-cornerflick-nations-history" in core
# The GitHub Pages data path must retain an official Nations League fallback.
assert "fetchCornerflickNationsHistory" in core and "fetchCornerflickNationsHistory" in api
assert "cornerflick.com/football/leagues/nations-league/results/season.json" in core
assert "cornerflick.com/football/leagues/nations-league/results/season.json" in api
assert "function nationsLeagueOfficialFallback" in core
assert 'const official=nationsLeagueOfficialFallback()' in core
assert "Calendario futuro: fallback ufficiale UEFA" in core

# Prediction-only PWA: the installed shell must not preload Live, Archive or NBA assets.
bets_html=(ROOT/"bets.html").read_text(encoding="utf-8")
assert 'data-title="Previsioni"' in bets_html
assert 'data-bets-tab="live"' not in bets_html and 'data-bets-tab="archive"' not in bets_html
sw=(ROOT/"sw.js").read_text(encoding="utf-8")
for asset in ["./live.html","./nba.html","./nba.css","./nba.js","./nba-engine.mjs"]:
    assert asset not in sw, f"Obsolete asset still preloaded by prediction-only PWA: {asset}"
# Execute every unit/regression test, not only syntax checks.
test_files=sorted((ROOT/"tests").glob("*.test.mjs"))+sorted((ROOT/"tests").glob("*.test.cjs"))
assert test_files, "No JavaScript regression tests discovered"
subprocess.run(["node","--test",*[str(path) for path in test_files]],cwd=ROOT,check=True)
print(f"MatchMind PWA checks and {len(test_files)} JavaScript test files passed.")
