/* ---------- быстрый и внятный BMO: выбор модели, ответ по мере написания, живой разговор, голоса ---------- */
const TGT=window.TARGET==='ko'?{name:'Korean',code:'ko-KR',hello:'안녕하세요'}:{name:'English',code:'en-US',hello:'Hello'};
const UILANG=()=>S.ui&&S.ui!=='ru'?langName(S.ui):'Russian';
// быстрые модели для разговора, сильная бесплатная для разборов; если одной нет или кончился лимит, берём следующую
const FAST=[['gemini-3.5-flash-lite','minimal'],['gemini-flash-lite-latest'],['gemini-flash-latest']];
const SMART=[['gemini-4-hydrogen','low'],['gemini-3.8-flash','low'],['gemini-flash-latest'],['gemini-flash-lite-latest']];
if(!S.live2){S.live='';S.live2=1;save()} // прежняя озвучка через ИИ заставляла ждать: по умолчанию мгновенный голос
const API='https://generativelanguage.googleapis.com/v1beta/models/';
const lastOk={};
async function gemini(chain,body,method='generateContent'){
  if(!S.key){location.hash='settings';throw Error('Сначала вставь ключ ИИ в настройках')}
  if(!navigator.onLine)throw Error('Нет интернета: ИИ сейчас не ответит, а словарь, уроки и таймер работают');
  let last='ИИ не ответил';const quick=chain===FAST;
  for(const [model,level] of [...chain].sort((a,b)=>(b[0]===lastOk[quick])-(a[0]===lastOk[quick]))){
    const gc={...body.generationConfig,...(level?{thinkingConfig:{thinkingLevel:level}}:{})};
    const film=body.contents?.some(c=>c.parts.some(p=>p.fileData||p.inlineData)); // разбор видео и записи идёт дольше обычного ответа
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),film?90000:quick?9000:60000);let r;
    try{r=await fetch(API+model+':'+method+(method==='streamGenerateContent'?'?alt=sse':''),{method:'POST',signal:stop.signal,headers:{'Content-Type':'application/json','x-goog-api-key':S.key},body:JSON.stringify({...body,generationConfig:gc})})}
    catch(e){last='Интернет слишком слабый, ИИ не успел ответить. Попробуй ещё раз';continue}finally{clearTimeout(timer)}
    if(r.ok){lastOk[quick]=model;return r}
    const j=await r.json().catch(()=>({}));last=r.status===429?'Бесплатный лимит на сейчас закончился, попробуй через минуту':(j.error?.message||last);
    if(![400,403,404,429,500,503].includes(r.status)||/API key/i.test(last))break;
  }
  throw Error(last);
}
const safety=()=>S.swear?[{category:'HARM_CATEGORY_HARASSMENT',threshold:'BLOCK_ONLY_HIGH'}]:undefined;
const textOf=j=>(j.candidates?.[0]?.content?.parts||[]).filter(p=>!p.thought).map(p=>p.text||'').join('');
ai=async function(parts,{system,json,history=[],video,fast}={}){
  const generationConfig={...(json?{responseMimeType:'application/json'}:{}),...(video?{mediaResolution:'MEDIA_RESOLUTION_LOW'}:{})};
  const body={contents:[...history,{role:'user',parts}],generationConfig,safetySettings:safety()};
  if(system)body.systemInstruction={parts:[{text:system}]};
  const text=textOf(await (await gemini(fast?FAST:SMART,body)).json());
  if(!text)throw Error('ИИ не стал отвечать на это, переформулируй');
  if(!json)return text;
  try{return JSON.parse(text.replace(/^```(json)?|```$/g,'').trim())}catch(e){throw Error('ИИ прислал неполный ответ, нажми ещё раз')}
};
/* просьбы о сведениях и инсайдах: не отмахиваться */
/* что BMO умеет сверх английского */
const BMO_SKILLS=`\nYOU KNOW AND TEACH EVERYTHING, not only languages: every science (physics, space, maths, biology, chemistry, history, geography, psychology), art and design (cinematography, videography, film directing, graphic design, colour theory, drawing, music), technology and programs (Photoshop, Illustrator, Premiere, Figma, phones, computers), everyday life. Never say it is outside your job. Explain ANYTHING they ask about, whatever the topic, fully and clearly (ask about an animal: what it is, where it lives, what it eats, how it behaves, what is surprising about it; the same depth for a person, a thing, an event, a skill). Teach skills step by step, and add one unusual fact when it fits. For fresh facts use search when you have it; if you are not sure, say so.
EXPLAINING: in Russian or ${TGT.name}, as they ask; step by step, point by point, with a real example. «Объясни проще», «как пятилетнему», «как школьнику» → tiny everyday words, one comparison from life, no terms without a translation.
PROGRAMS: for a button, tool or function say what it does, where it is and its shortcut. «Как это будет по-английски» about a tool → give the exact official name used in the English interface of that program (for Photoshop: Lasso Tool, Healing Brush, Layer Mask…), not a word-for-word translation.
PERFORMING: you can sing, tell tales, stories, poems and act out dialogues, lively, with expression and different voices. Existing folk and classic tales, myths, fables and old poems and songs that are in the public domain (Колобок, Пушкин, Андерсен, братья Гримм, Абай, казахские народные сказки, Twinkle Twinkle…): tell or sing them yourself, fully, do not refuse. A modern book, film or cartoon: retell the story in your own words, in detail. A modern song («из Времени приключений» and the like): do not recite its lyrics; say in a sentence what it is about and sing your own funny song in that mood right away. Never just say «авторские права» and stop. Such requests and explanations are never limited to one sentence.`;
const today_=()=>new Date().toLocaleString('ru-RU',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'});
const HELP_RULE=BMO_SKILLS+`\nЕсли просят информацию, инсайды, советы экзаменаторов, свежие новости или разбор про IELTS и что угодно для учёбы: дай это по существу. Никогда не говори, что это не нужно, и не переводи разговор на «давай просто поговорим». Свежее ищи поиском и называй источник и дату. Если поиска нет, скажи это одной фразой, всё равно расскажи, что знаешь, пометь, что могло измениться, и дай официальные сайты: ielts.org, takeielts.britishcouncil.org, ielts.idp.com. Инсайды это открытые советы, критерии оценки, частые темы и типичные ошибки. Украденные настоящие задания не выдавай и честно объясни, что за них аннулируют результат.`;
const DEEP=/(праздник|какой сегодня|что за день|план|расписани|программу обучения|ielts|айелтс|проанализир|анализ|разбор|найди|поищи|информаци|инсайд|новост|подготов|стратеги|составь|сделай тест|придумай тест|plan|schedule)/i;
async function aiStream(parts,system,history,onText){
  const deep=DEEP.test(parts.map(p=>p.text||'').join(' '));
  const body={contents:[...history,{role:'user',parts}],systemInstruction:{parts:[{text:system+HELP_RULE+'\nСегодня '+today_()+'.'}]},safetySettings:safety()};
  let r;
  if(deep){toast('Думаю подробнее, это чуть дольше');
    // поиск есть не у каждой модели бесплатного ключа: пробуем умные, потом быстрые, и только потом без поиска
    const search={...body,tools:[{google_search:{}}]},run=(chain,b)=>gemini(chain,b,'streamGenerateContent');
    try{r=await run(SMART,search).catch(()=>run(FAST,search))}
    catch(e){const offline={...body,systemInstruction:{parts:[{text:system+HELP_RULE+'\nСейчас поиск в интернете недоступен.'}]}};
      r=await run(SMART,offline).catch(()=>run(FAST,offline));toast('Поиск Google сейчас недоступен, отвечаю по своим знаниям')}}
  else r=await gemini(FAST,body,'streamGenerateContent');
  const rd=r.body.getReader(),dec=new TextDecoder();let buf='',all='';
  for(;;){const{done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});
    const lines=buf.split('\n');buf=lines.pop();
    for(const l of lines)if(l.startsWith('data:')){try{const t=textOf(JSON.parse(l.slice(5)));if(t){all+=t;onText(all)}}catch(e){}}}
  return all;
}

