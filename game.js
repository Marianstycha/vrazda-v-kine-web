// ============================================================
//  VRAŽDA V KINĚ — herní engine (samostatná statická verze)
//  Režimy: společná obrazovka (pass-and-play) 2–6 hráčů, trénink.
//  Online: viz config.js (ONLINE_BACKEND) — zatím nepřipojeno.
// ============================================================

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const det = id => DETECTIVES.find(d=>d.id===id);
const sus = id => SUSPECTS.find(s=>s.id===id);
/* ---------------- ilustrace postav ---------------- */
function avaHTML(p, cls){
  return `<span class="avatar ${cls||''}" style="background:${p.color}"><img class="ava-img" src="${IMGsrc('char-'+p.id, 'img/char-'+p.id+'.webp')}" alt="" loading="lazy" decoding="async" onerror="this.remove()">${p.ini}</span>`;
}
const IMGsrc = (k, fb) => (window.IMG && IMG[k]) || fb;
function figHTML(p, label, cls, style){
  return `<div class="figure ${cls||''}" style="${style||''}"><img class="fig-img" src="${IMGsrc('char-'+p.id, 'img/char-'+p.id+'.webp')}" alt="" decoding="async"><div class="shadow"></div><span class="fname">${label}</span></div>`;
}
const room = id => ROOMS.find(r=>r.id===id);
let toastTimer=null;
function toast(msg, ms=2600){ $toast.textContent=msg; $toast.classList.remove('hidden');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=> $toast.classList.add('hidden'), ms); }

/* ---------------- zvuk (WebAudio, žádný dabing) ---------------- */
const AU = { ctx:null, musicOn: localStorage.getItem('vk_music')!=='0', sfxOn: localStorage.getItem('vk_sfx')!=='0', nodes:[] };
function auInit(){ if(AU.ctx) return; try{ AU.ctx = new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} }
function beep(freq, dur=0.12, type='sine', vol=0.05){ if(!AU.ctx||!AU.sfxOn) return;
  const o=AU.ctx.createOscillator(), g=AU.ctx.createGain(); o.type=type; o.frequency.value=freq;
  g.gain.setValueAtTime(vol, AU.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, AU.ctx.currentTime+dur);
  o.connect(g).connect(AU.ctx.destination); o.start(); o.stop(AU.ctx.currentTime+dur); }
function sfx(kind){ if(!AU.ctx) return;
  if(kind==='click') beep(660,0.07,'triangle',0.04);
  if(kind==='good'){ beep(523,0.12,'sine',0.06); setTimeout(()=>beep(784,0.16,'sine',0.06),110); }
  if(kind==='bad'){ beep(196,0.22,'sawtooth',0.05); }
  if(kind==='find'){ beep(880,0.1,'sine',0.06); setTimeout(()=>beep(1174,0.18,'sine',0.06),90); }
  if(kind==='thunder'){ if(!AU.sfxOn) return; const c=AU.ctx, b=c.createBuffer(1,c.sampleRate*0.7,c.sampleRate),
    d=b.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*(1-i/d.length);
    const src=c.createBufferSource(); src.buffer=b; const g=c.createGain(); g.gain.value=0.12;
    const f=c.createBiquadFilter(); f.type='lowpass'; f.frequency.value=320;
    src.connect(f).connect(g).connect(c.destination); src.start(); } }
function musicStart(){ if(!AU.ctx||!AU.musicOn||AU.nodes.length) return;
  const c=AU.ctx, g=c.createGain(); g.gain.value=0.016; g.connect(c.destination);
  [110,164.8,220].forEach(fr=>{ const o=c.createOscillator(); o.type='triangle'; o.frequency.value=fr; o.connect(g); o.start(); AU.nodes.push(o); });
  AU.nodes.push(g); }
function musicStop(){ AU.nodes.forEach(n=>{ try{n.stop?n.stop():n.disconnect();}catch(e){} }); AU.nodes=[]; }

/* ---------------- stav hry ---------------- */
let S = null;
function newState(players, training){
  const variant = VARIANTS[Math.floor(Math.random()*VARIANTS.length)];
  return { players, training, variant, turn:0, view:'hub',
    found:{}, foundBy:{}, solved:{}, searched:{}, asked:{}, confront:{},
    links:[], assign:{}, notes:[], log:[], hintsUsed:{}, ninaUsed:{},
    twistShown:false, accusation:[], startedAt:Date.now(), phase:'intro' };
}
const cur = () => S.players[S.turn];
const foundCount = () => Object.keys(S.found).length;

/* ---------------- hlavní menu ---------------- */
function showMenu(){ S=null; musicStop();
  $app.innerHTML = `
  <div class="menu-hero">
    <div class="rain"></div>
    <div class="neon">KINO · PREMIÉRA · DNES</div>
    <div class="kicker">Krimi párty hra · 2–6 detektivů</div>
    <h1 class="logo">Vražda<br>v kině</h1>
    <p class="tagline">Producent je mrtvý. Šest podezřelých. Jeden vrah.<br>Každý něco skrývá. Pravdu musíš najít ty.</p>
    <div class="detective-walk"><img src="${IMGsrc('char-viktor','img/char-viktor.webp')}" alt="" decoding="async"></div>
  </div>
  <div class="menu-btns">
    <button class="btn gold" onclick="auInit();sfx('click');showSetup(false)">▶ &nbsp;Nová hra</button>
    <button class="btn" onclick="sfx('click');showOnline()">${ic('globe')} Online hra (více telefonů)</button>
    <button class="btn" onclick="sfx('click');showSetup(true)">${ic('target')} Trénink s roboty</button>
    <button class="btn ghost" onclick="sfx('click');showArchive()">${ic('archive')} Archiv případů</button>
    <button class="btn ghost" onclick="sfx('click');showDetectives()">${ic('detective')} Detektivové</button>
    <button class="btn ghost" onclick="sfx('click');showSettings()">${ic('gear')} Nastavení</button>
  </div>
  <p class="kbd-hint">Samostatná verze hry — běží celá v prohlížeči, bez instalace.<br>Hraje se na jednom zařízení: telefon si předáváte.</p>`;
  goTop();
}

function showDetectives(){
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Detektivové</h2>
  ${DETECTIVES.map(d=>`<div class="card"><div style="display:flex;gap:12px;align-items:center">
    ${avaHTML(d,'lg')}
    <div><h3 style="margin:0">${esc(d.name)}</h3><div class="muted">${esc(d.role)}</div></div></div>
    <p class="big" style="margin:8px 0 4px">${esc(d.desc)}</p>
    <div class="muted">${esc(d.strong)} · ${esc(d.weak)}</div>
    <div style="margin-top:6px"><span class="chip">✦ ${esc(d.ability)} — ${esc(d.abilityDesc)}</span></div></div>`).join('')}
  <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
  goTop();
}

function showArchive(){
  let arch=[]; try{ arch=JSON.parse(localStorage.getItem('vk_archive')||'[]'); }catch(e){}
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Archiv případů</h2>
  ${arch.length? arch.slice().reverse().map(a=>`<div class="card"><h3>${esc(a.variant)}</h3>
    <div class="muted">${esc(a.date)} · vrah: ${esc(a.murderer)} · vítěz: ${esc(a.winner)}</div>
    <div>${a.players.map(p=>`<span class="chip">${esc(p.name)} — ${p.points} b.</span>`).join('')}</div></div>`).join('')
    : '<div class="card center big">Zatím tu žádný vyřešený případ neleží.<br>První vražda teprve čeká na svou premiéru.</div>'}
  <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
  goTop();
}

