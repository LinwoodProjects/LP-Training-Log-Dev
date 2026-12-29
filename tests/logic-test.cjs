const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const nodes=new Map();function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}},style:{},setAttribute(){},removeAttribute(){},showModal(){this.open=true},close(){this.open=false}});return nodes.get(id)}
let checked=[];const handlers={}; const storage={};const ctx=vm.createContext({console,document:{querySelector:node,querySelectorAll:s=>s.includes('superset-member')?checked:[],addEventListener:(type,fn)=>handlers[type]=fn},localStorage:{getItem:k=>storage[k]??null,setItem:(k,v)=>storage[k]=v},window:{scrollTo(){}},navigator:{},location:{protocol:'file:'},setInterval:()=>0,clearInterval(){},setTimeout:()=>0,clearTimeout(){},crypto:require('node:crypto').webcrypto});
const source=fs.readFileSync(require('node:path').join(__dirname,'../app.js'),'utf8').replace(/boot\(\);\s*$/,'');
vm.runInContext(source,ctx);
const js=s=>vm.runInContext(s,ctx);
(async()=>{
 await js('boot()');
 const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
 assert.deepEqual([...html.matchAll(/<button data-tab="([^"]+)"/g)].map(m=>m[1]),['home','train','habits','history','progress']);
 assert.match(node('#app').innerHTML,/Sets logged<\/span><\/div><\/div><button class="habit-home-summary" data-tab="habits"/);
 assert.match(node('#app').innerHTML,/Set up your habits/);
 assert.doesNotMatch(node('#app').innerHTML,/class="card habit-home"/);
 
 assert.match(node('#app').innerHTML,/<h1 class="home-tagline">Embrace the Pain<\/h1>/);assert.doesNotMatch(node('#app').innerHTML,/<h1[^>]*>(Base|Home)<\/h1>/);assert.doesNotMatch(node('#app').innerHTML,/volume|weekly logged external load/i);
 assert.match(node('#app').innerHTML,/Example data/);
 assert(js('validBackup(state)'));
 assert(js('state.history.every(w=>w.example)'));
 js('startRoutine("upper-a")');assert.match(node('#modal-content').innerHTML,/Remove examples & start/);
 function click(action,opts={}){return handlers.click({target:{closest:()=>({dataset:{action,...opts},classList:{toggle(){}},setAttribute(){}})}})}
 await click('real-start',{id:'upper-a'});assert.equal(js('state.history.length'),0);
 assert.equal(js('state.active.exercises.length'),6);assert.doesNotMatch(node('#app').innerHTML,/volume|volume-live/i);
 js('editSet(0,0,"weight",42.5);editSet(0,0,"reps",9)');
 await click('toggle-set',{e:'0',s:'0'});assert.equal(js('count(state.active)'),1);assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);assert.equal(js('state.active.exercises[0].sets[0].reps'),9);assert(js('state.active.restUntil>Date.now()'));
 await js('writeQueue');assert.equal(JSON.parse(storage['training-log-habits-dev-v01']).active.exercises[0].sets[0].weight,42.5);
 js('state=null');await js('boot()');assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);
 await click('add-set',{e:'0'});assert.equal(js('state.active.exercises[0].sets.length'),4);
 await click('finish');assert.match(node('#modal-content').innerHTML,/Incomplete sets will not be saved/);assert.doesNotMatch(node('#modal-content').innerHTML,/382\.5 kg|volume/i);
 await click('finish-confirm');assert.equal(js('state.active'),null);assert.equal(js('state.history.length'),1);assert.equal(js('state.history[0].exercises.length'),1);assert.equal(js('state.history[0].exercises[0].sets.length'),1);assert.match(node('#app').innerHTML,/42.5 kg × 9/);assert.doesNotMatch(node('#app').innerHTML,/382\.5 kg|volume/i);
 js('go("progress")');assert.match(node('#app').innerHTML,/42.5 kg/);assert.doesNotMatch(node('#app').innerHTML,/volume|weekly logged external load/i);assert(js('validBackup(state)'));
 assert.equal(js('validBackup({...state,restSeconds:-1})'),false);
 js('createWorkout(state.routines[0],false)');assert.equal(js('state.active.exercises[0].sets[0].weight'),42.5);
 await click('discard-confirm');assert.equal(js('state.history.length'),1);assert.equal(js('state.active'),null);
 assert.equal(js('esc("<script>")'),'&lt;script&gt;');
 // Stage 06.2: date selection, grouped rest, warm-up labels, edit/duplicate routines.
 const savedDate=js('dayKey(state.history[0].date)');
 await click('calendar-date',{id:savedDate});
 assert.match(node('#app').innerHTML,/calendar-day done/);
 assert.match(node('#app').innerHTML,/42.5 kg × 9/);assert.doesNotMatch(node('#app').innerHTML,/382\.5 kg|volume/i);
 await click('calendar-next'); assert.equal(js('selectedDate'),null);
 await click('calendar-clear'); assert.equal(js('selectedDate'),null);
 js('state.routines[0].exercises[0].group="A";state.routines[0].exercises[1].group="A";state.routines[0].exercises[0].rest=45;state.routines[0].exercises[1].rest=45;createWorkout(state.routines[0],false)');
 assert.match(node('#app').innerHTML,/Superset · 1 of 2/);
 assert.match(node('#app').innerHTML,/Superset · 2 of 2/);
 await click('toggle-set',{e:'0',s:'0'});assert.equal(js('state.active.restUntil'),0);
 await click('toggle-set',{e:'1',s:'0'});assert(js('state.active.restUntil-Date.now()>44000'));
 js('state.active.restUntil=Date.now()-100;updateTimer()');assert.match(node('#timer-slot').innerHTML,/Rest Complete/);await click('timer-skip');assert.equal(node('#timer-slot').innerHTML,'');
 await click('set-type',{e:'0',s:'0'});assert.equal(js('state.active.exercises[0].sets[0].type'),'warmup');
 await click('discard-confirm');
 const num=js('state.routines.length');
 await click('duplicate-routine',{id:'upper-a'});assert.equal(js('state.routines.length'),num+1);
 const rid=js('state.routines.at(-1).id');
 await click('delete-routine-confirm',{id:rid});assert.equal(js('state.routines.length'),num);
 await click('unplanned');assert.equal(js('state.active.exercises.length'),0);
 await click('add-exercise-confirm',{id:'bench'});assert.equal(js('state.active.exercises.length'),1);
 assert(js('validBackup(state)'));
 await click('discard-confirm');
 // Exercise the new explicit selector and retain existing groups in persisted routines.
 js('routineEditor("upper-b")');
 function populateDraft(){node('#routine-name').value=js('routineDraft.name');node('#routine-desc').value=js('routineDraft.description');for(let i=0;i<js('routineDraft.exercises.length');i++){node('#sets-'+i).value=js('routineDraft.exercises['+i+'].sets');node('#reps-'+i).value=js('routineDraft.exercises['+i+'].reps');node('#rest-'+i).value=js('routineDraft.exercises['+i+'].rest||0');}}
 populateDraft();await click('superset-select');assert.match(node('#modal-content').innerHTML,/Select exercises to link/);
 populateDraft();checked=[{value:'incline'},{value:'cable-row'}];await click('superset-create');assert(js('routineDraft.exercises[0].group && routineDraft.exercises[0].group===routineDraft.exercises[1].group'));assert.equal(js('routineDraft.exercises[1].id'),'cable-row');
 populateDraft();node('#routine-form').onsubmit({preventDefault(){}});assert(js('state.routines.find(r=>r.id==="upper-b").exercises[1].group'));
 js('routineEditor("upper-b")');populateDraft();await click('superset-unlink',{e:'0'});assert(js('routineDraft.exercises.every(e=>!e.group)'));
 const existing=js('JSON.stringify(state.history)');
 await click('delete-library-exercise',{id:'bench'});assert.match(node('#modal-content').innerHTML,/Recorded history/);
 await click('delete-library-exercise-confirm',{id:'bench'});assert.equal(js('getExercise("bench")'),undefined);assert.equal(js('JSON.stringify(state.history)'),existing);
 assert(js('state.routines.every(r=>r.exercises.every(e=>e.id!=="bench"))'));assert(js('validBackup(state)'));
 js('go("progress");selectedExercise="bench";render()');assert.match(node('#app').innerHTML,/Barbell bench press \(removed\)/);assert.match(node('#app').innerHTML,/42.5 kg/);
 assert(js('validBackup({...state,library:[],routines:[]})'));
 // Habit module: daily check, weekly goals, calendar, archival, and legacy backup compatibility.
 const trainingSnapshot=js('JSON.stringify(state.history)');
 assert(js('validBackup({...state,habits:undefined})'));
 js('go("habits")');assert.match(node('#app').innerHTML,/No habits yet/);
 await click('habit-new');node('#habit-name').value='Morning yoga';for(let i=0;i<7;i++)node('#habit-weekday-'+i).checked=true;node('#habit-start').value=js('localDate(shift(new Date(),-7))');
 node('#habit-form').onsubmit({preventDefault(){}});assert.equal(js('state.habits.length'),1);
 const hid=js('state.habits[0].id');
 js('go("home")');assert.match(node('#app').innerHTML,/0 of 1 scheduled for today/);js('go("habits")');
 const t=js('todayKey()');const y=js('localDate(shift(new Date(),-1))');const future=js('localDate(shift(new Date(),1))');
 await click('habit-today',{id:hid});assert(js('state.habits[0].days.includes(todayKey())'));assert.match(node('#app').innerHTML,/habit-logged/);
 js('go("home")');assert.match(node('#app').innerHTML,/1 of 1 scheduled for today/);js('go("habits")');
 
 await click('habit-today',{id:hid});assert.equal(js('state.habits[0].days.length'),0);
 await click('habit-view',{id:hid});await click('habit-day',{id:hid,date:y});await click('habit-day',{id:hid,date:t});
 assert.equal(js('streak(state.habits[0])'),2);
 await click('habit-day',{id:hid,date:future});assert.equal(js('state.habits[0].days.length'),2);
 assert.match(node('#app').innerHTML,/Logged days/);
 await click('habit-archive',{id:hid});assert.match(node('#modal-content').innerHTML,/retains all recorded completions/);
 await click('habit-archive-confirm',{id:hid});assert(js('state.habits[0].archived'));assert.equal(js('state.habits[0].days.length'),2);
 await click('habit-unarchive',{id:hid});assert.equal(js('state.habits[0].archived'),false);
 const modalClasses=new Set();
 node('#modal').classList.toggle=(name,on)=>{if(on)modalClasses.add(name);else modalClasses.delete(name);};
 js('habitEditor()');assert(modalClasses.has('habit-editor-dialog'));
 js('showModal("Other dialog")');assert(!modalClasses.has('habit-editor-dialog'));
 js('habitEditor()');assert(modalClasses.has('habit-editor-dialog'));
 node('#habit-name').value='Strength training';for(let i=0;i<7;i++)node('#habit-weekday-'+i).checked=[0,2,4].includes(i);node('#habit-start').value=js('localDate(shift(new Date(),-14))');node('#habit-form').onsubmit({preventDefault(){}});
 assert.equal(js('state.habits[1].target'),3);assert.equal(js('state.habits[1].frequency'),'scheduled');
 assert.equal(js('JSON.stringify(state.habits[1].weekdays)'),'[0,2,4]');
 const strength=js('state.habits[1].id'), offDay=js('weekDays(shift(new Date(),-7))[1]');
 assert.equal(js('toggleHabit('+JSON.stringify(strength)+','+JSON.stringify(offDay)+')'),false);
 js('state.habits[1].days=weekDays(shift(new Date(),-7)).filter(k=>scheduledOn(state.habits[1],k))');assert.equal(js('streak(state.habits[1],shift(monday(new Date()),-1))'),3);
 // Legacy flexible goals are still accepted and retained until edited.
 assert(js('validHabits([{...state.habits[1],frequency:"weekly"}])'));
 await click('habit-back');await click('habit-reorder');assert.match(node('#app').innerHTML,/Move Strength training up/);
 await click('habit-up',{id:strength});assert.equal(js('state.habits[0].id'),strength);
 await click('habit-reorder');assert.doesNotMatch(node('#app').innerHTML,/Habit goals met|habit-overview/);
 assert.match(node('#app').innerHTML,/<h1>Habit Log<\/h1>/);
 assert.doesNotMatch(node('#app').innerHTML,/<h2[^>]*>Habit Log|<h1[^>]*>Habits<\/h1>/);
 assert.match(node('#app').innerHTML,/habit-check-corners/);
 assert.match(node('#app').innerHTML,/habit-mark off/);

 js('monthOffset=0;go("history")');assert.match(node('#app').innerHTML,/Habit history/);assert.match(node('#app').innerHTML,/habit-month-cell/);
 assert.doesNotMatch(node('#app').innerHTML,/<span class="habit-month-cell[^"]*"[^>]*>\d+<\/span>/);
 assert.match(node('#app').innerHTML,/<span class="habit-month-cell[^"]*"[^>]*aria-label="[^"]+"[^>]*><\/span>/);

 assert(node('#app').innerHTML.indexOf('Habit history')>node('#app').innerHTML.indexOf('month-grid'));
 await click('habit-history-view',{id:strength});assert.equal(js('tab'),'habits');assert.match(node('#app').innerHTML,/‹ History/);assert.match(node('#app').innerHTML,/data-action="habit-day"[^>]*>\d+<\/button>/);
 await click('habit-back');assert.equal(js('tab'),'history');
 await click('calendar-prev');assert.equal(js('monthOffset'),-1);assert.match(node('#app').innerHTML,/Habit history/);
 assert(js('validBackup(state)'));assert(!js('validBackup({...state,habits:[{...state.habits[0],target:0}]})'));
 assert.equal(js('JSON.stringify(state.history)'),trainingSnapshot);
 await js('persist()');js('state=null');await js('boot()');assert.equal(js('state.habits.length'),2);assert.equal(js('state.habits.find(h=>h.name==="Morning yoga").days.length'),2);assert.equal(js('state.habits[0].id'),strength);
 console.log('PASS: habit creation, weekday eligibility, streaks over scheduled days, reorder persistence, synced history month, archive/restore, backward-compatible backups and reload.');
 console.log('PASS: exercise deletion preserves history and progress; active timer completion and dismissal.');
 console.log('PASS: calendar selection, superset labels and round rest, warm-up type, routine duplication/deletion, unplanned workout, backup compatibility.');
 console.log('PASS: demo isolation, localStorage fallback, saved state reload, set completion, timer, set addition, history, progress, previous weights, backup validation, discard, HTML escaping.');
})().catch(e=>{console.error(e);process.exit(1)});
