{var RM=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);

const DEFAULT_PROGRAM={
1:{n:"Push",f:"chest focus",x:[["DB bench press",4,"8–12",50,"3 s down, pause on chest."],["Incline DB press",3,"10–12",50,"Flat bench only? Do paused DB bench instead."],["DB fly",3,"12–15",35,""],["Seated DB shoulder press",3,"10",45,""],["Skull crusher",3,"12",30,""],["Stool dips, max reps",1,"max",0,"One all-out set to finish. Knees bent, booted foot off the floor, elbows to 90°. Stop when your form breaks."]]},
2:{n:"Pull",f:"back width",x:[["Pull-up",5,"max",0,"3 s lowering. Step down onto your good leg."],["Chest-supported DB row",4,"10–12",50,"Face-down on the bench, squeeze at the top."],["DB pullover",3,"12",50,""],["Prone rear-delt fly",3,"15",20,""],["Seated hammer curl",3,"10–12",35,""]]},
5:{n:"Shoulders + arms",f:"delts and arms",x:[["Seated Arnold press",4,"10",35,""],["Seated lateral raise",4,"15",20,"Last set: drop set 20, then 15, then 10."],["Seated incline curl",3,"10–12",30,"Superset with the triceps extension."],["Seated overhead extension, 2 DBs",3,"12",25,"One PowerBlock per hand, palms facing in, elbows pointing up. Lower behind your head, then lock out."],["DB close-grip press",1,"max",40,"Dumbbells touching, elbows tucked."]]},
3:{n:"Push",f:"incline focus",x:[["Incline DB press",4,"8–12",50,"4 s down, 1 s pause at the bottom."],["DB bench press, 1.5 reps",3,"8–10",50,"Down, halfway up, down, all the way up = 1 rep."],["Seated DB shoulder press",3,"10–12",40,"Get 40×12 on every set, then move to 45."],["Seated lateral raise",3,"15–20",20,"Last set: drop set 20, then 15, then 10."],["Stool dips",3,"8–15",0,"Two sturdy stools, same height. Knees bent, booted foot off the floor. Lower until elbows hit 90°. Step down onto your good leg."],["Seated overhead extension, 2 DBs",2,"12–15",25,"One PowerBlock per hand, palms facing in."]]},
4:{n:"Pull",f:"back thickness",x:[["Chin-up",4,"8–15",0,"3 s lowering. Stop each set 1–2 reps short of failure."],["Chest-supported DB row, pause",4,"10–12",50,"Face-down on the bench, hold 2 s at the top of every rep. No weight on the ankle."],["Wide-grip pull-up",3,"6–12",0,"Stop 1–2 reps short of failure."],["Prone rear-delt fly",3,"15–20",20,""],["Seated DB curl",3,"10–12",30,""]]},
6:{n:"Arms + core",f:"bonus day",x:[["Seated DB curl",4,"10–12",30,"Superset with skull crushers."],["Skull crusher",4,"10–12",30,""],["Seated hammer curl",2,"12–15",30,""],["Seated overhead extension, 2 DBs",3,"12",25,"One PowerBlock per hand, palms facing in, elbows up."],["Seated lateral raise",3,"15–20",20,""],["Dead bug",3,"10 each side",0,""],["Hollow hold",3,"30–45 s",0,"Log seconds in the reps box."]]}};
let PROGRAM=DEFAULT_PROGRAM,progs=[],activeProg=(()=>{try{return localStorage.getItem("liftlog.prog")||"default"}catch(e){return"default"}})();
const dayNums=()=>Object.keys(PROGRAM).map(Number).sort((a,b)=>a-b);
const READY=[["sleep","Sleep","last night"],["energy","Energy",""],["sore","Muscle soreness","5 = fresh"],["stress","Stress","5 = calm"],["ankle","Ankle","5 = no pain"]];
const CAP=50,INC=2.5;
const $=s=>document.querySelector(s);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ymd=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const today=()=>ymd(new Date());
const pd=s=>{const[y,m,d]=String(s).split("-").map(Number);return new Date(y,(m||1)-1,d||1)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return ymd(d)};
const fmtD=s=>pd(s).toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
const fmtS=s=>pd(s).toLocaleDateString(undefined,{month:"short",day:"numeric"});
const fmtSet=s=>{const r=+s.r||0,m=madeOf(s);return(Number(s.w)>0?s.w+"×":"BW×")+(s.r||0)+(m<r?(m===0?" ✗":` (${m}/${r})`):s.res==="rough"?" (rough)":"")};
const fmtR=s=>fmtSet(s)+(s.rpe&&!s.ra?` @${s.rpe}`:"");
const fmtBest=(x,u,n)=>u==="kg"&&isOly(n)?`${+x.w} kg × ${madeOf(x)}`:fmtSet(x)+(u==="kg"?" kg":"");
const e1=s=>Number(s.w)*(1+Number(s.r)/30);
const isBW=sets=>!sets.some(x=>Number(x.w)>0);
const best=(sets,oly)=>oly?Math.max(0,...sets.filter(x=>madeOf(x)>0).map(x=>+x.w||0)):isBW(sets)?Math.max(...sets.map(x=>+x.r||0)):Math.max(...sets.map(e1));
const vol=sets=>sets.reduce((a,x)=>a+Number(x.w||0)*Number(x.r||0),0);
/* weightlifting mode: snatch / clean / jerk are logged in kg with made reps; pulls in kg with RPE */
const WLRX=/\b(snatch|clean|jerk)\b/i,PULLRX=/\b(pull|deadlift|rdl)\b/i,KG=2.20462;
const isOly=n=>WLRX.test(n)&&!PULLRX.test(n),isWL=n=>WLRX.test(n);
const lbF=e=>e&&e.u==="kg"?KG:1,volE=e=>vol(e.sets||[])*lbF(e);
const madeOf=s=>{const r=+s.r||0,m=s.m==null||String(s.m).trim()===""?null:Math.max(0,Math.min(+s.m||0,r));return s.res==="miss"?(m==null?0:m):(m==null?r:m)};
const MISS=[["fwd","Forward"],["back","Behind"],["press","Press-out"],["slow","Slow turnover"],["catch","Unstable catch"],["pull","Early arm bend / bad pull"],["cleanmiss","Missed the clean"],["jerk","Missed the jerk"],["other","Other"]];
function maxFor(name){if(typeof maxes==="undefined"||!maxes.length)return null;const nrm=x=>String(x).toLowerCase().replace(/\band\b/g,"&").replace(/\bc\s*&\s*j\b/,"clean & jerk").replace(/\s+/g," ").trim(),n=nrm(name);
 const pull=PULLRX.test(n),ex=!pull&&maxes.find(m=>nrm(m.name)===n);if(ex)return{m:ex,base:false};
 const ids=/clean ?& ?jerk/.test(n)?["m_clean_jerk"]:/snatch/.test(n)?["m_snatch"]:/jerk/.test(n)?["m_jerk","m_clean_jerk"]:/clean/.test(n)?["m_clean","m_clean_jerk"]:[];
 for(const id of ids){const m=maxes.find(x=>x.id===id);if(m)return{m,base:true}}return null}
const pctOf=(name,kg)=>{const f=maxFor(name);return f&&+kg>0&&+f.m.kg>0?Math.round(+kg/+f.m.kg*100):null};
const wkStart=s=>{const d=pd(s);d.setDate(d.getDate()-((d.getDay()+6)%7));return ymd(d)};
const byDate=(a,b)=>a.date<b.date?1:a.date>b.date?-1:(b.t||0)-(a.t||0);
const LS="liftlog.v1",LD="liftlog.drafts.v2";
let sessions=[],bw=[],mode="loading",db=null,uid=null,day=1,drafts={},pending=[],touched=false,wd=today(),wkOff=0,openHist={};
try{drafts=JSON.parse(localStorage.getItem(LD)||"null");if(!drafts){const o=JSON.parse(localStorage.getItem("liftlog.drafts.v1")||"{}")||{},mp={1:1,2:2,3:5,4:3,5:4,6:6};drafts={};for(const k in o)if(o[k]&&mp[k]){o[k].day=mp[k];drafts[mp[k]]=o[k]}}}catch(e){drafts={}}
for(const k in drafts)if(!drafts[k]||!drafts[k].used)delete drafts[k];
for(const k in drafts){const d=drafts[k];(d.ex||[]).forEach((e,i)=>{if(e.name==="DB bench press, max-rep finisher"&&!e.sets.some(s=>s.d||String(s.r).trim()!==""))d.ex[i]={name:"Stool dips, max reps",tgt:{s:1,r:"max",w:0,c:"One all-out set to finish. Knees bent, booted foot off the floor, elbows to 90°. Stop when your form breaks."},rpe:"",saved:false,sets:[{w:"",r:"",d:false}]}})}
for(const k in drafts){const d=drafts[k];if(d.readyDone===undefined)d.readyDone=(d.ex||[]).some(e=>e.sets.some(s=>s.d||String(s.r).trim()!==""));if(d.boot===undefined)d.boot=true}
try{Object.values(drafts).forEach(d=>(d&&d.ex||[]).forEach(e=>{if(e.name==="Overhead DB triceps extension"){e.name="Seated overhead extension, 2 DBs";e.tgt={s:3,r:"12",w:25,c:"One PowerBlock per hand, palms facing in, elbows pointing up. Lower behind your head, then lock out."};e.sets.forEach(s=>{if(Number(s.w)>=50)s.w=25})}}))}catch(e){}
const saveDrafts=()=>{try{localStorage.setItem(LD,JSON.stringify(drafts))}catch(e){}};
const saveLocal=()=>{try{localStorage.setItem(LS,JSON.stringify({sessions,bw,acts,food,coachR,goals,maxes,BWG,progs,activeProg,plans}))}catch(e){}};
const say=m=>{$("#status").textContent=m||""};
let q=Promise.resolve();const enqueue=f=>(q=q.then(f,f));

const dayIdOf=n=>(PROGRAM[n]&&PROGRAM[n].id)||String(n),sDay=s=>s.dayId!=null?String(s.dayId):String(s.day);
const curSess=()=>sessions.find(s=>s.date===wd&&(s.prog||"default")===activeProg&&sDay(s)===dayIdOf(day));
function histOf(name,skip){const out=[];for(const s of sessions){if(s.id===skip)continue;const e=(s.ex||[]).find(x=>x.name===name&&x.sets&&x.sets.length);if(e)out.push({date:s.date,sets:e.sets,rpe:e.rpe,s})}return out}
function lastOf(name){const c=curSess();return histOf(name,c&&c.id).find(h=>h.date<=wd)||null}
function isPR(name,s){const e=(s.ex||[]).find(x=>x.name===name);if(!e||!e.sets.length)return false;const bwm=isBW(e.sets),oly=isOly(name);
const prev=sessions.filter(o=>o.id!==s.id&&(o.date<s.date||(o.date===s.date&&(o.t||0)<(s.t||0)))).map(o=>(o.ex||[]).find(x=>x.name===name)).filter(x=>x&&x.sets.length&&isBW(x.sets)===bwm);
return prev.length>0&&best(e.sets,oly)>Math.max(...prev.map(p=>best(p.sets,oly)))+0.01}
const isDBx=e=>/\b(db|dumbbells?)\b/i.test(e.name)||Object.values(DEFAULT_PROGRAM).some(D=>D.x.some(x=>x[0]===e.name))&&!/barbell|bb\b/i.test(e.name);
function nextStep(e,L){if(!L)return"First time logged. Pick a weight you can do for the target reps with 1–2 left in the tank.";
const top=parseInt(String(e.tgt?e.tgt.r:"").split(/[–-]/).pop()),w=Math.max(...L.sets.map(x=>+x.w||0));
if(!top)return`Beat last time: ${L.sets.reduce((a,x)=>a+(+x.r||0),0)} total reps. Go for more.`;
const hit=L.sets.every(x=>Number(x.r)>=top);
const dbx=isDBx(e);if(hit&&w>=50&&dbx)return"You hit the top of the range at 50 lb last time. Make it harder: 1.5 reps or a 4-second lowering.";
if(hit&&w>0)return`You hit the top of the range last time. Go up to ${dbx?Math.min(50,w+5):w+5} lb.`;
if(hit)return"You hit the target last time. Add reps or slow down the lowering.";
return"Beat last time: add one rep to at least one set at the same weight."}
function rpeFor(name,r){if(String(r)==="max")return"9–10";if(/dead bug|hollow/i.test(name))return"7";if(/fly|raise|curl|crusher|extension/i.test(name))return"8–9";return"7–8"}
/* ---------- training week: training days + active block give the plan; per-week skips, moves and rest days adjust it ---------- */
let plans=[],dayAt=null,dayMode=null,daySportDel=null,dayUndo=null;
const DEF_WD={1:[0],2:[0,3],3:[0,2,4],4:[0,1,3,4],5:[0,1,2,4,5],6:[0,1,2,3,4,5],7:[0,1,2,3,4,5,6]},WDN=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],WDF=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const SPI={"Basketball":"🏀","Sprints / track":"🏃","Wrestling":"🤼","Boxing":"🥊","Weightlifting":"🏋️","Powerlifting / SBD":"🏋️","Conditioning":"🔥","Walk / hike":"🥾","Rehab / mobility":"🧘"};
const schedDoc=()=>plans.find(p=>p.id==="sched")||{id:"sched",by:{}};
function trainDays(){const b=schedDoc().by||{},t=b[activeProg];return Array.isArray(t)?t:(DEF_WD[Math.min(7,Math.max(1,dayNums().length))]||[0,1,2,3,4,5])}
const weekDoc=ws=>{const w=plans.find(p=>p.id==="w"+ws);return{id:"w"+ws,ws,...(w||{}),skip:[...((w&&w.skip)||[])],pin:{...((w&&w.pin)||{})},rest:[...((w&&w.rest)||[])]}};
const dayLabel=id=>{const n=dayNums().find(k=>dayIdOf(k)===id);return n?`Day ${n} · ${PROGRAM[n].n}`:"a workout from another program"};
function weekPlan(ws){const td=today(),W=weekDoc(ws),N=dayNums(),tset=new Set(trainDays()),we=addD(ws,7);
 const ids=new Set(N.map(dayIdOf)),done=new Set(sessions.filter(s=>s.date>=ws&&s.date<we&&(s.prog||"default")===activeProg).map(sDay)),skip=new Set(W.skip.filter(id=>ids.has(id)&&!done.has(id))),rest=new Set(W.rest),pin={};
 Object.entries(W.pin).forEach(([d,id])=>{if(d>=td&&ids.has(id)&&!done.has(id)&&!skip.has(id))pin[d]=id});
 const pinned=new Set(Object.values(pin)),queue=N.map(dayIdOf).filter(id=>!done.has(id)&&!skip.has(id)&&!pinned.has(id)),days=[];
 for(let k=0;k<7;k++){const ds=addD(ws,k),o={ds,k,ss:sessions.filter(x=>x.date===ds),acts:acts.filter(a=>a.date===ds),today:ds===td,train:tset.has(k)};
  if(o.ss.length)o.st="done";else if(pin[ds]){o.st="plan";o.id=pin[ds];o.pinned=true}else if(ds<td&&ids.has(W.pin[ds])&&!done.has(W.pin[ds])){o.st="missed";o.id=W.pin[ds]}
  else if(rest.has(ds)){o.st="rest";o.manual=true}else if(o.train&&ds>=td&&queue.length){o.st="plan";o.id=queue.shift()}else if(o.train&&ds<td)o.st="missed";else o.st="rest";days.push(o)}
 return{ws,days,left:queue,skipped:[...skip],done:[...done],W}}
/* the Log tab's day: a workout moved to this date wins; skipped ones and ones moved to a later date are passed over */
function nextFor(ds,incl){const ws=wkStart(ds),done=new Set(sessions.filter(s=>s.date>=ws&&(incl?s.date<=ds:s.date<ds)&&(s.prog||"default")===activeProg).map(sDay)),N=dayNums(),W=weekDoc(ws);
 if(W.pin[ds]&&!done.has(W.pin[ds])){const n=N.find(k=>dayIdOf(k)===W.pin[ds]);if(n)return n}
 const skip=new Set(W.skip),later=new Set(Object.entries(W.pin).filter(([d])=>d>ds).map(([,id])=>id));
 for(const n of N){const id=dayIdOf(n);if(!done.has(id)&&!skip.has(id)&&!later.has(id))return n}
 for(const n of N)if(!done.has(dayIdOf(n)))return n;return N[0]}
function nextDay(){return nextFor(today(),true)}
function startDay(){const s=sessions.find(x=>x.date===today()&&(x.prog||"default")===activeProg),n=s&&dayNums().find(k=>dayIdOf(k)===sDay(s));return s&&!touched&&n?n:nextDay()}
const bootDef=()=>{try{return localStorage.getItem("liftlog.boot")!=="0"}catch(e){return true}};
function build(d){return{day:d,prog:activeProg,dayId:dayIdOf(d),rx:PROGRAM[d].x.map(x=>[x[0],x[1],x[2],x[3]]),used:false,notes:"",ready:{},readyDone:false,boot:bootDef(),srpe:"",start:null,ex:PROGRAM[d].x.map(([name,s,r,w,c])=>{const L=lastOf(name);if(isWL(name)){const pct=/%/.test(String(w))?String(w):"",ps=pctList(pct,s),f=maxFor(name),fx=!pct&&+w>0?+w:null;return{name,u:"kg",tgt:{s,r,pct,c,w:null},rpe:"",saved:false,sets:Array.from({length:s},(_,j)=>({w:fx||(f&&ps?Math.round(+f.m.kg*ps[j]):""),r:"",d:false}))}}
if(/%/.test(String(w))){const f=maxFor(name),ps=pctList(w,1);w=f&&ps?Math.round(+f.m.kg*KG*ps[0]/5)*5:null}return{name,tgt:{s,r,w,c},rpe:"",saved:false,sets:Array.from({length:s},(_,j)=>({w:L&&L.sets[j]&&Number(L.sets[j].w)>0?L.sets[j].w:(w||""),r:"",d:false}))}})}}
const draftLogged=x=>!!x&&(x.ex||[]).some(e=>!e.saved&&e.sets.some(st=>st.d||String(st.r??"").trim()!==""));
function draftFor(d){if(!PROGRAM[d])d=day=dayNums()[0];const x=drafts[d];if(!x||(x.prog||"default")!==activeProg&&!draftLogged(x))drafts[d]=build(d);return drafts[d]}
function use(d){d.used=true;touched=true;if(!d.start)d.start=Date.now()}

