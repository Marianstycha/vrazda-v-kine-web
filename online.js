// ============================================================
//  VRAŽDA V KINĚ — online multiplayer (Firebase Realtime DB)
// ------------------------------------------------------------
//  Model dat v databázi (rooms/{KÓD}/):
//    meta          veřejné řízení partie (fáze, krok, hostitel)
//    players       hráči, body, přítomnost, vlastní postup
//    claims        zajištěné důkazy — zápis jen přes transakci,
//                  jeden důkaz může získat jen jeden hráč
//    board         společná důkazní nástěnka (provázky, přiřazení)
//    actions       společný kanál událostí a pomoci mezi hráči
//    accuseCommit  zapečetěné otisky obvinění (SHA-256 se solí)
//    accusations   zveřejněná obvinění (až ve fázi odhalení)
//    roleHash      zapečetěné otisky tajných rolí (SHA-256 se solí)
//    solution      řešení případu — zveřejní hostitel až ve finále
//    tk            tajné tokeny hráčů — čte jen klient hostitele
//    pvt/{token}   soukromý uzel hráče (tajná role, obvinění) —
//                  cesta je odhadnutelný token, ostatní ji neznají
//  Identita vraha ani tajné role se NIKDY neukládají do sdílených
//  uzlů před odhalením. Řešení drží hostitel zapečetěné otiskem
//  v meta.solHash a zveřejní ho až ve finále; každý telefon si
//  pak otisk sám ověří.
// ============================================================
(function(){
'use strict';
const FB_CFG = (window.ONLINE_BACKEND && window.ONLINE_BACKEND.firebaseConfig) || null;

/* ---------------- nástroje ---------------- */
const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function rnd(n){ let s=''; const b=new Uint8Array(n); crypto.getRandomValues(b); for(let i=0;i<n;i++) s+=ALPHA[b[i]%ALPHA.length]; return s; }
function rndDigits(n){ let s=''; const b=new Uint8Array(n); crypto.getRandomValues(b); for(let i=0;i<n;i++) s+=String(b[i]%10); return s; }
async function sha256(str){
  try{ const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return Array.from(new Uint8Array(buf)).map(x=>x.toString(16).padStart(2,'0')).join('');
  }catch(e){ let h=0; for(let i=0;i<str.length;i++) h=(h*31+str.charCodeAt(i))|0; return 'h'+Math.abs(h); }
}
const now = () => Date.now();
const byId = id => document.getElementById(id);

/* ---------------- stav ---------------- */
const VKO = {
  db:null, uid:null, authFailed:false, tkFailed:false,
  me:null, R:null, inRoom:false, lastPhase:null,
  ui:{view:'hub', roomId:null, susId:null, boardSel:null},
  OT:null, detachFns:[], hbTimer:null,
  myPvt:null, myRole:null, tkCache:{},
  prevClaims:{}, helpSeen:{}, twistSeen:false, pendingTwist:false,
  accuseDraft:null, revealSaved:false, vaultHanded:false,
  lastSigCore:null, lastSigVol:null, qrNode:null, qrLink:null,
  tkListeners:{}
};
window.VKOnline = { showLobby: showOnlineLobby };

function rr(path){ return VKO.db.ref('rooms/' + VKO.me.code + (path ? '/' + path : '')); }
function variant(){ return VARIANTS.find(v=>v.id===(VKO.R && VKO.R.meta && VKO.R.meta.variantId)) || null; }
function playerList(){ const p=(VKO.R && VKO.R.players)||{}; return Object.keys(p).map(k=>({key:k, ...p[k]})); }
function myRec(){ return (VKO.R && VKO.R.players && VKO.R.players[VKO.me.key]) || {}; }
function myDetId(){ return myRec().detId || null; }
function claimsCount(){ return Object.keys((VKO.R && VKO.R.claims)||{}).length; }
function isPresent(rec){ return rec && rec.online && (now()-(rec.seen||0) < 40000); }

/* ---------------- Firebase ---------------- */
function fbInit(){
  if(VKO.db) return true;
  if(!FB_CFG || typeof firebase==='undefined') return false;
  try{
    if(!firebase.apps.length) firebase.initializeApp(FB_CFG);
    VKO.db = firebase.database();
    return true;
  }catch(e){ console.warn('Firebase init selhalo', e); return false; }
}
function fbAuth(){
  return new Promise(res=>{
    if(!VKO.db || typeof firebase.auth!=='function'){ VKO.authFailed=true; res(false); return; }
    let done=false;
    const fin=v=>{ if(!done){ done=true; res(v); } };
    try{
      firebase.auth().onAuthStateChanged(u=>{ if(u){ VKO.uid=u.uid; fin(true); } });
      firebase.auth().signInAnonymously().catch(e=>{ VKO.authFailed=true; console.warn('Anonymní přihlášení Firebase není zapnuté:', e && e.code); fin(false); });
    }catch(e){ VKO.authFailed=true; fin(false); }
    setTimeout(()=>fin(!!VKO.uid), 4500);
  });
}

/* ---------------- identita hráče ---------------- */
function saveSession(){ if(VKO.me) try{ localStorage.setItem('vk_online', JSON.stringify(VKO.me)); }catch(e){} }
function loadSession(){ try{ return JSON.parse(localStorage.getItem('vk_online')||'null'); }catch(e){ return null; } }
function clearSession(){ try{ localStorage.removeItem('vk_online'); }catch(e){} }
function saveVault(v){ try{ localStorage.setItem('vk_vault_'+VKO.me.code, JSON.stringify(v)); }catch(e){} }
function loadVault(){ try{ return JSON.parse(localStorage.getItem('vk_vault_'+VKO.me.code)||'null'); }catch(e){ return null; } }

async function writePlayerRecord(){
  const me=VKO.me;
  const rec = { name: me.name, detId: myRec().detId || null, points: myRec().points || 0,
    uid: VKO.uid || null, th: await sha256(me.token),
    rcHash: await sha256(me.code + ':' + me.rc + ':' + me.name.toLowerCase()),
    online: true, seen: now() };
  await rr('players/' + me.key).set(rec);
  rr('players/' + me.key + '/online').onDisconnect().set(false);
}
async function writeTk(){
  try{ await rr('tk/' + VKO.me.key).set(VKO.me.token); }
  catch(e){ VKO.tkFailed=true; console.warn('Zápis tokenu hráče selhal (pravidla vyžadují anonymní přihlášení):', e && e.code); }
}
function heartbeat(){
  if(!VKO.me || !VKO.db) return;
  const upd = { seen: now(), online: true };
  rr('players/' + VKO.me.key).update(upd).catch(()=>{});
  if(VKO.me.isHost) rr('meta/hostSeen').set(now()).catch(()=>{});
}
function addPoints(n){
  if(!n) return;
  rr('players/' + VKO.me.key + '/points').transaction(c => (c||0) + n).catch(()=>{});
}
function pushAction(a){
  a.at = now(); a.from = VKO.me.key; a.fromName = VKO.me.name;
  rr('actions').push(a).catch(()=>{});
}

/* ---------------- připojení k místnosti ---------------- */
const SUBTREES = ['meta','players','claims','board','actions','accuseCommit','accusations','roleHash','solution'];
function detachAll(){
  VKO.detachFns.forEach(f=>{ try{ f(); }catch(e){} });
  VKO.detachFns = [];
  if(VKO.tkListeners){ Object.values(VKO.tkListeners).forEach(f=>{ try{ f(); }catch(e){} }); VKO.tkListeners = {}; }
  if(VKO.hbTimer){ clearInterval(VKO.hbTimer); VKO.hbTimer=null; }
}
function attachRoom(){
  detachAll();
  VKO.R = { meta:null, players:{}, claims:{}, board:{}, actions:{}, accuseCommit:{}, accusations:{}, roleHash:{}, solution:null };
  VKO.prevClaims = {}; VKO.twistSeen=false; VKO.revealSaved=false;
  VKO.lastSigCore = null; VKO.lastSigVol = null;
  SUBTREES.forEach(st=>{
    const ref = rr(st);
    const cb = ref.on('value', snap=>{
      VKO.R[st] = snap.val() || ((st==='meta'||st==='solution') ? null : {});
      onRoomUpdate(st);
    }, err=>console.warn('Poslech '+st+' selhal', err));
    VKO.detachFns.push(()=>ref.off('value', cb));
  });
  VKO.hbTimer = setInterval(heartbeat, 12000);
  heartbeat();
  watchPrivate();
}
function watchPrivate(){
  const me = VKO.me; if(!me) return;
  // vlastní soukromý uzel (tajná role, záloha obvinění, trezor hostitele)
  const pvtRef = VKO.db.ref('rooms/' + me.code + '/pvt/' + me.token);
  const pvtCb = pvtRef.on('value', snap=>{
    VKO.myPvt = snap.val() || {};
    if(VKO.myPvt.role) VKO.myRole = VKO.myPvt.role;
    if(VKO.inRoom && VKO.R && VKO.R.meta && VKO.R.meta.phase!=='lobby') renderCurrent();
  }, err=>console.warn('Poslech pvt selhal', err));
  VKO.detachFns.push(()=>pvtRef.off('value', pvtCb));
  // předání trezoru novému hostiteli
  const hoRef = VKO.db.ref('rooms/' + me.code + '/handover/' + me.key);
  const hoCb = hoRef.on('value', snap=>{
    const v = snap.val();
    if(v && v.vault){ saveVault(v.vault); hoRef.remove().catch(()=>{}); toast('Převzal(a) jsi i zapečetěné řešení případu.'); }
  }, err=>console.warn('Poslech handover selhal', err));
  VKO.detachFns.push(()=>hoRef.off('value', hoCb));
  // hostitel sleduje tokeny kvůli doručování tajných rolí.
  // POZOR: pravidla databáze povolují čtení jen po jednotlivých klíčích
  // hráčů (tk/{klíč}); posluchač na CELÝ uzel tk databáze odmítá
  // (permission_denied — ověřeno probe skriptem proti živé DB), takže
  // se dřív tajné role v režimu 5–6 hráčů vůbec nedoručovaly.
  // Hostitel proto poslouchá token každého hráče zvlášť.
  if(me.isHost) syncTkListeners();
}
function syncTkListeners(){
  if(!VKO.me || !VKO.me.isHost || !VKO.db) return;
  if(!VKO.tkListeners) VKO.tkListeners = {};
  const keys = playerList().map(p=>p.key);
  keys.forEach(k=>{
    if(VKO.tkListeners[k]) return;
    const ref = VKO.db.ref('rooms/' + VKO.me.code + '/tk/' + k);
    const cb = ref.on('value', snap=>{
      const v = snap.val();
      if(v){ VKO.tkCache[k] = v; deliverRoles(); }
    }, err=>console.warn('Poslech tk hráče selhal', err));
    VKO.tkListeners[k] = ()=>ref.off('value', cb);
  });
  Object.keys(VKO.tkListeners).forEach(k=>{
    if(!keys.includes(k)){ try{ VKO.tkListeners[k](); }catch(e){} delete VKO.tkListeners[k]; delete VKO.tkCache[k]; }
  });
}
function deliverRoles(){
  if(!VKO.me || !VKO.me.isHost) return;
  const vault = loadVault(); if(!vault || !vault.assignments) return;
  Object.keys(vault.assignments).forEach(pk=>{
    const token = VKO.tkCache[pk]; if(!token) return;
    const role = vault.assignments[pk];
    VKO.db.ref('rooms/' + VKO.me.code + '/pvt/' + token + '/role').set(role).catch(()=>{});
    if(pk === VKO.me.key) VKO.myRole = role;
  });
}

/* ---------------- reakce na změny v místnosti ---------------- */
function onRoomUpdate(st){
  if(!VKO.me || !VKO.inRoom || !VKO.R) return;
  const meta = VKO.R.meta;
  if(!meta){ return; }
  if(VKO.me.isHost) syncTkListeners();
  // bývalý hostitel předá zapečetěné řešení novému hostiteli
  if(meta.host !== VKO.me.key && VKO.me.isHost && !VKO.vaultHanded){
    const vault = loadVault();
    if(vault){
      VKO.db.ref('rooms/' + VKO.me.code + '/handover/' + meta.host).set({ vault, at: now() }).catch(()=>{});
      VKO.vaultHanded = true;
    }
    VKO.me.isHost = false; saveSession();
  }
  // hostitel: jakmile obvinili všichni, odhalení se spustí samo
  if(VKO.me.isHost && meta.phase==='accuse' && !VKO.revealTriggered){
    const ps = playerList();
    if(ps.length >= 2 && ps.every(p=>p.accused)){ VKO.revealTriggered = true; setTimeout(publishReveal, 1200); }
  }
  notifyEvents();
  if(meta.phase !== VKO.lastPhase){
    VKO.lastPhase = meta.phase;
    VKO.OT = null; VKO.ui.editing = false;
    VKO.lastSigCore = null; VKO.lastSigVol = null;
    if(meta.phase==='investigate'){ VKO.prevClaims = { ...(VKO.R.claims||{}) }; }
    renderCurrent(); goTop();
    if(meta.phase==='reveal') publishMyAccusation();
    return;
  }
  if(VKO.ui.editing){ return; }
  renderCurrent();
}
function notifyEvents(){
  const cl = VKO.R.claims || {};
  Object.keys(cl).forEach(id=>{
    if(!VKO.prevClaims[id] && VKO.lastPhase==='investigate'){
      const c = cl[id];
      if(c.by !== VKO.me.key){
        const v = variant(); const ev = v && v.evidence[id.replace('ev_','')];
        toast(c.name + ' zajistil(a) důkaz: ' + (ev ? ev.name : id));
      }
    }
  });
  VKO.prevClaims = { ...cl };
  // zvrat po 6. důkazu spouští hostitel
  if(VKO.me.isHost && VKO.R.meta && VKO.R.meta.phase==='investigate' && Object.keys(cl).length>=6 && !VKO.R.meta.twist){
    rr('meta/twist').set(true).catch(()=>{});
  }
  if(VKO.R.meta && VKO.R.meta.twist && VKO.R.meta.phase==='investigate' && !VKO.twistSeen){
    if(VKO.ui.editing){ VKO.pendingTwist = true; }
    else { VKO.twistSeen = true; showTwistOverlay(); }
  }
  const acts = VKO.R.actions || {};
  Object.keys(acts).forEach(id=>{
    const a = acts[id];
    if(a.type==='helpGive' && a.to===VKO.me.key && !VKO.helpSeen[id]){
      VKO.helpSeen[id]=1; showHelpHint(a.fromName);
    }
    if(a.type==='accuseAsk' && VKO.me.isHost && !VKO.helpSeen[id]){
      VKO.helpSeen[id]=1; toast(a.fromName + ' navrhuje zahájit finální obvinění.');
    }
  });
}

/* ---------------- vstupní obrazovka online ---------------- */
function joinLink(code){ return location.origin + location.pathname + '?mistnost=' + code; }
function urlRoomCode(){ try{ return (new URLSearchParams(location.search).get('mistnost')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4); }catch(e){ return ''; } }

async function showOnlineLobby(){
  VKO.inRoom = false; detachAll();
  if(!fbInit()){
    $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Online hra</h2>
    <div class="card"><h3>${ic('globe')} Online se nepodařilo načíst</h3>
    <p class="big">Knihovny Firebase se nenačetly — nejspíš právě vypadlo připojení k internetu. Zkontroluj připojení a zkus to znovu.</p></div>
    <button class="btn gold" onclick="VKOnline.showLobby()">↻ Zkusit znovu</button>
    <div style="height:10px"></div>
    <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
    return;
  }
  await fbAuth();
  const sess = loadSession();
  const preCode = urlRoomCode();
  const lastName = (()=>{ try{ return localStorage.getItem('vk_name')||''; }catch(e){ return ''; } })();
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">Online hra — více telefonů</h2>
  ${VKO.authFailed?`<div class="card"><p class="big" style="margin:0">ℹ️ Anonymní přihlášení Firebase zatím není v projektu zapnuté. Hra funguje, ale tajné role chrání jen struktura dat — plnou ochranu zapne až vložení pravidel databáze (návod v README).</p></div>`:''}
  ${sess?`<div class="card"><h3>${ic('phone')} Rozehraná partie</h3>
    <p class="big">Máš rozehranou partii v místnosti <b>${esc(sess.code)}</b> jako ${esc(sess.name)}.</p>
    <button class="btn gold" onclick="VKOnline.resume()">↩ Vrátit se do partie ${esc(sess.code)}</button>
    <div style="height:8px"></div>
    <button class="btn small ghost" onclick="VKOnline.forget()">Zapomenout tuto partii</button></div>`:''}
  <div class="card"><h3>${ic('clapper')} Založit místnost (hostitel)</h3>
    <label class="lbl">Tvoje jméno</label>
    <input type="text" id="oName" maxlength="16" placeholder="Např. Marian" value="${esc(lastName)}">
    <div style="height:10px"></div>
    <button class="btn gold" onclick="VKOnline.create()">${ic('clapper')} Založit místnost</button>
    <p class="muted">Dostaneš 4místný kód a QR kód pro ostatní hráče. Telefon si necháš — hostitel hraje naplno jako ostatní.</p></div>
  <div class="card"><h3>${ic('share')} Připojit se k partii</h3>
    <label class="lbl">Kód místnosti od hostitele</label>
    <input type="text" id="oCode" maxlength="4" placeholder="Např. AB12" value="${esc(preCode)}" style="text-transform:uppercase;text-align:center;font-size:26px;letter-spacing:.3em">
    <label class="lbl">Tvoje jméno</label>
    <input type="text" id="oName2" maxlength="16" placeholder="Tvoje jméno" value="${esc(lastName)}">
    <div style="height:10px"></div>
    <button class="btn" onclick="VKOnline.join()">${ic('share')} Připojit telefon</button>
    ${preCode?`<p class="muted">Kód ${esc(preCode)} je předvyplněný z odkazu hostitele — dopiš jen své jméno.</p>`:''}</div>
  <div class="card"><h3>↩ Návrat z jiného telefonu</h3>
    <p class="big" style="margin-top:0">Ztratil(a) jsi původní telefon nebo prohlížeč? Zadej kód místnosti, své jméno a osobní návratový kód, který ti hra ukázala po připojení.</p>
    <label class="lbl">Kód místnosti</label>
    <input type="text" id="oCode3" maxlength="4" placeholder="Kód místnosti" value="${esc(preCode)}" style="text-transform:uppercase">
    <label class="lbl">Tvoje jméno</label>
    <input type="text" id="oName3" maxlength="16" placeholder="Tvoje jméno">
    <label class="lbl">Návratový kód (6 číslic)</label>
    <input type="text" id="oRc" maxlength="6" inputmode="numeric" placeholder="••••••" style="text-align:center;font-size:24px;letter-spacing:.4em">
    <div style="height:10px"></div>
    <button class="btn ghost" onclick="VKOnline.rejoin()">↩ Vrátit se do partie</button></div>
  <button class="btn ghost" onclick="showMenu()">← Zpět do menu</button>`;
  goTop();
}

async function genCode(){
  for(let i=0;i<10;i++){
    const c = rnd(4);
    const snap = await VKO.db.ref('rooms/' + c + '/meta').once('value');
    if(!snap.exists()) return c;
  }
  return rnd(4) + rnd(1);
}
function rememberName(n){ try{ localStorage.setItem('vk_name', n); }catch(e){} }

async function createRoom(){
  const name = (byId('oName').value||'').trim();
  if(!name){ toast('Nejdřív napiš své jméno.'); return; }
  rememberName(name);
  auInit(); musicStart(); sfx('click');
  const code = await genCode();
  VKO.me = { code, key: rnd(10), name, token: rnd(24), rc: rndDigits(6), isHost: true };
  saveSession();
  await rr('meta').set({ host: VKO.me.key, hostName: name, hostUid: VKO.uid || null,
    created: now(), hostSeen: now(), phase: 'lobby', step: 0 });
  await writePlayerRecord();
  await writeTk();
  VKO.inRoom = true; VKO.lastPhase = 'lobby';
  attachRoom();
  pushAction({ type:'note', text: name + ' založil(a) místnost.' });
}
async function joinRoom(){
  const code = (byId('oCode').value||'').trim().toUpperCase();
  const name = (byId('oName2').value||'').trim();
  if(code.length<4){ toast('Zadej 4místný kód místnosti.'); return; }
  if(!name){ toast('Nejdřív napiš své jméno.'); return; }
  rememberName(name);
  const metaSnap = await VKO.db.ref('rooms/' + code + '/meta').once('value');
  if(!metaSnap.exists()){ toast('Místnost s tímto kódem neexistuje. Zkontroluj kód u hostitele.'); sfx('bad'); return; }
  const meta = metaSnap.val();
  if(meta.phase !== 'lobby'){ toast('Tahle partie už běží — připojit se jde jen do lobby před startem.'); sfx('bad'); return; }
  const plSnap = await VKO.db.ref('rooms/' + code + '/players').once('value');
  const pl = plSnap.val() || {};
  if(Object.keys(pl).length >= 6){ toast('Místnost je plná (6 hráčů).'); sfx('bad'); return; }
  if(Object.values(pl).some(p => (p.name||'').toLowerCase() === name.toLowerCase())){
    toast('Hráč s tímto jménem už v místnosti je. Pokud se vracíš, použij návratový kód níže.'); sfx('bad'); return; }
  auInit(); musicStart(); sfx('click');
  VKO.me = { code, key: rnd(10), name, token: rnd(24), rc: rndDigits(6), isHost: false };
  saveSession();
  await writePlayerRecord();
  await writeTk();
  VKO.inRoom = true; VKO.lastPhase = 'lobby';
  attachRoom();
  pushAction({ type:'note', text: name + ' se připojil(a) do partie.' });
}
async function resumeSession(){
  const sess = loadSession(); if(!sess){ showOnlineLobby(); return; }
  VKO.me = sess;
  const snap = await VKO.db.ref('rooms/' + sess.code + '/players/' + sess.key).once('value');
  if(!snap.exists()){
    toast('Partie už neexistuje nebo byla ukončena.');
    clearSession(); showOnlineLobby(); return;
  }
  const rec = snap.val();
  const th = await sha256(sess.token);
  if(rec.th && rec.th !== th){
    toast('Uložená relace nesouhlasí — použij návrat z jiného telefonu s návratovým kódem.');
    clearSession(); showOnlineLobby(); return;
  }
  const metaSnap = await VKO.db.ref('rooms/' + sess.code + '/meta').once('value');
  const meta = metaSnap.val() || {};
  VKO.me.isHost = (meta.host === sess.key);
  saveSession();
  await rr('players/' + sess.key).update({ online:true, seen: now(), uid: VKO.uid || rec.uid || null });
  rr('players/' + sess.key + '/online').onDisconnect().set(false);
  await writeTk();
  VKO.inRoom = true; VKO.lastPhase = null;
  attachRoom();
}
async function rejoinRoom(){
  const code = (byId('oCode3').value||'').trim().toUpperCase();
  const name = (byId('oName3').value||'').trim();
  const rc = (byId('oRc').value||'').trim();
  if(code.length<4 || !name || rc.length!==6){ toast('Vyplň kód místnosti, jméno a 6místný návratový kód.'); return; }
  const plSnap = await VKO.db.ref('rooms/' + code + '/players').once('value');
  const pl = plSnap.val() || {};
  const want = await sha256(code + ':' + rc + ':' + name.toLowerCase());
  const foundKey = Object.keys(pl).find(k => pl[k].rcHash === want);
  if(!foundKey){ toast('Návrat se nezdařil — jméno nebo návratový kód nesedí.'); sfx('bad'); return; }
  const metaSnap = await VKO.db.ref('rooms/' + code + '/meta').once('value');
  const meta = metaSnap.val() || {};
  VKO.me = { code, key: foundKey, name: pl[foundKey].name, token: rnd(24), rc, isHost: meta.host === foundKey };
  saveSession();
  await rr('players/' + foundKey).update({ online:true, seen: now(), th: await sha256(VKO.me.token), uid: VKO.uid || pl[foundKey].uid || null });
  rr('players/' + foundKey + '/online').onDisconnect().set(false);
  await writeTk();
  VKO.inRoom = true; VKO.lastPhase = null;
  attachRoom();
  pushAction({ type:'note', text: VKO.me.name + ' se vrátil(a) do partie z jiného zařízení.' });
  toast('Vítej zpět v partii, ' + VKO.me.name + '!');
}
function forgetSession(){ clearSession(); try{ localStorage.removeItem('vk_online'); }catch(e){} showOnlineLobby(); }
async function leaveRoom(permanent){
  if(VKO.me && VKO.db){
    try{ await rr('players/' + VKO.me.key + '/online').set(false); }catch(e){}
    if(permanent && VKO.R && VKO.R.meta && VKO.R.meta.phase==='lobby'){
      try{ await rr('players/' + VKO.me.key).remove(); await rr('tk/' + VKO.me.key).remove(); }catch(e){}
    }
  }
  detachAll(); VKO.inRoom = false; VKO.R = null; VKO.lastPhase = null;
  VKO.lastSigCore = null; VKO.lastSigVol = null;
  if(permanent) clearSession();
  showMenu();
}

/* ---------------- lobby místnosti ---------------- */
/* ---------------- chytré překreslování (plynulost) ----------------
   Dřív se při KAŽDÉ změně v databázi (vč. heartbeatů přítomnosti
   co 12 s od každého hráče) přegenerovala celá obrazovka — text
   poskakoval a nešel číst. Teď se počítá „podpis" toho, co aktuální
   pohled skutečně zobrazuje:
   - podpis se nezměnil  -> nepřekresluje se nic,
   - změnily se jen body / počet důkazů v horní liště -> opraví se
     jen ta dvě čísla a pruh postupu přímo v DOM,
   - změnilo se něco podstatného -> překreslí se, ale zachová se
     pozice posunu i obsah rozepsaných polí. */
function hostStaleBucket(){
  const m = VKO.R && VKO.R.meta;
  if(!m || !VKO.me || VKO.me.isHost) return 0;
  if(m.phase==='lobby' || m.phase==='reveal') return 0;
  return (now() - (m.hostSeen || 0) > 60000) ? 1 : 0;
}
function myStableSig(){
  const my = myRec(); const o = {};
  ['detId','searched','solved','asked','confront','ninaUsed','hintsUsed','accused'].forEach(k=>{ if(my[k] !== undefined) o[k] = my[k]; });
  return JSON.stringify(o);
}
function viewSignatureParts(){
  const R = VKO.R, ph = R.meta.phase;
  const vol = (myRec().points || 0) + '/' + claimsCount();
  let core = ph;
  const ps = playerList();
  if(ph === 'lobby'){
    core += '|' + R.meta.host + '|' + ps.map(p => [p.key, p.name || '', p.detId || '', isPresent(p) ? 1 : 0].join(':')).join('|');
  } else if(ph === 'intro'){
    core += '|' + (R.meta.step || 0) + '|' + ps.map(p => p.key).join(',') + '|' + hostStaleBucket();
  } else if(ph === 'investigate'){
    const v = VKO.ui.view, vv = variant();
    core += '|' + v + '|' + (VKO.ui.roomId || '') + '|' + (VKO.ui.susId || '') + '|' + (VKO.myRole || '') + '|' + hostStaleBucket() + '|' + (R.meta.twist ? 1 : 0);
    if(v === 'hub'){
      core += '|claims:' + Object.keys(R.claims || {}).sort().join(',');
      core += '|asks:' + Object.entries(R.actions || {}).filter(([,a]) => a.type === 'helpAsk' && !a.done).map(([id]) => id).join(',');
      core += '|my:' + myStableSig();
    } else if(v === 'room'){
      core += '|cl:' + (R.claims['ev_' + VKO.ui.roomId] ? R.claims['ev_' + VKO.ui.roomId].by : '');
      core += '|my:' + myStableSig();
    } else if(v === 'suspects' || v === 'suspect'){
      core += '|my:' + myStableSig();
      core += '|hasKey:' + (vv && R.claims[vv.keyEvidence] ? 1 : 0);
    } else if(v === 'items'){
      core += '|claims:' + Object.entries(R.claims || {}).map(([id,c]) => id + ':' + (c && c.by)).sort().join(',');
    } else if(v === 'board'){
      core += '|claims:' + Object.keys(R.claims || {}).sort().join(',');
      core += '|board:' + JSON.stringify(R.board || {});
      core += '|sel:' + (VKO.ui.boardSel || '');
    } else if(v === 'notebook'){
      core += '|acts:' + Object.entries(R.actions || {}).map(([id,a]) => id + ':' + (a.done ? 1 : 0)).sort().join(',');
    }
  } else if(ph === 'accuse'){
    core += '|' + ps.map(p => p.key + (p.accused ? ':1' : ':0')).join(',') + '|' + hostStaleBucket();
    core += '|my:' + myStableSig();
  } else if(ph === 'reveal'){
    core += '|sol:' + (R.solution ? JSON.stringify(R.solution) : '');
    core += '|accs:' + Object.keys(R.accusations || {}).sort().join(',');
    core += '|commits:' + Object.keys(R.accuseCommit || {}).sort().join(',');
  }
  return { core, vol };
}
function patchTopBar(){
  const pts = myRec().points || 0, n = claimsCount();
  document.querySelectorAll('.js-mypoints').forEach(el => { el.textContent = pts; });
  document.querySelectorAll('.js-claims').forEach(el => { el.textContent = n; });
  const bar = document.querySelector('.js-progress > i');
  if(bar) bar.style.width = (n / 11 * 100) + '%';
}
function renderCurrent(){
  if(!VKO.me || !VKO.R || !VKO.R.meta) return;
  if(VKO.ui.editing) return;
  const parts = viewSignatureParts();
  if(parts.core === VKO.lastSigCore){
    if(parts.vol !== VKO.lastSigVol){ VKO.lastSigVol = parts.vol; patchTopBar(); }
    return;
  }
  const st = $app.scrollTop;
  const inputs = {};
  $app.querySelectorAll('input[id],textarea[id],select[id]').forEach(el => { inputs[el.id] = el.value; });
  VKO.lastSigCore = parts.core; VKO.lastSigVol = parts.vol;
  const ph = VKO.R.meta.phase;
  if(ph==='lobby') renderLobbyRoom();
  else if(ph==='intro') renderIntro();
  else if(ph==='investigate') renderInvestigate();
  else if(ph==='accuse') renderAccuse();
  else if(ph==='reveal') renderReveal();
  Object.keys(inputs).forEach(id => { const el = byId(id); if(el && el.value !== inputs[id]) el.value = inputs[id]; });
  $app.scrollTop = st;
}
function playersHeaderHTML(){
  const ps = playerList();
  return `<div class="card" style="padding:10px 14px"><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
    ${ps.map(p=>`<span class="chip"><span class="pdot ${isPresent(p)?'on':''}"></span> ${esc(p.name)}${p.key===VKO.me.key?' (ty)':''}${p.key===VKO.R.meta.host?' '+ic('crown'):''} · ${ic('star')}${p.points||0}</span>`).join('')}
  </div></div>`;
}
function hostStaleBanner(){
  const m = VKO.R.meta; if(!m || VKO.me.isHost) return '';
  if(now() - (m.hostSeen||0) > 60000 && m.phase!=='lobby' && m.phase!=='reveal'){
    return `<div class="stale-banner"><b>${ic('warn')} Hostitel je přes minutu nedostupný.</b><br>
    <span class="big">Partie může pokračovat — vedení lze převzít. Původní hostitel držel zapečetěné řešení; když se nevrátí, odhalení se obnoví ze záložních dat případu.</span>
    <div style="height:8px"></div>
    <button class="btn gold" onclick="VKOnline.takeHost()">${ic('crown')} Převzít vedení partie</button></div>`;
  }
  return '';
}
function renderLobbyRoom(){
  const me = VKO.me, meta = VKO.R.meta, ps = playerList();
  const link = joinLink(me.code);
  const takenDet = {}; ps.forEach(p=>{ if(p.detId) takenDet[p.detId]=p.key; });
  const myDet = myDetId();
  const allPicked = ps.length>=2 && ps.every(p=>p.detId);
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">${ic('clapper')} Lobby místnosti</h2>
  <div class="card center"><div class="muted">Kód místnosti — řekni ho ostatním, nebo jim pošli odkaz / QR:</div>
    <div class="roomcode">${esc(me.code)}</div>
    <div class="qrbox" id="qrbox"></div>
    <p class="muted" style="margin:6px 0">${esc(link)}</p>
    <button class="btn small" onclick="VKOnline.copyLink()">${ic('list')} Kopírovat adresu pro hráče</button>
    <p class="muted">Po načtení QR kódu se hráčům kód místnosti sám předvyplní — dopíšou jen jméno. Ruční zadání kódu funguje vždy.</p></div>
  <div class="card"><h3>${ic('users')} Hráči (${ps.length}/6)</h3>
    ${ps.map(p=>`<div class="prow"><span class="pdot ${isPresent(p)?'on':''}"></span>
      ${p.detId?avaHTML(det(p.detId)):'<span class="avatar" style="background:#4a4a55">?</span>'}
      <div class="pinfo"><b>${esc(p.name)}</b>${p.key===me.key?' (ty)':''}${p.key===meta.host?' '+ic('crown')+' hostitel':''}<br>
      <span class="muted">${p.detId? esc(det(p.detId).name)+' · '+esc(det(p.detId).role) : 'zatím bez detektiva'}</span></div></div>`).join('')}
  </div>
  <div class="card"><h3>${ic('detective')} Vyber si detektiva</h3>
    ${DETECTIVES.map(d=>{ const takenBy = takenDet[d.id]; const taken = takenBy && takenBy!==me.key;
      return `<button class="pick ${myDet===d.id?'sel':''} ${taken?'taken':''}" onclick="VKOnline.pickDet('${d.id}')">
      ${avaHTML(d)}
      <span><span class="nm">${esc(d.name)}</span><br><span class="rl">${esc(d.role)} · ${esc(d.ability)}</span>${taken?'<br><span class="muted">obsazený</span>':''}</span></button>`;}).join('')}
  </div>
  <div class="card"><h3>${ic('masks')} Režim vraha</h3>
    <p class="big" style="margin:0">${ps.length>=5
      ? '<b>5–6 hráčů:</b> jeden z vás dostane tajnou roli vraha — uvidí ji jen na svém telefonu. Ostatní ho musí odhalit obviněním na konci.'
      : '<b>2–4 hráči:</b> všichni jste detektivové. Vrah je jeden z šesti podezřelých v kině a z důkazů ho lze logicky odvodit.'}</p></div>
  <div class="card"><h3>${ic('key')} Tvůj návratový kód</h3>
    <p class="big" style="margin:0">Kdyby se ti stránka během hry znovu načetla, vrátíš se automaticky. Z jiného telefonu se vrátíš jménem a tímto kódem: <b style="font-size:24px;letter-spacing:.3em">${esc(me.rc)}</b> — zapamatuj si ho.</p></div>
  ${VKO.tkFailed?`<div class="card"><p class="big" style="margin:0">${ic('warn')} Databáze odmítla zápis tajného tokenu — máš vložená pravidla bez zapnutého anonymního přihlášení Firebase. Tajné role teď chrání jen aplikace. Návod je v README.</p></div>`:''}
  ${me.isHost
    ? `<button class="btn gold" ${allPicked?'':'disabled'} onclick="VKOnline.start()">${ic('clapper')} Spustit partii</button>
       ${!allPicked?'<p class="kbd-hint">Start se odemkne, až budou v místnosti aspoň 2 hráči a každý bude mít vybraného detektiva.</p>':''}`
    : `<div class="card center big">Čeká se na hostitele, až spustí partii…</div>`}
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="VKOnline.leave(false)">← Zpět do menu (partie běží dál)</button>
  <div style="height:8px"></div>
  <button class="btn small ghost" onclick="VKOnline.leave(true)">Opustit místnost natrvalo</button>`;
  const qb = byId('qrbox');
  if(qb){
    if(!VKO.qrNode || VKO.qrLink !== link){
      const d = document.createElement('div');
      if(typeof QRCode !== 'undefined'){ try{ new QRCode(d, { text: link, width: 220, height: 220, correctLevel: QRCode.CorrectLevel.M }); }catch(e){ d.innerHTML=''; } }
      if(!d.innerHTML) d.innerHTML = '<p style="color:#241708;font-size:15px;margin:0">QR kód se nenačetl — pošli hráčům odkaz výše.</p>';
      VKO.qrNode = d; VKO.qrLink = link;
    }
    qb.appendChild(VKO.qrNode);
  }
}
function copyLink(){
  const link = joinLink(VKO.me.code);
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(link).then(()=>toast('Adresa zkopírována — pošli ji hráčům.')).catch(()=>window.prompt('Zkopíruj adresu pro hráče:', link));
  } else window.prompt('Zkopíruj adresu pro hráče:', link);
}
async function pickDetective(detId){
  const me = VKO.me;
  // Unikátní obsazení detektiva hlídá transakce nad uzlem `players`:
  // publikovaná pravidla databáze ho povolují číst i zapisovat.
  // (Dřívější samostatný uzel `detClaims` v pravidlech není a databáze
  // jeho zápis odmítala s PERMISSION_DENIED — výběr detektiva nešel.)
  let reason = 'taken';
  try{
    const res = await rr('players').transaction(cur=>{
      if(!cur || !cur[me.key]){ reason = 'missing'; return; } // můj záznam zatím neexistuje -> abort
      for(const k of Object.keys(cur)){
        if(k !== me.key && cur[k] && cur[k].detId === detId){ reason = 'taken'; return; } // obsazeno -> abort
      }
      cur[me.key] = Object.assign({}, cur[me.key], { detId });
      return cur;
    });
    if(!res.committed){
      toast(reason === 'missing'
        ? 'Tvůj hráčský záznam se ještě nenačetl — chvíli počkej a zkus to znovu.'
        : 'Tohoto detektiva právě obsadil jiný hráč.');
      sfx('bad'); return;
    }
    sfx('click');
  }catch(e){
    console.warn('Výběr detektiva selhal:', e && (e.code || e.message));
    toast('Detektiva se nepodařilo vybrat — zkus to prosím ještě jednou.');
    sfx('bad');
  }
}

/* ---------------- start partie ---------------- */
async function hostStart(){
  const ps = playerList();
  if(ps.length < 2){ toast('Na partii jsou potřeba aspoň 2 hráči.'); return; }
  if(ps.some(p=>!p.detId)){ toast('Každý hráč si musí vybrat detektiva.'); return; }
  const v = VARIANTS[Math.floor(Math.random()*VARIANTS.length)];
  const salt = rnd(16);
  const assignments = {}; ps.forEach(p=> assignments[p.key]='detective');
  let pm = null;
  if(ps.length >= 5){
    const others = ps.filter(p=>p.key !== VKO.me.key);
    pm = others[Math.floor(Math.random()*others.length)].key;
    assignments[pm] = 'murderer';
  }
  const vault = { variantId: v.id, murderer: v.murderer, motiveId: v.motiveId,
    keyEvidence: v.keyEvidence, salt, playerMurderer: pm, assignments };
  saveVault(vault);
  const solHash = await sha256(v.id + ':' + v.murderer + ':' + v.motiveId + ':' + v.keyEvidence + ':' + salt);
  const roleHash = {};
  for(const k of Object.keys(assignments)) roleHash[k] = await sha256(assignments[k] + ':' + k + ':' + salt);
  const upd = {};
  upd['meta/variantId'] = v.id;
  upd['meta/solHash'] = solHash;
  upd['meta/pCount'] = ps.length;
  upd['meta/phase'] = 'intro';
  upd['meta/step'] = 0;
  upd['meta/startedAt'] = now();
  upd['roleHash'] = roleHash;
  await rr().update(upd);
  deliverRoles();
  pushAction({ type:'note', text: 'Partie odstartována — ' + v.title });
  sfx('thunder');
}
async function takeHost(){
  const res = await rr('meta').transaction(cur=>{
    if(!cur) return cur;
    if(now() - (cur.hostSeen||0) < 60000) return; // hostitel je aktivní -> abort
    cur.host = VKO.me.key; cur.hostUid = VKO.uid || null; cur.hostSeen = now();
    return cur;
  });
  if(res.committed){
    VKO.me.isHost = true; saveSession();
    toast('Převzal(a) jsi vedení partie.');
    watchPrivate();
  } else toast('Hostitel je aktivní — převzetí není potřeba.');
}

/* ---------------- úvodní sekvence (společná) ---------------- */
function introStepsOnline(){
  const v = variant(); if(!v) return [];
  return [
   {scene:'scene-story-premiere', who:'Kino Drahomíra · 19:40', text:'Premiéra nového filmu. Foyer svítí, prosecco teče a producent vítá hosty, jako by mu patřil svět. Možná si to myslí naposledy.'},
   {scene:'scene-sal', who:'Kinosál · 20:05', text:'Film začíná. Producent sedí v sedmé řadě a kontroluje každou reakci publika. Za ním, v promítací kabině, se točí cívky osudu.'},
   {scene:'scene-story-body', who:'Kabina · 21:14', text:'Film se zastavuje. Světla v celém kině na 40 vteřin zhasnou. Když se rozsvítí, producent leží v kabině mrtvý. ' + v.introExtra},
   {scene:'scene-foyer', who:'Foyer · 21:30', text:'Policie uzavírá kino. Nikdo nesmí odejít. Šest lidí mělo důvod, příležitost — nebo obojí. Vaše vyšetřování začíná.'}];
}
function renderIntro(){
  const steps = introStepsOnline(); if(!steps.length) return;
  const step = Math.min(VKO.R.meta.step || 0, steps.length - 1);
  const st = steps[step];
  const isHost = VKO.me.isHost;
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">${esc(variant().title)}</h2>
  ${playersHeaderHTML()}
  <div class="stage"><div class="scene-bg ${st.scene}"></div><div class="props">${step===2?'🎞️ 📽️':'🎭 ✨'}</div>
    <div class="stage-caption"><b>${esc(st.who)}</b></div></div>
  <div class="bubble"><span class="who">Vypravěč</span>${esc(st.text)}</div>
  ${isHost
    ? `<button class="btn gold" onclick="VKOnline.introNext()">${step===steps.length-1?ic('search')+' Do briefingu — začít pátrání':'Pokračovat ▶ (všichni sledují)'}</button>`
    : `<div class="card center big">Scénu posouvá hostitel — sleduj ji na svém telefonu, nikam neklikej.</div>`}
  <p class="kbd-hint">Scéna ${step+1} / ${steps.length} · vidí ji všichni hráči najednou</p>
  ${hostStaleBanner()}
  <button class="btn ghost" onclick="VKOnline.leave(false)">← Zpět do menu (partie běží dál)</button>`;
}
async function introNext(){
  const steps = introStepsOnline();
  const step = VKO.R.meta.step || 0;
  if(step >= steps.length - 1){
    await rr('meta/phase').set('investigate');
    pushAction({ type:'note', text: 'Vyšetřování začalo. Hodně štěstí, detektivové!' });
  } else {
    await rr('meta/step').set(step + 1);
  }
  sfx('click');
}

/* ---------------- vyšetřování (paralelní) ---------------- */
function mySolvedMap(){ return myRec().solved || {}; }
function mySearchedMap(){ return myRec().searched || {}; }
function oNavHTML(active){
  const tabs=[['hub','home','Hra'],['board','pin','Důkazy'],['suspects','masks','Podezřelí'],['items','case','Inventář'],['notebook','notebook','Zápisník']];
  return `<div class="bottomnav">${tabs.map(t=>`<button class="${active===t[0]?'on':''}" onclick="VKOnline.nav('${t[0]}')"><span class="ic">${ic(t[1])}</span>${t[2]}</button>`).join('')}</div>`;
}
function oNav(v){ VKO.ui.view=v; VKO.OT=null; VKO.ui.editing=false; sfx('click'); renderInvestigate(); goTop(); }
function oTopBar(){
  const rec = myRec(); const d = det(rec.detId || 'adam');
  return `<div class="topbar">${avaHTML(d)}
   <div class="who"><b>${esc(VKO.me.name)}</b> <span class="muted">(${esc(d.name)})</span><br>
   <span class="muted">${ic('star')} <span class="js-mypoints">${rec.points||0}</span> bodů · ${ic('search')} důkazy týmu <span class="js-claims">${claimsCount()}</span>/11</span></div></div>
   <div class="progress js-progress"><i style="width:${claimsCount()/11*100}%"></i></div>`;
}
function roleCardHTML(){
  if(!VKO.R.meta.pCount || VKO.R.meta.pCount < 5 || !VKO.myRole) return '';
  const murderer = VKO.myRole === 'murderer';
  return `<div class="rolecard"><div class="bigicon sm">${murderer?ic('dagger'):ic('shield')}</div>
   <p class="big" style="margin:4px 0"><b>${murderer ? 'Tvoje tajná role: VRAH' : 'Tvoje tajná role: DETEKTIV'}</b></p>
   <p class="muted" style="margin:0">${murderer
     ? 'Hraješ s ostatními jako detektiv, ale tajně maříš vyšetřování. Když tě na konci nikdo správně neobviní, vyhráváš. Tvoji roli vidí jen tvůj telefon.'
     : 'Jsi detektiv. Na konci musíš odhalit, který z hráčů je tajně vrah — obvinění míří na hráče, ne na podezřelého.'}</p></div>`;
}
function renderInvestigate(){
  if(VKO.pendingTwist && !VKO.ui.editing){ VKO.pendingTwist=false; VKO.twistSeen=true; showTwistOverlay(); return; }
  const v = VKO.ui.view;
  if(v==='hub') renderOHub();
  else if(v==='room') renderORoom();
  else if(v==='suspects') renderOSuspects();
  else if(v==='suspect') renderOSuspect();
  else if(v==='board') renderOBoard();
  else if(v==='items') renderOItems();
  else if(v==='notebook') renderONotebook();
  else renderOHub();
}
function renderOHub(){
  const canAccuse = claimsCount() >= 5;
  const asks = Object.entries(VKO.R.actions||{}).filter(([id,a])=>a.type==='helpAsk' && !a.done).slice(-3);
  $app.innerHTML = oTopBar() + `
  ${roleCardHTML()}
  ${hostStaleBanner()}
  <div class="card"><h3>Vyšetřování — ${esc(variant().title)}</h3>
   <p class="big" style="margin:0">Každý pátrá <b>sám na svém telefonu</b> — nemusíš na nikoho čekat. Důkazy jsou společné: co zajistí jeden, vidí celý tým. Jedinečný důkaz ale získá jen první z vás.</p></div>
  ${asks.length?`<div class="card"><h3>${ic('sos')} Prosby o pomoc</h3>
   ${asks.map(([id,a])=>`<div class="feeditem">${ic('sos')} <b>${esc(a.fromName)}</b> prosí o pomoc při pátrání.
     ${a.from!==VKO.me.key?`<button class="btn small" style="margin-top:6px" onclick="VKOnline.helpGive('${id}','${a.from}')">${ic('idea')} Poradit (+20 b. za spolupráci)</button>`:''}</div>`).join('')}</div>`:''}
  <div class="grid2">
   ${ROOMS.map(r=>{
     const cl = VKO.R.claims['ev_'+r.id];
     const solved = !!mySolvedMap()[r.id];
     return `<button class="btn ${cl?'ghost':''}" style="min-height:64px" onclick="VKOnline.enterRoom('${r.id}')"><img class="rthumb" src="${IMGsrc('room-'+r.id, 'img/room-'+r.id+'.webp')}" alt="" loading="lazy" decoding="async"><span>${ic(iconFor(r.icon))} ${esc(r.name)} ${cl?ic('check'):(r.task && !solved ?ic('lock'):'')}</span></button>`;}).join('')}
  </div>
  <div style="height:10px"></div>
  <button class="btn" onclick="VKOnline.nav('suspects')">${ic('masks')} Vyslechnout podezřelého</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="VKOnline.helpAsk()">${ic('sos')} Požádat tým o pomoc</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="VKOnline.hint()">${ic('compass')} Zeptat se velitele vyšetřování</button>
  ${canAccuse?`<div style="height:10px"></div>` + (VKO.me.isHost
    ? `<button class="btn gold" onclick="VKOnline.startAccuse()">${ic('scales')} Zahájit finální obvinění</button>`
    : `<button class="btn gold" onclick="VKOnline.askAccuse()">${ic('scales')} Navrhnout finální obvinění</button>`)
    : `<p class="kbd-hint">Finální obvinění se odemkne po zajištění aspoň 5 důkazů (teď ${claimsCount()}/11).</p>`}
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="VKOnline.leave(false)">← Zpět do menu (partie běží dál)</button>`
  + oNavHTML('hub');
}
function commanderHintText(){
  const v = variant();
  const missing = ROOMS.filter(r=>!VKO.R.claims['ev_'+r.id]);
  const keyMissing = missing.find(r=>v.evidence[r.id] && v.evidence[r.id].key);
  if(claimsCount()>=6) return 'Velitel: „Záloha kamer už něco ukázala. Vrah se v kině pohybuje jako doma."';
  if(keyMissing) return 'Velitel: „Silná stopa čeká v místnosti: ' + room(keyMissing.id).name + '. Zaměř se na ni."';
  if(missing.length) return 'Velitel: „Ještě prohlédni: ' + missing.map(r=>r.name).join(', ') + '."';
  return 'Velitel: „Máte všechny důkazy. Spoj je na nástěnce a obviň."';
}
function commanderHint(){
  const rec = myRec();
  const free = (myDetId()==='tereza');
  const used = rec.hintsUsed || 0;
  if(!free && used >= 3){ toast('Velitel už ti dal 3 nápovědy. Další by případ vyřešila sama.'); return; }
  rr('players/' + VKO.me.key + '/hintsUsed').set(used + 1).catch(()=>{});
  let msg = commanderHintText();
  if(free){
    const v = variant();
    const missing = ROOMS.filter(r=>!VKO.R.claims['ev_'+r.id]);
    const keyMissing = missing.find(r=>v.evidence[r.id] && v.evidence[r.id].key);
    msg += ' (Novinářský nos: vrah se v kině pohybuje jako doma a jeho lež sedí na důkaz z místnosti ' + (keyMissing ? room(keyMissing.id).name : 'kabiny') + '.)';
  }
  toast(msg, 5200);
}
function showHelpHint(fromName){
  toast(fromName + ' ti poradil(a): ' + commanderHintText(), 5600);
}
function helpAsk(){
  pushAction({ type:'helpAsk', text: VKO.me.name + ' prosí tým o pomoc.' });
  toast('Prosba o pomoc je venku — sleduj, kdo ti poradí.');
}
async function helpGive(actionId, toKey){
  await rr('actions/' + actionId + '/done').set(true);
  const toRec = (VKO.R.players||{})[toKey] || {};
  pushAction({ type:'helpGive', to: toKey, text: VKO.me.name + ' poradil(a) hráči ' + (toRec.name||'') + '.' });
  addPoints(20);
  toast('Rada odeslána (+20 bodů za spolupráci).');
  sfx('good');
}
function askAccuse(){ pushAction({ type:'accuseAsk', text: VKO.me.name + ' navrhuje finální obvinění.' }); toast('Návrh odeslán hostiteli.'); }
async function startAccuse(){
  if(claimsCount() < 5){ toast('Na obvinění je potřeba aspoň 5 zajištěných důkazů.'); return; }
  await rr('meta/phase').set('accuse');
  pushAction({ type:'note', text: 'Začíná finální obvinění — každý volí tajně.' });
}

/* ---------------- místnost (online) ---------------- */
let oRoomMsg = null;
function enterRoom(rid){ VKO.ui.roomId = rid; VKO.ui.view = 'room'; oRoomMsg = null; renderInvestigate(); goTop(); }
function renderORoom(){
  const rid = VKO.ui.roomId; const r = room(rid); const v = variant();
  const cl = VKO.R.claims['ev_'+rid];
  const solved = !!mySolvedMap()[rid];
  const taskLocked = r.task && !solved && !cl;
  const searched = mySearchedMap();
  const figPos = 18 + (Object.keys(searched).filter(k=>k.startsWith(rid)).length*14)%60;
  const d = det(myDetId() || 'adam');
  $app.innerHTML = oTopBar() + `
  <h2 style="color:var(--gold2);margin:6px 0">${ic(iconFor(r.icon))} ${esc(r.name)}</h2>
  <div class="stage"><div class="scene-bg ${r.scene}"></div><div class="props">${r.props}</div>
    ${figHTML(d, esc(VKO.me.name), 'walk big', 'left:'+figPos+'%')}
    ${r.hotspots.map((h,i)=>{ const key=rid+':'+i; const done=!!searched[key];
      return `<button class="hotspot ${done?'done':''}" style="left:${h.x}%;top:${h.y}%" onclick="VKOnline.searchSpot('${rid}',${i})">${done?ic('check'):ic(iconFor(h.icon))}</button>`;}).join('')}
    ${!cl ? `<button class="hotspot" style="left:50%;top:58%;border-color:var(--gold)" onclick="VKOnline.evidenceSpot('${rid}')">${ic('search')}</button>`:''}
    ${cl ? `<div class="stage-caption">${ic('check')} Důkaz zde zajistil(a) <b>${esc(cl.name)}</b>: <b>${esc(v.evidence[rid].name)}</b></div>`
         : `<div class="stage-caption">${esc(r.desc)} Klepni na místa a prohledej je.${taskLocked?' Důkaz chrání úkol — vyřeš ho tlačítkem dole.':''}</div>`}
  </div>
  ${oRoomMsg?`<div class="bubble"><span class="who">Poznámka detektiva</span>${esc(oRoomMsg)}</div>`:''}
  ${taskLocked?`<button class="btn gold" onclick="VKOnline.startTask('${rid}')">${ic('puzzle')} Úkol: ${esc(r.task.title)}</button><div style="height:10px"></div>`:''}
  ${r.task && solved?`<p class="center muted">${ic('check')} Úkol této místnosti máš splněný.</p>`:''}
  <button class="btn ghost" onclick="VKOnline.secretSpot('${rid}')">${ic('secret')} Tajemství místnosti</button>
  <div style="height:10px"></div>
  <button class="btn" onclick="VKOnline.nav('hub')">← Zpět na mapu kina</button>`
  + oNavHTML('hub');
}
async function searchSpot(rid, i){
  const key = rid + ':' + i; const r = room(rid);
  if(mySearchedMap()[key]){ oRoomMsg = 'Tady už jsi hledal(a). Nic nového.'; renderORoom(); return; }
  await rr('players/' + VKO.me.key + '/searched/' + key).set(true);
  sfx('click');
  oRoomMsg = r.hotspots[i].text;
  renderORoom();
}
function secretSpot(rid){
  const r = room(rid); sfx('find');
  oRoomMsg = 'TAJEMSTVÍ MÍSTNOSTI: ' + r.secret;
  renderORoom();
}
function evidenceSpot(rid){
  const r = room(rid);
  if(VKO.R.claims['ev_'+rid]){ toast('Tenhle důkaz už tým má.'); return; }
  if(r.task && !mySolvedMap()[rid]){ toast('Důkaz chrání úkol: ' + r.task.title); sfx('bad'); startOTask(rid); return; }
  claimEvidence(rid);
}
function claimEvidence(rid){
  const v = variant(); const evId = 'ev_' + rid;
  rr('claims/' + evId).transaction(cur=>{
    if(cur) return; // už zajištěno někým jiným -> abort
    return { by: VKO.me.key, name: VKO.me.name, at: now() };
  }).then(res=>{
    if(res.committed){
      let pts = 40; if(myDetId()==='sara') pts += 30;
      addPoints(pts); sfx('find');
      oRoomMsg = 'DŮKAZ ZAJIŠTĚN: ' + v.evidence[rid].name + ' (+' + pts + ' bodů)';
      pushAction({ type:'claim', text: VKO.me.name + ' zajistil(a) důkaz ' + v.evidence[rid].name + ' (' + room(rid).name + ').' });
    } else {
      toast('Tenhle důkaz právě zajistil někdo jiný z týmu.'); sfx('bad');
      oRoomMsg = 'Někdo z týmu byl rychlejší — důkaz už je na společné nástěnce.';
    }
    if(VKO.ui.view==='room') renderORoom();
  }).catch(()=>toast('Důkaz se nepodařilo zajistit — zkontroluj připojení.'));
}
function showTwistOverlay(){
  const t = variant().twist;
  const el = document.createElement('div');
  el.className = 'modal'; el.id = 'twistModal';
  el.innerHTML = `<div class="box"><h2 class="center" style="color:var(--gold2)">${ic('film')} ${esc(t.title)}</h2>
   ${t.lines.map(l=>`<div class="bubble"><span class="who">Záznam</span>${esc(l)}</div>`).join('')}
   <div class="card"><p class="big" style="margin:0">${ic('compass')} ${esc(t.hint)}</p></div>
   <button class="btn gold" onclick="document.getElementById('twistModal').remove()">Pokračovat v pátrání ▶</button></div>`;
  document.body.appendChild(el);
  sfx('thunder');
}

/* ---------------- úkoly / minihry (online) ---------------- */
function startOTask(rid){
  const r = room(rid); const t = r.task; if(!t) return;
  VKO.OT = { rid, type: t.type, msg:'', mistakes:0 };
  const T = VKO.OT;
  if(t.type==='order' || t.type==='tiles'){ T.progress = 0; }
  if(t.type==='pairs'){ T.selL = null; T.selR = null; T.done = {}; }
  if(t.type==='diffs'){ T.found = {}; }
  if(t.type==='memory'){ T.seq = []; for(let i=0;i<t.len;i++) T.seq.push(Math.floor(Math.random()*4)); T.input = []; T.phase = 'show'; }
  if(t.type==='grid'){ T.open = {}; }
  if(t.type==='cipher'){ T.guess = 0; }
  if(t.type==='switches'){ T.state = [0,0,0,0,0]; }
  VKO.ui.editing = true;
  renderOTask();
  if(t.type==='memory') oPlaySequence();
}
function oTaskShell(inner){
  const T = VKO.OT; const r = room(T.rid); const t = r.task;
  $app.innerHTML = oTopBar() + `<h2 style="color:var(--gold2)">${ic('puzzle')} ${esc(t.title)}</h2>
  <div class="card"><p class="big" style="margin:0">${esc(t.intro)}</p></div>
  ${T.msg?`<div class="bubble"><span class="who">Detektiv</span>${esc(T.msg)}</div>`:''}
  <div class="mgw mgw-${T.type}">${inner}</div>
  <button class="btn ghost" onclick="VKOnline.taskExit()">← Zpět do místnosti</button>` + oNavHTML('hub');
  goTop();
}
function taskExit(){ VKO.OT = null; VKO.ui.editing = false; renderORoom(); if(VKO.pendingTwist){ VKO.pendingTwist=false; VKO.twistSeen=true; setTimeout(showTwistOverlay, 300); } }
async function oTaskDone(){
  const T = VKO.OT; const rid = T.rid;
  await rr('players/' + VKO.me.key + '/solved/' + rid).set(true);
  let pts = 60; if(myDetId()==='filip') pts += 30;
  addPoints(pts); sfx('good');
  pushAction({ type:'note', text: VKO.me.name + ' splnil(a) úkol v místnosti ' + room(rid).name + '.' });
  VKO.OT = null; VKO.ui.editing = false;
  oRoomMsg = 'Úkol splněn (+' + pts + ' bodů)! Teď můžeš zajistit důkaz — klepni na lupu ve scéně.';
  renderORoom();
  if(VKO.pendingTwist){ VKO.pendingTwist=false; VKO.twistSeen=true; setTimeout(showTwistOverlay, 400); }
}
function renderOTask(){
  const T = VKO.OT; if(!T) return;
  const t = room(T.rid).task;
  if(T.type==='diffs'){
    const bItems = t.a.map((x,i)=> t.diffs.includes(i) ? t.bAlt[i] : x);
    oTaskShell(`<div class="diffwrap"><div class="diffbox"><b>Seznam u vstupu</b><br>${t.a.map(x=>esc(x)).join('<br>')}</div>
    <div class="diffbox"><b>Seznam z kanceláře — klepni na rozdíly</b><br>
    ${bItems.map((x,i)=>`<span class="d ${T.found[i]?'found':''}" onclick="VKOnline.diffTap(${i})">${esc(x)}</span>`).join('<br>')}</div></div>
    <p class="center big">Nalezeno: ${Object.keys(T.found).length} / ${t.diffs.length}</p>`);
  }
  if(T.type==='lock'){
    oTaskShell(`<div class="wheel"><input type="text" id="olockcode" inputmode="numeric" maxlength="3" placeholder="•••" style="text-align:center;font-size:30px;max-width:170px"></div>
    <button class="btn gold" onclick="VKOnline.lockCheck()">${ic('unlock')} Odemknout</button>`);
  }
  if(T.type==='pairs'){
    oTaskShell(`<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div class="paircol">
      ${t.pairs.map((p,i)=>`<button class="pairbtn ${T.done['L'+i]?'done':''} ${T.selL===i?'sel':''}" onclick="VKOnline.pairTap('L',${i})">${esc(p[0])}</button>`).join('')}</div>
     <div class="paircol">
      ${t.shuffle.map(x=>{ const li = t.pairs.findIndex(p=>p[1]===x);
        return `<button class="pairbtn ${T.done['R'+li]?'done':''} ${T.selR===li?'sel':''}" onclick="VKOnline.pairTap('R',${li})">${esc(x)}</button>`;}).join('')}</div></div>
     <p class="center big">Propojeno: ${Object.keys(T.done).filter(k=>k[0]==='L').length} / ${t.pairs.length}</p>`);
  }
  if(T.type==='order'){
    if(!T.display) T.display = t.items.map((x,i)=>i).sort(()=>Math.random()-0.5);
    oTaskShell(`${T.display.map(i=>`<button class="btn ${T.progress>i?'ghost':''}" style="margin:6px 0" ${T.progress>i?'disabled':''} onclick="VKOnline.orderTap(${i})">${T.progress>i?ic('check')+' ':''}${esc(t.items[i])}</button>`).join('')}
    <p class="center big">Správně zařazeno: ${T.progress} / ${t.items.length}</p>`);
  }
  if(T.type==='memory'){
    const pads = [['film','#7e2233'],['projector','#31517d'],['popcorn','#d9a441'],['ticket','#5d7d31']];
    oTaskShell(`<div class="pads">${pads.map((p,i)=>`<button class="pad" id="opad${i}" style="background:${p[1]}" onclick="VKOnline.padTap(${i})">${ic(p[0])}</button>`).join('')}</div>
    <p class="center big">${T.phase==='show' ? 'Sleduj pořadí…' : 'Teď ty: ' + T.input.length + ' / ' + T.seq.length}</p>
    ${T.phase==='input' ? '<button class="btn ghost" onclick="VKOnline.playSeq()">'+ic('refresh')+' Zobrazit sekvenci znovu</button>' : ''}`);
  }
  if(T.type==='grid'){
    oTaskShell(`<div class="mg-grid">${Array.from({length:t.cells},(_,i)=>`<button class="mg-cell ${T.open[i]?'open':''} ${i===t.target && T.open[i]?'hit':''}" onclick="VKOnline.gridTap(${i})">${T.open[i] ? (i===t.target ? ic('receipt') : ic('x')) : ic('cabinet')}</button>`).join('')}</div>
    <p class="center big">Otevřeno skříněk: ${Object.keys(T.open).length}</p>`);
  }
  if(T.type==='cipher'){
    const enc = caesar(t.plain, t.shift); const dec = caesar(enc, -T.guess);
    oTaskShell(`<div class="card center"><div class="muted">Zašifrovaný text</div><div style="font-size:32px;letter-spacing:6px"><b>${enc}</b></div>
     <div class="muted" style="margin-top:10px">Tvůj pokus o rozluštění</div><div style="font-size:32px;letter-spacing:6px;color:var(--gold2)"><b>${dec}</b></div></div>
    <div class="wheel"><button onclick="VKOnline.cipherMove(-1)">−</button><div class="num">${T.guess}</div><button onclick="VKOnline.cipherMove(1)">＋</button></div>
    <p class="center muted">Posun Caesarovy šifry</p>
    ${dec===t.plain ? '<button class="btn gold" onclick="VKOnline.taskDoneBtn()">'+ic('check')+' Slovo dává smysl — pokračovat</button>' : ''}`);
  }
  if(T.type==='tiles'){
    oTaskShell(`<div class="tiles">${t.order.map(n=>`<button class="tile" style="background:${['#7e2233','#31517d','#5d7d31','#d9a441','#6d3a7d','#3f6d6a'][n-1]}" onclick="VKOnline.tileTap(${n})">${T.progress>=n ? ic('check') : n}</button>`).join('')}</div>
    <p class="center big">Složeno dílků: ${T.progress} / 6</p>`);
  }
  if(T.type==='switches'){
    oTaskShell(`<div class="switchrow">${T.state.map((s,i)=>`<button class="sw ${s?'on':''}" onclick="VKOsetSw(${i})">${s?'ZAP':'VYP'}<br>${ic('bolt')}</button>`).join('')}</div>
    <button class="btn gold" onclick="VKOnline.switchCheck()">${ic('check')} Potvrdit nastavení</button>`);
  }
  if(T.type==='contradiction'){
    oTaskShell(`${t.options.map((o,i)=>`<button class="btn ${T.sel===i?'gold':'ghost'}" style="margin:6px 0" onclick="VKOnline.contraSel(${i})">${esc(o)}</button>`).join('')}
    <button class="btn gold" onclick="VKOnline.contraCheck()" ${T.sel==null?'disabled':''}>${ic('check')} Označit lež</button>`);
  }
}
window.VKOsetSw = function(i){ const T = VKO.OT; if(!T) return; T.state[i] = T.state[i] ? 0 : 1; renderOTask(); };
function oDiffTap(i){ const T = VKO.OT; const t = room(T.rid).task;
  if(t.diffs.includes(i)){ if(!T.found[i]){ T.found[i]=1; sfx('good'); T.msg='Ano — tohle nesedí!'; } }
  else { T.mistakes++; sfx('bad'); T.msg='Tohle je v obou seznamech stejné. Hledej dál.'; }
  if(Object.keys(T.found).length===t.diffs.length){ T.msg='Všechny rozdíly nalezeny!'; renderOTask(); setTimeout(oTaskDone, 700); return; }
  renderOTask(); }
function oLockCheck(){ const T = VKO.OT; const t = room(T.rid).task; const val = (byId('olockcode').value||'').trim();
  if(val===t.code){ T.msg=t.ok; renderOTask(); setTimeout(oTaskDone, 600); }
  else { sfx('bad'); T.msg='Zámek zarachotil, ale neotevřel se. Zkus nápovědu v zadání spočítat znovu.'; renderOTask(); } }
function oPairTap(side, i){ const T = VKO.OT; const t = room(T.rid).task;
  if(side==='L') T.selL = i; else T.selR = i; sfx('click');
  if(T.selL!=null && T.selR!=null){
    if(T.selL===T.selR){ T.done['L'+T.selL]=1; T.done['R'+T.selR]=1; sfx('good'); T.msg='Správná dvojice!'; }
    else { sfx('bad'); T.msg='Tohle k sobě nepatří. Barman kroutí hlavou.'; }
    T.selL = null; T.selR = null; }
  if(Object.keys(T.done).filter(k=>k[0]==='L').length===t.pairs.length){ renderOTask(); setTimeout(oTaskDone, 700); return; }
  renderOTask(); }
function oOrderTap(i){ const T = VKO.OT; const t = room(T.rid).task;
  if(i===T.progress){ T.progress++; sfx('good'); T.msg='Správně.'; }
  else { sfx('bad'); T.progress=0; T.msg='Špatné pořadí — časová osa se rozsypala. Začni znovu.'; }
  if(T.progress===t.items.length){ renderOTask(); setTimeout(oTaskDone, 700); return; } renderOTask(); }
function oTileTap(n){ const T = VKO.OT;
  if(n===T.progress+1){ T.progress++; sfx('good'); T.msg='Dílek zapadl.'; }
  else { sfx('bad'); T.progress=0; T.msg='Tenhle dílek teď nepatří na řadu. Fotografie se rozsypala.'; }
  if(T.progress===6){ renderOTask(); setTimeout(oTaskDone, 700); return; } renderOTask(); }
function oGridTap(i){ const T = VKO.OT; const t = room(T.rid).task; if(T.open[i]) return; T.open[i]=1;
  if(i===t.target){ sfx('find'); T.msg='Tady je! Skříňka skrývala víc, než měla.'; renderOTask(); setTimeout(oTaskDone, 800); return; }
  sfx('click'); T.msg = t.funny[Object.keys(T.open).length % t.funny.length]; renderOTask(); }
function oCipherMove(d){ const T = VKO.OT; T.guess = (T.guess + d + ALPHA.length) % ALPHA.length; sfx('click'); renderOTask(); }
function oSwitchCheck(){ const T = VKO.OT; const t = room(T.rid).task;
  if(JSON.stringify(T.state)===JSON.stringify(t.target)){ T.msg='Rozvodna souhlasí se schématem.'; renderOTask(); setTimeout(oTaskDone, 600); }
  else { sfx('bad'); T.msg='Někde je přepínač špatně. Schéma: ZAP – VYP – ZAP – ZAP – VYP.'; renderOTask(); } }
function oContraSel(i){ const T = VKO.OT; T.sel = i; renderOTask(); }
function oContraCheck(){ const T = VKO.OT; const t = room(T.rid).task;
  if(T.sel===t.correct){ T.msg='Přesně tak — tahle výpověď lže.'; renderOTask(); setTimeout(oTaskDone, 600); }
  else { sfx('bad'); T.msg='Tahle výpověď důkazu neodporuje. Zkus jinou.'; renderOTask(); } }
function oPlaySequence(){ const T = VKO.OT; if(!T) return; T.phase='show'; T.input=[]; renderOTask();
  let i = 0;
  const iv = setInterval(()=>{
    if(!VKO.OT){ clearInterval(iv); return; }
    document.querySelectorAll('.pad').forEach(p=>p.classList.remove('lit'));
    if(i >= T.seq.length){ clearInterval(iv); T.phase='input'; renderOTask(); return; }
    const el = byId('opad' + T.seq[i]);
    if(el){ el.classList.add('lit'); beep(300 + T.seq[i]*120, 0.18, 'square', 0.05); }
    i++;
  }, 620); }
function oPadTap(i){ const T = VKO.OT; if(!T || T.phase!=='input') return;
  const el = byId('opad' + i);
  if(el){ el.classList.add('lit'); setTimeout(()=>el.classList.remove('lit'), 220); }
  beep(300 + i*120, 0.15, 'square', 0.05);
  T.input.push(i);
  const k = T.input.length - 1;
  if(T.input[k] !== T.seq[k]){ sfx('bad'); T.msg='Špatná kontrolka. Promítačka ti sekvenci ukáže znovu.'; T.input=[]; renderOTask(); setTimeout(oPlaySequence, 800); return; }
  if(T.input.length === T.seq.length){ T.msg='Sekvence sedí na jedničku!'; renderOTask(); setTimeout(oTaskDone, 600); return; }
  renderOTask(); }

/* ---------------- výslechy (online) ---------------- */
function renderOSuspects(){
  $app.innerHTML = oTopBar() + `<h2 style="color:var(--gold2)">${ic('masks')} Podezřelí</h2>
  <p class="big">Každý má motiv, alibi i tajemství. Vrahova výpověď obsahuje lež, kterou vyvrací klíčový důkaz. Výslechy vede každý sám na svém telefonu.</p>
  ${SUSPECTS.map(sp=>{
    const asked = ((myRec().asked||{})[sp.id]||[]).length;
    const conf = !!((myRec().confront||{})[sp.id]);
    return `<button class="pick" onclick="VKOnline.openSuspect('${sp.id}')">
     ${avaHTML(sp)}
     <span><span class="nm">${esc(sp.name)}</span><br><span class="rl">${esc(sp.role)}</span><br>
     <span class="muted">Moje otázky: ${asked}/3 ${conf?'· konfrontován(a) '+ic('check'): ''}</span></span></button>`;}).join('')}
  <button class="btn ghost" onclick="VKOnline.nav('hub')">← Zpět do vyšetřování</button>`
  + oNavHTML('suspects');
}
function openSuspect(sid){ VKO.ui.susId = sid; VKO.ui.view = 'suspect'; renderOSuspect(); }
function renderOSuspect(){
  const sid = VKO.ui.susId; const sp = sus(sid); const v = variant();
  const qs = v.interrogations[sp.id] || [];
  const asked = (myRec().asked||{})[sp.id] || [];
  const d = det(myDetId() || 'adam');
  const hasKey = !!VKO.R.claims[v.keyEvidence];
  const conf = !!((myRec().confront||{})[sp.id]);
  $app.innerHTML = oTopBar() + `
  <div class="stage" style="min-height:230px"><div class="scene-bg ${conf?'scene-story-confront':'scene-foyer'}"></div>
    ${figHTML(sp, esc(sp.name), '', 'left:50%')}
    <div class="stage-caption">${esc(sp.desc)}</div></div>
  ${asked.map(qi=>`<div class="bubble me"><span class="who">${esc(VKO.me.name)} (${esc(d.name)})</span>${esc(qs[qi].q)}</div>
    <div class="bubble"><span class="who">${esc(sp.name)}</span>${esc(qs[qi].a)}</div>`).join('')}
  ${qs.map((q,qi)=> asked.includes(qi) ? '' : `<button class="btn" style="margin:6px 0" onclick="VKOnline.askQ(${qi})">${ic('chat')} ${esc(q.q)}</button>`).join('')}
  ${asked.length>=3 && !conf && hasKey ? `<button class="btn gold" onclick="VKOnline.confront('${sp.id}')">${ic('scales')} Konfrontovat s klíčovým důkazem</button>` : ''}
  ${asked.length>=3 && !hasKey ? `<p class="center muted">Konfrontace se odemkne, až tým zajistí klíčový důkaz případu.</p>` : ''}
  ${d.id==='nina' && (myRec().ninaUsed||0)<2 ? `<button class="btn ghost" onclick="VKOnline.nina('${sp.id}')">${ic('eye')} Detektor lži (zbývá ${2-(myRec().ninaUsed||0)}×)</button>` : ''}
  ${conf ? `<div class="bubble"><span class="who">Konfrontace</span>${esc(v.confront[sp.id])}</div>` : ''}
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="VKOnline.nav('suspects')">← Zpět na podezřelé</button>`
  + oNavHTML('suspects');
  $app.scrollTop = $app.scrollHeight;
}
async function askQ(qi){
  const sid = VKO.ui.susId;
  const asked = [ ...(((myRec().asked||{})[sid]) || []), qi ];
  await rr('players/' + VKO.me.key + '/asked/' + sid).set(asked);
  sfx('click');
  if(asked.length===3 && !(myRec().askedPaid||{})[sid]){
    await rr('players/' + VKO.me.key + '/askedPaid/' + sid).set(true);
    addPoints(20); toast('Výslech dokončen (+20 bodů).');
  }
  pushAction({ type:'note', text: VKO.me.name + ' vyslechl(a): ' + sus(sid).name + '.' });
  renderOSuspect();
}
function ninaCheckOnline(sid){
  const used = myRec().ninaUsed || 0;
  rr('players/' + VKO.me.key + '/ninaUsed').set(used + 1).catch(()=>{});
  sfx('find');
  if(sid === variant().murderer) toast('Nina tiše: „Tenhle člověk lže. Jedna z jeho výpovědí nesedí — najdi důkaz, který ji vyvrátí."', 4600);
  else toast('Nina tiše: „Výpovědi téhle osoby sedí. Strach ano, lež ne."', 4200);
}
async function confrontOnline(sid){
  await rr('players/' + VKO.me.key + '/confront/' + sid).set(true);
  sfx('thunder');
  if(sid === variant().murderer && !(myRec().confrontPaid||{})[sid]){
    await rr('players/' + VKO.me.key + '/confrontPaid/' + sid).set(true);
    addPoints(100); toast('Průlom! Konfrontace vraha (+100 bodů).');
    pushAction({ type:'note', text: VKO.me.name + ' konfrontoval(a) vraha s klíčovým důkazem!' });
  }
  renderOSuspect();
}

/* ---------------- inventář (online) ---------------- */
function renderOItems(){
  const ids = Object.keys(VKO.R.claims||{});
  const v = variant();
  $app.innerHTML = oTopBar() + `<h2 style="color:var(--gold2)">${ic('case')} Inventář — týmové důkazy</h2>
  ${ids.length ? ids.map(id=>{
    const rid = id.replace('ev_',''); const ev = v.evidence[rid]; const c = VKO.R.claims[id];
    return `<div class="card"><h3>${ic(iconFor(ev.icon))} ${esc(ev.name)} ${ev.key?'<span class="chip">klíčová stopa</span>':''}</h3>
    <p class="big" style="margin:0">${esc(ev.desc)}</p><div class="muted">Místo nálezu: ${esc(room(rid).name)} · zajistil(a) ${esc(c.name)}</div></div>`;}).join('')
   : '<div class="card big center">Zatím prázdno. Důkazy čekají v místnostech kina — první, kdo je zajistí, je má pro celý tým.</div>'}
  <button class="btn ghost" onclick="VKOnline.nav('hub')">← Zpět do vyšetřování</button>` + oNavHTML('items');
}

/* ---------------- důkazní nástěnka 2.0 (online, sdílená) ---------------- */
const O_SLOTS = [[2,3],[35,3],[68,3],[2,36],[35,36],[68,36],[2,69],[35,69],[68,69],[18,52],[52,52]];
function renderOBoard(){
  const ids = Object.keys(VKO.R.claims||{});
  const v = variant();
  const board = VKO.R.board || {};
  const links = Array.isArray(board.links) ? board.links : Object.values(board.links || {});
  const assign = board.assign || {};
  const pos = {}; ids.forEach((id,i)=> pos[id] = O_SLOTS[i % O_SLOTS.length]);
  const lines = links.map(l=>{ const a = pos[l.a], b = pos[l.b]; if(!a || !b) return '';
    return `<line x1="${a[0]+15}" y1="${a[1]+9}" x2="${b[0]+15}" y2="${b[1]+9}" stroke="#c21740" stroke-width="0.8"/>`; }).join('');
  const sel = VKO.ui.boardSel;
  $app.innerHTML = oTopBar() + `<h2 style="color:var(--gold2)">${ic('pin')} Důkazní nástěnka týmu</h2>
  <p class="big">Společná pro všechny telefony. Klepni na dvě karty a propoj je červeným provázkem. V detailu karty přiřadíš důkaz podezřelému.</p>
  ${ids.length ? `<div class="board"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>
    ${ids.map(id=>{ const ev = v.evidence[id.replace('ev_','')]; const p = pos[id];
      return `<div class="bcard ${sel===id?'sel':''}" style="left:${p[0]}%;top:${p[1]}%" onclick="VKOnline.boardTap('${id}')"><span class="pin"></span><b>${ic(iconFor(ev.icon))} ${esc(ev.name)}</b>${esc(ev.desc.slice(0,60))}…${assign[id]?`<span class="tag">${esc(sus(assign[id]).name)}</span>`:''}</div>`;}).join('')}
   </div>` : '<div class="card big center">Nástěnka je prázdná. Nejdřív zajisti nějaký důkaz.</div>'}
  ${sel && VKO.R.claims[sel] ? boardDetailHTMLOnline(sel) : ''}
  <div class="card"><h3>Časová osa večera</h3>
   <p class="big" style="margin:0">19:40 příchod hostů · 20:05 začátek filmu · 21:02 poslední hovor producenta · <b>21:14 výpadek světel a vražda</b> · 21:20 nález těla · 21:30 příjezd policie</p></div>
  <button class="btn ghost" onclick="VKOnline.nav('hub')">← Zpět do vyšetřování</button>` + oNavHTML('board');
}
function boardDetailHTMLOnline(id){
  const v = variant(); const ev = v.evidence[id.replace('ev_','')];
  const assign = (VKO.R.board||{}).assign || {};
  return `<div class="card"><h3>${ic(iconFor(ev.icon))} ${esc(ev.name)}</h3><p class="big">${esc(ev.desc)}</p>
  <label class="lbl">Přiřadit podezřelému</label>
  <select onchange="VKOnline.boardAssign('${id}', this.value)">
    <option value="">— nepřiřazeno —</option>
    ${SUSPECTS.map(sp=>`<option value="${sp.id}" ${assign[id]===sp.id?'selected':''}>${esc(sp.name)}</option>`).join('')}
  </select>
  <div style="height:8px"></div>
  <button class="btn small ghost" onclick="VKOnline.boardClose()">Zavřít detail</button></div>`;
}
async function boardTap(id){
  const sel = VKO.ui.boardSel;
  if(sel && sel !== id){
    const rawLinks = ((VKO.R.board||{}).links) || [];
    const links = [ ...(Array.isArray(rawLinks) ? rawLinks : Object.values(rawLinks)) ];
    const ex = links.findIndex(l => (l.a===sel && l.b===id) || (l.a===id && l.b===sel));
    if(ex >= 0) links.splice(ex, 1); else { links.push({a: sel, b: id}); sfx('find'); }
    VKO.ui.boardSel = null;
    await rr('board/links').set(links);
    renderOBoard(); return;
  }
  VKO.ui.boardSel = (sel === id) ? null : id;
  renderOBoard();
}
async function boardAssign(id, susId){
  const assign = { ...(((VKO.R.board||{}).assign) || {}) };
  if(susId) assign[id] = susId; else delete assign[id];
  await rr('board/assign').set(assign);
  renderOBoard();
}
function boardClose(){ VKO.ui.boardSel = null; renderOBoard(); }

/* ---------------- zápisník (online) ---------------- */
function renderONotebook(){
  const acts = Object.entries(VKO.R.actions||{}).map(([id,a])=>a).sort((x,y)=>(x.at||0)-(y.at||0)).slice(-30).reverse();
  let theory = ''; try{ theory = localStorage.getItem('vk_theory_' + VKO.me.code) || ''; }catch(e){}
  $app.innerHTML = oTopBar() + `<h2 style="color:var(--gold2)">${ic('notebook')} Zápisník</h2>
  <div class="card"><h3>Moje údaje</h3>
   <p class="big" style="margin:0">Místnost <b>${esc(VKO.me.code)}</b> · návratový kód <b style="letter-spacing:.25em">${esc(VKO.me.rc)}</b><br>
   <span class="muted">Po obnovení stránky se vrátíš automaticky. Z jiného telefonu použij návratový kód.</span></p></div>
  <div class="card"><h3>Tvoje teorie (jen tvůj telefon)</h3>
   <input type="text" id="otheory" maxlength="120" placeholder="Např.: Vrah znal rozvodnu…" value="${esc(theory)}">
   <div style="height:8px"></div>
   <button class="btn small" onclick="VKOnline.saveTheory()">${ic('save')} Uložit teorii</button>
   <div style="height:8px"></div>
   <button class="btn small ghost" onclick="VKOnline.hint()">${ic('compass')} Nápověda velitele vyšetřování</button></div>
  <div class="card"><h3>Průběh vyšetřování týmu</h3>
   ${acts.length ? acts.map(a=>`<div class="feeditem">• ${esc(a.text || '')}</div>`).join('') : '<p class="muted">Zatím žádné záznamy.</p>'}
  </div>
  <button class="btn ghost" onclick="VKOnline.nav('hub')">← Zpět do vyšetřování</button>` + oNavHTML('notebook');
}
function saveTheory(){ try{ localStorage.setItem('vk_theory_' + VKO.me.code, byId('otheory').value || ''); }catch(e){} sfx('good'); toast('Teorie uložena.'); }

/* ---------------- finální obvinění (online, tajné) ---------------- */
function accuseStorageKey(){ return 'vk_acc_' + VKO.me.code + '_' + VKO.me.key; }
function renderAccuse(){
  const ps = playerList();
  const mode5 = (VKO.R.meta.pCount || ps.length) >= 5;
  if(myRec().accused){
    VKO.ui.editing = false;
    $app.innerHTML = oTopBar() + `<h2 class="center" style="color:var(--gold2)">${ic('scales')} Obvinění je uzamčeno</h2>
    <div class="card center"><p class="big">Tvoje volba je zapečetěná otiskem — ani hostitel ji teď nevidí. Zveřejní se sama až při odhalení, přesně tak, jak jsi ji zadal(a).</p></div>
    <div class="card"><h3>Kdo už obvinil</h3>
    ${ps.map(p=>`<div class="prow"><span class="pdot ${isPresent(p)?'on':''}"></span><div class="pinfo"><b>${esc(p.name)}</b>${p.key===VKO.me.key?' (ty)':''}</div><span>${p.accused?ic('lock')+' obviněno':ic('hourglass')+' ještě volí'}</span></div>`).join('')}
    </div>
    ${VKO.me.isHost ? `<button class="btn gold" onclick="VKOnline.forceReveal()">${ic('scales')} Odhalit (i bez chybějících)</button><p class="kbd-hint">Jakmile obviní všichni, odhalení se spustí samo. Tlačítko je pro případ, že někdo z hráčů vypadl.</p>` : `<div class="card center big">Čeká se na ostatní hráče a odhalení…</div>`}
    ${hostStaleBanner()}
    <button class="btn ghost" onclick="VKOnline.leave(false)">← Zpět do menu (partie běží dál)</button>`
    + oNavHTML('hub');
    return;
  }
  if(!VKO.accuseDraft) VKO.accuseDraft = { culprit:null, motive:null, evidence:null };
  VKO.ui.editing = true;
  const a = VKO.accuseDraft;
  const v = variant();
  $app.innerHTML = `<h2 class="center" style="color:var(--gold2)">${ic('scales')} Tajné obvinění</h2>
  <p class="center big">${esc(VKO.me.name)}, teď rozhoduješ sám (sama) za sebe.<br><span class="muted">Volba se zapečetí otiskem — nikdo ji neuvidí před odhalením a nejde změnit.</span></p>
  <label class="lbl">${mode5 ? 'Kdo z hráčů je tajný vrah?' : 'Kdo je vrah?'}</label>
  ${mode5
    ? ps.map(p=>`<button class="pick ${a.culprit===p.key?'sel':''}" onclick="VKOnline.accusePick('culprit','${p.key}')">
        ${avaHTML(det(p.detId||'adam'))}
        <span><span class="nm">${esc(p.name)}</span><br><span class="rl">${esc(det(p.detId||'adam').name)}</span></span></button>`).join('')
    : SUSPECTS.map(sp=>`<button class="pick ${a.culprit===sp.id?'sel':''}" onclick="VKOnline.accusePick('culprit','${sp.id}')">
        ${avaHTML(sp)}<span><span class="nm">${esc(sp.name)}</span><br><span class="rl">${esc(sp.role)}</span></span></button>`).join('')}
  <label class="lbl">Jaký byl motiv?</label>
  ${v.motives.map(m=>`<button class="pick ${a.motive===m.id?'sel':''}" onclick="VKOnline.accusePick('motive','${m.id}')"><span class="big">${esc(m.text)}</span></button>`).join('')}
  <label class="lbl">Který důkaz je klíčový?</label>
  ${Object.keys(VKO.R.claims||{}).map(id=>{ const ev = v.evidence[id.replace('ev_','')];
    return `<button class="pick ${a.evidence===id?'sel':''}" onclick="VKOnline.accusePick('evidence','${id}')"><span class="big">${ic(iconFor(ev.icon))} ${esc(ev.name)}</span></button>`;}).join('')}
  <div style="height:12px"></div>
  <button class="btn gold" ${a.culprit && a.motive && a.evidence ? '' : 'disabled'} onclick="VKOnline.accuseSubmit()">${ic('lock')} Uzamknout obvinění</button>
  ${hostStaleBanner()}`;
  goTop();
}
function accusePick(field, val){ VKO.accuseDraft[field] = val; sfx('click'); renderAccuse(); }
async function accuseSubmit(){
  const a = VKO.accuseDraft; if(!a || !a.culprit || !a.motive || !a.evidence) return;
  const salt = rnd(12);
  const commit = await sha256(a.culprit + ':' + a.motive + ':' + a.evidence + ':' + salt);
  const record = { culprit: a.culprit, motive: a.motive, evidence: a.evidence, salt };
  try{ localStorage.setItem(accuseStorageKey(), JSON.stringify(record)); }catch(e){}
  // záloha do vlastního soukromého uzlu (čtu ji jen já přes svůj token)
  VKO.db.ref('rooms/' + VKO.me.code + '/pvt/' + VKO.me.token).update({ accusation: record }).catch(()=>{});
  await rr('accuseCommit/' + VKO.me.key).set(commit);
  await rr('players/' + VKO.me.key + '/accused').set(true);
  VKO.accuseDraft = null; VKO.ui.editing = false;
  sfx('click');
  toast('Obvinění uzamčeno a zapečetěno.');
  renderAccuse();
}
async function publishReveal(){
  const vault = loadVault();
  const v = variant();
  let sol;
  if(vault && vault.variantId === (v && v.id)){
    sol = { murderer: vault.murderer, motiveId: vault.motiveId, keyEvidence: vault.keyEvidence,
      variantId: vault.variantId, salt: vault.salt, playerMurderer: vault.playerMurderer || null,
      roles: vault.assignments || null, unverified: false };
  } else {
    sol = { murderer: v.murderer, motiveId: v.motiveId, keyEvidence: v.keyEvidence,
      variantId: v.id, salt: null, playerMurderer: null, roles: null, unverified: true };
  }
  await rr('solution').set(sol);
  await rr('meta/phase').set('reveal');
  pushAction({ type:'note', text: 'Vrah je odhalen!' });
}
async function publishMyAccusation(){
  let rec = null;
  try{ rec = JSON.parse(localStorage.getItem(accuseStorageKey()) || 'null'); }catch(e){}
  if(!rec && VKO.myPvt && VKO.myPvt.accusation) rec = VKO.myPvt.accusation;
  if(!rec) return;
  const existing = (VKO.R.accusations || {})[VKO.me.key];
  if(existing) return;
  await rr('accusations/' + VKO.me.key).set(rec);
}

/* ---------------- odhalení a výsledky ---------------- */
async function verifyAll(){
  const sol = VKO.R.solution; if(!sol) return;
  const out = { sol: null, commits: {}, roles: null };
  if(sol.salt && VKO.R.meta.solHash){
    out.sol = (await sha256(sol.variantId + ':' + sol.murderer + ':' + sol.motiveId + ':' + sol.keyEvidence + ':' + sol.salt)) === VKO.R.meta.solHash;
  }
  const accs = VKO.R.accusations || {}; const commits = VKO.R.accuseCommit || {};
  for(const k of Object.keys(accs)){
    const a = accs[k];
    if(commits[k]) out.commits[k] = (await sha256(a.culprit + ':' + a.motive + ':' + a.evidence + ':' + a.salt)) === commits[k];
  }
  if(sol.roles && sol.salt){
    out.roles = {};
    for(const k of Object.keys(sol.roles)){
      out.roles[k] = (await sha256(sol.roles[k] + ':' + k + ':' + sol.salt)) === ((VKO.R.roleHash || {})[k] || null);
    }
  }
  const changed = JSON.stringify(out) !== JSON.stringify(VKO.verify || {});
  VKO.verify = out;
  if(changed && VKO.R && VKO.R.meta && VKO.R.meta.phase==='reveal' && !VKO.ui.editing) renderReveal();
}
function renderReveal(){
  const sol = VKO.R.solution;
  if(!sol){ $app.innerHTML = oTopBar() + `<div class="card center big">⏳ Odhalení se připravuje…</div>` + oNavHTML('hub'); return; }
  const v = variant(); const murderer = sus(sol.murderer);
  const ps = playerList();
  const mode5 = !!sol.playerMurderer;
  const accs = VKO.R.accusations || {};
  const ver = VKO.verify || { commits:{ } };
  const results = ps.map(p=>{
    const a = accs[p.key] || {}; let bonus = 0; const rows = [];
    const culpritOk = mode5 ? (a.culprit === sol.playerMurderer) : (a.culprit === sol.murderer);
    if(a.culprit){
      if(culpritOk){ let b = 300; if(p.detId==='adam') b += 150; bonus += b; rows.push(['Pachatel', true, b]); }
      else rows.push(['Pachatel', false, 0]);
    } else rows.push(['Neobvinil(a) včas', false, 0]);
    if(a.motive === sol.motiveId){ bonus += 150; rows.push(['Motiv', true, 150]); } else if(a.motive) rows.push(['Motiv', false, 0]);
    if(a.evidence === sol.keyEvidence){ bonus += 150; rows.push(['Klíčový důkaz', true, 150]); } else if(a.evidence) rows.push(['Klíčový důkaz', false, 0]);
    return { p, bonus, rows, total: (p.points||0) + bonus, commitOk: ver.commits[p.key] };
  });
  let murdererEscaped = false;
  if(mode5){
    murdererEscaped = !results.some(r => r.p.key !== sol.playerMurderer && accs[r.p.key] && accs[r.p.key].culprit === sol.playerMurderer);
    if(murdererEscaped){
      const mr = results.find(r => r.p.key === sol.playerMurderer);
      if(mr){ mr.bonus += 500; mr.total += 500; mr.rows.push(['Vrah unikl odhalení', true, 500]); }
    }
  }
  const ranked = results.slice().sort((x,y)=>y.total - x.total);
  const foundCounts = {};
  Object.values(VKO.R.claims||{}).forEach(c => { foundCounts[c.by] = (foundCounts[c.by]||0) + 1; });
  const teamKey = Object.keys(foundCounts).sort((a,b)=>foundCounts[b]-foundCounts[a])[0];
  const teamPlayer = teamKey ? ps.find(p=>p.key===teamKey) : null;
  if(!VKO.revealSaved){
    VKO.revealSaved = true;
    try{
      const arch = JSON.parse(localStorage.getItem('vk_archive') || '[]');
      arch.push({ date: new Date().toLocaleDateString('cs-CZ'), variant: v.title, murderer: murderer.name,
        winner: ranked[0].p.name, players: ranked.map(r=>({ name: r.p.name, points: r.total })) });
      localStorage.setItem('vk_archive', JSON.stringify(arch.slice(-30)));
    }catch(e){}
    musicStop(); sfx('thunder');
  }
  const pmRec = mode5 ? ps.find(p=>p.key===sol.playerMurderer) : null;
  $app.innerHTML = `
  <div class="stage" style="min-height:250px"><div class="scene-bg scene-story-reveal"></div>
    ${figHTML(murderer, esc(murderer.name), '', 'left:50%')}
    <div class="stage-caption">${ic('bell')} <b>Odhalení:</b> vrahem z příběhu je ${esc(murderer.name)}, ${esc(murderer.role)}!</div></div>
  ${sol.unverified ? `<div class="card"><p class="big" style="margin:0">ℹ️ Původní hostitel se nevrátil, takže řešení bylo obnoveno ze záložních dat případu a nelze ho ověřit proti zapečetěnému otisku.</p></div>`
    : ver.sol === true ? `<div class="card"><p class="big" style="margin:0">${ic('lock')} Řešení je ověřené — souhlasí se zapečetěným otiskem z startu partie. Hostitel ho nemohl cestou změnit.</p></div>`
    : ver.sol === false ? `<div class="card"><p class="big" style="margin:0">${ic('warn')} Pozor: zveřejněné řešení NESOUHLASÍ se zapečetěným otiskem z startu partie.</p></div>`
    : `<div class="card"><p class="big" style="margin:0">⏳ Ověřování zapečetěného otisku řešení…</p></div>`}
  ${mode5 && pmRec ? `<div class="rolecard"><div class="bigicon sm">${ic('dagger')}</div>
    <p class="big" style="margin:4px 0"><b>Tajným vrahem mezi hráči byl(a): ${esc(pmRec.name)}</b></p>
    <p class="muted" style="margin:0">${murdererEscaped ? 'Nikdo z detektivů ho (ji) správně neobvinil — vrah unikl a bere bonus 500 bodů!' : 'Detektivové ho (ji) odhalili. Dobrá práce, týme!'}</p></div>` : ''}
  <div class="bubble"><span class="who">Velitel vyšetřování</span>${esc(v.explanation)}</div>
  <div class="card"><h3>${ic('trophy')} Konečné pořadí</h3>
  <table class="rank"><tr><th>#</th><th>Detektiv</th><th>Body</th></tr>
  ${ranked.map((r,i)=>`<tr><td>${i+1}.</td><td><b>${esc(r.p.name)}</b>${r.commitOk===false?' '+ic('warn'):''}<br><span class="muted">${esc(det(r.p.detId||'adam').name)} · pátrání ${r.p.points||0} + dedukce ${r.bonus}</span></td><td><b>${r.total}</b></td></tr>`).join('')}
  </table>
  ${teamPlayer ? `<p class="big" style="margin:8px 0 0">${ic('users')} Týmový hráč případu: <b>${esc(teamPlayer.name)}</b> (${foundCounts[teamKey]} zajištěných důkazů)</p>` : ''}
  <p class="muted" style="margin:6px 0 0">${ic('warn')} u jména znamená, že zveřejněné obvinění nesouhlasí s jeho zapečetěným otiskem.</p>
  </div>
  ${results.map(r=>`<div class="card"><h3>${esc(r.p.name)} — dedukce</h3>
    ${r.rows.map(row=>`<p class="big" style="margin:3px 0">${row[1]?ic('check'):ic('x')} ${row[0]} ${row[1] && row[2] ? ' +' + row[2] + ' b.' : ''}</p>`).join('')}</div>`).join('')}
  <p class="center stars">✦ ✦ ✦</p>
  <button class="btn gold" onclick="VKOnline.leave(false)">${ic('home')} Zpět do hlavního menu</button>
  <div style="height:10px"></div>
  <button class="btn ghost" onclick="VKOnline.leave(true)">Opustit místnost natrvalo</button>`;
  goTop();
  verifyAll();
}

/* ---------------- veřejné API pro onclick ---------------- */
window.VKOnline = {
  showLobby: showOnlineLobby,
  resume: resumeSession, forget: forgetSession,
  create: createRoom, join: joinRoom, rejoin: rejoinRoom,
  leave: leaveRoom, copyLink, pickDet: pickDetective,
  start: hostStart, takeHost: takeHost, introNext,
  nav: oNav, enterRoom, searchSpot, secretSpot, evidenceSpot,
  startTask: startOTask, taskExit, taskDoneBtn: oTaskDone,
  diffTap: oDiffTap, lockCheck: oLockCheck, pairTap: oPairTap, orderTap: oOrderTap,
  tileTap: oTileTap, gridTap: oGridTap, cipherMove: oCipherMove, switchCheck: oSwitchCheck,
  contraSel: oContraSel, contraCheck: oContraCheck, playSeq: oPlaySequence, padTap: oPadTap,
  openSuspect, askQ, nina: ninaCheckOnline, confront: confrontOnline,
  boardTap, boardAssign, boardClose, saveTheory,
  hint: commanderHint, helpAsk, helpGive, askAccuse, startAccuse,
  accusePick, accuseSubmit, forceReveal: publishReveal
};
})();
