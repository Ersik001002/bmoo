/* ---------- Мой план: план по дням, задания по твоим просьбам, учитель ведёт по нему ---------- */
S.plans=S.plans||[];S.requests=S.requests||[];
const PL=['A0','A1','A2','B1','B2','C1','C2'];
const SKILLS=[['Listening','Послушай 10 минут английской речи на своём уровне, выпиши 5 услышанных фраз.'],['Reading','Прочитай текст, перескажи главную мысль одним предложением, выпиши 3 новых слова.'],
  ['Writing','Напиши 6–10 предложений про свой день с сегодняшней грамматикой и отправь BMO на проверку.'],['Speaking','Расскажи вслух 1–2 минуты по теме дня, потом проговори это с BMO.']];
const BOOKS={A0:'народные сказки в простом пересказе (The Three Little Pigs)',A1:'сказки братьев Гримм в простом пересказе',A2:'«The Ugly Duckling» и рассказы Oxford Bookworms, ступени 1–2',
  B1:'Oxford Bookworms, ступени 3–4 (например, «Oliver Twist»)',B2:'короткие рассказы О. Генри и Джека Лондона',C1:'Джек Лондон «Martin Eden» в оригинале',C2:'эссе Джорджа Оруэлла'};
const bandLevel=b=>b<5?'B1':b<7?'B2':b<8?'C1':'C2';
const lvRange=l=>RANGES[l]||RANGES[l==='A0'?'A1':'C1']||Object.values(RANGES)[0];

