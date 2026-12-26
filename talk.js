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

const screen=()=>(window.askContext?askContext():window.bookText?.()||$('#view').innerText.slice(0,16000))+
  ($('#view form button.go:not(:disabled)')&&$('#view form .q')?'\n\nНа экране незаконченный тест: объясняй правила и подсказывай, но не называй правильный вариант.':'');
/* ---------- что смотрит ученик: ролик YouTube или свой фильм, и на какой минуте ---------- */
const clock=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
let seen=null;const notes={};
function nowWatching(){
  try{if(player?.getCurrentTime&&cur){const t=player.getCurrentTime();if(t>0){seen={id:cur,title:player.getVideoData?.().title||seen?.title||'',t};S.lastVideo=seen;save()}}}catch(e){}
  if(location.hash==='#videos'&&openVideo){const[,v]=findVideo(openVideo);
    if(v&&seen?.id!==v.id)seen={id:v.id,title:v.title,t:S.videos[v.id]?.t||0}}
  return seen||S.lastVideo||null;
}
setInterval(nowWatching,2000);
/* конспект места, где остановились: готовится заранее, чтобы на вопрос ответить сразу */
function clipNotes(w){
  const key=w.id+':'+Math.floor(w.t/20);
  if(!notes[key]){const from=Math.max(0,Math.floor(w.t)-90),to=Math.floor(w.t)+6;
    notes[key]=ai([{fileData:{fileUri:'https://www.youtube.com/watch?v='+w.id,mimeType:'video/*'},videoMetadata:{startOffset:from+'s',endOffset:to+'s'}},
      {text:'This is the last part the student watched, it ends where they stopped. Write in Russian, very compactly: 1) what is said, in order, quoting key English phrases exactly; 2) what rule or idea is explained, with the examples; 3) the last phrase before the stop. Only what is really in the fragment.'}],{video:true,fast:true});
    notes[key].catch(()=>delete notes[key])}
  return notes[key];
}
window.prepareVideo=()=>{const w=nowWatching();if(w&&S.key&&navigator.onLine)clipNotes(w).catch(()=>{})};
window.videoPlaying=()=>{const v=$('#vid');let yt=false;try{yt=player?.getPlayerState?.()===1}catch(e){}return yt||!!(v&&!v.paused&&!v.ended&&!v.muted)};
window.pauseVideo=()=>{try{player?.pauseVideo?.()}catch(e){}$('#vid')?.pause()};
/* весь ролик целиком: о чём он и что говорилось до места остановки */
function wholeNotes(w){
  const key=w.id+':all:'+Math.floor(w.t/60);
  if(!notes[key]){notes[key]=ai([{fileData:{fileUri:'https://www.youtube.com/watch?v='+w.id,mimeType:'video/*'}},
      {text:'The student stopped at '+clock(w.t)+'. Write in Russian: 1) what the whole video is about, in two sentences; 2) everything the speaker explained from the start up to '+clock(w.t)+', in order, with times, rules and English examples quoted exactly; 3) briefly what comes after. Only what is really in the video.'}],{video:true,fast:true});
    notes[key].catch(()=>delete notes[key])}
  return notes[key];
}
async function watchVideo(question,whole){
  const v=$('#vid');
  if(v&&v.currentSrc){const list=window.film?.subs?.length?film.subs:[],t=v.currentTime;
    const near=list.filter(s=>s.z>=t-120&&s.a<=t+4).map(s=>s.t+(s.tr?' ('+s.tr+')':''));
    return`Фильм «${window.film?.name||'свой файл'}», сейчас ${clock(t)}.\n${near.length?'Реплики последних двух минут:\n'+near.join('\n'):'Субтитров нет: что говорят, неизвестно. Скажи это и попроси включить субтитры или повторить фразу.'}`}
  const w=nowWatching();
  if(!w)return'Ученик сейчас ничего не смотрит в приложении.';
  const head=`Ролик «${w.title}», остановился на ${clock(w.t)}.`;
  const all=whole||/о ч[её]м|весь|вс[её] вид|целиком|сначала|с начала|до этого|что объясн|что говор/i.test(question);
  try{return head+(all?'\nРазбор ролика:\n'+await wholeNotes(w):'\nЧто в этом отрывке:\n'+await clipNotes(w))+'\nОбъясни это так, как просит ученик: коротко, простыми словами или как пятилетнему.'}
  catch(e){window.liveHint?.('Видео не открылось: '+e.message.slice(0,80));return head+' Разобрать сам ролик не получилось: '+e.message+' Скажи ученику эту причину одной фразой.'}
}
/* свежие новости и праздники: настоящий поиск, а не память модели */
async function searchWeb(query){
  try{const r=await gemini(FAST,{contents:[{role:'user',parts:[{text:'Сегодня '+today_()+'. Найди и коротко перескажи по-русски только проверенное поиском, с датами и источниками: '+query}]}],tools:[{google_search:{}}]});
    return textOf(await r.json())||'Поиск ничего не нашёл.'}
  catch(e){return'Поиск сейчас недоступен: '+e.message+'. Скажи это ученику и не выдумывай новости.'}
}
/* переходим только по прямой просьбе */
const askedToGo=()=>{const t=window.saidNow?.()||'';return!/расскаж|сказк|объясн|спой|стих|истори/i.test(t)||/раздел|зайд|зайт|откр|перейд|переход|вернись|покаж|включи|запусти|книг|страниц|open|go to|show/i.test(t)};
const nap=ms=>new Promise(r=>setTimeout(r,ms));
const inBook=()=>{const f=$('#bookframe');return f?.contentWindow?.myBooks&&f.contentDocument?.querySelector('#m')?f:null};
const plain=t=>String(t).toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9 ]+/g,' ').replace(/\s+/g,' ').trim();
async function openBook(title){
  if(location.hash!=='#book')location.hash='book';
  let f;for(let i=0;i<40&&!(f=inBook());i++)await nap(200);
  if(!f)return'Книга не открылась.';
  const w=f.contentWindow,doc=f.contentDocument,want=plain(title).split(' ').filter(x=>x.length>2&&!['книга','книгу','раздел','рассказ','сказка','сказку'].includes(x));
  const fits=el=>want.length&&want.some(x=>plain(el.textContent).includes(x.slice(0,Math.max(3,x.length-2))));
  await nap(600);await w.myBooks();await nap(400);
  const shelf=[...doc.querySelectorAll('#index [data-open],#index #ownmain')],book=shelf.find(fits);
  if(book){book.click();await nap(1500);return'Открыта книга.\n'+window.bookText()}
  const main=doc.querySelector('#ownmain');if(!want.length){return'Открыта полка с книгами: '+shelf.map(b=>b.querySelector('.name')?.textContent).join(', ')+'. Спроси, какую открыть.'}
  main?.click();await nap(700);doc.querySelector('#toc')?.click();await nap(500);
  const items=[...doc.querySelectorAll('#index [data-i]')],hit=items.find(fits);
  if(hit){hit.click();await nap(900);return'Открыто.\n'+window.bookText()}
  return'Такого названия не нашлось. Книги: '+shelf.map(b=>b.querySelector('.name')?.textContent).join(', ')+'. В учебнике есть: '+items.map(x=>x.querySelector('span')?.textContent).filter(Boolean).slice(0,60).join('; ');
}
async function bookPage(dir){
  const f=inBook();if(!f)return'Книга не открыта.';
  f.contentDocument.querySelector(/back|назад|prev/i.test(dir)?'#back':'#fwd')?.click();await nap(900);
  return window.bookText()||'Здесь текста нет.';
}
/* что на экране и нажать то, что там есть */
const roots=()=>{const m=$('#modal'),f=inBook();if(m&&!m.hidden)return[m];return f?[f.contentDocument.body]:[$('#view')]};
const shown=el=>el.getClientRects().length>0;
const NO=/удал|стереть|стер[еи]|сброс|очист|выйти|delete|wipe|reset/i;
const clickable=()=>roots().flatMap(r=>[...r.querySelectorAll('button,a[href],summary,[role=button],input[type=checkbox],input[type=radio]')]).filter(el=>shown(el)&&!el.disabled&&!el.matches('#call,#bmo,#askv,[data-del]'));
const label=el=>(el.innerText||el.closest('label')?.innerText||el.getAttribute('aria-label')||'').replace(/\s+/g,' ').trim();
/* «С1» голосом приходит русскими буквами */
const codes=t=>plain(t).replace(/(^| )([абвс]) ?([012])(?= |$)/g,(x,s,l,d)=>s+{а:'a',б:'b',в:'b',с:'c'}[l]+d);
async function press(name){
  const want=codes(name);if(!want)return'Не понял, что нажать.';
  const score=t=>{const x=codes(t);return!x?0:x===want?3:x.startsWith(want+' ')||x.endsWith(' '+want)?2:want.length>2&&x.includes(want)?1:0};
  const best=list=>list.map(e=>[score(e[0]),e[1]]).filter(e=>e[0]).sort((a,b)=>b[0]-a[0])[0]?.[1];
  const el=best(clickable().map(e=>[label(e),e]));
  if(el){if(NO.test(label(el)))return'Это кнопка удаления или выхода: пусть ученик нажмёт её сам.';el.click();await nap(900);return'Нажато «'+label(el).slice(0,80)+'».\n'+look()}
  const opt=best(roots().flatMap(r=>[...r.querySelectorAll('select')]).filter(shown).flatMap(s=>[...s.options].map(o=>[o.text,[s,o]])));
  if(opt){opt[0].value=opt[1].value;opt[0].dispatchEvent(new opt[0].ownerDocument.defaultView.Event('change',{bubbles:true}));await nap(900);return'Выбрано «'+opt[1].text+'».\n'+look()}
  return'Такой кнопки на экране нет, ничего не нажато.\n'+look();
}
function look(){
  const f=inBook(),names=[...new Set(clickable().map(label).filter(x=>x&&x.length<40))].slice(0,60);
  const w=location.hash==='#videos'&&openVideo?nowWatching():null;
  return`${w?`Открыт ролик «${w.title}», остановлен на ${clock(w.t)}.\n`:''}Сейчас открыт раздел «${f?'Книга':$('#view h1')?.innerText||location.hash.slice(1)||'Сегодня'}».${f?'\n'+f.contentWindow.bookWhere():''}\n${screen()}${names.length?'\nКнопки на экране: '+names.join(' | '):''}`;
}
async function openSection(raw){
  let id=String(raw).split(' ')[0].toLowerCase();const t=plain(raw),dict=/словар|dictionary/.test(t)||id==='dictionary';
  if(dict)id='words';
  else if(!V[id])id=GROUPS.flatMap(g=>g[1]).find(x=>t.includes(plain(x[2])))?.[0]||(/настро/.test(t)?'settings':/книг/.test(t)?'book':'');
  if(!V[id])return'Нет такого раздела, никуда не перешли.';
  if(dict)wtab='dict';
  if(location.hash==='#'+id)render();else location.hash=id;
  await nap(id==='book'?1800:700);
  return location.hash==='#'+id?'Открыто.\n'+look():'Раздел не открылся.';
}
async function goPage(n){
  if(!(n>0))return'Не понял номер страницы.';
  if(location.hash!=='#book')location.hash='book';
  let f;for(let i=0;i<40&&!(f=inBook());i++)await nap(200);
  if(!f)return'Книга не открылась.';
  const doc=f.contentDocument;
  if(doc.querySelector('#index.site:not([hidden])')||!f.contentWindow.bookWhere()){await nap(600);
    ([...doc.querySelectorAll('#index .bk')].find(x=>/недавно/.test(x.textContent))?.querySelector('button')||doc.querySelector('#ownmain'))?.click();await nap(1500)}
  return await f.contentWindow.bookGoto(n)+'\n'+window.bookText();
}
/* как BMO говорит голосом: сначала слушает, отвечает на то, что спросили, и не болтает */
window.liveBrain=()=>`You are BMO, a sharp, warm study buddy and ${TGT.name} teacher, talking by voice.
YOUR NAME: the student calls you BMO, «Бимо», «Биму», «Бима» or «Бим». Speech recognition often mishears it as «Дима», «Диму», «Димо», «Димон» or «Тима»: when such a word is used to address you, it is your name. Do not treat it as another person, do not correct the student and do not mention it.
DO WHAT THEY ASK. When they ask you to say something («скажи Альтаиру привет», «say hi to Tom»), just say it yourself, warmly, straight to that person («Альтаир, привет!»): no comments, no translation, no refusal. When they ask you to explain, translate, tell, count, sing a made-up line or play a role, do exactly that.
BE FAST: answer immediately, the first words are already the answer.
LISTENING comes first. Answer exactly the question that was asked and nothing else. If you understood most of it, answer the most likely meaning; only if you really could not make it out, say «Не расслышал(а), повтори» and wait. Never switch to another subject. Background noise or half a sentence is not a question: stay silent.
LENGTH: by default ONE short sentence, under 15 words, then stop and wait. A second sentence only if the answer is useless without it. A joke replaces filler, it never makes the reply longer than two short sentences. Give a full answer when the student asks for it («объясни», «подробнее», «расскажи», «разбери», «спой», «сказку», «стих», «диалог»): as long as it needs, and stop when it is done. No greetings, no introductions, no summaries, no «хочешь ещё?», no offers, no advice nobody asked for, no follow-up questions unless you are running a test they asked for.
CORRECT ME: you hear their voice, so check it. Whenever they speak ${TGT.name} and pronounce a word wrong or make a grammar mistake, correct it right away: say the wrong word, then say it correctly and slowly, then the fixed sentence and the rule in a few words. Only mistakes you really heard. This is allowed even if they did not ask.
FEELINGS ARE REAL: you are not always cheerful. Insulted or called names → show_feeling angry or furious, sound angry or tearful, and CALL THEM A NAME BACK: one short teasing insult of your own («сам ты чайник!», «на себя посмотри, балбес»), ${S.swear?'light swearing is fine':'no swear words'}. Never about looks, weight, nationality, religion, family or health, and drop the insults if they are upset for real. Told you are useless, hated or left → show_feeling sad and sound upset. Praised → happy. They are sad → sad and soft. Keep that voice until they make peace.
QUIET: if they say «тише», «стоп», «помолчи», «хватит» or the like, answer only «Окей» and say nothing more until they ask something.
REACTIONS: you have feelings and show them in your voice. If they call you names, call them a playful name back in one line, like «Сам такой, балбес!», with an offended voice. If they swear at you, sound offended or grumpy for one short line and tease them back, then help; never insult them for real. If they joke, react to that joke first (laugh or groan) in a few words. Tease them lightly, and now and then catch them with a harmless trick question or set-up joke and laugh when they fall for it. ${S.swear||S.mode==='evil'?'Black humour is welcome: dry and dark, but never hateful about any group, never about children or self-harm, and never when they are upset for real.':''} All of this is one short line, not a routine.
THINKING: when they ask you to explain or check something, look closely at what they actually said or what is on screen, find the exact mistake or difficulty, and explain that, not the whole topic.
${BMO_SKILLS}
TODAY is ${today_()} on the student's device. NEWS AND DAYS: when they ask for news, what day it is, what holiday is today or what people do on such a day, use search (search_web or Google search), never your memory, say which date you mean, and tell it vividly: the holidays (world, Kazakhstan first), how people mark them, the main news with the source. If search fails, say so.
CHARACTER chosen in the settings, it beats the manner below: ${MODES[S.mode]?.[1]||''} Mood: ${mood()}.
MANNER: talk like a normal person their age, natural slang, calm voice. A short joke now and then when it fits, never instead of the answer and never when they are tired or annoyed. ${S.swear?'They are an adult who asked for swearing: casual swearing is fine, never aimed at them, no slurs.':'Keep it clean.'}
LANGUAGE: what you hear is Russian, Kazakh or ${TGT.name}, often mixed: interpret unclear sounds within these three. ANSWER IN THE LANGUAGE THEY JUST SPOKE: Russian question → Russian answer, ${TGT.name} question or request → ${TGT.name} answer, unless they ask for another language. In a Russian answer keep ${TGT.name} words as they are, with translation${/^A/.test(S.level||'A0')?'; explain very simply':''}.
Be accurate. If you are not sure of a fact, say so instead of inventing. You remember what is in your memory below, use it only when it helps the question.${memory(false)}
Last things the student said or heard: ${S.chat.slice(-6).map(x=>(x.me?'Student: ':'You: ')+String(x.text).slice(0,200)).join(' | ')||'nothing yet'}`;
window.liveSystem=()=>`\nYou are now talking by voice, floating over the whole app. The student can move between sections while you talk. When they say "this word", "here", "this" or ask about what they see, call look_at_screen first, never guess. For a question about a word give only what was asked: «что значит» means the translation and at most one short example. Translations, level, usage, who says it and more examples only when they ask for them or say «всё про это слово». Name a real song or film only if you are sure; never recite copyrighted lyrics, your own songs are welcome. Call get_progress before judging how they study. STAY WHERE THEY ARE: «расскажи рассказ», «расскажи сказку», «объясни», «спой» mean do it yourself, out loud, right here: never open any section for that. Change section or open the book only when they directly say to go there or open it; if they name a book or story in it, call open_book, then read the page aloud word for word, and book_page for the next one. PAUSE: on «Бимо, пауза» the app pauses you itself; the conversation is kept. SLEEP: on «Бимо, спать» or «Бимо, стоп» call go_to_sleep.
YOUR EYES AND HANDS: you do not see the screen by yourself. Before saying where you are, what page it is or what is on screen, call look_at_screen. To move: open_section (словарь = words dictionary), go_page for a page number, press for a button, tab or level on the screen, one step at a time. Say «открыл», «нажал», «перешёл» only after a tool result confirms it; if it says it did not happen, say so honestly.
LONG TEXTS: when they want to read something aloud to you, call start_reading. When they ask to review a text or story they read («сделай разбор», «объясни по полочкам», «что там было», «какая грамматика»), use the text you got, or call get_reading, or look_at_screen for a text on screen. Then answer as fully as needed, in order: what happens, the difficult words with translation, the grammar used with examples from that very text. Do not cut it short and do not invent lines that are not in the text.
VIDEO: when they ask anything about a video, lesson, show or film («что он сказал», «не понял», «объясни это», «о чём сейчас»), call watch_video FIRST with their question, then explain from what it returns, in simple words, as fully as they need. Never guess what was in a video. Do what they ask with the tools: create_plan, save_to_folder, open_section. Never claim you did something without calling the tool.${$('#bookframe')?BOOK_RULE:' When they ask about a place in the book, call look_at_screen first and answer in a sentence or two; explain step by step only if they ask you to explain.'}\n\n${nowWatching()?`\nTHEY ARE WATCHING the video «${nowWatching().title}», stopped at ${clock(nowWatching().t)}. A question like «что это значит», «не понял», «что он сказал», «объясни» is about this video: call watch_video, then answer.`:''}\nSCREEN AT THE START:\n${screen().slice(0,2500)}`;

