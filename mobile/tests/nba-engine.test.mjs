import test from "node:test";
import assert from "node:assert/strict";
import {buildNbaModel,currentSeasonStart,isRegularSeasonGame,normalizeNbaEvent,predictNba,seasonMonths} from "../nba-engine.mjs";
test("NBA season helper uses October-to-June boundaries",()=>{
 assert.equal(currentSeasonStart(new Date("2026-12-22T12:00:00Z")),2026);
 assert.equal(currentSeasonStart(new Date("2026-04-10T12:00:00Z")),2025);
 assert.deepEqual(seasonMonths(2026),["202610","202611","202612","202701","202702","202703","202704","202705","202706"]);
});
test("ESPN event normalization does not invent scores for unplayed games",()=>{
 const event={id:"123",date:"2026-12-23T00:30:00Z",competitions:[{status:{type:{state:"pre",completed:false}},competitors:[{homeAway:"home",team:{displayName:"Boston Celtics",abbreviation:"BOS"},score:"0"},{homeAway:"away",team:{displayName:"New York Knicks",abbreviation:"NYK"},score:"0"}]}]};
 const game=normalizeNbaEvent(event);assert.equal(game.status,"NS");assert.equal(game.hp,null);assert.equal(game.ap,null);assert.equal(game.home,"Boston Celtics");
});
test("NBA Elo probabilities are complementary and finite",()=>{
 const games=Array.from({length:8},(_,i)=>({start:`2026-10-${String(i+1).padStart(2,"0")}T00:00:00Z`,status:"FT",home:i%2?"Boston Celtics":"New York Knicks",away:i%2?"New York Knicks":"Boston Celtics",hp:i%2?105:118,ap:i%2?112:104}));
 const model=buildNbaModel(games),prediction=predictNba(model,"Boston Celtics","New York Knicks");
 assert.ok(prediction.homeWin>0&&prediction.homeWin<1);assert.ok(Math.abs(prediction.homeWin+prediction.awayWin-1)<1e-12);assert.ok(Number.isFinite(prediction.total));assert.equal(prediction.reliable,true);
});

test("NBA Elo history excludes preseason games",()=>{
 const games=[
  {start:"2026-10-10T00:00:00Z",status:"FT",seasonType:1,home:"Boston Celtics",away:"New York Knicks",hp:150,ap:80},
  {start:"2026-10-25T00:00:00Z",status:"FT",seasonType:2,home:"Boston Celtics",away:"New York Knicks",hp:105,ap:100}
 ];
 const model=buildNbaModel(games);
 assert.equal(model.sample,1);
 assert.equal(model.pts.get("Boston Celtics").games,1);
 assert.equal(model.pts.get("Boston Celtics").for,105);
});

test("ESPN postponed and unknown non-pre statuses are not marked as upcoming",()=>{
 const event={id:"postponed-1",date:"2026-12-23T00:30:00Z",season:{type:2},competitions:[{status:{type:{state:"post",completed:false,name:"STATUS_POSTPONED"}},competitors:[{homeAway:"home",team:{displayName:"Boston Celtics",abbreviation:"BOS"},score:"0"},{homeAway:"away",team:{displayName:"New York Knicks",abbreviation:"NYK"},score:"0"}]}]};
 assert.equal(normalizeNbaEvent(event).status,"POSTPONED");
 const unknown={...event,id:"unknown-1",competitions:[{...event.competitions[0],status:{type:{state:"post",completed:false,name:"STATUS_SUSPENDED"}}}]};
 assert.equal(normalizeNbaEvent(unknown).status,"UNKNOWN");
});
test("NBA regular-season gate excludes preseason fixtures",()=>{
 assert.equal(isRegularSeasonGame({seasonType:1}),false);
 assert.equal(isRegularSeasonGame({seasonType:2}),true);
 assert.equal(isRegularSeasonGame({seasonType:null}),true);
});
