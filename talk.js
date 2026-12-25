/* ---------- живой BMO поверх любого раздела: нажал и говоришь. Видит экран и прогресс ---------- */
(()=>{
const min=sec=>Math.round(sec/60);
const stored=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch(e){return{}}};
/* сколько и как учится: по дням, по занятиям, словам и книге */
function progress(){
  const days=Object.keys(S.days||{}).sort().slice(-14),book=stored('bookTime'),done=Object.keys(stored('bookDone'));
  const what={};
  Object.keys(S.log||{}).sort().slice(-7).forEach(d=>(S.log[d].a||[]).forEach(([,name,sec])=>{const k=String(name).replace(/ \(до [\d:]+\)$/,'');what[k]=(what[k]||0)+sec}));
  const top=Object.entries(what).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([k,s])=>`${k} ${min(s)} мин`);
  const all=Object.values(S.days||{}).reduce((a,d)=>a+(d.sec||0),0);
  return[`Сегодня ${dstr()}. Цель в день: ${S.minutes} мин. Уровень: ${S.level}.`,
    `Минуты по дням: ${days.map(d=>`${d}: ${min(S.days[d].sec||0)}`).join(', ')||'занятий ещё не было'}.`,
    `Дней подряд: ${streak()}. Всего часов: ${(all/3600).toFixed(1)}. Слов выучено надолго: ${learned()}, в тренировке: ${Object.keys(S.srs||{}).length}.`,
    top.length?`Что делал за неделю: ${top.join(', ')}.`:'',
    Object.keys(book).length?`Чтение учебника, минуты по дням: ${Object.keys(book).sort().slice(-14).map(d=>`${d}: ${min(book[d])}`).join(', ')}.`:'',
    done.length?`В учебнике отмечено пройденным: ${done.length} тем и текстов.`:'',
    (S.mistakes||[]).length?`Последние ошибки: ${S.mistakes.slice(-10).map(m=>m.wrong+' → '+m.right).join('; ')}.`:''].filter(Boolean).join('\n');
}
const memoryBase=memory;
memory=live=>memoryBase(live)+'\nSTUDENT PROGRESS inside the app (real data, use it when asked how they study or when making plans):\n'+progress();
window.studyProgress=progress;

const screen=()=>(window.askContext?askContext():$('#view').innerText.slice(0,4000))+
  ($('#view form button.go:not(:disabled)')&&$('#view form .q')?'\n\nНа экране незаконченный тест: объясняй правила и подсказывай, но не называй правильный вариант.':'');
window.liveSystem=()=>`\nYou are now talking by voice, floating over the whole app. The student can move between sections while you talk. When they say "this word", "here", "this" or ask about what they see, call look_at_screen first, never guess. For a question about a word tell the meaning, other translations, level A1-C2, how to place it in a sentence, two examples, who uses it and where. Name a song or a film with that word only if you are sure it is right; never recite lyrics. Call get_progress before judging how they study. Do what they ask with the tools: create_plan, save_to_folder, open_section. Never claim you did something without calling the tool.\n\nSCREEN AT THE START:\n${screen().slice(0,2500)}`;

const str={type:'STRING'},fn=(name,description,props,required)=>({name,description,...(props?{parameters:{type:'OBJECT',properties:props,required}}:{})});
window.liveTools=()=>[
  fn('look_at_screen','Text the student sees right now: section, open card, selection, last tapped word.'),
  fn('get_progress','How much and what the student studied, streak, words, mistakes.'),
  fn('create_plan','Create and save a study plan in the app.',{request:{...str,description:'Russian request with duration, e.g. "составь план на 4 недели до IELTS 6, 2 часа в день"'}},['request']),
  fn('save_to_folder','Save a test, story, essay, explanation or word list into the folder section.',{title:str,text:str},['title','text']),
  fn('open_section','Open a section of the app.',{section:{...str,description:'one of: '+GROUPS.flatMap(g=>g[1]).map(x=>`${x[0]} (${x[2]})`).join(', ')}},['section'])];
