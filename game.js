'use strict';
/* ================= СОСТОЯНИЕ, ИНТЕРФЕЙС, ДУША ================= */
const KEY='uzkiy-put-1';
const DEF=()=>({v:1,name:'Марк',sex:'m',on:0,money:5,inv:{},grace:8,stones:[],log:[],good:0,sins:0,conf:0,q:{},r:{},up:{},saints:{},th:[],day:1,t:.3,pos:null,d:{},pen:null,ros:0,lost:null,wheat:{},dry:{},mush:{},seen:{},wolf:0,flag:{},mute:0,sid:1});
let S=DEF();
const save=()=>{try{if(S.on){S.pos=[P.x,P.z,P.yaw];localStorage.setItem(KEY,JSON.stringify(S))}}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),g=(m,f)=>S.sex==='f'?f:m;
const plural=(n,a,b,c)=>{const x=n%100,y=n%10;return x>10&&x<20?c:y===1?a:y>1&&y<5?b:c},coins=n=>n+' '+plural(n,'монета','монеты','монет');
const burden=()=>S.stones.reduce((a,s)=>a+s.w,0),soul=()=>clamp(Math.round(S.grace-burden()),-100,100);
const cap=()=>(S.up.basket?24:12)+(gift('jos')?10:0),load=()=>Object.values(S.inv).reduce((a,b)=>a+b,0),gift=id=>S.saints[id]&&soul()>=0;
const P={x:-14,z:14,y:0,vy:0,yaw:2.4,ride:0,carry:null,lock:0};

/* ---------- звук ---------- */
let AC=null,MG=null;
function snd0(){if(AC||S.mute)return;try{AC=new(window.AudioContext||window.webkitAudioContext)();MG=AC.createGain();MG.gain.value=.5;MG.connect(AC.destination)}catch(e){}}
function tone(f,d=.3,v=.12,type='sine',at=0,to){if(!AC||S.mute)return;const t=AC.currentTime+at,o=AC.createOscillator(),q=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);q.gain.setValueAtTime(.0001,t);q.gain.exponentialRampToValueAtTime(v,t+.012);q.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(q);q.connect(MG);o.start(t);o.stop(t+d+.05)}
const SFX={coin(){tone(990,.12,.09,'triangle');tone(1480,.22,.09,'triangle',.07)},good(){[523,659,784,1046].forEach((f,i)=>tone(f,.7,.08,'sine',i*.09))},sin(){tone(120,.9,.3,'sine',0,48);tone(233,.8,.05,'sawtooth',.02,196)},pick(){tone(620,.09,.09,'triangle',0,880)},chop(){tone(190,.12,.25,'square',0,70)},step(){tone(110+Math.random()*30,.05,.05,'triangle')},bell(n=3){for(let i=0;i<n;i++)[196,392,494,588,784].forEach((f,k)=>tone(f,3.2,[.16,.1,.06,.05,.03][k],'sine',i*1.5))},bead(k){tone([392,440,494,587,659][k%5],.6,.06)},no(){tone(180,.18,.08,'triangle',0,130)},caw(){tone(520,.2,.08,'sawtooth',0,330);tone(500,.24,.08,'sawtooth',.28,300)},free(){[262,330,392,523,659,784,1046].forEach((f,i)=>tone(f,1.8,.07,'sine',i*.12))}};
let padT=0;function pad(dt){padT-=dt;if(padT>0||!AC)return;padT=6.5;const s=soul(),ch=s>=-10?[[196,247,294],[262,330,392],[220,262,330],[294,370,440]]:[[196,233,277],[175,208,262]];ch[Math.random()*ch.length|0].forEach((f,i)=>tone(f*(s>45?2:1),6,.018,'sine',i*.5));if(S.t>.25&&S.t<.75&&s>-30)for(let i=0;i<4;i++)tone(rr(2100,3300),.12,.012,'sine',rr(0,5),rr(2500,3800))}