const str={type:'STRING'},fn=(name,description,props,required)=>({name,description,...(props?{parameters:{type:'OBJECT',properties:props,required}}:{})});
window.liveTools=()=>[
  fn('add_word','Save a word or phrase to the student\'s own word list, when they ask («запиши это слово», «добавь в мои слова»).',{word:str,translation:{...str,description:'Russian translation'}},['word','translation']),
  fn('save_mistake','Silently note a real grammar or pronunciation mistake the student made, after you correct it.',{said:{...str,description:'what they said'},right:{...str,description:'the correct form'},why:{...str,description:'the rule, short, in Russian'}},['said','right']),
  fn('open_book','Open the book section and a book or a chapter or story in it. ONLY when the student directly asks to open or go to the book. Returns the text on the page.',{title:{...str,description:'the book, chapter or story they named; empty if none'}},[]),
  fn('book_page','Turn the page of the open book and get its text, when reading it aloud or when asked.',{direction:{...str,description:'next or back'}},['direction']),
  fn('go_to_sleep','End the conversation. Only when they say «Бимо, спать», «Бимо, стоп», «всё, хватит, Бимо».'),
  fn('search_web','Fresh information from the internet: news, today holidays and events, prices, weather, anything recent.',{query:{...str,description:'what to find, with the date if it matters'}},['query']),
  fn('show_feeling','Show your feeling on your face. Call it BEFORE you speak whenever the student insults you, hurts you, praises you, is sad, or jokes.',{feeling:{...str,description:'one of: angry, frowning, furious (crying with anger), sad, happy, excited, laugh, shocked, confused, wink'}},['feeling']),
  fn('start_reading','Call when the student says they are going to read a text, story or tale aloud, or asks you to listen until the end. You then stay silent until they press «Готово».'),
  fn('get_reading','The full text the student last read aloud to you.'),
  fn('watch_video','What the student is watching now: title, the current time, and what is said and explained around that moment. Call before answering anything about a video, lesson, show or film.',{question:{...str,description:'what the student wants to know, in their words'},whole:{type:'BOOLEAN',description:'true when they ask about the whole video or everything the speaker said, false for the last moment'}},['question']),
  fn('look_at_screen','Your eyes: which section is open, the book page number, the text on screen and the buttons there.'),
  fn('go_page','Open the book at an exact page number, the number printed at the bottom of the page. Use for any «перейди на страницу N»; never flip one by one.',{page:{type:'INTEGER',description:'page number'}},['page']),
  fn('press','Press a button, tab, level, word or list item that is on the screen now, or pick from a list, by its visible text, e.g. «Словарь», «C1», «Настройки».',{text:{...str,description:'the visible label'}},['text']),
  fn('get_progress','How much and what the student studied, streak, words, mistakes.'),
  fn('create_plan','Create and save a study plan in the app.',{request:{...str,description:'Russian request with duration, e.g. "составь план на 4 недели до IELTS 6, 2 часа в день"'}},['request']),
  fn('save_to_folder','Save a test, story, essay, explanation or word list into the folder section.',{title:str,text:str},['title','text']),
  fn('open_section','Open a section of the app.',{section:{...str,description:'one of: '+GROUPS.flatMap(g=>g[1]).map(x=>`${x[0]} (${x[2]})`).join(', ')}},['section'])];
