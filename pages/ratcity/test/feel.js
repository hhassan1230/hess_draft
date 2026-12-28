// One thumb, human reaction times. Reports what each night FEELS like. usage: node test/feel.js . <runs> <policies> [JS that edits C, for trying numbers]
const path=require('path').resolve(process.argv[2]||require('path').join(__dirname,'..')), N=+(process.argv[3]||200);
const { CONFIG:C } = require(path+'/src/config.js'); const { Sim } = require(path+'/src/sim.js');
if(process.argv[5]) (new Function('C',process.argv[5]))(C);
const rngOf=seed=>{let s=(seed*2654435761)>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}};
const slot=(g,id)=>g.slots.find(s=>s.id===id), has=(g,id)=>!!slot(g,id).tower, lv=(g,id)=>slot(g,id).tower?slot(g,id).tower.level:0;
const drain=g=>{let k=0;while(g.flying.length&&k++<900){Sim.update(g,1/60);g.events.length=0}};
const drop=(g,order)=>{let k=60;while(g.hand>0&&k-->0){let ok=false;for(const i of order)if(Sim.placeBag(g,i)){ok=true;break}if(!ok)break}};
const up=(g,id,keep)=>{if(lv(g,id)===1&&Sim.canAfford(g,C.TOWERS[slot(g,id).tower.type].l2+(keep||0)))return Sim.upgrade(g,id)};
const buy=(g,id,t,keep)=>{if(!has(g,id)&&g.unlocked[t]&&Sim.canAfford(g,C.TOWERS[t].cost+(keep||0)))return Sim.place(g,id,t)};
const P={
 // first timer: one cat, scatters trash everywhere, builds late, slow thumb, notices half the thefts
 newbie:{see:0.55,react:[0.8,1.7],gap:0.6,coin:0.45,tug:2.6,day(g){buy(g,'stoopRail','cat');if(g.night>=3)buy(g,'lamppost','trap');if(g.night>=4)buy(g,'hydrant','cat');if(g.night>=6)buy(g,'scaffolding','trap');if(g.night>=7)up(g,'stoopRail',1);let k=60;while(g.hand>0&&k-->0)Sim.placeBag(g,Math.floor(g.rng()*3))}},
 // a judge who plays games: sensible order, decent thumb
 casual:{see:0.75,react:[0.55,1.2],gap:0.42,coin:0.65,tug:3.6,day(g){buy(g,'stoopRail','cat');if(g.night>=2)buy(g,'lamppost','trap');if(g.night>=3)buy(g,'hydrant','cat');if(g.night>=5)buy(g,'scaffolding','trap');if(g.night>=6)up(g,'stoopRail',1);if(g.night>=8)up(g,'hydrant',1);drop(g,[0,2,1])}},
 // knows the game: builds early, upgrades early, stacks bait under the cats, fast thumb, banks hard before trucks
 good:{see:0.95,react:[0.32,0.7],gap:0.28,coin:0.85,tug:5,day(g){buy(g,'stoopRail','cat');if(g.night>=2)buy(g,'hydrant','cat');if(g.night>=2)buy(g,'lamppost','trap');if(g.night>=4)up(g,'stoopRail');if(g.night>=5)buy(g,'scaffolding','trap');if(g.night>=7)up(g,'hydrant');drop(g,[0,2,1])}},
 // knows the game and is greedy on purpose: two cats, two traps, one upgrade, everything else goes on the curb
 shark:{see:0.95,react:[0.32,0.7],gap:0.28,coin:0.7,tug:5,day(g){buy(g,'stoopRail','cat');if(g.night>=2)buy(g,'hydrant','cat');if(g.night>=2)buy(g,'lamppost','trap');if(g.night>=4)buy(g,'scaffolding','trap');if(g.night>=7)up(g,'stoopRail');drop(g,[0,2,1])}},
 // one cat, hoards everything, average thumb
 greedy:{see:0.75,react:[0.55,1.2],gap:0.42,coin:0.6,tug:3.6,day(g){buy(g,'stoopRail','cat');drop(g,[0,1,2])}},
 // two cats and a bin: hides trash on ordinary nights, dumps it all on the curb for the truck
 banker:{see:0.75,react:[0.55,1.2],gap:0.42,coin:0.65,tug:3.6,day(g){buy(g,'stoopRail','cat');if(g.night>=2)buy(g,'hydrant','cat');if(g.night>=4)buy(g,'scaffolding','bin');if(g.night>=3)buy(g,'lamppost','trap');const eve=C.TRUCK_NIGHTS.includes(g.night)||g.night===10;const b=slot(g,'scaffolding');if(b.tower&&b.tower.type==='bin'){if(eve){while(b.tower.bags>0)Sim.unload(g,'scaffolding');drain(g)}else if(Sim.binBag)while(g.hand>0&&Sim.binBag(g,'scaffolding'));}if(g.night>=6&&!eve)up(g,'stoopRail');drop(g,[0,2,1])}},
 idle:{see:0,react:[1,2],gap:1,coin:0,tug:0,day(g){drop(g,[1,0,2])}},
};
function run(name,seed){const pol=P[name],rng=rngOf(seed),g=Sim.createGame(rng),dt=1/60,R=[];Sim.startRun(g);let steps=0,row=null,todo=[],lastAct=0,free=0;
 while(g.phase!=='over'&&steps<120000){
  if(g.phase==='day'){drain(g);pol.day(g);drain(g);g.events.length=0;row={n:g.night,liq:Sim.liquidBags(g),wave:Sim.waveSize(g),grab:0,save:0,catkill:0,esc:0,lost:0,tok:0,got:0,kills:0,t:0,tail:0,peak:0,bank:0,taps:0,busy:0};R.push(row);Sim.nightfall(g);todo=[];lastAct=0;free=0}
  Sim.update(g,dt);steps++;const now=steps/60;
  for(const e of g.events){
   if(e.type==='grab'){row.grab++;if(e.rat!=='boss'&&rng()<pol.see)todo.push({k:'rat',id:e.ratId,at:now+pol.react[0]+rng()*(pol.react[1]-pol.react[0])});if(e.rat==='boss'&&pol.tug)todo.push({k:'boss',id:e.ratId,at:now+pol.react[1]})}
   if(e.type==='death'){row.kills++;const r=e;if(r.src==='cat')row.catkill++} if(e.type==='recover')row.save++; if(e.type==='escape'){row.esc++;row.lost+=e.bags}
   if(e.type==='tokenSpawn'){row.tok++;if(rng()<pol.coin)todo.push({k:'tok',id:e.id,at:now+pol.react[0]+0.35+rng()*0.9})} if(e.type==='tokenGrab')row.got++;
   if(e.type==='nightClear'){row.t=g.t;row.tail=g.t-lastAct;row.inf=g.infestation;row.boss=e.bossDead} if(e.type==='bank')row.bank=e.amount-(e.bonus||0)}
  g.events.length=0;
  if(g.phase==='night'){row.peak=Math.max(row.peak,g.rats.length);if(g.rats.length||g.queue.length)lastAct=g.t;if(g.rats.some(r=>r.state==='drag'))row.busy+=dt;
   if(now>=free&&todo.length){ // thieves first, then coins, one tap at a time
    todo.sort((a,b)=>(a.k==='tok')-(b.k==='tok')||a.at-b.at);const i=todo.findIndex(k=>now>=k.at);
    if(i>=0){const k=todo[i];if(k.k==='tok'){todo.splice(i,1);const t=g.tokens.find(t=>t.id===k.id);if(t){Sim.tapNight(g,t.x,t.z);free=now+pol.gap;row.taps++}}
     else{const r=g.rats.find(r=>r.id===k.id);if(!r||r.state!=='drag'){todo.splice(i,1)}else{Sim.tapNight(g,r.x,r.z);row.taps++;if(k.k==='boss')free=now+1/pol.tug;else{todo.splice(i,1);free=now+pol.gap}}}}}
  }}
 return {g,R,steps,win:g.result==='victory'}}