/* ---------- HUD ---------- */
const E={};['hud','top','sbar','load2','ston','money','bag','goal','zone','toasts','act','mk','dark','mini','dlg','dw','dt','do','modal','mt','tabs','body','end','ebox','menu'].forEach(i=>E[i]=$(i));
function toast(t,c=''){const d=document.createElement('div');d.className=c;d.textContent=t;E.toasts.append(d);while(E.toasts.children.length>3)E.toasts.firstChild.remove();setTimeout(()=>d.remove(),2600+t.length*32)}
function hud(){const s=soul(),n=S.stones.length;E.sbar.querySelector('b').style.left=(50+s*.47)+'%';$('soul').setAttribute('aria-label','Состояние души: '+s+' от −100 до 100');E.load2.style.display=n?'':'none';E.ston.textContent=n+' '+plural(n,'камень','камня','камней')+' в мешке';E.money.textContent=coins(S.money);
 const it=Object.entries(S.inv).filter(e=>e[1]>0).map(([k,v])=>GOODS[k][0].toLowerCase()+' '+v);E.bag.textContent='Корзина '+load()+'/'+cap()+(it.length?': '+it.join(', '):'');E.dark.style.opacity=clamp(-s/100,0,.75);const q=quest();E.goal.innerHTML='<b>'+esc(q.n)+'</b>'+esc(q.t)}
function add(k,n){const m=Math.min(n,cap()-load());if(m<=0){toast('Корзина полна. Продай что-нибудь на рынке.');SFX.no();return 0}S.inv[k]=(S.inv[k]||0)+m;SFX.pick();toast('+'+m+' '+GOODS[k][0].toLowerCase());hud();return m}
const has=(k,n=1)=>(S.inv[k]||0)>=n,take=(k,n=1)=>{S.inv[k]-=n;hud()};
function gain(n){S.money+=n;SFX.coin();hud()}
function pay(n){if(S.money<n){toast('Не хватает монет: нужно '+n+', есть '+S.money+'.');SFX.no();return false}S.money-=n;SFX.coin();hud();return true}

/* ---------- душа: свет и камни ---------- */
// good: id нужен, чтобы одно и то же малое дело светило всё слабее в течение дня
function good(id,txt,n){const c=S.d['g_'+id]=(S.d['g_'+id]||0)+1;let k=n/c;if(n<=3&&gift('ter'))k+=1;S.grace=clamp(S.grace+k,0,100);S.good++;S.log.push({d:S.day,g:1,t:txt});if(c<4){toast(txt,'g');SFX.good()}sparkle();penCheck(id);hud();save()}
function sin(k,txt,w,ref){S.stones.push({i:S.sid++,k,t:txt,w,d:S.day,ref});S.sins++;S.log.push({d:S.day,g:0,t:txt});toast('Камень лёг в мешок: '+txt,'s');SFX.sin();P.hit=1;hud();save();if(!S.seen.stone){S.seen.stone=1;later(()=>say('Мешок за спиной','Стало тяжелее. Каждый грех здесь превращается в камень: с ним медленнее идёшь и хуже видишь ночью.\n\nКамень не выбросить. Его можно только отдать на исповеди, в храме на холме. Идти или нет, решаешь ты.'))}}
function neutral(txt){S.log.push({d:S.day,g:2,t:txt});save()}
function penCheck(id){const p=S.pen;if(!p||p.done)return;if(p.id===id||p.id==='any'){p.done=1;S.grace=clamp(S.grace+8,0,100);setTimeout(()=>{toast('Епитимья исполнена','g');S.pen=null;hud();save()},1200)}}

/* ---------- разговор ---------- */
let dlgOn=0;
function say(who,txt,opts){dlgOn=1;P.lock=1;E.dlg.hidden=false;E.act.hidden=true;E.dw.textContent=who;E.dt.textContent=txt;opts=(opts||[['Идти дальше']]).filter(Boolean);E.do.innerHTML='';
 opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o[0];if(o[2]){const s=document.createElement('small');s.textContent=o[2];b.append(s)}if(o[3])b.disabled=true;b.onclick=()=>{if(performance.now()-dlgT<180)return;const d=dlgN;tone(440,.05,.05,'triangle');if(o[1])o[1]();if(dlgN===d)shut()};E.do.append(b)});dlgN++;dlgT=performance.now();if(!coarse)E.do.querySelector('button:not(:disabled)')?.focus({preventScroll:true})}
let dlgN=0,dlgT=0;function shut(){E.dlg.hidden=true;dlgOn=0;P.lock=E.modal.hidden?0:1;hud()}
function later(f,ms=900){setTimeout(()=>{if(P.lock||!S.on)later(f,700);else f()},ms)}