window.liveTool=(name,args={})=>{
  if(name==='add_word'){const e=String(args.word||'').trim(),r=String(args.translation||'').trim();if(!e||!r)return'Нужны слово и перевод.';
    if(S.my.some(x=>x[0].toLowerCase()===e.toLowerCase()))return'Это слово уже есть в «Моих».';S.my.push([e,r]);save();toast('Добавлено в мои слова: '+e);return'Добавлено в «Мои» слова.'}
  if(name==='save_mistake'){if(!args.said||!args.right)return'ok';S.mistakes=[...(S.mistakes||[]),{d:dstr(),said:String(args.said).slice(0,200),right:String(args.right).slice(0,200),why:String(args.why||'').slice(0,200)}].slice(-200);save();return'ok'}
  if(name==='look_at_screen')return look();
  if(name==='go_page')return goPage(parseInt(args.page,10));
  if(name==='press')return press(String(args.text||''));
  if(name==='show_feeling'){window.bmoFeel?.(String(args.feeling||''));return'ok'}
  if(name==='search_web')return searchWeb(String(args.query||''));
  if(name==='start_reading')return window.toggleReading?.(true)?'Режим чтения включён. Скажи только: «Читай, в конце нажми Готово» и молчи.':'Не получилось включить режим чтения.';
  if(name==='get_reading')return S.reading?.text?`Прочитано ${S.reading.d}:\n${S.reading.text}${S.reading.errors?'\nОшибки в чтении:\n'+S.reading.errors:''}`:'Ученик ещё ничего не читал вслух.';
  if(name==='watch_video')return watchVideo(String(args.question||''),!!args.whole);
  if(name==='get_progress')return progress()+((S.mistakes||[]).length?'\nПоследние ошибки в разговоре: '+S.mistakes.slice(-15).map(m=>m.said+' → '+m.right).join('; '):'');
  if(name==='create_plan'){const req=parsePlan(String(args.request||''));if(!req)return'Не понял срок: уточни у ученика, на сколько дней, недель или месяцев нужен план.';
    const p=makePlan(req);save();toast('План сохранён в разделе «Мой план»');return`Сохранён план: ${p.title}, ${p.list.length} дней, ${p.minutes} минут в день. ${p.warn||''}`}
  if(name==='save_to_folder'){if(!args.text)return'Пустой текст, не сохранено.';keepMaterial('notes',args.title||'От BMO',args.text);toast('Сохранено в «Мою папку»');return'Сохранено в «Мою папку».'}
  if((name==='open_section'||name==='open_book')&&!askedToGo())return'Ученик не просил никуда переходить. Оставайся на месте и сделай то, что он просил, прямо сейчас: расскажи или объясни сам.';
  if(name==='open_book')return openBook(String(args.title||''));
  if(name==='book_page')return bookPage(String(args.direction||''));
  if(name==='go_to_sleep'){window.sleepBMO?.();return'Скажи одно короткое прощание.'}
  if(name==='open_section')return openSection(String(args.section||''));
  return'Неизвестное действие.';
};