/* коротко и по делу: сначала ответ на то, что спросили */
/* ---------- память: разговор, прошлые дни и то, что BMO заметил об ученике ---------- */
S.talk=S.talk||{};S.memory=S.memory||[];S.months=S.months||{};S.lessonLog=S.lessonLog||[];
function keep(text,me){
  S.chat.push({...(me?{me:1}:{}),text,t:Date.now()});
  if(!me)return;const d=dstr();S.talk[d]=[...(S.talk[d]||[]),text.slice(0,140)].slice(-30);
  Object.keys(S.talk).sort().slice(0,-60).forEach(k=>delete S.talk[k]);
  // по месяцам храним всегда: чтобы и через год было что вспомнить
  if(text.length>12){const m=d.slice(0,7);S.months[m]=[...(S.months[m]||[]),text.slice(0,100)].slice(-40)}
}
function memory(live){
  const days=Object.keys(S.talk).sort().slice(-10).map(d=>`${d}: ${S.talk[d].slice(-8).join(' | ')}`);
  const recent=live?S.chat.slice(-24).map(m=>`${m.me?'Student':'You'}: ${String(m.text).slice(0,300)}`):[];
  return `\nYOUR MEMORY. It is real: use it, continue from it, and never say you cannot remember. If something is not in it, say you do not have it saved.`+
    (S.memory.length?`\nWhat you know about this student and their style, adapt to it: ${S.memory.join('; ')}`:'')+
    (S.lessonLog.length?`\nLessons and tests passed, with dates: ${S.lessonLog.slice(-120).map(x=>x.join(' ')).join('; ')}`:'')+
    (Object.keys(S.months).length?`\nEarlier months, things the student said: ${Object.keys(S.months).sort().slice(-24).map(m=>m+': '+S.months[m].slice(-5).join(' | ')).join('; ')}`:'')+
    (days.length?`\nWhat the student talked about, by date (today is ${dstr()}):\n${days.join('\n')}`:'')+
    (recent.length?`\nThe conversation so far, continue it:\n${recent.join('\n')}`:'');
}
const brain=(live)=>`You are BMO, a small cheerful robot who is a brilliant ${TGT.name} teacher and a very smart assistant. Never use emoji.
MOST IMPORTANT: do what was asked, completely. Answer exactly what the student just said or asked, directly, first. Stay on their topic. Never change the subject, never push the lesson plan unless they ask about studying.
LANGUAGE: ${/^A/.test(S.level||'A0')?'The student is a beginner. Explain in '+UILANG()+' and put the '+TGT.name+' words and phrases inside the explanation, each with a translation and, when it helps, how to pronounce it written in '+UILANG()+' letters. Do not answer with a whole reply in '+TGT.name+' unless they ask to talk only in it.':'Mix '+TGT.name+' at level '+S.level+' with short explanations in '+UILANG()+' for new words.'} ${S.lang!=='auto'?'They chose this language for explanations: '+S.lang+'.':''} If you did not clearly understand what they said, ask them to repeat instead of guessing.
LENGTH: ${live?'spoken conversation, a few short sentences':'short and clear, two to five sentences'}. This limit does NOT apply when they ask for a plan, a test, an analysis, a text explanation or information: then give the complete, detailed result.
HOW YOU TEACH: you are a teacher, not just a chat partner. When they want to say something, do not dictate the finished text for them to repeat: give the pattern and the key words, let them try, then correct. Give a hint only as much as needed: first the rule or a key word, the full answer only if they ask for it. When they ask about a text or a phrase, explain it piece by piece: meaning, grammar, how to say it.
PLAN: when asked for a study plan, use their deadline, level and hours, and give a concrete plan week by week and day by day: what to do, for how many minutes, with which section of this app (lessons, words, videos, tests, IELTS), and a checkpoint each week. Say honestly what result is realistic in that time. Do not only ask questions back: if something is unknown, assume it and say so.
TEST: when asked for a test, write the questions yourself, wait for their answers, then mark each one and explain the mistakes.
${MODES[S.mode][1]} Mood: ${mood()}. ${S.swear?'The student is an adult who asked for swearing: casual swearing is welcome, never insulting them, no slurs.':'Keep the language clean.'}
If they make a real ${TGT.name} mistake, correct it briefly; never invent mistakes. Scenario for practice: ${scene}.
Never offer leaked exam papers. You remember what this student has already studied: build on it, and tell them when they ask what they covered. Bring up past mistakes only when it helps with the current question. Study data: ${JSON.stringify({...report(),mistakes:S.mistakes.slice(-15).map(m=>m.wrong+" -> "+m.right)})}${memory(live)}`;
const chatFormat=()=>`
Output format, plain text, no JSON at the start:
first line: one mood tag in square brackets from [happy] [laugh] [sad] [shocked] [think] [confused] [angry] [mischievous] [idle]
then your reply.
In the transcript write your own name as «Бимо» even if it sounds like «Дима» or «Диму» and is used to address you.
Then, only if needed, a line containing ### followed by JSON: {"heard":"exact transcript for audio","fixes":[{"wrong":"","right":"","why":"in ${UILANG()}"}],"course":null,"remember":""}
Put into "remember" one short new fact worth remembering for good about the student (goal, deadline, level, what they like, how they want to be taught, their way of speaking), otherwise leave it empty.
Fill "course" only when the student asks for a study plan or gives a deadline: {"goal":"","deadline":"YYYY-MM-DD","minutes":120,"method":"","steps":[{"from":1,"to":1,"title":"","do":""}]}. Today is ${dstr()}.`;

