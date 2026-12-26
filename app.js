
"use strict";
const STORE="foxy-diary-v03";
const FUL2=[
["1.1","Жим ногами (45 градусов)",[[10,20],[40,20],[60,10]]],
["1.2","Жим лёжа (гантели, наклонная скамья)",[["3×2",20],["5×2",20],["7×2",15]]],
["2.1","Подъёмы туловища с поворотом",[["",21],["",13],["",15]]],
["2.2","Отведение спинка вперед",[[29,20],[43,20],[57,18]]],
["3.1","Тяга к животу (трос)",[[11,18],[18,20]]],
["3.2","Мост",[["",15],[10,15]]],
["4.1","Отведение бедра (тренажёр, сидя)",[[23,20],[36,20]]],
["4.2","Сгибание рук (гантели, стоя)",[["4×2",15],["4×2",15]]]
];
const FUL1=[
["1.1","Разгибание спины",[["",15],["",17],["",20]]],
["1.2","Скручивания (тренажёр)",[[23,14],[27,10],[32,12]]],
["2.1","Разгибание ног",[[18,20],[27,20],[36,15]]],
["2.2","Сгибание ног сидя",[[18,20],[27,20],[32,7]]],
["3.1","Тяга вниз к груди широким хватом",[[18,20],[25,17],["27,3",12]]],
["3.2","Жим для груди (тренажёр, вверх)",[["3,4",15],["3,4",15],["3,4",11]]],
["4.1","Отведение бедра, спинка вперёд",[[29,20],[36,20],[43,13]]],
["4.2","Приведение бедра (тренажёр, сидя)",[[14,20],[18,20],[23,13]]]
];
const tmpl=(id,name,list)=>({id,name,exercises:list.map(([num,name,sets])=>({id:id+"-"+num,num,name,sets:sets.map(([weight,reps])=>({weight:String(weight),reps:String(reps)})),hint:""}))});
const initial=()=>({version:3,programs:[tmpl("ful1","Фул 1",FUL1),tmpl("ful2","Фул 2",FUL2)],schedule:{},sessions:[],measurements:[]});
let db;try{db=JSON.parse(localStorage.getItem(STORE))||initial()}catch(_){db=initial()}if(!Array.isArray(db.programs)||!Array.isArray(db.sessions)||!Array.isArray(db.measurements)||typeof db.schedule!=="object")db=initial();
let pinUnlocked=false;
let page="calendar",day=localDate(new Date()),sessionId=null,shift=0,reportProgramId="ful1",reportIds=null;
const $=id=>document.getElementById(id);
const uid=()=>String(Date.now())+"-"+Math.random().toString(36).slice(2,9);
const esc=x=>String(x==null?"":x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const save=()=>{localStorage.setItem(STORE,JSON.stringify(db));queueCloudSync();};
const fmt=d=>new Date(d+"T12:00:00").toLocaleDateString("ru-RU",{day:"numeric",month:"long",year:"numeric"});
function localDate(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function addDays(date,n){const d=new Date(date+"T12:00:00");d.setDate(d.getDate()+n);return localDate(d)}
function program(id){return db.programs.find(p=>p.id===id)}
function ses(id){return db.sessions.find(s=>s.id===id)}
function previous(s,eid){return db.sessions.filter(x=>x.finished&&x.programId===s.programId&&x.id!==s.id&&x.date<s.date).sort((a,b)=>b.date.localeCompare(a.date))[0]?.exercises.find(e=>e.id===eid)}
function layout(title,subtitle,content){$("app").innerHTML='<div class="shell"><aside class="side"><div class="brand"><img src="icon.svg" alt="" width="32" height="32"><span>ALISA</span></div><nav class="nav" aria-label="Разделы">'+navButtons()+'</nav></aside><main class="main"><header class="app-header"><h1>'+esc(title)+'</h1><p id="syncBadge" class="sync-status" role="status">'+esc(syncLabel())+'</p></header>'+content+'</main></div><nav class="bottom" aria-label="Разделы">'+navButtons()+'</nav>'}
const paths={
"calendar-days":'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
"dumbbell":'<path d="m6.5 6.5 11 11m-14-7 7-7m3 17 7-7M3 8l5-5m8 18 5-5M5 10l5-5m4 14 5-5"/>',
"chart-no-axes-column-increasing":'<rect width="4" height="8" x="3" y="13" rx="1"/><rect width="4" height="12" x="10" y="9" rx="1"/><rect width="4" height="18" x="17" y="3" rx="1"/>',
"heart-pulse":'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/><path d="M3.4 12h4l2-3 3 6 2-3h6.1"/>',
"file-chart-column":'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 17v-3M12 17v-5M16 17v-2"/>',
"settings-2":'<path d="M20 7h-9M14 17H4"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
"check":'<path d="m5 12 4 4L19 6"/>',
"arrow-left":'<path d="m12 19-7-7 7-7M5 12h14"/>',
"trash-2":'<path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6M14 10v6"/>',
"chevron-down":'<path d="m6 9 6 6 6-6"/>',
"plus":'<path d="M12 5v14M5 12h14"/>'
};
function lucide(name,size){return '<svg class="lucide-icon" aria-hidden="true" width="'+(size||20)+'" height="'+(size||20)+'" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">'+(paths[name]||paths["dumbbell"])+'</svg>'}
function navButtons(){return [["calendar","Главная","calendar-days"],["programs","Планы","dumbbell"],["history","Прогресс","chart-no-axes-column-increasing"],["metrics","Замеры","heart-pulse"],["data","Личный кабинет","settings-2"]].map(([id,name,ico])=>'<button class="'+((page===id||(id==="history"&&page==="reports"))?"on":"")+'" onclick="go(\''+id+'\')" '+((page===id||(id==="history"&&page==="reports"))?'aria-current="page"':'')+'>'+lucide(ico)+'<span>'+name+'</span></button>').join("")}
function go(p){page=p;sessionId=null;render();window.scrollTo?.(0,0)}
function render(){if(!pinUnlocked)return pinGate();if(page==="calendar")return calendar();if(page==="programs")return programs();if(page==="workout")return workout();if(page==="history")return history();if(page==="reports")return reports();if(page==="metrics")return metrics();if(page==="data")return dataPage();}
function lastFinished(){return db.sessions.filter(s=>s.finished).slice().reverse().sort((a,b)=>b.date.localeCompare(a.date))[0]}
function isCardio(item){if(item?.trainingType)return item.trainingType==='cardio';return /кардио|cardio/i.test(item?.name||item?.programName||'')}
function sessionCalories(s){for(const key of ['activeCalories','totalCalories']){const raw=String(s?.[key]??'').trim();if(!raw)continue;const n=numericMetric(raw);if(Number.isFinite(n)&&n>=0)return {value:n,kind:key}}return null}
function calorieLabel(s){const calories=sessionCalories(s);return calories?loadLabel(calories.value):'—'}
function lastLoadTile(){const last=lastFinished();if(!last)return '<button class="stat stat-load" onclick="go(\'history\')"><strong>—<small> ккал</small></strong><span>Последняя тренировка</span></button>';const cardio=isCardio(last),value=cardio?esc(last.duration||'—'):loadLabel(trainingLoad(last).kg),unit=cardio?'мин':'кг';return '<button class="stat stat-load" onclick="go(\'history\')"><span class="session-metrics"><span class="session-metric"><strong>'+value+'<small> '+unit+'</small></strong><span>'+(cardio?'Время':'Поднято')+'</span></span><span class="session-metric"><strong>'+calorieLabel(last)+'<small> ккал</small></strong><span>Калории</span></span></span><span>Последняя '+(cardio?'кардиотренировка':'силовая тренировка')+' · '+esc(last.date.slice(8)+'.'+last.date.slice(5,7))+'</span></button>'}
function calendar(){
 const now=localDate(new Date()),start=addDays(now,shift*7);let days="";
 for(let i=0;i<7;i++){const d=addDays(start,i),p=program(db.schedule[d]),done=db.sessions.some(s=>s.date===d&&s.finished);days+='<button class="day '+(day===d?"active":"")+' '+(done?'completed':'')+'" aria-pressed="'+(day===d)+'" onclick="chooseDay(\''+d+'\')"><small>'+new Date(d+"T12:00:00").toLocaleDateString("ru-RU",{weekday:"short"})+'</small><b>'+Number(d.slice(-2))+'</b><span class="day-mark" aria-label="'+(done?'Тренировка завершена':p?'Запланирована тренировка':'Без тренировки')+'">'+(done?lucide("check",12):p?'•':'')+'</span></button>'}
 const today=db.sessions.filter(s=>s.date===day),p=program(db.schedule[day])||db.programs[0],draft=today.find(s=>!s.finished&&s.programId===p?.id),weekStart=addDays(now,-((new Date(now+'T12:00:00').getDay()+6)%7)),count=db.sessions.filter(s=>s.finished&&s.date>=weekStart&&s.date<=now).length;
 layout("Привет, Алиса","",'<div class="stat-grid"><button class="stat" onclick="go(\'history\')"><strong>'+count+'</strong><span>Тренировок за неделю</span></button><button class="stat" onclick="go(\'history\')"><strong>'+db.sessions.filter(s=>s.finished).length+'</strong><span>Всего завершено</span></button>'+lastLoadTile()+'</div><section class="card start-card"><div class="section-heading"><h2>'+fmt(day)+'</h2>'+(day===now?'<span class="badge">Сегодня</span>':'')+'</div><label>План<select aria-label="План тренировки" onchange="setDayPlan(this.value)">'+db.programs.map(x=>'<option value="'+esc(x.id)+'" '+(p?.id===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><button class="primary full action" onclick="newSession()">'+lucide("dumbbell")+' '+(draft?'Продолжить тренировку':'Начать тренировку')+'</button>'+today.map(x=>'<div class="session-line"><span>'+esc(x.programName)+'<small>'+(x.finished?'Завершена':'Не завершена')+'</small></span><button class="small" onclick="openSession(\''+x.id+'\')">Открыть</button></div>').join('')+'</section><section class="card dashboard-calendar"><div class="section-heading"><h2>Календарь</h2><button class="small" onclick="shift=0;day=localDate(new Date());render()">Сегодня</button></div><div class="calendar-controls"><button aria-label="Предыдущая неделя" onclick="shift--;render()">←</button><span>'+fmt(start).replace(/ \d{4} г\./,'')+' — '+fmt(addDays(start,6)).replace(/ \d{4} г\./,'')+'</span><button aria-label="Следующая неделя" onclick="shift++;render()">→</button></div><div class="daybar">'+days+'</div><label class="action">Выбрать дату<input type="date" value="'+day+'" onchange="chooseDay(this.value)"></label><label class="action">Запланировать тренировку<select onchange="setDayPlan(this.value)"><option value="">Без плана</option>'+db.programs.map(x=>'<option value="'+esc(x.id)+'" '+(db.schedule[day]===x.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label></section>')
}
function chooseDay(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d))return;day=d;render()}
function setDayPlan(id){if(id)db.schedule[day]=id;else delete db.schedule[day];save();render()}
function planTwoWeeks(){const a=db.programs[0],b=db.programs[1];if(!a||!b)return alert("Сначала добавь две программы");if(!confirm("Пример: назначить Фул 1 по понедельникам, Фул 2 по четвергам на показанные 2 недели? Твои существующие планы в эти дни будут заменены."))return;const start=addDays(localDate(new Date()),shift*14);for(let i=0;i<14;i++){const d=addDays(start,i),dow=new Date(d+"T12:00:00").getDay();if(dow===1)db.schedule[d]=a.id;if(dow===4)db.schedule[d]=b.id}save();render()}
function startingSets(session, exercise, template){
 const plan=exercise.planSets?.some(set=>set.weight||set.reps)?exercise.planSets:template.planSets;
 const history=previous(session,exercise.id)?.sets?.filter(set=>set.reps);
 const source=plan?.some(set=>set.weight||set.reps)?plan:history?.length?history:template.sets;
 return source.map(({weight,reps})=>({weight,reps,done:false}));
}
function refreshUnstartedExercises(session, program){
 let changed=false;
 for(const exercise of session.exercises){
  const template=program.exercises.find(item=>item.id===exercise.id);
  if(!template||exercise.planSets?.some(set=>set.weight||set.reps))continue;
  const defaults=template.planSets?.length?template.planSets:template.sets;
  if(exercise.sets.length!==defaults.length||exercise.sets.some((set,i)=>set.done||set.weight!==defaults[i].weight||set.reps!==defaults[i].reps))continue;
  const sets=startingSets(session,exercise,template);
  if(sameValue(sets,exercise.sets))continue;
  exercise.sets=sets;
  exercise.planSets=(template.planSets||[]).map(set=>({...set}));
  changed=true;
 }
 if(changed)save();
}
function newSession(){const p=program(db.schedule[day])||db.programs[0];if(!p)return alert("Добавь план");const draft=db.sessions.find(s=>s.date===day&&s.programId===p.id&&!s.finished);if(draft){if(!isCardio(p))refreshUnstartedExercises(draft,p);openSession(draft.id);return}if(!isCardio(p)&&!p.exercises.length)return alert("Сначала добавь упражнения в план");const s={id:uid(),date:day,programId:p.id,programName:p.name,trainingType:isCardio(p)?'cardio':'strength',finished:false,comment:"",rpe:"",duration:"",heartRate:"",heartMax:"",activeCalories:"",totalCalories:"",exercises:isCardio(p)?[]:p.exercises.map(e=>({id:e.id,num:e.num,name:e.name,hint:e.hint||"",comment:"",rpe:"",planSets:(e.planSets||[]).map(set=>({...set})),sets:startingSets({date:day,programId:p.id},e,e)}))};db.sessions.push(s);save();sessionId=s.id;page="workout";render()}
function openSession(id){sessionId=id;page="workout";render()}
function exerciseRecords(current,exercise){
 const normalize=name=>String(name||'').trim().toLocaleLowerCase('ru-RU').replace(/ё/g,'е').replace(/\s+/g,' '),name=normalize(exercise.name);let bestWeight=null,bestReps=null;
 for(const session of db.sessions){if(!session.finished||session.id===current.id||isCardio(session)||session.date>current.date)continue;for(const old of session.exercises||[]){if(!(exercise.id&&old.id===exercise.id)&&!(name&&normalize(old.name)===name))continue;for(const set of old.sets||[]){const reps=Number(String(set.reps??'').trim()),raw=String(set.weight??'').trim(),weight=liftedWeight(raw),bodyweight=!raw||/^(без веса|свой вес|собственный вес|—|-)$/i.test(raw);if(!Number.isInteger(reps)||reps<=0||(weight===null&&!bodyweight))continue;const result={weight:raw,reps,kg:weight??0,date:session.date};if(!bestWeight||result.kg>bestWeight.kg||(result.kg===bestWeight.kg&&reps>bestWeight.reps))bestWeight=result;if(!bestReps||reps>bestReps.reps||(reps===bestReps.reps&&result.kg>bestReps.kg))bestReps=result}}}
 return {bestWeight,bestReps}
}
function recordSetLabel(record){return (record.weight?esc(record.weight)+' кг':'Без веса')+' × '+record.reps}
function exerciseReference(s,e){const plan=e.planSets||[];
 if(plan.some(set=>set.weight||set.reps))return '<span class="reference-label">План</span>'+plan.map((set,i)=>`<p>${i+1}. ${esc(set.weight||'—')}${set.weight?' кг':''} × ${esc(set.reps||'—')}`+'</p>').join('');
 const task=String(e.coachTask||'').trim();if(task)return '<span class="reference-label">План</span><p class="coach-task-text">'+esc(task)+'</p>';const {bestWeight,bestReps}=exerciseRecords(s,e);if(!bestWeight)return '<span class="reference-label">Лучшее за всё время</span><p>Пока нет завершённых тренировок с этим упражнением.</p>';return '<span class="reference-label">Лучшее за всё время</span><p><strong>'+recordSetLabel(bestWeight)+'</strong><small>'+fmt(bestWeight.date)+'</small></p>'+(bestReps&&bestReps.reps>bestWeight.reps?'<p class="reps-record">Больше всего повторов: <strong>'+recordSetLabel(bestReps)+'</strong></p>':'')}
function exerciseGuide(s,e){
 return '<div class="exercise-guide"><div class="exercise-reference">'+exerciseReference(s,e)+'</div></div>'
}
function planEditor(pi,ei,e){
 const rows=(e.planSets??e.sets).map((set,i)=>`<div class="planned-row"><span>${i+1}</span><label>Вес, кг<input value="${esc(set.weight)}" onchange="updatePlannedSet(${pi},${ei},${i},'weight',this.value)"></label><label>Повторы<input inputmode="numeric" value="${esc(set.reps)}" onchange="updatePlannedSet(${pi},${ei},${i},'reps',this.value)"></label><button class="small" aria-label="Удалить подход из плана" onclick="changePlannedSets(${pi},${ei},${i})">×</button></div>`).join('');
 return `<details class="planned-editor" data-plan-editor="${pi}-${ei}"><summary>План подходов</summary>${rows}<div class="row action"><button onclick="changePlannedSets(${pi},${ei},-1)">Добавить подход</button><button onclick="changePlannedSets(${pi},${ei},-2)">Очистить план</button></div></details>`
}
function updatePlannedSet(pi,ei,index,field,value){
 const e=db.programs[pi].exercises[ei];
 e.planSets??=e.sets.map(set=>({...set}));
 e.planSets[index][field]=value.trim();save()
}
function changePlannedSets(pi,ei,index){
 const e=db.programs[pi].exercises[ei];
 e.planSets??=e.sets.map(set=>({...set}));
 if(index===-2)e.planSets=[];
 else if(index===-1)e.planSets.push({weight:'',reps:''});
 else e.planSets.splice(index,1);
 save();
 const editor=document.querySelector(`[data-plan-editor="${pi}-${ei}"]`);
 if(editor){editor.outerHTML=planEditor(pi,ei,e);document.querySelector(`[data-plan-editor="${pi}-${ei}"]`).open=true}
}
function applyPlanToDraft(){
 const session=ses(sessionId);
 if(!session||session.finished||isCardio(session))return;
 const plan=program(session.programId);
 for(const exercise of session.exercises){
  const planned=plan?.exercises.find(item=>item.id===exercise.id)?.planSets;
  if(!planned?.some(set=>set.weight||set.reps))continue;
  exercise.planSets=planned.map(set=>({...set}));
  planned.forEach((target,index)=>{
   const actual=exercise.sets[index]??={weight:'',reps:'',done:false};
   if(actual.done)return;
   if(String(actual.weight??'').trim()==='')actual.weight=target.weight;
   if(String(actual.reps??'').trim()==='')actual.reps=target.reps;
  });
 }
 save();
 render();
}
function workout(){
 const s=ses(sessionId);if(!s){go("calendar");return}
 if(isCardio(s))return cardioWorkout(s);
 const total=s.exercises.reduce((n,e)=>n+e.sets.length,0),done=s.exercises.reduce((n,e)=>n+e.sets.filter(x=>x.done).length,0);
 let body='<div class="row between"><div><span class="tag">'+fmt(s.date)+'</span><h2>'+esc(s.programName)+'</h2></div><button onclick="go(\'calendar\')">'+lucide("arrow-left")+' Главная</button></div><div class="workout-summary"><strong id="workoutProgress" aria-live="polite">'+done+' из '+total+' подходов выполнено</strong><span>Изменения сохраняются автоматически</span></div>';
 if(!s.finished&&program(s.programId)?.exercises.some(e=>e.planSets?.some(set=>set.weight||set.reps))){
  body+='<div class="row action"><button onclick="applyPlanToDraft()">Заполнить пустые поля из плана</button></div>';
 }
 s.exercises.forEach((e,ei)=>{const old=previous(s,e.id);body+='<div class="card workout-exercise"><div class="row between"><div><div class="exercise-title">'+esc(e.num)+" "+esc(e.name)+'</div>'+(old?'<small>Прошлая тренировка</small>':'<small>Результаты упражнения</small>')+'</div><button class="small" onclick="addSet('+ei+')">'+lucide("plus")+' Подход</button></div>'+(e.hint?'<p class="muted">'+esc(e.hint)+'</p>':'')+exerciseGuide(s,e,ei)+'<div class="set sethead"><div>№</div><div>Было</div><div>Вес, кг</div><div>Повт.</div><div>✓</div><div>×</div></div>';e.sets.forEach((set,si)=>{const prev=old?.sets?.[si];body+='<div class="set"><span>'+(si+1)+'</span><span class="prev">'+(prev?esc(prev.weight||"—")+' × '+esc(prev.reps||"—"):'—')+'</span><label class="set-weight"><span>Вес, кг</span><input aria-label="Вес" value="'+esc(set.weight)+'" oninput="editSet('+ei+','+si+',\'weight\',this.value)" placeholder="—"></label><label class="set-reps"><span>Повторы</span><input aria-label="Повторы" inputmode="numeric" value="'+esc(set.reps)+'" oninput="editSet('+ei+','+si+',\'reps\',this.value)" placeholder="—"></label><label class="set-done"><span class="sr-only">Подход выполнен</span><input type="checkbox" '+(set.done?"checked":"")+' onchange="editSet('+ei+','+si+',\'done\',this.checked)"></label><button class="small" aria-label="Удалить подход" '+(e.sets.length===1?'disabled ':'')+'onclick="removeSet('+ei+','+si+')">'+lucide("trash-2")+'</button></div>'});body+='<div class="fields"><label class="field">Сложность RPE<select onchange="editExercise('+ei+',\'rpe\',this.value)">'+options(["","1","2","3","4","5","6","7","8","9","10"],e.rpe)+'</select></label><label style="flex:1;min-width:150px">Комментарий<input value="'+esc(e.comment)+'" oninput="editExercise('+ei+',\'comment\',this.value)" placeholder="Как ощущения?"></label></div></div>'});
 body+='<div class="card"><h3>Итоги занятия</h3><div class="fields">'+[['duration','Длительность, мин'],['heartRate','Средний пульс'],['heartMax','Макс. пульс'],['activeCalories','Активные ккал'],['totalCalories','Всего ккал']].map(([k,t])=>'<label class="field">'+t+'<input value="'+esc(s[k])+'" inputmode="decimal" oninput="editSession(\''+k+'\',this.value)"></label>').join("")+'</div><div class="fields action"><label class="field">Общая сложность<select onchange="editSession(\'rpe\',this.value)">'+options(["","1","2","3","4","5","6","7","8","9","10"],s.rpe)+'</select></label><label style="flex:1;min-width:180px">Заметки<textarea oninput="editSession(\'comment\',this.value)">'+esc(s.comment)+'</textarea></label></div><div class="row action"><button class="primary" onclick="finishSession()">'+lucide("check")+" "+(s.finished?"Тренировка завершена":"Завершить тренировку")+'</button><button onclick="showReport(\''+s.id+'\')">Экран для скриншота</button><button onclick="deleteSession(\''+s.id+'\')">Удалить</button></div></div>';
 layout("Тренировка","Записывай результаты прямо между подходами",body)
}

function cardioWorkout(s){layout('Тренировка','', '<section class="card"><div class="section-heading"><div><h2>'+esc(s.programName)+'</h2><small>'+fmt(s.date)+'</small></div><span class="badge">Кардио</span></div><div class="metric-form action"><label>Время, мин<input aria-label="Время, мин" inputmode="decimal" value="'+esc(s.duration)+'" oninput="editSession(\'duration\',this.value)" placeholder="Например, 40"></label><label>Калории, ккал<input aria-label="Калории, ккал" inputmode="decimal" value="'+esc(s.activeCalories)+'" oninput="editSession(\'activeCalories\',this.value)" placeholder="Активные калории"></label><label>Заметка<textarea oninput="editSession(\'comment\',this.value)">'+esc(s.comment)+'</textarea></label><p class="note">Изменения сохраняются автоматически.</p><button class="primary full" onclick="finishSession()">'+(s.finished?'Тренировка завершена':'Завершить тренировку')+'</button><button onclick="showReport(\''+s.id+'\')">Отчёт</button><button onclick="deleteSession(\''+s.id+'\')">Удалить тренировку</button></div></section>')}
function cardioReport(s){layout('Отчёт','', '<div class="row report-actions noprint"><button onclick="openSession(\''+s.id+'\')">К тренировке</button><button onclick="window.print()">Печать / PDF</button></div><article class="card training-report"><div class="report-brand">ALISA</div><header class="report-heading"><h2>'+esc(s.programName)+'</h2><p>'+fmt(s.date)+' · '+(s.finished?'Завершена':'Не завершена')+'</p></header>'+reportFacts(s)+(s.comment?'<p class="report-note">'+esc(s.comment)+'</p>':'')+'</article>');window.scrollTo?.(0,0)}
function pinGate(){
 $("app").innerHTML='<main class="pin-screen"><section class="pin-panel"><img src="icon.svg" alt="" width="56" height="56"><h1>ALISA</h1><p class="muted">Твой дневник тренировок</p><form onsubmit="cloudLoginPin(event)"><label for="pinCode">Код входа</label><input id="pinCode" type="password" inputmode="numeric" pattern="[0-9]{5}" minlength="5" maxlength="5" autocomplete="current-password" required aria-describedby="pinMessage"><button id="pinSubmit" class="primary" type="submit">Открыть дневник</button><p id="pinMessage" class="pin-message" role="status">Введи свой код из 5 цифр. На телефоне и компьютере открываются одни и те же тренировки.</p></form></section></main>'
}
async function cloudLoginPin(event){
 event.preventDefault();const input=$("pinCode"),button=$("pinSubmit"),message=$("pinMessage");
 const pin=input.value;if(!/^[0-9]{5}$/.test(pin)){message.textContent="Введи 5 цифр кода";return}
 button.disabled=true;button.textContent="Открываю…";message.textContent="";
 try{
  const res=await fetch(CLOUD_CONFIG.url+"/functions/v1/alisa-pin-login",{method:"POST",headers:{apikey:CLOUD_CONFIG.key,"Content-Type":"application/json"},body:JSON.stringify({pin})});
  const data=await res.json();if(!res.ok)throw Error(data.message||"Не удалось войти");
  if(!data.access_token||!data.refresh_token)throw Error("Не удалось открыть дневник");
  storeCloudSession(data);sessionStorage.removeItem("foxy-recovery-mode");input.value="";page="calendar";await connectCloud()
 }catch(e){message.textContent=e.message==="Failed to fetch"?"Проверь интернет и попробуй ещё раз":e.message;input.value="";input.focus?.()}
 finally{button.disabled=false;button.textContent="Открыть дневник"}
}

function options(arr,sel){return arr.map(x=>'<option '+(x===String(sel)?"selected":"")+' value="'+esc(x)+'">'+(x||"Не указано")+'</option>').join("")}
function editSet(e,i,k,v){ses(sessionId).exercises[e].sets[i][k]=v;save();if(k==="done"){const s=ses(sessionId),el=$("workoutProgress");if(el)el.textContent=s.exercises.reduce((n,e)=>n+e.sets.filter(x=>x.done).length,0)+" из "+s.exercises.reduce((n,e)=>n+e.sets.length,0)+" подходов выполнено"}}
function editExercise(e,k,v){ses(sessionId).exercises[e][k]=v;save()}
function editSession(k,v){ses(sessionId)[k]=v;save()}
function addSet(e){ses(sessionId).exercises[e].sets.push({weight:"",reps:"",done:false});save();render()}
function removeSet(e,i){const sets=ses(sessionId).exercises[e].sets;if(sets.length===1)return;sets.splice(i,1);save();render()}
function finishSession(){ses(sessionId).finished=true;save();render()}
function deleteSession(id){if(!confirm("Удалить запись этой тренировки?"))return;db.sessions=db.sessions.filter(s=>s.id!==id);save();go("calendar")}
function liftedWeight(value){const text=String(value??'').trim().toLowerCase().replace(/кг|kg/g,'').replace(/\s/g,'').replace(/,/g,'.');if(!text)return null;const parts=text.split(/[×xх*]/);if(parts.length>2||parts.some(x=>!/^\d+(?:\.\d+)?$/.test(x)))return null;const n=parts.reduce((a,b)=>a*Number(b),1);return Number.isFinite(n)&&n>=0?n:null}
function trainingLoad(s){let kg=0,sets=0,unweighted=0;for(const e of s?.exercises||[])for(const set of e.sets||[]){if(!s.finished&&!set.done)continue;const reps=Number(String(set.reps??'').trim().replace(',','.'));if(!Number.isFinite(reps)||reps<=0||!Number.isInteger(reps))continue;sets++;const weight=liftedWeight(set.weight);if(weight===null){unweighted++;continue}kg+=weight*reps}return {kg:Math.round(kg*100)/100,sets,unweighted}}
function loadLabel(kg){return kg.toLocaleString('ru-RU',{maximumFractionDigits:2})}
const reportMetrics=[
 ['duration','Затраченное время','мин'],
 ['heartRate','Средний пульс','уд/мин'],
 ['heartMax','Максимальный пульс','уд/мин'],
 ['activeCalories','Активные калории','ккал']
];
function reportMetricValue(session,key,unit){
 const value=String(session[key]??'').trim();
 return value?value+' '+unit:'—';
}
function reportFacts(session){
 return '<dl class="report-facts">'+reportMetrics.map(([key,label,unit])=>'<div><dt>'+label+'</dt><dd>'+esc(reportMetricValue(session,key,unit))+'</dd></div>').join('')+'</dl>';
}
function showReport(id){
 const s=ses(id);if(!s)return;if(isCardio(s))return cardioReport(s);const total=trainingLoad(s);
 const exercises=s.exercises.map(e=>{const load=trainingLoad({...s,exercises:[e]});return '<section class="report-exercise"><div class="section-heading"><h3>'+esc(e.num)+' '+esc(e.name)+'</h3><span>'+loadLabel(load.kg)+' кг</span></div><table class="report-sets"><thead><tr><th>Подход</th><th>Вес, кг</th><th>Повторы</th></tr></thead><tbody>'+e.sets.map((x,i)=>'<tr class="'+(!s.finished&&!x.done?'pending-set':'')+'"><td>'+(i+1)+(!s.finished&&!x.done?' · план':'')+'</td><td>'+esc(x.weight||'Без веса')+'</td><td>'+esc(x.reps||'—')+'</td></tr>').join('')+'</tbody></table>'+(e.rpe?'<p class="report-note">RPE '+esc(e.rpe)+'</p>':'')+(e.comment?'<p class="report-note">'+esc(e.comment)+'</p>':'')+'</section>'}).join('');
 const details=reportFacts(s);
 layout('Отчёт','', '<div class="row report-actions noprint"><button onclick="openSession(\''+s.id+'\')">К тренировке</button><button onclick="window.print()">Печать / PDF</button></div><article class="card training-report"><div class="report-brand">ALISA</div><header class="report-heading"><h2>'+esc(s.programName)+'</h2><p>'+fmt(s.date)+' · '+(s.finished?'Завершена':'Не завершена')+'</p></header><div class="report-total"><span>Поднято за тренировку</span><strong>'+loadLabel(total.kg)+' <small>кг</small></strong><span>Подходов: '+total.sets+' · Упражнений: '+s.exercises.length+'</span></div>'+exercises+details+(s.comment?'<p class="report-note">'+esc(s.comment)+'</p>':'')+'<p class="load-explanation">Сумма: вес × повторы. Для 3×2 учитываются обе гантели. Собственный вес не включён.'+(!s.finished?' В черновике учтены только отмеченные подходы.':'')+'</p></article>');window.scrollTo?.(0,0)
}
function setProgramType(id,type){const p=program(id);if(!p||!['cardio','strength'].includes(type))return;p.trainingType=type;save();render()}
function programs(){
 const list=db.programs.map((p,pi)=>'<details class="card program-card"><summary><span><strong>'+esc(p.name)+'</strong><small>'+(isCardio(p)?'Кардио':p.exercises.length+' упражнений')+'</small></span>'+lucide('chevron-down')+'</summary><div class="program-content"><label class="action">Формат<select onchange="setProgramType(\''+p.id+'\',this.value)"><option value="strength" '+(!isCardio(p)?'selected':'')+'>Силовая</option><option value="cardio" '+(isCardio(p)?'selected':'')+'>Кардио</option></select></label><div class="row action"><button class="small" onclick="renameProgram(\''+p.id+'\')">Переименовать</button></div>'+(isCardio(p)?'<p class="note">Время и калории записываются в тренировке.</p>':'<div class="program-exercises">'+p.exercises.map((e,ei)=>'<div class="row between program-exercise"><span>'+esc(e.num)+' '+esc(e.name)+'</span><button class="small" onclick="editProgramExercise(\''+p.id+'\',\''+e.id+'\')">Изменить</button></div>'+planEditor(pi,ei,e)).join('')+'</div><button class="small action" onclick="addExercise(\''+p.id+'\')">Добавить упражнение</button>')+'<div class="action"><button class="small" onclick="duplicateProgram(\''+p.id+'\')">Дублировать</button></div></div></details>').join('');
 layout('Планы','', '<button class="primary" onclick="createProgram()">'+lucide('plus')+' Новый план</button>'+list)
}
function createProgram(){const name=prompt("Название плана");if(!name?.trim())return;db.programs.push({id:uid(),name:name.trim(),exercises:[]});save();render()}
function renameProgram(id){const p=program(id),n=prompt("Название плана",p.name);if(!n?.trim())return;p.name=n.trim();save();render()}
function addExercise(id){const p=program(id),num=prompt("Номер, например 5.1");if(!num)return;const name=prompt("Название упражнения");if(!name)return;p.exercises.push({id:uid(),num,name,sets:[{weight:"",reps:""}],hint:""});save();render()}
function editProgramExercise(pid,eid){const e=program(pid).exercises.find(x=>x.id===eid);const name=prompt("Название",e.name);if(name===null)return;const num=prompt("Номер упражнения",e.num);if(num===null)return;const hint=prompt("Подсказка по технике",e.hint);if(hint===null)return;e.name=name;e.num=num;e.hint=hint;save();render()}
function duplicateProgram(id){const p=JSON.parse(JSON.stringify(program(id)));p.id=uid();p.name+=" · копия";p.exercises.forEach(e=>e.id=uid());db.programs.push(p);save();render()}

function reports(){
 const p=program(reportProgramId)||db.programs[0];if(!p){layout("Прогресс","Сравнение тренировок","<p>Добавь план.</p>");return}reportProgramId=p.id;
 const all=db.sessions.filter(s=>s.programId===p.id&&s.finished).sort((a,b)=>a.date.localeCompare(b.date));if(reportIds===null)reportIds=all.slice(-Math.min(2,all.length)).map(s=>s.id);
 else reportIds=reportIds.filter(id=>all.some(s=>s.id===id));
 const chosen=all.filter(s=>reportIds.includes(s.id));const display=chosen.slice(-4);
 const selections='<div class="card noprint"><h2>Сравнить тренировки</h2><label>План<select onchange="setReportProgram(this.value)">'+db.programs.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===p.id?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select></label><p class="muted" style="margin-top:14px">Выбери до четырёх дат для сравнения.</p><div class="report-date-grid">'+all.map(s=>'<label class="date-option"><input type="checkbox" '+(reportIds.includes(s.id)?'checked':'')+' onchange="toggleReportDate(\''+s.id+'\',this.checked)"><span>'+fmt(s.date)+'</span></label>').join('')+'</div><div class="row action"><button class="primary" onclick="downloadReport()">Сохранить картинку PNG</button><button onclick="window.print()">Печать / PDF</button></div></div>';
 let view='';
 if(!all.length){view='<div class="card">В этой программе ещё нет завершённых тренировок. </div>'}
 else if(!display.length){view='<div class="card">Выбери даты выше.</div>'}
 else{
  const cols=display.map(x=>'<th>'+esc(x.date.slice(8))+'/'+esc(x.date.slice(5,7))+'</th>').join('');
  let rows=p.exercises.map(ex=>{
   const vals=display.map(s=>{const e=s.exercises.find(x=>x.num===ex.num||x.id===ex.id);return '<td>'+(e?e.sets.map((st,i)=>'<div class="comparison-set"><small>'+(i+1)+'</small> '+esc(st.weight||'—')+' × '+esc(st.reps||'—')+'</div>').join(''):'—')+'</td>'}).join('');
   return '<tr><th class="comparison-exercise">'+esc(ex.num)+' '+esc(ex.name)+'</th>'+vals+'</tr>'
  }).join('');
  if(isCardio(p))rows='';
  rows+=reportMetrics.map(([key,label,unit])=>'<tr><th scope="row">'+label+'</th>'+display.map(s=>'<td>'+esc(reportMetricValue(s,key,unit))+'</td>').join('')+'</tr>').join('');
  view='<div class="card comparison-card"><div class="report-brand">ALISA</div><h2>'+esc(p.name)+'</h2><p class="muted">Сравнение тренировок · '+display.map(s=>esc(s.date.slice(8)+'.'+s.date.slice(5,7))).join(' / ')+'</p><div class="comparison-scroll"><table class="comparison-table"><thead><tr><th>'+(isCardio(p)?'Показатель':'Упражнение')+'</th>'+cols+'</tr></thead><tbody>'+rows+'</tbody></table></div></div>';
 }
 layout("Прогресс","Сравни несколько дат и сохрани готовую картинку для Владимира",progressTabs("reports")+selections+view)
}
function setReportProgram(id){reportProgramId=id;reportIds=null;render()}
function toggleReportDate(id,on){if(on){if(reportIds.length>=4){alert('Можно сравнить до четырёх тренировок');render();return}reportIds.push(id)}else reportIds=reportIds.filter(x=>x!==id);render()}
function wrapText(ctx,text,maxWidth){let lines=[],line='';for(const w of String(text).split(/\s+/)){const test=line?line+' '+w:w;if(ctx.measureText(test).width>maxWidth&&line){lines.push(line);line=w}else line=test}if(line)lines.push(line);return lines}
function downloadReport(){
 const p=program(reportProgramId);if(!p){alert('Сначала добавь программу');return}const sessions=db.sessions.filter(s=>(reportIds||[]).includes(s.id)&&s.programId===p.id).sort((a,b)=>a.date.localeCompare(b.date));if(!sessions.length){alert('Выбери хотя бы одну дату');return}
 if(isCardio(p))return downloadCardioReport(p,sessions);
 const W=1240,pad=42,colName=415,col=(W-2*pad-colName)/sessions.length,x0=pad,y0=230,rows=[];
 const cvs=document.createElement('canvas'),ctx=cvs.getContext('2d');ctx.font='27px Manrope, sans-serif';
 for(const ex of p.exercises){const nameLines=wrapText(ctx,ex.num+' '+ex.name,colName-32);const count=Math.max(3,...sessions.map(s=>s.exercises.find(e=>e.num===ex.num)?.sets.length||0));rows.push({ex,nameLines,height:Math.max(nameLines.length*33+30,count*32+42)})}
 const height=y0+rows.reduce((a,b)=>a+b.height,0)+66+reportMetrics.length*48;cvs.width=W;cvs.height=height;ctx.fillStyle='#f0f1f3';ctx.fillRect(0,0,W,height);
 ctx.fillStyle='#171717';ctx.font='700 48px sans-serif';ctx.fillText('ALISA',pad,80);ctx.fillStyle='#171717';ctx.font='600 25px sans-serif';ctx.fillText(p.name,pad,125);ctx.fillStyle='#686b72';ctx.font='21px sans-serif';ctx.fillText('СРАВНЕНИЕ ТРЕНИРОВОК',pad,164);
 ctx.fillStyle='#ececec';ctx.fillRect(pad,y0-55,W-pad*2,55);ctx.fillStyle='#171717';ctx.font='700 22px sans-serif';ctx.fillText('Упражнение',pad+16,y0-19);sessions.forEach((s,i)=>ctx.fillText(s.date.slice(8)+'.'+s.date.slice(5,7),pad+colName+i*col+20,y0-19));
 let yy=y0;for(const r of rows){ctx.fillStyle='#fff';ctx.fillRect(pad,yy,W-pad*2,r.height);ctx.strokeStyle='#e1e4eb';ctx.lineWidth=1;ctx.strokeRect(pad,yy,W-pad*2,r.height);ctx.beginPath();ctx.moveTo(pad+colName,yy);ctx.lineTo(pad+colName,yy+r.height);sessions.forEach((_,i)=>{if(i>0){ctx.moveTo(pad+colName+i*col,yy);ctx.lineTo(pad+colName+i*col,yy+r.height)}});ctx.stroke();ctx.font='600 22px sans-serif';ctx.fillStyle='#171717';r.nameLines.forEach((t,j)=>ctx.fillText(t,pad+14,yy+36+j*33));sessions.forEach((s,i)=>{const e=s.exercises.find(e=>e.num===r.ex.num),sets=e?.sets||[];ctx.font='21px sans-serif';ctx.fillStyle='#171717';sets.forEach((st,k)=>ctx.fillText((k+1)+'. '+(st.weight||'—')+' × '+(st.reps||'—'),pad+colName+i*col+18,yy+35+k*32))});yy+=r.height}
 reportMetrics.forEach(([key,label,unit],index)=>{
  const y=yy+index*48;
  ctx.fillStyle='#ececec';ctx.fillRect(pad,y,W-2*pad,47);
  ctx.fillStyle='#171717';ctx.font='600 21px sans-serif';ctx.fillText(label,pad+16,y+30);
  ctx.font='21px sans-serif';sessions.forEach((s,i)=>ctx.fillText(reportMetricValue(s,key,unit),pad+colName+i*col+18,y+30,col-24));
 });
 cvs.toBlob(b=>{if(!b)return;const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='ALISA-'+p.name.replace(/\s+/g,'-')+'-'+sessions.map(s=>s.date).join('_')+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)},'image/png')
}

function downloadCardioReport(p,sessions){const cvs=document.createElement('canvas');cvs.width=1240;cvs.height=550;const ctx=cvs.getContext('2d'),pad=42,colName=360,col=(1156-colName)/sessions.length;ctx.fillStyle='#fff';ctx.fillRect(0,0,1240,550);ctx.fillStyle='#171717';ctx.font='500 42px sans-serif';ctx.fillText('ALISA',pad,70);ctx.font='28px sans-serif';ctx.fillText(p.name,pad,120);ctx.fillStyle='#eee';ctx.fillRect(pad,160,1156,55);ctx.fillStyle='#171717';ctx.font='22px sans-serif';ctx.fillText('Показатель',pad+16,195);sessions.forEach((s,i)=>ctx.fillText(s.date.slice(8)+'.'+s.date.slice(5,7),pad+colName+i*col+16,195));reportMetrics.forEach(([key,name,unit],j)=>{const y=260+j*70;ctx.fillText(name,pad+16,y);sessions.forEach((s,i)=>ctx.fillText(reportMetricValue(s,key,unit),pad+colName+i*col+16,y,col-24))});cvs.toBlob(b=>{if(!b)return;const url=URL.createObjectURL(b),a=document.createElement('a');a.href=url;a.download='ALISA-cardio-'+sessions.map(s=>s.date).join('_')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)},'image/png')}
function progressTabs(active){return '<div class="tabs"><button class="'+(active==='history'?'selected':'')+'" onclick="go(\'history\')">История</button><button class="'+(active==='reports'?'selected':'')+'" onclick="go(\'reports\')">Сравнение</button></div>'}
function activityChart(){const today=localDate(new Date()),monday=addDays(today,-((new Date(today+'T12:00:00').getDay()+6)%7));let bars='';for(let i=7;i>=0;i--){const from=addDays(monday,-i*7),to=addDays(from,6),count=db.sessions.filter(x=>x.finished&&x.date>=from&&x.date<=to).length;bars+='<div class="activity-col"><strong>'+count+'</strong><div class="activity-track"><i style="height:'+Math.min(100,count/Math.max(4,...Array.from({length:8},(_,j)=>db.sessions.filter(x=>x.finished&&x.date>=addDays(monday,-j*7)&&x.date<=addDays(monday,-j*7+6)).length))*100)+'%"></i></div><small>'+from.slice(8)+'.'+from.slice(5,7)+'</small></div>'}return '<section class="card"><h2>Тренировки за 8 недель</h2><div class="activity-chart" role="img" aria-label="Количество завершённых тренировок по неделям">'+bars+'</div></section>'}
function history(){layout("Прогресс","",progressTabs('history')+activityChart()+(db.sessions.length?db.sessions.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(s=>'<article class="card history-item"><div class="section-heading"><div><h2>'+esc(s.programName)+'</h2><small>'+fmt(s.date)+'</small><p class="history-load">'+(isCardio(s)?esc(s.duration||'—')+' мин · '+calorieLabel(s)+' ккал':loadLabel(trainingLoad(s).kg)+' кг поднято')+'</p></div><span class="badge">'+(s.finished?'Завершена':'Не завершена')+'</span></div><div class="row action"><button onclick="openSession(\''+s.id+'\')">Открыть</button><button onclick="showReport(\''+s.id+'\')">Отчёт</button></div></article>').join(''):'<p class="empty">Пока нет тренировок. Начни тренировку на главной.</p>'))}
const metricNames={weight:"Вес",bodyfat:"Процент жира",muscle:"Мышечная масса",inbody:"InBody",cycle_start:"Начало цикла",cycle_end:"Конец цикла",cycle_day:"День цикла",pms:"ПМС",ovulation:"Овуляция",sleep:"Сон",mood:"Самочувствие",waist:"Талия",hips:"Бёдра",height:"Рост",chest:"Грудь",thigh:"Бедро",other:"Другое"};
let metricTab="weight";
function setMetricTab(tab){metricTab=['weight','body','other'].includes(tab)?tab:'weight';metrics()}
const cycleTypes=["cycle_start","cycle_end","cycle_day","pms","ovulation"];
function metricCards(list){return list.length?'<div class="measurement-list">'+list.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(m=>'<article class="measurement"><div><strong>'+esc(metricNames[m.type]||m.type)+'</strong><span class="measurement-value">'+esc(m.value)+(m.type==='weight'?' кг':['waist','hips','height','chest','thigh'].includes(m.type)?' см':'')+'</span><small>'+fmt(m.date)+(m.certainty==='estimated'?' · Прогноз':'')+'</small>'+(m.source?'<small>'+esc(m.source)+'</small>':'')+(m.note?'<p>'+esc(m.note)+'</p>':'')+'</div><button class="small" aria-label="Удалить запись '+esc(metricNames[m.type]||m.type)+' за '+esc(m.date)+'" onclick="deleteMetric(\''+m.id+'\')">'+lucide("trash-2")+'</button></article>').join('')+'</div>':'<p class="empty">Пока нет записей</p>'}
function metrics(){
 const tabs='<div class="tabs">'+[['weight','Вес'],['body','Объёмы'],['other','Другое']].map(([id,name])=>'<button class="'+(metricTab===id?'selected':'')+'" onclick="setMetricTab(\''+id+'\')">'+name+'</button>').join('')+'</div>';
 let form='',list=[];
 if(metricTab==='cycle'){
 list=db.measurements.filter(m=>cycleTypes.includes(m.type));
 form='<section class="card"><form class="metric-form" onsubmit="addCycleEvent(event)"><label>Дата<input id="cycleDate" type="date" value="'+day+'" required></label><label>Отметка<select id="cycleType"><option value="pms">ПМС</option><option value="ovulation">Овуляция</option><option value="cycle_start">Начало месячных</option><option value="cycle_end">Последний день месячных</option></select></label><label>Источник<select id="cycleSource"><option value="reported">Моя отметка</option><option value="flo_estimate">Прогноз Flo</option><option value="estimate">Мой расчёт</option></select></label><label>Заметка<input id="cycleNote" placeholder="Необязательно"></label><p class="note">Прогнозы отмечены отдельно от фактических дат.</p><button class="primary full" type="submit">Сохранить отметку</button></form></section>';
 }else if(metricTab==='body'){
 list=db.measurements.filter(m=>['waist','hips','chest','thigh'].includes(m.type));
 form='<section class="card"><form class="metric-form" onsubmit="saveBody(event)"><label>Дата<input id="bodyDate" type="date" value="'+day+'" required></label>'+[['waist','Талия'],['hips','Бёдра'],['chest','Грудь'],['thigh','Бедро']].map(([id,name])=>'<label>'+name+', см<input id="body-'+id+'" inputmode="decimal" placeholder="0,0"></label>').join('')+'<label>Заметка<input id="bodyNote" placeholder="Необязательно"></label><button type="submit" class="primary full">Сохранить замеры</button></form></section>';
 }else{
 const weight=metricTab==='weight';list=db.measurements.filter(m=>weight?m.type==='weight':!['weight','height','waist','hips','chest','thigh',...cycleTypes].includes(m.type));
 form=(weight?weightChart():'')+'<section class="card"><form class="metric-form" onsubmit="addMetric(event)"><label>Дата<input id="mDate" type="date" required value="'+day+'"></label>'+(weight?'<input type="hidden" id="mType" value="weight">':'<label>Показатель<select id="mType">'+['bodyfat','muscle','inbody','sleep','mood','other'].map(x=>'<option value="'+x+'">'+metricNames[x]+'</option>').join('')+'</select></label>')+'<label>'+(weight?'Вес, кг':'Значение')+'<input id="mValue" required '+(weight?'inputmode="decimal"':'')+' placeholder="'+(weight?'63,9':'Значение')+'"></label><label>Источник<input id="mSource" placeholder="'+(weight?'Весы':'Необязательно')+'"></label><label>Заметка<input id="mNote" placeholder="Необязательно"></label><button class="primary full" type="submit">Сохранить</button></form></section>';
 }
 layout("Замеры","",tabs+form+'<section class="card"><h2>История</h2>'+metricCards(list)+'</section>')
}
function numericMetric(value){const text=String(value).trim().replace(',','.');return /^\d+(?:\.\d+)?$/.test(text)?Number(text):NaN}
function saveBody(event){event.preventDefault();const date=$("bodyDate").value,note=$("bodyNote").value.trim(),entries=[];for(const type of ['waist','hips','chest','thigh']){const value=$("body-"+type).value.trim();if(!value)continue;const number=numericMetric(value);if(!Number.isFinite(number)||number<=0)return alert('Введи замеры числом, например 72,5');entries.push({id:uid(),date,type,value,source:'Ручной ввод',note})}if(!date||!entries.length)return alert('Укажи дату и хотя бы один замер');db.measurements.push(...entries);save();render()}
function weightChart(){
 const points=db.measurements.filter(m=>m.type==='weight').map(m=>({...m,n:numericMetric(m.value)})).filter(m=>Number.isFinite(m.n)&&m.n>0).sort((a,b)=>a.date.localeCompare(b.date));
 if(!points.length)return '<section class="card"><h2>Вес</h2><p class="empty">Добавь вес, чтобы увидеть график.</p></section>';
 const recent=points.slice(-30),min=Math.min(...recent.map(m=>m.n))-0.5,max=Math.max(...recent.map(m=>m.n))+0.5,coords=recent.map((m,i)=>[20+(recent.length===1?140:i/(recent.length-1)*280),100-(m.n-min)/(max-min)*80]),latest=points.at(-1),delta=latest.n-points[0].n;
 return '<section class="card"><div class="section-heading"><h2>Вес</h2><strong>'+esc(latest.value)+' кг</strong></div><svg class="weight-chart" viewBox="0 0 320 120" role="img" aria-label="График веса: '+recent.map(m=>esc(m.date+' '+m.value+' кг')).join(', ')+'"><path d="M20 100H300" stroke="var(--line)"/><polyline points="'+coords.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="var(--accent-strong)" stroke-width="2.5"/>'+coords.map(p=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="3.5" fill="var(--accent-strong)"/>').join('')+'</svg><div class="row between muted"><small>'+fmt(recent[0].date)+'</small><small>'+fmt(latest.date)+'</small></div>'+(points.length>1?'<p class="note">Изменение с первой записи: '+(delta>0?'+':'')+delta.toFixed(1).replace('.',',')+' кг</p>':'')+'</section>'
}
function saveHeight(event){event.preventDefault();const value=$("profileHeight").value.trim(),n=numericMetric(value);if(!Number.isFinite(n)||n<=0||n>300)return alert('Укажи рост в сантиметрах');db.measurements.push({id:uid(),date:localDate(new Date()),type:'height',value,source:'Ручной ввод',note:''});save();render()}