/* ---------- окна ---------- */
let modTab=null;
function modal(title,tabs,tab){P.lock=1;E.modal.hidden=false;E.mt.textContent=title;E.act.hidden=true;const go=k=>{modTab=k;E.tabs.innerHTML='';if(tabs.length>1)tabs.forEach(([n],i)=>{const b=document.createElement('button');b.className='chip'+(i===k?' on':'');b.textContent=n;b.onclick=()=>go(i);E.tabs.append(b)});E.body.scrollTop=0;E.body.innerHTML='';tabs[k][1](E.body,()=>go(k))};go(tab||0)}
function closeM(){if(E.modal.hidden)return;E.modal.hidden=true;E.body.innerHTML='';if(!dlgOn)P.lock=0;hud()}
$('mx').onclick=closeM;
const el=(h,p)=>{const d=document.createElement('div');d.innerHTML=h;const e=d.firstElementChild;p?.append(e);return e};
function journal(tab=0){modal('Журнал',[['Дела',b=>{const L=questList();el('<div class="grid">'+L.map(q=>`<div class="card${q.done?' dim':''}"><h3>${esc(q.n)}</h3><p>${esc(q.t)}</p></div>`).join('')+'</div>',b);
   if(S.up.donkey){const d=el('<p style="margin-top:14px"><button class="btn s">Позвать ослика</button></p>',b);d.firstElementChild.onclick=()=>{closeM();callDonkey()}}}],
  ['Совесть',b=>{el('<p>'+(S.stones.length?'В мешке '+S.stones.length+' '+plural(S.stones.length,'камень','камня','камней')+'. Снять их можно на исповеди в храме.':'Мешок пуст. Идётся легко.')+'</p>',b);const G=el('<div class="grid"></div>',b);S.stones.forEach(s=>el(`<div class="card sin"><h3>${VICE[s.k]}</h3><p>${esc(s.t)}</p><p>День ${s.d}, ${s.w<8?'лёгкий камень':s.w<12?'тяжёлый камень':'очень тяжёлый камень'}${s.hid?'. Утаён на исповеди, стал тяжелее':''}</p></div>`,G));
    if(S.pen)el(`<div class="card"><h3>Епитимья</h3><p>${esc(S.pen.t)}</p></div>`,G);const L=S.log.slice(-14).reverse();if(L.length)el('<div style="margin-top:14px"><h3>Последние поступки</h3>'+L.map(l=>`<p>День ${l.d}. ${esc(l.t)}</p>`).join('')+'</div>',b);el('<p style="opacity:.75">Шкала — это правило игры. Настоящую душу видит только Бог.</p>',b)}],
  ['Святые',b=>{el('<p>По миру стоят девять образов. Остановись у каждого. Помощь святых действует, пока на душе не темно.</p><p></p>',b);const G=el('<div class="grid"></div>',b);SAINTS.forEach(s=>el(S.saints[s.id]?`<div class="card"><h3>${s.name}</h3><p>${s.txt}</p><p><b>${s.gift}</b></p></div>`:`<div class="card dim"><h3>Ещё не найден</h3><p>Ищи образ: ${zoneOf(s.x,s.z).toLowerCase()}.</p></div>`,G))}],
  ['Мысли',b=>{if(!S.th.length)el('<p>Здесь останутся ответы на вечерние вопросы. Их задаёт тишина перед сном.</p>',b);else el('<div class="grid">'+S.th.slice().reverse().map(t=>`<div class="card"><p>${esc(t.q)}</p><h3>${esc(t.a)}</h3><p>День ${t.d}</p></div>`).join('')+'</div>',b)}]],tab)}