function renderDays(){const nx=nextDay();$("#days").innerHTML=dayNums().map(n=>`<button aria-pressed="${n===day}" data-day="${n}">Day ${n} · ${esc(PROGRAM[n].n)}<small>${n===nx?'<span class="nx">Up next</span>':esc(PROGRAM[n].f)}</small></button>`).join("")}
function rscore(d){const v=READY.map(([k])=>Number((d.ready||{})[k])).filter(Boolean);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
function rf(d){const a=rscore(d);return a==null?1:a>=4?1:a>=3.25?.97:a>=2.5?.93:.88}
const range=t=>{const m=String(t&&t.r||"").match(/(\d+)\D+(\d+)/);if(m)return[+m[1],+m[2]];const n=parseInt(t&&t.r);return n?(n>=30?[n,n]:[n-1,n+1]):null};
const rpeT=e=>{const p=rpeFor(e.name,e.tgt?e.tgt.r:"").split("–").map(Number);return p.length>1?(p[0]+p[1])/2:p[0]};
const bootF=(b,n)=>b&&/bench|incline|close-grip|fly/i.test(n)?.95:1;
function setE1(s,b,n,tr){const w=+s.w||0,r=+s.r||0;if(!w||!r)return 0;const rp=(s.ra?0:+s.rpe)||tr;return w*(1+(r+Math.max(0,10-rp))/30)/bootF(b,n)}
function baseE1(n,tr){const c=curSess();let m=0;histOf(n,c&&c.id).filter(h=>h.date<=wd).slice(0,3).forEach(h=>h.sets.forEach(s=>{m=Math.max(m,setE1(s,h.s.boot!==false,n,tr))}));return m}
const r25=x=>Math.round(x/INC)*INC;
function suggest(e,d){const t=e.tgt,trp=rpeT(e),rir=10-trp,rg=range(t),boot=d.boot!==false,f=rf(d),dbx=isDBx(e),CAP=dbx?50:1000,INC=dbx?2.5:5;
const logged=s=>s.d||String(s.r??"").trim()!=="",done=e.sets.filter(s=>logged(s)&&+s.r>0),last=done[done.length-1],k=e.sets.findIndex(s=>!logged(s)),L=lastOf(e.name);
if(t&&t.w==null&&!BWRX.test(e.name)&&!e.sets.some(s=>+s.w>0)&&!L&&k>=0)return{k,txt:"No starting weight in the program yet. Pick one you could lift for about 2 more reps than the target; the suggestions take over from there."};
const bwx=t?(t.w===0||t.w==null&&BWRX.test(e.name)):!e.sets.some(s=>+s.w>0),tag=`RPE ${rpeFor(e.name,t?t.r:"")}`;
if(k<0){const easy=last&&+last.rpe&&+last.rpe<trp-1;return{k,txt:easy?"All sets done and the last one felt easy. Add a set with + Set if you want more.":"All sets done. Tap Save."}}
if(bwx||!rg&&!(last&&+last.w>0)&&!(t&&t.w)){let r;
if(last){r=Math.round(+last.r+(trp-(+last.rpe||trp))-1)}else if(L){r=Math.round((+L.sets[Math.min(k,L.sets.length-1)].r||0)*(f<1?f-.03:1))}else return{k,txt:`First time doing this one. Do as many clean reps as you can, stop at ${tag}, and log them. That sets your baseline.`};
if(rg)r=Math.min(Math.max(r,rg[0]),rg[1]+3);r=Math.max(1,r);
const why=last?(+last.rpe>trp+.5?"That set was harder than planned. ":+last.rpe&&+last.rpe<trp-.5?"That one felt easy. ":""):(f<1?"Eased off for today's readiness. ":"Based on last time. ");
const bd=last?(r>+last.r?`⬆ ${r-last.r} more`:r<+last.r?`⬇ ${last.r-r} fewer`:"= Same"):"";return{k,r,txt:`${why}${bd?`<b class="dir">${bd}:</b> `:""}Set ${k+1}: aim for <b>${r}${/s$/.test(String(t&&t.r))?" s":" reps"}</b>, stop at ${tag}.`}}
let E,why;
if(last&&+last.w>0){E=setE1(last,boot,e.name,trp)*bootF(boot,e.name)*.985;const lr=last.ra?0:+last.rpe;why=`Last set: ${last.w}×${last.r}${lr?` @ RPE ${lr}`:""}${lr>trp+.5?", harder than your target.":lr&&lr<trp-.5?", easier than your target.":", right in your target."} `}
else{const b=baseE1(e.name,trp);if(!b)return{k,txt:esc(nextStep(e,L))};E=b*bootF(boot,e.name)*f;const hn=Math.min(3,histOf(e.name).length),hb=histOf(e.name)[0].s.boot!==false,lg=/bench|incline|close-grip|fly/i.test(e.name)&&hb!==boot;why=`From your last ${hn===1?"workout":hn+" workouts"}${f<1?`, ${Math.round((1-f)*100)}% lighter for today's readiness`:""}${lg?(boot?", lighter with no leg drive":", heavier now that you have leg drive back"):""}. `}
if(!rg){const w=Math.min(CAP,r25(+last?.w||+(t&&t.w)||0)||CAP);return{k,w,txt:`${why}Set ${k+1}: <b>${w} lb</b>, go to ${tag}. ${esc(nextStep(e,L))}`}}
const[lo,hi]=rg,reps=w=>Math.round(30*(E/w-1)-rir);let pick=null;
if(reps(CAP)>hi)pick={w:CAP,r:Math.min(reps(CAP),hi+8),over:true};
else{const lr0=last?+last.rpe:0,easy=lr0&&lr0<trp-.5,lw0=last&&+last.w>0?+last.w:0,cr=last?Math.min(Math.max(+last.r,lo),hi):0,tg=last?(easy?Math.max(lo,cr-2):cr):Math.min(hi,Math.ceil((lo+hi)/2)+1);let bd=1e9;
for(let w=CAP;w>=INC;w-=INC){const r=reps(w);if(r<lo)continue;const dd=Math.abs(Math.min(r,hi)-tg)+(lw0&&w!==lw0&&!easy?.6:0)+(easy&&w<=lw0?.6:0);if(dd<bd){bd=dd;pick={w,r:Math.min(r,hi)}}}}
if(!pick)pick={w:INC*2,r:lo};
const lw=last&&+last.w>0?+last.w:null,pw=!last&&L?Math.max(...L.sets.map(s=>+s.w||0)):null;
let head="";if(pw){const dw=pick.w-pw;head=dw>0?`⬆ ${dw} lb heavier than last time`:dw<0?`⬇ ${-dw} lb lighter than last time`:`= Same weight as last time`}
if(lw){const dw=pick.w-lw,dr=pick.r-(+last.r);head=dw>0?`⬆ Go up ${dw} lb`:dw<0?`⬇ Drop ${-dw} lb to keep your reps`:dr>0?`⬆ Same weight, ${dr} more rep${dr>1?"s":""}`:dr<0?`⬇ Same weight, ${-dr} fewer rep${dr<-1?"s":""} (you're getting tired)`:`= Repeat it`}
const capTxt=pick.over?` You're above the ${lo}–${hi} range at the ${CAP} lb cap, so keep adding reps. Or slow the lowering to 4 s to bring it back into ${lo}–${hi}.`:"";
return{k,w:pick.w,r:pick.r,txt:`${why}${head?`<br><b class="dir">${head}:</b> `:""}Set ${k+1}: <b>${pick.w} × ${pick.r}</b> @ ${tag}.${capTxt}`}}
function adapt(i){const d=draftFor(day),e=d.ex[i],el=$(`#adv${i}`);if(!e||!el)return;const s=e.u==="kg"?suggestWL(e,i):suggest(e,d);el.innerHTML=s.txt;document.querySelectorAll(`#ex${i} .row.nx`).forEach(r=>r.classList.remove("nx"));if(s.k>=0){const nr=$(`#r${i}_${s.k}`);if(nr)nr.classList.add("nx")}
if(s.k>=0){const row=$(`#r${i}_${s.k}`);if(!row)return;const set=e.sets[s.k];
if(s.w!=null&&!set.man){set.w=s.w;row.querySelector('[data-k="w"]').value=s.w}
if(s.r!=null)row.querySelector('[data-k="r"]').placeholder=s.r}if(e.u==="kg"){wlPcts(i);wlLoader(i)}}
function renderGate(){const d=draftFor(day),r=d.ready||{};$("#gateRows").innerHTML=READY.map(([k,l,hint])=>`<div class="q"><span>${l}${hint?`<small>${hint}</small>`:""}</span>${[1,2,3,4,5].map(v=>`<button data-k="${k}" data-v="${v}" aria-pressed="${Number(r[k])===v}">${v}</button>`).join("")}</div>`).join("");$("#bootChk").checked=d.boot!==false}
function renderRbar(d){const a=rscore(d),f=rf(d);$("#rbarTxt").textContent=(a==null?"No ready check":`Readiness ${a.toFixed(1)}/5 · ${f<1?`loads ${Math.round((1-f)*100)}% lighter`:"full loads"}${a<2.5?" · one less set":""}`)+(d.boot!==false?" · boot mode":"")}
function card(e,i){if(e.u==="kg")return cardWL(e,i);const L=lastOf(e.name),t=e.tgt,tr=(t?rpeFor(e.name,t.r):"8").split("–").pop(),c=curSess(),pr=c&&isPR(e.name,c)&&(c.ex||[]).some(x=>x.name===e.name);
return`<div class="ex" id="ex${i}" data-pc="${i%5+1}"><div class="exh"><h3>${esc(e.name)}${pr?'<span class="pr">PR</span>':""}</h3><span class="tgt">${t?`${t.s} × ${esc(t.r)}${t.w?` @ ${t.w} lb`:t.w===0?" · bodyweight":""} · RPE ${esc(rpeFor(e.name,t.r))}`:"Added · RPE 8"}</span></div>${t&&t.c?`<p class="cue">${esc(t.c)}</p>`:""}${toolsHtml(e,i,draftFor(day).ex.length)}<p class="adv" id="adv${i}"></p>
<div class="lbl"><span>Set</span><span>Last</span><span>lb</span><span>Reps</span><span>RPE</span><span></span></div>${e.sets.map((s,j)=>`<div class="row${s.d?" done":""}" id="r${i}_${j}"><span class="n">${j+1}</span><span class="pv">${L&&L.sets[j]?esc(fmtSet(L.sets[j])):"–"}</span><input type="number" inputmode="decimal" step="any" data-e="${i}" data-s="${j}" data-k="w" value="${esc(s.w)}" placeholder="BW" aria-label="${esc(e.name)} set ${j+1} weight"><input type="number" inputmode="numeric" data-e="${i}" data-s="${j}" data-k="r" value="${esc(s.r)}" placeholder="${esc(L&&L.sets[j]?L.sets[j].r:"")}" aria-label="${esc(e.name)} set ${j+1} reps"><input class="rp" type="number" inputmode="decimal" step="0.5" min="5" max="10" data-e="${i}" data-s="${j}" data-k="rpe" value="${esc(s.rpe||"")}" placeholder="${esc(tr)}" aria-label="${esc(e.name)} set ${j+1} RPE"><button class="chk" data-e="${i}" data-s="${j}" data-a="chk" aria-pressed="${!!s.d}" aria-label="Mark set ${j+1} done">${s.d?"✓":""}</button></div>`).join("")}
<div class="exf"><button class="ghost" data-e="${i}" data-a="add">+ Set</button><button class="ghost" data-e="${i}" data-a="rm">− Set</button><button class="ghost" data-e="${i}" data-a="hist" aria-expanded="${!!openHist[e.name]}">Past workouts</button><button class="ghost" data-e="${i}" data-a="del">Remove</button><button class="save${e.saved?" ok":""}" data-e="${i}" data-a="save">${e.saved?"Saved ✓":"Save"}</button></div>${mediaPanelHtml(e,i)}${mediaHtml(e.media,e.name,e.sets)}${swapHtml(e,i)}${noteHtml(e,i)}
<div class="exhist" id="hx${i}"${openHist[e.name]?"":" hidden"}>${histHtml(e.name,8)}</div></div>`}

let plOpen={};
const isOlyE=e=>!!e&&e.u==="kg"&&isOly(e.name);
const RES=[["clean","Clean make"],["rough","Rough make"],["miss","Miss"]];
const repsOf=(s,t)=>+s.r||+(t&&String(t.r).split(/[–-]/)[0])||1;
function wlCounts(e){let tried=0,made=0,rough=0;e.sets.forEach(x=>{if(!x.res)return;const r=+x.r||0;tried+=r;made+=madeOf(x);if(x.res==="rough")rough+=r});return{tried,made,rough}}
function cardWL(e,i){const L=lastOf(e.name),t=e.tgt,oly=isOly(e.name),c=curSess(),pr=c&&isPR(e.name,c)&&(c.ex||[]).some(x=>x.name===e.name),f=maxFor(e.name);
 const tg=t?`${t.s} × ${esc(t.r)}${t.pct?` @ ${esc(t.pct)}`:""}`:"Added";
 const mx=f?`${f.base?esc(f.m.name)+" max":"Max"} ${esc(f.m.kg)} kg`:"No max yet";
 const C=wlCounts(e);
 return`<div class="ex wl" id="ex${i}" data-pc="${i%5+1}"><div class="exh"><h3>${esc(e.name)}${pr?'<span class="pr">PR</span>':""}</h3><span class="tgt">${tg} · ${mx}${oly?` <b class="mkc" aria-live="polite">${C.tried?`· ${C.made}/${C.tried} made`:""}</b>`:""}</span></div>${t&&t.c?`<p class="cue">${esc(t.c)}</p>`:""}${toolsHtml(e,i,draftFor(day).ex.length)}<p class="adv" id="adv${i}"></p>
 ${plOpen[i]?`<div class="loader inl" id="pl${i}"></div>`:""}
 <div class="lbl${oly?" o":""}"><span>Set</span><span>Last</span><span>kg</span><span>Reps</span>${oly?"":"<span>RPE</span>"}<span></span></div>${e.sets.map((s,j)=>{const pc=pctOf(e.name,s.w),R=repsOf(s,t);
 const row=`<div class="row${oly?" o":""}${s.d?" done":""}" id="r${i}_${j}"><span class="n">${j+1}<small class="pc" id="pc${i}_${j}">${pc!=null?pc+"%":""}</small></span><span class="pv">${L&&L.sets[j]?esc(fmtSet(L.sets[j])):"–"}</span><input type="number" inputmode="decimal" step="any" data-e="${i}" data-s="${j}" data-k="w" value="${esc(s.w)}" placeholder="kg" aria-label="${esc(e.name)} set ${j+1} weight in kilograms"><input type="number" inputmode="numeric" data-e="${i}" data-s="${j}" data-k="r" value="${esc(s.r)}" placeholder="${esc(t?String(t.r).split(/[–-]/)[0]:(L&&L.sets[j]?L.sets[j].r:""))}" aria-label="${esc(e.name)} set ${j+1} reps">${oly?"":`<input class="rp" type="number" inputmode="decimal" step="0.5" min="5" max="10" data-e="${i}" data-s="${j}" data-k="rpe" value="${esc(s.rpe||"")}" placeholder="8" aria-label="${esc(e.name)} set ${j+1} RPE">`}<button class="chk" data-e="${i}" data-s="${j}" data-a="chk" aria-pressed="${!!s.d}" aria-label="${oly?`Set ${j+1}: clean make`:`Mark set ${j+1} done`}">${s.d?"✓":""}</button></div>`;
 if(!oly)return row;
 return row+`<div class="outrow" role="group" aria-label="${esc(e.name)} set ${j+1} result">${RES.map(([v,l])=>`<button type="button" class="res ${v}" id="res${i}_${j}_${v}" data-e="${i}" data-s="${j}" data-a="res" data-v="${v}" aria-pressed="${s.res===v}">${l}</button>`).join("")}${s.res==="miss"?`${R>1?`<label class="visually-hidden" for="mm${i}_${j}">Reps made on set ${j+1}</label><select id="mm${i}_${j}" data-e="${i}" data-s="${j}" data-mm="1">${Array.from({length:R},(_,q)=>`<option value="${q}"${madeOf(s)===q?" selected":""}>${q} of ${R} made</option>`).join("")}</select>`:""}<label class="visually-hidden" for="mt${i}_${j}">What happened on set ${j+1}</label><select id="mt${i}_${j}" data-e="${i}" data-s="${j}" data-mt="1"><option value="">What happened?</option>${MISS.map(([v,l])=>`<option value="${v}"${s.mt===v?" selected":""}>${l}</option>`).join("")}</select>`:""}</div>`}).join("")}
 <div class="exf"><button class="ghost" data-e="${i}" data-a="add">+ Set</button><button class="ghost" data-e="${i}" data-a="rm">− Set</button><button class="ghost" data-e="${i}" data-a="hist" aria-expanded="${!!openHist[e.name]}">Past workouts</button><button class="ghost" data-e="${i}" data-a="del">Remove</button><button class="save${e.saved?" ok":""}" data-e="${i}" data-a="save">${e.saved?"Saved ✓":"Save"}</button></div>${mediaPanelHtml(e,i)}${mediaHtml(e.media,e.name,e.sets)}${swapHtml(e,i)}${noteHtml(e,i)}
 <div class="exhist" id="hx${i}"${openHist[e.name]?"":" hidden"}>${histHtml(e.name,8)}</div></div>`}
/* Recommendations, not rules: they follow the plan and only offer a change. */
function suggestWL(e,i){const sets=e.sets,oly=isOly(e.name),d=draftFor(day),low=rf(d)<1;
 const doneOf=s=>oly?!!s.d:(s.d||String(s.r??"").trim()!==""),k=sets.findIndex(s=>!doneOf(s));
 if(k<0){const C=wlCounts(e);return{k,txt:oly&&C.tried?`All sets done: ${C.made} of ${C.tried} made${C.rough?`, ${C.rough} rough`:""}. Tap Save.`:"All sets done. Tap Save."}}
 const prev=k>0?sets[k-1]:null,nxt=sets[k],plan=+nxt.w||0;let txt,rec=null,fill=null;
 if(oly&&prev&&+prev.w>0){const pw=+prev.w,p=pctOf(e.name,pw);
  if(prev.res==="miss"){let n=0;for(let q=k-1;q>=0&&sets[q].d&&sets[q].res==="miss"&&+sets[q].w===pw;q--)n++;
   if(n>=2){rec=Math.max(20,Math.round(pw*.95));txt=`${n} misses in a row at ${pw} kg. Consider dropping to about ${rec} kg, switching to a lighter variation, or calling this lift for today.`}
   else{rec=pw;txt=`Missed at ${pw} kg${prev.mt?` (${esc((MISS.find(x=>x[0]===prev.mt)||["",""])[1].toLowerCase())})`:""}. If it looked fixable, consider one more try at ${pw} kg. Don't chase it.`}
   txt+=" Stop the lift if anything hurts."}
  else if(prev.res==="rough"){rec=pw;txt=`Rough make at ${pw} kg${p!=null?` (${p}%)`:""}. Consider repeating this weight before going up.`}
  else{txt=plan?`Clean make at ${pw} kg. Continue as planned: ${plan} kg next.`:`Clean make at ${pw} kg${p!=null?` (${p}%)`:""}. If it was fast and in position, a small jump of 1–3 kg is reasonable; otherwise repeat it.`;if(!plan)fill=pw}}
 else if(!oly&&prev&&+prev.w>0){const p=pctOf(e.name,prev.w);txt=`Keep pulls fast and in position${p!=null?`. Last set was ${p}% of the lift's max`:""}.`;if(!plan)fill=+prev.w}
 else txt=oly?"Warm up first, then log your working sets. After each set, tap Clean make, Rough make or Miss so it counts.":"Pulls: roughly 90–110% of the lift's max for sets of 3.";
 let btn="";if(rec!=null&&plan&&rec<plan)btn=`<br><span class="meta">Planned ${plan} kg · suggested ${rec} kg</span> <button class="ghost usew" data-e="${i}" data-s="${k}" data-a="usew" data-w="${rec}">Use ${rec} kg</button>`;
 else if(rec!=null&&!plan)fill=rec;
 if(low&&oly)txt+=" Readiness is lower today, so the lighter end of the plan is fine.";
 if(!maxFor(e.name))txt+=' <span class="meta">Add a max under Progress → Maxes to see percentages.</span>';
 return{k,txt:txt+btn,w:fill}}
function wlPcts(i){const e=draftFor(day).ex[i];if(!e||e.u!=="kg")return;e.sets.forEach((s,j)=>{const el=$(`#pc${i}_${j}`);if(el){const p=pctOf(e.name,s.w);el.textContent=p!=null?p+"%":""}})}
function wlLoader(i){const el=$(`#pl${i}`);if(!el)return;const e=draftFor(day).ex[i];const k=e.sets.findIndex(s=>!s.d);const s=e.sets[k<0?e.sets.length-1:k];const w=+(s&&s.w)||0;
 el.innerHTML=w>0?loaderHtml(w,"kg",`Set ${(k<0?e.sets.length-1:k)+1}`):'<p class="hint">Enter a weight for the next set to see the plates.</p>'}
const ZONES=[[0,70,"Under 70%"],[70,80,"70–79%"],[80,90,"80–89%"],[90,95,"90–94%"],[95,1e9,"95%+"]];
function wlStats(days){const since=addD(today(),-(days||42)),by={};sessions.filter(s=>s.date>=since).forEach(s=>(s.ex||[]).forEach(e=>{if(!isOly(e.name))return;
 const o=by[e.name]||(by[e.name]={name:e.name,tried:0,made:0,rough:0,top:0,miss:{},zones:ZONES.map(z=>({l:z[2],lo:z[0],hi:z[1],t:0,m:0})),noRef:0,last:s.date});
 const cur=maxFor(e.name),ref=+e.ref||(cur?+cur.m.kg:0);
 e.sets.forEach(x=>{const r=+x.r||0,m=madeOf(x);o.tried+=r;o.made+=m;if(x.res==="rough")o.rough+=r;if(m>0)o.top=Math.max(o.top,+x.w||0);if(m<r&&x.mt)o.miss[x.mt]=(o.miss[x.mt]||0)+(r-m);
  if(ref>0&&+x.w>0){const p=+x.w/ref*100,z=o.zones.find(z=>p>=z.lo&&p<z.hi);z.t+=r;z.m+=m}else o.noRef+=r});if(s.date>o.last)o.last=s.date}));
 return Object.values(by).sort((a,b)=>b.tried-a.tried)}
function renderWLPanel(){const el=$("#wlBody");if(!el)return;const S=wlStats(42);
 el.innerHTML=S.length?S.map(o=>{const f=maxFor(o.name),p=f&&o.top?Math.round(o.top/f.m.kg*100):null,ms=Object.entries(o.miss).sort((a,b)=>b[1]-a[1]),cj=/jerk/i.test(o.name)&&(o.miss.cleanmiss||o.miss.jerk);
  return`<div class="wlr"><div class="wlh"><b>${esc(o.name)}</b><span><b>${o.made}/${o.tried}</b> made${o.rough?` · ${o.rough} rough`:""}</span></div>
  <ul class="zones">${o.zones.filter(z=>z.t).map(z=>{const r=Math.round(z.m/z.t*100);return`<li><span>${z.l}</span><span class="mb" role="img" aria-label="${esc(o.name)} at ${z.l}: ${z.m} of ${z.t} made"><i style="width:${r}%"></i></span><span>${z.m}/${z.t}</span></li>`}).join("")}</ul>
  <small>Heaviest make ${o.top?`${o.top} kg${p!=null?` (${p}% of today's max)`:""}`:"–"}${cj?` · misses on the clean ${o.miss.cleanmiss||0}, on the jerk ${o.miss.jerk||0}`:""}${ms.length?` · most common miss: ${ms.slice(0,2).map(([k2,n])=>`${esc((MISS.find(x=>x[0]===k2)||["",k2])[1].toLowerCase())} (${n})`).join(", ")}`:""}${o.noRef?` · ${o.noRef} reps had no max to compare`:""}</small></div>`}).join(""):'<p class="hint">Log a snatch or clean &amp; jerk and tap Clean make, Rough make or Miss after each set. Make rates by intensity show up here.</p>'}
function wlPendingSay(d,only){for(let q=0;q<d.ex.length;q++){if(only!=null&&q!==+only)continue;const e=d.ex[q];if(!isOlyE(e))continue;const j=e.sets.findIndex(s=>String(s.r??"").trim()!==""&&!s.res);
 if(j>=0){say(`Pick Clean make, Rough make or Miss for ${e.name} set ${j+1} so it counts.`);const b=$(`#res${q}_${j}_clean`);if(b)b.focus();return true}}return false}
function setRes(i,j,v){const d=draftFor(day),ex=d.ex[i],st=ex.sets[j];use(d);
 if(st.res===v||v==null){delete st.res;delete st.m;delete st.mt;st.d=false}
 else{st.res=v;st.d=true;if(!String(st.r??"").trim())st.r=String(repsOf(st,ex.tgt));if(v==="miss"){const R=+st.r||1;if(st.m==null||String(st.m).trim()===""||+st.m>=R)st.m=R>1?R-1:0}else{delete st.m;delete st.mt}}
 ex.saved=false;saveDrafts();renderLog();if(ex.sets.every(x=>x.d))saveEx(i)}
function histHtml(name,n){const h=histOf(name).slice(0,n);if(!h.length)return'<p class="hint">No saved workouts for this exercise yet.</p>';
return`<ul class="hl">${h.map(x=>`<li><span><span class="d">${esc(fmtD(x.date))}</span> ${isPR(name,x.s)?'<span class="pr">PR</span>':""}</span><span>${x.sets.map(s=>esc(fmtR(s))).join(", ")}${x.rpe?` · RPE ${esc(x.rpe)}`:""}</span></li>`).join("")}</ul>`}
function renderLog(){const d=draftFor(day);$("#wDate").value=wd;$("#backNote").textContent=wd!==today()?`Logging a past day: ${fmtD(wd)}`:"";
const gate=!d.readyDone&&wd===today()&&!curSess();$("#gate").hidden=!gate;$("#work").hidden=gate;$("#rbar").hidden=gate||wd!==today();if(gate)renderGate();else renderRbar(d);
const legx=d.boot!==false&&d.ex.some(e=>isOly(e.name)||(musOf(e.name).legs||0)>=1);$("#exList").innerHTML=(legx?'<p class="bootwarn" role="note">You\'re marked as in the walking boot today. Swap or skip the leg and Olympic lifts until your doctor or PT clears them.</p>':"")+warmHtml(d)+d.ex.map(card).join("");hydrateMedia($("#exList"));renderMLine(d);d.ex.forEach((_,i)=>adapt(i));$("#notes").value=d.notes||"";$("#srpe").value=d.srpe||"";tickClock()}
function renderHead(){renderWeekBar();const nx=nextDay(),p=PROGRAM[nx],P=weekPlan(wkStart(today())),o=P.days.find(x=>x.today),last=sessions[0]?` · last workout ${fmtD(sessions[0].date)}`:"",N=dayNums();
 $("#nextLine").textContent=N.every(n=>P.done.includes(dayIdOf(n)))?`All ${N.length} days of this block are done this week. Day 1 starts again Monday`+last:o&&o.st==="rest"?`Rest day today. If you train anyway: Day ${nx} · ${p.n}`+last:`Up next: Day ${nx} · ${p.n}, ${p.f}`+last}

function calLines(o){const L=[];
 if(o.st==="done")L.push(o.ss.map(x=>o.today&&!x.fin?`In progress: ${x.dayName}`:`✓ ${x.dayName}`).join(" + "));else if(o.st==="plan")L.push(`${o.today?"Today: ":"Planned: "}${dayLabel(o.id)}${o.pinned?" (moved)":""}`);
 else if(o.st==="missed")L.push(o.id?`Not logged: ${dayLabel(o.id)}`:"No workout logged");else L.push(o.manual?"Rest day (you set it)":"Rest day");
 o.acts.forEach(a=>L.push(`${SPI[a.type]||"•"} ${a.type} · ${+a.min||0} min${a.rpe?` @ RPE ${a.rpe}`:""}`));return L}
function renderCal(){const ws=addD(wkStart(today()),wkOff*7),P=weekPlan(ws),N=dayNums().length;$("#wkLbl").textContent=`${fmtS(ws)} – ${fmtS(addD(ws,6))}`;
$("#cal").innerHTML=P.days.map(o=>{const L=calLines(o);return`<li><button class="wday ${o.st}${o.today?" today":""}" data-date="${o.ds}" aria-label="${esc(fmtD(o.ds))}${o.today?", today":""}. ${esc(L.join(". "))}"><span class="wd"><small>${WDN[o.k]}</small><b>${pd(o.ds).getDate()}</b></span><span class="wl">${L.map((t,j)=>`<span class="wln ${j?"sub":"lift"}">${esc(t)}</span>`).join("")}</span><span class="chev" aria-hidden="true">›</span></button></li>`}).join("");
const sp=P.days.reduce((a,o)=>a+o.acts.length,0),spm=P.days.reduce((a,o)=>a+o.acts.reduce((b,x)=>b+(+x.min||0),0),0);
$("#wsum").textContent=[`${P.done.length} of ${N} ${progName()} days done`,P.left.length?`not scheduled this week: ${P.left.map(dayLabel).join(", ")}`:"",sp?`${sp} sport session${sp===1?"":"s"}, ${spm} min`:""].filter(Boolean).join(" · ")+". Tap a day to log it, skip or move a workout, or add a sport.";
$("#wkSkips").innerHTML=P.skipped.length?`<span>Skipped this week:</span> ${P.skipped.map(id=>`<button class="ghost" data-unskip="${esc(id)}" aria-label="Undo skip of ${esc(dayLabel(id))}">${esc(dayLabel(id))} · Undo</button>`).join("")}`:"";
$("#wkReset").hidden=!(P.W.skip.length||Object.keys(P.W.pin).length||P.W.rest.length);renderTDays()}
function renderTDays(){const t=new Set(trainDays()),N=dayNums().length;$("#tdSum").textContent=`Training days: ${[...t].sort().map(k=>WDN[k]).join(", ")||"none"}`;
 $("#tdBtns").innerHTML=WDN.map((n,k)=>`<button data-wd="${k}" aria-pressed="${t.has(k)}" aria-label="${WDF[k]}">${n}</button>`).join("");
 $("#tdHint").textContent=`${progName()} has ${N} day${N===1?"":"s"}. `+(t.size<N?`With ${t.size} training day${t.size===1?"":"s"}, ${N-t.size} won't fit each week.`:t.size>N?`The ${t.size-N} extra day${t.size-N===1?" stays":"s stay"} open for sports or rest.`:"One workout per training day.")}
function refreshUpNext(){renderHead();if(!touched&&wd===today()){const n=startDay();if(n!==day){day=n;renderDays();renderLog()}}}
async function savePlan(W){W.skip=[...new Set(W.skip)];plans=[...plans.filter(p=>p.id!==W.id),W];renderCal();refreshUpNext();try{await putK("w",W);return true}catch(e){return false}}
const dsay=m=>{const x=$("#dMsg");if(x)x.textContent=m};
function openDay(ds){dayAt=ds;dayMode=null;daySportDel=null;dayUndo=null;renderDay();const d=$("#dayDlg");if(!d.open){if(d.showModal)d.showModal();else d.setAttribute("open","")}const f=$('#dayIn [data-d="close"]');if(f)f.focus()}
function renderDay(){const ds=dayAt,P=weekPlan(wkStart(ds)),o=P.days.find(x=>x.ds===ds),td=today(),past=ds<td,fut=ds>td,N=dayNums();let lift="";
 if(o.st==="done")lift=o.ss.map(x=>`<p class="dline">✓ <b>${esc(x.dayName)}</b>${x.progName&&x.progName!==progName()?` (${esc(x.progName)})`:""} · ${(x.ex||[]).length} exercise${(x.ex||[]).length===1?"":"s"}</p>`).join("")+'<div class="row2"><button class="ghost" data-d="open">Show workout</button><button class="ghost" data-d="add">Add to this workout</button></div>';
 else if(o.st==="plan"){lift=`<p class="dline">${o.today?"Today's plan":"Planned"}: <b>${esc(dayLabel(o.id))}</b>${o.pinned?" (moved here)":""}</p><div class="row2">${fut?"":`<button class="main" data-d="log">Log ${esc(dayLabel(o.id).split(" · ")[0])} now</button>`}<button class="ghost" data-d="move" aria-expanded="${dayMode==="move"}">Move to another day</button><button class="ghost" data-d="skip">Skip this week</button><button class="ghost" data-d="rest">Make it a rest day</button></div>`;
  if(dayMode==="move"){const opts=P.days.filter(x=>x.ds!==ds&&x.ds>=td&&!x.ss.length);lift+=opts.length?`<p class="hint" id="mvHint">Move ${esc(dayLabel(o.id))} to:</p><div class="chipsel" role="group" aria-labelledby="mvHint">${opts.map(x=>`<button data-d="moveto" data-to="${x.ds}">${esc(fmtD(x.ds))}${x.st==="plan"?` · has ${esc(dayLabel(x.id).split(" · ")[0])}`:x.st==="rest"?" · rest":""}</button>`).join("")}</div>`:'<p class="hint">No open days left this week.</p>'}}
 else if(o.st==="missed")lift=`<p class="dline">${o.id?`${esc(dayLabel(o.id))} was planned, but nothing was logged.`:"A training day with nothing logged."} The workout rolls forward to your next training day.</p><div class="row2"><button class="main" data-d="log">Log a workout for this day</button><button class="ghost" data-d="rest">Mark as rest day</button></div>`;
 else{lift=`<p class="dline">${o.manual?"Rest day (you set this).":"Rest day."}</p><div class="row2">${o.manual?'<button class="ghost" data-d="unrest">Undo rest day</button>':""}${past?'<button class="ghost" data-d="log">Log a workout for this day</button>':`<button class="ghost" data-d="train" aria-expanded="${dayMode==="train"}">Train this day</button>`}</div>`;
  if(dayMode==="train"){const ids=N.map(dayIdOf).filter(id=>!P.done.includes(id));lift+=ids.length?`<p class="hint" id="trHint">Which workout?</p><div class="chipsel" role="group" aria-labelledby="trHint">${ids.map(id=>`<button data-d="pin" data-id="${esc(id)}">${esc(dayLabel(id))}</button>`).join("")}</div>`:'<p class="hint">You\'ve done every day of this block this week.</p>'}}
 const sp=o.acts.length?`<ul class="dsp">${o.acts.map(a=>`<li><span>${SPI[a.type]||"•"} <b>${esc(a.type)}</b> · ${+a.min||0} min${a.rpe?` @ RPE ${esc(a.rpe)}`:""}${a.note?` · ${esc(a.note)}`:""}</span><button class="danger" data-d="sdel" data-id="${esc(a.id)}">${daySportDel===a.id?"Tap again to delete":"Delete"}</button></li>`).join("")}</ul>`:'<p class="hint">Nothing logged yet.</p>';
 const last=(acts.find(a=>a.date<=ds)||{}).type||"Basketball";
 const form=fut?'<p class="hint">You can log a sport here once the day comes.</p>':`<div class="dform"><label>Activity<select id="dType">${ACTS.map(a=>`<option${a===last?" selected":""}>${esc(a)}</option>`).join("")}</select></label><label>Minutes<input id="dMin" type="number" inputmode="numeric" min="1" max="600" placeholder="60"></label><label>How hard (RPE)<select id="dRpe"><option value="">Not rated</option>${[3,4,5,6,7,8,9,10].map(r=>`<option>${r}</option>`).join("")}</select></label><label>Note<input id="dNote" maxlength="200" placeholder="Optional"></label><button class="main full" data-d="slog">Log activity for ${esc(fmtS(ds))}</button></div>`;
 $("#dayIn").innerHTML=`<div class="pdh"><h2 id="dayTitle" tabindex="-1">${esc(fmtD(ds))}${o.today?" · today":""}</h2><button class="iconb" data-d="close" aria-label="Close day">✕</button></div><h3>Lifting</h3>${lift}<h3>Sports and activities</h3>${sp}${form}<p class="hint" id="dMsg" role="status" aria-live="polite"></p>${dayUndo?'<button class="ghost" data-d="undo">Undo that change</button>':""}`}
const dayFocus=()=>{const t=$("#dayTitle");if(t)t.focus()};
function sessHtml(s,i){const n=(s.ex||[]).reduce((a,e)=>a+e.sets.length,0),v=(s.ex||[]).reduce((a,e)=>a+volE(e),0),prs=(s.ex||[]).filter(e=>isPR(e.name,s)).length,r=s.ready||{},rv=READY.map(([k])=>Number(r[k])).filter(Boolean);
const meta=[`${n} set${n===1?"":"s"}`,`${Math.round(v).toLocaleString()} lb`,s.dur?`${s.dur} min`:"",s.srpe?`RPE ${esc(s.srpe)}`:"",rv.length?`ready ${(rv.reduce((a,b)=>a+b,0)/rv.length).toFixed(1)}/5`:""].filter(Boolean).join(" · ");
return`<details class="sess" id="s_${esc(s.id)}"><summary><h3>${esc(fmtD(s.date))} · ${esc(s.dayName)}${prs?`<span class="pr">${prs} PR</span>`:""}</h3><span class="meta">${meta}</span></summary><ul>${(s.ex||[]).map(e=>`<li><b>${esc(e.name)}</b>${isPR(e.name,s)?'<span class="pr">PR</span>':""}: ${e.sets.map(x=>esc(fmtR(x))).join(", ")}${e.rpe?` · RPE ${esc(e.rpe)}`:""}${e.note?` · <i>${esc(e.note)}</i>`:""}${mediaHtml(e.media,e.name,e.sets,s.date)}</li>`).join("")}</ul>${s.notes?`<p class="nt">${esc(s.notes)}</p>`:""}<div class="acts" data-i="${i}"><button class="ghost" data-a="edit">Add to this workout</button><button class="danger" data-a="ask">Delete workout</button></div></details>`}
function renderHist(){renderCal();$("#histList").innerHTML=sessions.length?sessions.map(sessHtml).join(""):'<p class="empty">No workouts saved yet. Save exercises on the Log tab and they show up here.</p>';hydrateMedia($("#histList"))}

function exNames(){const c={};sessions.forEach(s=>(s.ex||[]).forEach(e=>{c[e.name]=(c[e.name]||0)+1}));return Object.keys(c).sort((a,b)=>c[b]-c[a]||a.localeCompare(b))}
function renderProg(){const ws=wkStart(today()),wk=sessions.filter(s=>s.date>=ws),m30=addD(today(),-30);
heatmap();$("#sWeek").textContent=wk.length;$("#sSets").textContent=wk.reduce((a,s)=>a+(s.ex||[]).reduce((b,e)=>b+e.sets.length,0),0);
$("#sPR").textContent=sessions.filter(s=>s.date>=m30).reduce((a,s)=>a+(s.ex||[]).filter(e=>isPR(e.name,s)).length,0);
$("#sBw").textContent=bw.length?bw[bw.length-1].lb+" lb":"none logged yet";
const names=exNames(),sel=$("#exSel"),cur=sel.value;sel.innerHTML=names.length?names.map(n=>`<option${n===cur?" selected":""}>${esc(n)}</option>`).join(""):"<option>No exercises logged yet</option>";drawEx();
const weeks=[];for(let k=7;k>=0;k--)weeks.push(addD(ws,-7*k));const wv=weeks.map(w=>sessions.filter(s=>s.date>=w&&s.date<addD(w,7)).reduce((a,s)=>a+(s.ex||[]).reduce((b,e)=>b+volE(e),0),0)),mx=Math.max(1,...wv);
$("#vol").innerHTML=weeks.map((w,k)=>`<div class="vb${k===7?" now":""}"><span>${esc(fmtS(w))}</span><i style="width:${(wv[k]/mx*100).toFixed(1)}%;animation-delay:${k*.05}s"></i><span>${Math.round(wv[k]).toLocaleString()}</span></div>`).join("");
$("#prBody").innerHTML=names.length?names.map(n=>{let b=null;sessions.forEach(s=>(s.ex||[]).forEach(e=>{if(e.name!==n)return;const o=isOly(n);e.sets.forEach(x=>{const sc=o?(madeOf(x)>0?+x.w+1e6:-1):Number(x.w)>0?e1(x)+1e6:Number(x.r);if(!b||sc>b.sc)b={sc,x,date:s.date,u:e.u}})}));
return b&&b.sc>=0?`<tr><td>${esc(n)}</td><td>${esc(fmtBest(b.x,b.u,n))} <span class="meta">${esc(fmtS(b.date))}</span></td></tr>`:""}).join(""):'<tr><td colspan="2" class="hint">Your best sets show up here once you log workouts.</td></tr>';
lineChart($("#bwChart"),bw.slice().sort((p,q)=>p.date<q.date?-1:1).map(b=>({x:b.date,y:Number(b.lb)})),{band:BWG||undefined,unit:" lb",empty:"Log your weight to start the chart"});$("#bwGoalTxt").textContent=BWG?`Goal ${BWG[0]}–${BWG[1]} lb, shaded green.`:"No goal set yet.";if(BWG&&document.activeElement!==$("#gLo")&&document.activeElement!==$("#gHi")){$("#gLo").value=BWG[0];$("#gHi").value=BWG[1]}renderRecentPRs();renderMaxes();renderWLPanel();$("#sLife").textContent=lifetime().toLocaleString();$("#sStreak").textContent=streak()}
function drawEx(){const n=$("#exSel").value,h=histOf(n),by={};const bwm=h.length&&h.every(x=>isBW(x.sets));
const oly=isOly(n),kgx=h.some(x=>(x.s.ex||[]).some(e=>e.name===n&&e.u==="kg"));h.forEach(x=>{const v=oly?best(x.sets,true):bwm?Math.max(...x.sets.map(s=>+s.r||0)):Math.max(...x.sets.map(e1));if(oly&&!v)return;if(!(x.date in by)||v>by[x.date])by[x.date]=v});
const pts=Object.keys(by).sort().map(d=>({x:d,y:by[d]}));let hint=!pts.length?"":oly?"Heaviest made lift each workout (kg). Misses don't count.":bwm?"Best set each workout, in reps.":`Best set each workout as an estimated 1-rep max (${kgx?"kg":"lb"}). Up means stronger.`;
if(pts.length>1){const ch=pts[pts.length-1].y-pts[0].y;hint+=` ${ch>=0?"Up":"Down"} ${Math.abs(Math.round(ch*10)/10)} since ${fmtD(pts[0].x)}.`}
$("#exHint").textContent=hint;lineChart($("#exChart"),pts,{unit:bwm?" reps":kgx?" kg":" lb",empty:"Log this exercise to see a trend"});
$("#exLog").innerHTML=h.length?h.map(x=>`<li><span><span class="d">${esc(fmtD(x.date))}</span> ${isPR(n,x.s)?'<span class="pr">PR</span>':""}</span><span>${x.sets.map(s=>esc(fmtR(s))).join(", ")}${x.rpe?` · RPE ${esc(x.rpe)}`:""}${bwm?"":` · ${Math.round(vol(x.sets)).toLocaleString()} ${kgx?"kg":"lb"}`}${oly?` · ${x.sets.reduce((a,q)=>a+madeOf(q),0)}/${x.sets.reduce((a,q)=>a+(+q.r||0),0)} made`:""}</span></li>`).join(""):'<li class="hint">Nothing logged for this exercise yet.</li>'}
function lineChart(svg,pts,o){const draw=()=>{const W=svg.clientWidth,H=svg.clientHeight;if(!W)return;
if(!pts.length){svg.innerHTML=`<text x="${W/2}" y="${H/2}" text-anchor="middle" fill="currentColor" opacity=".55" font-size="14">${esc(o.empty)}</text>`;return}
const P={l:40,r:16,t:14,b:28},ys=pts.map(p=>p.y).concat(o.band||[]);let lo=Math.min(...ys),hi=Math.max(...ys);if(hi-lo<4){lo-=2;hi+=2}const pad=(hi-lo)*.12;lo-=pad;hi+=pad;
const t0=pd(pts[0].x).getTime(),sp=Math.max(pd(pts[pts.length-1].x).getTime()-t0,1);
const X=p=>pts.length===1?(P.l+W-P.r)/2:P.l+(pd(p.x).getTime()-t0)/sp*(W-P.l-P.r),Y=v=>P.t+(hi-v)/(hi-lo)*(H-P.t-P.b);let g="";
if(o.band){const a=Y(o.band[1]),b=Y(o.band[0]);g+=`<rect x="${P.l}" y="${a}" width="${W-P.l-P.r}" height="${b-a}" fill="var(--ok)" opacity=".16"/>`}
for(let i=0;i<=3;i++){const v=lo+(hi-lo)*i/3,y=Y(v);g+=`<line x1="${P.l}" x2="${W-P.r}" y1="${y}" y2="${y}" stroke="currentColor" opacity=".12"/><text x="${P.l-6}" y="${y+4}" text-anchor="end" font-size="12" fill="currentColor" opacity=".6">${Math.round(v)}</text>`}
const gid=(svg.id||"c")+"G",ln=pts.map((p,i)=>(i?"L":"M")+X(p).toFixed(1)+","+Y(p.y).toFixed(1)).join("");
g=`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--blue)" stop-opacity=".38"/><stop offset="1" stop-color="var(--blue)" stop-opacity="0"/></linearGradient></defs>`+g;
if(pts.length>1)g+=`<path d="${ln}L${X(pts[pts.length-1]).toFixed(1)},${H-P.b}L${X(pts[0]).toFixed(1)},${H-P.b}Z" fill="url(#${gid})"/>`;
g+=`<path class="ln${RM||svg._drawn?"":" draw"}" pathLength="1" d="${ln}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;svg._drawn=1;
g+=pts.map(p=>`<circle cx="${X(p)}" cy="${Y(p.y)}" r="3.5" fill="var(--card)" stroke="var(--blue)" stroke-width="2"/>`).join("");g+=`<g class="sc"></g>`;
g+=`<text x="${X(pts[0])}" y="${H-8}" font-size="12" fill="currentColor" opacity=".6" text-anchor="${pts.length>1?"start":"middle"}">${esc(fmtS(pts[0].x))}</text>`;
if(pts.length>1)g+=`<text x="${X(pts[pts.length-1])}" y="${H-8}" font-size="12" fill="currentColor" opacity=".6" text-anchor="end">${esc(fmtS(pts[pts.length-1].x))}</text>`;
svg.innerHTML=g;svg.setAttribute("viewBox",`0 0 ${W} ${H}`);const U=o.unit||"";
const items=pts.map(p=>({x:X(p),y:Y(p.y),p})),lab=k=>`${fmtD(items[k].p.x)}: ${Math.round(items[k].p.y*10)/10}${U}`;
scrub(svg,items,k=>{const sc=svg.querySelector(".sc");if(!sc)return;if(k<0){sc.innerHTML="";return}const it=items[k];sc.innerHTML=`<line x1="${it.x}" x2="${it.x}" y1="${P.t}" y2="${H-P.b}" stroke="var(--blue)" stroke-opacity=".5" stroke-dasharray="3 3"/><circle cx="${it.x}" cy="${it.y}" r="6" fill="var(--blue)" stroke="var(--card)" stroke-width="2.5"/>`+tipSvg(it.x,it.y,W,`${fmtS(it.p.x)} · ${Math.round(it.p.y*10)/10}${U}`)},lab)};svg._draw=draw;if(!svg._ro){svg._ro=new ResizeObserver(()=>svg._draw());svg._ro.observe(svg)}draw()}


/* ---------- round 2: tab indicator, charts, heatmap, plate loader ---------- */
function netState(){const p=$("#netPill");if(p)p.hidden=navigator.onLine!==false}addEventListener("online",()=>{netState();say("Back online.")});addEventListener("offline",netState);setTimeout(netState,0);
function moveInd(){const nav=document.querySelector(".tabs"),b=nav&&nav.querySelector('[aria-selected="true"]'),ind=$("#tabInd");if(!b||!ind)return;ind.style.width=b.offsetWidth+"px";ind.style.transform=`translateX(${b.offsetLeft-4}px)`;ind.style.left="4px"}
addEventListener("resize",()=>moveInd());if(document.fonts&&document.fonts.ready)document.fonts.ready.then(moveInd);setTimeout(moveInd,60);
function scrub(svg,items,place,label){/* items: [{x,y,text}] in svg coords; place(i) draws marker */let idx=-1;const live=$("#chartLive");
 const set=i=>{idx=Math.max(0,Math.min(items.length-1,i));place(idx);if(live&&document.activeElement===svg)live.textContent=label(idx)};
 const near=e=>{const r=svg.getBoundingClientRect(),vb=svg.viewBox&&svg.viewBox.baseVal&&svg.viewBox.baseVal.width?svg.viewBox.baseVal:null,sx=vb?vb.width/r.width:1,x=(e.clientX-r.left)*sx;let b=0,bd=1e9;items.forEach((p,i)=>{const d=Math.abs(p.x-x);if(d<bd){bd=d;b=i}});return b};
 svg.onpointermove=e=>set(near(e));svg.onpointerdown=e=>set(near(e));svg.onpointerleave=e=>{if(e.pointerType==="mouse"){idx=-1;place(-1)}};
 svg.onkeydown=e=>{if(e.key==="ArrowRight"||e.key==="ArrowDown"){e.preventDefault();set(idx<0?items.length-1:idx+1)}else if(e.key==="ArrowLeft"||e.key==="ArrowUp"){e.preventDefault();set(idx<0?items.length-1:idx-1)}else if(e.key==="Home"){e.preventDefault();set(0)}else if(e.key==="End"){e.preventDefault();set(items.length-1)}else if(e.key==="Escape"){idx=-1;place(-1)}};
 svg.onfocus=()=>set(idx<0?items.length-1:idx);svg.onblur=()=>{idx=-1;place(-1)};svg.setAttribute("tabindex","0")}
function tipSvg(x,y,W,txt){const w=Math.max(70,txt.length*6.6+16),tx=Math.max(4,Math.min(W-w-4,x-w/2)),ty=Math.max(2,y-38);return`<g class="cht-tip" pointer-events="none"><rect x="${tx}" y="${ty}" width="${w}" height="26" rx="8"/><text x="${tx+w/2}" y="${ty+17}" text-anchor="middle">${esc(txt)}</text></g>`}
function heatmap(){const el=$("#hm");if(!el)return;const ws=wkStart(today()),W0=addD(ws,-7*15),days=[],by={};
 sessions.forEach(s=>{by[s.date]=(by[s.date]||{t:0,m:0,n:[]});by[s.date].t+=tonOf(s);by[s.date].n.push(`Day ${s.day} ${s.dayName}`)});acts.forEach(a=>{by[a.date]=(by[a.date]||{t:0,m:0,n:[]});by[a.date].m+=(+a.min||0);by[a.date].n.push(a.type)});
 for(let i=0;i<112;i++){const d=addD(W0,i),v=by[d],sc=v?v.t/1500+v.m/30:0;days.push({d,v,sc,col:Math.floor(i/7),row:i%7,fut:d>today()})}
 const mx=Math.max(1,...days.map(x=>x.sc)),lv=sc=>sc<=0?0:sc<mx*.25?1:sc<mx*.5?2:sc<mx*.8?3:4,cs=14,gap=4,W=16*(cs+gap)+28,H=7*(cs+gap)+18;
 const trained=days.filter(x=>x.v&&!x.fut).length;let run=0,best=0;days.forEach(x=>{if(x.v&&!x.fut){run++;best=Math.max(best,run)}else if(!x.fut)run=0});
 const mon=[];days.filter(x=>x.row===0).forEach(x=>{const dt=pd(x.d);if(dt.getDate()<=7)mon.push(`<text x="${28+x.col*(cs+gap)}" y="10" font-size="10" fill="currentColor" opacity=".6">${dt.toLocaleString("en-US",{month:"short"})}</text>`)});
 const lab=["M","","W","","F","",""].map((t,r)=>t?`<text x="0" y="${18+r*(cs+gap)+11}" font-size="10" fill="currentColor" opacity=".6">${t}</text>`:"").join("");
 el.innerHTML=`<svg viewBox="0 0 ${W} ${H+2}" role="img" aria-label="Training heatmap, last 16 weeks: ${trained} training days, longest streak ${best} days">${mon.join("")}${lab}${days.map((x,i)=>x.fut?"":`<rect class="c lv${lv(x.sc)}" data-i="${i}" x="${28+x.col*(cs+gap)}" y="${18+x.row*(cs+gap)}" width="${cs}" height="${cs}" rx="3"/>`).join("")}<g id="hmTip"></g></svg>
 <div class="hmleg">Less <svg viewBox="0 0 84 14" aria-hidden="true">${[0,1,2,3,4].map(k=>`<rect class="lv${k}" x="${k*17}" y="0" width="14" height="14" rx="3"/>`).join("")}</svg> More</div>
 <p class="hmsum"><b>${trained}</b> training days · longest streak <b>${best}</b> day${best===1?"":"s"}</p>`;
 const svg=el.querySelector("svg"),past=days.map((x,i)=>({x,i})).filter(o=>!o.x.fut),items=past.map(o=>({x:28+o.x.col*(cs+gap)+cs/2+o.x.row*.01,i:o.i}));
 const label=k=>{const x=days[items[k].i];return`${fmtD(x.d)}: ${x.v?x.v.n.join(", ")+(x.v.t?` · ${Math.round(x.v.t).toLocaleString()} lb`:"")+(x.v.m?` · ${x.v.m} min sport`:""):"rest"}`};
 const place=k=>{svg.querySelectorAll("rect.c.on").forEach(r=>r.classList.remove("on"));const g=svg.querySelector("#hmTip");if(k<0){g.innerHTML="";return}const x=days[items[k].i],r=svg.querySelector(`rect.c[data-i="${items[k].i}"]`);if(r)r.classList.add("on");
  const cx=28+x.col*(cs+gap)+cs/2,cy=18+x.row*(cs+gap);const t=x.v?`${fmtS(x.d)} · ${x.v.n[0]}${x.v.n.length>1?" +"+(x.v.n.length-1):""}`:`${fmtS(x.d)} · rest`;g.innerHTML=tipSvg(cx,cy,W,t)};
 // pick by both axes: use rect hit instead of x-only
 scrub(svg,items,place,label);svg.onpointermove=e=>{const r=e.target.closest&&e.target.closest("rect.c");if(r){const k=items.findIndex(o=>o.i===+r.dataset.i);if(k>=0)place(k)}};svg.onpointerdown=svg.onpointermove;
 svg.onkeydown=(e=>{let k=items.findIndex(o=>svg.querySelector(`rect.c.on[data-i="${o.i}"]`));const mv={ArrowRight:7,ArrowLeft:-7,ArrowDown:1,ArrowUp:-1}[e.key];if(mv!=null){e.preventDefault();k=Math.max(0,Math.min(items.length-1,(k<0?items.length-1:k+mv)));place(k);const lv2=$("#chartLive");if(lv2)lv2.textContent=label(k)}else if(e.key==="Escape")place(-1)})}
const PLATES={kg:[[25,"#E5322B",1],[20,"#2F6FDE",1],[15,"#F2C14E",1],[10,"#2FA36B",1],[5,"#E9E9E4",.62],[2.5,"#E5322B",.5],[2,"#2F6FDE",.46],[1.5,"#F2C14E",.42],[1,"#2FA36B",.38],[.5,"#E9E9E4",.34]],lb:[[55,"#E5322B",1],[45,"#2F6FDE",1],[35,"#F2C14E",1],[25,"#2FA36B",1],[10,"#E9E9E4",1],[5,"#8E8E93",.5],[2.5,"#8E8E93",.4]]};
let loadW=null;
function loaderHtml(w,u,title){const bar=u==="lb"?45:20;let side=(w-bar)/2;const used=[];if(side>0)PLATES[u].forEach(([p,c,h])=>{while(side>=p-1e-9&&used.length<14){used.push([p,c,h]);side-=p}});const left=Math.round(side*2*100)/100;
 const H=86,cy=48,thick=p=>p>=10?14:p>=5?10:7;let x=196,g="";
 used.forEach(([p,c,h],i)=>{const t=thick(p),hh=H*h;g+=`<g class="lp" style="--d:${i*.07}s;--from:60px"><rect x="${x}" y="${cy-hh/2}" width="${t}" height="${hh}" rx="2.5" fill="${c}" stroke="#000" stroke-opacity=".4"/></g><g class="lp" style="--d:${i*.07}s;--from:-60px"><rect x="${352-x-t}" y="${cy-hh/2}" width="${t}" height="${hh}" rx="2.5" fill="${c}" stroke="#000" stroke-opacity=".4"/></g>`;x+=t+1.5});
 const grp=[];used.forEach(([p])=>{const l=grp[grp.length-1];if(l&&l[0]===p)l[1]++;else grp.push([p,1])});const txt=grp.map(([p,n])=>n>1?`${n} × ${p}`:`${p}`);
 return`<div class="lt"><b>${title?esc(title)+": ":""}${w} ${u}</b><span class="meta">${u==="lb"?"45 lb":"20 kg"} bar, no collars</span></div>
 <svg viewBox="0 0 352 96" role="img" aria-label="Barbell loaded to ${w} ${u}: each side ${txt.join(", ")||"empty"}"><rect x="4" y="${cy-3}" width="344" height="6" rx="3" style="fill:var(--bar)"/><rect x="148" y="${cy-4}" width="56" height="8" rx="2" style="fill:var(--bar2)"/><rect x="186" y="${cy-12}" width="9" height="24" rx="2" style="fill:var(--bar)"/><rect x="157" y="${cy-12}" width="9" height="24" rx="2" style="fill:var(--bar)"/>${g}</svg>
 <p>Each side: <strong>${txt.length?txt.join(" + "):"nothing, just the bar"}</strong>${left>0?` · ${left} ${u} can't be loaded with standard plates`:""}${w<bar?` · that's under the bar weight`:""}</p>`}
function renderLoader(w){const el=$("#loader");if(!el)return;const u=unit;if(w==null||!isFinite(w)){el.innerHTML="";return}loadW=w;
 el.innerHTML=loaderHtml(w,u)+`<div class="cw"><label class="visually-hidden" for="ldW">Load any weight in ${u}</label><input id="ldW" type="number" inputmode="decimal" step="0.5" placeholder="Load any weight (${u})"><button id="ldGo">Load</button></div>`;
 $("#ldGo").onclick=()=>{const v=parseFloat($("#ldW").value);if(isFinite(v)&&v>0){document.querySelectorAll("#pct button").forEach(b=>b.setAttribute("aria-pressed","false"));renderLoader(Math.round(v*2)/2)}};
 $("#ldW").onkeydown=e=>{if(e.key==="Enter")$("#ldGo").click()}}


/* ---------- program builder: save, edit and switch training blocks ---------- */
const DEF_NAME="Home upper-body (6 days)";
function progName(){const p=progs.find(x=>x.id===activeProg);return p?p.name:DEF_NAME}
function pctList(pct,n){const m=String(pct).match(/(\d+(?:\.\d+)?)\s*(?:[–-]\s*(\d+(?:\.\d+)?))?\s*%/);if(!m)return null;const lo=+m[1]/100,hi=(m[2]?+m[2]:+m[1])/100;return Array.from({length:n},(_,k)=>n>1?lo+(hi-lo)*k/(n-1):lo)}
const progMap=p=>Object.fromEntries(p.days.map((d,k)=>[k+1,{id:d.id||String(k+1),n:d.n||`Day ${k+1}`,f:d.f||"",x:(d.x||[]).filter(r=>r&&String(r[0]).trim()).map(r=>[String(r[0]).trim().slice(0,60),Math.max(1,Math.min(10,+r[1]||3)),String(r[2]||"8–12").slice(0,20),/%/.test(String(r[3]))?String(r[3]).slice(0,20):/^\s*(bw|0)\s*$/i.test(String(r[3]))||String(r[3]??"").trim()===""&&BWRX.test(String(r[0]))?0:(+r[3]||null),String(r[4]||"").slice(0,200)])}]));
const defDoc=()=>({id:"default",name:DEF_NAME,days:dayNumsOf(DEFAULT_PROGRAM).map(n=>({n:DEFAULT_PROGRAM[n].n,f:DEFAULT_PROGRAM[n].f,x:DEFAULT_PROGRAM[n].x.map(r=>r.slice())}))});
const dayNumsOf=P=>Object.keys(P).map(Number).sort((a,b)=>a-b);
function applyProgram(quiet){const p=progs.find(x=>x.id===activeProg);if(!p)activeProg="default";PROGRAM=p&&p.days.length?progMap(p):DEFAULT_PROGRAM;if(!PROGRAM[day])day=dayNums()[0];
 for(const k in drafts){const x=drafts[k];if(x&&(x.prog||"default")!==activeProg&&!draftLogged(x))delete drafts[k]}
 try{localStorage.setItem("liftlog.prog",activeProg)}catch(e){}const pn=$("#progName");if(pn)pn.textContent=progName();
 if(!quiet&&mode!=="loading"){if(!touched)day=startDay();renderAll()}}
const PTPL={
 wl:{name:"Weightlifting meet prep (4 days)",days:[
  {n:"Snatch + squat",f:"snatch focus",x:[["Snatch",5,"2","70–80%","Speed under the bar beats load."],["Snatch pull",3,"3","90–100%","Percent of your snatch."],["Back squat",4,"5","","Leave 2 reps in the tank."],["Plank",3,"45 s",0,"Log seconds in the reps box."]]},
  {n:"C&J + pull",f:"clean & jerk focus",x:[["Clean & Jerk",5,"1","70–85%","Mark a miss if either part misses, and tag which."],["Clean pull",3,"3","95–105%","Percent of your clean."],["Front squat",4,"3","","Upright, elbows high."]]},
  {n:"Upper + accessories",f:"pressing and back",x:[["DB bench press",3,"8–12",50,""],["Pull-up",4,"max",0,""],["Seated DB shoulder press",3,"10",45,""],["Chest-supported DB row",3,"10–12",50,""]]},
  {n:"Heavy day",f:"heavy singles",x:[["Snatch",6,"1","75–88%","Plan the top single before you start."],["Clean & Jerk",6,"1","75–88%","Stop building when speed drops."]]}]},
 ul:{name:"Upper / lower (4 days)",days:[
  {n:"Upper A",f:"press focus",x:[["DB bench press",4,"8–12",50,""],["Chest-supported DB row",4,"10–12",50,""],["Seated DB shoulder press",3,"10",45,""],["Pull-up",3,"max",0,""]]},
  {n:"Lower A",f:"squat focus",x:[["Back squat",4,"5","",""],["Romanian deadlift",3,"8","",""],["Walking lunge",3,"10 each",0,""],["Plank",3,"45 s",0,"Log seconds in the reps box."]]},
  {n:"Upper B",f:"pull focus",x:[["Pull-up",4,"max",0,""],["Incline DB press",3,"10–12",50,""],["Seated lateral raise",3,"15",20,""],["Seated hammer curl",3,"10–12",35,""]]},
  {n:"Lower B",f:"hinge focus",x:[["Front squat",4,"4","",""],["Deadlift",3,"3","","Keep it conservative with your back history."],["Split squat",3,"8 each","",""],["Standing calf raise",3,"12",0,""]]}]},
 blank:{name:"New program",days:[{n:"Day 1",f:"",x:[["",3,"8–12","",""]]}]}};
let pSel=null,pEd=null,pErr="";
const pDocs=()=>[defDoc(),...progs];
function openProgs(){pSel=activeProg;pEd=null;pErr="";renderProgDlg();const dl=$("#progDlg");if(dl.showModal)dl.showModal();else dl.setAttribute("open","");const f=dl.querySelector('input[name="psel"]:checked');if(f)f.focus()}
function closeProgs(){const dl=$("#progDlg");if(dl.close)dl.close();else dl.removeAttribute("open");$("#progEdit").focus()}
function renderProgDlg(){const el=$("#progIn"),P=pDocs(),sel=P.find(x=>x.id===pSel)||P[0],ed=pEd;
 const list=P.map(x=>`<label class="pitem"><input type="radio" name="psel" value="${esc(x.id)}"${x.id===sel.id?" checked":""}><span><b>${esc(x.name)}</b><small>${x.days.length} day${x.days.length>1?"s":""}${x.id===activeProg?" · in use":""}${x.id==="default"?" · built in":""}</small></span></label>`).join("");
 const view=sel.days.map((d,k)=>`<li><b>Day ${k+1} · ${esc(d.n)}</b>${d.f?` <span class="meta">${esc(d.f)}</span>`:""}<br><span class="meta">${d.x.filter(r=>String(r[0]).trim()).map(r=>`${esc(r[0])} ${esc(r[1])}×${esc(r[2])}${r[3]?` @ ${esc(r[3])}${/%/.test(String(r[3]))?"":" lb"}`:""}`).join(" · ")}</span></li>`).join("");
 const edit=ed?`<div class="ped"><h3>Editing</h3><label class="pfl">Program name <input id="pdName" value="${esc(ed.name)}" maxlength="60"></label>
  ${ed.days.map((d,k)=>`<fieldset class="pday"><legend>Day ${k+1}</legend><div class="pdr"><label class="pfl">Name <input data-pf="n" data-d="${k}" value="${esc(d.n)}" maxlength="40"></label><label class="pfl">Focus <input data-pf="f" data-d="${k}" value="${esc(d.f||"")}" maxlength="40" placeholder="optional"></label></div>
   <div class="pxh" aria-hidden="true"><span>Exercise</span><span>Sets</span><span>Reps</span><span>lb, % or BW</span><span></span></div>
   ${d.x.map((r,j)=>`<div class="pex"><input data-px="0" data-d="${k}" data-j="${j}" value="${esc(r[0])}" maxlength="60" placeholder="e.g. Back squat" aria-label="Day ${k+1} exercise ${j+1} name"><input data-px="1" data-d="${k}" data-j="${j}" type="number" min="1" max="10" value="${esc(r[1])}" aria-label="Day ${k+1} exercise ${j+1} sets"><input data-px="2" data-d="${k}" data-j="${j}" value="${esc(r[2])}" maxlength="20" aria-label="Day ${k+1} exercise ${j+1} reps, like 8–12, 5 or max"><input data-px="3" data-d="${k}" data-j="${j}" value="${esc(r[3]??"")}" maxlength="20" placeholder="${isWL(r[0])?"70–80%":BWRX.test(r[0])?"BW":"lb or 75%"}" aria-label="Day ${k+1} exercise ${j+1} load: pounds, a percent of your max like 75%, or BW for bodyweight"><span class="pxb"><button class="ghost" data-pa="xup" data-d="${k}" data-j="${j}" aria-label="Move exercise ${j+1} up"${j?"":" disabled"}>↑</button><button class="ghost" data-pa="xdel" data-d="${k}" data-j="${j}" aria-label="Remove exercise ${j+1} from day ${k+1}">✕</button></span><input class="pcue" data-px="4" data-d="${k}" data-j="${j}" value="${esc(r[4]||"")}" maxlength="200" placeholder="Cue (optional)" aria-label="Day ${k+1} exercise ${j+1} coaching cue"></div>`).join("")}
   <div class="pdb"><button class="ghost" data-pa="xadd" data-d="${k}"${d.x.length>=12?" disabled":""}>+ Exercise</button><button class="ghost" data-pa="dup" data-d="${k}"${k?"":" disabled"}>Move day up</button><button class="danger" data-pa="drm" data-d="${k}"${ed.days.length>1?"":" disabled"}>Remove day</button></div></fieldset>`).join("")}
  <div class="pdb"><button class="ghost" data-pa="dadd"${ed.days.length>=7?" disabled":""}>+ Day</button></div>
  ${pErr?`<p class="perr" role="alert">${esc(pErr)}</p>`:""}
  <div class="pdb"><button class="main" data-pa="save">Save program</button><button class="ghost" data-pa="cancel">Cancel</button></div></div>`:"";
 el.innerHTML=`<div class="pdh"><h2 id="progTitle">Programs</h2><button class="iconb" data-pa="close" aria-label="Close programs">✕</button></div>
 <p class="hint">Save training blocks and switch between them. Each workout keeps a copy of what was planned, so editing a program never changes your history.</p><p class="pmsg" id="pMsg" role="status" aria-live="polite"></p>
 <fieldset class="plist"><legend class="visually-hidden">Choose a program</legend>${list}</fieldset>
 ${ed?"":`<ul class="pview">${view}</ul>
 <div class="pdb">${sel.id!==activeProg?`<button class="main" data-pa="use">Use this program</button>`:""}<button class="ghost" data-pa="${sel.id==="default"?"copy":"edit"}">${sel.id==="default"?"Copy to edit":"Edit"}</button>${sel.id!=="default"?`<button class="ghost" data-pa="copy">Duplicate</button><button class="danger" data-pa="del">Delete</button>`:""}</div>
 <div class="pnew"><span>New from a template:</span><button class="ghost" data-pnew="wl">Weightlifting meet prep</button><button class="ghost" data-pnew="ul">Upper / lower</button><button class="ghost" data-pnew="blank">Blank</button></div>`}${edit}`}
const deep=o=>JSON.parse(JSON.stringify(o));
const newDayId=()=>"d"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
function psay(m){say(m);const e=$("#pMsg");if(e)e.textContent=m}
function startEdit(doc,isNew){pEd=deep(doc);if(isNew){pEd.id="p"+Date.now();pEd.created=Date.now();pEd.days.forEach(d=>{d.id=newDayId()})}else pEd.days.forEach((d,k)=>{if(!d.id)d.id=String(k+1)});pErr="";renderProgDlg();const n=$("#pdName");if(n){n.focus();if(isNew)n.select()}}
$("#progEdit").addEventListener("click",openProgs);
$("#progDlg").addEventListener("cancel",e=>{if(pEd){e.preventDefault();pEd=null;renderProgDlg()}});
$("#progDlg").addEventListener("change",e=>{const t=e.target;if(t.name==="psel"&&!pEd){pSel=t.value;renderProgDlg();const r=[...document.querySelectorAll('#progIn input[name="psel"]')].find(x=>x.value===pSel);if(r)r.focus()}});
$("#progDlg").addEventListener("input",e=>{const t=e.target;if(!pEd)return;if(t.id==="pdName"){pEd.name=t.value;return}const k=+t.dataset.d;if(t.dataset.pf){pEd.days[k][t.dataset.pf]=t.value;return}if(t.dataset.px!=null){const r=pEd.days[k].x[+t.dataset.j],c=+t.dataset.px;r[c]=c===1?(+t.value||""):t.value;if(c===0){const w=t.closest(".pex").querySelector('[data-px="3"]');if(w)w.placeholder=isWL(t.value)?"70–80%":"lb"}}});
$("#progDlg").addEventListener("click",e=>{const b=e.target.closest("[data-pa],[data-pnew]");if(!b)return;const a=b.dataset.pa,P=pDocs(),sel=P.find(x=>x.id===pSel)||P[0];
 if(b.dataset.pnew){startEdit(PTPL[b.dataset.pnew],true);return}
 if(a==="close"){closeProgs();return}
 if(a==="copy"){const c=deep(sel);c.name=(sel.id==="default"?"My ":"")+sel.name.replace(/^My /,"")+(sel.id==="default"?"":" (copy)");startEdit(c,true);return}
 if(a==="edit"){startEdit(sel,false);return}
 if(a==="cancel"){pEd=null;renderProgDlg();return}
 if(a==="use"){const busy=Object.values(drafts).some(x=>(x.prog||"default")===activeProg&&draftLogged(x));if(busy){psay("Save or finish today's workout before switching programs. Your logged sets would be left behind otherwise.");return}
  activeProg=sel.id;touched=false;applyProgram();enqueue(async()=>{try{await putK("p",{id:"_active",prog:activeProg})}catch(err){say("Couldn't save that switch. Try again.")}});say(`Now using ${progName()}.`);closeProgs();return}
 if(a==="del"){if(sel.id===activeProg&&Object.values(drafts).some(x=>(x.prog||"default")===activeProg&&draftLogged(x))){psay("Save or finish today's workout before deleting the program you're using.");return}if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent="Tap again to delete";return}const doc=sel;progs=progs.filter(x=>x.id!==doc.id);if(activeProg===doc.id){activeProg="default";enqueue(()=>putK("p",{id:"_active",prog:"default"}))}pSel=activeProg;applyProgram();renderProgDlg();enqueue(async()=>{try{await dropK("p",doc);psay(`${doc.name} deleted.`)}catch(err){psay("Couldn't delete that. Try again.")}});return}
 if(!pEd)return;const k=+b.dataset.d,j=+b.dataset.j;
 if(a==="xadd"){pEd.days[k].x.push(["",3,"8–12","",""]);renderProgDlg();const ins=document.querySelectorAll(`[data-px="0"][data-d="${k}"]`);ins[ins.length-1].focus();return}
 if(a==="xdel"){pEd.days[k].x.splice(j,1);if(!pEd.days[k].x.length)pEd.days[k].x.push(["",3,"8–12","",""]);renderProgDlg();return}
 if(a==="xup"&&j>0){const x=pEd.days[k].x;[x[j-1],x[j]]=[x[j],x[j-1]];renderProgDlg();const bb=$(`#progIn [data-pa="xup"][data-d="${k}"][data-j="${j-1}"]`);if(bb&&!bb.disabled)bb.focus();return}
 if(a==="dadd"){pEd.days.push({id:newDayId(),n:`Day ${pEd.days.length+1}`,f:"",x:[["",3,"8–12","",""]]});renderProgDlg();const ins=document.querySelectorAll('[data-pf="n"]');ins[ins.length-1].focus();return}
 if(a==="drm"){pEd.days.splice(k,1);renderProgDlg();return}
 if(a==="dup"&&k>0){const D=pEd.days;[D[k-1],D[k]]=[D[k],D[k-1]];renderProgDlg();return}
 if(a==="save"){const doc=deep(pEd);doc.name=String(doc.name||"").trim().slice(0,60);doc.days=doc.days.map(d=>({id:d.id||newDayId(),n:String(d.n||"").trim().slice(0,40)||"Day",f:String(d.f||"").trim().slice(0,40),x:d.x.filter(r=>String(r[0]).trim())}));
  pErr=!doc.name?"Give the program a name.":!doc.days.length||doc.days.some(d=>!d.x.length)?"Every day needs at least one exercise.":"";if(pErr){renderProgDlg();const pe=$("#progIn .perr");if(pe)pe.scrollIntoView({block:"center"});return}
  doc.updated=Date.now();progs=[...progs.filter(x=>x.id!==doc.id),doc];pSel=doc.id;pEd=null;if(doc.id===activeProg)applyProgram();renderProgDlg();
  const noMax=[...new Set(doc.days.flatMap(d=>d.x).filter(r=>/%/.test(String(r[3]))&&!maxFor(r[0])).map(r=>r[0]))];
  enqueue(async()=>{try{await putK("p",doc);psay(`${doc.name} saved.${doc.id===activeProg?" Changes apply from your next workout.":" Tap Use this program to switch to it."}${noMax.length?` No max saved yet for ${noMax.join(", ")}, so those start blank until you add one under Progress → Maxes.`:""}`)}catch(err){psay("Couldn't save that program. Check your connection and try again.")}});const u=$('#progIn [data-pa="use"]');if(u)u.focus();return}});

function renderAll(){const pn=$("#progName");if(pn)pn.textContent=progName();const d=drafts[day];if(d&&!d.used)drafts[day]=build(day);renderHead();renderDays();renderLog();renderHist();renderProg();renderCoach()}

async function putSession(s){sessions=[s,...sessions.filter(x=>x.id!==s.id)].sort(byDate);
if(mode==="db"){await db.doc("data/users/"+uid+"/"+s.id).set(s)}else{pending=pending.filter(p=>p[1].id!==s.id);pending.push(["s",s]);saveLocal()}}
async function dropSession(id){sessions=sessions.filter(x=>x.id!==id);
if(mode==="db"){await db.doc("data/users/"+uid+"/"+id).delete()}else{pending=pending.filter(p=>p[1].id!==id);saveLocal()}}
async function putBw(b){bw=[...bw.filter(x=>x.date!==b.date),b].sort((a,c)=>a.date<c.date?-1:1);
if(mode==="db"){await db.doc("data/users/"+uid+"/lists/bw/b"+b.date).set(b)}else{pending.push(["b",b]);saveLocal()}}
/* indexes of the sets that get saved; media links point at draft sets and are remapped to saved ones */
const keepIdx=e=>{const oly=e.u==="kg"&&isOly(e.name),k=[];(e.sets||[]).forEach((s,j)=>{if(oly?(s.d||!!s.res):(s.d||String(s.r).trim()!==""))k.push(j)});return k};
const exOut=e=>{const oly=e.u==="kg"&&isOly(e.name),K=keepIdx(e),o={name:e.name,sets:K.map(j=>{const s=e.sets[j];const x={w:Number(s.w)||0,r:Number(s.r)||0};if(String(s.rpe||"").trim()!==""){x.rpe=Number(s.rpe);if(s.ra)x.ra=1}if(oly&&s.res)x.res=s.res;const m=madeOf(s);if(oly&&m<x.r){x.m=m;if(s.mt)x.mt=s.mt}return x}),rv:1};if(e.u){o.u=e.u;const f=maxFor(e.name);if(f){o.ref=+f.m.kg;o.refName=f.m.name}}if(e.note&&String(e.note).trim())o.note=String(e.note).trim().slice(0,300);if(e.media&&e.media.length)o.media=e.media.map(m=>{const x={ref:m.ref,type:m.type},k=m.set==null?-1:K.indexOf(m.set);if(k>=0)x.set=k;if(m.note&&String(m.note).trim())x.note=String(m.note).trim().slice(0,500);return x});return o};
function merged(d,list,extra){const base=curSess(),s=base?JSON.parse(JSON.stringify(base)):{id:"s"+Date.now(),t:Date.now(),date:wd,day,dayName:PROGRAM[day].n,prog:activeProg,progName:progName(),dayId:d.dayId||dayIdOf(day),rx:d.rx||PROGRAM[day].x.map(x=>[x[0],x[1],x[2],x[3]]),ex:[],notes:""};
const map=Object.fromEntries((s.ex||[]).map(e=>[e.name,e]));list.forEach(e=>{const old=map[e.name];if(old&&old.media&&old.media.length){const have=new Set((e.media||[]).map(m=>m.ref)),extra=old.media.filter(m=>!have.has(m.ref));if(extra.length)e.media=[...extra,...(e.media||[])]}map[e.name]=e});
const order=d.ex.map(e=>e.name);s.ex=[...order.filter(n=>map[n]),...Object.keys(map).filter(n=>!order.includes(n))].map(n=>map[n]).filter(e=>e.sets.length);
if(d.ready&&Object.keys(d.ready).length)s.ready=d.ready;s.boot=d.boot!==false;return Object.assign(s,extra||{})}
function saveEx(i){if(wlPendingSay(draftFor(day),i))return;const d=draftFor(day),e=d.ex[i],o=exOut(e);if(!o.sets.length){say(`Enter reps for at least one set of ${e.name} first.`);return}
const s=merged(d,[o]);return enqueue(async()=>{try{await putSession(s);e.saved=true;saveDrafts();say(`${e.name} saved to ${fmtD(wd)}.`);const b=document.querySelector(`#ex${i} .save`);if(b){b.textContent="Saved ✓";b.classList.add("ok")}renderHead();renderHist();renderProg();
const h=$(`#ex${i} h3`);if(h&&isPR(e.name,s)&&!h.querySelector(".pr"))h.insertAdjacentHTML("beforeend",'<span class="pr">PR</span>')}catch(err){say(`Couldn't save ${e.name}. Check your connection and tap Save again.`)}})}



/* ---------- Endless Strength-style features: warm-ups, swaps, reorder, notes, maxes, print, help ---------- */
const WARM={Push:["Arm circles, 20 each way","Light DB external rotation, 12 each arm","Wall slides, 10","Light DB bench press, 15 reps at 15–20 lb"],Pull:["Dead hang, 20–30 s (step down on your good leg)","Scap pull-ups, 8","Light DB row, 12 each arm","Light prone rear-delt fly, 15"],"Shoulders + arms":["Arm circles, 20 each way","Light DB external rotation, 12 each arm","Light lateral raise, 15","Light curl + overhead extension, 12 each"],"Arms + core":["Arm circles, 20 each way","Light DB curl, 15","Light skull crusher, 15","Dead bug, 6 each side, slow"]};
const ALT={"DB bench press":["DB floor press","Paused DB bench press","Incline DB press","DB squeeze press"],"DB bench press, 1.5 reps":["Paused DB bench press","DB floor press","DB bench press"],"Incline DB press":["Low-incline DB press","Paused DB bench press","DB bench press"],"DB fly":["Incline DB fly","DB squeeze press","Stool dips"],"Seated DB shoulder press":["Seated Arnold press","Seated single-arm DB press","Incline DB press"],"Seated Arnold press":["Seated DB shoulder press","Seated single-arm DB press"],"Skull crusher":["Seated overhead extension, 2 DBs","DB close-grip press","Stool dips"],"Stool dips, max reps":["DB close-grip press, max reps","Skull crusher, max reps"],"Stool dips":["DB close-grip press","Skull crusher","Seated overhead extension, 2 DBs"],"Seated overhead extension, 2 DBs":["Skull crusher","Single-arm overhead extension","DB close-grip press"],"DB close-grip press":["DB floor press, close grip","Stool dips, max reps"],"Pull-up":["Chin-up","Close-grip pull-up","Neutral-grip pull-up","Negative pull-up (5 s down)"],"Chin-up":["Pull-up","Neutral-grip pull-up","Negative chin-up (5 s down)"],"Wide-grip pull-up":["Pull-up","Neutral-grip pull-up"],"Chest-supported DB row":["Single-arm DB row on the bench","Chest-supported DB row, pause","Seal row on the bench"],"Chest-supported DB row, pause":["Chest-supported DB row","Single-arm DB row on the bench"],"DB pullover":["Close-grip pull-up","Straight-arm DB pullover","Chest-supported DB row"],"Prone rear-delt fly":["Seated rear-delt fly","Prone Y-raise"],"Seated hammer curl":["Seated DB curl","Cross-body hammer curl","Seated incline curl"],"Seated DB curl":["Seated hammer curl","Seated incline curl","Concentration curl"],"Seated incline curl":["Seated DB curl","Concentration curl"],"Seated lateral raise":["Lean-away lateral raise, seated","Prone Y-raise"],"Dead bug":["Hollow hold","Lying leg raise"],"Hollow hold":["Dead bug","Side plank (knees)"]};
const BWRX=/pull-up|chin-up|dips|hollow|dead bug|plank|leg raise|hang/i;
let maxes=[],unit=(()=>{try{return localStorage.getItem("liftlog.unit")||"kg"}catch(e){return"kg"}})(),swapOpen={},noteOpen={},mediaOpen={},mediaSetSel={};
const toU=kg=>unit==="lb"?Math.round(kg*2.20462*2)/2:Math.round(kg*2)/2;
const fromU=v=>unit==="lb"?Math.round(v/2.20462*10)/10:Math.round(v*10)/10;
const slug=n=>"m_"+String(n).toLowerCase().replace(/[^a-z0-9]+/g,"_").slice(0,40);
function warmHtml(d){const w=WARM[PROGRAM[d.day].n]||[];if(!w.length)return"";const ck=d.warm||{},n=w.filter((_,k)=>ck[k]).length;
return`<details class="warm"${n<w.length&&!d.warmClosed?" open":""}><summary><h3>Warm-up</h3><span class="meta">${n}/${w.length} done · optional</span></summary>${w.map((x,k)=>`<label class="${ck[k]?"dn2":""}"><input type="checkbox" data-wu="${k}"${ck[k]?" checked":""}> ${esc(x)}</label>`).join("")}</details>`}
function toolsHtml(e,i,n){return`<div class="tools"><button data-e="${i}" data-a="swap" aria-expanded="${!!swapOpen[i]}">⇄ Swap</button><button data-e="${i}" data-a="note" aria-expanded="${!!noteOpen[i]}">${e.note?"✎ Note ·":"✎ Note"}</button><button data-e="${i}" data-a="media" aria-expanded="${!!mediaOpen[i]}">📷 ${e.media&&e.media.length?`Media · ${e.media.length}`:"Photo/video"}</button>${e.u==="kg"?`<button data-e="${i}" data-a="plates" aria-expanded="${!!plOpen[i]}">🏋 Plates</button>`:""}<button data-e="${i}" data-a="up" aria-label="Move ${esc(e.name)} up"${i===0?" disabled":""}>↑</button><button data-e="${i}" data-a="dn" aria-label="Move ${esc(e.name)} down"${i===n-1?" disabled":""}>↓</button></div>`}
function swapHtml(e,i){if(!swapOpen[i])return"";const al=(ALT[e.from||e.name]||[]).filter(x=>x!==e.name);if(e.from&&e.from!==e.name&&!al.includes(e.from))al.unshift(e.from);
return`<div class="swaps"><p>${al.length?"Swap for today only:":"No preset swaps for this one. Type your own:"}</p>${al.map((x,k)=>`<button data-e="${i}" data-a="swapto" data-n="${esc(x)}">${esc(x)}</button>`).join("")}<div class="own"><input id="swapIn${i}" placeholder="Or type another exercise" aria-label="Swap ${esc(e.name)} for another exercise" maxlength="60"><button data-e="${i}" data-a="swapown">Use</button></div></div>`}
function noteHtml(e,i){return noteOpen[i]?`<div class="exnote"><textarea data-note="${i}" aria-label="Note for ${esc(e.name)}" placeholder="e.g. left shoulder tight, slow the last 2 reps" maxlength="300">${esc(e.note||"")}</textarea></div>`:""}
function doSwap(i,name){const d=draftFor(day),e=d.ex[i];name=String(name||"").trim().slice(0,60);if(!name||!e)return;
if(e.sets.some(s=>s.d||String(s.r).trim()!=="")){say(`${e.name} already has logged sets. Save it, then add ${name} as a new exercise below.`);return}
const from=e.from||e.name;e.from=from===name?undefined:from;e.name=name;e.saved=false;if(isWL(name))e.u="kg";else delete e.u;if(isOly(name)&&d.boot!==false)setTimeout(()=>say(`Swapped in ${name}. Heads up: you're marked as in the walking boot today, so check with your doctor or PT before Olympic lifts.`),0);
if(e.tgt){e.tgt=Object.assign({},e.tgt);if(BWRX.test(name))e.tgt.w=0;else if(!e.tgt.w)e.tgt.w=30;e.tgt.c=e.from?`Swapped in for ${e.from} today.`:(PROGRAM[day].x.find(x=>x[0]===name)||[])[4]||""}
e.sets.forEach(s=>{s.w="";s.man=false});swapOpen[i]=false;use(d);saveDrafts();renderLog();say(e.from?`Swapped ${e.from} for ${name}.`:`Back to ${name}.`)}
function renderMaxes(){if(!$("#maxBody"))return;document.querySelectorAll("#maxP [data-u]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.u===unit));$("#mxU").textContent=unit;
const ms=maxes.slice().sort((a,b)=>a.name.localeCompare(b.name));
$("#maxBody").innerHTML=ms.length?ms.map(m=>`<tr><td>${esc(m.name)}</td><td><b>${toU(+m.kg)} ${unit}</b> <span class="meta">${esc(fmtS(m.date))}</span></td><td style="text-align:right"><button class="x" data-mxedit="${esc(m.id)}" aria-label="Edit ${esc(m.name)}">✎</button> <button class="x" data-mxdel="${esc(m.id)}" aria-label="Delete ${esc(m.name)}">×</button></td></tr>`).join(""):'<tr><td colspan="3" class="hint">No maxes yet. Add your snatch, clean &amp; jerk and squats below.</td></tr>';
const sel=$("#pctSel"),cur=sel.value;sel.innerHTML=ms.length?ms.map(m=>`<option value="${esc(m.id)}"${m.id===cur?" selected":""}>${esc(m.name)}</option>`).join(""):"<option>Add a max first</option>";renderPct();if(!$("#mxDate").value)$("#mxDate").value=today();$("#mxDate").max=today()}
function renderPct(){const m=maxes.find(x=>x.id===$("#pctSel").value);if(!m){$("#pct").innerHTML="";renderLoader(null);return}const base=toU(+m.kg),step=unit==="lb"?5:1;
const ws=[50,60,65,70,75,80,85,90,95,100,102,105].map(p=>[p,Math.round(base*p/100/step)*step]);const sel0=ws.find(x=>x[1]===loadW)?loadW:ws[5][1];
$("#pct").innerHTML=ws.map(([p,w])=>`<button type="button" data-lw="${w}" aria-pressed="${w===sel0}" aria-label="${p}%: ${w} ${unit}. Show plates"><b>${w}</b><small>${p}%</small></button>`).join("");
$("#pct").onclick=e=>{const b=e.target.closest("[data-lw]");if(!b)return;document.querySelectorAll("#pct button").forEach(x=>x.setAttribute("aria-pressed",x===b));renderLoader(+b.dataset.lw)};renderLoader(sel0)}
function renderRecentPRs(){const el=$("#rprs");if(!el)return;const m30=addD(today(),-30),out=[];sessions.filter(s=>s.date>=m30).forEach(s=>(s.ex||[]).forEach(e=>{if(isPR(e.name,s)){const o=isOly(e.name),sc=x=>o?(madeOf(x)>0?+x.w:-1):Number(x.w)>0?e1(x):+x.r,bs=e.sets.slice().sort((a,b)=>sc(b)-sc(a))[0];out.push({d:s.date,n:e.name,b:bs,u:e.u})}}));
el.innerHTML=out.length?out.map(x=>`<li><span><span class="d">${esc(fmtS(x.d))}</span> <b>${esc(x.n)}</b></span><span>${esc(x.u==="kg"?fmtBest(x.b,x.u,x.n):fmtR(x.b))} <span class="pr">PR</span></span></li>`).join(""):'<li class="hint">No PRs in the last 30 days yet. Beat a past best and it shows up here.</li>'}
function printProgram(){const days=dayNums();$("#printArea").innerHTML=`<h1>${esc(progName())}</h1><p>Weekly plan · resets every Monday · RPE targets in brackets · printed ${esc(fmtD(today()))}</p>`+days.map(n=>{const P=PROGRAM[n],w=WARM[P.n]||[];return`<div class="day"><h2>Day ${n} · ${esc(P.n)}, ${esc(P.f)}</h2>${w.length?`<p><b>Warm-up:</b> ${w.map(esc).join(" · ")}</p>`:""}<table><thead><tr><th>Exercise</th><th>Sets × reps</th><th>Start</th><th>Notes</th></tr></thead><tbody>${P.x.map(([nm,st,r,wt,c])=>`<tr><td>${esc(nm)}</td><td>${st} × ${esc(r)} [RPE ${esc(rpeFor(nm,r))}]</td><td>${wt?wt+" lb":"BW"}</td><td>${esc(c)}</td></tr>`).join("")}</tbody></table></div>`}).join("");
try{window.print()}catch(e){say("Printing isn't available here. Open the GitHub version in a browser to print.")}}



/* ---------- gym features: week barbell, streaks, lifetime tonnage, muscle recovery, workout summary ---------- */
const MUS=[["chest","Chest",48],["fdelt","Front delts",36],["sdelt","Side delts",32],["rdelt","Rear delts",32],["lats","Lats",48],["back","Upper back",44],["biceps","Biceps",32],["triceps","Triceps",32],["core","Core",30],["legs","Legs",56]];
function musOf(n){n=String(n).toLowerCase();const m={},a=(k,v)=>{m[k]=Math.max(m[k]||0,v)};
 if(/squat|lunge|deadlift|rdl|leg press|split|step-up|calf|clean|snatch|jerk|jump|sprint/.test(n))a("legs",1);
 if(/clean|snatch|deadlift|pull\b|rdl|good morning|back ext/.test(n)){a("back",1);a("core",.5)}
 if(/bench|floor press|squeeze|fly|dip|push-up|pushup/.test(n)){a("chest",1);a("triceps",.5);a("fdelt",.5)}
 if(/incline/.test(n)&&/press|fly/.test(n)){a("chest",1);a("fdelt",.7)}
 if(/shoulder press|arnold|overhead press|strict press|push press|jerk|single-arm db press|\bpress\b(?!.*(bench|floor|incline|close))/.test(n))a("fdelt",1),a("triceps",.5),a("sdelt",.4);
 if(/arnold/.test(n))a("sdelt",.7);
 if(/lateral|upright/.test(n))a("sdelt",1);
 if(/rear-delt|rear delt|face pull|y-raise|pull-apart/.test(n))a("rdelt",1),a("back",.5);
 if(/pull-up|pullup|chin-up|chinup|pulldown|pullover/.test(n)){a("lats",1);a("biceps",/chin|close/.test(n)?.8:.5);a("back",.4)}
 if(/row/.test(n)){a("lats",.8);a("back",1);a("biceps",.5);a("rdelt",.4)}
 if(/curl/.test(n))a("biceps",1);
 if(/skull|extension|close-grip|pushdown|kickback|crusher/.test(n))a("triceps",1);
 if(/dead bug|hollow|plank|leg raise|ab |abs|crunch|bird dog/.test(n))a("core",1);
 return m}
const ACT_MUS={"Basketball":{legs:1,core:.5},"Sprints / track":{legs:1},"Wrestling":{legs:.7,back:.7,core:.7,biceps:.4},"Boxing":{fdelt:.5,core:.6,legs:.4},"Weightlifting":{legs:1,back:.8,fdelt:.5},"Powerlifting / SBD":{legs:1,back:.8,chest:.5},"Conditioning":{legs:.6,core:.4},"Walk / hike":{legs:.3}};
function recovery(){const now=Date.now(),f={};MUS.forEach(([k])=>f[k]=0);const tau=Object.fromEntries(MUS.map(([k,,h])=>[k,h]));
 const add=(k,pts,ageH)=>{if(f[k]==null||ageH<0)return;f[k]+=pts*Math.exp(-ageH/tau[k])};
 const ageOf=(date,t)=>{const ms=t&&String(t).length>=13?+t:pd(date).getTime()+18*3600e3;return Math.max(0,(now-ms)/3600e3)};
 sessions.filter(s=>s.date>=addD(today(),-10)).forEach(s=>{const age=ageOf(s.date,s.t);(s.ex||[]).forEach(e=>{const m=musOf(e.name);e.sets.forEach(st=>{const hard=st.rpe&&!st.ra?Math.max(.4,(+st.rpe-4)/4):.9;Object.entries(m).forEach(([k,v])=>add(k,13*v*hard,age))})})});
 acts.filter(a=>a.date>=addD(today(),-7)).forEach(a=>{const m=ACT_MUS[a.type];if(!m)return;const load=(+a.min||0)*(+a.rpe||5)/40;Object.entries(m).forEach(([k,v])=>add(k,load*v*6,ageOf(a.date,a.t)))});
 return MUS.map(([k,label])=>({k,label,pct:Math.max(0,Math.min(100,Math.round(100-f[k])))}))}
const recColor=p=>p>=80?"var(--ok)":p>=50?"var(--gold)":"var(--redt)",recWord=p=>p>=80?"Fresh":p>=50?"Recovering":"Fatigued";
function renderMus(){renderBody();const g=$("#mgrid");if(!g)return;const R=recovery();g.innerHTML=R.map(r=>`<div class="mus" data-k="${r.k}"><div class="mh"><span>${esc(r.label)}</span><b>${r.pct}%</b></div><div class="mb" role="img" aria-label="${esc(r.label)} ${r.pct}% recovered"><i style="width:${r.pct}%;background:${recColor(r.pct)}"></i></div><small>${recWord(r.pct)}</small></div>`).join("")}
function renderMLine(d){const el=$("#mLine");if(!el)return;const need={};d.ex.forEach(e=>Object.entries(musOf(e.name)).forEach(([k,v])=>{if(v>=1)need[k]=1}));const R=recovery().filter(r=>need[r.k]);if(!R.length){el.hidden=true;return}
 const low=R.filter(r=>r.pct<60).sort((a,b)=>a.pct-b.pct);el.hidden=false;el.classList.toggle("warn",!!low.length);
 const lst=R.map(r=>`${r.label.toLowerCase()} ${r.pct}%`).join(", ");el.textContent=low.length?`Heads up: ${low.map(r=>`${r.label.toLowerCase()} ${r.pct}%`).join(", ")} recovered. Keep those sets at RPE 8 or below today.`:Math.min(...R.map(r=>r.pct))<80?`Mostly recovered (${lst}). Train as planned.`:`Today's muscles are fresh (${lst}). Good day to push.`}
const tonOf=s=>(s.ex||[]).reduce((a,e)=>a+lbF(e)*e.sets.reduce((b,st)=>b+(+st.w>0?(+st.w)*(+st.r||0):0),0),0);
function lifetime(){return Math.round(sessions.reduce((a,s)=>a+tonOf(s),0))}
function streak(){let n=0,ws=wkStart(today());const cnt=w=>sessions.filter(s=>s.date>=w&&s.date<addD(w,7)).length;if(cnt(ws)>=3)n++;for(let w=addD(ws,-7);;w=addD(w,-7)){if(cnt(w)>=3)n++;else break;if(n>200)break}return n}
function renderWeekBar(){const el=$("#wbar");if(!el)return;const ws=wkStart(today()),wk=sessions.filter(s=>s.date>=ws).sort((a,b)=>a.date<b.date?-1:1),n=wk.length,st=streak(),life=lifetime();
 const sets=wk.reduce((a,s)=>a+(s.ex||[]).reduce((b,e)=>b+e.sets.length,0),0),smin=acts.filter(a=>a.date>=ws).reduce((a,x)=>a+(+x.min||0),0);
 const cols=["#E5322B","#2F6FDE","#F2C14E","#2FA36B","#E9E9E4","#E5322B"],slots=Math.max(5,Math.min(n,6));
 let pl="";for(let i=0;i<slots;i++){const h=i<4?54:42,w=12,xr=234+i*(w+3),xl=106-(i+1)*(w+3)+3,y=32-h/2,s=wk[i];
  if(s){const tl=`${fmtD(s.date)} · Day ${s.day} ${s.dayName}`;pl+=`<g class="pl${RM?"":" anim"}" data-i="${i}" tabindex="0" role="button" aria-label="Plate ${i+1}: ${esc(tl)}" style="--d:${.15+i*.12}s;--from:${60+i*6}px;color:${cols[i]}"><rect x="${xr}" y="${y}" width="${w}" height="${h}" rx="3" fill="${cols[i]}" stroke="#000" stroke-opacity=".45"/></g><g class="pl${RM?"":" anim"}" data-i="${i}" aria-hidden="true" style="--d:${.15+i*.12}s;--from:${-60-i*6}px;color:${cols[i]}"><rect x="${xl}" y="${y}" width="${w}" height="${h}" rx="3" fill="${cols[i]}" stroke="#000" stroke-opacity=".45"/></g>`}
  else if(i<5)pl+=`<g class="ghostp" aria-hidden="true"><rect x="${xr}" y="${y}" width="${w}" height="${h}" rx="3"/><rect x="${xl}" y="${y}" width="${w}" height="${h}" rx="3"/></g>`}
 const R=[[n,4,"var(--rg1)","lifts"],[sets,60,"var(--rg2)","sets"],[smin,180,"var(--rg3)","sport min"]],rad=[44,33,22];
 const rings=R.map(([v,g,c],k)=>{const r=rad[k],C=2*Math.PI*r,f=Math.min(1,v/g);return`<circle class="tr" cx="54" cy="54" r="${r}" stroke="${c}" stroke-width="9"/><circle class="fg" cx="54" cy="54" r="${r}" stroke="${c}" stroke-width="9" stroke-dasharray="${C}" stroke-dashoffset="${RM?C*(1-f):C}" data-off="${C*(1-f)}" transform="rotate(-90 54 54)"/>`}).join("");
 el.innerHTML=`<div class="bbstage" id="bbStage"><svg viewBox="0 0 340 64" role="group" aria-label="This week's barbell: ${n} plate${n===1?"":"s"} loaded, one per workout. Goal 4 to 5."><rect x="6" y="29" width="328" height="6" rx="3" style="fill:var(--bar)"/><rect x="118" y="28" width="104" height="8" rx="2" style="fill:var(--bar2)"/><path d="M122 28v8M126 28v8M130 28v8M134 28v8M138 28v8M202 28v8M206 28v8M210 28v8M214 28v8M218 28v8" style="stroke:var(--card)" stroke-opacity=".5" stroke-width="1"/><rect x="106" y="19" width="12" height="26" rx="2" style="fill:var(--bar)"/><rect x="222" y="19" width="12" height="26" rx="2" style="fill:var(--bar)"/>${pl}</svg><div class="bbglow"></div></div>
 <div class="wrow"><svg class="rings" viewBox="0 0 108 108" role="img" aria-label="Weekly rings: ${n} of 4 lifts, ${sets} of 60 sets, ${smin} of 180 sport minutes">${rings}</svg>
 <ul class="rleg">${R.map(([v,g,c,l])=>`<li><i style="background:${c}"></i><b data-cu="${v}">${RM?v:0}</b><span>/ ${g} ${l}</span></li>`).join("")}</ul></div>
 <p class="wlife"><b data-cu="${life}">${RM?life.toLocaleString():0}</b> lb lifted all time${st?` · <b>${st}</b>-week streak`:""}</p><div class="tip" id="bbTip" role="status" aria-live="polite"></div>`;
 if(!RM)requestAnimationFrame(()=>requestAnimationFrame(()=>{el.querySelectorAll(".rings .fg").forEach(c=>c.style.strokeDashoffset=c.dataset.off);el.querySelectorAll("[data-cu]").forEach(b=>countUp(b,+b.dataset.cu))}));
 const stage=$("#bbStage"),svg=stage.querySelector("svg"),tip=$("#bbTip");
 if(!RM){stage.addEventListener("pointermove",e=>{const r=stage.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;stage.classList.add("live");svg.style.transform=`rotateY(${x*28}deg) rotateX(${-y*22}deg) translateZ(8px)`});
  stage.addEventListener("pointerleave",()=>{stage.classList.remove("live");svg.style.transform=""})}
 const showP=g=>{const s=wk[+g.dataset.i];if(!s)return;el.querySelectorAll(".pl.on").forEach(x=>x.classList.remove("on"));el.querySelectorAll(`.pl[data-i="${g.dataset.i}"]`).forEach(x=>x.classList.add("on"));
  const prs=(s.ex||[]).filter(e=>isPR(e.name,s)).length,ton=Math.round(tonOf(s)),ns=(s.ex||[]).reduce((a,e)=>a+e.sets.length,0);
  tip.innerHTML=`<b>Day ${esc(s.day)} · ${esc(s.dayName)}</b><small>${esc(fmtD(s.date))}</small>${ns} sets · ${ton.toLocaleString()} lb${prs?` · <strong>${prs} PR${prs>1?"s":""}</strong>`:""}`;
  const gr=g.getBoundingClientRect(),wr=el.getBoundingClientRect();tip.style.left=Math.max(100,Math.min(wr.width-100,gr.left+gr.width/2-wr.left))+"px";tip.style.top=(gr.top-wr.top)+"px";tip.classList.add("on")};
 const hideP=()=>{tip.classList.remove("on");el.querySelectorAll(".pl.on").forEach(x=>x.classList.remove("on"))};
 el.querySelectorAll(".pl").forEach(g=>{g.addEventListener("click",e=>{e.stopPropagation();showP(g)});g.addEventListener("pointerenter",()=>showP(g));g.addEventListener("pointerleave",hideP);g.addEventListener("focus",()=>showP(g));g.addEventListener("blur",hideP);g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();showP(g)}else if(e.key==="Escape")hideP()})});
 svg.querySelectorAll('.pl[aria-hidden="true"]').forEach(g=>g.removeAttribute("tabindex"));if(!window.__plDoc){window.__plDoc=1;document.addEventListener("click",e=>{if(!e.target.closest(".pl")){const t=$("#bbTip");if(t)t.classList.remove("on");document.querySelectorAll(".pl.on").forEach(x=>x.classList.remove("on"))}})}}
function countUp(el,to,ms=900){if(RM||!isFinite(to)){el.textContent=Number(to).toLocaleString();return}const t0=performance.now(),fr=t=>{const k=Math.min(1,(t-t0)/ms),v=Math.round(to*(1-Math.pow(1-k,3)));el.textContent=v.toLocaleString();if(k<1)requestAnimationFrame(fr)};requestAnimationFrame(fr)}
/* body map: front and back, each muscle a button */
const BODY={front:{sil:`<circle cx="100" cy="30" r="19"/><rect x="91" y="46" width="18" height="14" rx="5"/><path d="M60 66Q100 54 140 66L146 92 136 172Q100 186 64 172L54 92Z"/><rect x="34" y="70" width="22" height="70" rx="11" transform="rotate(8 45 105)"/><rect x="144" y="70" width="22" height="70" rx="11" transform="rotate(-8 155 105)"/><rect x="26" y="136" width="18" height="66" rx="9" transform="rotate(6 35 169)"/><rect x="156" y="136" width="18" height="66" rx="9" transform="rotate(-6 165 169)"/><rect x="66" y="172" width="32" height="108" rx="15"/><rect x="102" y="172" width="32" height="108" rx="15"/><rect x="69" y="282" width="26" height="92" rx="12"/><rect x="105" y="282" width="26" height="92" rx="12"/>`,
 m:{fdelt:`<ellipse cx="60" cy="78" rx="12" ry="13"/><ellipse cx="140" cy="78" rx="12" ry="13"/>`,sdelt:`<ellipse cx="47" cy="86" rx="6" ry="12" transform="rotate(12 47 86)"/><ellipse cx="153" cy="86" rx="6" ry="12" transform="rotate(-12 153 86)"/>`,
  chest:`<path d="M99 74L70 76Q63 98 72 112Q88 118 99 110Z"/><path d="M101 74L130 76Q137 98 128 112Q112 118 101 110Z"/>`,biceps:`<ellipse cx="44" cy="114" rx="8" ry="19" transform="rotate(8 44 114)"/><ellipse cx="156" cy="114" rx="8" ry="19" transform="rotate(-8 156 114)"/>`,
  core:`<rect x="86" y="118" width="13" height="14" rx="4"/><rect x="101" y="118" width="13" height="14" rx="4"/><rect x="86" y="134" width="13" height="14" rx="4"/><rect x="101" y="134" width="13" height="14" rx="4"/><rect x="87" y="150" width="12" height="16" rx="4"/><rect x="101" y="150" width="12" height="16" rx="4"/>`,
  legs:`<ellipse cx="82" cy="222" rx="13" ry="42"/><ellipse cx="118" cy="222" rx="13" ry="42"/><ellipse cx="82" cy="318" rx="9" ry="26"/><ellipse cx="118" cy="318" rx="9" ry="26"/>`}},
 back:{sil:null,m:{back:`<path d="M76 66Q100 54 124 66L118 106Q100 116 82 106Z"/>`,rdelt:`<ellipse cx="59" cy="80" rx="12" ry="13"/><ellipse cx="141" cy="80" rx="12" ry="13"/>`,
  lats:`<path d="M80 106Q64 128 76 164Q92 154 97 114Z"/><path d="M120 106Q136 128 124 164Q108 154 103 114Z"/>`,triceps:`<ellipse cx="44" cy="112" rx="8" ry="20" transform="rotate(8 44 112)"/><ellipse cx="156" cy="112" rx="8" ry="20" transform="rotate(-8 156 112)"/>`,
  core:`<rect x="90" y="134" width="20" height="34" rx="7"/>`,legs:`<ellipse cx="83" cy="186" rx="16" ry="14"/><ellipse cx="117" cy="186" rx="16" ry="14"/><ellipse cx="82" cy="236" rx="12" ry="36"/><ellipse cx="118" cy="236" rx="12" ry="36"/><ellipse cx="82" cy="312" rx="10" ry="24"/><ellipse cx="118" cy="312" rx="10" ry="24"/>`}}};
BODY.back.sil=BODY.front.sil;
let bodySide="front",bodyBuilt=false;
function lastHit(k){const s=sessions.find(x=>(x.ex||[]).some(e=>(musOf(e.name)[k]||0)>=1));return s?fmtD(s.date):null}
function renderBody(){const card=$("#bodyCard");if(!card)return;const R=Object.fromEntries(recovery().map(r=>[r.k,r]));
 const face=(side)=>`<div class="bodyface${side==="back"?" bk":""}" aria-hidden="${side!==bodySide}"><svg viewBox="20 6 160 374" role="group" aria-label="${side==="front"?"Front":"Back"} of body, muscles colored by recovery"><g class="sil">${BODY[side].sil}</g>${Object.entries(BODY[side].m).map(([k,d])=>{const r=R[k];if(!r)return"";const c=recColor(r.pct);return`<g class="mz${r.pct<50?" hot":""}" data-k="${k}" tabindex="${side===bodySide?0:-1}" role="button" aria-label="${esc(r.label)}, ${r.pct}% recovered, ${recWord(r.pct).toLowerCase()}" style="--c:${c};fill:${c};fill-opacity:${(.6+.35*(1-r.pct/100)).toFixed(2)}">${d}</g>`}).join("")}</svg></div>`;
 card.innerHTML=face("front")+face("back");card.classList.toggle("back",bodySide==="back");
 const tip=$("#bodyTip"),wrap=$("#bodyWrap");
 const show=g=>{const r=R[g.dataset.k];card.querySelectorAll(".mz.on").forEach(x=>x.classList.remove("on"));g.classList.add("on");const lh=lastHit(r.k);
  tip.innerHTML=`<b>${esc(r.label)} · ${r.pct}%</b><small>${recWord(r.pct)}${lh?` · last trained ${esc(lh)}`:""}</small>${r.pct<50?"Go light or skip it today.":r.pct<80?"Fine for moderate work.":"Ready for hard sets."}`;
  const gr=g.getBoundingClientRect(),wr=wrap.getBoundingClientRect();tip.style.left=Math.max(110,Math.min(wr.width-110,gr.left+gr.width/2-wr.left))+"px";tip.style.top=(gr.top-wr.top+8)+"px";tip.classList.add("on");
  document.querySelectorAll("#mgrid .mus").forEach(m=>m.classList.toggle("on",m.dataset.k===r.k))};
 const hide=()=>{tip.classList.remove("on");card.querySelectorAll(".mz.on").forEach(x=>x.classList.remove("on"))};
 card.querySelectorAll(".mz").forEach(g=>{g.addEventListener("click",e=>{e.stopPropagation();show(g)});g.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")show(g)});g.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse")hide()});g.addEventListener("focus",()=>show(g));g.addEventListener("blur",hide);g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();show(g)}else if(e.key==="Escape")hide()})});
 if(!bodyBuilt){bodyBuilt=true;const setSide=v=>{bodySide=v;$("#bFront").setAttribute("aria-pressed",v==="front");$("#bBack").setAttribute("aria-pressed",v==="back");hide();renderBody()};$("#bFront").addEventListener("click",()=>setSide("front"));$("#bBack").addEventListener("click",()=>setSide("back"));document.addEventListener("click",e=>{if(!e.target.closest(".mz"))hide()})}}
