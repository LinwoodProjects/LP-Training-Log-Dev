'use strict';
const $=s=>document.querySelector(s);
const app=$('#app'), modal=$('#modal'), modalContent=$('#modal-content');
const KEY='training-log-habits-dev-v01', DB='training-log-habits-dev-db'; // Separate from live exercise testing.
const VERSION='0.3.0-dev.5'; let monthOffset=0, selectedDate=null, routineDraft=null, choosingSuperset=false;
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=x=>JSON.parse(JSON.stringify(x));
const fmt=n=>Number(n).toLocaleString('en-GB',{maximumFractionDigits:1});
const dateLabel=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const shortDate=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
const dayKey=d=>{const x=new Date(d);return [x.getFullYear(),x.getMonth()+1,x.getDate()].join('-');};
const monday=d=>{let x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x;};
const shift=(d,n)=>{let x=new Date(d);x.setDate(x.getDate()+n);return x;};
const count=w=>w.exercises.reduce((a,e)=>a+e.sets.filter(s=>s.done).length,0);
const exercises=[
 ['bench','Barbell bench press','Chest'],['row','Barbell row','Back'],['ohp','Dumbbell shoulder press','Shoulders'],['pulldown','Lat pulldown','Back'],['curl','Dumbbell biceps curl','Arms'],['triceps','Cable triceps pushdown','Arms'],['incline','Incline dumbbell press','Chest'],['pullup','Pull-up','Back'],['cable-row','Seated cable row','Back'],['lateral','Dumbbell lateral raise','Shoulders'],['hammer','Hammer curl','Arms'],['squat','Barbell squat','Legs'],['rdl','Romanian deadlift','Legs'],['lunge','Reverse lunge','Legs'],['calf','Standing calf raise','Legs'],['stepup','Weighted step-up','Legs'],['legcurl','Leg curl','Legs']
].map(([id,name,group])=>({id,name,group}));
const initialRoutines=[
 {id:'upper-a',name:'Upper Body A',description:'Push / pull',exercises:['bench','row','ohp','pulldown','curl','triceps']},
 {id:'upper-b',name:'Upper Body B',description:'Push / pull',exercises:['incline','pullup','cable-row','lateral','hammer','triceps']},
 {id:'lower',name:'Lower Body',description:'Strength & endurance',exercises:['squat','rdl','lunge','calf','stepup','legcurl']}
].map(r=>({...r,exercises:r.exercises.map(id=>({id,sets:3,reps:8}))}));
const exampleWeights={bench:65,row:55,ohp:20,pulldown:50,curl:12,triceps:25,incline:22,pullup:0,'cable-row':45,lateral:8,hammer:12,squat:75,rdl:65,lunge:16,calf:35,stepup:14,legcurl:35};
function initial(){
 const history=[];const start=monday(new Date());
 for(let i=5;i>=0;i--)for(let j=0;j<3;j++){
   const date=shift(start,-7*i+j*2);date.setHours(10,0,0,0);
   if(date>Date.now()|| (i===0&&j===2))continue;
   const r=initialRoutines[j];
   history.push({id:uid(),routineId:r.id,name:r.name,date:date.toISOString(),duration:46*60,example:true,exercises:r.exercises.map(e=>({id:e.id,name:exercises.find(x=>x.id===e.id).name,sets:Array.from({length:e.sets},(_,k)=>({weight:Math.max(0,exampleWeights[e.id]+(exampleWeights[e.id]?Math.floor((5-i)/2)*2.5:0)),reps:e.reps,done:true}))}))});
 }
 return {schema:1,library:clone(exercises),routines:clone(initialRoutines),history,active:null,restSeconds:90,habits:[]};
}
let state, db=null, persistence='IndexedDB', writeQueue=Promise.resolve(), saveFailed=false, tab='home', selectedExercise='bench', toastTimer, timerTick;
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(new Error('Database blocked'));});}
function dbGet(){return new Promise((res,rej)=>{const q=db.transaction('data').objectStore('data').get(KEY);q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});}
function dbPut(snapshot){return new Promise((res,rej)=>{const t=db.transaction('data','readwrite');t.objectStore('data').put(snapshot,KEY);t.oncomplete=res;t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error);});}
function persist(){
 const snapshot=clone(state);
 writeQueue=writeQueue.catch(()=>{}).then(async()=>{
  try{if(db)await dbPut(snapshot);else localStorage.setItem(KEY,JSON.stringify(snapshot));saveFailed=false;}
  catch(err){saveFailed=true;toast('Could not save locally. Export a backup before closing.');console.error(err);}
 });
 return writeQueue;
}
async function boot(){
 try{db=await openDB();state=await dbGet();}catch(err){db=null;persistence='localStorage';try{state=JSON.parse(localStorage.getItem(KEY));}catch{}}
 if(!state){state=initial();await persist();}else if(!Array.isArray(state.habits)){state.habits=[];await persist();}
 render();const splash=$('#splash');if(splash){setTimeout(()=>{splash.hidden=true;},1200);}if('serviceWorker'in navigator && location.protocol!=='file:') navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('Offline unavailable',e));
}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3600);}
function go(t){tab=t;render();window.scrollTo(0,0);}
function getExercise(id){return state.library.find(e=>e.id===id);}
function sortedHistory(){return [...state.history].sort((a,b)=>new Date(b.date)-new Date(a.date));}
function previous(id){for(const w of sortedHistory()){const e=w.exercises.find(x=>x.id===id&&x.sets.some(s=>s.done));if(e)return {...e,example:w.example};}return null;}
function demoBanner(){return state.history.some(w=>w.example)?'<div class="demo"><span>Example data · not your actual training</span><button class="text-btn" data-action="clear-demo">Remove</button></div>':'';}
function routineTile(r){return `<button class="routine" data-action="view-routine" data-id="${esc(r.id)}"><span class="routine-body"><strong>${esc(r.name)}</strong><span class="sub">${esc(r.description)} · ${r.exercises.length} exercises</span></span><span class="arrow">›</span></button>`;}
function weekStats(){
 const m=monday(new Date());const next=shift(m,7);const week=state.history.filter(w=>new Date(w.date)>=m&&new Date(w.date)<next);
 const days=Array.from({length:7},(_,i)=>{const d=shift(m,i);const done=week.some(w=>dayKey(w.date)===dayKey(d));return `<button data-action="calendar-date" data-id="${dayKey(d)}" class="day ${done?'done':''} ${dayKey(d)===dayKey(new Date())?'today':''}"><span>${['M','T','W','T','F','S','S'][i]}</span><b>${d.getDate()}</b></button>`;}).join('');
 return `<div class="card"><div class="row"><p class="eyebrow">This week</p><span class="sub">${shortDate(m)} – ${shortDate(shift(m,6))}</span></div><div class="week">${days}</div><div class="stats"><div class="stat"><b>${week.length}</b><span>Sessions</span></div><div class="stat"><b>${week.reduce((a,w)=>a+count(w),0)}</b><span>Sets logged</span></div></div>${habitHome()}</div>`;
}
function chart(points,format=fmt){const max=Math.max(1,...points.map(p=>p.value));return `<div class="chart" role="img" aria-label="${esc(points.map(p=>p.label+': '+format(p.value)).join(', '))}">${points.map(p=>`<div class="chart-item"><span class="chart-value">${format(p.value)}</span><div class="chart-bar" style="height:${Math.max(2,p.value/max*77)}%"></div></div>`).join('')}</div><div class="chart-labels">${points.map(p=>`<span>${esc(p.label)}</span>`).join('')}</div>`;}
function home(){
 const last=sortedHistory()[0], next=state.routines[(state.routines.findIndex(r=>r.id===last?.routineId)+1)%state.routines.length];
 return `<p class="eyebrow">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p><h1 class="home-tagline">Embrace the Pain</h1>${demoBanner()}${weekStats()}
 ${state.active?`<div class="card hero"><p class="eyebrow">Workout in progress</p><h2>${esc(state.active.name)}</h2><p class="sub">${count(state.active)} sets completed</p><button class="primary" data-tab="train">Resume workout</button></div>`:next?`<div class="card hero"><p class="eyebrow">Suggested next session</p><div class="row"><div><h2>${esc(next.name)}</h2><p class="sub">${next.exercises.length} exercises · ${next.exercises.reduce((a,e)=>a+e.sets,0)} sets</p></div></div><button class="primary" data-action="start" data-id="${esc(next.id)}">Start workout</button></div>`:''}
 <div class="section-head"><h2>My routines</h2><button class="text-btn" data-action="new-routine">+ New</button></div>${state.routines.map(routineTile).join('')}
 <p class="footer-note">LP.TRN.001 / VER 0.3.0-dev.5 / LOCAL DATA</p>`;
}
function startRoutine(id){
 if(state.active){modal.close();go('train');toast('Resume or finish your current workout first.');return;}
 const r=state.routines.find(x=>x.id===id);
 if(!r)return;
 const hasExamples=state.history.some(w=>w.example);if(hasExamples){showModal(`<h2>Start real training?</h2><p class="settings-note">The example history is fictional. Remove it before logging a real session, so your previous weights and progress are accurate.</p><div class="stack"><button class="primary" data-action="real-start" data-id="${esc(id)}">Remove examples & start</button><button class="secondary" data-action="demo-start" data-id="${esc(id)}">Try a demo workout</button><button class="secondary" data-action="close">Cancel</button></div>`);return;}
 createWorkout(r,false);
}
function createWorkout(r,example){
 state.active={id:uid(),routineId:r.id,name:r.name,date:new Date().toISOString(),example,restUntil:0,exercises:r.exercises.map(e=>{const found=getExercise(e.id);const p=previous(e.id);return {id:e.id,name:found?.name||'Exercise',group:e.group||'',rest:e.rest||0,sets:Array.from({length:e.sets},(_,i)=>({weight:p?.sets[i]?.weight??0,reps:p?.sets[i]?.reps??e.reps,done:false}))};})};
 persist();modal.close();go('train');
}
function editSet(ei,si,field,value){const s=state.active.exercises[ei].sets[si];s[field]=value;persist();}
function timerMarkup(complete=false){return `<div class="timer ${complete?'rest-complete':''}" id="rest-timer"><div><p class="eyebrow" role="status">${complete?'Rest Complete':'Rest timer'}</p><b id="timer-value">${complete?'00:00':'--:--'}</b></div><div class="row"><button data-action="timer-add">+15s</button><button data-action="timer-skip">${complete?'Dismiss':'Skip'}</button></div></div>`;}
function groupMembers(items,g){return items.filter(x=>x.group===g);}
function groupLabel(items,e){const members=groupMembers(items,e.group);return e.group&&members.length>1?`<p class="group-label">Superset · ${members.indexOf(e)+1} of ${members.length}</p>`:'';}
function cleanGroups(items){for(const e of items)if(e.group&&groupMembers(items,e.group).length<2)e.group='';}
function train(){
 if(!state.active)return `<p class="eyebrow">Training</p><h1>Start a workout</h1><p class="sub">Choose a routine to begin logging sets.</p>${demoBanner()}<div class="section-head"><h2>My routines</h2><button class="text-btn" data-action="new-routine">+ New</button></div>${state.routines.map(routineTile).join('')}<button class="secondary" data-action="unplanned">Start unplanned workout</button>`;
 const w=state.active,total=w.exercises.reduce((a,e)=>a+e.sets.length,0),done=count(w);
 return `<p class="eyebrow">${w.example?'Example workout':'Workout in progress'}</p><div class="finish-head"><h1>${esc(w.name)}</h1><button class="primary" data-action="finish">Finish</button></div><div class="working-meta"><span class="sub" id="elapsed">Elapsed 00:00</span></div><div class="row"><p class="sub" id="set-count">${done} of ${total} sets completed</p></div><div class="bar"><span id="workout-bar" style="width:${total?done/total*100:0}%"></span></div><div class="row"><button class="text-btn" data-action="timer-start">Start rest timer</button><button class="text-btn" data-action="add-exercise">+ Exercise</button></div>
 ${w.exercises.map((e,ei)=>{const p=previous(e.id);return `<section class="card exercise ${e.group?'group-block':''}">${groupLabel(w.exercises,e)}<div class="row"><div><h3>${esc(e.name)}</h3><p class="sub">${p?'Previous session'+(p.example?' (example)':''):'No previous sets'}</p></div><button class="text-btn" data-action="remove-exercise" data-e="${ei}" aria-label="Remove ${esc(e.name)}">Remove</button></div><div class="set-table"><span class="th">Set</span><span class="th">Previous</span><span class="th">Reps</span><span class="th">kg</span><span class="th">Done</span>
 ${e.sets.map((s,si)=>`<button class="set-number ${s.done?'done':''}" data-action="set-type" data-e="${ei}" data-s="${si}" aria-label="Set ${si+1}: ${s.type==='warmup'?'warm-up':'working'}. Toggle set type">${s.type==='warmup'?'W':si+1}</button><span class="prev">${p?.sets[si]?.done?p.sets[si].reps+' × '+fmt(p.sets[si].weight):'—'}</span><input type="number" inputmode="numeric" min="1" max="999" step="1" value="${esc(s.reps)}" data-field="reps" data-e="${ei}" data-s="${si}" aria-label="${esc(e.name)} set ${si+1} reps"><input type="number" inputmode="decimal" min="0" max="2000" step="0.25" value="${esc(s.weight)}" data-field="weight" data-e="${ei}" data-s="${si}" aria-label="${esc(e.name)} set ${si+1} weight in kg"><button class="check ${s.done?'checked':''}" data-action="toggle-set" data-e="${ei}" data-s="${si}" aria-pressed="${s.done}" aria-label="Complete ${esc(e.name)} set ${si+1}">✓</button>`).join('')}</div><div class="row"><button class="text-btn" data-action="add-set" data-e="${ei}">+ Add set</button><button class="text-btn" data-action="remove-set" data-e="${ei}" ${e.sets.length<=1?'disabled':''}>− Last set</button></div></section>`;}).join('')}
 <p class="sub">Tap a set number to mark warm-up (W).</p><label class="sub" for="workout-notes">Session notes</label><textarea class="notes" id="workout-notes" placeholder="Optional notes">${esc(w.notes||'')}</textarea><div class="stack"><button class="primary" data-action="finish">Finish workout</button><button class="danger" data-action="discard">Discard workout</button></div>`;
}
function calendarMarkup(all){
 const now=new Date(), first=new Date(now.getFullYear(),now.getMonth()+monthOffset,1),start=monday(first);
 const dayCount=Math.ceil(((first.getDay()+6)%7+new Date(first.getFullYear(),first.getMonth()+1,0).getDate())/7)*7;
 return `<section class="card"><div class="row calendar-controls"><button class="text-btn" data-action="calendar-prev" aria-label="Previous month">‹</button><h2 class="calendar-title">${first.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h2><button class="text-btn" data-action="calendar-next" aria-label="Next month">›</button></div><div class="month-grid">${['M','T','W','T','F','S','S'].map(d=>`<span class="calendar-label">${d}</span>`).join('')}${Array.from({length:dayCount},(_,i)=>{const d=shift(start,i),key=dayKey(d),done=all.some(w=>dayKey(w.date)===key);return `<button class="calendar-day ${done?'done':''} ${key===dayKey(now)?'today':''} ${key===selectedDate?'selected':''} ${d.getMonth()!==first.getMonth()?'other':''}" data-action="calendar-date" data-id="${key}" aria-label="${dateLabel(d)}${done?', workout recorded':''}" aria-pressed="${key===selectedDate}">${d.getDate()}</button>`;}).join('')}</div><div class="row"><span class="sub">Green = recorded workout</span><button class="text-btn" data-action="calendar-clear">All dates</button></div></section>`;
}
function history(){
 const all=sortedHistory(),h=selectedDate?all.filter(w=>dayKey(w.date)===selectedDate):all;
 return `<p class="eyebrow">Your training record</p><h1>History</h1><p class="sub">${all.length} recorded sessions</p>${demoBanner()}${calendarMarkup(all)}${habitHistory()}<div class="section-head"><h2>${selectedDate?dateLabel(new Date(...selectedDate.split('-').map((n,i)=>Number(n)-(i===1?1:0)))):'Completed workouts'}</h2><button class="text-btn" data-action="csv">Export CSV</button></div>${h.length?h.map(w=>`<details class="card history-card"><summary><div><h3>${esc(w.name)} ${w.example?'<span class="tag">Example</span>':''}</h3><p class="sub">${dateLabel(w.date)} · ${count(w)} sets</p></div><span class="arrow">›</span></summary><div class="history-detail">${w.notes?'<p>Notes: '+esc(w.notes)+'</p>':''}${w.exercises.map(e=>`<p><strong>${esc(e.name)}</strong><br><span class="muted">${e.sets.filter(s=>s.done).map(s=>(s.type==='warmup'?'W · ':'')+fmt(s.weight)+' kg × '+s.reps).join(' · ')}</span></p>`).join('')}<div class="row"><button class="text-btn" data-action="edit-history" data-id="${esc(w.id)}">Edit session</button><button class="text-btn" data-action="delete-history" data-id="${esc(w.id)}">Delete session</button></div></div></details>`).join(''):'<div class="empty">No completed workouts'+(selectedDate?' on this date':' yet')+'.</div>'}`;
}
function progress(){
 const known=[...state.library,...[...new Map(sortedHistory().flatMap(w=>w.exercises).filter(e=>!getExercise(e.id)).map(e=>[e.id,{id:e.id,name:e.name+' (removed)'}])).values()]]; if(!known.some(e=>e.id===selectedExercise))selectedExercise=known[0]?.id;
 const points=sortedHistory().reverse().flatMap(w=>{const sets=w.exercises.filter(e=>e.id===selectedExercise).flatMap(e=>e.sets.filter(s=>s.done));return sets.length?[{date:w.date,sets,example:w.example,label:shortDate(w.date),value:Math.max(...sets.map(s=>Number(s.weight)))}]:[];});
 const all=points.flatMap(p=>p.sets);const max=all.length?Math.max(...all.map(s=>Number(s.weight))):0;
 const best=all.reduce((a,s)=>Number(s.weight)>a.weight||(Number(s.weight)===a.weight&&Number(s.reps)>a.reps)?{weight:Number(s.weight),reps:Number(s.reps)}:a,{weight:0,reps:0});
 return `<p class="eyebrow">Performance</p><h1>Progress</h1><p class="sub">Track external load and completed sets over time.</p>${demoBanner()}<label class="sub" for="exercise-select">Exercise</label><select id="exercise-select" class="progress-select">${known.map(e=>`<option value="${esc(e.id)}" ${e.id===selectedExercise?'selected':''}>${esc(e.name)}</option>`).join('')}</select>
 ${points.length?`<div class="card"><p class="eyebrow">Heaviest logged set</p><div class="row"><h1 style="margin:6px 0 0">${fmt(max)} kg</h1><span class="tag ${points.some(p=>p.example)?'':'pr'}">${points.some(p=>p.example)?'Includes examples':'Personal record'}</span></div><p class="sub">${best.reps} reps at this weight</p></div><div class="card"><h3>Maximum weight per session</h3><p class="sub">Last ${Math.min(8,points.length)} sessions · kg</p>${chart(points.slice(-8))}</div><div class="card"><div class="stats" style="border:none;padding:0"><div class="stat"><b>${points.length}</b><span>Sessions</span></div><div class="stat"><b>${all.length}</b><span>Sets</span></div></div></div>`:'<div class="empty">No completed sets for this exercise yet.</div>'}
 <p class="sub">For bodyweight exercises, enter added weight or 0 kg.</p>`;
}
function render(){
 clearInterval(timerTick);app.innerHTML=({home,train,history,progress,habits}[tab]||home)();
 document.querySelectorAll('.tabs button').forEach(b=>{const active=b.dataset.tab===tab;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');});
 $('#timer-slot').innerHTML='';updateTimer();if(state.active)timerTick=setInterval(updateTimer,250);
}
function updateSummary(){const w=state.active,done=count(w),total=w.exercises.reduce((a,e)=>a+e.sets.length,0);const sc=$('#set-count');if(sc){sc.textContent=done+' of '+total+' sets completed';$('#workout-bar').style.width=(total?done/total*100:0)+'%';}}
function updateTimer(){
 const w=state.active, slot=$('#timer-slot');if(!slot)return;
 if(!w){slot.innerHTML='';return;}
 const elapsed=$('#elapsed');if(elapsed){const sec=Math.max(0,Math.floor((Date.now()-Date.parse(w.date))/1000));elapsed.textContent='Elapsed '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');}
 if(!w.restUntil){slot.innerHTML='';return;}
 const rest=Math.max(0,Math.ceil((w.restUntil-Date.now())/1000)), complete=rest===0;
 const mode=complete?'complete':'active';
 if(slot.dataset.mode!==mode||!slot.innerHTML){slot.innerHTML=timerMarkup(complete);slot.dataset.mode=mode;}
 $('#timer-value').textContent=String(Math.floor(rest/60)).padStart(2,'0')+':'+String(rest%60).padStart(2,'0');
}
// Habits: additive, local-date keyed records. No workout data is changed.
let habitView=null, habitMonth=0, showArchived=false, habitReordering=false, habitReturn='habits';
const HABIT_WEEKDAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const localDate=d=>{const day=new Date(d);return [day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');};
const fromLocal=k=>{const [y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d,12);};
const todayKey=()=>localDate(new Date());
const dayIndex=k=>(fromLocal(k).getDay()+6)%7;
function validDay(k){return typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k)&&localDate(fromLocal(k))===k;}
function validSchedule(h){return h.frequency==='scheduled'?Array.isArray(h.weekdays)&&h.weekdays.length===h.target&&new Set(h.weekdays).size===h.weekdays.length&&h.weekdays.every(d=>Number.isInteger(d)&&d>=0&&d<=6):['daily','weekly'].includes(h.frequency)&&(h.frequency!=='daily'||h.target===7);}
function validHabits(h){return Array.isArray(h)&&new Set(h.map(x=>x?.id)).size===h.length&&h.every(x=>x&&typeof x.id==='string'&&typeof x.name==='string'&&x.name.trim().length>0&&x.name.length<=70&&Number.isInteger(x.target)&&x.target>=1&&x.target<=7&&validSchedule(x)&&validDay(x.start)&&typeof x.archived==='boolean'&&Array.isArray(x.days)&&new Set(x.days).size===x.days.length&&x.days.every(d=>validDay(d)&&d>=x.start));}
function habitData(){return state.habits||[];}
const activeHabits=()=>habitData().filter(h=>!h.archived);
const findHabit=id=>habitData().find(h=>h.id===id);
function weekDays(date=new Date()){const m=monday(date);return Array.from({length:7},(_,i)=>localDate(shift(m,i)));}
function scheduledOn(h,k){return k>=h.start&&(h.frequency!=='scheduled'||h.weekdays.includes(dayIndex(k)));}
function weekCount(h,date=new Date()){return weekDays(date).filter(d=>scheduledOn(h,d)&&h.days.includes(d)).length;}
function habitWeekTarget(h,date=new Date()){return h.frequency==='weekly'?h.target:weekDays(date).filter(d=>scheduledOn(h,d)).length;}
function dueToday(h){return !h.archived&&scheduledOn(h,todayKey());}
function goalLabel(h){if(h.frequency==='weekly')return h.target+' flexible days';if(h.frequency==='daily'||h.weekdays.length===7)return 'Daily';return [...h.weekdays].sort((a,b)=>a-b).map(i=>HABIT_WEEKDAYS[i]).join(' · ');}
function streak(h,date=new Date()){
 const today=localDate(date), done=new Set(h.days);
 if(h.frequency!=='weekly'){
  let d=fromLocal(today),n=0;if(!done.has(today))d=shift(d,-1);
  while(localDate(d)>=h.start){const k=localDate(d);if(scheduledOn(h,k)){if(!done.has(k))break;n++;}d=shift(d,-1);}return n;
 }
 let d=monday(date),n=0;if(weekCount(h,d)<h.target)d=shift(d,-7);
 while(localDate(shift(d,6))>=h.start&&weekCount(h,d)>=h.target){n++;d=shift(d,-7);}return n;
}
function toggleHabit(id,k=todayKey()){
 const h=findHabit(id);if(!h||h.archived||!validDay(k)||k<h.start||k>todayKey()||(!scheduledOn(h,k)&&!h.days.includes(k)))return false;
 h.days=h.days.includes(k)?h.days.filter(x=>x!==k):[...h.days,k].sort();persist();return true;
}
function habitStatus(h,k){
 if(h.days.includes(k))return 'logged';
 if(!scheduledOn(h,k))return 'off';
 return k>todayKey()?'unavailable':'pending';
}
const habitStatusLabel={logged:'logged',off:'not scheduled',unavailable:'future date',pending:'not logged'};
function habitHome(){
 const all=activeHabits().filter(dueToday),done=all.filter(h=>h.days.includes(todayKey())).length;
 const status=!activeHabits().length?'Set up your habits':all.length?done+' of '+all.length+' scheduled for today':'None scheduled today';
 const label=all.length?done+' of '+all.length+' scheduled habits completed today':status;
 return `<button class="habit-home-summary" data-tab="habits" aria-label="Habits: ${esc(label)}. Open Habit Log"><span><strong>Habits</strong> – ${status}</span><span class="arrow" aria-hidden="true">›</span></button>`;
}
function habitRow(h,i,len){
 const today=todayKey(), checked=h.days.includes(today), count=weekCount(h), target=habitWeekTarget(h);
 const title=`<button class="habit-detail-button" data-action="habit-view" data-id="${esc(h.id)}"><strong>${esc(h.name)}</strong><span class="sub">${count}/${target} this week</span></button>`;
 if(habitReordering)return `<article class="habit-row habit-reorder-row">${title}<div class="row habit-reorder-actions"><button class="secondary" data-action="habit-up" data-id="${esc(h.id)}" aria-label="Move ${esc(h.name)} up" ${i===0?'disabled':''}>↑</button><button class="secondary" data-action="habit-down" data-id="${esc(h.id)}" aria-label="Move ${esc(h.name)} down" ${i===len-1?'disabled':''}>↓</button></div></article>`;
 return `<article class="habit-row ${checked?'habit-logged':''}">${title}<div class="habit-week" aria-label="This week">${weekDays().map((k,j)=>{const status=habitStatus(h,k);return `<span class="habit-week-day"><span class="habit-day-label">${HABIT_WEEKDAYS[j][0]}</span><span class="habit-mark ${status} ${k===today?'today':''}" title="${dateLabel(fromLocal(k))}: ${habitStatusLabel[status]}" aria-label="${dateLabel(fromLocal(k))}: ${habitStatusLabel[status]}"></span></span>`;}).join('')}</div><button class="habit-check ${checked?'checked':''}" data-action="habit-today" data-id="${esc(h.id)}" aria-label="${checked?'Undo':dueToday(h)?'Log':'Not scheduled:'} ${esc(h.name)} today" aria-pressed="${checked}" ${!dueToday(h)&&!checked?'disabled':''} ><svg class="habit-check-corners" viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false"><path d="M3 13V3H13 M35 3H45V13 M45 35V45H35 M13 45H3V35"/></svg><span class="habit-check-glyph" aria-hidden="true">${checked?'✓':dueToday(h)?'✓':'–'}</span></button></article>`;
}
function moveHabit(id,offset){
 const all=habitData(),active=activeHabits(),i=active.findIndex(h=>h.id===id),j=i+offset;if(i<0||j<0||j>=active.length)return false;
 const a=all.indexOf(active[i]),b=all.indexOf(active[j]);[all[a],all[b]]=[all[b],all[a]];persist();return true;
}
function habits(){
 if(habitView){const h=findHabit(habitView);if(h)return habitDetail(h);habitView=null;}
 const list=activeHabits();
 return `<div class="habit-heading"><h1>Habit Log</h1><button class="primary habit-add" data-action="habit-new">+ New</button></div>
 ${state.habitExamples?'<div class="demo"><span>Illustrative habit data · preview only</span></div>':''}<div class="section-head habit-list-head"><span class="sub">${shortDate(monday(new Date()))} – ${shortDate(shift(monday(new Date()),6))}</span>${list.length>1?`<button class="text-btn" data-action="habit-reorder">${habitReordering?'Done':'Reorder'}</button>`:''}</div>
 ${list.length?`<div class="habit-list">${list.map((h,i)=>habitRow(h,i,list.length)).join('')}</div>`:'<div class="empty">No habits yet. Create your first habit and choose its weekdays.</div>'}
 ${habitData().some(h=>h.archived)?`<button class="text-btn" data-action="habit-archive-list">${showArchived?'Hide':'Show'} archived habits (${habitData().filter(h=>h.archived).length})</button>`:''}
 ${showArchived?habitData().filter(h=>h.archived).map(h=>`<button class="routine" data-action="habit-view" data-id="${esc(h.id)}"><span class="routine-body"><strong>${esc(h.name)}</strong><span class="sub">Archived · ${h.days.length} logged days</span></span><span class="arrow">›</span></button>`).join(''):''}`;
}
function monthHabitKeys(date){
 const first=new Date(date.getFullYear(),date.getMonth(),1),n=new Date(date.getFullYear(),date.getMonth()+1,0).getDate(),offset=(first.getDay()+6)%7;
 const total=Math.ceil((offset+n)/7)*7;
 return Array.from({length:total},(_,i)=>i<offset||i>=offset+n?null:localDate(new Date(first.getFullYear(),first.getMonth(),i-offset+1)));
}
function habitHistory(){
 const now=new Date(),date=new Date(now.getFullYear(),now.getMonth()+monthOffset,1),keys=monthHabitKeys(date),valid=keys.filter(Boolean);
 const list=habitData().filter(h=>h.archived?valid.some(k=>h.days.includes(k)):valid.some(k=>k>=h.start));
 if(!list.length)return `<section class="card habit-history"><h2>Habit history</h2><p class="sub">No habits recorded for ${date.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}.</p></section>`;
 const label=date.toLocaleDateString('en-GB',{month:'long',year:'numeric'});
 return `<section class="card habit-history"><div class="row habit-history-heading"><div><h2>Habit history</h2><p class="sub">${label}${state.habitExamples?' · example data':''}</p></div></div>
 <div class="habit-history-table"><div class="habit-history-header"><span></span><div class="habit-month-grid">${HABIT_WEEKDAYS.map(d=>`<span class="habit-day-label">${d[0]}</span>`).join('')}</div></div>
 ${list.map(h=>{const logged=valid.filter(k=>h.days.includes(k)).length;return `<div class="habit-history-row"><button class="habit-detail-button" data-action="habit-history-view" data-id="${esc(h.id)}"><strong>${esc(h.name)}</strong><span class="sub">${logged} day${logged!==1?'s':''}${h.archived?' · Archived':''}</span></button><div class="habit-month-grid" aria-label="${esc(h.name)}: ${label}">${keys.map(k=>{if(!k)return '<span class="habit-month-blank"></span>';const status=habitStatus(h,k);return `<span class="habit-month-cell ${status} ${k===todayKey()?'today':''}" title="${dateLabel(fromLocal(k))}: ${habitStatusLabel[status]}" aria-label="${dateLabel(fromLocal(k))}: ${habitStatusLabel[status]}"></span>`;}).join('')}</div></div>`;}).join('')}</div><div class="habit-history-legend sub"><span class="habit-mark logged"></span> Logged <span class="habit-mark pending"></span> Not logged <span class="habit-mark off"></span> Not scheduled</div><p class="sub">Use the calendar month above. Tap a habit to review its dates.</p></section>`;
}
function habitDetail(h){
 const now=new Date(), today=todayKey(), first=new Date(now.getFullYear(),now.getMonth()+habitMonth,1), keys=monthHabitKeys(first);
 const period=h.frequency==='weekly'?'weeks':'scheduled days', metric=streak(h),week=weekCount(h),total=h.days.length;
 return `<button class="text-btn habit-back" data-action="habit-back">‹ ${habitReturn==='history'?'History':'All habits'}</button><div class="habit-heading"><div><p class="eyebrow">${h.archived?'Archived':goalLabel(h)}</p><h1>${esc(h.name)}</h1></div><button class="secondary habit-add" data-action="habit-edit" data-id="${esc(h.id)}">Edit</button></div>
 <div class="card"><div class="habit-stat-grid"><div><b>${week}/${habitWeekTarget(h)}</b><span>This week</span></div><div><b>${metric}</b><span>Streak · ${period}</span></div><div><b>${total}</b><span>Logged days</span></div></div></div>
 <section class="card"><div class="row calendar-controls"><button class="text-btn" data-action="habit-prev" aria-label="Previous habit month">‹</button><h2 class="calendar-title">${first.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</h2><button class="text-btn" data-action="habit-next" aria-label="Next habit month" ${habitMonth>=0?'disabled':''}>›</button></div>
 <div class="month-grid habit-calendar">${HABIT_WEEKDAYS.map(d=>`<span class="calendar-label">${d}</span>`).join('')}${keys.map(k=>{if(!k)return '<span></span>';const status=habitStatus(h,k),checked=status==='logged',allowed=!h.archived&&k>=h.start&&k<=today&&(scheduledOn(h,k)||checked);return `<button class="calendar-day ${checked?'done':''} ${status==='off'?'habit-off':''} ${k===today?'today':''}" data-action="habit-day" data-id="${esc(h.id)}" data-date="${k}" aria-label="${dateLabel(fromLocal(k))}, ${habitStatusLabel[status]}" aria-pressed="${checked}" ${allowed?'':'disabled'}>${fromLocal(k).getDate()}</button>`;}).join('')}</div><div class="habit-history-legend sub"><span class="habit-mark logged"></span> Logged <span class="habit-mark pending"></span> Not logged <span class="habit-mark off"></span> Not scheduled</div><p class="sub">${h.archived?'Read-only while archived.':'Tap an eligible date to log or undo it.'}</p></section>
 ${h.archived?`<button class="secondary" data-action="habit-unarchive" data-id="${esc(h.id)}">Restore habit</button>`:`<button class="secondary" data-action="habit-archive" data-id="${esc(h.id)}">Archive habit</button>`}`;
}
function habitEditor(id){
 const h=findHabit(id),values=h||{name:'',start:todayKey()},chosen=!h||h.frequency==='daily'?[0,1,2,3,4,5,6]:h.frequency==='scheduled'?h.weekdays:[];
 showModal(`<h2>${h?'Edit':'New'} habit</h2><form id="habit-form"><label for="habit-name">Habit</label><input id="habit-name" maxlength="70" required placeholder="e.g. Morning yoga" value="${esc(values.name)}"><div class="row habit-schedule-heading"><label>Applicable days</label><div class="row"><button type="button" class="text-btn" data-action="habit-all-days">All</button><button type="button" class="text-btn" data-action="habit-clear-days">Clear</button></div></div><div class="habit-weekday-picker">${HABIT_WEEKDAYS.map((d,i)=>`<label class="habit-weekday-choice"><input id="habit-weekday-${i}" type="checkbox" value="${i}" ${chosen.includes(i)?'checked':''}><span>${d}</span></label>`).join('')}</div>${h?.frequency==='weekly'?'<p class="settings-note">Previously flexible. Choose the specific days you want to track; existing logs are retained.</p>':''}<label for="habit-start">Start date</label><input id="habit-start" type="date" max="${todayKey()}" value="${values.start}" required ${h?.days.length?'disabled':''}><div class="stack"><button type="submit" class="primary">Save habit</button><button type="button" class="secondary" data-action="close">Cancel</button></div></form>`,true);
 $('#habit-form').onsubmit=ev=>{ev.preventDefault();const name=$('#habit-name').value.trim(), weekdays=HABIT_WEEKDAYS.map((_,i)=>i).filter(i=>$('#habit-weekday-'+i).checked),start=h?.days.length?h.start:$('#habit-start').value;
  const candidate={id:h?.id||uid(),name,frequency:'scheduled',target:weekdays.length,weekdays,start,archived:h?.archived||false,days:h?.days||[]};
  if(!validHabits([candidate])||start>todayKey()){toast('Enter a name, at least one applicable day and valid start date.');return;}
  if(!state.habits)state.habits=[];state.habits=h?state.habits.map(x=>x.id===id?candidate:x):[...state.habits,candidate];persist();modal.close();render();toast('Habit saved');
 };
}

function showModal(html,habitEditor=false){modal.classList.toggle("habit-editor-dialog",habitEditor);modalContent.innerHTML=html;if(!modal.open)modal.showModal();}
function confirmModal(title,desc,action,id='',e=''){showModal(`<h2>${esc(title)}</h2><p class="settings-note">${esc(desc)}</p><div class="stack"><button class="danger" data-action="${action}" data-id="${esc(id)}" data-e="${esc(e)}">Confirm</button><button class="secondary" data-action="close">Cancel</button></div>`);}
function routineDetail(id){const r=state.routines.find(x=>x.id===id);if(!r)return;showModal(`<p class="eyebrow">Routine</p><h2>${esc(r.name)}</h2><p class="sub">${esc(r.description)}</p><div class="history-detail">${r.exercises.map(e=>`<p class="row"><strong>${e.group?'Superset · ':''}${esc(getExercise(e.id)?.name||'Exercise')}</strong><span class="sub">${e.sets} × ${e.reps}</span></p>`).join('')}</div><div class="stack"><button class="primary" data-action="start" data-id="${esc(r.id)}">Start workout</button><button class="secondary" data-action="edit-routine" data-id="${esc(r.id)}">Edit routine</button><button class="secondary" data-action="close">Close</button></div>`);}
function routineEditor(id){
 const r=state.routines.find(x=>x.id===id);choosingSuperset=false;routineDraft=r?clone(r):{id:null,name:'',description:'',exercises:[]};drawRoutineDraft();
}
function readDraft(){
 const f=$('#routine-form');if(!f)return;routineDraft.name=$('#routine-name').value;routineDraft.description=$('#routine-desc').value;
 routineDraft.exercises.forEach((x,i)=>{x.sets=Number($('#sets-'+i).value);x.reps=Number($('#reps-'+i).value);x.rest=Number($('#rest-'+i).value);});
}
function drawRoutineDraft(){
 const r=routineDraft;
 showModal(`<h2>${r.id?'Edit':'New'} routine</h2><form id="routine-form"><label for="routine-name">Name</label><input id="routine-name" required maxlength="65" value="${esc(r.name)}"><label for="routine-desc">Description</label><input id="routine-desc" maxlength="80" value="${esc(r.description)}"><div class="section-head"><h3>Exercises</h3><button type="button" class="text-btn" data-action="superset-select" ${r.exercises.filter(e=>!e.group).length<2?'disabled':''}>+ Create superset</button></div>${choosingSuperset?`<div class="superset-picker"><strong>Select exercises to link</strong><p class="sub">Choose at least two with matching sets and rest.</p>${r.exercises.filter(e=>!e.group).map(e=>`<label class="superset-choice"><input type="checkbox" name="superset-member" value="${esc(e.id)}"> ${esc(getExercise(e.id)?.name||'Exercise')}</label>`).join('')}<div class="row"><button type="button" class="primary" data-action="superset-create">Link exercises</button><button type="button" class="text-btn" data-action="superset-cancel">Cancel</button></div></div>`:''}${r.exercises.map((x,i)=>`<div class="editor-item ${x.group?'group-block':''}">${groupLabel(r.exercises,x)}<div class="row"><strong>${esc(getExercise(x.id)?.name||'Exercise')}</strong><span class="sub">${i+1}</span></div><div class="editor-fields"><div><label for="sets-${i}">Sets</label><input id="sets-${i}" type="number" min="1" max="20" required value="${x.sets}"></div><div><label for="reps-${i}">Reps</label><input id="reps-${i}" type="number" min="1" max="999" required value="${x.reps}"></div></div><label for="rest-${i}">Rest after set / round (seconds; 0 = default)</label><input id="rest-${i}" type="number" min="0" max="600" value="${x.rest||0}"><div class="editor-actions">${x.group?`<button type="button" class="text-btn" data-action="superset-unlink" data-e="${i}">Unlink</button>`:''}<button type="button" class="text-btn" data-action="draft-up" data-e="${i}" ${i===0?'disabled':''} aria-label="Move exercise up">↑</button><button type="button" class="text-btn" data-action="draft-down" data-e="${i}" ${i===r.exercises.length-1?'disabled':''} aria-label="Move exercise down">↓</button><button type="button" class="text-btn" data-action="draft-remove" data-e="${i}">Remove</button></div></div>`).join('')}<label for="draft-exercise">Add exercise</label><div class="row"><select id="draft-exercise">${state.library.filter(x=>!r.exercises.some(e=>e.id===x.id)).map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('')}</select><button type="button" class="text-btn" data-action="draft-add">+ Add</button></div><p class="settings-note">Linked exercises are performed together. Rest starts after all exercises in that round are completed.</p><div class="stack"><button class="primary" type="submit">Save routine</button>${r.id?`<button class="secondary" type="button" data-action="duplicate-routine" data-id="${esc(r.id)}">Duplicate routine</button><button class="danger" type="button" data-action="delete-routine" data-id="${esc(r.id)}">Delete routine</button>`:''}<button type="button" class="secondary" data-action="close">Cancel</button></div></form>`);
 $('#routine-form').onsubmit=ev=>{ev.preventDefault();readDraft();const newR=clone(routineDraft);newR.name=newR.name.trim();if(!newR.name||!newR.exercises.length){toast('Enter a name and add at least one exercise.');return;}
 const groups=[...new Set(newR.exercises.map(x=>x.group).filter(Boolean))];for(const g of groups){const items=newR.exercises.filter(x=>x.group===g);if(items.length<2||items.some(x=>x.sets!==items[0].sets||x.rest!==items[0].rest)){toast('Each superset needs at least two exercises with matching sets and rest.');return;}}
 // Keep linked exercises adjacent, preserving the first group's position and internal order.
 const ordered=[],seen=new Set();for(const e of newR.exercises){if(!e.group)ordered.push(e);else if(!seen.has(e.group)){seen.add(e.group);ordered.push(...newR.exercises.filter(x=>x.group===e.group));}}newR.exercises=ordered;
 if(newR.id)state.routines=state.routines.map(x=>x.id===newR.id?newR:x);else{newR.id=uid();state.routines.push(newR);}persist();modal.close();render();toast('Routine saved');};
}
function settings(){showModal(`<h2>Settings</h2><p class="settings-note">LP.TRN.001 / VER 0.3.0-dev.5 · ${esc(persistence)} storage. Your workout and habit records remain in this separate development build. No account or cloud sync.</p><label for="rest-seconds">Default rest (seconds)</label><input id="rest-seconds" type="number" min="15" max="600" step="15" value="${state.restSeconds}"><div class="stack"><button class="primary" data-action="save-settings">Save settings</button><button class="secondary" data-action="library">Exercise library</button><button class="secondary" data-action="backup">Export JSON backup</button><button class="secondary" data-action="restore">Restore JSON backup</button><button class="secondary" data-action="csv">Export CSV</button>${state.history.some(w=>w.example)?'<button class="secondary" data-action="clear-demo">Remove example history</button>':''}<button class="secondary" data-action="close">Close</button></div><p class="small-link">Back up regularly. Clearing browser data or changing devices can remove your records.</p>`);}
function libraryEditor(){showModal(`<h2>Exercise library</h2><div class="history-detail">${state.library.map(e=>`<div class="library-row"><div><strong>${esc(e.name)}</strong><p class="sub">${esc(e.group)}</p></div><button type="button" class="text-btn delete-exercise" data-action="delete-library-exercise" data-id="${esc(e.id)}" aria-label="Delete ${esc(e.name)}">Delete</button></div>`).join('')}</div><form id="exercise-form"><label for="new-ex-name">New exercise</label><input id="new-ex-name" required maxlength="80" placeholder="Exercise name"><label for="new-ex-group">Muscle group / category</label><input id="new-ex-group" maxlength="50" placeholder="e.g. Core"><div class="stack"><button class="primary" type="submit">Add exercise</button><button class="secondary" type="button" data-action="settings">Back</button></div></form>`);$('#exercise-form').onsubmit=ev=>{ev.preventDefault();const name=$('#new-ex-name').value.trim(),group=$('#new-ex-group').value.trim()||'Other';if(!name)return;if(state.library.some(e=>e.name.toLowerCase()===name.toLowerCase())){toast('That exercise already exists.');return;}state.library.push({id:uid(),name,group});persist();libraryEditor();toast('Exercise added');};}
function download(name,contents,mime){const url=URL.createObjectURL(new Blob([contents],{type:mime}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function csv(){const rows=[['date','routine','example','exercise','set','weight_kg','reps','set_type']];sortedHistory().reverse().forEach(w=>w.exercises.forEach(e=>e.sets.forEach((s,i)=>{if(s.done)rows.push([w.date,w.name,w.example?'yes':'no',e.name,i+1,s.weight,s.reps,s.type||'working']);})));download('training-log.csv',rows.map(r=>r.map(x=>'"'+String(x).replace(/^[=+\-@\t\r]/,"'$&").replace(/"/g,'""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');}
function validBackup(x){const str=v=>typeof v==='string';const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;const validSet=s=>s&&num(s.weight,0,2000)&&num(s.reps,1,999)&&Number.isInteger(s.reps)&&typeof s.done==='boolean'&&(!s.type||['warmup','working'].includes(s.type));const work=w=>w&&str(w.id)&&str(w.name)&&str(w.routineId)&&Number.isFinite(Date.parse(w.date))&&typeof w.example==='boolean'&&Array.isArray(w.exercises)&&w.exercises.every(e=>e&&str(e.id)&&str(e.name)&&Array.isArray(e.sets)&&e.sets.length>0&&e.sets.every(validSet));return x&&x.schema===1&&(x.habits===undefined||validHabits(x.habits))&&num(x.restSeconds,15,600)&&Array.isArray(x.library)&&x.library.every(e=>e&&str(e.id)&&str(e.name)&&str(e.group))&&Array.isArray(x.routines)&&x.routines.every(r=>r&&str(r.id)&&str(r.name)&&str(r.description)&&Array.isArray(r.exercises)&&r.exercises.length>0&&r.exercises.every(e=>e&&x.library.some(l=>l.id===e.id)&&Number.isInteger(e.sets)&&num(e.sets,1,20)&&Number.isInteger(e.reps)&&num(e.reps,1,999)))&&Array.isArray(x.history)&&x.history.every(work)&&(x.active===null||(work(x.active)&&num(x.active.restUntil,0,Number.MAX_SAFE_INTEGER)));}
function historyEditor(id){
 const w=state.history.find(x=>x.id===id);if(!w)return;const draft=clone(w);
 showModal(`<h2>Edit session</h2><form id="history-form"><p class="sub">${dateLabel(w.date)}</p><label for="hist-name">Name</label><input id="hist-name" required maxlength="80" value="${esc(w.name)}">${draft.exercises.map((e,ei)=>`<div class="editor-item"><strong>${esc(e.name)}</strong><div class="split"><span class="sub">Reps</span><span class="sub">Weight (kg)</span></div>${e.sets.map((s,si)=>`<div class="split"><input id="hr-${ei}-${si}" aria-label="Set ${si+1} reps" type="number" min="1" max="999" required value="${s.reps}"><input id="hw-${ei}-${si}" aria-label="Set ${si+1} weight" type="number" min="0" max="2000" step="0.25" required value="${s.weight}"></div>`).join('')}</div>`).join('')}<label for="hist-notes">Session notes</label><textarea id="hist-notes">${esc(w.notes||'')}</textarea><div class="stack"><button class="primary" type="submit">Save changes</button><button class="secondary" type="button" data-action="close">Cancel</button></div></form>`);
 $('#history-form').onsubmit=ev=>{ev.preventDefault();draft.name=$('#hist-name').value.trim();draft.notes=$('#hist-notes').value;if(!draft.name)return;draft.exercises.forEach((e,ei)=>e.sets.forEach((s,si)=>{s.weight=Number($('#hw-'+ei+'-'+si).value);s.reps=Number($('#hr-'+ei+'-'+si).value);}));state.history=state.history.map(x=>x.id===id?draft:x);persist();modal.close();render();toast('Session updated');};
}
function restore(){showModal('<h2>Restore backup</h2><p class="settings-note">Restoring replaces all local routines, records and the current workout. A backup containing habits also replaces those; older training-only backups retain existing habits. Export a backup first.</p><input type="file" id="restore-file" accept=".json,application/json"><div class="stack"><button class="danger" data-action="restore-confirm">Replace local data</button><button class="secondary" data-action="settings">Cancel</button></div>');}
function clearExamples(){state.history=state.history.filter(w=>!w.example);if(state.active?.example)state.active=null;persist();}
document.addEventListener('input',ev=>{if(ev.target.id==='workout-notes'&&state?.active){state.active.notes=ev.target.value;persist();}});
document.addEventListener('change',ev=>{const el=ev.target;if(el.id==='workout-notes'){state.active.notes=el.value;persist();}if(el.id==='exercise-select'){selectedExercise=el.value;render();}if(el.matches('input[data-field]')){const max=el.dataset.field==='weight'?2000:999;const min=el.dataset.field==='weight'?0:1;let n=el.value===''?NaN:Number(el.value);if(!Number.isFinite(n)||n<min||n>max||(el.dataset.field==='reps'&&!Number.isInteger(n))){el.value=state.active.exercises[el.dataset.e].sets[el.dataset.s][el.dataset.field];toast('Enter a valid '+el.dataset.field);return;}editSet(+el.dataset.e,+el.dataset.s,el.dataset.field,n);updateSummary();}});
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled||!state)return;
 if(b.dataset.tab){if(b.dataset.tab==='habits'){habitView=null;habitReturn='habits';habitReordering=false;}go(b.dataset.tab);return;}
 const a=b.dataset.action,id=b.dataset.id,ei=Number(b.dataset.e),si=Number(b.dataset.s); if(!a)return;
 const w=state.active,e=w?.exercises[ei];
 switch(a){
 case 'close':modal.close();break;
 case 'calendar-prev':monthOffset--;selectedDate=null;render();break;
 case 'calendar-next':monthOffset++;selectedDate=null;render();break;
 case 'calendar-clear':selectedDate=null;render();break;
 case 'calendar-date':{selectedDate=id;const [y,m]=id.split('-').map(Number),now=new Date();monthOffset=(y-now.getFullYear())*12+m-1-now.getMonth();go('history');break;}
 case 'draft-up':case 'draft-down':{readDraft();const i=ei,j=i+(a==='draft-up'?-1:1);if(j>=0&&j<routineDraft.exercises.length){[routineDraft.exercises[i],routineDraft.exercises[j]]=[routineDraft.exercises[j],routineDraft.exercises[i]];drawRoutineDraft();}break;}
 case 'draft-remove':readDraft();routineDraft.exercises.splice(ei,1);cleanGroups(routineDraft.exercises);drawRoutineDraft();break;
 case 'superset-select':readDraft();choosingSuperset=true;drawRoutineDraft();break;
 case 'superset-cancel':readDraft();choosingSuperset=false;drawRoutineDraft();break;
 case 'superset-create':{readDraft();const ids=[...document.querySelectorAll('input[name="superset-member"]:checked')].map(x=>x.value);const items=routineDraft.exercises.filter(x=>!x.group&&ids.includes(x.id));if(items.length<2){toast('Select at least two exercises.');break;}if(items.some(x=>x.sets!==items[0].sets||x.rest!==items[0].rest)){toast('Selected exercises must have matching sets and rest.');break;}const group=uid();const first=routineDraft.exercises.indexOf(items[0]);items.forEach(x=>x.group=group);routineDraft.exercises=routineDraft.exercises.filter(x=>!items.includes(x));routineDraft.exercises.splice(first,0,...items);choosingSuperset=false;drawRoutineDraft();break;}
 case 'superset-unlink':readDraft();routineDraft.exercises[ei].group='';cleanGroups(routineDraft.exercises);drawRoutineDraft();break;
 case 'draft-add':{readDraft();const val=$('#draft-exercise').value;if(val&&!routineDraft.exercises.some(x=>x.id===val))routineDraft.exercises.push({id:val,sets:3,reps:8,group:'',rest:0});drawRoutineDraft();break;}
 case 'duplicate-routine':{const r=state.routines.find(x=>x.id===id);if(r){state.routines.push({...clone(r),id:uid(),name:r.name+' copy'});persist();modal.close();render();toast('Routine duplicated');}break;}
 case 'delete-routine':if(state.routines.length<=1){toast('Keep at least one routine.');break;}confirmModal('Delete routine?','Recorded workouts are retained.','delete-routine-confirm',id);break;
 case 'delete-routine-confirm':state.routines=state.routines.filter(r=>r.id!==id);persist();modal.close();render();toast('Routine deleted');break;
 case 'unplanned':{if(state.active){go('train');break;}if(state.history.some(w=>w.example)){showModal('<h2>Start real training?</h2><p class="settings-note">Remove the fictional example history before recording real training, or start a demo session.</p><div class="stack"><button class="primary" data-action="unplanned-real">Remove examples & start</button><button class="secondary" data-action="unplanned-demo">Try a demo workout</button><button class="secondary" data-action="close">Cancel</button></div>');break;}createWorkout({id:'unplanned',name:'Unplanned workout',exercises:[]},false);break;}
 case 'unplanned-real':clearExamples();createWorkout({id:'unplanned',name:'Unplanned workout',exercises:[]},false);break;
 case 'unplanned-demo':createWorkout({id:'unplanned',name:'Unplanned workout',exercises:[]},true);break;
 case 'habit-new':habitEditor();break;
 case 'habit-edit':habitEditor(id);break;
 case 'habit-view':habitView=id;habitReturn='habits';habitMonth=0;habitReordering=false;render();window.scrollTo(0,0);break;
 case 'habit-history-view':habitView=id;habitReturn='history';habitMonth=monthOffset;go('habits');break;
 case 'habit-back':habitView=null;if(habitReturn==='history'){habitReturn='habits';go('history');}else{render();window.scrollTo(0,0);}break;
 case 'habit-reorder':habitReordering=!habitReordering;render();break;
 case 'habit-up':if(moveHabit(id,-1))render();break;
 case 'habit-down':if(moveHabit(id,1))render();break;
 case 'habit-all-days':case 'habit-clear-days':for(let i=0;i<7;i++)$('#habit-weekday-'+i).checked=a==='habit-all-days';break;
 case 'habit-today':if(toggleHabit(id))render();break;
 case 'habit-day':if(toggleHabit(id,b.dataset.date))render();break;
 case 'habit-prev':habitMonth--;render();break;
 case 'habit-next':habitMonth=Math.min(0,habitMonth+1);render();break;
 case 'habit-archive-list':showArchived=!showArchived;render();break;
 case 'habit-archive':confirmModal('Archive habit?','This removes the habit from your daily log but retains all recorded completions.','habit-archive-confirm',id);break;
 case 'habit-archive-confirm':{const h=findHabit(id);if(h){h.archived=true;persist();modal.close();habitView=null;render();toast('Habit archived');}break;}
 case 'habit-unarchive':{const h=findHabit(id);if(h){h.archived=false;persist();render();toast('Habit restored');}break;}
 case 'settings':settings();break;
 case 'save-settings':{const el=$('#rest-seconds'),n=Number(el.value);if(!Number.isInteger(n)||n<15||n>600){toast('Choose 15–600 seconds.');break;}state.restSeconds=n;persist();modal.close();toast('Settings saved');break;}
 case 'library':libraryEditor();break;
 case 'delete-library-exercise':{const ex=getExercise(id);if(!ex)break;const affected=state.routines.filter(r=>r.exercises.some(e=>e.id===id));const empty=affected.filter(r=>r.exercises.length===1);confirmModal('Delete '+ex.name+'?',(affected.length?'This removes it from '+affected.length+' routine(s). ':'')+(empty.length?'Empty routines will also be removed. ':'')+'Recorded history and any active workout will be retained.','delete-library-exercise-confirm',id);break;}
 case 'delete-library-exercise-confirm':{if(!getExercise(id))break;state.library=state.library.filter(e=>e.id!==id);state.routines=state.routines.map(r=>({...r,exercises:r.exercises.filter(e=>e.id!==id)})).filter(r=>r.exercises.length);state.routines.forEach(r=>cleanGroups(r.exercises));persist();render();libraryEditor();toast('Exercise deleted. History retained.');break;}
 case 'view-routine':routineDetail(id);break;
 case 'new-routine':routineEditor();break;
 case 'edit-routine':routineEditor(id);break;
 case 'start':startRoutine(id);break;
 case 'real-start':clearExamples();createWorkout(state.routines.find(r=>r.id===id),false);break;
 case 'demo-start':createWorkout(state.routines.find(r=>r.id===id),true);break;
 case 'clear-demo':confirmModal('Remove example history?','This removes fictional workouts and any active demo workout, without deleting your real sessions.','clear-demo-confirm');break;
 case 'clear-demo-confirm':clearExamples();modal.close();render();toast('Example history removed');break;
 case 'set-type':{if(!e)break;const set=e.sets[si];set.type=set.type==='warmup'?'working':'warmup';persist();render();break;}
 case 'toggle-set':{if(!e)break;const s=e.sets[si];s.done=!s.done;b.classList.toggle('checked',s.done);b.setAttribute('aria-pressed',s.done);if(s.done&&(!e.group||w.exercises.filter(x=>x.group===e.group).every(x=>!x.sets[si]||x.sets[si].done)))w.restUntil=Date.now()+(e.rest||state.restSeconds)*1000;persist();updateSummary();updateTimer();break;}
 case 'add-set':{if(!e)break;if(e.sets.length>=50){toast('Maximum 50 sets per exercise');break;}const last=e.sets.at(-1);e.sets.push({weight:last?.weight??0,reps:last?.reps??8,done:false});persist();render();break;}
 case 'remove-set':if(e?.sets.length>1){if(e.sets.at(-1).done){confirmModal('Remove completed set?','The last set will be removed from this workout.','remove-set-confirm','',ei);}else{e.sets.pop();persist();render();}}break;
 case 'remove-set-confirm':if(e?.sets.length>1){e.sets.pop();persist();modal.close();render();}break;
 case 'remove-exercise':confirmModal('Remove exercise?','This removes all sets for the exercise in this workout.','remove-exercise-confirm','',ei);break;
 case 'remove-exercise-confirm':w.exercises.splice(ei,1);cleanGroups(w.exercises);persist();modal.close();render();break;
 case 'add-exercise':showModal(`<h2>Add exercise</h2><div class="stack">${state.library.filter(x=>!w.exercises.some(e=>e.id===x.id)).map(x=>`<button class="routine" data-action="add-exercise-confirm" data-id="${esc(x.id)}">${esc(x.name)}</button>`).join('')||'<p>All library exercises are already in this workout.</p>'}<button class="secondary" data-action="close">Close</button></div>`);break;
 case 'add-exercise-confirm':{const ex=getExercise(id),p=previous(id);if(!ex)break;w.exercises.push({id,name:ex.name,sets:Array.from({length:3},(_,i)=>({weight:p?.sets[i]?.weight??0,reps:p?.sets[i]?.reps??8,done:false}))});persist();modal.close();render();break;}
 case 'timer-start':w.restUntil=Date.now()+state.restSeconds*1000;persist();updateTimer();break;
 case 'timer-add':w.restUntil=Math.max(w.restUntil,Date.now())+15000;persist();updateTimer();break;
 case 'timer-skip':w.restUntil=0;persist();$('#timer-slot').innerHTML='';break;
 case 'finish':if(!count(w)){toast('Complete at least one set first.');break;}showModal(`<h2>Finish workout?</h2><p class="settings-note">${count(w)} completed sets. Incomplete sets will not be saved.</p><div class="stack"><button class="primary" data-action="finish-confirm">Save workout</button><button class="secondary" data-action="close">Keep training</button></div>`);break;
 case 'finish-confirm':{const recorded={...w,duration:Math.max(0,Math.round((Date.now()-Date.parse(w.date))/1000)),exercises:w.exercises.map(e=>({...e,sets:e.sets.filter(s=>s.done)})).filter(e=>e.sets.length)};delete recorded.restUntil;state.history.push(recorded);state.active=null;await persist();modal.close();selectedDate=null;go('history');toast(saveFailed?'Workout held in memory; export a backup':'Workout saved');break;}
 case 'discard':confirmModal('Discard workout?','All sets in this active workout will be lost.','discard-confirm');break;
 case 'discard-confirm':state.active=null;persist();modal.close();go('train');toast('Workout discarded');break;
 case 'edit-history':historyEditor(id);break;
 case 'delete-history':confirmModal('Delete session?','This permanently removes the session from local history.','delete-history-confirm',id);break;
 case 'delete-history-confirm':state.history=state.history.filter(w=>w.id!==id);persist();modal.close();render();toast('Session deleted');break;
 case 'backup':download('training-log-backup.json',JSON.stringify(state,null,2),'application/json');break;
 case 'restore':restore();break;
 case 'restore-confirm':{const file=$('#restore-file').files[0];if(!file){toast('Select a backup file first.');break;}try{const data=JSON.parse(await file.text());if(!validBackup(data))throw Error('Invalid structure');state={...data,habits:data.habits??habitData()};habitView=null;await persist();modal.close();go('home');toast(saveFailed?'Restore held in memory; local save failed':'Backup restored');}catch{toast('This is not a valid Training Log backup.');}break;}
 case 'csv':csv();break;
 }
});
boot();
