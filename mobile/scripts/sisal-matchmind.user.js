// ==UserScript==
// @name         MatchMind · Evidenziatore Sisal
// @namespace    https://sonostevecazzo.github.io/MatchMind/
// @version      4.0.0
// @description  Evidenzia le selezioni Sisal con probabilità MatchMind e colori comparativi.
// @match        https://www.sisal.it/scommesse*
// @match        https://www.sisal.it/scommesse-matchpoint*
// @match        https://scommesse.sisal.it/*
// @match        https://sisal.it/scommesse*
// @updateURL    https://raw.githubusercontent.com/Sonostevecazzo/MatchMind/main/mobile/scripts/sisal-matchmind.user.js
// @downloadURL  https://raw.githubusercontent.com/Sonostevecazzo/MatchMind/main/mobile/scripts/sisal-matchmind.user.js
// @grant        GM_addStyle
// @run-at       document-idle
// ==/UserScript==

(function () {
  "use strict";
  const VERSION = "4.0.0";
  const CACHE = new Map();
  const STYLE_ID = "mm-sisal-highlight-style";
  const TAG_CLASS = "mm-sisal-probability";
  let scanTimer = null;
  let scanning = false;

  const TEAM_ALIASES = {
    // Serie A
    inter: ["inter", "internazionale", "fc inter", "fc internazionale", "inter milan"],
    milan: ["milan", "ac milan", "acmilan"],
    juventus: ["juventus", "juve", "juventus fc"],
    roma: ["roma", "as roma"],
    lazio: ["lazio", "ss lazio"],
    napoli: ["napoli", "ssc napoli"],
    verona: ["verona", "hellas verona", "hellas"],
    atalanta: ["atalanta", "atalanta bc"],
    fiorentina: ["fiorentina", "acf fiorentina"],
    bologna: ["bologna", "bologna fc"],
    torino: ["torino", "toro", "torino fc"],
    monza: ["monza", "ac monza"],
    udinese: ["udinese", "udinese calcio"],
    lecce: ["lecce", "us lecce"],
    empoli: ["empoli", "empoli fc"],
    cagliari: ["cagliari", "cagliari calcio"],
    genoa: ["genoa", "genoa cfc"],
    parma: ["parma", "parma calcio"],
    como: ["como", "como 1907"],
    venezia: ["venezia", "venezia fc"],
    // Serie B principali
    sassuolo: ["sassuolo", "us sassuolo"],
    palermo: ["palermo", "palermo fc"],
    sampdoria: ["sampdoria", "samp", "uc sampdoria"],
    cremonese: ["cremonese", "us cremonese"],
    pisa: ["pisa", "pisa sc"],
    spezia: ["spezia", "spezia calcio"],
    bari: ["bari", "sscalcio bari", "ssc bari"],
    frosinone: ["frosinone", "frosinone calcio"],
    brescia: ["brescia", "brescia calcio"],
    salernitana: ["salernitana", "us salernitana"],
    cesena: ["cesena", "cesena fc"],
    catanzaro: ["catanzaro", "us catanzaro"],
    reggiana: ["reggiana", "ac reggiana"],
    modena: ["modena", "modena fc"],
    sudtirol: ["sudtirol", "fc sudtirol", "suedtirol"],
    // Top UEFA Champions / Europa
    realmadrid: ["real madrid", "real", "madrid"],
    mancity: ["manchester city", "man city", "city"],
    bayern: ["bayern monaco", "bayern munich", "bayern", "fc bayern"],
    psg: ["paris saint germain", "paris sg", "psg", "paris"],
    arsenal: ["arsenal", "arsenal fc"],
    liverpool: ["liverpool", "liverpool fc"],
    barcelona: ["barcellona", "barcelona", "fc barcelona", "barca"],
    leverkusen: ["bayer leverkusen", "leverkusen", "bayer 04"],
    atleticomadrid: ["atletico madrid", "atletico", "atl madrid"],
    dortmund: ["borussia dortmund", "dortmund", "bvb"],
    astonvilla: ["aston villa", "villa"],
    benfica: ["benfica", "sl benfica"],
    sporting: ["sporting lisbona", "sporting cp", "sporting"],
    chelsea: ["chelsea", "chelsea fc"],
    tottenham: ["tottenham", "spurs", "tottenham hotspur"],
    manunited: ["manchester united", "man utd", "united"]
  };

  // Parametri offensivi/difensivi stimati (xG basati su stagione 2026/2027)
  const TEAM_RATINGS = {
    // Serie A
    inter: { att: 1.95, def: 0.85, homeBoost: 0.15 },
    juventus: { att: 1.70, def: 0.80, homeBoost: 0.12 },
    milan: { att: 1.75, def: 1.05, homeBoost: 0.12 },
    napoli: { att: 1.70, def: 0.90, homeBoost: 0.15 },
    atalanta: { att: 1.90, def: 1.15, homeBoost: 0.15 },
    roma: { att: 1.55, def: 1.10, homeBoost: 0.14 },
    lazio: { att: 1.50, def: 1.10, homeBoost: 0.12 },
    fiorentina: { att: 1.45, def: 1.15, homeBoost: 0.10 },
    bologna: { att: 1.40, def: 1.05, homeBoost: 0.12 },
    torino: { att: 1.15, def: 1.10, homeBoost: 0.10 },
    udinese: { att: 1.15, def: 1.30, homeBoost: 0.10 },
    genoa: { att: 1.10, def: 1.25, homeBoost: 0.12 },
    parma: { att: 1.25, def: 1.45, homeBoost: 0.10 },
    como: { att: 1.20, def: 1.40, homeBoost: 0.08 },
    verona: { att: 1.05, def: 1.45, homeBoost: 0.10 },
    cagliari: { att: 1.05, def: 1.45, homeBoost: 0.12 },
    empoli: { att: 0.95, def: 1.35, homeBoost: 0.08 },
    lecce: { att: 0.90, def: 1.40, homeBoost: 0.10 },
    monza: { att: 1.00, def: 1.40, homeBoost: 0.08 },
    venezia: { att: 0.95, def: 1.55, homeBoost: 0.08 },
    // Serie B
    sassuolo: { att: 1.40, def: 1.10, homeBoost: 0.12 },
    pisa: { att: 1.30, def: 1.05, homeBoost: 0.12 },
    spezia: { att: 1.25, def: 1.00, homeBoost: 0.12 },
    cremonese: { att: 1.30, def: 1.15, homeBoost: 0.12 },
    palermo: { att: 1.25, def: 1.20, homeBoost: 0.14 },
    sampdoria: { att: 1.20, def: 1.20, homeBoost: 0.12 },
    cesena: { att: 1.25, def: 1.25, homeBoost: 0.10 },
    bari: { att: 1.10, def: 1.15, homeBoost: 0.12 },
    frosinone: { att: 1.15, def: 1.25, homeBoost: 0.10 },
    brescia: { att: 1.10, def: 1.20, homeBoost: 0.10 },
    catanzaro: { att: 1.15, def: 1.25, homeBoost: 0.10 },
    salernitana: { att: 1.10, def: 1.30, homeBoost: 0.10 },
    // Top UEFA
    mancity: { att: 2.30, def: 0.80, homeBoost: 0.16 },
    realmadrid: { att: 2.25, def: 0.85, homeBoost: 0.16 },
    bayern: { att: 2.20, def: 0.90, homeBoost: 0.15 },
    barcelona: { att: 2.15, def: 0.95, homeBoost: 0.15 },
    liverpool: { att: 2.15, def: 0.90, homeBoost: 0.15 },
    arsenal: { att: 2.05, def: 0.80, homeBoost: 0.15 },
    psg: { att: 2.00, def: 0.95, homeBoost: 0.15 },
    leverkusen: { att: 1.95, def: 1.00, homeBoost: 0.14 },
    atleticomadrid: { att: 1.75, def: 0.85, homeBoost: 0.14 },
    dortmund: { att: 1.85, def: 1.15, homeBoost: 0.14 },
    chelsea: { att: 1.75, def: 1.10, homeBoost: 0.12 },
    tottenham: { att: 1.80, def: 1.25, homeBoost: 0.12 },
    sporting: { att: 1.85, def: 1.00, homeBoost: 0.12 },
    benfica: { att: 1.70, def: 1.05, homeBoost: 0.12 }
  };


  const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

  function canonicalTeam(name) {
    const n = norm(name);
    for (const [canon, aliases] of Object.entries(TEAM_ALIASES)) {
      if (canon === n || aliases.some(a => norm(a) === n)) return canon;
    }
    const clean = String(name || "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
    const words = clean.split(/\s+/).filter(w => !["fc", "ac", "ss", "as", "cfc", "bc", "1907", "calcio", "spa", "sc", "us", "uc"].includes(w));
    for (const [canon, aliases] of Object.entries(TEAM_ALIASES)) {
      if (words.includes(canon) || aliases.some(a => words.includes(a))) return canon;
    }
    return n;
  }

  function isKnownTeamName(name) {
    const key = canonicalTeam(name);
    return Boolean(key && TEAM_RATINGS[key]);
  }


  function getMatchContext() {
    return {
      attackingAbsencesHome: 0, defensiveAbsencesHome: 0, motivationHome: 0,
      attackingAbsencesAway: 0, defensiveAbsencesAway: 0, motivationAway: 0
    };
  }
  const forecastCache = new Map();
  function poisson(lambda, k) {
    if (lambda <= 0) return k === 0 ? 1 : 0;
    let p = Math.exp(-lambda);
    for (let i = 1; i <= k; i++) p *= lambda / i;
    return p;
  }

  // Motore Poisson MatchMind (matrice gol 0-7) con supporto correttivi manuali assenze e motivazione
  function calculateMatchMindForecast(homeName, awayName) {
    const hKey = canonicalTeam(homeName);
    const aKey = canonicalTeam(awayName);
    const ctx = getMatchContext(homeName, awayName);
    const ctxHash = `${ctx.attackingAbsencesHome||0}_${ctx.defensiveAbsencesHome||0}_${ctx.motivationHome||0}_${ctx.attackingAbsencesAway||0}_${ctx.defensiveAbsencesAway||0}_${ctx.motivationAway||0}`;
    const memoKey = `${hKey}|${aKey}|${ctxHash}`;

    if (forecastCache.has(memoKey)) {
      return forecastCache.get(memoKey);
    }

    const h = TEAM_RATINGS[hKey] || { att: 1.20, def: 1.20, homeBoost: 0.10 };
    const a = TEAM_RATINGS[aKey] || { att: 1.20, def: 1.20, homeBoost: 0.10 };

    const avgHome = 1.35;
    const avgAway = 1.10;

    const attH = Math.max(0, Math.min(3, Number(ctx.attackingAbsencesHome) || 0));
    const defH = Math.max(0, Math.min(3, Number(ctx.defensiveAbsencesHome) || 0));
    const motH = Math.max(-1, Math.min(1, Number(ctx.motivationHome) || 0));

    const attA = Math.max(0, Math.min(3, Number(ctx.attackingAbsencesAway) || 0));
    const defA = Math.max(0, Math.min(3, Number(ctx.defensiveAbsencesAway) || 0));
    const motA = Math.max(-1, Math.min(1, Number(ctx.motivationAway) || 0));

    const homeXg = Math.max(0.15, avgHome * (h.att / 1.25) * (a.def / 1.25) * 1.05 * (1 + h.homeBoost) * (1 + motH * 0.03) * (1 - 0.04 * attH) * (1 + 0.04 * defA));
    const awayXg = Math.max(0.15, avgAway * (a.att / 1.25) * (h.def / 1.25) * (1 - a.homeBoost * 0.35) * (1 + motA * 0.03) * (1 - 0.04 * attA) * (1 + 0.04 * defH));

    let pHome = 0, pDraw = 0, pAway = 0;
    let o15 = 0, u15 = 0, o25 = 0, u25 = 0, o35 = 0, u35 = 0;
    let bttsYes = 0, bttsNo = 0;

    for (let hg = 0; hg <= 7; hg++) {
      for (let ag = 0; ag <= 7; ag++) {
        const prob = poisson(homeXg, hg) * poisson(awayXg, ag);
        if (hg > ag) pHome += prob;
        else if (hg === ag) pDraw += prob;
        else pAway += prob;

        const tot = hg + ag;
        if (tot >= 2) o15 += prob; else u15 += prob;
        if (tot >= 3) o25 += prob; else u25 += prob;
        if (tot >= 4) o35 += prob; else u35 += prob;

        if (hg > 0 && ag > 0) bttsYes += prob;
        else bttsNo += prob;
      }
    }

    const result = {
      homeName,
      awayName,
      homeXg,
      awayXg,
      probabilities: {
        home: pHome,
        draw: pDraw,
        away: pAway,
        dc1X: Math.min(0.99, pHome + pDraw),
        dcX2: Math.min(0.99, pDraw + pAway),
        dc12: Math.min(0.99, pHome + pAway),
        over15: o15,
        under15: u15,
        over25: o25,
        under25: u25,
        over35: o35,
        under35: u35,
        bttsYes: bttsYes,
        bttsNo: bttsNo
      }
    };

    forecastCache.set(memoKey, result);
    return result;
  }


  function getMarketContext(btn) {
    let marketTitle = "";
    let lineInfo = "";

    let curr = btn.parentElement;
    for (let i = 0; i < 4 && curr && curr !== document.body; i++) {
      if (!lineInfo) {
        const sel = curr.querySelector("select");
        if (sel) lineInfo = sel.value || (sel.options && sel.options[sel.selectedIndex]?.text) || "";
      }
      const titleEl = curr.querySelector("h3, h4, h5, [class*='market-title'], [class*='marketTitle'], [class*='market_title'], [class*='title']");
      if (titleEl && !titleEl.contains(btn) && !titleEl.closest("button")) {
        const t = (titleEl.innerText || titleEl.textContent || "").trim();
        if (t && !t.toUpperCase().includes("TOP SCOMMESSE") && t.length < 45) {
          marketTitle = t;
          break;
        }
      }
      let prev = curr.previousElementSibling;
      while (prev) {
        const t = (prev.innerText || prev.textContent || "").trim();
        if (t && t.length < 45 && !t.toUpperCase().includes("TOP SCOMMESSE")) {
          marketTitle = t;
          break;
        }
        prev = prev.previousElementSibling;
      }
      if (marketTitle) break;
      curr = curr.parentElement;
    }

    const attrText = (btn.getAttribute("aria-label") || "") + " " + (btn.getAttribute("title") || "") + " " + (btn.getAttribute("data-qa") || "");
    return { marketTitle, lineInfo, attrText };
  }

  // Risolve quota numerica e tipologia mercato Sisal per un bottone

  function resolveOddsButton(btn) {
    let label = "";
    let val = null;

    // 1. Cerca nei nodi figli diretti (escludendo badge MM)
    const children = Array.from(btn.children).filter(el => !el.classList.contains("mm-prob-tag") && !el.classList.contains("mm-badge-recommended"));
    if (children.length >= 2) {
      for (const c of children) {
        const txt = (c.innerText || c.textContent || "").trim();
        const m = txt.match(/^(\d+[.,]\d{2})$/);
        if (m && !val) val = parseFloat(m[1].replace(",", "."));
        else if (!label && txt.length < 25) label = txt;
      }
    }

    // 2. Fallback su righe di testo
    if (!val) {
      const rawText = (btn.innerText || btn.textContent || "").trim();
      const parts = rawText.split(/[\r\n\s]+/).map(p => p.trim()).filter(Boolean);
      for (const p of parts) {
        const m = p.match(/^(\d+[.,]\d{2})$/);
        if (m && !val) val = parseFloat(m[1].replace(",", "."));
        else if (!label && !m && p.length < 25) label = p;
      }
    }

    // 3. Fallback su aria-label
    if (!val) {
      const aria = btn.getAttribute("aria-label") || "";
      const m = aria.match(/\b(\d+[.,]\d{2})\b/);
      if (m) val = parseFloat(m[1].replace(",", "."));
    }

    if (!val || isNaN(val) || val <= 1.0) return null;

    const { marketTitle, lineInfo, attrText } = getMarketContext(btn);
    const lNorm = (label || "").trim().toUpperCase();
    const mNorm = ((marketTitle || "") + " " + (attrText || "")).toLowerCase();

    // Esclusioni mercati non supportati dal modello full-time 90 min
    if (mNorm.includes("1° t") || mNorm.includes("1° tempo") || mNorm.includes("primo tempo") ||
        mNorm.includes("2° t") || mNorm.includes("2° tempo") || mNorm.includes("secondo tempo") ||
        mNorm.includes("multigoal") || mNorm.includes("handicap") || mNorm.includes("combo") ||
        mNorm.includes("parziale") || mNorm.includes("corner") || mNorm.includes("cartellin") ||
        mNorm.includes("marcatore") || mNorm.includes("rigore") || mNorm.includes("espulsion") ||
        mNorm.includes("somma gol")) {
      return null;
    }

    // Doppia Chance
    if (lNorm === "1X" || lNorm === "1-X" || mNorm.includes("doppia chance 1x")) {
      return { key: "dc1X", label: "1X (Casa o Pareggio)", shortLabel: "1X", cat: "dc", catName: "Doppia Chance", odd: val };
    }
    if (lNorm === "X2" || lNorm === "X-2" || mNorm.includes("doppia chance x2")) {
      return { key: "dcX2", label: "X2 (Pareggio o Ospite)", shortLabel: "X2", cat: "dc", catName: "Doppia Chance", odd: val };
    }
    if (lNorm === "12" || lNorm === "1-2" || mNorm.includes("doppia chance 12")) {
      return { key: "dc12", label: "12 (Casa o Ospite)", shortLabel: "12", cat: "dc", catName: "Doppia Chance", odd: val };
    }

    // Goal / No Goal
    if (lNorm === "GOAL" || lNorm === "GOL" || lNorm === "GG" || (mNorm.includes("goal") && (lNorm === "SI" || lNorm === "SÌ"))) {
      return { key: "bttsYes", label: "Gol (Entrambe segnano)", shortLabel: "Gol", cat: "btts", catName: "Gol / No Gol", odd: val };
    }
    if (lNorm === "NOGOAL" || lNorm === "NO GOAL" || lNorm === "NO GOL" || lNorm === "NG" || (mNorm.includes("goal") && lNorm === "NO")) {
      return { key: "bttsNo", label: "No Gol (Almeno una a secco)", shortLabel: "No Gol", cat: "btts", catName: "Gol / No Gol", odd: val };
    }

    // Under / Over
    if (lNorm === "UNDER" || lNorm === "OVER" || lNorm.startsWith("U ") || lNorm.startsWith("O ") || mNorm.includes("under") || mNorm.includes("over")) {
      const isOver = lNorm === "OVER" || lNorm.startsWith("O") || mNorm.includes("over");
      let line = "2.5";
      const lineStr = (lineInfo + " " + mNorm + " " + (btn.textContent || ""));
      if (lineStr.includes("1.5") || lineStr.includes("1,5")) line = "1.5";
      else if (lineStr.includes("3.5") || lineStr.includes("3,5")) line = "3.5";
      else if (lineStr.includes("2.5") || lineStr.includes("2,5")) line = "2.5";

      if (line === "1.5") {
        return isOver ?
          { key: "over15", label: "Over 1.5 Gol", shortLabel: "Over 1.5", cat: "uo", catName: "Under / Over", odd: val } :
          { key: "under15", label: "Under 1.5 Gol", shortLabel: "Under 1.5", cat: "uo", catName: "Under / Over", odd: val };
      }
      if (line === "3.5") {
        return isOver ?
          { key: "over35", label: "Over 3.5 Gol", shortLabel: "Over 3.5", cat: "uo", catName: "Under / Over", odd: val } :
          { key: "under35", label: "Under 3.5 Gol", shortLabel: "Under 3.5", cat: "uo", catName: "Under / Over", odd: val };
      }
      return isOver ?
        { key: "over25", label: "Over 2.5 Gol", shortLabel: "Over 2.5", cat: "uo", catName: "Under / Over", odd: val } :
        { key: "under25", label: "Under 2.5 Gol", shortLabel: "Under 2.5", cat: "uo", catName: "Under / Over", odd: val };
    }

    // 1X2 Finale
    if (lNorm === "1") {
      return { key: "home", label: "1 (Vittoria Casa)", shortLabel: "1", cat: "1x2", catName: "Esito Finale (1X2)", odd: val };
    }
    if (lNorm === "X") {
      return { key: "draw", label: "X (Pareggio)", shortLabel: "X", cat: "1x2", catName: "Esito Finale (1X2)", odd: val };
    }
    if (lNorm === "2") {
      return { key: "away", label: "2 (Vittoria Ospite)", shortLabel: "2", cat: "1x2", catName: "Esito Finale (1X2)", odd: val };
    }

    return null;
  }


  function spacedText(node) {
    const parts = [];
    const walker = document.createTreeWalker(node, 4);
    while (walker.nextNode()) { const t = walker.currentNode.nodeValue; if (t && t.trim()) parts.push(t); if (parts.length > 400) break; }
    return parts.join(" ");
  }

  function detectSingleMatch() {
    const teamSepRegex = /([A-Za-z0-9\s]{3,22})\s*(?:[-–—/]|[\r\n]+|\bvs\b|\bv\b|\bvs\.)\s*([A-Za-z0-9\s]{3,22})/i;

    // 1. Fallback su pathname URL Sisal (es. /scommesse-matchpoint/.../roma-sassuolo o /roma-sassuolo-2026...)
    try {
      const path = (window.location.pathname || "").toLowerCase();
      const segments = path.split("/").filter(Boolean);
      for (let i = segments.length - 1; i >= 0; i--) {
        const seg = segments[i].replace(/-\d{6,}$/, "");
        const parts = seg.split("-");
        if (parts.length >= 2) {
          const h = parts[0].trim();
          const a = parts[1].trim();
          if (h.length >= 3 && a.length >= 3 && h !== a && !h.includes("scommesse") && !h.includes("evento") && !h.includes("calcio")) {
            return { home: h, away: a };
          }
        }
      }
    } catch (e) {}

    // 2. Title della pagina
    const titleMatch = document.title.match(teamSepRegex);
    if (titleMatch) {
      let h = titleMatch[1].replace(/^(quote|scommesse|partita|live)\s+/i, "").trim();
      let a = titleMatch[2].replace(/\s+(scommesse|quote|sisal|calcio|serie).*$/i, "").replace(/\s*\|.*$/, "").trim();
      if (h.length >= 3 && a.length >= 3 && h !== a) return { home: h, away: a };
    }

    // 3. Headings e titoli evento
    const headEls = document.querySelectorAll("h1, h2, [class*='title'], [class*='match-name'], [class*='scoreboard'], [data-qa*='match']");
    for (const el of headEls) {
      const txt = (el.innerText || "").trim();
      const m = txt.match(teamSepRegex);
      if (m) {
        let h = m[1].replace(/^(quote|scommesse|partita|live)\s+/i, "").trim();
        let a = m[2].replace(/\s+(scommesse|quote|sisal|calcio|serie).*$/i, "").replace(/\s*\|.*$/, "").trim();
        if (h.length >= 3 && a.length >= 3 && h !== a) return { home: h, away: a };
      }
    }

    // 4. Selettori squadre concorrenti
    const teamEls = Array.from(document.querySelectorAll("[class*='competitor'], [class*='team-name'], [class*='teamName'], [class*='participant']"));
    if (teamEls.length >= 2) {
      const h = (teamEls[0].innerText || "").trim();
      const a = (teamEls[1].innerText || "").trim();
      if (h.length >= 3 && a.length >= 3 && h !== a) {
        return { home: h, away: a };
      }
    }

    return null;
  }


  function detectMultipleMatches() {
    const selector = "[data-qa*='event'], [class*='event-card'], [class*='match-row'], [class*='match-item'], [class*='single-event'], [class*='eventItem'], [class*='eventRow'], [class*='row-event']";
    const best = new Map();
    for (const container of document.querySelectorAll(selector)) {
      if (!container.getClientRects().length) continue;
      const text = spacedText(container);
      if (!text || text.length > 2500) continue;
      const m = text.match(/([A-Za-z0-9À-ÿ.'’&()\\s]{3,35}?)\\s*(?:[-–—]|\\bvs\\.?\\b)\\s*([A-Za-z0-9À-ÿ.'’&()\\s]{3,35}?)(?=\\s+(?:1\\s|X\\s|2\\s|\\d+[.,]\\d{2})|$)/i);
      if (!m) continue;
      const home = m[1].trim(), away = m[2].trim();
      if (home === away || !isKnownTeamName(home) || !isKnownTeamName(away)) continue;
      const buttons = container.querySelectorAll("button, [role='button'], [class*='odd'], [class*='quota'], [class*='selection']");
      if (!buttons.length || buttons.length > 40) continue;
      const key = canonicalTeam(home) + "|" + canonicalTeam(away);
      const previous = best.get(key);
      if (!previous || text.length < previous.textLength) best.set(key, { container, home, away, textLength: text.length });
    }
    return Array.from(best.values()).map(({container,home,away}) => ({container,home,away}));
  }



  function installStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const css = `
      .mm-sisal-probability{display:inline-flex!important;align-items:center;justify-content:center;margin:3px 0 0;padding:2px 6px;border-radius:6px;font:700 11px/1.3 system-ui,sans-serif;letter-spacing:.1px;white-space:nowrap;pointer-events:none}
      .mm-sisal-green{background:#14532d!important;color:#dcfce7!important;outline:2px solid #22c55e!important}
      .mm-sisal-blue{background:#1e3a8a!important;color:#dbeafe!important;outline:2px solid #3b82f6!important}
      .mm-sisal-red{background:#7f1d1d!important;color:#fee2e2!important;outline:2px solid #ef4444!important}
      .mm-sisal-neutral{background:#334155!important;color:#e2e8f0!important}
      .mm-sisal-selected{box-shadow:0 0 0 2px #facc15!important}
    `;
    const style=document.createElement("style"); style.id=STYLE_ID; style.textContent=css; document.head.appendChild(style);
  }

  function isSelected(btn) {
    return /selected|active|is-selected|checked/i.test(String(btn.className||"")) ||
      btn.getAttribute("aria-pressed")==="true" || btn.getAttribute("aria-checked")==="true";
  }
  function cleanOldTags() {
    document.querySelectorAll("." + TAG_CLASS).forEach(el=>el.remove());
    document.querySelectorAll(".mm-sisal-green,.mm-sisal-blue,.mm-sisal-red,.mm-sisal-neutral,.mm-sisal-selected")
      .forEach(el=>el.classList.remove("mm-sisal-green","mm-sisal-blue","mm-sisal-red","mm-sisal-neutral","mm-sisal-selected"));
  }
  function scanContainer(container, home, away) {
    if (!isKnownTeamName(home) || !isKnownTeamName(away)) return [];
    const forecast=calculateMatchMindForecast(home,away);
    const buttons=Array.from(container.querySelectorAll("button,[role='button'],[class*='odd'],[class*='quota'],[class*='selection']"))
      .filter(btn=>btn.getClientRects().length && !btn.closest("#mm-widget") && (btn.innerText||btn.textContent||"").length<60);
    const rows=[];
    for (const btn of buttons) {
      const resolved=resolveOddsButton(btn);
      if (!resolved) continue;
      const probability=forecast.probabilities[resolved.key];
      if (!Number.isFinite(probability) || probability<=0 || probability>=1) continue;
      rows.push({btn,key:resolved.key,market:resolved.cat,odd:resolved.odd,probability,home,away});
    }
    return rows;
  }
  function classify(rows) {
    const groups=new Map();
    for (const row of rows) {
      const groupKey = row.key === "home" || row.key === "draw" || row.key === "away" ? "1x2" :
        row.key.startsWith("dc") ? "double-chance" :
        row.key === "over15" || row.key === "under15" ? "goals-15" :
        row.key === "over25" || row.key === "under25" ? "goals-25" :
        row.key === "over35" || row.key === "under35" ? "goals-35" :
        row.key === "bttsYes" || row.key === "bttsNo" ? "btts" : row.key;
      const key=[canonicalTeam(row.home),canonicalTeam(row.away),groupKey].join("|");
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).push(row);
    }
    for (const group of groups.values()) {
      const maxProb=Math.max(...group.map(x=>x.probability));
      const minProb=Math.min(...group.map(x=>x.probability));
      const maxOdd=Math.max(...group.map(x=>x.odd));
      for (const row of group) {
        const ev=row.probability*row.odd-1;
        let color="neutral";
        if (ev>=0.03) color="green";
        else if (ev<0) color="red";
        else if (row.odd===maxOdd && group.length>1) color="blue";
        // Percentuali e classificazione sono riferite solo ad alternative dello stesso mercato.
        const tag=document.createElement("span");
        tag.className=TAG_CLASS+" mm-sisal-"+color;
        tag.textContent=Math.round(row.probability*100)+"%";
        tag.title=row.home+" – "+row.away+" · "+row.key+" · Probabilità MatchMind "+(row.probability*100).toFixed(1)+"% · quota "+row.odd.toFixed(2)+" · EV stimato "+(ev*100).toFixed(1)+"%";
        row.btn.appendChild(tag);
        row.btn.classList.add("mm-sisal-"+color);
        if (isSelected(row.btn)) row.btn.classList.add("mm-sisal-selected");
      }
    }
  }
  function scan() {
    if (scanning || !document.body) return;
    scanning=true;
    try {
      installStyle();
      cleanOldTags();
      const matches=detectMultipleMatches().filter(m=>isKnownTeamName(m.home)&&isKnownTeamName(m.away));
      let rows=[];
      if (matches.length) {
        for (const match of matches) rows.push(...scanContainer(match.container,match.home,match.away));
      } else {
        const match=detectSingleMatch();
        if (match && isKnownTeamName(match.home) && isKnownTeamName(match.away)) rows=scanContainer(document,match.home,match.away);
      }
      classify(rows);
    } catch (error) {
      console.warn("[MatchMind Sisal] scansione non completata:",error);
    } finally { scanning=false; }
  }
  function scheduleScan(delay=500) {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer=setTimeout(()=>{scanTimer=null;scan();},delay);
  }
  const observer=new MutationObserver(mutations=>{
    if (scanning) return;
    const relevant=mutations.some(m=>{
      const target=m.target && (m.target.nodeType===1?m.target:m.target.parentElement);
      if (target && target.closest && target.closest("."+TAG_CLASS)) return false;
      if (m.addedNodes.length && Array.from(m.addedNodes).every(node =>
        node.nodeType===1 && (node.matches("."+TAG_CLASS) || node.querySelector("."+TAG_CLASS)))) return false;
      return m.addedNodes.length>0 || m.type==="characterData";
    });
    if (relevant) scheduleScan(700);
  });
  observer.observe(document.documentElement,{subtree:true,childList:true,characterData:true});
  window.addEventListener("pageshow",()=>scheduleScan(250));
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)scheduleScan(250);});
  scheduleScan(900);
  console.info("[MatchMind Sisal] evidenziatore v"+VERSION+" attivo.");
})();