function confetti(big){if(RM)return;const dl=$("#sumDlg"),cv=document.createElement("canvas");cv.className="confetti";cv.setAttribute("aria-hidden","true");(dl&&dl.open?dl:document.body).appendChild(cv);const W=cv.width=innerWidth*devicePixelRatio,H=cv.height=innerHeight*devicePixelRatio,x=cv.getContext&&cv.getContext("2d"),cols=["#E5322B","#2F6FDE","#F2C14E","#2FA36B","#F5F5F7","#5AD8FF"];
 if(!x){cv.remove();return}const P=Array.from({length:big?220:120},()=>({x:W/2+(Math.random()-.5)*W*.2,y:H*.45,vx:(Math.random()-.5)*W*.018,vy:-(Math.random()*H*.022+H*.008),w:(6+Math.random()*8)*devicePixelRatio,h:(4+Math.random()*5)*devicePixelRatio,r:Math.random()*6,vr:(Math.random()-.5)*.3,c:cols[Math.random()*cols.length|0]}));
 const t0=performance.now(),fr=t=>{const k=(t-t0)/1000;x.clearRect(0,0,W,H);P.forEach(p=>{p.vy+=H*.0006;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.globalAlpha=Math.max(0,1-k/2.4);x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h);x.restore()});if(k<2.4)requestAnimationFrame(fr);else cv.remove()};requestAnimationFrame(fr)}