function makePlan({days,from,band,minutes=120}){
  const a=Math.max(0,PL.indexOf(from)),b=Math.max(a,PL.indexOf(band?bandLevel(band):PL[Math.min(6,a+1)]));
  const used={},lessonAt={};
  const list=[...Array(days)].map((_,d)=>{
    const lv=PL[a+Math.min(b-a,Math.floor(d*(b-a+1)/days))],[s,e]=lvRange(lv),n=minutes>=90?15:10;
    const at=used[lv]||0,words=[...Array(n)].map((_,k)=>s+(at+k)%Math.max(1,e-s));used[lv]=at+n;
    let own=COURSE.map((c,i)=>[c,i]).filter(([c])=>c[0]===lv);if(!own.length)own=COURSE.map((c,i)=>[c,i]).slice(-8);
    const lesson=own[(lessonAt[lv]||0)%own.length][1];lessonAt[lv]=(lessonAt[lv]||0)+1;
    return{lv,words,lesson,skill:d%4,done:{}};
  });
  const need=(b-a)*150,have=Math.round(days*minutes/60);
  const plan={id:Date.now(),d:dstr(),from:PL[a],to:PL[b],band:band||0,minutes,list,
    title:`План на ${days%7===0&&days<60?days/7+' нед.':days>=60?Math.round(days/30)+' мес.':days+' дн.'}: ${PL[a]} → ${band?'IELTS '+band:PL[b]}`,
    warn:have<need*.7?`Честно: для пути ${PL[a]} → ${PL[b]} обычно нужно около ${need} часов, а в этом плане ${have}. План даст сильный рывок, но обещать ${band?'балл '+band:'этот уровень'} я не могу.`:''};
  S.plans=[plan,...S.plans.filter(p=>p.title!==plan.title)].slice(0,6);save();return plan;
}
/* из обычной фразы: «составь план на 3 недели от A1 до 6,5» */
function parsePlan(text){
  const t=String(text).toLowerCase().replace(/а(?=[0-2]\b)/g,'a').replace(/в(?=[12]\b)/g,'b').replace(/с(?=[12]\b)/g,'c').replace(/\$/g,'');
  if(!/план|plan/.test(t))return null;
  const m=t.match(/(\d+)\s*-?\s*(недел|week|месяц|month|дн|ден|day)/),one=t.match(/на (неделю|месяц)/);if(!m&&!one)return null;
  const days=m?+m[1]*(/нед|week/.test(m[2])?7:/мес|month/.test(m[2])?30:1):one[1]==='неделю'?7:30;
  if(days<3||days>200||!/состав|сделай|создай|хочу|нужен|напиши|придумай|make|give|create|^\s*(мне |дай )?план на|план на .*(ielts|от |уровн)/.test(t))return null;
  const rest=t.replace(m?m[0]:one[0],' '),band=rest.match(/(?:до|на|получ\S*|band|ielts|уров\S*|балл\S*)\D{0,20}?([4-9](?:[.,]5)?)(?![\d])/);
  const lv=rest.match(/\b([abc][0-2])\b/),hours=rest.match(/(\d+)\s*час/);
  return{days,from:lv?lv[1].toUpperCase():/с нул|от нул|уровня 0|от 0\b/.test(rest)?'A0':(PL.includes(S.level)?S.level:'A0'),band:band?+band[1].replace(',','.'):0,minutes:hours?Math.min(360,+hours[1]*60):120};
}
const planNow=()=>S.plans[0];
const dayOf=p=>{const i=p.list.findIndex(x=>!x.done.all);return i<0?p.list.length-1:i};
function planNote(){
  const p=planNow();if(!p)return'';const d=dayOf(p),x=p.list[d];
  const style=['Speak mostly Russian, one very short English phrase at a time.','Mostly Russian, short simple English sentences with translation.','Half English, half Russian, simple English.','Mostly English, explain hard points in Russian.','Speak English, Russian only if asked.','Speak natural advanced English.','Speak natural advanced English.'][PL.indexOf(x.lv)];
  return`\nSTUDY PLAN (saved in the app, section «Мой план»): ${p.title}. Today is day ${d+1} of ${p.list.length}, level ${x.lv}. Grammar today: ${COURSE[x.lesson][1]}. Words today: ${x.words.map(i=>DICT[i]?.[0]).join(', ')}. Skill today: ${SKILLS[x.skill][0]}. When the student studies, teach exactly this and help memorize these words. Level of speech for today: ${style} Keep following this plan and this method every day until the last day, in every conversation. YOU run the lesson yourself: explain the grammar with examples, give a short dialogue, give the words, then ask test questions one at a time and check each answer. Never just tell the student what to do on their own.`;
}
const memoryBefore=memory;memory=live=>memoryBefore(live)+planNote();
const streamBefore=aiStream;
aiStream=async function(parts,system,history,onText){
  const ask=parts.map(p=>p.text||'').join(' '),req=parsePlan(ask);
  if(req){const p=makePlan(req);toast('План сохранён в разделе «Мой план»');
    system+=`\nThe app has JUST created and saved this plan in section «Мой план»: ${p.title}, ${p.list.length} days, ${p.minutes} minutes a day. ${p.warn} Tell the student where it is, describe week by week briefly, say the warning if there is one. Do not invent a different plan.${planNote()}`}
  const all=await streamBefore(parts,system,history,onText);
  if(!req&&/состав|сделай|придумай|создай|дай|напиши/i.test(ask)&&/тест|вопрос|слов|задани|план|список|упражнени/i.test(ask)&&all){
    S.requests=[{d:dstr(),t:ask.trim().slice(0,90),text:all.replace(/^\s*\[[a-z]+\]\s*/i,'').slice(0,5000)},...S.requests].slice(0,30);save();toast('Сохранено в «Мой план»')}
  return all;
};