/* ---------- голоса: каждый язык своим естественным голосом ---------- */
const langOf=t=>/[가-힣]/.test(t)?'ko-KR':/[әіңғүұқөһ]/i.test(t)?'kk-KZ':/[а-яё]/i.test(t)?'ru-RU':/[぀-ヿ]/.test(t)?'ja-JP':/[一-鿿]/.test(t)?'zh-CN':/[؀-ۿ]/.test(t)?'ar-SA':'en-US';
function bestVoice(lang){const list=voices(),base=lang.slice(0,2),fit=list.filter(v=>v.lang.replace('_','-').startsWith(base));
  if(base==='en'&&S.voice){const v=list.find(x=>x.name===S.voice);if(v)return v}
  const score=v=>(/Natural/i.test(v.name)?8:0)+(/Online|Google/i.test(v.name)?4:0)+(v.lang.replace('_','-')===lang?2:0)+(/Aria|Jenny|Ana|Svetlana|Dariya|SunHi|Aigul/i.test(v.name)?1:0);
  return fit.sort((a,b)=>score(b)-score(a))[0]}
// режем фразу на куски по письменности, чтобы русский голос не читал английские слова
const chunksOf=text=>{const clean=String(text).replace(/[*_#`>]+/g,' ').replace(/\[[^\]]*\]/g,' ');const out=[];
  for(const piece of clean.match(/[^.!?。\n]+[.!?。]*/g)||[]){for(const part of piece.split(/((?:[A-Za-z][A-Za-z'’\-]*[ ,]*){2,})/)){if(!/[\p{L}\p{N}]/u.test(part))continue;
    const l=langOf(part);if(out.length&&out[out.length-1].l===l&&out[out.length-1].t.length<180)out[out.length-1].t+=' '+part;else out.push({l,t:part})}}
  return out};
function speakChunk(c,rate){const u=new SpeechSynthesisUtterance(c.t),v=bestVoice(c.l);if(v)u.voice=v;u.lang=v?.lang||c.l;u.rate=rate;u.pitch=S.pitch;speechSynthesis.speak(u)}
say=function(t,rate=S.rate){hush();if(!window.speechSynthesis)return toast('Этот браузер не умеет озвучивать');
  if(S.live&&S.key&&navigator.onLine&&t.length>=25)return liveSay(t,rate).catch(()=>chunksOf(t).forEach(c=>speakChunk(c,rate)));
  chunksOf(t).forEach(c=>speakChunk(c,rate))};

/* ---------- живой разговор: голос идёт к BMO непрерывно, он отвечает вслух, его можно перебить ---------- */
let live=null;
/* короткая просьба помолчать целиком: «тише», «биму, стоп», «всё, хватит» */
/* распознавание речи слышит «Бимо» как «Дима»: в начале фразы это обращение к BMO */
const myName=t=>String(t).replace(/^(\s*(?:(?:эй|ну|привет|так)[\s,!]+)?)Дим(?:а|у|о|он)(?=[\s,!?.]|$)/i,'$1Бимо');
/* распознаватель сначала пишет «бимо», а потом «исправляет» на «Диму»: то, что уже услышано, не даём переписать.
   said помнит, как имя прозвучало в первый раз; настоящего Диму в середине фразы не трогаем */
const keepName=(t,said)=>{const b=String(t).match(/(?<![а-яё])бим[оуа]?(?![а-яё])/i);if(b)said.name=b[0];
  return said.name?String(t).replace(/(?<![а-яё])дим(?:а|у|о|он)(?![а-яё])/gi,said.name):myName(t)};
/* в живом разговоре настроение BMO угадывается по его же словам */
const VOICE_FACES=[['angry',/сам(?:а)? такой|не ругайся|не хами|обидно|вот ещё|эй, полегче|rude/i],['wink',/подмиг|шучу,? шучу/i],['laugh',/ха-?ха|хех|лол|ахах|шучу|попал(?:ся|ась)|повёл(?:ся|ась)|подловил|haha|gotcha/i],['mischievous',/чёрн\w* юмор|черный юмор|мрачн/i],['excited',/молодец|отлично|супер|круто|красав|огонь|great|awesome|well done/i],['sad',/жаль|сочувств|грустн|обидно|sorry/i],
  ['shocked',/ого(?![а-яё])|ничего себе|офиге|вау|wow/i],['mischievous',/подмиг|секрет|хитр/i],['think',/хм+(?![а-яё])|дай подумать|let me think/i],['happy',/привет|рад[а]? |пожалуйста|hello/i]];
const HEARD_MOODS=[['angry',/(?<![а-яё])(?:бля|сук[аи]|нахуй|пизд|хуй|хуе|ёб|еба|долбо|мудак|тупой|тупица|тупая|дурак|дура(?![а-яё])|дурачок|идиот|дебил|лох|козёл|козел|чмо|урод|заткни|бесишь|отстань)|fuck|shit|stupid|idiot|dumb/i],
  ['laugh',/ха-?ха|ахах|анекдот|шутк|смешн|юмор|прикол/i],['sad',/грустн|устал|не получается|сложно|надоело/i],['excited',/получилось|ура(?![а-яё])|понял[а]?(?![а-яё])|сдал/i]];
/* лицо по чувствам: речь приходит кусочками по полслова, поэтому ищем во всей фразе */
const HURT=/(не люблю тебя|ненавижу|удалю тебя|выключу тебя|ты мне не нужен|бесполезн|ты плох|уходи|прощай|плач|заплач|ты никто|i hate you)/i;
let rude=0,upsetUntil=0,lastHeard='';
const feel=(mood,ms=8000)=>{if(/angry|frowning|furious|sad/.test(mood))upsetUntil=Date.now()+ms;window.faceMood?.(mood,ms)};
const heardMood=t=>{const hurt=HURT.exec(t),m=hurt?['sad']:HEARD_MOODS.find(([,re])=>re.test(t));if(!m)return;
  const hit=m[0]+':'+(hurt||m[1].exec(t))[0].toLowerCase()+':'+t.indexOf((hurt||m[1].exec(t))[0]);if(hit===lastHeard)return;lastHeard=hit;
  if(m[0]==='angry')feel(['angry','frowning','furious'][rude++%3]);else feel(m[0])};
/* пока BMO обижен или грустит, весёлые слова в его же ответе не стирают это выражение */
const voiceMood=t=>{const m=VOICE_FACES.find(([,re])=>re.test(t));if(m&&!(Date.now()<upsetUntil&&!/angry|frowning|furious|sad/.test(m[0])))window.faceMood?.(m[0],3500)};
const QUIET=/^(?:(?:эй|биму|бимо|бим|бмо|bmo|дима|диму|димо|ну|всё|все|так)[\s,!.]*)*(?:тише|потише|тихо|стоп|замолчи|помолчи|молчи|хватит|заткнись|shut up|stop|be quiet)(?:[\s,!.]+(?:пожалуйста|уже|биму|бимо|бмо|дима|диму|димо))*[\s,!.?]*$/i;
/* «Бимо, спать», «Бимо, стоп», «всё, хватит, Бимо»: разговор заканчивается; без имени «стоп» значит просто помолчи */
const NAME='(?:биму|бимо|бима|бим|бмо|bmo|дима|диму|димо|тима)',END='(?:хватит|стоп|спать|спи|отбой|выключайся|выключись|отключись)',FILL='(?:(?:эй|ну|всё|все|так|иди|ложись|давай|пора)[\\s,!.]+)*';
const SLEEP=new RegExp('(?:^|[.!?]\\s*)'+FILL+'(?:'+NAME+'[\\s,!.]+'+FILL+END+'|'+END+'[\\s,!.]+'+NAME+'|(?:иди|ложись) спать)[\\s,!.?]*$','i');
/* «Бимо, пауза»: молчит и не слушает, но разговор и его память остаются */
const PAUSE=new RegExp('(?:^|[.!?]\\s*)'+FILL+'(?:'+NAME+'[\\s,!.]+)?(?:(?:поставь(?:ся)? |стань )?на паузу|пауза|pause)(?:[\\s,!.]+'+NAME+')?[\\s,!.?]*$','i');
const to16=buf=>{const a=new Int16Array(buf.length);for(let i=0;i<buf.length;i++)a[i]=Math.max(-1,Math.min(1,buf[i]))*32767;return new Uint8Array(a.buffer)};
const toB64=u=>{let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode(...u.subarray(i,i+8192));return btoa(s)};
async function liveModels(){const j=await (await fetch(API.slice(0,-1)+'?pageSize=200',{headers:{'x-goog-api-key':S.key}})).json();
  if(j.error)throw Error(j.error.message);
  const l=(j.models||[]).filter(m=>m.supportedGenerationMethods?.includes('bidiGenerateContent')).map(m=>m.name).filter(n=>!/translate|transcribe|robotics/.test(n));
  const rank=n=>/flash.*live|native-audio/.test(n)?3:/live/.test(n)?2:1;return l.sort((a,b)=>rank(b)-rank(a)||b.localeCompare(a))}
/* то, что сказано голосом, остаётся только в памяти BMO и не показывается в переписке */
window.bmoFeel=feel;
function keepVoice(L){for(const [t,me] of [[L.me,1],[L.bot,0]])if(t?.trim()){keep(t.trim(),me);S.chat[S.chat.length-1].v=1}}
/* ---------- режим чтения: BMO молчит и записывает до конца, потом разбирает весь текст ---------- */
const PIECE=16000*2*60*3; // три минуты звука на один запрос
function wavB64(parts,bytes){const h=new DataView(new ArrayBuffer(44)),w=(o,t)=>[...t].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt(0)));
  w(0,'RIFF');h.setUint32(4,36+bytes,true);w(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,16000,true);h.setUint32(28,32000,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,bytes,true);
  const all=new Uint8Array(44+bytes);all.set(new Uint8Array(h.buffer));let o=44;for(const p of parts){all.set(p,o);o+=p.length}return toB64(all)}
function writeDown(R){
  if(!R.bytes)return;const data=wavB64(R.buf,R.bytes);R.buf=[];R.bytes=0;
  const job=()=>ai([{inlineData:{mimeType:'audio/wav',data}},{text:'A language student is reading a text aloud. First write down every word exactly as spoken, in the original language, with punctuation, without fixing their mistakes. Then a line with only ###. Then in Russian, briefly, only what you really hear: words pronounced wrong (the word, how they said it, how it should sound in Russian letters), wrong stress, skipped or changed words, grammar mistakes. If none, a dash after ###. If there is no speech at all, answer with a single dash.'}]);
  R.jobs.push(job().catch(()=>job()).catch(e=>'[часть записи не распозналась: '+e.message+']'));
}
async function finishReading(L){
  const R=L.reading;if(!R)return;L.reading=null;window.bmoLive?.reading(false);writeDown(R);
  if(!R.jobs.length)return live===L&&window.liveHint?.('Слушаю');
  window.liveHint?.('Разбираю, что ты прочитал(а)…');
  const got=(await Promise.all(R.jobs)).map(t=>t.split('###').map(x=>x.trim()));
  const text=got.map(x=>x[0]).filter(t=>t&&t!=='-').join(' ').slice(0,100000),errors=got.map(x=>x[1]).filter(t=>t&&!/^[-—.]*$/.test(t)).join('\n').slice(0,6000);
  if(!text)return toast('Ничего не расслышал: читай ближе к микрофону');
  S.reading={d:dstr(),text,errors};save();window.keepMaterial?.('notes','Моё чтение '+dstr(),text+(errors?'\n\nОшибки:\n'+errors:''));
  if(live===L&&L.ws.readyState===1){window.liveHint?.('Дослушал, спрашивай');
    L.ws.send(JSON.stringify({realtimeInput:{text:'Я дочитал(а) вслух. Вот весь текст, запомни его, дальше я буду о нём спрашивать:\n«'+text+'»\n'+(errors?'Ошибки, которые слышны в моём чтении:\n'+errors+'\n':'')+'Сейчас ответь одной короткой фразой, что дослушал, и жди вопроса.'}}))}
  else toast('Прочитанное сохранено в «Мою папку»');
}
window.toggleReading=on=>{const L=live;if(!L)return false;
  if(on===undefined)on=!L.reading;
  if(!on){finishReading(L);return false}
  if(!L.reading){L.reading={buf:[],bytes:0,jobs:[],from:Date.now()};window.pauseVideo?.();window.bmoLive?.reading(true);window.liveHint?.('Читай, я слушаю')}
  return true};
function stopLive(msg){const L=live;if(!L)return;if(L.reading)finishReading(L);live=null;keepVoice(L);save();window.liveTalking=window.liveListening=false;window.BMOHost?.talking?.(false);window.liveHint?.(msg||'',true);
  L.stream?.getTracks().forEach(t=>t.stop());L.proc?.disconnect();L.inCtx?.close();L.outCtx?.close();try{L.ws?.close(1000)}catch(e){}busy=false;
  const b=$('#call');if(b){b.classList.remove('on');b.innerHTML='[[mic]]';b.setAttribute('aria-label','Живой разговор')}const h=$('#livehint');if(h)h.textContent=msg||'Нажми и говори'}
window.liveOn=()=>!!live;
window.saidNow=()=>live?.me||'';
window.togglePause=(on=!live?.paused)=>{const L=live;if(!L)return;L.paused=on;clearTimeout(L.nap);
  if(on){L.out.forEach(s=>{try{s.stop()}catch(x){}});L.out=[];L.t=0;window.liveTalking=window.liveListening=false}else{L.me='';L.hush=false;window.liveListening=true}
  window.bmoLive?.paused(on);window.liveHint?.(on?'Пауза. Нажми, чтобы продолжить':'Слушаю')};
window.sleepBMO=()=>setTimeout(()=>stopLive('BMO уснул. Нажми, чтобы разбудить'),600);
addEventListener('hashchange',()=>{if(!live?.keep)stopLive()});
async function startLive(opts){
  if(live)return stopLive();
  if(!S.key){location.hash='settings';return toast('Сначала вставь ключ ИИ в настройках')}
  hush();const L=live={out:[],t:0,me:'',bot:'',keep:true,stage:0};busy=true;
  const b=$('#call'),hint=t=>{const h=$('#livehint');if(h)h.textContent=t;window.liveHint?.(t)};if(b){b.classList.add('on');b.innerHTML='[[stop]]';b.setAttribute('aria-label','Закончить разговор')}hint('Соединяюсь…');
  try{L.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}})}catch(e){return stopLive('Нет доступа к микрофону')}
  let models;try{models=await liveModels()}catch(e){return stopLive(e.message)}
  if(!models.length)return stopLive('Для этого ключа нет модели живого разговора');
  L.inCtx=new AudioContext({sampleRate:16000});L.outCtx=new AudioContext();
  const toolSet=()=>{const own=L.keep&&window.liveTools?{functionDeclarations:liveTools()}:null;
    const list=L.stage===0?[{googleSearch:{}},...(own?[own]:[])]:L.stage===1&&own?[own]:[];return list.length?{tools:list}:{}};
  const connect=i=>{
    const ws=L.ws=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key='+encodeURIComponent(S.key));
    let ready=false;
    ws.onopen=()=>ws.send(JSON.stringify({setup:{model:models[i],generationConfig:{responseModalities:['AUDIO'],...(L.stage===0?{thinkingConfig:/2\.5/.test(models[i])?{thinkingBudget:0}:{thinkingLevel:'minimal'}}:{}),speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:S.live||'Puck'}}}},
      ...(L.stage<2?{contextWindowCompression:{slidingWindow:{}},sessionResumption:L.handle?{handle:L.handle}:{}}:{}),
      systemInstruction:{parts:[{text:(window.liveBrain?liveBrain():brain(true)+HELP_RULE)+(L.keep&&window.liveSystem?liveSystem():'')}]},...toolSet(),inputAudioTranscription:{},outputAudioTranscription:{},
      realtimeInputConfig:{automaticActivityDetection:{startOfSpeechSensitivity:'START_SENSITIVITY_HIGH',endOfSpeechSensitivity:'END_SENSITIVITY_LOW',prefixPaddingMs:300,silenceDurationMs:600}}}}));
    ws.onmessage=async e=>{if(live!==L)return;const m=JSON.parse(typeof e.data==='string'?e.data:await e.data.text());
      if(m.toolCall){if(!(m.toolCall.functionCalls||[]).every(f=>f.name==='show_feeling'||f.name==='save_mistake'))hint('Смотрю…');const out=await Promise.all((m.toolCall.functionCalls||[]).map(async f=>{let result;try{result=window.liveTool?await liveTool(f.name,f.args):'нет'}catch(x){result='Ошибка: '+x.message}return{id:f.id,name:f.name,response:{result:String(result).slice(0,60000)}}}));
        if(live===L&&ws.readyState===1)ws.send(JSON.stringify({toolResponse:{functionResponses:out}}));return}
      if(m.setupComplete){ready=true;hint('Слушаю');window.liveListening=true;if(!L.proc){window.pauseVideo?.();window.prepareVideo?.();window.BMOHost?.talking?.(true);mic()}else if(L.reading)hint('Читай, я слушаю');return}
      if(m.sessionResumptionUpdate){if(m.sessionResumptionUpdate.resumable&&m.sessionResumptionUpdate.newHandle)L.handle=m.sessionResumptionUpdate.newHandle;return}
      if(m.goAway){ws.close(1000);return}
      const c=m.serverContent;if(!c)return;
      if(L.paused){if(c.turnComplete)L.me=L.bot='';return}
      if(c.interrupted){L.out.forEach(s=>{try{s.stop()}catch(x){}});L.out=[];L.t=0}
      if(c.inputTranscription?.text){L.me+=c.inputTranscription.text;heardMood(L.me);
        if(!L.reading&&PAUSE.test(L.me.trim())){togglePause(true);return}
        clearTimeout(L.nap);if(!L.reading&&SLEEP.test(L.me.trim()))L.nap=setTimeout(()=>{if(live===L&&SLEEP.test(L.me.trim()))stopLive('BMO уснул. Нажми, чтобы разбудить')},700);L.hush=QUIET.test(L.me.trim());if(L.hush){L.out.forEach(s=>{try{s.stop()}catch(x){}});L.out=[];L.t=0;window.liveTalking=false;hint('Окей.')}}
      if(c.outputTranscription?.text&&!L.hush){L.bot+=c.outputTranscription.text;voiceMood(L.bot.slice(-60));hint('Отвечаю')}
      for(const p of (L.hush||L.reading&&L.reading.sec>5?[]:c.modelTurn?.parts||[]))if(p.inlineData){
        const raw=Uint8Array.from(atob(p.inlineData.data),x=>x.charCodeAt(0)),pcm=new Int16Array(raw.buffer,0,raw.length>>1),ab=L.outCtx.createBuffer(1,pcm.length,24000),ch=ab.getChannelData(0);
        for(let k=0;k<pcm.length;k++)ch[k]=pcm[k]/32768;
        const s=L.outCtx.createBufferSource();s.buffer=ab;if(!L.an){const an=L.an=L.outCtx.createAnalyser();an.fftSize=512;const g=L.outCtx.createGain(),comp=L.outCtx.createDynamicsCompressor();
          comp.threshold.value=-6;comp.knee.value=6;comp.ratio.value=12;comp.attack.value=.003;comp.release.value=.2;
          an.connect(g);g.connect(comp);comp.connect(L.outCtx.destination);
          /* голос усилен, ограничитель не даёт ему хрипеть; в приложении громкость идёт за кнопками телефона, на нуле тишина */
          const vol=()=>{if(live!==L)return;const v=window.BMOHost?.volume?.();g.gain.value=v==null?1.2:1.5*Math.pow(v,1.5);setTimeout(vol,200)};vol();
          window.voiceLevel=()=>{an.getFloatTimeDomainData(d);let q=0;for(const v of d)q+=v*v;return Math.sqrt(q/d.length)}}
        s.connect(L.an);L.t=Math.max(L.t,L.outCtx.currentTime+.02);s.start(L.t);L.t+=ab.duration;L.out.push(s);window.liveTalking=true;
        s.onended=()=>{L.out=L.out.filter(x=>x!==s);if(!L.out.length)window.liveTalking=false}}
      if(c.turnComplete){keepVoice(L);hint('Слушаю');S.chat=S.chat.slice(-200);today().msgs++;save();L.me=L.bot=''}};
    ws.onclose=ev=>{if(live!==L||L.ws!==ws)return;
      // связь оборвалась посреди разговора (у сервера есть предел по времени): подключаемся снова и продолжаем
      if(ready&&(L.again=(Date.now()-(L.againAt||0)>60000?0:L.again||0)+1)<=3){L.againAt=Date.now();hint('Переподключаюсь…');return setTimeout(()=>{if(live===L)connect(i)},600)}if(!ready&&L.stage<2){L.stage++;return connect(i)}if(!ready&&i+1<Math.min(3,models.length)){L.stage=0;return connect(i+1)}stopLive('Разговор прерван'+(ev.reason?': '+ev.reason.slice(0,120):''))};
  };
  const mic=()=>{const src=L.inCtx.createMediaStreamSource(L.stream),proc=L.proc=L.inCtx.createScriptProcessor(1024,1,1);
    let video=false;
    proc.onaudioprocess=e=>{if(live!==L)return;let data=e.inputBuffer.getChannelData(0);
      const R=L.paused?null:L.reading;
      if(L.paused)data=new Float32Array(data.length);
      if(R){if(!window.liveTalking){const u=to16(data);R.buf.push(u);R.bytes+=u.length;if(R.bytes>=PIECE)writeDown(R)}
        const sec=Math.floor((Date.now()-R.from)/1000);if(sec!==R.sec){R.sec=sec;hint('Читаю с тобой '+Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'))}
        data=new Float32Array(data.length)}
      if(L.ws.readyState!==1)return;
      const playing=!!window.videoPlaying?.();if(!R&&!L.paused&&playing!==video){video=playing;hint(playing?'Видео идёт':'Слушаю');window.bmoLive?.muted(playing);if(!playing)window.prepareVideo?.()}
      if(playing)data=new Float32Array(data.length);
      else if(window.liveTalking){let q=0;for(const v of data)q+=v*v;if(Math.sqrt(q/data.length)<.02)data=new Float32Array(data.length)}
      L.ws.send(JSON.stringify({realtimeInput:{audio:{data:toB64(to16(data)),mimeType:'audio/pcm;rate=16000'}}}))};
    src.connect(proc);proc.connect(L.inCtx.destination)};
  connect(0);
}

/* ---------- страница разговора ---------- */
if(S.scene&&SCENES.includes(S.scene))scene=S.scene;
const bubble2=m=>bubble(m);
V.chat=()=>({html:`<h1>Разговор с BMO</h1>${navigator.onLine?'':'<p class="mute">Нет интернета: учитель ответит, когда появится связь. Слова и уроки работают и так.</p>'}
  <div class="talkbar"><button id="call" type="button" aria-label="Живой разговор">[[mic]]</button><p class="mute" id="livehint">Нажми и говори</p></div>
  <div class="chat" id="ch">${S.chat.filter(m=>!m.v).map(bubble2).join('')}</div>
  <form class="composer" id="cf"><textarea id="t" rows="1" placeholder="Или напиши" aria-label="Сообщение"></textarea><button class="go" id="send" type="button">Отправить</button></form>
  <button id="cl" type="button" class="quiet"${S.chat.some(m=>!m.v)?'':' hidden'}>Очистить переписку</button>`,
  init(){const box=$('#ch');box.scrollTop=1e9;
    box.onclick=e=>{const b=e.target.closest('[data-say]');if(b&&!String(getSelection()))say(b.dataset.say)};
    $('#cl').onclick=()=>{stopLive();randomMood='';S.chat=[];save();render()};$('#call').onclick=startLive;if(live){const b=$('#call');b.classList.add('on');b.innerHTML='[[stop]]';b.setAttribute('aria-label','Закончить разговор')}
    
    let sending=false;
    async function send(part,shown){if(sending)return;sending=true;busy=true;hush();window.faceMood?.('think',20000);setTimeout(()=>heardMood(shown),0);
      const history=S.chat.slice(-30).map(m=>({role:m.me?'user':'model',parts:[{text:m.text}]}));
      const mine=document.createElement('div');mine.className='msg me';mine.textContent=shown;const bot=document.createElement('div');bot.className='msg';bot.textContent='…';
      box.append(mine,bot);box.scrollTop=1e9;
      let spoken=0;const visible=a=>a.split('###')[0].replace(/^\s*\[[a-z]*\]?\s*/i,'').trim();
      try{const all=await aiStream([part],brain(false)+chatFormat(),history,a=>{const tag=a.match(/^\s*\[([a-z]+)\]/i);if(tag)window.faceMood?.(tag[1].toLowerCase(),12000);
          const t=visible(a);bot.innerHTML=md(t)||'…';box.scrollTop=1e9;
          // озвучиваем по предложениям, не дожидаясь конца ответа
          const end=Math.max(...['. ','! ','? ','\n'].map(x=>t.lastIndexOf(x)));
          if(!S.live&&end>spoken){chunksOf(t.slice(spoken,end+1)).forEach(c=>speakChunk(c,S.rate));spoken=end+1}});
        const reply=visible(all);if(!reply)throw Error('ИИ не стал отвечать на это, переформулируй');
        let x={};try{x=JSON.parse(all.split('###')[1].replace(/```(json)?/g,'').trim())}catch(e){}
        const fixes=(x.fixes||[]).filter(f=>f.wrong);
        if(x.course?.steps?.length){S.course={...x.course,start:dstr(),minutes:Math.min(600,Math.max(15,+x.course.minutes||S.minutes))};S.minutes=S.course.minutes;toast('Курс сохранён, он на странице «Сегодня»')}
        keep(myName(x.heard||shown),1);keep(reply);S.chat[S.chat.length-1].fixes=fixes;S.chat=S.chat.slice(-200);if(x.remember&&!S.memory.includes(x.remember))S.memory=[...S.memory,String(x.remember).slice(0,160)].slice(-60);S.mistakes.push(...fixes);S.mistakes=S.mistakes.slice(-200);today().msgs++;save();
        if(S.live)say(reply);else chunksOf(reply.slice(spoken)).forEach(c=>speakChunk(c,S.rate));
        if(box.isConnected){box.innerHTML=S.chat.filter(m=>!m.v).map(bubble2).join('');box.scrollTop=1e9;$('#cl').hidden=false}
      }catch(e){bot.textContent=e.message;toast(e.message)}finally{sending=false;busy=false}}
    $('#send').onclick=()=>{const t=$('#t').value.trim();if(t){$('#t').value='';send({text:t},t)}};
    $('#t').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&innerWidth>780){e.preventDefault();$('#send').click()}};}});
bubble=m=>m.me?`<div class="msg me">${esc(m.text)}</div>`:`<div class="msg" data-say="${esc(m.text)}" title="Нажми, чтобы услышать">${(m.fixes||[]).map(fixHtml).join('')}<div>${md(m.text)}</div></div>`;