function openSummary(s){const dl=$("#sumDlg");const prs=(s.ex||[]).filter(e=>isPR(e.name,s));const sets=(s.ex||[]).reduce((a,e)=>a+e.sets.length,0),reps=(s.ex||[]).reduce((a,e)=>a+e.sets.reduce((b,st)=>b+(+st.r||0),0),0),ton=Math.round(tonOf(s));
 $("#sumTitle").textContent=`Day ${s.day} · ${s.dayName}`;
 const cells=[[s.dur?`${s.dur} min`:"–","time"],[ton.toLocaleString(),"lb moved"],[sets,"sets"],[reps,"reps"]];
 $("#sumGrid").innerHTML=cells.map(([v,l])=>`<div><b>${esc(v)}</b><small>${esc(l)}</small></div>`).join("");if(!RM)$("#sumGrid").querySelectorAll("b").forEach((b,k)=>{if(k)countUp(b,+String(b.textContent).replace(/,/g,""),1100)});
 $("#sumPRs").innerHTML=prs.length?`<h3 style="margin:14px 0 0">New PRs</h3><ul>${prs.map(e=>{const b=e.sets.slice().sort((x,y)=>(+y.w>0?e1(y):+y.r)-(+x.w>0?e1(x):+x.r))[0];return`<li><b>${esc(e.name)}</b> ${esc(fmtR(b))}</li>`}).join("")}</ul>`:"";
 const hit={};(s.ex||[]).forEach(e=>Object.entries(musOf(e.name)).forEach(([k,v])=>{if(v>=1)hit[k]=1}));const names=MUS.filter(([k])=>hit[k]).map(([,l])=>l.toLowerCase());
 const wlx=(s.ex||[]).filter(e=>isOly(e.name)).map(e=>{const t=e.sets.reduce((a,x)=>a+(+x.r||0),0),m=e.sets.reduce((a,x)=>a+madeOf(x),0);return t?`${e.name} ${m}/${t} made`:""}).filter(Boolean);
 $("#sumMus").textContent=(wlx.length?wlx.join(" · ")+". ":"")+(names.length?`Worked: ${names.join(", ")}. Give them a day or two before hammering them again.`:"");
 const life=lifetime(),miles=[10000,25000,50000,100000,250000,500000,1000000],next=miles.find(m=>m>life),st=streak();
 $("#sumLife").textContent=`${life.toLocaleString()} lb lifted all time${next?`, ${(next-life).toLocaleString()} to the ${next>=1e6?"million-pound club":next.toLocaleString()+" lb mark"}`:". Million-pound club."}${st?` · ${st}-week streak`:""}.`;
 if(dl&&dl.showModal){dl.showModal();$("#sumCal").focus();confetti(prs.length>0)}else show("hist")}