function showSettings(){
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Nastavení</h2>
  <div class="card"><h3>Zvuk</h3>
    <label class="big" style="display:flex;justify-content:space-between;align-items:center;padding:10px 0">Napínavá hudba
      <input type="checkbox" style="width:30px;height:30px" ${AU.musicOn?'checked':''} onchange="AU.musicOn=this.checked;localStorage.setItem('vk_music',this.checked?'1':'0');if(!this.checked)musicStop();"></label>
    <label class="big" style="display:flex;justify-content:space-between;align-items:center;padding:10px 0">Zvukové efekty
      <input type="checkbox" style="width:30px;height:30px" ${AU.sfxOn?'checked':''} onchange="AU.sfxOn=this.checked;localStorage.setItem('vk_sfx',this.checked?'1':'0');"></label>
    <p class="muted">Hra je kompletně bez dabingu — dialogy probíhají jen v textových bublinách.</p></div>
  <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
}

function showOnline(){
  const cfg = window.ONLINE_BACKEND;
  if(cfg && window.VKOnline){ VKOnline.showLobby(); return; }
  if(cfg && !window.VKOnline){
    $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Online hra</h2>
    <div class="card"><h3>${ic('globe')} Online se nepodařilo načíst</h3>
    <p class="big">Konfigurace serveru je vyplněná, ale knihovny pro online hru se nenačetly — nejspíš právě vypadlo připojení k internetu. Zkontroluj připojení a zkus to znovu.</p></div>
    <button class="btn gold" onclick="showOnline()">↻ Zkusit znovu</button>
    <div style="height:10px"></div>
    <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
    return;
  }
  if(!cfg){
    $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Online hra</h2>
    <div class="card"><h3>${ic('globe')} Online server zatím není připojený</h3>
    <p class="big">Tahle samostatná verze hry běží bez cizího serveru — proto v ní online hra přes více telefonů zatím nejde zapnout. Nejde o chybu: online multiplayer potřebuje sdílenou databázi, kam se hráči připojí, a ta se musí jednou založit.</p>
    <p class="big"><b>Co je potřeba (jednorázově, zdarma):</b></p>
    <p class="big">1. Na <b>console.firebase.google.com</b> založit projekt (přihlášení Google účtem).<br>
    2. Zapnout v něm <b>Realtime Database</b>.<br>
    3. Vložit jeho veřejnou konfiguraci do souboru <b>config.js</b> této hry.</p>
    <p class="big">Pak se tahle obrazovka sama přepne do funkční online lobby. Do té doby hraje plná hra na jednom zařízení — telefon si prostě předáváte, stejně jako u filmového kvízu na společné obrazovce.</p></div>
    <button class="btn gold" onclick="showSetup(false)">▶ Hrát na jednom zařízení</button>
    <div style="height:10px"></div>
    <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
    return;
  }
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Online hra</h2>
  <div class="card big">Online backend je nakonfigurován, lobby se připravuje…</div>
  <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
}

/* ---------------- nastavení partie ---------------- */
let setupPlayers = [];
function showSetup(training){
  setupPlayers = training ? [{name:'Ty', detId:null}] : [{name:'', detId:null},{name:'', detId:null}];
  renderSetup(training);
}
function renderSetup(training){
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">${training?'Trénink':'Nová hra'}</h2>
  <div class="card"><p class="big" style="margin-top:0">${training
    ? 'Trénink hraješ sám (sama) proti případu. Nápovědy jsou zdarma a bez trestu — ideální na seznámení s hrou.'
    : 'Zadej 2–6 hráčů. Každý si vybere svého detektiva — žádný detektiv nemůže hrát dvakrát. Telefon si během hry předáváte.'}</p>
  ${setupPlayers.map((p,i)=>`
    <label class="lbl">Hráč ${i+1} — jméno</label>
    <input type="text" id="pn${i}" maxlength="16" placeholder="Jméno hráče" value="${esc(p.name)}" oninput="setupPlayers[${i}].name=this.value">
    <label class="lbl">Detektiv</label>
    <div>${DETECTIVES.map(d=>{ const taken = setupPlayers.some((q,j)=>j!==i&&q.detId===d.id);
      return `<button class="pick ${p.detId===d.id?'sel':''} ${taken?'taken':''}" onclick="setupPlayers[${i}].detId='${d.id}';renderSetup(${training})">
      ${avaHTML(d)}
      <span><span class="nm">${esc(d.name)}</span><br><span class="rl">${esc(d.role)} · ${esc(d.ability)}</span></span></button>`;}).join('')}</div>
  `).join('')}
  ${!training && setupPlayers.length<6 ? `<button class="btn ghost" onclick="setupPlayers.push({name:'',detId:null});renderSetup(false)">＋ Přidat hráče</button>`:''}
  ${!training && setupPlayers.length>2 ? `<button class="btn ghost" onclick="setupPlayers.pop();renderSetup(false)">－ Odebrat posledního hráče</button>`:''}
  </div>
  <button class="btn gold" onclick="startGame(${training})">${ic('clapper')} Zahájit vyšetřování</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
  goTop();
}
function startGame(training){
  const players=[];
  for(let i=0;i<setupPlayers.length;i++){
    const name=(setupPlayers[i].name||'').trim()||('Hráč '+(i+1));
    if(!setupPlayers[i].detId){ toast('Každý hráč si musí vybrat detektiva.'); sfx('bad'); return; }
    players.push({name, detId:setupPlayers[i].detId, points:0});
  }
  S = newState(players, training);
  S.log.push('Případ: '+S.variant.title+'. Vrah je jeden z šesti podezřelých.');
  auInit(); musicStart(); sfx('thunder');
  showIntro(0);
}