function addCycleEvent(event){
 event.preventDefault();
 const date=$("cycleDate").value,type=$("cycleType").value,kind=$("cycleSource").value,note=$("cycleNote").value.trim();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!["pms","ovulation","cycle_start","cycle_end"].includes(type)||!["reported","flo_estimate","estimate"].includes(kind))return alert("Выбери дату, отметку и источник");
 const id="cycle-"+date+"-"+type+"-"+kind,estimated=kind!=="reported";
 const entry={id,date,type,value:estimated?"Прогноз":"Моя отметка",source:kind==="flo_estimate"?"Flo · прогноз":kind==="estimate"?"Ручной расчёт":"Запись пользователя",note,certainty:estimated?"estimated":"reported"};
 const old=db.measurements.findIndex(m=>m.id===id);
 if(old>=0)db.measurements[old]=entry;else db.measurements.push(entry);
 save();render()
}

function addMetric(e){e.preventDefault();const type=$("mType").value,value=$("mValue").value.trim(),date=$("mDate").value;if(!date||!value)return;if(type==='weight'&&(!Number.isFinite(numericMetric(value))||numericMetric(value)<=0))return alert('Введи вес числом, например 63,9');db.measurements.push({id:uid(),date,type,value,source:$("mSource").value,note:$("mNote").value});save();render()}
function deleteMetric(id){if(!confirm("Удалить измерение?"))return;db.measurements=db.measurements.filter(x=>x.id!==id);save();render()}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function backup(){download("alisa-backup-"+localDate(new Date())+".json",JSON.stringify(db,null,2),"application/json")}
function dataPage(){
 const height=db.measurements.filter(m=>m.type==='height').reverse().sort((a,b)=>b.date.localeCompare(a.date))[0];
 layout("Личный кабинет","",'<section class="card"><form class="metric-form" onsubmit="saveHeight(event)"><label>Рост, см<input id="profileHeight" inputmode="decimal" value="'+esc(height?.value||'')+'" placeholder="Указать рост" required></label><button type="submit">Сохранить рост</button></form></section>'+weightChart()+'<div class="card"><h2>Синхронизация</h2><p>'+db.sessions.length+' тренировок · '+db.measurements.length+' показателей</p><p id="cloudStatus" class="note" role="status">'+esc(syncLabel())+'</p><div id="syncConflict" '+(syncConflict?'':'hidden')+' class="note"><p>Запись изменена на двух устройствах. Выбери версию; перед выбором скачается копия.</p><button onclick="cloudResolve(\'local\')">С этого устройства</button><button onclick="cloudResolve(\'remote\')">Из базы</button></div></div><details class="card"><summary>Копии и перенос</summary><button class="action" onclick="backup()">Скачать копию дневника</button><label class="action">Добавить старую историю<input type="file" accept=".json,application/json" onchange="importHistory(this)"></label><label class="action">Восстановить копию<input type="file" accept=".json,application/json" onchange="restoreBackup(this)"></label><label class="action">Импорт показателей CSV<input type="file" accept=".csv,text/csv" onchange="importCsv(this)"></label><div id="preview" class="action"></div><button class="action" onclick="cloudLogout()">Выйти на этом устройстве</button></details>')
}