$("#sumCal").addEventListener("click",()=>{const dl=$("#sumDlg");if(dl.close)dl.close();show("hist");const first=$("#histList details");if(first)first.open=true});
$("#sumCoach").addEventListener("click",()=>{const dl=$("#sumDlg");if(dl.close)dl.close();show("coach");const x=$("#askIn");if(x&&!x.disabled){x.value="How did today's workout go, and what should I change next time?";x.focus()}});

/* ---------- photos and videos on each exercise ---------- */
let mediaBk;const mediaUrls=new Map();
async function mediaBackend(){if(window.LIFTLOG_MEDIA)return window.LIFTLOG_MEDIA;if(mediaBk!==undefined)return mediaBk;mediaBk=null;
 try{if(window.claude&&claude.use&&!claude.__shim){const a=await claude.use("assets");if(a)mediaBk={kind:"assets",limit:32*1024*1024,upload:async f=>{const r=await a.upload(f);return{ref:"as:"+r.id,type:r.contentType||f.type}},url:async ref=>ref.startsWith("as:")?"/_blob/"+encodeURIComponent(ref.slice(3)):null}}}catch(e){mediaBk=null}return mediaBk}
async function mediaUrl(ref){if(mediaUrls.has(ref))return mediaUrls.get(ref);const b=await mediaBackend();const u=b?await b.url(ref).catch(()=>null):null;if(u&&!/^(https:\/\/|\/_blob\/)/.test(u))return null;if(u&&b.kind==="assets")mediaUrls.set(ref,u);return u}
const mSetTxt=s=>!s?"":String(s.r??"").trim()===""&&!s.d&&!s.res?"not logged yet":fmtSet(s);
const mSetLabel=(m,sets)=>m&&m.set!=null&&sets&&sets[m.set]?`Set ${m.set+1} · ${mSetTxt(sets[m.set])}`:"Whole exercise";
function mediaHtml(list,label,sets,when){return(list&&list.length)?`<div class="mthumbs">${list.map(m=>{const v=(m.type||"").startsWith("video"),cap=mSetLabel(m,sets);return`<button type="button" class="mref${v?" v":""}" data-ref="${esc(m.ref)}" data-type="${esc(m.type||"")}" data-label="${esc(label)} ${v?"video":"photo"}, ${esc(cap)}" aria-label="Open ${v?"video":"photo"}: ${esc(label)}${when?`, ${esc(fmtD(when))}`:""}, ${esc(cap)}${m.note?", has technique notes":""}"><span class="mcap">${esc(cap)}${m.note?" · 📝 notes":""}</span></button>`}).join("")}</div>`:""}
const mDefSet=e=>{let j=-1;(e.sets||[]).forEach((s,k)=>{if(s.d||String(s.r??"").trim()!==""||s.res)j=k});return j>=0?j:(e.sets&&e.sets.length?0:null)};
function mediaPanelHtml(e,i){if(!mediaOpen[i])return"";const sel=mediaSetSel[i]!==undefined?mediaSetSel[i]:mDefSet(e),opts=[["","Whole exercise"],...(e.sets||[]).map((st,j)=>[String(j),`Set ${j+1}${mSetTxt(st)==="not logged yet"?"":" · "+mSetTxt(st)}`])];
return`<div class="mpanel"><fieldset><legend>Link the clip to</legend><div class="mchips">${opts.map(([v,l])=>`<label><input type="radio" name="mset${i}" value="${v}" data-mset="${i}"${String(sel??"")===v?" checked":""}> ${esc(l)}</label>`).join("")}</div></fieldset><button class="main" data-e="${i}" data-a="mpick">📷 Add photo or video</button><p class="hint">Tap a clip to slow it down, step frame by frame, compare it side by side, or write technique notes.</p></div>`}
function hydrateMedia(root){(root||document).querySelectorAll(".mref:not([data-done])").forEach(async el=>{el.dataset.done="1";const u=await mediaUrl(el.dataset.ref);if(!u){el.insertAdjacentHTML("afterbegin",'<span class="moff">Media unavailable here</span>');el.classList.add("off");el.disabled=true;return}
 const isV=(el.dataset.type||"").startsWith("video");const m=document.createElement(isV?"video":"img");m.src=u;if(isV){m.muted=true;m.preload="metadata";m.playsInline=true;m.setAttribute("aria-hidden","true");m.tabIndex=-1}else{m.alt="";m.loading="lazy";m.decoding="async"}el.prepend(m);if(isV)el.insertAdjacentHTML("beforeend",'<span class="mplay" aria-hidden="true">▶</span>')})}