window.liveTool=(name,args={})=>{
  if(name==='look_at_screen')return screen();
  if(name==='get_progress')return progress();
  if(name==='create_plan'){const req=parsePlan(String(args.request||''));if(!req)return'Не понял срок: уточни у ученика, на сколько дней, недель или месяцев нужен план.';
    const p=makePlan(req);save();toast('План сохранён в разделе «Мой план»');return`Сохранён план: ${p.title}, ${p.list.length} дней, ${p.minutes} минут в день. ${p.warn||''}`}
  if(name==='save_to_folder'){if(!args.text)return'Пустой текст, не сохранено.';keepMaterial('notes',args.title||'От BMO',args.text);toast('Сохранено в «Мою папку»');return'Сохранено в «Мою папку».'}
  if(name==='open_section'){const id=String(args.section||'').split(' ')[0];if(!V[id])return'Нет такого раздела.';location.hash=id;return'Открыто.'}
  return'Неизвестное действие.';
};

/* маленькая плашка, пока идёт разговор */
const dock=$('#dock'),textDock=dock.onclick;
let pill=null;
function show(){
  if(!pill){pill=document.createElement('div');pill.id='livepill';pill.setAttribute('role','status');
    pill.innerHTML='<span></span><button type="button" class="lw">Написать</button><button type="button" class="ls">Закончить</button>';document.body.append(pill);
    pill.querySelector('.ls').onclick=()=>stopLive();pill.querySelector('.lw').onclick=()=>{stopLive();window.askOpen?.()}}
  pill.hidden=false;
}
window.liveHint=(text,ended)=>{
  if(!pill||pill.hidden)return;
  if(ended){pill.hidden=true;dock.classList.remove('on');if(text)toast(text);return}
  pill.querySelector('span').textContent=text;
};
window.talk=()=>{show();dock.classList.add('on');startLive({keep:true})};
const canTalk=()=>S.key&&navigator.onLine&&navigator.mediaDevices?.getUserMedia&&window.WebSocket;
dock.onclick=e=>{
  if(window.liveOn?.())return stopLive();
  const panel=$('#askbmo');
  if((panel&&!panel.hidden)||!canTalk())return textDock(e);
  talk();
};
dock.title='Поговорить с BMO';dock.setAttribute('aria-label','Поговорить с BMO');
const label=dock.querySelector('.dlabel');if(label)label.textContent='Говорить';

/* разбор учёбы на странице «Прогресс» */
const statsBase=V.stats;
V.stats=()=>{const v=statsBase();return{
  html:v.html+`<div class="box mt"><h3>Разбор от BMO</h3><p class="mute small">ИИ посмотрит на твоё время, занятия, слова и ошибки и скажет, что получается, что хромает и что делать дальше.</p><div class="row"><button type="button" class="go" id="anz">Разобрать мою учёбу</button></div><div id="anzout" aria-live="polite">${S.analysis?`<p class="mute small">${esc(S.analysis.d)}</p>${docHtml(S.analysis.text)}`:''}</div></div>`,
  init(r){v.init?.(r);$('#anz').onclick=async e=>{const b=e.target,out=$('#anzout');
    if(!S.key){out.textContent='Нужен ключ ИИ: он вставляется в настройках.';return}
    b.disabled=true;out.textContent='Смотрю твои занятия...';
    try{const text=await ai([{text:'Разбери мою учёбу по этим данным. Пиши по-русски, прямо и коротко, без похвалы ради похвалы. Четыре части с заголовками «## »: что получается; что хромает; что делать на этой неделе по дням и минутам; один честный прогноз. Ничего не выдумывай: если данных мало, так и скажи.\n\n'+progress()}],{system:'You are BMO, a professional English teacher analysing real study data.'});
      S.analysis={d:dstr(),text:String(text).slice(0,6000)};save();out.innerHTML=docHtml(S.analysis.text)}
    catch(x){out.textContent=x.message}b.disabled=false}}}};

const bubbleBase=bubble;
bubble=m=>m.me?bubbleBase(m):bubbleBase(m).replace(/<\/div>$/,`<button type="button" class="small mt" data-keep="${esc(m.text)}">В мою папку</button></div>`);

/* вход в книгу-читалку из меню */
GROUPS[1][1].splice(1,0,['book','book','Книга']);
V.book=()=>({html:`<h1>Книга</h1><p class="mt">Грамматика с нуля до C2, тексты и задания. Внутри можно выбрать тему (тёмная, светлая, читательская) и способ листания: кнопка с тремя точками в углу.</p><div class="row mt"><a class="go big" href="book/">Открыть книгу</a></div>`});
})();