async function importHistory(input){
 const file=input.files?.[0];if(!file)return;
 try{
  const doc=JSON.parse(await file.text());if(doc.format!=="foxy-seed-v1"||!Array.isArray(doc.sessions)||!Array.isArray(doc.measurements))throw Error("Это не файл истории ALISA");
  if(!doc.sessions.every(s=>s.id&&s.date&&s.programId&&Array.isArray(s.exercises)))throw Error("Некорректная структура тренировок");
  if(!doc.measurements.every(m=>m.id&&m.date&&m.type))throw Error("Некорректные измерения");
  const knownS=new Set(db.sessions.map(s=>s.id)),knownM=new Set(db.measurements.map(m=>m.id));
  const sessions=doc.sessions.filter(s=>!knownS.has(s.id));
  const measurements=doc.measurements.filter(m=>!knownM.has(m.id));
  if(!confirm("Добавить "+sessions.length+" тренировок и "+measurements.length+" показателей? Существующие записи не будут изменены."))return;
  db.sessions.push(...sessions);db.measurements.push(...measurements);save();
  render();alert("Импортировано: "+sessions.length+" тренировок и "+measurements.length+" показателей");
 }catch(err){alert("Не удалось импортировать историю: "+err.message)}
}

async function restoreBackup(input){const file=input.files[0];if(!file)return;try{const d=JSON.parse(await file.text());if(!Array.isArray(d.programs)||!Array.isArray(d.sessions)||!Array.isArray(d.measurements)||typeof d.schedule!=="object")throw Error("Неверный формат ALISA");if(!confirm("Заменить все записи из этого браузера импортированными?"))return;db=d;save();render();alert("Восстановлено")}catch(e){alert("Импорт не выполнен: "+e.message)}}
function csvRows(text){const out=[];let row=[],val="",quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){val+='"';i++}else quoted=!quoted}else if(c===","&&!quoted){row.push(val);val=""}else if((c==="\n"||c==="\r")&&!quoted){if(c==="\r"&&text[i+1]==="\n")i++;row.push(val);if(row.some(x=>x.trim()))out.push(row);row=[];val=""}else val+=c}row.push(val);if(row.some(x=>x.trim()))out.push(row);return out}
async function importCsv(input){const file=input.files[0];if(!file)return;try{const rows=csvRows((await file.text()).replace(/^\uFEFF/,""));const header=rows.shift().map(x=>x.trim().toLowerCase());const required=["date","type","value","source","note"];if(required.some(k=>!header.includes(k)))throw Error("Нужны колонки: "+required.join(", "));const valid=rows.map(r=>Object.fromEntries(required.map(k=>[k,(r[header.indexOf(k)]||"").trim()]))).filter(r=>/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&r.type&&r.value);$("preview").innerHTML='<p>Найдено корректных записей: '+valid.length+' из '+rows.length+'. Добавить в дневник?</p><button class="primary" id="confirmCsv">Импортировать</button>';$("confirmCsv").onclick=()=>{db.measurements.push(...valid.map(r=>({...r,id:uid()})));save();render();alert("Добавлено "+valid.length+" записей")}}catch(e){alert("Ошибка CSV: "+e.message)}}