function bigMap(){modal('Карта',[['Карта',b=>{const c=el('<canvas id="bigmap" width="900" height="900"></canvas>',b),x=c.getContext('2d');x.drawImage(mapC,0,0,900,900);const M=(X,Z)=>[(X+HALF)/520*900,(Z+HALF)/520*900];x.textAlign='center';x.lineJoin='round';
  const lab=(t,X,Z,s=36)=>{const[a,q]=M(X,Z);x.font='700 '+s+'px Philosopher,serif';x.lineWidth=6;x.strokeStyle='#17284f';x.strokeText(t,a,q);x.fillStyle='#fbf8f1';x.fillText(t,a,q)},dot=(X,Z,c,r=8)=>{const[a,q]=M(X,Z);x.beginPath();x.arc(a,q,r,0,7);x.fillStyle=c;x.fill();x.lineWidth=3;x.strokeStyle='#17284f';x.stroke()};
  Hs.forEach(h=>dot(h[0],h[1],'#e9d9bd',6));dot(0,-72,'#fff',12);[['Липовка',0,-22],['Храм',0,-86],['Заречье',150,-32],['Рыбачье',-14,82],['Озеро',5,178],['Тёмный лес',-140,100],['Хижина брата Луки',-168,-56,27],['Мельница',56,-44,27],['Поле',64,40],['Узкие врата',0,-208],['Широкие врата',188,-160]].forEach(l=>lab(...l));
  SAINTS.forEach(s=>S.saints[s.id]&&dot(s.x,s.z,'#f3c14b',7));if(gift('ant')&&S.lost)S.lost.forEach(l=>!l.g&&dot(l.x,l.z,'#7fe0ff',8));const q=quest();if(q.x!==undefined)dot(q.x,q.z,'#ff6f59',11);
  const[a,w]=M(P.x,P.z);x.save();x.translate(a,w);x.rotate(PI-P.yaw);x.beginPath();x.moveTo(0,-19);x.lineTo(13,14);x.lineTo(0,7);x.lineTo(-13,14);x.closePath();x.fillStyle='#b8324a';x.fill();x.lineWidth=4;x.strokeStyle='#fff';x.stroke();x.restore();
  el('<p style="text-align:center;margin-top:10px">Красная точка: текущее дело. Золотые: найденные святые.'+(gift('ant')?' Голубые: потерянное.':'')+'</p>',b)}]])}

/* ---------- молитвы и розарий ---------- */
function prayers(tab=0){modal('Молитва',[['Молитвы',b=>{const G=el('<div class="grid"></div>',b);PRAY.forEach(p=>{const c=el(`<div class="card"><h3>${p.name}</h3><p>${p.note}</p><button class="btn s">Помолиться</button></div>`,G);c.querySelector('button').onclick=()=>pray(p)})}],['Розарий',rosary]],tab)}
function pray(p){E.body.innerHTML='';E.tabs.innerHTML='';E.body.scrollTop=0;el(`<h3 style="font-size:26px">${p.name}</h3>`,E.body);el(`<p class="pr">${p.txt}</p>`,E.body);const r=el('<div class="row"><button class="btn">Аминь</button><button class="btn s">Назад</button></div>',E.body);const[a,z]=r.children;const t0=performance.now();z.onclick=()=>prayers();
 a.onclick=()=>{closeM();tone(392,1.4,.07);tone(494,1.4,.06,'sine',.2);if(performance.now()-t0<2500){toast('Слова пролетели мимо. Можно прочитать ещё раз, не торопясь.');return}S.calm=90;const n=S.d.pray=(S.d.pray||0)+1;if(n===1)good('pray','Молитва от сердца',3);else toast('Стало тише');if(p.id==='dead'&&Math.hypot(P.x-28,P.z+84)<16)good('dead','Молитва за усопших на кладбище',3)}}
let RB=null;
function rosary(b){const w=(new Date).getDay();if(!RB)RB={s:MYST.findIndex(m=>m.d.includes(w)),i:0,n:0};
 b.innerHTML='';const M=MYST[RB.s],dec=Math.min(4,RB.i/12|0),k=RB.i%12,done=RB.i>=60; // в десятке: Отче наш, 10 Радуйся, Слава
 const pr=done?null:k===0?PRAY[0]:k===11?PRAY[2]:PRAY[1];let s='';for(let d=0;d<5;d++)for(let q=0;q<11;q++){const a=(d*11+q)/55*2*PI-PI/2+.06,on=d*12+q<RB.i,cur=!done&&d===dec&&q===Math.min(k,10);s+=`<circle cx="${(150+Math.cos(a)*118).toFixed(1)}" cy="${(150+Math.sin(a)*118).toFixed(1)}" r="${(q?5:8)+(cur?3:0)}" fill="${cur?'#fff':on?'#f3c14b':'#5f78b4'}"/>`}
 el('<div class="row" style="margin-bottom:12px">'+MYST.map((m,i)=>`<button class="chip${i===RB.s?' on':''}">${m.n}</button>`).join('')+'</div>',b).querySelectorAll('button').forEach((x,i)=>x.onclick=()=>{if(RB.i%12===0||RB.s===i){RB={s:i,i:0};rosary(b)}else toast('Сначала закончи начатый десяток')});
 const R=el(`<div id="ros"><svg viewBox="0 0 300 300" aria-hidden="true">${s}<path d="M145 128h10v14h13v9h-13v28h-10v-28h-13v-9h13z" fill="#f3c14b"/><text x="150" y="212" fill="#fbf8f1" font-size="17" text-anchor="middle">${done?'5':dec} из 5</text></svg><div>${done?`<h3>Весь розарий</h3><p>Пять десятков прочитаны. Тихо и хорошо.</p>`:`<h3>${dec+1}. ${M.m[dec][0]}</h3><p>${M.m[dec][1]}</p><p><b>${pr.name}${k>0&&k<11?', '+k+' из 10':''}</b></p><p class="pr" style="font-size:15px">${pr.txt}</p>`}<button class="btn" id="bead">${done?'Начать снова':'Следующая бусина'}</button></div></div>`,b);
 el('<p style="margin-top:12px;opacity:.8">Сегодня по обычаю читают '+MYST.find(m=>m.d.includes(w)).n.toLowerCase()+' тайны. Можно остановиться после любого десятка.</p>',b);
 const t0=performance.now();R.querySelector('#bead').onclick=()=>{if(done){RB.i=0;return rosary(b)}if(performance.now()-t0<350)return;const y=E.body.scrollTop;SFX.bead(k);RB.i++;if(RB.i%12===0){S.ros++;S.calm=180;const n=S.d.dec=(S.d.dec||0)+1;good('decade','Десяток розария: '+M.m[dec][0],n>5?0:5);if(RB.i===60)SFX.free()}rosary(b);E.body.scrollTop=y;if(!coarse)$('bead').focus({preventScroll:true})}}