module.exports={run,P,C};
if(require.main===module){const f=(v,w,d=1)=>(typeof v==='number'?v.toFixed(d):String(v)).padStart(w);
for(const name of (process.argv[4]||'newbie,casual,good,shark,greedy,idle').split(',')){
 const rs=[];for(let s=1;s<=N;s++)rs.push(run(name,s));const w=rs.filter(r=>r.win).length,avg=k=>rs.reduce((a,r)=>a+k(r),0)/rs.length,sc=rs.map(r=>r.g.score).sort((a,b)=>a-b);
 const died={};rs.filter(r=>!r.win).forEach(r=>died[r.g.night]=(died[r.g.night]||0)+1);
 console.log(`\n${name}: wins ${(100*w/N).toFixed(0)}%  score p10/50/90 ${sc[N*.1|0]}/${sc[N*.5|0]}/${sc[N*.9|0]}  coins ${avg(r=>r.g.tokensGrabbed).toFixed(1)}/${avg(r=>r.g.tokensTotal).toFixed(1)}  marked ${(100*rs.filter(r=>r.g.marked).length/N).toFixed(0)}%  sim ${(avg(r=>r.steps)/3600).toFixed(1)}min  storms ${JSON.stringify(died)}  king: killed ${(100*rs.filter(r=>r.R[9]&&r.R[9].boss).length/Math.max(1,rs.filter(r=>r.R[9]&&r.R[9].t).length)).toFixed(0)}% at ${(rs.filter(r=>r.R[9]&&r.R[9].boss).reduce((a,r)=>a+r.R[9].t,0)/Math.max(1,rs.filter(r=>r.R[9]&&r.R[9].boss).length)).toFixed(0)}s, took ${(rs.filter(r=>r.R[9]).reduce((a,r)=>a+r.R[9].lost,0)/Math.max(1,rs.filter(r=>r.R[9]).length)).toFixed(1)} bags, final infest ${(rs.reduce((a,r)=>a+r.g.infestation,0)/rs.length).toFixed(0)}`);
 if(process.env.Q)continue;
 console.log(' night  wave  peak  thefts  saved catkill  lost  infest coins  taps  secs  tail  bank');
 for(let n=1;n<=10;n++){const q=rs.map(r=>r.R[n-1]).filter(Boolean);if(!q.length)break;const m=k=>q.reduce((a,r)=>a+(r[k]||0),0)/q.length;console.log(` ${f(n,5,0)} ${f(m('wave'),5)} ${f(m('peak'),5)} ${f(m('grab'),6)} ${f(m('save'),6)} ${f(m('catkill'),7)} ${f(m('lost'),5,2)} ${f(m('inf'),6,0)} ${f(m('tok'),5)} ${f(m('taps'),5)} ${f(m('t'),6)} ${f(m('tail'),5)} ${f(m('bank'),5)}`)}
}}