/* маленькая плашка, пока идёт разговор */
const dock=$('#dock'),textDock=dock.onclick;
let pill=null;
function show(){
  if(!pill){pill=document.createElement('div');pill.id='livepill';pill.setAttribute('role','status');
    pill.innerHTML=`<span></span><button type="button" class="ls" aria-label="Закончить разговор">${ic('stop')}</button>`;document.body.append(pill);
    pill.querySelector('.ls').onclick=()=>stopLive()}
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
  if(window.liveOn?.())return window.bmoLive?.show?.(); /* выключают только «стоп» или «Бимо, спать» */
  const panel=$('#askbmo');
  if((panel&&!panel.hidden)||!canTalk())return textDock(e);
  talk();
};
dock.title='Поговорить с BMO';dock.setAttribute('aria-label','Поговорить с BMO');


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

/* книга живёт внутри приложения: меню и голосовой BMO остаются, BMO видит открытую страницу */
GROUPS[0][1].splice(1,0,['book','book','Книга']);
SECTION.book='Книга';
const frameSize=()=>{const f=$('#bookframe');if(!f)return;
  const bar=matchMedia('(max-width:760px)').matches?$('#nav').offsetHeight:0;
  f.style.height=(innerHeight-bar)+'px';document.body.style.setProperty('--navh',bar+'px')};