/* ---------- исповедь ---------- */
function confess(){const L=S.stones.slice();if(!L.length)return say('Отец Пётр','Мешок твой пуст, и это видно по походке. Не ищи грехов, которых нет. Лучше поблагодари.',[['Спасибо, отец']]);
 const ch={};let i=0;const step=()=>{if(i>=L.length)return end();const s=L[i];say('Исповедь: '+(i+1)+' из '+L.length,VICE[s.k]+'. '+s.t+'.\n\nЭто было на '+s.d+'-й день.'+(s.hid?' В прошлый раз этот камень остался неназванным.':''),[['Признаюсь, и мне жаль',()=>{ch[s.i]=1;i++;step()}],['Утаить',()=>{ch[s.i]=2;i++;step()},'камень останется'],['Мне не жаль',()=>{ch[s.i]=3;i++;step()},'камень останется']])};
 const end=()=>{const ok=L.filter(s=>ch[s.i]===1),hid=L.filter(s=>ch[s.i]===2),no=L.filter(s=>ch[s.i]===3);
  if(!ok.length){hid.forEach(s=>{s.hid=1;s.w=Math.min(20,s.w+2)});save();return say('Отец Пётр',no.length&&!hid.length?'Спасибо, что не притворяешься. Без сожаления я не могу тебя отпустить, но честность уже начало. Приходи, когда станет жаль. Хоть ночью.':'Ты молчишь, а мешок скрипит. Я не стану выпытывать. Дверь открыта, и я тут каждый день.')}
  const fix=ok.find(s=>s.ref&&S.r[s.ref]==='bad'),pens=[{id:'decade',t:'Прочитать один десяток розария.'},{id:'alms',t:'Подать нищему Лазарю.'},{id:'water',t:'Принести бабе Тёкле воды из колодца.'},{id:'candle',t:'Поставить свечу за того, кому вышло плохо.'}],pen=pens[(S.conf+S.day)%4];
  say('Отец Пётр',(ok.length>1?'Много тяжёлого, а принести его сюда было ещё тяжелее.':'Это нелегко было сказать.')+' Бог не устаёт прощать. '+(hid.length?'Кажется, ты чего-то не договариваешь. Это остаётся с тобой, пока сам не отдашь. ':'')+'\n\nЕпитимья твоя: '+pen.t.toLowerCase()+(fix?' И ещё: прощение не отменяет разбитого. Сходи и поправь, что можно, там, где вышло плохо.':''),[['Господи, прости меня',()=>{
   S.stones=S.stones.filter(s=>ch[s.i]!==1);hid.forEach(s=>{const q=S.stones.find(a=>a.i===s.i);q.hid=1;q.w=Math.min(20,q.w+2)});S.conf++;S.pen=pen;S.grace=clamp(S.grace+6,0,100);S.log.push({d:S.day,g:1,t:'Исповедь'});SFX.free();SFX.bell(1);sparkle(60);P.freeT=6;hud();save();say('Отец Пётр','Господь простил тебе грехи. Иди с миром.',[['Благодарение Богу',()=>toast(S.stones.length?'Стало легче. Что-то ещё лежит на дне.':'Мешок пуст. Как легко идти!','g')]])}],['Подожди, я не '+g('готов','готова'),()=>{}]])};
 say('Отец Пётр','Садись. Здесь никто не торопит и никто, кроме Бога и меня, не услышит. Развяжем мешок и посмотрим на каждый камень.',[['Начать исповедь',step],['Прийти потом']])}