let planDay=null;
/* отчёт: что сделано, отставание и результаты тестов именно по плану */
function planReport(p){
  const done=p.list.filter(x=>x.done.all).length,start=new Date(p.id);start.setHours(0,0,0,0);
  const cal=Math.min(p.list.length,Math.floor((Date.now()-start)/864e5)+1),lag=Math.max(0,cal-1-done);
  const tests=S.scores.filter(t=>String(t.what).startsWith('План')).slice(-30),avg=tests.length?Math.round(tests.reduce((a,t)=>a+parseInt(t.score),0)/tests.length):null;
  const advice=avg===null?'Сдай тест дня, и здесь появится анализ.':avg<60?'Слабо: повтори слова и грамматику прошлых дней, прежде чем идти дальше.':avg<80?'Неплохо: по 10 минут в день возвращайся к ошибкам в разделе «Повторение».':'Отлично: можно брать темп выше.';
  return{done,cal,lag,tests,avg,advice};
}
const dayTest=x=>[...wordQs(shuffled(x.words).slice(0,10)),...shuffled(lessonQs(COURSE[x.lesson])).slice(0,5)];
const wordQs=ids=>ids.map(i=>{const[en,,ru]=DICT[i],other=shuffled(DICT.slice(Math.max(0,i-40),i+40).map(w=>w[2]).filter(x=>x!==ru)).slice(0,3);return{q:`Что значит «${en}»?`,o:[ru,...other],a:0}});
V.plan=()=>{
  const p=planNow(),saved=S.requests.length?`<h2>По твоим просьбам</h2>${S.requests.map(r=>`<details class="box mt"><summary><b>${esc(r.t)}</b> <span class="mute">${esc(r.d)}</span></summary><p style="white-space:pre-wrap">${esc(r.text)}</p></details>`).join('')}`:'';
  const form=`<div class="box mt"><b>${p?'Новый план':'Составить план'}</b><div class="row mt"><label>Срок <select id="pdays"><option value="21">3 недели</option><option value="30">1 месяц</option><option value="90">3 месяца</option><option value="180">6 месяцев</option></select></label>
    <label>Мой уровень <select id="pfrom">${PL.slice(0,6).map(l=>`<option ${l===S.level?'selected':''}>${l}</option>`).join('')}</select></label>
    <label>Цель IELTS <select id="pband">${[5,5.5,6,6.5,7,7.5,8].map(x=>`<option ${x===6.5?'selected':''}>${x}</option>`).join('')}</select></label>
    <label>В день <select id="pmin"><option value="30">30 минут</option><option value="60">1 час</option><option value="120" selected>2 часа</option><option value="240">4 часа</option></select></label>
    <button class="go" id="pmake">Составить</button></div><p class="mute small">Можно просто написать BMO: «составь план на 3 недели от A1 до 6,5».</p></div>`;
  const wire=()=>{$('#pmake').onclick=()=>{makePlan({days:+$('#pdays').value,from:$('#pfrom').value,band:+$('#pband').value,minutes:+$('#pmin').value});planDay=null;render();scrollTo(0,0)}};
  if(!p)return{html:`<h1>Мой план</h1><p>Здесь будет план по дням и всё, что BMO составил по твоим просьбам.</p>${form}${saved}`,init:wire};
  const d=planDay===null?dayOf(p):Math.min(planDay,p.list.length-1),x=p.list[d],c=COURSE[x.lesson],test=d%7===6||d===p.list.length-1;
  const tasks=[['words',`Выучить ${x.words.length} слов`],['grammar',`Грамматика: ${c[1]}`],['skill',`${SKILLS[x.skill][0]}: ${SKILLS[x.skill][1]}`],['video','Одно видео своего уровня в разделе «Видео»'],['read',`Читать 15 минут: ${BOOKS[x.lv]}`],['talk','Поговорить с BMO по теме дня']];
  return{html:`<h1>Мой план</h1><p><b>${esc(p.title)}</b></p>${p.warn?`<div class="box">${esc(p.warn)}</div>`:''}
    <p class="mt">Пройдено дней: ${p.list.filter(y=>y.done.all).length} из ${p.list.length}</p>
    <div class="row"><button id="pprev" ${d?'':'disabled'}>‹</button><b>День ${d+1}, неделя ${Math.floor(d/7)+1}, уровень ${x.lv}</b><button id="pnext" ${d+1<p.list.length?'':'disabled'}>›</button></div>
    <div class="box mt">${tasks.map(([k,t])=>`<label class="row"><input type="checkbox" data-k="${k}" ${x.done[k]?'checked':''}> <span>${esc(t)}</span></label>`).join('')}
      <div class="row mt"><button id="plesson">Открыть урок</button><a class="chip" href="#videos">Видео</a><a class="chip" href="#chat">BMO</a><button id="pdone" class="go">${x.done.all?'День пройден ✓':'Закончить день'}</button></div></div>
    <h2>Урок дня: ${esc(c[1])}</h2><div class="box">${esc(c[2])}</div>
    <h2>Фразы для разговора</h2>${c[3].split(';').map(y=>{const[en,ru]=y.split('=');return`<p><button type="button" class="small" data-say="${esc(en)}">[[sound]]</button> <b>${esc(en)}</b> <span class="mute">${esc(ru||'')}</span></p>`}).join('')}
    <div class="row mt"><button class="go" id="pteach">Провести урок с BMO</button></div>
    <h2>Слова дня</h2><div class="list">${x.words.map(i=>`<button class="item" data-say="${esc(DICT[i][0])}"><span><b>${esc(DICT[i][0])}</b><small>${esc(DICT[i][2])}</small></span></button>`).join('')}</div>
    <div class="row mt"><button class="go" id="ptest">Тест дня</button>${test?'<button class="go" id="pweek">Тест за неделю</button>':''}</div><div id="pq" class="mt"></div>
    <h2>Отчёт и анализ</h2>${(()=>{const r=planReport(p);return`<div class="stats"><div><b>${r.done}</b>дней пройдено</div><div><b>${r.lag}</b>дней отставания</div><div><b>${r.avg===null?'—':r.avg+'%'}</b>средний тест</div></div><div class="box mt">${esc(r.advice)}</div>${r.tests.length?`<div class="box mt">${r.tests.slice(-8).reverse().map(t=>`<p>${esc(t.d)}: ${esc(t.what)} — <b>${esc(t.score)}</b></p>`).join('')}</div>`:''}${(p.reports||[]).slice(-14).reverse().map(y=>`<p class="mute">${esc(y.d)}: день ${+y.day} закрыт, выполнено заданий ${+y.tasks} из 6</p>`).join('')}`})()}${saved}${form}`,
  init(root){wire();
    $('#pprev').onclick=()=>{planDay=d-1;render()};$('#pnext').onclick=()=>{planDay=d+1;render()};
    $$('[data-k]',root).forEach(b=>b.onchange=()=>{x.done[b.dataset.k]=b.checked?1:0;save()});
    $$('[data-say]',root).forEach(b=>b.onclick=()=>say(b.dataset.say));
    $('#plesson').onclick=()=>{openLesson=x.lesson;location.hash='lessons'};
    $('#pdone').onclick=()=>{x.done.all=1;(p.reports=p.reports||[]).push({d:dstr(),day:d+1,tasks:['words','grammar','skill','video','read','talk'].filter(k=>x.done[k]).length});planDay=null;save();render();scrollTo(0,0);toast('День засчитан')};
    $('#ptest').onclick=()=>quizUI($('#pq'),dayTest(x),'План, тест дня '+(d+1));
    $('#pteach').onclick=()=>{location.hash='chat';setTimeout(()=>{const t=$('#t');if(t){t.value=`Проведи урок по плану: день ${d+1}. Объясни тему, дай диалог, слова и потом проверь меня по одному вопросу.`;$('#send').click()}},200)};
    if($('#pweek'))$('#pweek').onclick=()=>{const week=p.list.slice(Math.floor(d/7)*7,d+1);quizUI($('#pq'),[...wordQs(shuffled(week.flatMap(y=>y.words)).slice(0,15)),...week.flatMap(y=>lessonQs(COURSE[y.lesson]).slice(0,1))],'План, тест недели '+(Math.floor(d/7)+1))};
  }};
};
GROUPS[0][1].splice(1,0,['plan','cal','Мой план']);
const homeBeforePlan=V.home;
V.home=()=>{const v=homeBeforePlan(),p=planNow();if(!p)return v;const d=dayOf(p),x=p.list[d],r=planReport(p);
  const card=`<div class="box mt"><b>Сегодня по плану: день ${d+1} из ${p.list.length}</b><p>${esc(COURSE[x.lesson][1])}. Слов: ${x.words.length}. ${esc(SKILLS[x.skill][0])}.${r.lag?` Отставание: ${r.lag} дн.`:''}</p><a class="chip" href="#plan">Открыть план</a></div>`;
  return{html:v.html.replace('</h1>','</h1>'+card),init:el=>v.init?.(el)}};