/* ---------------- úvodní sekvence ---------------- */
function introSteps(){
  const v=S.variant;
  return [
   {scene:'scene-story-premiere', who:'Kino Drahomíra · 19:40', text:'Premiéra nového filmu. Foyer svítí, prosecco teče a producent vítá hosty, jako by mu patřil svět. Možná si to myslí naposledy.'},
   {scene:'scene-sal', who:'Kinosál · 20:05', text:'Film začíná. Producent sedí v sedmé řadě a kontroluje každou reakci publika. Za ním, v promítací kabině, se točí cívky osudu.'},
   {scene:'scene-story-body', who:'Kabina · 21:14', text:'Film se zastavuje. Světla v celém kině na 40 vteřin zhasnou. Když se rozsvítí, producent leží v kabině mrtvý. '+v.introExtra},
   {scene:'scene-foyer', who:'Foyer · 21:30', text:'Policie uzavírá kino. Nikdo nesmí odejít. Šest lidí mělo důvod, příležitost — nebo obojí. Vaše vyšetřování začíná.'}];
}
function showIntro(step){
  const steps=introSteps();
  if(step>=steps.length){ showBriefing(); return; }
  const st=steps[step];
  $app.innerHTML = `
  <div class="stage"><div class="scene-bg ${st.scene}"></div><div class="props">${step===2?'🎞️ 📽️':'🎭 ✨'}</div>
    <div class="stage-caption"><b>${esc(st.who)}</b></div></div>
  <div class="bubble"><span class="who">Vypravěč</span>${esc(st.text)}</div>
  <button class="btn gold" onclick="sfx('click');showIntro(${step+1})">${step===steps.length-1?ic('search')+' Do briefingu':'Pokračovat ▶'}</button>
  <p class="kbd-hint">Scéna ${step+1} / ${steps.length}</p>`;
  goTop();
}
function showBriefing(){
  S.phase='investigate';
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Briefing vyšetřování</h2>
  <div class="card"><h3>${esc(S.variant.title)}</h3>
   <p class="big">Producent byl zavražděn během premiéry ve 21:14. Vrah je <b>jeden z šesti podezřelých</b> — a důkazy v 11 místnostech kina vedou k jedinému logickému řešení.</p>
   <p class="big">${ic('search')} Prohledávejte místnosti, plňte úkoly, vyslýchejte podezřelé a propojujte důkazy na nástěnce.<br>
   ${ic('scales')} Až budete připraveni, každý hráč tajně obviní pachatele, motiv a klíčový důkaz.<br>
   ${ic('users')} Body získáváte za důkazy, úkoly a správnou dedukci. Pomáhejte si — nástěnka i důkazy jsou společné.</p></div>
  <div class="card"><h3>Tým detektivů</h3>
   ${S.players.map(p=>{const d=det(p.detId);return `<div style="display:flex;gap:10px;align-items:center;margin:6px 0">
     ${avaHTML(d)}<div><b>${esc(p.name)}</b> jako ${esc(d.name)}<br><span class="muted">${esc(d.ability)} — ${esc(d.abilityDesc)}</span></div></div>`;}).join('')}
  </div>
  <button class="btn gold" onclick="sfx('click');${S.training?'showHub()':`passScreen(0,'showHub()')`}">${ic('search')} Začít pátrání</button>`;
  goTop();
}

/* ---------------- předání telefonu ---------------- */
function passScreen(playerIdx, nextFn){
  S.turn=playerIdx; const p=S.players[playerIdx]; const d=det(p.detId);
  $app.innerHTML = `<div class="modal" style="position:relative;background:none;padding:60px 10px">
   <div class="box center">
    <div class="bigicon">${ic('phone')}</div>
    <p class="big">Předej telefon hráči</p>
    <div class="passname">${esc(p.name)}</div>
    ${avaHTML(d,'lg')}
    <p class="muted">${esc(d.name)} · ${esc(d.role)}<br>Ostatní, nedívejte se!</p>
    <button class="btn gold" onclick="sfx('click');${nextFn}">Jsem ${esc(p.name)} — pokračovat</button>
   </div></div>`;
  goTop();
}
function endTurn(){
  sfx('click');
  if(S.training){ showHub(); return; }
  const next=(S.turn+1)%S.players.length;
  passScreen(next,'showHub()');
}

/* ---------------- spodní navigace ---------------- */
function navHTML(active){
  const tabs=[['hub','home','Hra'],['board','pin','Důkazy'],['suspects','masks','Podezřelí'],['items','case','Inventář'],['notebook','notebook','Zápisník']];
  return `<div class="bottomnav">${tabs.map(t=>`<button class="${active===t[0]?'on':''}" onclick="navGo('${t[0]}')"><span class="ic">${ic(t[1])}</span>${t[2]}</button>`).join('')}</div>`;
}
function navGo(v){ sfx('click'); S.view=v;
  if(v==='hub') showHub(); else if(v==='board') showBoard(); else if(v==='suspects') showSuspects();
  else if(v==='items') showItems(); else if(v==='notebook') showNotebook(); }
function topBar(){
  const p=cur(), d=det(p.detId);
  return `<div class="topbar">${avaHTML(d)}
   <div class="who"><b>${esc(p.name)}</b> <span class="muted">(${esc(d.name)})</span><br>
   <span class="muted">${ic('star')} ${p.points} bodů · ${ic('search')} důkazy ${foundCount()}/11</span></div></div>
   <div class="progress"><i style="width:${foundCount()/11*100}%"></i></div>`;
}

/* ---------------- vyšetřovací centrum ---------------- */
function showHub(){
  S.view='hub';
  const canAccuse = foundCount()>=5;
  $app.innerHTML = topBar() + `
  <div class="card"><h3>Vyšetřování — ${esc(S.variant.title)}</h3>
   <p class="big" style="margin:0">Na tahu: <b>${esc(cur().name)}</b>. Vyber místnost a prohledej ji, nebo vyslechni podezřelého. Každá místnost skrývá jeden důkaz — některé chrání úkol.</p></div>
  <div class="grid2">
   ${ROOMS.map(r=>{ const done=!!S.found['ev_'+r.id]; const solved=!r.task||!!S.solved[r.id];
     return `<button class="btn ${done?'ghost':''}" style="min-height:64px" onclick="enterRoom('${r.id}')"><img class="rthumb" src="${IMGsrc('room-'+r.id, 'img/room-'+r.id+'.webp')}" alt="" loading="lazy" decoding="async"><span>${ic(iconFor(r.icon))} ${esc(r.name)} ${done?ic('check'):(solved?'':ic('lock'))}</span></button>`;}).join('')}
  </div>
  <div style="height:10px"></div>
  <button class="btn" onclick="navGo('suspects')">${ic('masks')} Vyslechnout podezřelého</button>
  <div style="height:10px"></div>
  ${canAccuse?`<button class="btn gold" onclick="confirmAccuse()">${ic('scales')} Zahájit finální obvinění</button><div style="height:10px"></div>`:''}
  <button class="btn ghost" onclick="commanderHint()">${ic('compass')} Zeptat se velitele vyšetřování</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="endTurn()">${ic('check')} Ukončit tah ${S.training?'':'(předat telefon)'}</button>`
  + navHTML('hub');
  goTop();
}
function commanderHint(){
  const v=S.variant; const free = S.training || det(cur().detId).id==='tereza';
  const used=S.hintsUsed[cur().name]||0;
  if(!free && used>=3){ toast('Velitel už ti dal 3 nápovědy. Další by případ vyřešila sama.'); return; }
  S.hintsUsed[cur().name]=used+1;
  const missing=ROOMS.filter(r=>!S.found['ev_'+r.id]);
  const keyMissing=missing.find(r=>v.evidence[r.id] && v.evidence[r.id].key);
  let msg;
  if(foundCount()>=6 && !S.twistShown) msg='Velitel: „Zajistěte si zálohu kamer — něco se brzy ukáže."';
  else if(keyMissing) msg='Velitel: „Silná stopa čeká v místnosti: '+room(keyMissing.id).name+'. Zaměř se na ni."';
  else if(missing.length) msg='Velitel: „Ještě prohlédni: '+missing.map(r=>r.name).join(', ')+'."';
  else msg='Velitel: „Máte všechny důkazy. Spoj je na nástěnce a obviň."';
  if(det(cur().detId).id==='tereza') msg+=' (Novinářský nos: vrah se v kině pohybuje jako doma a jeho lež sedí na důkaz z místnosti '+ (keyMissing?room(keyMissing.id).name:'kabiny') +'.)';
  toast(msg, 5200); S.log.push('Nápověda veliteli pro '+cur().name+'.');
}

/* ---------------- místnost ---------------- */
let curRoom=null, roomMsg=null;
function enterRoom(rid){ curRoom=rid; roomMsg=null; renderRoom(); }
function renderRoom(keepScroll){
  const keepY = keepScroll ? $app.scrollTop : 0;
  const r=room(curRoom); const v=S.variant;
  const evId='ev_'+r.id; const hasEv=!!v.evidence[r.id]; const evDone=!!S.found[evId];
  const taskLocked = r.task && !S.solved[r.id] && hasEv && !evDone;
  const figPos = 18 + (Object.keys(S.searched).filter(k=>k.startsWith(r.id)).length*14)%60;
  $app.innerHTML = topBar() + `
  <h2 style="color:var(--gold2);margin:6px 0">${ic(iconFor(r.icon))} ${esc(r.name)}</h2>
  <div class="stage"><div class="scene-bg ${r.scene}"></div><div class="props">${r.props}</div>
    ${figHTML(det(cur().detId), esc(cur().name), 'walk big', 'left:'+figPos+'%')}
    ${r.hotspots.map((h,i)=>{ const key=r.id+':'+i; const done=!!S.searched[key];
      return `<button class="hotspot ${done?'done':''}" style="left:${h.x}%;top:${h.y}%" onclick="searchSpot('${r.id}',${i})">${done?ic('check'):ic(iconFor(h.icon))}</button>`;}).join('')}
    ${hasEv && !evDone ? `<button class="hotspot" style="left:50%;top:58%;border-color:var(--gold)" onclick="evidenceSpot('${r.id}')">${ic('search')}</button>`:''}
    ${evDone ? `<div class="stage-caption">${ic('check')} Důkaz zde je zajištěný: <b>${esc(v.evidence[r.id].name)}</b></div>`
             : `<div class="stage-caption">${esc(r.desc)} Klepni na místa a prohledej je.${taskLocked?' Důkaz chrání úkol — vyřeš ho tlačítkem dole.':''}</div>`}
  </div>
  ${roomMsg?`<div class="bubble"><span class="who">Poznámka detektiva</span>${esc(roomMsg)}</div>`:''}
  ${taskLocked?`<button class="btn gold" onclick="startTask('${r.id}')">${ic('puzzle')} Úkol: ${esc(r.task.title)}</button><div style="height:10px"></div>`:''}
  ${r.task && S.solved[r.id]?`<p class="center muted">${ic('check')} Úkol této místnosti je splněný.</p>`:''}
  <button class="btn ghost" onclick="secretSpot('${r.id}')">${ic('secret')} Tajemství místnosti</button>
  <div style="height:10px"></div>
  <button class="btn" onclick="showHub()">← Zpět na mapu kina</button>`
  + navHTML('hub');
  if(keepScroll) $app.scrollTop = keepY; else goTop();
}
function searchSpot(rid,i){
  const key=rid+':'+i; const r=room(rid);
  if(S.searched[key]){ roomMsg='Tady už jsi hledal(a). Nic nového.'; renderRoom(true); return; }
  S.searched[key]=1; sfx('click');
  roomMsg=r.hotspots[i].text; S.log.push(cur().name+' prohledal(a) '+r.name+'.');
  renderRoom(true);
}
function secretSpot(rid){
  const r=room(rid);
  if(det(cur().detId).id==='viktor' || S.searched[rid+':secret']){ sfx('find'); roomMsg='TAJEMSTVÍ MÍSTNOSTI: '+r.secret; }
  else { S.searched[rid+':secret']=1; sfx('find'); roomMsg='TAJEMSTVÍ MÍSTNOSTI: '+r.secret; S.log.push('Odhaleno tajemství místnosti '+r.name+'.'); }
  renderRoom(true);
}
function evidenceSpot(rid){
  const r=room(rid); const v=S.variant;
  if(r.task && !S.solved[rid]){ toast('Důkaz je na dosah, ale chrání ho úkol: '+r.task.title); sfx('bad'); startTask(rid); return; }
  collectEvidence(rid);
}
function collectEvidence(rid){
  const v=S.variant; const ev=v.evidence[rid]; if(!ev||S.found['ev_'+rid]) return;
  S.found['ev_'+rid]=ev; S.foundBy['ev_'+rid]=S.turn;
  let pts=40; if(det(cur().detId).id==='sara') pts+=30;
  cur().points+=pts; sfx('find');
  S.log.push(cur().name+' zajistil(a) důkaz: '+ev.name+' ('+room(rid).name+').');
  roomMsg='DŮKAZ ZAJIŠTĚN: '+ev.name+' — '+ev.desc+' (+'+pts+' bodů)';
  renderRoom(true);
  if(foundCount()===6 && !S.twistShown){ S.twistShown=true; setTimeout(showTwist, 900); }
  if(foundCount()===11){ setTimeout(()=>toast('Máte všechny důkazy! Můžete zahájit finální obvinění.',4200), 400); }
}
function showTwist(){
  const t=S.variant.twist;
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">${ic('film')} ${esc(t.title)}</h2>
  ${t.lines.map(l=>`<div class="bubble"><span class="who">Záznam</span>${esc(l)}</div>`).join('')}
  <div class="card"><p class="big" style="margin:0">${ic('compass')} ${esc(t.hint)}</p></div>
  <button class="btn gold" onclick="sfx('thunder');renderRoom()">Pokračovat v pátrání ▶</button>`;
  sfx('thunder'); goTop();
}