/* ---------- рынок ---------- */
function market(n,k=1){const pr=c=>Math.round(GOODS[c][1]*k),sum=()=>Object.entries(S.inv).reduce((a,[c,v])=>a+(c==='bread'?0:v*pr(c)),0);
 modal(n,[['Продать',(b,re)=>{const s=sum(),cheat=Math.ceil(s*1.6);const it=Object.entries(S.inv).filter(e=>e[1]>0&&e[0]!=='bread');
   el('<div class="grid">'+(it.length?it.map(([c,v])=>`<div class="card"><h3>${GOODS[c][0]}: ${v}</h3><p>По ${coins(pr(c))}</p></div>`).join(''):'<p style="grid-column:1/-1">Продавать пока нечего. Жни пшеницу на поле, собирай грибы и сухие деревья в лесу, лови рыбу с причала.</p>')+'</div>',b);
   if(s){const r=el(`<div class="row" style="margin-top:14px"><button class="btn">Продать честно: ${coins(s)}</button><button class="btn s">Подложить гирьку: ${coins(cheat)}</button></div>`,b);const clr=()=>Object.keys(S.inv).forEach(c=>c!=='bread'&&(S.inv[c]=0));
    r.children[0].onclick=()=>{clr();gain(s);if(!S.d.fair){S.d.fair=1;good('fair','Честная торговля',1)}re()};r.children[1].onclick=()=>{clr();gain(cheat);sin('lie','Обвес на рынке',7);re()}}}],
  ['Купить',(b,re)=>{const G=el('<div class="grid"></div>',b);const c=el(`<div class="card"><h3>Хлеб</h3><p>Можно съесть или отдать голодному. Есть: ${S.inv.bread||0}.</p><div class="row"><button class="btn">3 монеты</button>${has('bread')?'<button class="btn s">Съесть</button>':''}</div></div>`,G);const B=c.querySelectorAll('button');B[0].onclick=()=>{if(load()<cap()){if(pay(3)){S.inv.bread=(S.inv.bread||0)+1;hud();re()}}else toast('Корзина полна')};if(B[1])B[1].onclick=()=>{take('bread');P.fed=60;toast('Вкусно. Минуту бежишь быстрее.');re()};
   UPS.forEach(u=>{const o=S.up[u.id],c=el(`<div class="card"><h3>${u.name}</h3><p>${u.txt}</p>${o?'<p><b>Куплено</b></p>':`<button class="btn">${coins(u.pr)}</button>`}</div>`,G);if(!o)c.querySelector('button').onclick=()=>{if(pay(u.pr)){S.up[u.id]=1;SFX.good();toast(u.name+': теперь твоё','g');if(u.id==='donkey')callDonkey();save();re()}}})}]])}

/* ---------- вечер совести и сон ---------- */
function sleep(){const L=S.log.filter(l=>l.d===S.day),gd=L.filter(l=>l.g===1),bd=L.filter(l=>l.g===0),q=ASK[(S.day*5+2)%ASK.length];const u=a=>[...new Set(a.map(l=>l.t))].slice(0,5).map(t=>'· '+t).join('\n');
 const next=()=>{closeM();if(S.t>.2){S.day++;S.d={};newDay()}S.t=.27;SFX.bell(2);save();toast('День '+S.day);morning()};
 say('Вечер, день '+S.day,(L.length?'День проходит перед глазами.\n'+(gd.length?'\nСветлое:\n'+u(gd)+'\n':'')+(bd.length?'\nТяжёлое:\n'+u(bd)+'\n':''):'Сегодня был тихий день: ни хорошего, ни плохого.\n')+'\nИ вопрос из тишины. '+q[0],[...q[1].map(a=>[a,()=>{S.th.push({d:S.day,q:q[0],a});next()}]),['Не хочу об этом думать',next]])}