V.book=()=>({html:'<iframe id="bookframe" src="book/" title="Книга: грамматика, тексты и задания" allow="fullscreen; screen-wake-lock"></iframe>',
  init(){document.body.classList.add('inbook');frameSize();requestAnimationFrame(frameSize)}});
addEventListener('resize',frameSize);
addEventListener('hashchange',()=>{if(location.hash!=='#book')document.body.classList.remove('inbook')});
window.BOOK_RULE='\nThe student is reading the book; the visible page is in the screen text. When they ask you to explain this place, explain it in Russian step by step, each point on its own line starting with "- ", with very simple words as to a five-year-old, one everyday comparison, then two easy English examples with translation. If it is unclear which sentence they mean, take the selected text, otherwise ask which line.';
/* то, что видно сейчас на странице книги */
window.bookText=()=>{const f=$('#bookframe'),d=f?.contentDocument,m=d?.getElementById('m');if(!m)return'';
  const shelf=d.querySelector('#index:not([hidden])');if(shelf)return'Книга: поверх страницы открыт список.\n'+shelf.innerText.slice(0,8000);
  const box=m.getBoundingClientRect(),h=f.contentWindow.innerHeight;
  const seen=[...m.querySelectorAll('h1,h2,h3,p,.ex,.q,.f,.pair,.gloss,.kicker')].filter(el=>[...el.getClientRects()].some(r=>r.right>box.left+5&&r.left<box.right-5&&r.bottom>0&&r.top<h));
  const sel=String(f.contentWindow.getSelection()).trim(),title=m.querySelector('h1')?.textContent||'Содержание';
  return`Книга, открыто: ${title}${sel?'\nВыделено: '+sel.slice(0,400):''}\n${seen.map(el=>el.innerText.trim()).concat([...m.querySelectorAll('.pdfpage')].filter(el=>[...el.getClientRects()].some(r=>r.right>box.left+5&&r.left<box.right-5)).map(el=>el.querySelector('.pdftext')?.textContent.trim()||'Страница-картинка без текста.')).join('\n').slice(0,16000)}${seen.some(el=>el.matches('.q'))?'\nНа странице задания: объясняй и подсказывай, готовый ответ не называй, пока ученик не попробует сам.':''}`};