const CLOUD_CONFIG={url:"https://ktutaxylnqchvlgfuoeh.supabase.co",key:"sb_publishable_1s1qUg4NI3DIPcU71g2I9w_iL_kXWx1"};
const CLOUD_SESSION_KEY="foxy-cloud-session-v2",CLOUD_OWNER_KEY="foxy-diary-owner-v1";
let syncReady=false,syncBusy=false,syncTimer=null,syncUser=null,syncHistory=null,syncConflict=false,syncMessage="Дневник готов · сохранение на телефоне";
const cloudConfig=()=>CLOUD_CONFIG;
const cloudSession=()=>{try{return JSON.parse(localStorage.getItem(CLOUD_SESSION_KEY)||sessionStorage.getItem("foxy-cloud-session-v1")||"{}")}catch(_){return {}}};
function syncLabel(){return syncMessage}
function cloudInfo(message){syncMessage=message;for(const id of ["cloudStatus","syncBadge"]){const el=$(id);if(el)el.textContent=message}const box=$("syncConflict");if(box)box.hidden=!syncConflict}
function storeCloudSession(r){localStorage.setItem(CLOUD_SESSION_KEY,JSON.stringify({access_token:r.access_token,refresh_token:r.refresh_token,expires_at:Date.now()+Number(r.expires_in||3600)*1000}));sessionStorage.removeItem("foxy-cloud-session-v1")}
async function cloudRequest(path,opts={}){
 const s=cloudSession(),res=await fetch(CLOUD_CONFIG.url+path,{...opts,headers:{apikey:CLOUD_CONFIG.key,"Content-Type":"application/json",...(s.access_token?{Authorization:"Bearer "+s.access_token}:{}),...(opts.headers||{})}});
 const raw=await res.text();let data;try{data=raw?JSON.parse(raw):null}catch(_){data=null}
 if(!res.ok){const error=Error(data?.msg||data?.message||data?.error_description||data?.error||("Ошибка сервера "+res.status));error.status=res.status;throw error}
 return data
}
async function cloudAuthenticated(){
 let s=cloudSession();if(!s.access_token)throw Error("Для облака нужен вход в учётную запись");
 const refresh=async()=>{const current=cloudSession();if(!current.refresh_token)throw Error("Для облака нужен повторный вход");const r=await cloudRequest("/auth/v1/token?grant_type=refresh_token",{method:"POST",body:JSON.stringify({refresh_token:current.refresh_token})});if(!r?.access_token)throw Error("Для облака нужен повторный вход");storeCloudSession(r)};
 let renewed=false;if(!s.expires_at||Date.now()>s.expires_at-60000){await refresh();renewed=true}
 let u;try{u=await cloudRequest("/auth/v1/user")}catch(e){if(e.status!==401||renewed)throw e;await refresh();u=await cloudRequest("/auth/v1/user")}
 if(!u?.id)throw Error("Для облака нужен повторный вход");
 if(!u.email_confirmed_at)throw Error("Подтверди email по письму");
 return u
}
function validDiary(x){return x&&Array.isArray(x.programs)&&Array.isArray(x.sessions)&&Array.isArray(x.measurements)&&x.schedule&&typeof x.schedule==="object"&&!Array.isArray(x.schedule)}
function sameValue(a,b){const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==="object"?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;return JSON.stringify(stable(a))===JSON.stringify(stable(b))}
function mergeDiary(base,local,remote,preference){
 if(!validDiary(base)||!validDiary(local)||!validDiary(remote))throw Error("Неверный формат дневника");
 const equal=sameValue;
 function pick(b,l,r,name){if(equal(l,b))return r;if(equal(r,b)||equal(l,r))return l;if(preference==="local")return l;if(preference==="remote")return r;const e=Error("Эта запись изменена на двух устройствах: "+name+". Выбери версию в разделе «Данные».");e.conflict=true;throw e}
 const out={...remote,...local,version:3};
 for(const section of ["programs","sessions","measurements"]){
  const maps=[base,local,remote].map(d=>new Map(d[section].map(x=>[x.id,x]))),ids=new Set([...maps[1].keys(),...maps[2].keys()]);
  out[section]=[];
  for(const id of ids){const v=pick(...maps.map(m=>m.get(id)),section==="sessions"?"тренировка":section==="programs"?"программа":"показатель");if(v!==undefined)out[section].push(v)}
 }
 out.historyImports=[...new Set([...(local.historyImports||[]),...(remote.historyImports||[])])];
 out.schedule={};for(const date of new Set([...Object.keys(local.schedule),...Object.keys(remote.schedule)])){const v=pick(base.schedule[date],local.schedule[date],remote.schedule[date],"план на "+date);if(v!==undefined)out.schedule[date]=v}
 return out
}
function queueCloudSync(){
 if(!syncReady)return;
 clearTimeout(syncTimer);cloudInfo(navigator.onLine===false?"Без интернета · изменения сохранены на устройстве":"Сохранено на устройстве · отправляю в облако");
 if(navigator.onLine!==false)syncTimer=setTimeout(()=>syncCloud(),900)
}
async function syncCloud(preference){
 if(!syncReady||syncBusy)return;
 if(navigator.onLine===false){cloudInfo("Без интернета · изменения сохранены на устройстве");return}
 syncBusy=true;clearTimeout(syncTimer);
 try{
  const u=await cloudAuthenticated();if(u.id!==syncUser)throw Error("Учётная запись изменилась. Войди ещё раз");
  const owner=localStorage.getItem(CLOUD_OWNER_KEY);if(owner&&owner!==u.id)throw Error("На устройстве дневник другой учётной записи. Войди в прежнюю учётную запись");
  const captured=JSON.parse(JSON.stringify(db));
  const rows=await cloudRequest("/rest/v1/foxy_diaries?user_id=eq."+encodeURIComponent(u.id)+"&select=payload,revision");
  const row=rows?.[0],remote=row?.payload||initial();
  let cached;try{cached=JSON.parse(localStorage.getItem("foxy-cloud-base-"+u.id)||"null")}catch(_){}
  const base=cached?.payload||initial(),merged=mergeDiary(base,captured,remote,preference);
  if(syncHistory&&!merged.historyImports.includes("private-history-v1")){const ids=new Set(merged.sessions.map(x=>x.id)),mids=new Set(merged.measurements.map(x=>x.id));merged.sessions.push(...syncHistory.sessions.filter(x=>!ids.has(x.id)));merged.measurements.push(...syncHistory.measurements.filter(x=>!mids.has(x.id)));merged.historyImports.push("private-history-v1")}
  const saved=await cloudRequest("/rest/v1/rpc/foxy_save_diary",{method:"POST",body:JSON.stringify({p_payload:merged,p_revision:row?.revision||0})});
  if(!validDiary(saved?.payload))throw Error("Сервер вернул неверный формат");
  db=mergeDiary(captured,db,saved.payload,"local");
  localStorage.setItem(STORE,JSON.stringify(db));localStorage.setItem(CLOUD_OWNER_KEY,u.id);localStorage.setItem("foxy-cloud-base-"+u.id,JSON.stringify(saved));
  syncConflict=false;cloudInfo("Синхронизировано · "+new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"}));
  if(!sameValue(db,saved.payload))syncTimer=setTimeout(()=>syncCloud(),900);
  else if(!document.activeElement?.matches?.("input,textarea,select"))render()
 }catch(e){
  syncConflict=!!e.conflict||String(e.message).includes("FOXY_REVISION_CONFLICT");
  cloudInfo(syncConflict?"Изменения сохранены на устройстве. "+(e.conflict?e.message:"Дневник обновился на другом устройстве. Нажми «Синхронизировать», чтобы повторить."):navigator.onLine===false?"Без интернета · изменения сохранены на устройстве":"Сохранено на устройстве · "+e.message)
 }finally{syncBusy=false}
}
async function connectCloud(){
 syncReady=false;const u=await cloudAuthenticated();
 const owner=localStorage.getItem(CLOUD_OWNER_KEY);if(owner&&owner!==u.id)throw Error("На устройстве дневник другой учётной записи. Войди в прежнюю учётную запись");
 syncUser=u.id;
 syncHistory=await cloudRequest("/rest/v1/rpc/foxy_claim_history",{method:"POST",body:"{}"});
 if(syncHistory&&(!Array.isArray(syncHistory.sessions)||!Array.isArray(syncHistory.measurements)))throw Error("Неверный формат старой истории");
 pinUnlocked=true;syncReady=true;render();await syncCloud()
}

async function cloudLogin(event){
 if(event)event.preventDefault();
 const button=$("passwordLogin");
 try{
 const email=$("cloudEmail").value.trim().toLowerCase(),password=$("cloudPassword").value;
 if(!email||!password)throw Error("Укажи логин и пароль");
 if(button){button.disabled=true;button.textContent="Вхожу…"}
 const r=await cloudRequest("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email,password})});
 if(!r?.access_token)throw Error("Не удалось получить сеанс входа");
 storeCloudSession(r);$("cloudPassword").value="";await connectCloud()
 }catch(e){cloudInfo("Не удалось войти: "+(String(e.message).includes("Invalid login credentials")?"Проверь email и пароль. Если пароль ещё не задан или забыт, нажми «Не помню пароль».":String(e.message).includes("Email not confirmed")?"Подтверди email по письму, затем войди.":e.message))}
 finally{if(button){button.disabled=false;button.textContent="Войти"}}
}

async function cloudSendLoginLink(event){
 if(event)event.preventDefault();
 const button=$("sendLoginLink");
 try{
 const email=$("cloudEmail").value.trim().toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error("Укажи корректный email");
 const wait=Number(sessionStorage.getItem("foxy-email-resend-at")||0)-Date.now();if(wait>0)throw Error("Повторить отправку можно через "+Math.ceil(wait/1000)+" сек.");
 if(button){button.disabled=true;button.textContent="Отправляю письмо…"}
 await cloudRequest("/auth/v1/otp?redirect_to="+encodeURIComponent("https://alisiatkc.github.io/foxy-diary/index.html"),{method:"POST",body:JSON.stringify({email,create_user:true})});
 sessionStorage.setItem("foxy-email-resend-at",String(Date.now()+60000));
 cloudInfo("Письмо отправлено. Открой последнее письмо от Supabase и нажми Sign in / Войти. Ссылка одноразовая. Пароль не нужен. Проверь также «Спам».")
 }catch(e){cloudInfo("Не удалось отправить письмо: "+(e.status===429?"Слишком много запросов. Подожди немного и повтори.":e.message))}
 finally{if(button){button.disabled=false;button.textContent="Отправить письмо"}}
}
async function cloudLogout(){
 clearTimeout(syncTimer);syncReady=false;syncUser=null;pinUnlocked=false;
 try{await cloudRequest("/auth/v1/logout",{method:"POST"})}catch(_){}
 localStorage.removeItem(CLOUD_SESSION_KEY);sessionStorage.removeItem("foxy-cloud-session-v1");syncConflict=false;cloudInfo("Выполнен выход · локальные записи сохранены");render()
}
async function cloudResolve(preference){
 if(!confirm("Сохранить резервную копию и при различиях использовать "+(preference==="local"?"версию этого устройства":"облачную версию")+"? Записи без различий будут объединены."))return;
 backup();await syncCloud(preference)
}
async function cloudPush(){if(!syncReady){try{await connectCloud()}catch(e){cloudInfo(e.message)}}else await syncCloud()}

function cloudCancelRecovery(){sessionStorage.removeItem("foxy-recovery-mode");go("calendar")}
async function cloudForgotPassword(){
 try{const email=$("cloudEmail").value.trim();if(!email)throw Error("Укажи email своей учётной записи");
 await cloudRequest("/auth/v1/recover?redirect_to="+encodeURIComponent("https://alisiatkc.github.io/foxy-diary/index.html"),{method:"POST",body:JSON.stringify({email})});
 cloudInfo("Письмо для восстановления отправлено. Открой ссылку Reset password из последнего письма; затем задай новый пароль в ALISA. Проверь также «Спам».")
 }catch(e){cloudInfo("Не удалось отправить письмо: "+e.message)}
}
async function cloudSetNewPassword(event){
 event.preventDefault();
 try{const password=$("newPassword").value,confirmation=$("newPasswordConfirm").value;
 if(password.length<8)throw Error("Пароль должен содержать не менее 8 символов");if(password!==confirmation)throw Error("Пароли не совпадают");
 await cloudRequest("/auth/v1/user",{method:"PUT",body:JSON.stringify({password})});
 $("newPassword").value="";$("newPasswordConfirm").value="";sessionStorage.removeItem("foxy-recovery-mode");
 await connectCloud()
 }catch(e){cloudInfo("Не удалось сохранить пароль: "+e.message)}
}
function consumeAuthCallback(){
 const params=new URLSearchParams(window.location.hash.replace(/^#/,""));
 if(params.has("error_description")){cloudInfo("Ссылка недействительна или устарела. Запроси новое письмо кнопкой «Получить письмо для входа».");window.history.replaceState(null,"",window.location.pathname+window.location.search);page="data";render();return true}
 if(params.get("access_token")&&params.get("refresh_token")){
 storeCloudSession({access_token:params.get("access_token"),refresh_token:params.get("refresh_token"),expires_in:Number(params.get("expires_in")||3600)});
 window.history.replaceState(null,"",window.location.pathname+window.location.search);
 if(params.get("type")==="recovery")sessionStorage.setItem("foxy-recovery-mode","1");else{sessionStorage.removeItem("foxy-recovery-mode");page="history"}
 }
 if(sessionStorage.getItem("foxy-recovery-mode")==="1"){syncReady=false;page="data";render();return true}
 return false
}

async function startCloud(){if(consumeAuthCallback())return;if(!cloudSession().access_token)return;try{await connectCloud()}catch(e){cloudInfo("Дневник доступен на телефоне · облако пока не подключено")}}
window.addEventListener("online",()=>{if(syncReady)syncCloud();else startCloud()});
window.addEventListener("offline",()=>cloudInfo("Без интернета · изменения сохраняются на устройстве"));
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&syncReady)syncCloud()});

render();
startCloud();