let mediaFor=null;
/* resolves true once the browser can read the clip's first frame info, false on a decode error or after 6 s */
function canPlayFile(f){return new Promise(res=>{const v=document.createElement("video"),u=URL.createObjectURL(f);let done=false;const fin=ok=>{if(done)return;done=true;clearTimeout(t);v.removeAttribute("src");v.load();URL.revokeObjectURL(u);res(ok)};const t=setTimeout(()=>fin(true),6000);v.muted=true;v.preload="metadata";v.onloadedmetadata=()=>fin(v.videoWidth>0||v.duration>0);v.onerror=()=>fin(false);v.src=u})}
async function pickMedia(i){const b=await mediaBackend();if(!b){say(window.LIFTLOG_ACCOUNT?"Sign in (Help › Account) to add photos and videos.":"Photos and videos need the Claude app or an account.");return}mediaFor=i;$("#mediaIn").click()}
$("#mediaIn").addEventListener("change",async e=>{const files=[...e.target.files];e.target.value="";const i=mediaFor;if(i==null||!files.length)return;const b=await mediaBackend();if(!b)return;const d=draftFor(day),ex=d.ex[i];if(!ex)return;const sel=mediaSetSel[i]!==undefined?mediaSetSel[i]:mDefSet(ex);
 for(const f of files){if(!/^(image|video)\//.test(f.type)){say(`${f.name} isn't a photo or video.`);continue}if(f.size>b.limit){say(`${f.name} is over ${Math.round(b.limit/1048576)} MB. Trim it or record a shorter clip.`);continue}
  if((ex.media||[]).length>=12){say(`${ex.name} already has 12 photos and videos. Delete one first.`);break}
  const playable=!f.type.startsWith("video")||await canPlayFile(f),warn=playable?"":` Heads up: this browser couldn't play it, so it may be HEVC. If it won't play here, set Settings › Camera › Formats to Most Compatible on your iPhone and film it again.`;
  say(`Uploading ${f.name}…`);try{const r=await b.upload(f);ex.media=[...(ex.media||[]),{ref:r.ref,type:r.type||f.type,...(sel!=null&&ex.sets[sel]?{set:sel}:{})}];ex.saved=false;use(d);saveDrafts();renderLog();say(`${f.type.startsWith("video")?"Video":"Photo"} added to ${ex.name}${sel!=null&&ex.sets[sel]?`, set ${sel+1}`:""}. Tap Save to keep it with this workout.${warn}`)}catch(err){say(`Couldn't upload ${f.name}. ${err&&err.message?err.message:"Try again."}`)}}});
/* ---------- clip viewer: slow motion, frame steps, side-by-side compare, technique notes ---------- */
let mv=null,mvNoteT;
const isVid=it=>((it&&it.m.type)||"").startsWith("video");
function mediaItems(){const out=[],seen=new Set(),d=drafts[day];
 if(d)(d.ex||[]).forEach((e,i)=>(e.media||[]).forEach(m=>{seen.add(m.ref);out.push({m,ex:e.name,sets:e.sets,date:wd,src:"d",i})}));
 sessions.forEach(s=>(s.ex||[]).forEach((e,x)=>(e.media||[]).forEach(m=>{if(seen.has(m.ref))return;seen.add(m.ref);out.push({m,ex:e.name,sets:e.sets,date:s.date,src:"s",sid:s.id,x})})));return out}
/* apply fn to every copy of a clip (draft and saved session); fn returns false to remove it */
async function editMedia(ref,fn){let dc=false;const ch=[];
 Object.values(drafts).forEach(d=>(d&&d.ex||[]).forEach(e=>{if(!(e.media||[]).some(m=>m.ref===ref))return;e.media=e.media.filter(m=>m.ref!==ref||fn(m,e,"d")!==false);dc=true}));
 sessions.forEach(s=>{let c=false;(s.ex||[]).forEach(e=>{if(!(e.media||[]).some(m=>m.ref===ref))return;e.media=e.media.filter(m=>m.ref!==ref||fn(m,e,"s")!==false);if(!e.media.length)delete e.media;c=true});if(c)ch.push(s)});
 if(dc)saveDrafts();for(const s of ch)await putSession(JSON.parse(JSON.stringify(s)))}
const fmtT=t=>`${Math.floor((t||0)/60)}:${((t||0)%60).toFixed(1).padStart(4,"0")}`;
const mvVids=()=>[0,1].map(k=>$(`#mvIn [data-pane="${k}"] video`));
/* frame length from the frames the browser actually shows (needs slow playback to see every frame); 1/30 s until known */
function trackFrames(v){if(!v.requestVideoFrameCallback)return;let lt=null,lp=null;const cb=(now,md)=>{if(!v.isConnected)return;if(lt!=null&&!v.paused&&md.presentedFrames-lp===1){const d=md.mediaTime-lt;if(d>.002&&d<.1)v._fd=Math.min(v._fd||1,d)}lt=md.mediaTime;lp=md.presentedFrames;v.requestVideoFrameCallback(cb)};v.requestVideoFrameCallback(cb)}
const frameOf=v=>v&&v._fd?v._fd:1/30;
let mvSync=null;
function mvStopSync(){clearInterval(mvSync);mvSync=null}
/* compare mode: the left clip leads; nudge the right one if it drifts more than 0.1 s from the same time after its start mark */
function mvStartSync(){mvStopSync();if(!mv||!mv.b)return;mvSync=setInterval(()=>{const[a,b]=mvVids();if(!mv||!a||!b||a.paused||b.paused){if(!a||!b||(a.paused&&b.paused))mvStopSync();return}const want=mv.marks[1]+(a.currentTime-mv.marks[0]);if(Math.abs(b.currentTime-want)>.1&&want<(b.duration||Infinity))b.currentTime=want},400)}
function mvReady(){const vs=mvVids().filter(Boolean),ok=vs.length&&vs.every(v=>v.readyState>=1);document.querySelectorAll('#mvIn [data-mv="play"],#mvIn [data-mv="step"],#mvIn [data-mv="restart"]').forEach(x=>{x.disabled=!ok})}
function mvPane(it,k){return`<figure class="mvpane"><div class="mvmedia" data-pane="${k}"></div><figcaption class="mvcap"><b>${esc(it.ex)}</b> · ${esc(fmtD(it.date))} · ${esc(mSetLabel(it.m,it.sets))}${k===1&&it.m.note?`<br>Notes: ${esc(it.m.note)}`:""}</figcaption>${isVid(it)?`<div class="mvrow"><button class="ghost" data-mv="mark" data-k="${k}">Set start here</button><span class="hint" id="mvMark${k}">Start ${fmtT(mv.marks[k])}</span></div>`:""}</figure>`}
function renderMV(){const el=$("#mvIn"),a=mv.a,b=mv.b,v=isVid(a);
 const all=mediaItems().filter(x=>isVid(x)&&x.m.ref!==a.m.ref),same=all.filter(x=>x.ex===a.ex),other=all.filter(x=>x.ex!==a.ex),opt=x=>`<option value="${esc(x.m.ref)}"${b&&b.m.ref===x.m.ref?" selected":""}>${esc(fmtD(x.date))} · ${esc(x.ex)} · ${esc(mSetLabel(x.m,x.sets))}</option>`;
 el.innerHTML=`<div class="pdh"><h2 id="mvTitle">${esc(a.ex)}${b?" · compare":""}</h2><button class="iconb" data-mv="close" aria-label="Close viewer">✕</button></div>
<div class="mvstage${b?" two":""}">${mvPane(a,0)}${b?mvPane(b,1):""}</div>
${v?`<div class="mvrow" role="group" aria-label="Playback"><button class="main" data-mv="play" id="mvPlay" disabled>▶ Play${b?" both":""}</button><span class="spd" role="group" aria-label="Speed">${[.25,.5,1].map(r=>`<button class="ghost" data-mv="rate" data-r="${r}" aria-pressed="${mv.rate===r}">${r}×</button>`).join("")}</span><button class="ghost" data-mv="step" data-d="-1" aria-label="Back one frame" disabled>◀ Frame</button><button class="ghost" data-mv="step" data-d="1" aria-label="Forward one frame" disabled>Frame ▶</button><button class="ghost" data-mv="restart" disabled>⟲ Back to start</button></div>
<div class="mvrow">${all.length?`<label class="pfl">Compare with <select id="mvCmp"><option value="">Nothing (single view)</option>${same.length?`<optgroup label="${esc(a.ex)}">${same.map(opt).join("")}</optgroup>`:""}${other.length?`<optgroup label="Other lifts">${other.map(opt).join("")}</optgroup>`:""}</select></label>${b?'<button class="ghost" data-mv="swap">⇄ Switch sides</button>':""}`:'<p class="hint">Film another set to compare two lifts side by side.</p>'}</div>`:""}
<div class="mvmeta"><label class="pfl">${b?"Left clip is linked to":"Linked to"} <select id="mvSet"><option value="">Whole exercise</option>${(a.sets||[]).map((st,j)=>`<option value="${j}"${a.m.set===j?" selected":""}>Set ${j+1} · ${esc(mSetTxt(st))}</option>`).join("")}</select></label>
<label class="pfl">${b?"Technique notes (left clip)":"Technique notes"} <textarea id="mvNote" maxlength="500" placeholder="e.g. bar drifted forward off the floor, elbows bent early">${esc(a.m.note||"")}</textarea></label>
<p class="hint" id="mvMsg" role="status" aria-live="polite"></p><button class="ghost dang" data-mv="del">${mv.del?"Tap again to delete it":"Delete clip"}</button></div>`;
 [a,b].forEach(async(it,k)=>{if(!it)return;const box=$(`#mvIn [data-pane="${k}"]`),u=await mediaUrl(it.m.ref);if(!box||!mv)return;if(!u){box.innerHTML='<p class="moff">This clip isn\'t available here.</p>';return}
  const m=document.createElement(isVid(it)?"video":"img");m.src=u;if(isVid(it)){m.controls=true;m.playsInline=true;m.preload="auto";m.muted=true;m.setAttribute("aria-label",`${it.ex}, ${mSetLabel(it.m,it.sets)}`);m.addEventListener("loadedmetadata",()=>{m.playbackRate=mv?mv.rate:1;if(mv&&mv.marks[k])m.currentTime=mv.marks[k];mvReady()});["play","pause","ended"].forEach(ev=>m.addEventListener(ev,mvPlayLabel));trackFrames(m);
   m.addEventListener("ended",()=>{if(mv&&mv.b)mvVids().forEach(v=>v&&v.pause())});
   m.addEventListener("waiting",()=>{if(!mv||!mv.b)return;const o=mvVids()[1-k];if(o&&!o.paused){o.pause();m._held=o;$("#mvMsg").textContent="Buffering…"}});
   m.addEventListener("playing",()=>{if(m._held){const o=m._held;m._held=null;o.play().catch(()=>{});$("#mvMsg").textContent=""}});
   m.addEventListener("error",async()=>{if(m._retried||!mv)return;m._retried=1;const t=m.currentTime,b=await mediaBackend(),u2=b?await b.url(it.m.ref,true).catch(()=>null):null;if(u2&&mv){m.src=u2;m.currentTime=t}else{$("#mvMsg").textContent="This clip stopped loading. Close and reopen it."}})}else m.alt=`${it.ex}, ${mSetLabel(it.m,it.sets)}`;box.append(m)})}
function mvPlayLabel(){const b=$("#mvPlay");if(!b)return;const on=mvVids().some(v=>v&&!v.paused&&!v.ended);b.textContent=(on?"❚❚ Pause":"▶ Play")+(mv&&mv.b?" both":"")}
function openMV(ref){const it=mediaItems().find(x=>x.m.ref===ref);if(!it)return;let r=1;try{r=+localStorage.getItem("liftlog.mvRate")||1}catch(e){}mv={a:it,b:null,rate:[.25,.5,1].includes(r)?r:1,marks:[0,0],del:false,from:ref};renderMV();const dl=$("#mvDlg");if(!dl.open){if(dl.showModal)dl.showModal();else dl.setAttribute("open","")}const f=$('#mvIn [data-mv="close"]');if(f)f.focus()}
document.addEventListener("click",e=>{const t=e.target.closest(".mref");if(t&&!t.disabled&&!t.classList.contains("off"))openMV(t.dataset.ref)});
$("#mvDlg").addEventListener("click",async e=>{if(e.target===e.currentTarget){e.currentTarget.close();return}const b=e.target.closest("[data-mv]");if(!b||!mv)return;const a=b.dataset.mv,vs=mvVids().filter(Boolean);
 if(a!=="del"&&mv.del){mv.del=false;const x=$('#mvIn [data-mv="del"]');if(x)x.textContent="Delete clip"}
 if(a==="close"){$("#mvDlg").close();return}
 if(a==="play"){const on=vs.some(v=>!v.paused&&!v.ended);if(on){vs.forEach(v=>v.pause());mvStopSync()}else{const ended=vs.some(v=>v.ended);vs.forEach((v,k)=>{if(ended)v.currentTime=mv.marks[k]||0;v.playbackRate=mv.rate;v.play().catch(()=>{})});mvStartSync()}setTimeout(mvPlayLabel,50);return}
 if(a==="rate"){mv.rate=+b.dataset.r;try{localStorage.setItem("liftlog.mvRate",String(mv.rate))}catch(_){}vs.forEach(v=>{v.playbackRate=mv.rate});document.querySelectorAll('#mvIn [data-mv="rate"]').forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.r===mv.rate)));return}
 if(a==="step"){mvStopSync();vs.forEach(v=>{v.pause();v.currentTime=Math.max(0,Math.min(isFinite(v.duration)?v.duration:v.currentTime+1,v.currentTime+(+b.dataset.d)*frameOf(v)))});mvPlayLabel();return}
 if(a==="restart"){mvStopSync();vs.forEach((v,k)=>{v.pause();v.currentTime=mv.marks[k]||0});mvPlayLabel();return}
 if(a==="mark"){const k=+b.dataset.k,v=mvVids()[k];if(!v)return;mv.marks[k]=v.currentTime;const l=$("#mvMark"+k);if(l)l.textContent=`Start ${fmtT(v.currentTime)}`;$("#mvMsg").textContent=`${k?"Right":mv.b?"Left":"This"} clip will restart from ${fmtT(v.currentTime)}.`;return}
 if(a==="swap"){mvStopSync();[mv.a,mv.b]=[mv.b,mv.a];mv.marks=[mv.marks[1],mv.marks[0]];renderMV();const f=$('#mvIn [data-mv="swap"]');if(f)f.focus();return}
 if(a==="del"){if(!mv.del){mv.del=true;b.textContent="Tap again to delete it";return}const ref=mv.a.m.ref;mv.gone=ref;$("#mvDlg").close();await editMedia(ref,()=>false);renderLog();renderHist();
  const still=mediaItems().some(x=>x.m.ref===ref)||Object.values(drafts).some(d=>(d&&d.ex||[]).some(e=>(e.media||[]).some(m=>m.ref===ref))),bk=await mediaBackend();let gone=false;
  if(!still&&bk&&bk.remove){try{gone=await bk.remove(ref)}catch(_){gone=false}}say(gone?"Deleted the clip.":"Removed the clip from this workout.");return}});
$("#mvDlg").addEventListener("change",async e=>{if(!mv)return;const t=e.target;
 if(t.id==="mvCmp"){mvStopSync();mv.b=t.value?mediaItems().find(x=>x.m.ref===t.value)||null:null;mv.marks[1]=0;mvVids().forEach(v=>v&&v.pause());renderMV();const f=$("#mvCmp");if(f)f.focus();return}
 if(t.id==="mvSet"){const a=mv.a,v=t.value===""?null:+t.value;let ns=v;if(a.src==="d"){const de=(drafts[day]&&drafts[day].ex||[])[a.i];ns=v==null||!de?null:keepIdx(de).indexOf(v);if(ns<0)ns=null}
  await editMedia(a.m.ref,(m,ex,k)=>{const x=k==="d"?v:ns;if(x==null)delete m.set;else m.set=x});if(v==null)delete a.m.set;else a.m.set=v;$("#mvMsg").textContent=`Linked to ${mSetLabel(a.m,a.sets).toLowerCase()}.`;const c=$('#mvIn [data-pane="0"]');if(c&&c.nextElementSibling)c.nextElementSibling.innerHTML=`<b>${esc(a.ex)}</b> · ${esc(fmtD(a.date))} · ${esc(mSetLabel(a.m,a.sets))}`}});
$("#mvDlg").addEventListener("input",e=>{if(!mv||e.target.id!=="mvNote")return;const val=e.target.value.slice(0,500),ref=mv.a.m.ref;mv.a.m.note=val;$("#mvMsg").textContent="Saving…";clearTimeout(mvNoteT);mvNoteT=setTimeout(async()=>{await editMedia(ref,m=>{if(val.trim())m.note=val;else delete m.note});const x=$("#mvMsg");if(x&&mv&&mv.a.m.ref===ref)x.textContent="Notes saved."},500)});
$("#mvDlg").addEventListener("close",async()=>{mvStopSync();mvVids().forEach(v=>{if(v){v.pause();v.removeAttribute("src");v.load()}});clearTimeout(mvNoteT);const n=$("#mvNote");if(mv&&n&&mv.gone!==mv.a.m.ref){const val=n.value.slice(0,500),ref=mv.a.m.ref;await editMedia(ref,m=>{if(val.trim())m.note=val;else delete m.note})}const from=mv&&mv.from;mv=null;$("#mvIn").innerHTML="";renderLog();if(!$("#hist").hidden)renderHist();if(from){const b=document.querySelector(`.mref[data-ref="${CSS&&CSS.escape?CSS.escape(from):from}"]`);if(b)b.focus()}});
/* ---------- account and backups ---------- */
function renderAcct(){const el=$("#acctBox");if(!el)return;const A=window.LIFTLOG_ACCOUNT,u=A&&A.user;let h="";
 if(window.claude&&claude.use&&!claude.__shim)h=`<p>You're using Lift log inside Claude. Everything saves to your Claude account.</p>`;
 else if(A&&u)h=`<p>Signed in as <b>${esc(u.email||(u.user_metadata&&u.user_metadata.full_name)||"you")}</b>. Workouts, photos and videos save to your account.</p><button class="ghost" id="acctOut">Sign out</button>`;
 else if(A)h=`<p>Not signed in. Workouts save in this browser only.</p><button class="main" id="acctIn" style="margin:6px 0 0">Sign in with Google or email</button>`;
 else h=`<p>Workouts save in this browser only.</p>`;el.innerHTML=h;
 const o=$("#acctOut");if(o)o.onclick=()=>A.signOut();const n=$("#acctIn");if(n)n.onclick=()=>A.signIn()}
function backupData(){const items=[];sessions.forEach(v=>items.push({k:"s",v}));bw.forEach(v=>items.push({k:"b",v}));acts.forEach(v=>items.push({k:"a",v}));food.forEach(v=>items.push({k:"f",v}));maxes.forEach(v=>items.push({k:"m",v}));progs.forEach(v=>items.push({k:"p",v}));if(activeProg!=="default")items.push({k:"p",v:{id:"_active",prog:activeProg}});plans.forEach(v=>items.push({k:"w",v}));
 if(goals)items.push({k:"c",v:{id:"goals",text:goals}});if(coachR)items.push({k:"c",v:coachR});if(BWG)items.push({k:"c",v:{id:"settings",bwLo:BWG[0],bwHi:BWG[1]}});return{app:"liftlog",version:1,exported:today(),items}}
$("#expBtn").addEventListener("click",async()=>{const data=JSON.stringify(backupData(),null,1),filename=`liftlog-backup-${today()}.json`;let ok=false;
 try{if(window.claude&&claude.use&&!claude.__shim){const dl=await claude.use("downloads");if(dl){await dl.save({filename,data});ok=true}}}catch(e){}
 if(!ok){try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));a.download=filename;document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);ok=true}catch(e){}}
 say(ok?`Backup saved as ${filename}.`:"Couldn't save the backup here.")});
let pendingImport=null;
$("#impIn").addEventListener("change",async e=>{const f=e.target.files[0];e.target.value="";if(!f)return;let b=null;try{b=JSON.parse(await f.text())}catch(err){}
 if(!b||b.app!=="liftlog"||!Array.isArray(b.items)){$("#impState").textContent="That isn't a Lift log backup file.";return}
 const ok=b.items.filter(x=>x&&PATH[x.k]&&x.v&&typeof x.v==="object"&&(x.k!=="s"||x.v.id&&x.v.date)&&(x.k!=="b"&&x.k!=="f"||x.v.date)&&(x.k!=="a"||x.v.id)&&(x.k!=="m"&&x.k!=="c"&&x.k!=="p"&&x.k!=="w"||x.v.id));
 const n=k=>ok.filter(x=>x.k===k).length;pendingImport=ok;
 $("#impState").innerHTML=`<span>Found ${n("s")} workouts, ${n("b")} weigh-ins, ${n("a")} activities, ${n("f")} food days, ${n("m")} maxes and ${n("c")} coach items. Items with the same ID are replaced.</span> <button class="danger solid" id="impYes">Import</button> <button class="ghost" id="impNo">Cancel</button>`;$("#impYes").focus()});
$("#impState").addEventListener("click",async e=>{if(e.target.id==="impNo"){pendingImport=null;$("#impState").textContent="Import cancelled.";return}
 if(e.target.id!=="impYes"||!pendingImport)return;const list=pendingImport;pendingImport=null;let done=0,bad=0;$("#impState").textContent=`Importing 0 of ${list.length}…`;
 for(const{k,v}of list){try{await enqueue(()=>putK(k,v));done++}catch(err){bad++}
  if(k==="s")sessions=[v,...sessions.filter(x=>x.id!==v.id)].sort(byDate);else if(k==="b")bw=[...bw.filter(x=>x.date!==v.date),v];else if(k==="a")acts=[v,...acts.filter(x=>x.id!==v.id)].sort(byDate);else if(k==="f")food=[...food.filter(x=>x.date!==v.date),v].sort((a,c)=>a.date<c.date?-1:1);else if(k==="m")maxes=[...maxes.filter(x=>x.id!==v.id),v];else if(k==="p"){if(v.id==="_active")activeProg=v.prog||"default";else progs=[...progs.filter(x=>x.id!==v.id),v]}else if(k==="w"){plans=[...plans.filter(x=>x.id!==v.id),v]}else if(k==="c"){if(v.id==="goals")goals=v.text;if(v.id==="latest")coachR=v;if(v.id==="settings")BWG=[+v.bwLo,+v.bwHi]}
  if(done%5===0)$("#impState").textContent=`Importing ${done} of ${list.length}…`}
 $("#impState").textContent=`Imported ${done} item${done===1?"":"s"}${bad?`, ${bad} failed`:""}.`;applyProgram(true);if(!touched)day=startDay();renderAll()});
$("#gSave").addEventListener("click",()=>{const lo=Number($("#gLo").value),hi=Number($("#gHi").value);if(!(lo>60&&hi>=lo&&hi<400)){say("Enter a goal range in pounds, low then high, like 145 and 150.");return}BWG=[lo,hi];renderProg();renderCoach();enqueue(async()=>{try{await putK("c",{id:"settings",bwLo:lo,bwHi:hi});say(`Goal set: ${lo}–${hi} lb.`)}catch(e){say("Couldn't save your goal. Try again.")}})});
addEventListener("liftlog-auth",()=>{ai.refresh();syncAI();renderAcct();mediaBk=undefined;renderLog()});

const ai=new ClaudeClient();

/* ---------- Coach: status, activity, food, AI ---------- */
const ACTS=["Basketball","Sprints / track","Wrestling","Boxing","Weightlifting","Powerlifting / SBD","Conditioning","Walk / hike","Rehab / mobility","Other"];
const ACOL={"Basketball":"#d8352a","Sprints / track":"#2456c9","Wrestling":"#7a3fb8","Boxing":"#c27c0e","Weightlifting":"#1d7a46","Powerlifting / SBD":"#0f766e","Conditioning":"#be185d","Walk / hike":"#64748b","Rehab / mobility":"#0891b2","Other":"#94a3b8","Lifting (Log tab)":"#16171a"};
const DEF_GOALS=typeof window.LIFTLOG_DEFAULT_GOALS==="string"?window.LIFTLOG_DEFAULT_GOALS:"Home upper-body program (PowerBlocks up to 50 lb, flat bench, pull-up bar, two stools for dips) 4–5 days a week while a moderate right ankle sprain heals (sprained Dec 8, in a walking boot, no leg drive on bench). Goals: get bigger and stronger up top, lean down to 145–150 lb without losing strength. Bigger picture: sports-first training (basketball first, plus track, wrestling and boxing) with 2–4 lifting sessions a week, weightlifting and powerlifting blocks for brute strength, and an 8–10 week prep before weightlifting meets (University and U25 Nationals).";
let acts=[],food=[],coachR=null,goals=null,chat=[],askCtl=null,BWG=window.LIFTLOG_BW_GOAL===undefined?[145,150]:window.LIFTLOG_BW_GOAL;
const PATH={m:v=>"lists/maxes/"+v.id,s:v=>v.id,b:v=>"lists/bw/b"+v.date,a:v=>"lists/act/"+v.id,f:v=>"lists/food/f"+v.date,c:v=>"lists/coach/"+v.id,p:v=>"lists/programs/"+v.id,w:v=>"lists/plan/"+v.id};
const docOf=(k,v)=>db.doc("data/users/"+uid+"/"+PATH[k](v));
async function putK(k,v){if(mode==="db")await docOf(k,v).set(v);else{pending=pending.filter(p=>!(p[0]===k&&PATH[k](p[1])===PATH[k](v)));pending.push([k,v]);saveLocal()}}
async function dropK(k,v){if(mode==="db")await docOf(k,v).delete();else{pending=pending.filter(p=>!(p[0]===k&&PATH[k](p[1])===PATH[k](v)));saveLocal()}}
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const sLoad=s=>(Number(s.dur)||60)*(Number(s.srpe)||7);
const rsOf=s=>{const v=READY.map(([k])=>Number((s.ready||{})[k])).filter(Boolean);return v.length?avg(v):null};
const r1=x=>Math.round(x*10)/10;

function cstats(){const t=today(),d7=addD(t,-6),d28=addD(t,-27),ws=wkStart(t),inR=(x,a,b)=>x.date>=a&&x.date<=b;
const loadOf=(a,b)=>sessions.filter(s=>inR(s,a,b)).reduce((n,s)=>n+sLoad(s),0)+acts.filter(x=>inR(x,a,b)).reduce((n,x)=>n+(+x.min||0)*(+x.rpe||5),0);
const acute=loadOf(d7,t),chronic=loadOf(d28,t)/4;
const first=[...sessions.map(s=>s.date),...acts.map(a=>a.date)].sort()[0],span=first?Math.round((pd(t)-pd(first))/864e5)+1:0;
const acwr=chronic>0&&span>=21?acute/chronic:null;
const r7=avg(sessions.filter(s=>s.date>=d7).map(rsOf).filter(x=>x!=null)),rPrev=avg(sessions.filter(s=>s.date<d7&&s.date>=addD(t,-20)).map(rsOf).filter(x=>x!=null));
const B=bw.slice().sort((p,q)=>p.date<q.date?-1:1);const pts=B.filter(b=>b.date>=d28).map(b=>({x:(pd(b.date)-pd(t))/864e5,y:+b.lb}));let rate=null;
if(pts.length>=3&&pts[pts.length-1].x-pts[0].x>=6){const mx=avg(pts.map(p=>p.x)),my=avg(pts.map(p=>p.y));let n=0,dd=0;pts.forEach(p=>{n+=(p.x-mx)*(p.y-my);dd+=(p.x-mx)**2});if(dd)rate=n/dd*7}
const bwLast=B.length?+B[B.length-1].lb:null,b7=B.filter(b=>b.date>=d7).map(b=>+b.lb),bwNow=b7.length?avg(b7):bwLast;
const f7=food.filter(f=>f.date>=d7),kcal=avg(f7.map(f=>+f.kcal).filter(x=>x>0)),prot=avg(f7.map(f=>+f.p).filter(x=>x>0));
const str=exNames().filter(n=>!isWL(n)&&histOf(n).some(h=>!isBW(h.sets))).slice(0,6).map(n=>{const h=histOf(n);const bi=(a,b)=>{let m=0;h.filter(x=>x.date>=a&&x.date<=b).forEach(x=>x.sets.forEach(s=>{if(+s.w>0)m=Math.max(m,setE1(s,x.s.boot!==false,n,8))}));return m};
const now=bi(addD(t,-13),t),before=bi(addD(t,-41),addD(t,-14));return{n,now:Math.round(now),before:Math.round(before),pct:now&&before?(now/before-1)*100:null}});
const mins={};sessions.filter(s=>s.date>=ws).forEach(s=>{mins["Lifting (Log tab)"]=(mins["Lifting (Log tab)"]||0)+(Number(s.dur)||60)});acts.filter(a=>a.date>=ws).forEach(a=>{const k=ACOL[a.type]?a.type:"Other";mins[k]=(mins[k]||0)+(+a.min||0)});
return{t,liftW:sessions.filter(s=>s.date>=ws).length,lift7:sessions.filter(s=>s.date>=d7).length,actW:acts.filter(a=>a.date>=ws).length,acute:Math.round(acute),chronic:Math.round(chronic),acwr,span,r7,rPrev,rate,bwNow,bwLast,kcal,prot,fDays:f7.length,str,mins}}

function tilesHtml(S){const T=[],add=(l,c,v,sub)=>T.push(`<div class="tile ${c}"><div class="tl">${esc(l)}</div><div class="num">${esc(v)}</div><small>${esc(sub)}</small></div>`);
add("Lifting",S.liftW>=4?"ok":S.liftW>=2||pd(S.t).getDay()<4&&pd(S.t).getDay()>0?"":"watch",`${S.liftW} this week`,`Goal 4–5.${S.actW?` Plus ${S.actW} sport session${S.actW>1?"s":""}.`:""}`);
if(S.acwr==null)add("Training load","",S.acute.toLocaleString(),`Load this week (min × RPE). The load ratio (this week vs your usual) needs 3 weeks of logs${S.span?`, you have ${S.span} day${S.span>1?"s":""}`:""}.`);
else{const a=S.acwr;add("Training load",a<.8?"watch":a<=1.3?"ok":a<=1.5?"watch":"alert",a.toFixed(2)+"×",a<.8?"Lighter than your usual week. Fine for a deload.":a<=1.3?"In the sweet spot vs your last 4 weeks.":a<=1.5?"Pushing it. Keep hard days apart.":"Big jump vs your usual load. Worth easing off a bit; how you feel matters more than this number.")}
if(S.r7==null)add("Readiness","","–","Do the ready check before workouts to track it.");
else{const d=S.rPrev!=null?S.r7-S.rPrev:0;add("Readiness",S.r7>=3.75?"ok":S.r7>=3?"watch":"alert",S.r7.toFixed(1)+"/5",S.rPrev==null?"Average of this week's ready checks.":Math.abs(d)<.15?"About the same as the last 2 weeks.":d>0?`Up ${d.toFixed(1)} from the last 2 weeks.`:`Down ${(-d).toFixed(1)} from the last 2 weeks. Sleep and soreness first.`)}
if(S.bwNow==null)add("Bodyweight","","–","Log your weight on Progress, or import it from MyFitnessPal.");
else{const w=S.bwNow,r=S.rate;let c="",sub;
if(r==null)sub="7-day average. A trend shows after a week of weigh-ins.";
else{sub=`${r>0?"+":""}${r.toFixed(1)} lb/week.`;
const[GL,GH]=BWG||[0,0];if(!BWG){c=Math.abs(r)<=1.5?"ok":"watch";sub+=" Set a goal range on Progress to track it."}
else if(w>GH){if(r<-2){c="alert";sub+=" Too fast, you'll lose strength."}else if(r<=-.3){c="ok";sub+=` About ${Math.max(1,Math.round((w-GH)/-r))} weeks to ${GH}.`}else{c="watch";sub+=` Not dropping yet toward ${GL}–${GH}.`}}
else if(w>=GL){c="ok";sub+=` In your ${GL}–${GH} range.`}else{c="watch";sub+=` Under ${GL}.`}}
add("Bodyweight",c,r1(w)+" lb",sub)}
if(!S.fDays)add("Food","","–","Log a day below, or import MyFitnessPal.");
else{const need=S.bwNow?Math.round(S.bwNow*.8):null,okP=S.prot&&need&&S.prot>=need;add("Food",S.prot?okP?"ok":"watch":"",S.kcal?Math.round(S.kcal).toLocaleString()+" kcal":"–",`Avg of ${S.fDays} day${S.fDays>1?"s":""}${S.prot?`, ${Math.round(S.prot)} g protein`:""}.${S.prot&&need&&!okP?` Aim for ${need}+ g.`:""}`)}
const sp=S.str.filter(x=>x.pct!=null);if(!sp.length)add("Strength","","–","Compares the last 2 weeks to the 4 before. Needs about 3 weeks of logs.");
else{const a=avg(sp.map(x=>x.pct));add("Strength",a>=0?"ok":a>-3?"watch":"alert",(a>=0?"+":"")+a.toFixed(1)+"%",a>=0?"Holding or gaining across your main lifts.":"Dipping. Check sleep, food and the cut rate.")}
return T.join("")}

