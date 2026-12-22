const test=require("node:test");
const assert=require("node:assert/strict");
const builder=require("../nba-builder.js");
test("NBA builder calculates combined probability and financials only with verified odds",()=>{
 const result=builder.calculate([{probability:.65,odds:1.8},{probability:.58,odds:2.1}],10);
 assert.ok(Math.abs(result.probability-.377)<1e-12);assert.ok(Math.abs(result.totalOdds-3.78)<1e-12);assert.ok(Math.abs(result.potentialWin-37.8)<1e-12);
});
test("NBA builder never invents total odds when a leg has no verified quote",()=>{
 const result=builder.calculate([{probability:.7,odds:1.8},{probability:.6,odds:null}],10);
 assert.equal(result.probability,.42);assert.equal(result.totalOdds,null);assert.equal(result.potentialWin,null);assert.equal(result.expectedValue,null);
});
test("NBA proposal filters finished games, period and probability and never invents odds",()=>{
 const now=Date.parse("2026-12-22T12:00:00Z");
 const games=[
  {id:"a",home:"Boston Celtics",away:"New York Knicks",start:"2026-12-23T00:30:00Z",status:"NS",prediction:{homeWin:.68,awayWin:.32,reliable:true}},
  {id:"b",home:"Milwaukee Bucks",away:"Orlando Magic",start:"2026-12-24T00:00:00Z",status:"NS",prediction:{homeWin:.44,awayWin:.56,reliable:true}},
  {id:"c",home:"Denver Nuggets",away:"Phoenix Suns",start:"2027-01-20T02:00:00Z",status:"NS",prediction:{homeWin:.72,awayWin:.28,reliable:false}},
  {id:"d",home:"Miami Heat",away:"Chicago Bulls",start:"2026-12-21T01:00:00Z",status:"FT",prediction:{homeWin:.7,awayWin:.3,reliable:true}},
  {id:"stale",home:"Miami Heat",away:"Chicago Bulls",start:"2026-12-22T11:00:00Z",status:"NS",prediction:{homeWin:.8,awayWin:.2,reliable:true}},
  {id:"at-now",home:"Miami Heat",away:"Chicago Bulls",start:"2026-12-22T12:00:00Z",status:"NS",prediction:{homeWin:.8,awayWin:.2,reliable:true}}
 ];
 games.push({id:"live",home:"Los Angeles Lakers",away:"Golden State Warriors",start:"2026-12-22T13:00:00Z",status:"LIVE",prediction:{homeWin:.88,awayWin:.12,reliable:true}});
 const result=builder.buildProposal(games,{now,minProbability:.55,maxSelections:5,periodDays:7});
 assert.deepEqual(result.selections.map(x=>x.id),["a","b"]);assert.equal(result.selections[1].side,"away");assert.ok(result.selections.every(x=>x.odds===null));
});
test("NBA archive ticket validates stake and stores sport and market identity",()=>{
 const ticket=builder.toArchiveTicket([{id:"game-1",home:"Boston Celtics",away:"New York Knicks",date:"2026-12-23",side:"home",probability:.65,odds:1.9}],5,new Date("2026-12-22T12:00:00Z"));
 assert.equal(ticket.sport,"nba");assert.equal(ticket.selections[0].eventId,"game-1");assert.equal(ticket.selections[0].status,"Da giocare");
 assert.throws(()=>builder.toArchiveTicket([{probability:null}],5),/non valida/);
});

test("NBA fixture filters and saved dates use the Europe/Rome calendar day",()=>{
 const now=Date.parse("2026-12-23T12:00:00Z");
 const games=[{id:"rome-day",home:"Los Angeles Lakers",away:"Phoenix Suns",start:"2026-12-23T23:30:00Z",status:"NS",prediction:{homeWin:.62,awayWin:.38,reliable:true}}];
 const result=builder.buildProposal(games,{now,minProbability:.55,maxSelections:3,periodDays:"all",date:"2026-12-24"});
 assert.equal(result.selections.length,1);
 assert.equal(result.selections[0].date,"2026-12-24");
});

test("NBA settlement rejects missing scores instead of treating null as zero",()=>{
 assert.equal(builder.settleResult({status:"FT",hp:null,ap:null},"home"),null);
 assert.equal(builder.settleResult({status:"LIVE",hp:80,ap:75},"home"),null);
 assert.equal(builder.settleResult({status:"FT",hp:"101",ap:"99"},"home").status,"Vinta");
 assert.equal(builder.settleResult({status:"FT",hp:98,ap:103},"home").status,"Persa");
 assert.equal(builder.settleResult({status:"FT",hp:100,ap:100},"home").status,"Conclusa");
});