/* ---------------- úkoly / minihry ---------------- */
let T=null;
function startTask(rid){
  const r=room(rid); const t=r.task;
  T={rid, type:t.type, msg:'', mistakes:0};
  if(t.type==='order'||t.type==='tiles'){ T.progress=0; }
  if(t.type==='pairs'){ T.selL=null; T.selR=null; T.done={}; }
  if(t.type==='diffs'){ T.found={}; }
  if(t.type==='memory'){ T.seq=[]; for(let i=0;i<t.len;i++) T.seq.push(Math.floor(Math.random()*4)); T.showIdx=-1; T.input=[]; T.phase='show'; }
  if(t.type==='grid'){ T.open={}; }
  if(t.type==='cipher'){ T.guess=0; }
  if(t.type==='switches'){ T.state=[0,0,0,0,0]; }
  renderTask();
  if(t.type==='memory') playSequence();
}
function taskDone(){
  const rid=T.rid; S.solved[rid]=1;
  let pts=60; if(det(cur().detId).id==='filip') pts+=30;
  cur().points+=pts; sfx('good'); T=null;
  S.log.push(cur().name+' splnil(a) úkol v místnosti '+room(rid).name+'.');
  roomMsg='Úkol splněn (+'+pts+' bodů)! Teď můžeš zajistit důkaz — klepni na lupu ve scéně.';
  renderRoom();
}
function taskShell(inner){
  const r=room(T.rid); const t=r.task;
  $app.innerHTML = topBar() + `<h2 style="color:var(--gold2)">${ic('puzzle')} ${esc(t.title)}</h2>
  <div class="card"><p class="big" style="margin:0">${esc(t.intro)}</p></div>
  ${T.msg?`<div class="bubble"><span class="who">Detektiv</span>${esc(T.msg)}</div>`:''}
  <div class="mgw mgw-${T.type}">${inner}</div>
  <button class="btn ghost" onclick="T=null;renderRoom()">← Zpět do místnosti</button>` + navHTML('hub');
  goTop();
}
function renderTask(){
  const t=room(T.rid).task;
  if(T.type==='diffs'){
    const bItems=t.a.map((x,i)=> t.diffs.includes(i)? t.bAlt[i] : x);
    taskShell(`<div class="diffwrap"><div class="diffbox"><b>Seznam u vstupu</b><br>${t.a.map(x=>esc(x)).join('<br>')}</div>
    <div class="diffbox"><b>Seznam z kanceláře — klepni na rozdíly</b><br>
    ${bItems.map((x,i)=>`<span class="d ${T.found[i]?'found':''}" onclick="diffTap(${i})">${esc(x)}</span>`).join('<br>')}</div></div>
    <p class="center big">Nalezeno: ${Object.keys(T.found).length} / ${t.diffs.length}</p>`);
  }
  if(T.type==='lock'){
    taskShell(`<div class="wheel"><input type="text" id="lockcode" inputmode="numeric" maxlength="3" placeholder="•••" style="text-align:center;font-size:30px;max-width:170px"></div>
    <button class="btn gold" onclick="lockCheck()">${ic('unlock')} Odemknout</button>`);
  }
  if(T.type==='pairs'){
    taskShell(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div class="paircol">
      ${t.pairs.map((p,i)=>`<button class="pairbtn ${T.done['L'+i]?'done':''} ${T.selL===i?'sel':''}" onclick="pairTap('L',${i})">${esc(p[0])}</button>`).join('')}</div>
     <div class="paircol">
      ${t.shuffle.map((x,i)=>{ const li=t.pairs.findIndex(p=>p[1]===x);
        return `<button class="pairbtn ${T.done['R'+li]?'done':''} ${T.selR===li?'sel':''}" onclick="pairTap('R',${li})">${esc(x)}</button>`;}).join('')}</div></div>
     <p class="center big">Propojeno: ${Object.keys(T.done).filter(k=>k[0]==='L').length} / ${t.pairs.length}</p>`);
  }
  if(T.type==='order'){
    if(!T.display) T.display=t.items.map((x,i)=>i).sort(()=>Math.random()-0.5);
    taskShell(`${T.display.map(i=>`<button class="btn ${T.progress>i?'ghost':''}" style="margin:6px 0" ${T.progress>i?'disabled':''} onclick="orderTap(${i})">${T.progress>i?ic('check')+' ':''}${esc(t.items[i])}</button>`).join('')}
    <p class="center big">Správně zařazeno: ${T.progress} / ${t.items.length}</p>`);
  }
  if(T.type==='memory'){
    const pads=[['film','#7e2233'],['projector','#31517d'],['popcorn','#d9a441'],['ticket','#5d7d31']];
    taskShell(`<div class="pads">${pads.map((p,i)=>`<button class="pad" id="pad${i}" style="background:${p[1]}" onclick="padTap(${i})">${ic(p[0])}</button>`).join('')}</div>
    <p class="center big">${T.phase==='show'?'Sleduj pořadí…':'Teď ty: ' + T.input.length + ' / ' + T.seq.length}</p>
    ${T.phase==='input'?'<button class="btn ghost" onclick="playSequence()">'+ic('refresh')+' Zobrazit sekvenci znovu</button>':''}`);
  }
  if(T.type==='grid'){
    taskShell(`<div class="mg-grid">${Array.from({length:t.cells},(_,i)=>`<button class="mg-cell ${T.open[i]?'open':''} ${i===t.target&&T.open[i]?'hit':''}" onclick="gridTap(${i})">${T.open[i]?(i===t.target?ic('receipt'):ic('x')):ic('cabinet')}</button>`).join('')}</div>
    <p class="center big">Otevřeno skříněk: ${Object.keys(T.open).length}</p>`);
  }
  if(T.type==='cipher'){
    const enc=caesar(t.plain,t.shift); const dec=caesar(enc,-T.guess);
    taskShell(`<div class="card center"><div class="muted">Zašifrovaný text</div><div style="font-size:32px;letter-spacing:6px"><b>${enc}</b></div>
     <div class="muted" style="margin-top:10px">Tvůj pokus o rozluštění</div><div style="font-size:32px;letter-spacing:6px;color:var(--gold2)"><b>${dec}</b></div></div>
    <div class="wheel"><button onclick="cipherMove(-1)">−</button><div class="num">${T.guess}</div><button onclick="cipherMove(1)">＋</button></div>
    <p class="center muted">Posun Caesarovy šifry</p>
    ${dec===t.plain?'<button class="btn gold" onclick="taskDone()">'+ic('check')+' Slovo dává smysl — pokračovat</button>':''}`);
  }
  if(T.type==='tiles'){
    taskShell(`<div class="tiles">${t.order.map((n,i)=>`<button class="tile" style="background:${['#7e2233','#31517d','#5d7d31','#d9a441','#6d3a7d','#3f6d6a'][n-1]}" onclick="tileTap(${n})">${T.progress>=n?ic('check'):n}</button>`).join('')}</div>
    <p class="center big">Složeno dílků: ${T.progress} / 6</p>`);
  }
  if(T.type==='switches'){
    taskShell(`<div class="switchrow">${T.state.map((s,i)=>`<button class="sw ${s?'on':''}" onclick="T.state[${i}]=T.state[${i}]?0:1;renderTask()">${s?'ZAP':'VYP'}<br>${ic('bolt')}</button>`).join('')}</div>
    <button class="btn gold" onclick="switchCheck()">${ic('check')} Potvrdit nastavení</button>`);
  }
  if(T.type==='contradiction'){
    taskShell(`${t.options.map((o,i)=>`<button class="btn ${T.sel===i?'gold':'ghost'}" style="margin:6px 0" onclick="T.sel=${i};renderTask()">${esc(o)}</button>`).join('')}
    <button class="btn gold" onclick="contraCheck()" ${T.sel==null?'disabled':''}>${ic('check')} Označit lež</button>`);
  }
}
const ALPHA='AÁBCČDĎEÉĚFGHIÍJKLMNŇOÓPQRŘSŠTŤUÚŮVXYÝZŽ';
function caesar(txt,shift){ const L=ALPHA.length; return txt.replace(/[A-ZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ]/gi, ch=>{ const up=ch.toUpperCase(); const i=ALPHA.indexOf(up); if(i<0) return ch; const r=ALPHA[((i+shift)%L+L)%L]; return ch===up?r:r.toLowerCase(); }); }
function diffTap(i){ const t=room(T.rid).task;
  if(t.diffs.includes(i)){ if(!T.found[i]){ T.found[i]=1; sfx('good'); T.msg='Ano — tohle nesedí!'; } }
  else { T.mistakes++; sfx('bad'); T.msg='Tohle je v obou seznamech stejné. Hledej dál.'; }
  if(Object.keys(T.found).length===t.diffs.length){ T.msg='Všechny rozdíly nalezeny!'; renderTask(); setTimeout(taskDone,700); return; }
  renderTask(); }
function lockCheck(){ const t=room(T.rid).task; const val=(document.getElementById('lockcode').value||'').trim();
  if(val===t.code){ T.msg=t.ok; renderTask(); setTimeout(taskDone,600); } else { sfx('bad'); T.msg='Zámek zarachotil, ale neotevřel se. Zkus nápovědu v zadání spočítat znovu.'; renderTask(); } }
function pairTap(side,i){ const t=room(T.rid).task;
  if(side==='L') T.selL=i; else T.selR=i; sfx('click');
  if(T.selL!=null&&T.selR!=null){ if(T.selL===T.selR){ T.done['L'+T.selL]=1; T.done['R'+T.selR]=1; sfx('good'); T.msg='Správná dvojice!'; }
    else { sfx('bad'); T.msg='Tohle k sobě nepatří. Barman kroutí hlavou.'; } T.selL=null; T.selR=null; }
  if(Object.keys(T.done).filter(k=>k[0]==='L').length===t.pairs.length){ renderTask(); setTimeout(taskDone,700); return; }
  renderTask(); }
function orderTap(i){ const t=room(T.rid).task;
  if(i===T.progress){ T.progress++; sfx('good'); T.msg='Správně.'; } else { sfx('bad'); T.progress=0; T.msg='Špatné pořadí — časová osa se rozsypala. Začni znovu.'; }
  if(T.progress===t.items.length){ renderTask(); setTimeout(taskDone,700); return; } renderTask(); }
function tileTap(n){ if(n===T.progress+1){ T.progress++; sfx('good'); T.msg='Dílek zapadl.'; } else { sfx('bad'); T.progress=0; T.msg='Tenhle dílek teď nepatří na řadu. Fotografie se rozsypala.'; }
  if(T.progress===6){ renderTask(); setTimeout(taskDone,700); return; } renderTask(); }
function gridTap(i){ const t=room(T.rid).task; if(T.open[i]) return; T.open[i]=1;
  if(i===t.target){ sfx('find'); T.msg='Tady je! Skříňka skrývala víc, než měla.'; renderTask(); setTimeout(taskDone,800); return; }
  sfx('click'); T.msg=t.funny[Object.keys(T.open).length % t.funny.length]; renderTask(); }
function cipherMove(d){ T.guess=(T.guess+d+ALPHA.length)%ALPHA.length; sfx('click'); renderTask(); }
function switchCheck(){ const t=room(T.rid).task;
  if(JSON.stringify(T.state)===JSON.stringify(t.target)){ T.msg='Rozvodna souhlasí se schématem.'; renderTask(); setTimeout(taskDone,600); }
  else { sfx('bad'); T.msg='Někde je přepínač špatně. Schéma: ZAP – VYP – ZAP – ZAP – VYP.'; renderTask(); } }
function contraCheck(){ const t=room(T.rid).task;
  if(T.sel===t.correct){ T.msg='Přesně tak — tahle výpověď lže.'; renderTask(); setTimeout(taskDone,600); }
  else { sfx('bad'); T.msg='Tahle výpověď důkazu neodporuje. Zkus jinou.'; renderTask(); } }
function playSequence(){ if(!T) return; T.phase='show'; T.input=[]; renderTask();
  let i=0; const pads=[0,1,2,3];
  const iv=setInterval(()=>{ if(!T){clearInterval(iv);return;}
    document.querySelectorAll('.pad').forEach(p=>p.classList.remove('lit'));
    if(i>=T.seq.length){ clearInterval(iv); T.phase='input'; renderTask(); return; }
    const el=document.getElementById('pad'+T.seq[i]); if(el){ el.classList.add('lit'); beep(300+T.seq[i]*120,0.18,'square',0.05); }
    i++; }, 620); }
function padTap(i){ if(!T||T.phase!=='input') return; const el=document.getElementById('pad'+i);
  if(el){ el.classList.add('lit'); setTimeout(()=>el.classList.remove('lit'),220); }
  beep(300+i*120,0.15,'square',0.05); T.input.push(i);
  const k=T.input.length-1;
  if(T.input[k]!==T.seq[k]){ sfx('bad'); T.msg='Špatná kontrolka. Promítačka ti sekvenci ukáže znovu.'; T.input=[]; renderTask(); setTimeout(playSequence,800); return; }
  if(T.input.length===T.seq.length){ T.msg='Sekvence sedí na jedničku!'; renderTask(); setTimeout(taskDone,600); return; }
  renderTask(); }

/* ---------------- výslechy ---------------- */
let curSuspect=null;
function showSuspects(){
  S.view='suspects';
  $app.innerHTML = topBar() + `<h2 style="color:var(--gold2)">${ic('masks')} Podezřelí</h2>
  <p class="big">Každý má motiv, alibi i tajemství. Vyslechni je všechny — vrahova výpověď obsahuje lež, kterou vyvrací klíčový důkaz.</p>
  ${SUSPECTS.map(sp=>{ const asked=(S.asked[sp.id]||[]).length; const conf=!!S.confront[sp.id];
    return `<button class="pick" onclick="openSuspect('${sp.id}')">
     ${avaHTML(sp)}
     <span><span class="nm">${esc(sp.name)}</span><br><span class="rl">${esc(sp.role)}</span><br>
     <span class="muted">Otázky: ${asked}/3 ${conf?'· konfrontován(a) '+ic('check'): ''}</span></span></button>`;}).join('')}
  <button class="btn ghost" onclick="endTurn()">${ic('check')} Ukončit tah ${S.training?'':'(předat telefon)'}</button>`
  + navHTML('suspects');
  goTop();
}
function openSuspect(sid){ curSuspect=sid; renderSuspect(); }
function renderSuspect(){
  const sp=sus(curSuspect); const qs=S.variant.interrogations[sp.id]||[];
  const asked=S.asked[sp.id]||[]; const d=det(cur().detId);
  const hasKey = !!S.found[S.variant.keyEvidence];
  $app.innerHTML = topBar() + `
  <div class="stage" style="min-height:230px"><div class="scene-bg ${S.confront[sp.id]?'scene-story-confront':'scene-foyer'}"></div>
    ${figHTML(sp, esc(sp.name), '', 'left:50%')}
    <div class="stage-caption">${esc(sp.desc)}</div></div>
  <div id="dialog">
   ${asked.map(qi=>`<div class="bubble me"><span class="who">${esc(cur().name)} (${esc(d.name)})</span>${esc(qs[qi].q)}</div>
     <div class="bubble"><span class="who">${esc(sp.name)}</span>${esc(qs[qi].a)}</div>`).join('')}
  </div>
  ${qs.map((q,qi)=> asked.includes(qi)?'':`<button class="btn" style="margin:6px 0" onclick="askQ(${qi})">${ic('chat')} ${esc(q.q)}</button>`).join('')}
  ${asked.length>=3 && !S.confront[sp.id] && hasKey ? `<button class="btn gold" onclick="confront('${sp.id}')">${ic('scales')} Konfrontovat s klíčovým důkazem</button>`:''}
  ${asked.length>=3 && !hasKey ? `<p class="center muted">Konfrontace se odemkne, až zajistíte klíčový důkaz případu.</p>`:''}
  ${d.id==='nina' && (S.ninaUsed[cur().name]||0)<2 ? `<button class="btn ghost" onclick="ninaCheck('${sp.id}')">${ic('eye')} Detektor lži (zbývá ${2-(S.ninaUsed[cur().name]||0)}×)</button>`:''}
  ${S.confront[sp.id]?`<div class="bubble"><span class="who">Konfrontace</span>${esc(S.variant.confront[sp.id])}</div>`:''}
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="showSuspects()">← Zpět na podezřelé</button>`
  + navHTML('suspects');
  $app.scrollTop = $app.scrollHeight;
}
function askQ(qi){
  if(!S.asked[curSuspect]) S.asked[curSuspect]=[];
  S.asked[curSuspect].push(qi); sfx('click');
  if(S.asked[curSuspect].length===3){ cur().points+=20; toast('Výslech dokončen (+20 bodů).'); }
  S.log.push(cur().name+' vyslechl(a): '+sus(curSuspect).name+'.');
  renderSuspect();
}
function ninaCheck(sid){
  S.ninaUsed[cur().name]=(S.ninaUsed[cur().name]||0)+1; sfx('find');
  if(sid===S.variant.murderer) toast('Nina tiše: „Tenhle člověk lže. Jedna z jeho výpovědí nesedí — najdi důkaz, který ji vyvrátí."', 4600);
  else toast('Nina tiše: „Výpovědi téhle osoby sedí. Strach ano, lež ne."', 4200);
  renderSuspect();
}
function confront(sid){
  S.confront[sid]=1; sfx('thunder');
  if(sid===S.variant.murderer){ cur().points+=100; toast('Průlom! Konfrontace vraha (+100 bodů).'); S.log.push('Vrah byl konfrontován s klíčovým důkazem!'); }
  else S.log.push(cur().name+' konfrontoval(a): '+sus(sid).name+' — bez průlomu.');
  renderSuspect();
}

/* ---------------- inventář ---------------- */
function showItems(){
  S.view='items'; const list=Object.keys(S.found);
  $app.innerHTML = topBar() + `<h2 style="color:var(--gold2)">${ic('case')} Inventář — zajištěné důkazy</h2>
  ${list.length? list.map(id=>{ const ev=S.found[id]; const rid=id.replace('ev_','');
    return `<div class="card"><h3>${ic(iconFor(ev.icon))} ${esc(ev.name)} ${ev.key?'<span class="chip">klíčová stopa</span>':''}</h3>
    <p class="big" style="margin:0">${esc(ev.desc)}</p><div class="muted">Místo nálezu: ${esc(room(rid).name)} · zajistil(a) ${esc(S.players[S.foundBy[id]].name)}</div></div>`;}).join('')
   : '<div class="card big center">Zatím prázdno. Důkazy čekají v místnostech kina.</div>'}
  <button class="btn ghost" onclick="showHub()">← Zpět do vyšetřování</button>` + navHTML('items');
  goTop();
}

/* ---------------- důkazní nástěnka 2.0 ---------------- */
const SLOTS=[[2,3],[35,3],[68,3],[2,36],[35,36],[68,36],[2,69],[35,69],[68,69],[18,52],[52,52]];
let boardSel=null;
function showBoard(){
  S.view='board'; const ids=Object.keys(S.found);
  const pos={}; ids.forEach((id,i)=> pos[id]=SLOTS[i%SLOTS.length]);
  const lines=S.links.map(l=>{ const a=pos[l.a], b=pos[l.b]; if(!a||!b) return '';
    return `<line x1="${a[0]+15}" y1="${a[1]+9}" x2="${b[0]+15}" y2="${b[1]+9}" stroke="#c21740" stroke-width="0.8"/>`; }).join('');
  $app.innerHTML = topBar() + `<h2 style="color:var(--gold2)">${ic('pin')} Důkazní nástěnka</h2>
  <p class="big">Klepni na dvě karty důkazů a propoj je červeným provázkem. V detailu karty můžeš důkaz přiřadit podezřelému a označit rozpory. Nástěnka je společná pro celý tým.</p>
  ${ids.length? `<div class="board"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
    ${ids.map((id,i)=>{ const ev=S.found[id]; const p=pos[id];
      return `<div class="bcard ${boardSel===id?'sel':''}" style="left:${p[0]}%;top:${p[1]}%" onclick="boardTap('${id}')"><span class="pin"></span><b>${ic(iconFor(ev.icon))} ${esc(ev.name)}</b>${esc(ev.desc.slice(0,60))}…${S.assign[id]?`<span class="tag">${esc(sus(S.assign[id]).name)}</span>`:''}</div>`;}).join('')}
   </div>` : '<div class="card big center">Nástěnka je prázdná. Nejdřív zajisti nějaký důkaz.</div>'}
  <div id="boardDetail">${boardSel?boardDetailHTML(boardSel):''}</div>
  <div class="card"><h3>Časová osa večera</h3>
   <p class="big" style="margin:0">19:40 příchod hostů · 20:05 začátek filmu · 21:02 poslední hovor producenta · <b>21:14 výpadek světel a vražda</b> · 21:20 nález těla · 21:30 příjezd policie</p></div>
  <button class="btn ghost" onclick="showHub()">← Zpět do vyšetřování</button>` + navHTML('board');
  goTop();
}
function boardTap(id){
  if(boardSel && boardSel!==id){
    const ex=S.links.findIndex(l=>(l.a===boardSel&&l.b===id)||(l.a===id&&l.b===boardSel));
    if(ex>=0) S.links.splice(ex,1); else { S.links.push({a:boardSel,b:id}); sfx('find'); }
    boardSel=null; showBoard(); return;
  }
  boardSel = boardSel===id? null:id; showBoard();
}
function boardDetailHTML(id){
  const ev=S.found[id];
  return `<div class="card"><h3>${ic(iconFor(ev.icon))} ${esc(ev.name)}</h3><p class="big">${esc(ev.desc)}</p>
  <label class="lbl">Přiřadit podezřelému</label>
  <select onchange="S.assign['${id}']=this.value||undefined;showBoard()">
    <option value="">— nepřiřazeno —</option>
    ${SUSPECTS.map(sp=>`<option value="${sp.id}" ${S.assign[id]===sp.id?'selected':''}>${esc(sp.name)}</option>`).join('')}
  </select>
  <div style="height:8px"></div>
  <button class="btn small ghost" onclick="boardSel=null;showBoard()">Zavřít detail</button></div>`;
}

/* ---------------- zápisník ---------------- */
function showNotebook(){
  S.view='notebook';
  $app.innerHTML = topBar() + `<h2 style="color:var(--gold2)">${ic('notebook')} Zápisník</h2>
  <div class="card"><h3>Průběh vyšetřování</h3>
   ${S.log.length? S.log.slice().reverse().map(l=>`<p class="big" style="margin:4px 0">• ${esc(l)}</p>`).join('') : '<p class="muted">Zatím žádné záznamy.</p>'}
  </div>
  <div class="card"><h3>Tvoje teorie</h3>
   <input type="text" id="theory" maxlength="120" placeholder="Např.: Vrah znal rozvodnu…" value="${esc(S.notes[S.turn]||'')}">
   <div style="height:8px"></div>
   <button class="btn small" onclick="S.notes[S.turn]=document.getElementById('theory').value;sfx('good');toast('Teorie uložena do zápisníku.')">${ic('save')} Uložit teorii</button>
   <div style="height:8px"></div>
   <button class="btn small ghost" onclick="commanderHint()">${ic('compass')} Nápověda velitele vyšetřování</button></div>
  <button class="btn ghost" onclick="showHub()">← Zpět do vyšetřování</button>` + navHTML('notebook');
  goTop();
}

/* ---------------- finální obvinění ---------------- */
function confirmAccuse(){
  $app.innerHTML = topBar() + `<div class="card center"><h3>${ic('scales')} Finální obvinění</h3>
  <p class="big">Vyšetřování se uzavře. Každý hráč teď <b>tajně</b> zvolí pachatele, motiv a klíčový důkaz. Telefon si budete předávat — ostatní se nedívají. Zajištěných důkazů: ${foundCount()}/11.</p></div>
  <button class="btn gold" onclick="accuseStart()">${ic('scales')} Ano, jdeme na obvinění</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="showHub()">← Ještě ne, pokračovat v pátrání</button>` + navHTML('hub');
}
function accuseStart(){ S.accusation=[]; accusePass(0); }
function accusePass(i){
  if(i>=S.players.length){ showReveal(); return; }
  if(S.training){ accuseForm(i); return; }
  passScreen(i, `accuseForm(${i})`);
}
let accSel={culprit:null,motive:null,evidence:null};
function accuseForm(i){
  S.turn=i; accSel={culprit:null,motive:null,evidence:null}; renderAccuseForm(i);
}
function renderAccuseForm(i){
  const p=S.players[i]; const v=S.variant;
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">${ic('scales')} Tajné obvinění</h2>
  <p class="center big">${esc(p.name)}, teď rozhoduješ sám (sama) za sebe.<br><span class="muted">Ostatní hráči se nedívají!</span></p>
  <label class="lbl">Kdo je vrah?</label>
  ${SUSPECTS.map(sp=>`<button class="pick ${accSel.culprit===sp.id?'sel':''}" onclick="accSel.culprit='${sp.id}';renderAccuseForm(${i})">
    ${avaHTML(sp)}<span><span class="nm">${esc(sp.name)}</span><br><span class="rl">${esc(sp.role)}</span></span></button>`).join('')}
  <label class="lbl">Jaký byl motiv?</label>
  ${v.motives.map(m=>`<button class="pick ${accSel.motive===m.id?'sel':''}" onclick="accSel.motive='${m.id}';renderAccuseForm(${i})"><span class="big">${esc(m.text)}</span></button>`).join('')}
  <label class="lbl">Který důkaz je klíčový?</label>
  ${Object.keys(S.found).map(id=>{ const ev=S.found[id];
    return `<button class="pick ${accSel.evidence===id?'sel':''}" onclick="accSel.evidence='${id}';renderAccuseForm(${i})"><span class="big">${ic(iconFor(ev.icon))} ${esc(ev.name)}</span></button>`;}).join('')}
  <div style="height:12px"></div>
  <button class="btn gold" ${accSel.culprit&&accSel.motive&&accSel.evidence?'':'disabled'} onclick="accuseSubmit(${i})">${ic('lock')} Uzamknout obvinění</button>`;
  goTop();
}
function accuseSubmit(i){
  S.accusation[i]={...accSel}; sfx('click'); accusePass(i+1);
}

/* ---------------- odhalení ---------------- */
function showReveal(){
  const v=S.variant; const murderer=sus(v.murderer);
  const results=S.players.map((p,i)=>{ const a=S.accusation[i]||{}; let bonus=0; const rows=[];
    if(a.culprit===v.murderer){ let b=300; if(p.detId==='adam') b+=150; bonus+=b; rows.push(['Pachatel',true,b]); } else rows.push(['Pachatel',false,0]);
    if(a.motive===v.motiveId){ bonus+=150; rows.push(['Motiv',true,150]); } else rows.push(['Motiv',false,0]);
    if(a.evidence===v.keyEvidence){ bonus+=150; rows.push(['Klíčový důkaz',true,150]); } else rows.push(['Klíčový důkaz',false,0]);
    return {p, bonus, rows, total:p.points+bonus};
  });
  const ranked=results.slice().sort((a,b)=>b.total-a.total);
  const foundCounts={}; Object.values(S.foundBy).forEach(pi=> foundCounts[pi]=(foundCounts[pi]||0)+1);
  const teamIdx=Object.keys(foundCounts).sort((a,b)=>foundCounts[b]-foundCounts[a])[0];
  try{ const arch=JSON.parse(localStorage.getItem('vk_archive')||'[]');
    arch.push({date:new Date().toLocaleDateString('cs-CZ'), variant:v.title, murderer:murderer.name,
      winner:ranked[0].p.name, players:ranked.map(r=>({name:r.p.name, points:r.total}))});
    localStorage.setItem('vk_archive', JSON.stringify(arch.slice(-30))); }catch(e){}
  musicStop(); sfx('thunder');
  $app.innerHTML = `
  <div class="stage" style="min-height:250px"><div class="scene-bg scene-story-reveal"></div>
    ${figHTML(murderer, esc(murderer.name), '', 'left:50%')}
    <div class="stage-caption">${ic('bell')} <b>Odhalení:</b> vrahem je ${esc(murderer.name)}, ${esc(murderer.role)}!</div></div>
  <div class="bubble"><span class="who">Velitel vyšetřování</span>${esc(v.explanation)}</div>
  <div class="card"><h3>${ic('trophy')} Konečné pořadí</h3>
  <table class="rank"><tr><th>#</th><th>Detektiv</th><th>Body</th></tr>
  ${ranked.map((r,i)=>`<tr><td>${i+1}.</td><td><b>${esc(r.p.name)}</b><br><span class="muted">${esc(det(r.p.detId).name)} · pátrání ${r.p.points} + dedukce ${r.bonus}</span></td><td><b>${r.total}</b></td></tr>`).join('')}
  </table>
  ${teamIdx!=null?`<p class="big" style="margin:8px 0 0">${ic('users')} Týmový hráč případu: <b>${esc(S.players[teamIdx].name)}</b> (${foundCounts[teamIdx]} zajištěných důkazů)</p>`:''}
  </div>
  ${results.map(r=>`<div class="card"><h3>${esc(r.p.name)} — dedukce</h3>
    ${r.rows.map(row=>`<p class="big" style="margin:3px 0">${row[1]?ic('check'):ic('x')} ${row[0]} ${row[1]?' +'+row[2]+' b.':''}</p>`).join('')}</div>`).join('')}
  <p class="center stars">✦ ✦ ✦</p>
  <button class="btn gold" onclick="showMenu()">${ic('home')} Zpět do hlavního menu</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="showArchive()">${ic('archive')} Zobrazit archiv případů</button>`;
  goTop();
}

/* ---------------- start ---------------- */
showMenu();