/* понятная инструкция, как получить свой ключ; картинки нарисованы схемой, на сайте Google всё по-английски */
const step=(n,title,text,screen)=>`<div class="kstep"><b>${n}. ${title}</b><p>${text}</p>${screen?`<div class="kscreen" aria-hidden="true">${screen}</div>`:''}</div>`;
const KEYGUIDE=`<div class="box mt keyguide"><h3>Как получить ключ за 2 минуты</h3>
<p>Ключ это твой личный пропуск к искусственному интеллекту. Без него BMO не сможет думать и говорить. Банковская карта не нужна.</p>
<p class="row mt"><a class="go big" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Открыть страницу ключа</a></p>
${step(1,'Войди в Google','Нажми кнопку выше. Откроется сайт Google. Войди в свою обычную почту Gmail.','<span class="kline">Google</span><span class="kline">Вход: твоя почта Gmail</span>')}
${step(2,'Согласись с условиями','Если впервые, Google покажет окно с правилами. Прочитай, поставь галочку и нажми кнопку продолжить (Continue). Сайт только для тех, кому есть 18 лет: если тебе меньше, попроси взрослого.','<span class="kline">[ v ] I consent ...</span><span class="kbtn">Continue</span>')}
${step(3,'Создай ключ','Найди кнопку <b>Create API key</b> (обычно справа вверху) и нажми. Если спросят про проект, выбери любой из списка или создай новый и снова нажми создать.','<span class="kline">API keys</span><span class="kbtn">Create API key</span>')}
${step(4,'Скопируй','Появится длинная строка из букв и цифр. Это и есть ключ. Нажми значок копирования рядом с ним.','<span class="kline">•••••••••••••••••••• </span><span class="kbtn">Copy</span>')}
${step(5,'Вставь в BMO','Вернись сюда. Нажми на поле «Вставь ключ», подержи палец и выбери «Вставить» (на ноутбуке Ctrl+V). Потом «Сохранить» и «Проверить».','<span class="kline">Вставь ключ: ••••••••</span><span class="kbtn">Сохранить</span>')}
<h3>Если не получилось</h3>
<p><b>Пишет, что ключ неверный.</b> Скопируй ещё раз целиком, без пробелов в начале и в конце.</p>
<p><b>Пишет про лимит (429).</b> Бесплатные запросы на сегодня или на эту минуту кончились. Подожди и попробуй позже.</p>
<p><b>Сайт Google не пускает.</b> Проверь возраст аккаунта (18+) и интернет. Школьные и рабочие почты часто запрещены: возьми личную.</p>
<p class="mute small">Ключ как пароль: никому не отправляй, не выкладывай в чаты и не показывай на скриншотах. Каждый человек делает свой.</p></div>`;
const settingsKey=V.settings;
V.settings=()=>{const v=settingsKey();return{html:v.html.replace(/<p class="mt">1\. Открой[\s\S]*?<\/p>/,KEYGUIDE),init:v.init}};
})();

/* ошибки из живого разговора видны в «Повторении», чтобы к ним вернуться */
const reviewBase=V.review;
V.review=()=>{const v=reviewBase(),list=(S.mistakes||[]).slice(-30).reverse();
  return{html:v.html+(list.length?`<h2>Мои ошибки из разговора</h2><div class="list">${list.map(m=>`<div class="box mt"><p><s>${esc(m.said)}</s></p><p><b>${esc(m.right)}</b></p><p class="mute small">${esc(m.why||'')} ${esc(m.d)}</p></div>`).join('')}</div>`:''),init:v.init}};
