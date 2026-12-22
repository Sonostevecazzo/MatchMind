/* NBA builder UI: writes only NBA selections into the shared MatchMind slip store. */
(function(){
"use strict";
const KEY="matchmind-manual-selections-v1", $=id=>document.getElementById(id);
const state={games:[],proposal:[],loading:false,loaded:false,query:"",date:"",shown:16};
const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const pct=value=>Number.isFinite(Number(value))?(Number(value)*100).toLocaleString("it-IT",{maximumFractionDigits:1})+"%":"—";
function read(){try{const rows=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(rows)?rows:[];}catch{return[];}}
function write(rows){localStorage.setItem(KEY,JSON.stringify(rows));window.dispatchEvent(new Event("matchmind:picks-updated"));}
function localDate(value){const date=new Date(value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("en-CA",{timeZone:"Europe/Rome",year:"numeric",month:"2-digit",day:"2-digit"}).format(date):"";}
function dateText(value){const date=new Date(value);return Number.isFinite(date.getTime())?new Intl.DateTimeFormat("it-IT",{weekday:"short",day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Europe/Rome"}).format(date):"Orario da confermare";}
function currentPick(id){return read().find(x=>x&&x.sport==="nba"&&String(x.id||x.eventId)===String(id));}
function togglePick(game,side){
 const all=read(),id=String(game.id),old=all.find(x=>x&&x.sport==="nba"&&String(x.id||x.eventId)===id);
 if(old&&old.side===side){write(all.filter(x=>x!==old));return;}
 if(game.status!=="NS")return;
 const probability=Number(side==="home"?game.prediction?.homeWin:game.prediction?.awayWin);
 if(!Number.isFinite(probability)||probability<=0||probability>=1)return;
 const pick={sport:"nba",competition:"nba",id,eventId:id,home:String(game.home),away:String(game.away),homeAbbr:String(game.homeAbbr||""),awayAbbr:String(game.awayAbbr||""),start:String(game.start),date:localDate(game.start),side,team:side==="home"?String(game.home):String(game.away),marketKey:"nbaMoneyline:"+side,probability,prob:probability,odds:null,sampleEnough:game.prediction.reliable===true,historyCount:0,predictionMethod:"NBA Elo"};
 const retained=all.filter(x=>!(x&&x.sport==="nba"&&String(x.id||x.eventId)===id));retained.push(pick);write(retained);
}
function render(){
 const list=$("nbaBuilderList");if(!list)return;
 const now=Date.now(),q=state.query.toLowerCase();
 const rows=state.games.filter(g=>g&&g.status==="NS"&&Number.isFinite(Date.parse(g.start))&&Date.parse(g.start)>=now-6*60*60*1000&&(!q||String(g.home+" "+g.away).toLowerCase().includes(q))&&(!state.date||localDate(g.start)===state.date));
 $("nbaBuilderSummary").textContent=rows.length+" partite disponibili · fonte ESPN · aggiornamento "+(state.updatedAt?dateText(state.updatedAt):"non disponibile");
 list.innerHTML=rows.length?rows.slice(0,state.shown).map(game=>{
  const pick=currentPick(game.id),p=game.prediction||{},selected=pick?.side;
  const button=(side,label,prob)=>'<button type="button" class="nba-builder-pick'+(selected===side?' is-selected':'')+'" data-nba-game="'+esc(game.id)+'" data-nba-side="'+side+'" aria-pressed="'+String(selected===side)+'"><span>'+label+'</span><b>'+pct(prob)+'</b></button>';
  return '<article class="nba-builder-game"><div class="nba-builder-game-head"><b>'+esc(game.away)+' @ '+esc(game.home)+'</b><small>'+esc(dateText(game.start))+(game.status==="LIVE"?" · LIVE":"")+'</small></div><div class="nba-builder-model-meta"><span>Modello Elo</span><span>'+(p.reliable?"Campione ≥ 5 gare":"Campione ridotto")+'</span></div><div class="nba-builder-picks">'+button("away","Vittoria "+esc(game.away),p.awayWin)+button("home","Vittoria "+esc(game.home),p.homeWin)+'</div></article>';
 }).join(""):'<div class="empty-state">Nessuna partita NBA corrisponde ai filtri o il calendario non è disponibile.</div>';
 $("nbaBuilderMore").hidden=rows.length<=state.shown;
}
function renderProposal(result){
 const box=$("nbaBuilderProposal");if(!box)return;
 if(!result?.available||!result.selections.length){box.innerHTML='<div class="empty-state">Nessuna proposta con questa soglia. Riduci la probabilità minima o amplia il periodo.</div>';return;}
 box.innerHTML='<div class="nba-builder-proposal-summary"><b>'+result.selections.length+' eventi</b><span>Probabilità combinata indicativa: '+pct(result.probability)+'</span></div>'+
 result.selections.map(x=>'<div class="nba-builder-proposal-row"><span><b>'+esc(x.away)+' @ '+esc(x.home)+'</b><small>'+esc(x.side==="home"?"Vittoria casa":"Vittoria trasferta")+' · '+esc(dateText(x.start))+' · '+(x.reliable?"Campione ≥ 5 gare":"Campione ridotto · affidabilità bassa")+'</small></span><b>'+pct(x.probability)+'</b></div>').join("")+
 '<p class="nba-builder-note">'+esc(result.warning)+' La probabilità combinata assume indipendenza tra partite.</p><button type="button" class="primary" id="nbaBuilderAddProposal">Aggiungi alla schedina condivisa</button>';
}
function buildProposal(){
 if(!state.games.length){$("nbaBuilderProposal").innerHTML='<div class="empty-state">Carica prima il calendario NBA.</div>';return;}
 const period=$("nbaBuilderPeriod").value;
 const result=window.MMNbaBuilder.buildProposal(state.games,{minProbability:Number($("nbaBuilderThreshold").value)/100,maxSelections:Number($("nbaBuilderMax").value)||5,periodDays:period==="all"?"all":Number(period),query:state.query,date:state.date,now:Date.now()});
 state.proposal=result.available?result.selections:[];renderProposal(result);
}
function addProposal(){
 if(!state.proposal.length)return;
 const all=read(),byId=new Map(all.filter(x=>x&&x.sport==="nba").map(x=>[String(x.id||x.eventId),x]));
 const proposed=new Set(state.proposal.map(x=>String(x.id)));
 const retained=all.filter(x=>!(x&&x.sport==="nba"&&proposed.has(String(x.id||x.eventId))));
 const next=state.proposal.map(x=>{const old=byId.get(String(x.id));return {...x,odds:old&&old.side===x.side?old.odds:null};});
 write(retained.concat(next));$("nbaBuilderStatus").textContent="Aggiunte "+next.length+" selezioni NBA alla schedina condivisa. Le quote restano da verificare e inserire manualmente.";
}
async function load(force=false){
 if(state.loading)return;state.loading=true;$("nbaBuilderSummary").textContent="Caricamento calendario NBA e risultati storici…";
 try{
  const response=await fetch("./api/public/nba",{headers:{Accept:"application/json"},cache:force?"no-store":"default",signal:AbortSignal.timeout(35000)});
  const body=await response.json();if(!response.ok)throw new Error(body.detail||body.error||("HTTP "+response.status));
  if(!Array.isArray(body.games))throw new Error("Formato calendario NBA non valido");
  state.games=body.games;state.updatedAt=body.updatedAt;state.loaded=true;render();if(state.proposal.length)buildProposal();
 }catch(error){$("nbaBuilderList").innerHTML='<div class="empty-state">Calendario NBA non disponibile: '+esc(error.message)+'.</div>';$("nbaBuilderSummary").textContent="Nessun dato inventato: riprova quando la fonte ESPN sarà disponibile.";}
 finally{state.loading=false;}
}
document.addEventListener("DOMContentLoaded",()=>{
 const view=$("nbaBuilderView");if(!view)return;
 $("nbaBuilderSearch").addEventListener("input",e=>{state.query=e.target.value;state.shown=16;render();});
 $("nbaBuilderDate").addEventListener("change",e=>{state.date=e.target.value;render();});
 $("nbaBuilderThreshold").addEventListener("input",e=>{$("nbaBuilderThresholdValue").textContent=e.target.value+"%";});
 $("nbaBuilderGenerate").addEventListener("click",buildProposal);
 $("nbaBuilderRefresh").addEventListener("click",()=>load(true));
 $("nbaBuilderMore").addEventListener("click",()=>{state.shown+=16;render();});
 view.addEventListener("click",event=>{
  const pick=event.target.closest("[data-nba-game]");
  if(pick){const game=state.games.find(x=>String(x.id)===pick.dataset.nbaGame);if(game)togglePick(game,pick.dataset.nbaSide);render();return;}
  if(event.target.closest("#nbaBuilderAddProposal")){addProposal();render();return;}
 });
 document.querySelectorAll("[data-builder-sport]").forEach(button=>button.addEventListener("click",()=>{
  const selected=button.dataset.builderSport;
  document.querySelectorAll("[data-builder-sport]").forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active));});
  $("footballBuilderView").hidden=selected!=="football";$("nbaBuilderView").hidden=selected!=="nba";if(selected==="nba"&&!state.loaded)load();
 }));
 window.addEventListener("matchmind:picks-updated",render);
 window.addEventListener("storage",event=>{if(!event.key||event.key===KEY)render();});
});
})();