function renderCoach(){if(!$("#coach"))return;const S=cstats();$("#tiles").innerHTML=tilesHtml(S);renderMus();
$("#strl").innerHTML=S.str.length?S.str.map(x=>`<li><span>${esc(x.n)}</span><span>${x.before?`${x.before} → `:""}${x.now||"–"} lb${x.pct!=null?` <span class="${x.pct>=0?"up":"dn"}">${x.pct>=0?"+":""}${x.pct.toFixed(1)}%</span>`:""}</span></li>`).join(""):'<li class="hint">Log weighted lifts to see this.</li>';
const tot=Object.values(S.mins).reduce((a,b)=>a+b,0),ks=Object.keys(S.mins).filter(k=>S.mins[k]>0);
$("#mix").innerHTML=tot?ks.map(k=>`<i style="width:${(S.mins[k]/tot*100).toFixed(1)}%;background:${ACOL[k]||"#94a3b8"}" title="${esc(k)}"></i>`).join(""):"";$("#mix").hidden=!tot;
$("#legend").innerHTML=tot?ks.map(k=>`<span><b style="background:${ACOL[k]||"#94a3b8"}"></b>${esc(k)} ${Math.round(S.mins[k])} min</span>`).join("")+`<span>· this week</span>`:'<span>Nothing logged this week yet.</span>';
const a14=acts.filter(a=>a.date>=addD(today(),-30));$("#alist").innerHTML=a14.length?a14.map(a=>`<li><span><span class="d">${esc(fmtS(a.date))}</span> · <b>${esc(a.type)}</b> ${+a.min||0} min${a.rpe?` @ RPE ${esc(a.rpe)}`:""}${a.note?` · ${esc(a.note)}`:""}</span><button class="x" data-del="${esc(a.id)}" aria-label="Delete ${esc(a.type)} on ${esc(fmtS(a.date))}">×</button></li>`).join(""):'<li class="hint">No sports logged in the last 30 days.</li>';
const f14=food.filter(f=>f.date>=addD(today(),-13)).slice().reverse();$("#flist").innerHTML=f14.length?f14.map(f=>`<li><span><span class="d">${esc(fmtS(f.date))}</span> · ${Math.round(+f.kcal||0).toLocaleString()} kcal${+f.p?` · ${Math.round(f.p)} P`:""}${+f.c?` · ${Math.round(f.c)} C`:""}${+f.f?` · ${Math.round(f.f)} F`:""}${f.src==="mfp"?' <span class="meta">MFP</span>':""}</span><button class="x" data-fdel="${esc(f.date)}" aria-label="Delete food for ${esc(fmtS(f.date))}">×</button></li>`).join(""):'<li class="hint">No food logged in the last 2 weeks.</li>';
$("#fHint").textContent=S.fDays?`Last 7 days: ${S.kcal?Math.round(S.kcal).toLocaleString()+" kcal":"no calories"}${S.prot?`, ${Math.round(S.prot)} g protein`:""} a day.`:"Log calories and protein, or import from MyFitnessPal.";
if(document.activeElement!==$("#goalsIn"))$("#goalsIn").value=goals||DEF_GOALS;$("#goalsIn").placeholder="Your sport, goals, injuries, equipment and schedule. The coach reads this first.";
renderReport()}

function renderReport(){const el=$("#aiOut");if(!el||el.dataset.busy)return;el.textContent="";if(!coachR||!coachR.r)return;const r=coachR.r,lv={on_track:["ok","On track"],watch:["watch","Watch"],adjust:["alert","Adjust"]}[r.status]||["","Check-in"];
const pill=document.createElement("span");pill.className="pill "+lv[0];pill.textContent=lv[1];el.append(pill);
const h=document.createElement("p");h.className="hd";h.textContent=String(r.headline||"");el.append(h);
[["What's working","wins"],["Watch","watch"],["This week","plan"]].forEach(([t,k])=>{const a=Array.isArray(r[k])?r[k].filter(Boolean):[];if(!a.length)return;const h3=document.createElement("h3");h3.textContent=t;const ul=document.createElement("ul");a.slice(0,6).forEach(x=>{const li=document.createElement("li");li.textContent=String(x);ul.append(li)});el.append(h3,ul)});
if(r.food){const h3=document.createElement("h3");h3.textContent="Food";const p=document.createElement("p");p.style.margin="2px 0 0";p.textContent=String(r.food);el.append(h3,p)}
const w=document.createElement("p");w.className="when";w.textContent=`From ${new Date(coachR.t).toLocaleString(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}. AI coaching, not medical advice.`;el.append(w)}

const tgtRpe=(s,e)=>{const r=(s.rx||[]).find(x=>x[0]===e.name)||Object.values(DEFAULT_PROGRAM).flatMap(d=>d.x||[]).find(x=>x[0]===e.name);return r?String(rpeFor(e.name,r[2])).split("–").pop():"8"};
/* RPE for the coach: only what he typed. Auto-filled targets (✓ tap) are dropped; older saves that match the target get a "?". */
const fmtC=(s,e)=>x=>fmtSet(x)+(x.rpe&&!x.ra?` @${x.rpe}${!e.rv&&!e.u&&String(x.rpe)===tgtRpe(s,e)?"?":""}`:"");
const rxStr=x=>`${x[0]} ${x[1]}×${x[2]}${x[3]===0?" BW":x[3]?` @ ${x[3]}${/%/.test(String(x[3]))?"":isWL(x[0])?" kg":" lb"}`:""}`;
const mr=(m,t)=>t?Math.round(m/t*100):null;
function coachData(){const t=today(),S=cstats(),d21=addD(t,-20),d42=addD(t,-41),wl2=Object.fromEntries(wlStats(14).map(o=>[o.name,o]));
const ss=sessions.filter(s=>s.date>=d21).slice(0,14).map(s=>({date:s.date,block:s.progName||DEF_NAME,day:s.dayName,planned:s.rx?s.rx.map(rxStr):undefined,boot:s.boot!==false,readiness:rsOf(s)!=null?r1(rsOf(s)):undefined,sessionRPE:s.srpe,min:s.dur,notes:s.notes?String(s.notes).slice(0,160):undefined,ex:(s.ex||[]).map(e=>`${e.name}${e.u==="kg"?" (kg)":""}: ${e.sets.map(fmtC(s,e)).join(", ")}${(e.media||[]).filter(m=>m.note).map(m=>` [video ${m.set!=null?"set "+(m.set+1):"whole exercise"}: ${String(m.note).slice(0,200)}]`).join("")}`)}));
const blocks=[defDoc(),...progs.filter(p=>p&&p.id&&p.id!=="_active"&&p.id!=="default"&&Array.isArray(p.days))].map(p=>{const used=sessions.filter(s=>(s.prog||"default")===p.id&&s.date>=d42);return{name:p.name||"Untitled",active:p.id===activeProg,days:p.days.length,sessionsLast6Weeks:used.length,lastUsed:used.length?used[0].date:undefined}});
const WP=weekPlan(wkStart(t));
return{today:t,weekday:pd(t).toLocaleDateString("en-US",{weekday:"long"}),thisWeek:{trainingDays:trainDays().map(k=>WDN[k]),days:WP.days.map(o=>({date:o.ds,lifting:o.st==="done"?"done: "+o.ss.map(x=>x.dayName).join(" + "):o.st==="plan"?"planned: "+dayLabel(o.id):o.st==="missed"?"missed"+(o.id?": "+dayLabel(o.id):""):o.manual?"rest (he chose)":"rest",sports:o.acts.length?o.acts.map(a=>`${a.type} ${+a.min||0} min${a.rpe?" @ RPE "+a.rpe:""}`):undefined})),skipped:WP.skipped.map(dayLabel),notScheduledThisWeek:WP.left.map(dayLabel)},trainingBlocks:blocks,activeProgram:{name:progName(),days:dayNums().map(n=>`Day ${n}: ${PROGRAM[n].n}${PROGRAM[n].f?` (${PROGRAM[n].f})`:""} · ${PROGRAM[n].x.map(x=>`${x[0]} ${x[1]}×${x[2]}${x[3]?` @ ${x[3]}`:""}`).join(", ")}`)},goals:(goals||DEF_GOALS).slice(0,1500),summary:{liftsThisWeek:S.liftW,sportSessionsThisWeek:S.actW,load7d:S.acute,avgWeeklyLoad28d:S.chronic,acuteChronicRatio:S.acwr!=null?r1(S.acwr):"not enough history",readiness7d:S.r7!=null?r1(S.r7):null,readinessPrev2wk:S.rPrev!=null?r1(S.rPrev):null,bodyweight7dAvgLb:S.bwNow!=null?r1(S.bwNow):null,bodyweightTrendLbPerWeek:S.rate!=null?r1(S.rate):null,avgCalories7d:S.kcal?Math.round(S.kcal):null,avgProteinG7d:S.prot?Math.round(S.prot):null,foodDaysLogged7d:S.fDays,strength:S.str},
sessions:ss,sports:acts.filter(a=>a.date>=d21).slice(0,30).map(a=>({date:a.date,type:a.type,min:a.min,rpe:a.rpe,note:a.note})),food:food.filter(f=>f.date>=addD(t,-13)).map(f=>({date:f.date,kcal:f.kcal,p:f.p,c:f.c,f:f.f})),bodyweight:bw.filter(b=>b.date>=addD(t,-41)).map(b=>[b.date,b.lb]),muscleRecoveryPct:Object.fromEntries(recovery().map(r=>[r.label,r.pct])),weightliftingLast6Weeks:wlStats(42).map(o=>({lift:o.name,made:o.made,attempted:o.tried,makeRatePct:mr(o.made,o.tried),makeRateLast2WeeksPct:wl2[o.name]?mr(wl2[o.name].made,wl2[o.name].tried):null,rough:o.rough,heaviestMakeKg:o.top,missTags:o.miss,byIntensity:o.zones.filter(z=>z.t).map(z=>`${z.l}: ${z.m}/${z.t} made (${mr(z.m,z.t)}%)`),noMaxOnFile:o.noRef||undefined})),barbellMaxesKg:maxes.map(m=>({lift:m.name,kg:m.kg,date:m.date}))}}
const COACH_RULES="You are a sharp, practical strength and sports coach texting your athlete (a college lifter and basketball player). Use ONLY the data given. Weights are in lb, except lifts marked (kg) and the weightlifting stats, which are in kg. For snatch and clean & jerk, judge by made lifts and make rates by intensity, not estimated maxes: with fewer than about 5 attempts in a zone, say the sample is small instead of drawing a conclusion; repeated misses at 80% or below usually mean technique, fatigue or an out-of-date max (ask which), while a few misses at 90%+ are normal. Compare the last 2 weeks with the 6-week make rate to see the trend. He trains in blocks (trainingBlocks); judge each session against its own block and its planned prescription, and name the block when it matters. RPE: a set only has an RPE if he typed it. Sets without one weren't rated (he tapped ✓ to log the target), so don't read effort from them. An RPE ending in ? was saved before the app tracked this and may be the auto-filled target, so don't lean on it. Text in [video …] brackets is his own technique note from watching that set on video. You haven't seen the video, so treat it as his observation and never say you watched it. thisWeek is his training week: planned days come from his training days and active block, skipped workouts are ones he chose to drop this week, and missed means a training day passed with nothing logged (that workout rolls forward). Count basketball and other sports when you suggest moving or skipping days. Be specific: name lifts, numbers and days. Keep each bullet to one short sentence, plain words, no hype. If data is thin (few days, no food or weigh-ins), say exactly what to log. Injuries: you don't diagnose; tell him to follow his doctor or PT, and to back off if pain goes past mild. Nutrition: no crash dieting; don't suggest losing more than about 1% of bodyweight a week or eating under about 1,900 kcal. Dumbbells max out at 50 lb, so progress past that with reps, tempo or pauses.";
async function runReport(){if(!ai.ready)return;const btn=$("#aiGo"),el=$("#aiOut");btn.disabled=true;el.dataset.busy="1";el.textContent="";$("#aiState").textContent="Thinking… this takes up to a minute.";
const prompt=`${COACH_RULES}\n\nWrite his check-in. Reply with ONLY a JSON object like:\n{"status":"on_track"|"watch"|"adjust","headline":"one sentence overall verdict","wins":["2-3 things going well"],"watch":["1-3 things to watch"],"plan":["3-5 concrete actions for the next 7 days"],"food":"one or two sentences on eating, or what to log"}\n\nDATA:\n${JSON.stringify(coachData())}`;
try{const r=await ai.json(prompt);if(!r||typeof r!=="object"||!r.headline)throw{code:"invalid_json"};
coachR={id:"latest",t:Date.now(),r:{status:String(r.status||""),headline:String(r.headline).slice(0,300),wins:(r.wins||[]).map(String).slice(0,6),watch:(r.watch||[]).map(String).slice(0,6),plan:(r.plan||[]).map(String).slice(0,8),food:r.food?String(r.food).slice(0,500):""}};
delete el.dataset.busy;renderReport();$("#aiState").textContent="";syncAI();enqueue(async()=>{try{await putK("c",coachR)}catch(e){}})}
catch(e){delete el.dataset.busy;renderReport();$("#aiState").textContent=aiErr(e)}btn.disabled=false;renderQuota()}
function aiErr(e){const c=e&&e.code;if(c==="rate_limited"&&(e.reason==="daily_limit"||e.reason==="site_limit")){renderQuota();return e.message||"You've used today's coach requests. They reset at midnight."}if(c==="session_expired")return window.LIFTLOG_ACCOUNT?"Sign in (Help › Account) to use the coach.":"Sign in to Claude again, then retry.";if(c==="bad_key")return"Anthropic didn't accept that API key. Check it under Use your own API key.";if(c==="no_key"||c==="no_backend")return"Add your Anthropic API key below to turn on the coach.";if(c==="invalid_request"&&ai.mode==="api")return"Anthropic rejected the request"+(e.message?`: ${e.message}`:".");if(c==="not_granted"||c==="sampling_disabled"||c==="not_declared"||c==="capability_disabled"||c==="capability_removed"){hideAI("The AI coach needs permission to use Claude. Reload and tap Allow to turn it on.");return""}
if(c==="rate_limited")return e.reason==="usage_limit"?"You've hit your Claude usage limit. Try again later.":"Too many requests right now. Try again in a minute.";if(c==="session_expired")return"Sign in to Claude again, then retry.";if(c==="cancelled")return"";if(c==="invalid_json")return"The coach's answer came back garbled. Tap again.";return"Couldn't reach the coach. Tap again."}
let peekT=0;
function renderQuota(){const q=$("#aiQuota");if(!q)return;if(ai.mode!=="proxy"||ai.remaining==null){q.hidden=true;return}
const cap=ai.cap||20,left=Math.max(0,Math.min(cap,ai.remaining)),open=ai.siteOpen!==false,out=!open||left===0;q.hidden=false;q.classList.toggle("out",out);
$("#aiQbar").style.width=(open?left/cap*100:0)+"%";
$("#aiLeft").textContent=!open?"The coach is paused for today because it reached its overall daily budget. It's back at midnight Eastern.":left===0?`You've used all ${cap} coach requests for today. They reset at midnight Eastern.`:`${left} of ${cap} coach requests left today · resets at midnight Eastern`;
if(out)["#aiGo","#askIn","#askGo"].forEach(s=>{const el=$(s);if(el)el.disabled=true});else if(q.dataset.out){$("#askIn").disabled=false;$("#askGo").disabled=false;if(!$("#aiOut").dataset.busy)$("#aiGo").disabled=false}q.dataset.out=out?"1":""}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&!$("#coach").hidden)peekQuota()});
function peekQuota(force){if(ai.mode!=="proxy")return renderQuota();if(!force&&Date.now()-peekT<60000)return renderQuota();peekT=Date.now();ai.peek().then(renderQuota,renderQuota)}
function hideAI(msg){["#aiGo","#askIn","#askGo"].forEach(s=>{const el=$(s);if(el)el.disabled=true});$("#aiHint").textContent=msg}
async function ask(){if(!ai.ready)return;const q=$("#askIn").value.trim();if(!q)return;if(askCtl)askCtl.abort();askCtl=new AbortController();const out=$("#askOut");out.textContent="Thinking…";$("#askGo").disabled=true;
chat.push({role:"user",content:q});chat=chat.slice(-8);
const system=`${COACH_RULES}\nAnswer his questions in under 120 words unless he asks for more. Plain text, no markdown headers.\n\nHIS DATA:\n${JSON.stringify(coachData())}`;
try{const text=await ai.text(chat,{system,signal:askCtl.signal,onText:({text})=>{out.textContent=text}});chat.push({role:"assistant",content:text});$("#askIn").value="";syncAI()}
catch(e){chat.pop();out.textContent=e&&e.text?e.text:"";const m=aiErr(e);if(m)out.textContent=(out.textContent?out.textContent+"\n\n":"")+m}$("#askGo").disabled=false;renderQuota()}

function parseCSV(t){const rows=[];let r=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c==='"'){if(t[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){r.push(f);f=""}else if(c==="\n"||c==="\r"){if(c==="\r"&&t[i+1]==="\n")i++;r.push(f);rows.push(r);r=[];f=""}else f+=c}if(f!==""||r.length){r.push(f);rows.push(r)}return rows.filter(x=>x.some(v=>String(v).trim()))}
function normDate(s){s=String(s||"").trim();let m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return`${m[1]}-${m[2].padStart(2,"0")}-${m[3].padStart(2,"0")}`;m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);if(m){const y=m[3].length===2?"20"+m[3]:m[3];return`${y}-${m[1].padStart(2,"0")}-${m[2].padStart(2,"0")}`}return null}
const num=v=>{const n=parseFloat(String(v??"").replace(/[^0-9.\-]/g,""));return isFinite(n)?n:0};
function readMFP(text){const rows=parseCSV(text.replace(/^\uFEFF/,""));if(rows.length<2)return null;const H=rows[0].map(h=>String(h).trim().toLowerCase()),col=re=>H.findIndex(h=>re.test(h));
const di=col(/^date$/);if(di<0)return null;const wi=col(/^weight/),mi=col(/minutes/),ei=col(/^exercise( name)?$/),ki=col(/^calories/),pi=col(/^protein/),ci=col(/^carbohydrates|^carbs/),fi=col(/^fat( \(g\))?$/);
const out={food:{},bw:{},act:[]};
if(wi>=0){rows.slice(1).forEach(r=>{const d=normDate(r[di]),w=num(r[wi]);if(d&&w>0)out.bw[d]=w<100?r1(w*2.20462):r1(w)});return out}
if(mi>=0&&ei>=0){rows.slice(1).forEach((r,j)=>{const d=normDate(r[di]),m=Math.round(num(r[mi]));if(d&&m>0)out.act.push({id:"m"+d.replace(/-/g,"")+"_"+j,t:Date.now()+j,date:d,type:String(r[ei]).trim().slice(0,40)||"Other",min:m,src:"mfp"})});return out}
if(ki>=0){rows.slice(1).forEach(r=>{const d=normDate(r[di]);if(!d)return;const o=out.food[d]||(out.food[d]={date:d,kcal:0,p:0,c:0,f:0,src:"mfp"});o.kcal+=num(r[ki]);if(pi>=0)o.p+=num(r[pi]);if(ci>=0)o.c+=num(r[ci]);if(fi>=0)o.f+=num(r[fi])});Object.values(out.food).forEach(o=>{o.kcal=Math.round(o.kcal);o.p=Math.round(o.p);o.c=Math.round(o.c);o.f=Math.round(o.f)});return out}
return null}
const readText=f=>f.text?f.text():new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||""));r.onerror=rej;r.readAsText(f)});
async function importMFP(files){const st=$("#mfpState");st.textContent="Reading…";let nf=0,nb=0,na=0,bad=0;const cut=addD(today(),-180);
for(const file of files){let o=null;try{o=readMFP(await readText(file))}catch(e){}if(!o){bad++;continue}
for(const f of Object.values(o.food)){if(f.date<cut||f.date>today())continue;food=[...food.filter(x=>x.date!==f.date),f].sort((a,b)=>a.date<b.date?-1:1);await enqueue(()=>putK("f",f).catch(()=>{}));nf++}
for(const[d,lb]of Object.entries(o.bw)){if(d<cut||d>today())continue;const b={date:d,lb};bw=[...bw.filter(x=>x.date!==d),b].sort((a,c)=>a.date<c.date?-1:1);await enqueue(()=>putK("b",b).catch(()=>{}));nb++}
for(const a of o.act){if(a.date<cut||a.date>today()||acts.some(x=>x.src==="mfp"&&x.date===a.date&&x.type===a.type&&+x.min===a.min))continue;acts=[a,...acts].sort(byDate);await enqueue(()=>putK("a",a).catch(()=>{}));na++}}
st.textContent=[nf?`${nf} day${nf>1?"s":""} of food`:"",nb?`${nb} weigh-in${nb>1?"s":""}`:"",na?`${na} exercise entr${na>1?"ies":"y"}`:""].filter(Boolean).join(", ")+(nf||nb||na?" imported.":"")+(bad?` ${bad} file${bad>1?"s weren't":" wasn't"} a MyFitnessPal export.`:"")||"Nothing new from the last 6 months in those files.";
renderCoach();renderProg()}

$("#aType").innerHTML=ACTS.map(a=>`<option>${esc(a)}</option>`).join("");
const setDates=()=>{["#aDate","#fDate"].forEach(s=>{const el=$(s);if(!el.value)el.value=today();el.max=today()})};setDates();
$("#aAdd").addEventListener("click",()=>{const d=$("#aDate").value||today(),m=Math.round(Number($("#aMin").value));if(!(m>0&&m<=600)){say("Enter how many minutes, like 60.");return}if(d>today()){say("That day hasn't happened yet.");return}
const a={id:"a"+Date.now(),t:Date.now(),date:d,type:$("#aType").value,min:m};const r=$("#aRpe").value;if(r)a.rpe=Number(r);const n=$("#aNote").value.trim();if(n)a.note=n.slice(0,200);
acts=[a,...acts].sort(byDate);renderCoach();enqueue(async()=>{try{await putK("a",a);$("#aMin").value="";$("#aNote").value="";$("#aRpe").value="";say(`${a.type} logged for ${fmtD(d)}.`)}catch(e){say("Couldn't save that activity. Try again.")}})});
$("#alist").addEventListener("click",e=>{if(e.target.closest("[data-keep]")){renderCoach();return}const q=e.target.closest("[data-del]");if(q){const a=acts.find(x=>x.id===q.dataset.del);if(!a)return;const li=q.closest("li");li.innerHTML=`<span class="hint">Delete ${esc(a.type)} on ${esc(fmtS(a.date))}?</span><button class="danger solid" data-yes="${esc(a.id)}">Delete</button><button class="ghost" data-keep>Keep</button>`;li.querySelector("[data-yes]").focus();return}
const b=e.target.closest("[data-yes]");if(!b)return;const a=acts.find(x=>x.id===b.dataset.yes);if(!a)return;acts=acts.filter(x=>x.id!==a.id);renderCoach();enqueue(async()=>{try{await dropK("a",a);say("Activity deleted.")}catch(err){say("Couldn't delete that. Try again.")}})});
$("#fAdd").addEventListener("click",()=>{const d=$("#fDate").value||today(),k=Math.round(Number($("#fK").value));if(!(k>300&&k<10000)){say("Enter the day's calories, like 2400.");return}if(d>today()){say("That day hasn't happened yet.");return}
const f={date:d,kcal:k};[["p","#fP"],["c","#fC"],["f","#fF"]].forEach(([key,s])=>{const v=Math.round(Number($(s).value));if(v>0)f[key]=v});
food=[...food.filter(x=>x.date!==d),f].sort((a,b)=>a.date<b.date?-1:1);renderCoach();enqueue(async()=>{try{await putK("f",f);["#fK","#fP","#fC","#fF"].forEach(s=>$(s).value="");say(`Food saved for ${fmtD(d)}.`)}catch(e){say("Couldn't save that. Try again.")}})});
$("#flist").addEventListener("click",e=>{if(e.target.closest("[data-keep]")){renderCoach();return}const q=e.target.closest("[data-fdel]");if(q){const f=food.find(x=>x.date===q.dataset.fdel);if(!f)return;const li=q.closest("li");li.innerHTML=`<span class="hint">Delete food for ${esc(fmtS(f.date))}?</span><button class="danger solid" data-fyes="${esc(f.date)}">Delete</button><button class="ghost" data-keep>Keep</button>`;li.querySelector("[data-fyes]").focus();return}
const b=e.target.closest("[data-fyes]");if(!b)return;const f=food.find(x=>x.date===b.dataset.fyes);if(!f)return;food=food.filter(x=>x!==f);renderCoach();enqueue(async()=>{try{await dropK("f",f);say("Food day deleted.")}catch(err){say("Couldn't delete that. Try again.")}})});
$("#mfpIn").addEventListener("change",e=>{const fs=[...e.target.files];e.target.value="";if(fs.length)importMFP(fs)});
$("#aiGo").addEventListener("click",runReport);
$("#askGo").addEventListener("click",ask);$("#askIn").addEventListener("keydown",e=>{if(e.key==="Enter")ask()});
$("#goalsSave").addEventListener("click",()=>{goals=$("#goalsIn").value.trim().slice(0,1500)||DEF_GOALS;enqueue(async()=>{try{await putK("c",{id:"goals",text:goals});say("Goals saved. The coach will use them.")}catch(e){say("Couldn't save your goals. Try again.")}})});
const AI_HINT="Reads your lifts, sports, readiness, bodyweight and food, then tells you how it's going and what to change this week.";
function syncAI(){const m=ai.mode;$("#keyBox").hidden=m==="artifact";$("#keyModel").innerHTML=ClaudeClient.MODELS.map(([v,l])=>`<option value="${v}"${v===ai.model?" selected":""}>${esc(l)}</option>`).join("");
const P=ClaudeClient.proxy||window.LIFTLOG_PROXY;$("#keyBox").querySelector("summary").textContent=P?"Use your own API key instead (optional)":"Use your own API key (outside Claude)";
$("#keyState").textContent=m==="api"?`Key saved in this browser (…${esc(ai.key.slice(-4))}). Using ${ClaudeClient.MODELS.find(x=>x[0]===ai.model)?.[1]||ai.model}.`:"No key saved.";$("#keyDel").hidden=m!=="api";
if(m){["#aiGo","#askIn","#askGo"].forEach(x=>$(x).disabled=false);$("#aiHint").textContent=AI_HINT+(m==="api"?" Running on your Anthropic API key.":m==="proxy"?" Included with your account.":"")}else hideAI(P?"Sign in (Help › Account) to use the AI coach.":"Open this app inside Claude, or add your own Anthropic API key below, to turn on the AI coach.");peekQuota()}
$("#keySave").addEventListener("click",()=>{const k=$("#keyIn").value.trim();if(k&&!/^sk-ant-/.test(k)){$("#keyState").textContent="That doesn't look like an Anthropic key. They start with sk-ant-.";return}ai.setKey(k||ai.key,$("#keyModel").value);$("#keyIn").value="";syncAI();say(ai.mode==="api"?"API key saved in this browser.":"")});
$("#keyDel").addEventListener("click",()=>{ai.setKey("");syncAI();say("API key removed from this browser.")});
hideAI("Connecting to Claude…");
ai.init().then(syncAI,syncAI);

function goLocal(m){if(mode==="db")return;mode="local";try{const c=JSON.parse(localStorage.getItem(LS)||"null");if(c){sessions=(c.sessions||[]).sort(byDate);bw=c.bw||[];acts=(c.acts||[]).sort(byDate);food=c.food||[];coachR=c.coachR||null;goals=c.goals||null;maxes=c.maxes||[];progs=c.progs||[];plans=c.plans||[];if(c.activeProg)activeProg=c.activeProg;if(c.BWG!==undefined)BWG=c.BWG}}catch(e){}applyProgram(true);if(!touched)day=startDay();say(m);renderAll()}
const slow=setTimeout(()=>{if(mode==="loading")goLocal("Couldn't reach your saved log, so for now workouts save on this device only.")},window.claude&&claude.__gate?864e5:12000);
(async()=>{try{if(!window.claude||!claude.use)throw 0;const[d,u]=await Promise.all([claude.use("db"),claude.use("user")]);if(!d||!u)throw 0;uid=await u.id();if(!uid)throw 0;db=d;let a=false,b=false;
const ready=()=>{if(a&&b&&mode!=="db"){clearTimeout(slow);const was=mode==="local";mode="db";say(was?"Reconnected. Your log is saved to your account.":"");const p=pending;pending=[];p.forEach(([k,v])=>docOf(k,v).set(v).catch(()=>say("Something saved offline didn't sync. Save it again.")));if(!touched)day=startDay()}renderAll()};
db.collection("data/users/"+uid).onSnapshot(s=>{sessions=s.docs.map(x=>x.data()).filter(x=>x&&x.date).sort(byDate);a=true;ready()},()=>goLocal("Couldn't load your saved log, so for now workouts save on this device only."));
db.collection("data/users/"+uid+"/lists/bw").onSnapshot(s=>{bw=s.docs.map(x=>x.data()).filter(x=>x&&x.date).sort((p,q)=>p.date<q.date?-1:1);b=true;ready()},()=>{b=true;ready()});
db.collection("data/users/"+uid+"/lists/act").onSnapshot(s=>{acts=s.docs.map(x=>x.data()).filter(x=>x&&x.date).sort(byDate);if(mode==="db")renderCoach()},()=>{});
db.collection("data/users/"+uid+"/lists/food").onSnapshot(s=>{food=s.docs.map(x=>x.data()).filter(x=>x&&x.date).sort((p,q)=>p.date<q.date?-1:1);if(mode==="db")renderCoach()},()=>{});
db.collection("data/users/"+uid+"/lists/programs").onSnapshot(s=>{const all=s.docs.map(x=>x.data()).filter(x=>x&&x.id),a=all.find(x=>x.id==="_active");progs=all.filter(x=>x.id!=="_active"&&Array.isArray(x.days));activeProg=a&&a.prog||activeProg;applyProgram()},()=>{});
db.collection("data/users/"+uid+"/lists/plan").onSnapshot(s=>{plans=s.docs.map(x=>x.data()).filter(x=>x&&x.id);if(mode==="db"){renderCal();renderHead()}},()=>{});
db.collection("data/users/"+uid+"/lists/maxes").onSnapshot(s=>{maxes=s.docs.map(x=>x.data()).filter(x=>x&&x.id);if(mode==="db"){renderMaxes();renderCoach()}},()=>{});
db.collection("data/users/"+uid+"/lists/coach").onSnapshot(s=>{s.docs.forEach(x=>{const v=x.data();if(!v)return;if(v.id==="latest")coachR=v;if(v.id==="goals")goals=v.text;if(v.id==="settings"&&+v.bwLo&&+v.bwHi)BWG=[+v.bwLo,+v.bwHi]});if(mode==="db")renderCoach()},()=>{})
}catch(e){clearTimeout(slow);goLocal(window.LIFTLOG_LOCAL_MSG||"Workouts save on this device only here. Open the app from your Claude account to save them to your account.")}})();

$("#wDate").addEventListener("change",e=>{const v=e.target.value;if(!v)return;wd=v>today()?today():v;touched=true;if(!(drafts[day]&&drafts[day].used))day=nextFor(wd,false);renderDays();renderLog()});
$("#days").addEventListener("click",e=>{const b=e.target.closest("[data-day]");if(!b)return;day=Number(b.dataset.day);touched=true;renderDays();renderLog()});
$("#gateRows").addEventListener("click",e=>{const b=e.target.closest("[data-k]");if(!b)return;const d=draftFor(day);d.ready=d.ready||{};d.ready[b.dataset.k]=Number(b.dataset.v);d.used=true;touched=true;saveDrafts();renderGate()});
$("#bootChk").addEventListener("change",e=>{const d=draftFor(day);d.boot=e.target.checked;d.used=true;touched=true;try{localStorage.setItem("liftlog.boot",d.boot?"1":"0")}catch(err){}saveDrafts()});
$("#gateGo").addEventListener("click",()=>{const d=draftFor(day);d.readyDone=true;use(d);const a=rscore(d);if(a!=null&&a<2.5)d.ex.forEach(e=>{if(e.sets.length>=3&&!e.sets[e.sets.length-1].d)e.sets.pop()});saveDrafts();renderLog();say(a==null?"":`Readiness ${a.toFixed(1)}/5. Today's weights are set from that.`)});
$("#gateSkip").addEventListener("click",()=>{const d=draftFor(day);d.readyDone=true;d.ready={};use(d);saveDrafts();renderLog()});
$("#rbarEdit").addEventListener("click",()=>{const d=draftFor(day);d.readyDone=false;saveDrafts();renderLog()});
$("#exList").addEventListener("input",e=>{const t=e.target;if(!t.dataset.k||t.tagName==="SELECT")return;const d=draftFor(day),ex=d.ex[t.dataset.e];const st=ex.sets[t.dataset.s];st[t.dataset.k]=t.value;if(t.dataset.k==="rpe")delete st.ra;if(t.dataset.k==="r")delete st.rf;if(t.dataset.k==="w")st.man=true;ex.saved=false;use(d);saveDrafts();if(t.dataset.k!=="w"){clearTimeout(adT);const ii=+t.dataset.e,jj=+t.dataset.s;adT=setTimeout(()=>logSet(ii,jj),900)}const b=document.querySelector(`#ex${t.dataset.e} .save`);if(b){b.textContent="Save";b.classList.remove("ok")}});
function logSet(i,j){const d=draftFor(day),ex=d.ex[i];if(!ex)return;const s=ex.sets[j];
if(s&&String(s.r).trim()!==""&&(isOlyE(ex)?!!s.res:String(s.rpe||"").trim()!=="")&&!s.d){s.d=true;const row=$(`#r${i}_${j}`);if(row){const c=row.querySelector(".chk");row.classList.add("done");c.textContent="✓";c.setAttribute("aria-pressed","true")}saveDrafts();if(ex.sets.every(x=>x.d))saveEx(i)}adapt(i)}
let adT=null;
$("#exList").addEventListener("change",e=>{const t=e.target;if(!t.dataset.mt&&!t.dataset.mm)return;const ex=draftFor(day).ex[t.dataset.e];if(!ex)return;const st=ex.sets[t.dataset.s];if(t.dataset.mt)st.mt=t.value;else st.m=+t.value;ex.saved=false;saveDrafts();adapt(+t.dataset.e);const C=wlCounts(ex),h=$(`#ex${t.dataset.e} .mkc`);if(h)h.textContent=C.tried?`· ${C.made}/${C.tried} made`:""});
$("#exList").addEventListener("input",e=>{const t=e.target,k=t.dataset.k;if(!t.dataset.e||(k!=="w"&&k!=="m"&&k!=="r"))return;const i=+t.dataset.e,j=+t.dataset.s,ex=draftFor(day).ex[i];if(!ex||ex.u!=="kg")return;
 if(k==="w"){wlPcts(i);wlLoader(i)}});
$("#exList").addEventListener("change",e=>{const t=e.target,k=t.dataset.k;if(k!=="r"&&k!=="rpe"&&k!=="m")return;clearTimeout(adT);logSet(+t.dataset.e,+t.dataset.s)});
$("#exList").addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(!b)return;const i=b.dataset.e,d=draftFor(day),ex=d.ex[i],a=b.dataset.a;
if(a==="hist"){openHist[ex.name]=!openHist[ex.name];const h=$(`#hx${i}`);h.innerHTML=histHtml(ex.name,8);h.hidden=!openHist[ex.name];b.setAttribute("aria-expanded",!!openHist[ex.name]);return}
if(a==="save"){saveEx(i);return}
if(a==="swap"){swapOpen[i]=!swapOpen[i];renderLog();if(swapOpen[i]){const x=$(`#ex${i} .swaps button`);if(x)x.focus()}return}
if(a==="note"){noteOpen[i]=!noteOpen[i];renderLog();if(noteOpen[i]){const x=$(`[data-note="${i}"]`);if(x)x.focus()}return}
if(a==="swapto"){doSwap(+i,b.dataset.n);return}
if(a==="media"){mediaOpen[i]=!mediaOpen[i];renderLog();if(mediaOpen[i]){const x=$(`#ex${i} .mchips input:checked`);if(x)x.focus()}return}
if(a==="mpick"){pickMedia(+i);return}
if(a==="res"){const j=+b.dataset.s,v=b.dataset.v;setRes(+i,j,v);const nb=$(`#res${i}_${j}_${v}`);if(nb)nb.focus();return}
if(a==="usew"){const k=+b.dataset.s;ex.sets[k].w=b.dataset.w;ex.sets[k].man=true;ex.saved=false;use(d);saveDrafts();renderLog();const x=$(`#r${i}_${k} [data-k="w"]`);if(x)x.focus();say(`Set ${k+1} changed to ${b.dataset.w} kg.`);return}
if(a==="chk"&&isOlyE(ex)){const j=+b.dataset.s;setRes(+i,j,ex.sets[j].d?null:"clean");const nb=$(`#r${i}_${j} .chk`);if(nb)nb.focus();return}
if(a==="plates"){plOpen[i]=!plOpen[i];renderLog();const pb=$(`#ex${i} [data-a="plates"]`);if(pb)pb.focus();return}
if(a==="swapown"){doSwap(+i,$(`#swapIn${i}`).value);return}
if(a==="up"||a==="dn"){const j=+i+(a==="up"?-1:1);if(j<0||j>=d.ex.length)return;[d.ex[i],d.ex[j]]=[d.ex[j],d.ex[i]];swapOpen={};noteOpen={};mediaOpen={};mediaSetSel={};use(d);saveDrafts();renderLog();const nb=$(`#ex${j} [data-a="${a}"]`);(nb&&!nb.disabled?nb:$(`#ex${j} [data-a="swap"]`)).focus();return}
use(d);
if(a==="chk"){const s=ex.sets[b.dataset.s];s.d=!s.d;ex.saved=false;const row=$(`#r${i}_${b.dataset.s}`),ri=row.querySelector('[data-k="r"]');if(s.d&&!String(s.r).trim()&&ri.placeholder){s.r=ri.placeholder;s.rf=1;ri.value=s.r}if(!s.d&&s.rf){s.r="";delete s.rf;ri.value=""}const rq=row.querySelector('[data-k="rpe"]');if(rq&&s.d&&!String(s.rpe||"").trim()&&rq.placeholder&&ex.u!=="kg"){s.rpe=rq.placeholder;s.ra=1;rq.value=s.rpe}if(!s.d&&s.ra){s.rpe="";delete s.ra;if(rq)rq.value=""}row.classList.toggle("done",s.d);b.textContent=s.d?"✓":"";b.setAttribute("aria-pressed",s.d);adapt(+i);
const sb=document.querySelector(`#ex${i} .save`);sb.textContent="Save";sb.classList.remove("ok");if(s.d&&ex.sets.every(x=>x.d))saveEx(i)}
else if(a==="add"){const l=ex.sets[ex.sets.length-1];ex.sets.push({w:l?l.w:"",r:"",d:false});ex.saved=false;renderLog()}
else if(a==="rm"){if(ex.sets.length>1){ex.sets.pop();(ex.media||[]).forEach(m=>{if(m.set!=null&&m.set>=ex.sets.length)delete m.set});saveDrafts()}ex.saved=false;renderLog()}
else if(a==="del"){d.ex.splice(i,1);swapOpen={};noteOpen={};mediaOpen={};mediaSetSel={};renderLog()}saveDrafts()});

$("#exList").addEventListener("input",e=>{const t=e.target;if(t.dataset.note!=null){const d=draftFor(day),ex=d.ex[t.dataset.note];if(!ex)return;ex.note=t.value;ex.saved=false;use(d);saveDrafts();const b=document.querySelector(`#ex${t.dataset.note} .save`);if(b){b.textContent="Save";b.classList.remove("ok")}}});
$("#exList").addEventListener("change",e=>{const t=e.target;if(t.dataset.wu==null)return;const d=draftFor(day);d.warm=d.warm||{};d.warm[t.dataset.wu]=t.checked;const w=WARM[PROGRAM[day].n]||[];if(w.every((_,k)=>d.warm[k]))d.warmClosed=true;use(d);saveDrafts();t.closest("label").classList.toggle("dn2",t.checked);const det=t.closest("details");det.querySelector(".meta").textContent=`${w.filter((_,k)=>d.warm[k]).length}/${w.length} done · optional`;if(d.warmClosed){det.open=false;det.querySelector("summary").focus();say("Warm-up done. Start your first set.")}});
$("#exList").addEventListener("change",e=>{const t=e.target;if(t.dataset.mset==null)return;mediaSetSel[t.dataset.mset]=t.value===""?null:+t.value});
$("#exList").addEventListener("keydown",e=>{const t=e.target;if(e.key==="Enter"&&t.id&&t.id.startsWith("swapIn"))doSwap(+t.id.slice(6),t.value)});
$("#rbarAsk").addEventListener("click",()=>{show("coach");setTimeout(()=>{const x=$("#askIn");if(x&&!x.disabled)x.focus()},50)});
$("#helpBtn").addEventListener("click",()=>show("help"));$("#helpBack").addEventListener("click",()=>show("log"));
$("#printBtn").addEventListener("click",printProgram);
document.querySelectorAll("#maxP [data-u]").forEach(b=>b.addEventListener("click",()=>{unit=b.dataset.u;try{localStorage.setItem("liftlog.unit",unit)}catch(e){}renderMaxes()}));
$("#pctSel").addEventListener("change",renderPct);
$("#mxAdd").addEventListener("click",()=>{const n=$("#mxName").value.trim(),v=Number($("#mxW").value),dt=$("#mxDate").value||today();if(!n){say("Name the lift, like Snatch.");$("#mxName").focus();return}if(!(v>0&&v<(unit==="lb"?1300:600))){say(`Enter the max in ${unit}.`);$("#mxW").focus();return}
const ex=maxes.find(m=>m.name.toLowerCase()===n.toLowerCase()),m={id:ex?ex.id:slug(n),name:ex?ex.name:n.slice(0,40),kg:fromU(v),date:dt>today()?today():dt};maxes=[...maxes.filter(x=>x.id!==m.id),m];renderMaxes();$("#pctSel").value=m.id;renderPct();
enqueue(async()=>{try{await putK("m",m);$("#mxName").value="";$("#mxW").value="";say(`${m.name} max saved: ${toU(m.kg)} ${unit}.`)}catch(e){say("Couldn't save that max. Try again.")}})});
$("#maxBody").addEventListener("click",e=>{const ed=e.target.closest("[data-mxedit]"),dl=e.target.closest("[data-mxdel]"),y=e.target.closest("[data-mxyes]"),no=e.target.closest("[data-mxno]");
if(ed){const m=maxes.find(x=>x.id===ed.dataset.mxedit);if(m){$("#mxName").value=m.name;$("#mxW").value=toU(+m.kg);$("#mxDate").value=m.date;$("#mxW").focus()}return}
if(dl){const tr=dl.closest("tr"),m=maxes.find(x=>x.id===dl.dataset.mxdel);if(m)tr.innerHTML=`<td colspan="3"><span class="hint">Delete your ${esc(m.name)} max?</span> <button class="danger solid" data-mxyes="${esc(m.id)}">Delete</button> <button class="ghost" data-mxno>Keep it</button></td>`;const yb=tr.querySelector("[data-mxyes]");if(yb)yb.focus();return}
if(no){renderMaxes();return}
if(y){const m=maxes.find(x=>x.id===y.dataset.mxyes);if(!m)return;maxes=maxes.filter(x=>x!==m);renderMaxes();enqueue(async()=>{try{await dropK("m",m);say(`${m.name} max deleted.`)}catch(err){say("Couldn't delete that. Try again.")}})}});
$("#addExBtn").addEventListener("click",()=>{const n=$("#newEx").value.trim();if(!n)return;const d=draftFor(day);d.ex.push(Object.assign({name:n.slice(0,60),tgt:null,rpe:"",saved:false,sets:[{w:"",r:"",d:false},{w:"",r:"",d:false},{w:"",r:"",d:false}]},isWL(n)?{u:"kg"}:{}));use(d);$("#newEx").value="";saveDrafts();renderLog();if(isOly(n)&&d.boot!==false)say(`Added ${n.slice(0,60)}. Heads up: you're marked as in the walking boot today. Catches and footwork load the ankle, so check with your doctor or PT before doing these.`)});
$("#newEx").addEventListener("keydown",e=>{if(e.key==="Enter")$("#addExBtn").click()});
const WLT={tech:["Technique session",[["Snatch",6,"2","60–70%",[.6,.62,.65,.67,.7,.7],"Positions and speed. Leave anything that isn't crisp."],["Clean & Jerk",5,"1","60–72%",[.6,.64,.67,.7,.72],"Smooth turnover, fast feet into the jerk."]]],
 str:["Strength session",[["Snatch",5,"2","70–80%",[.70,.73,.75,.78,.80],"Build through doubles. Speed under the bar beats load."],["Clean & Jerk",5,"1","70–85%",[.70,.75,.78,.82,.85],"One clean + one jerk. If one part misses, mark it a miss and tag which part."],["Snatch pull",3,"3","90–100%",[.90,.95,1],"Fast, over the bar, full extension. Percent of your snatch."]]],
 heavy:["Heavy singles",[["Snatch",6,"1","75–88%",[.75,.8,.83,.85,.87,.88],"Plan your top single before you start. Stop building when speed drops."],["Clean & Jerk",6,"1","75–88%",[.75,.8,.83,.85,.87,.88],"Same idea: plan the top, stop when it slows down."],["Clean pull",3,"2","95–105%",[.95,1,1.05],"Percent of your clean."]]],
 comp:["Competition sim",[["Snatch",3,"1","~88/93/97%",[.88,.93,.97],"Three attempts like a meet. Your opener should be a make on a bad day. Press-outs count as misses here."],["Clean & Jerk",3,"1","~88/93/97%",[.88,.93,.97],"Three attempts. Openers are makes on a bad day; press-outs count as misses."]]]};
$("#wlPick").addEventListener("click",e=>{const b=e.target.closest("[data-tpl]");if(!b)return;const d=draftFor(day),T=WLT[b.dataset.tpl];
 if(d.boot!==false){say("You're marked as in the walking boot today, so I didn't add a weightlifting session. Once your ankle's cleared, tap Redo check, untick the boot, and add it.");return}
 if($("#wlRepl").checked)d.ex=d.ex.filter(x=>x.saved||x.sets.some(st=>st.d||String(st.r??"").trim()!==""||st.res));
 let n=0;T[1].forEach(([name,sN,r,pct,ps,c])=>{if(d.ex.some(x=>x.name===name))return;const f=maxFor(name),base=f?+f.m.kg:0;d.ex.push({name,u:"kg",tgt:{s:sN,r,pct,c},rpe:"",saved:false,sets:Array.from({length:sN},(_,k)=>({w:base?Math.round(base*ps[k]):"",r:"",d:false}))});n++});
 use(d);d.wlTpl=b.dataset.tpl;$("#wlPick").open=false;saveDrafts();renderLog();say(n?`${T[0]} added: ${n} lift${n>1?"s":""}. Weights start from your maxes; change any of them.`:"Those lifts are already in today's workout.")});
$("#notes").addEventListener("input",e=>{const d=draftFor(day);d.notes=e.target.value;use(d);saveDrafts()});
$("#srpe").addEventListener("change",e=>{const d=draftFor(day);d.srpe=e.target.value;use(d);saveDrafts()});
$("#finish").addEventListener("click",()=>{if(wlPendingSay(draftFor(day)))return;const d=draftFor(day),list=d.ex.map(exOut).filter(e=>e.sets.length);
if(!list.length&&!curSess()){say("Log reps for at least one set first.");return}
const extra={notes:(d.notes||"").slice(0,2000),fin:1};if(d.srpe)extra.srpe=Number(d.srpe);if(d.start&&wd===today())extra.dur=Math.max(1,Math.round((Date.now()-d.start)/60000));
const s=merged(d,list,extra),btn=$("#finish");btn.disabled=true;
enqueue(async()=>{try{await putSession(s);keepAwake(false);const prs=(s.ex||[]).filter(e=>isPR(e.name,s)).length;delete drafts[day];saveDrafts();touched=false;wd=today();day=nextDay();
say(`Saved ${fmtD(s.date)}, Day ${s.day} · ${s.dayName}${prs?`, with ${prs} PR${prs>1?"s":""}`:""}. Nice work.`);renderAll();openSummary(s)}
catch(e){say("That didn't save. Check your connection and tap Finish again; your sets are still here.")}btn.disabled=false})});

$("#wkPrev").addEventListener("click",()=>{wkOff--;renderCal()});
$("#wkNext").addEventListener("click",()=>{if(wkOff<1){wkOff++;renderCal()}});
$("#cal").addEventListener("click",e=>{const b=e.target.closest("[data-date]");if(b)openDay(b.dataset.date)});
$("#wkSkips").addEventListener("click",async e=>{const b=e.target.closest("[data-unskip]");if(!b)return;const W=weekDoc(addD(wkStart(today()),wkOff*7)),id=b.dataset.unskip;W.skip=W.skip.filter(x=>x!==id);await savePlan(W);say(`${dayLabel(id)} is back in this week's plan.`);const f=$("#wkSkips button")||$("#cal button");if(f)f.focus()});
$("#wkReset").addEventListener("click",async()=>{const W=weekDoc(addD(wkStart(today()),wkOff*7));W.skip=[];W.pin={};W.rest=[];await savePlan(W);say("This week is back to your normal plan.");$("#cal button").focus()});
$("#tdBtns").addEventListener("click",async e=>{const b=e.target.closest("[data-wd]");if(!b)return;const k=+b.dataset.wd,t=new Set(trainDays());if(t.has(k))t.delete(k);else t.add(k);const S=JSON.parse(JSON.stringify(schedDoc()));S.by=S.by||{};S.by[activeProg]=[...t].sort((x,y)=>x-y);plans=[...plans.filter(x=>x.id!=="sched"),S];renderCal();refreshUpNext();const f=$(`#tdBtns [data-wd="${k}"]`);if(f)f.focus();try{await putK("w",S)}catch(_){say("Couldn't save your training days. Try again.")}});
$("#dayDlg").addEventListener("click",async e=>{if(e.target===e.currentTarget){e.currentTarget.close();return}const b=e.target.closest("[data-d]");if(!b||!dayAt)return;const a=b.dataset.d,ds=dayAt,P=weekPlan(wkStart(ds)),o=P.days.find(x=>x.ds===ds),W=P.W;
 if(a!=="sdel"&&daySportDel){daySportDel=null;document.querySelectorAll('#dayIn [data-d="sdel"]').forEach(x=>x.textContent="Delete")}
 if(a==="close"){$("#dayDlg").close();return}
 if(a==="open"){const x=o.ss[0];$("#dayDlg").close();const el=document.getElementById("s_"+x.id);if(el){el.open=true;el.scrollIntoView({block:"start",behavior:"smooth"});const sm=el.querySelector("summary");if(sm)sm.focus()}return}
 if(a==="add"){const x=o.ss[0];$("#dayDlg").close();wd=x.date;day=Number(x.day);touched=true;show("log");renderDays();renderLog();say(`Adding to ${fmtD(x.date)}. Saved exercises update that workout.`);return}
 if(a==="log"){$("#dayDlg").close();const n=o.id&&dayNums().find(k=>dayIdOf(k)===o.id);wd=ds;day=n||nextFor(ds,false);touched=true;show("log");renderDays();renderLog();if(ds!==today())say(`Logging ${fmtD(ds)}.`);return}
 if(a==="undo"&&dayUndo){const U=dayUndo;dayUndo=null;const ok=await savePlan(U);renderDay();dayFocus();dsay(ok?"Undone.":"Couldn't undo that. Try again.");return}
 if(a==="move"||a==="train"){dayMode=dayMode===a?null:a;renderDay();const f=$(`#dayIn [data-d="${a}"]`);if(f)f.focus();return}
 let msg="";const prev=JSON.parse(JSON.stringify(W));
 if(a==="moveto"){const to=b.dataset.to;Object.keys(W.pin).forEach(d=>{if(W.pin[d]===o.id||d===to)delete W.pin[d]});W.pin[to]=o.id;W.rest=W.rest.filter(d=>d!==to);if(!W.rest.includes(ds))W.rest.push(ds);W.skip=W.skip.filter(x=>x!==o.id);msg=`Moved ${dayLabel(o.id)} to ${fmtD(to)}. This day is now a rest day.`}
 else if(a==="pin"){const id=b.dataset.id;Object.keys(W.pin).forEach(d=>{if(W.pin[d]===id||d===ds)delete W.pin[d]});W.pin[ds]=id;W.rest=W.rest.filter(d=>d!==ds);W.skip=W.skip.filter(x=>x!==id);msg=`${dayLabel(id)} is planned for ${fmtD(ds)}.`}
 else if(a==="skip"){if(!W.skip.includes(o.id))W.skip.push(o.id);Object.keys(W.pin).forEach(d=>{if(W.pin[d]===o.id)delete W.pin[d]});msg=`Skipped ${dayLabel(o.id)} this week. Your other workouts fill the open training days.`}
 else if(a==="rest"){delete W.pin[ds];if(!W.rest.includes(ds))W.rest.push(ds);msg=`${fmtD(ds)} is a rest day. Remaining workouts move to your next training days.`}
 else if(a==="unrest"){W.rest=W.rest.filter(d=>d!==ds);msg="Rest day removed."}
 else if(a==="slog"){const m=Math.round(Number($("#dMin").value));if(!(m>0&&m<=600)){dsay("Enter how many minutes, like 60.");$("#dMin").focus();return}if(ds>today()){dsay("That day hasn't happened yet.");return}
  const x={id:"a"+Date.now(),t:Date.now(),date:ds,type:$("#dType").value,min:m};const r=$("#dRpe").value;if(r)x.rpe=Number(r);const nt=$("#dNote").value.trim();if(nt)x.note=nt.slice(0,200);
  dayUndo=null;acts=[x,...acts].sort(byDate);renderDay();renderCal();renderCoach();dayFocus();dsay(`${x.type} logged for ${fmtD(ds)}.`);enqueue(async()=>{try{await putK("a",x)}catch(err){dsay("Couldn't save that activity. Try again.")}});return}
 else if(a==="sdel"){if(daySportDel!==b.dataset.id){daySportDel=b.dataset.id;b.textContent="Tap again to delete";return}const x=acts.find(y=>y.id===b.dataset.id);daySportDel=null;if(!x)return;dayUndo=null;acts=acts.filter(y=>y.id!==x.id);renderDay();renderCal();renderCoach();dayFocus();dsay("Activity deleted.");enqueue(async()=>{try{await dropK("a",x)}catch(err){dsay("Couldn't delete that activity. Try again.")}});return}
 else return;
 dayMode=null;dayUndo=prev;const ok=await savePlan(W);if(!ok)dayUndo=null;renderDay();dayFocus();dsay(ok?msg:"Couldn't save that change. Try again.")});
$("#dayDlg").addEventListener("close",()=>{const ds=dayAt;dayAt=null;dayMode=null;dayUndo=null;$("#dayIn").innerHTML="";if(ds){const b=$(`#cal [data-date="${ds}"]`);if(b)b.focus()}});
$("#histList").addEventListener("click",async e=>{const b=e.target.closest("[data-a]");if(!b)return;const box=b.closest(".acts"),s=sessions[box.dataset.i];
if(b.dataset.a==="edit"&&s){wd=s.date;day=Number(s.day);touched=true;show("log");renderDays();renderLog();say(`Adding to ${fmtD(s.date)}. Saved exercises update that workout.`)}
else if(b.dataset.a==="ask"){box.innerHTML='<span class="hint">Delete this workout for good?</span><button class="danger solid" data-a="yes">Delete</button><button class="ghost" data-a="no">Keep it</button>'}
else if(b.dataset.a==="no")renderHist();
else if(b.dataset.a==="yes"&&s){enqueue(async()=>{try{await dropSession(s.id);say("Workout deleted.")}catch(err){say("Couldn't delete that. Try again.")}renderAll()})}});

$("#exSel").addEventListener("change",drawEx);
$("#bwAdd").addEventListener("click",()=>{const v=Number($("#bwIn").value);if(!(v>60&&v<400)){say("Enter your weight in pounds, like 152.4.");return}
enqueue(async()=>{try{await putBw({date:today(),lb:Math.round(v*10)/10});$("#bwIn").value="";say("Bodyweight logged.")}catch(e){say("Couldn't save that weight. Try again.")}renderProg()})});

var wakeL=null;async function keepAwake(on){try{if(on&&!wakeL&&navigator.wakeLock&&document.visibilityState==="visible"){wakeL=await navigator.wakeLock.request("screen");wakeL.addEventListener("release",()=>{wakeL=null})}else if(!on&&wakeL){await wakeL.release();wakeL=null}}catch(e){wakeL=null}}
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible")tickClock()});
function tickClock(){const d=drafts[day],live=!!(d&&d.start&&wd===today()&&(Date.now()-d.start)<4*3600e3);$("#clock").textContent=live?`Workout time ${Math.floor((Date.now()-d.start)/60000)} min${navigator.wakeLock?" · screen stays on":""}`:"";keepAwake(live&&!$("#log").hidden)}
setInterval(tickClock,20000);

function show(t){requestAnimationFrame(moveInd);document.querySelectorAll(".tabs button").forEach(b=>b.setAttribute("aria-selected",b.dataset.tab===t));["log","hist","prog","coach","help"].forEach(id=>$("#"+id).hidden=id!==t);if(t==="help")renderAcct();if(t==="prog")renderProg();if(t==="coach"){setDates();renderCoach();peekQuota()}if(t==="hist")renderCal();try{window.scrollTo(0,0)}catch(e){}}
document.querySelector(".tabs").addEventListener("click",e=>{const b=e.target.closest("[data-tab]");if(b)show(b.dataset.tab)});

renderAll();
}
