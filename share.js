'use strict';
/* CIF 2.0 — Partage de fiches entre collègues par QR code
   Écran à écran, sans réseau ni fichier. Les photos ne sont pas transmises.
   Le contenu du QR est compressé puis chiffré (AES-GCM) avec la clé de partage du service. */
(function(){
/* Bibliothèques QR (open source, MIT / Apache-2.0), téléchargées une seule fois puis gardées
   hors ligne. Leur empreinte SHA-256 est vérifiée : un fichier modifié est refusé. */
const LIBS = [
  {k:'qrgen', g:'qrcode', h:'18ae399f81182bc9de916e9c77b195df20cc58d6f2d55a62b085a299f1bf1780',
   u:['https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','https://unpkg.com/qrcode-generator@1.4.4/qrcode.js']},
  {k:'jsqr', g:'jsQR', h:'bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859',
   u:['https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js','https://unpkg.com/jsqr@1.4.0/dist/jsQR.js']}
];
const hex = b => [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function fetchLib(l){
  for (const u of l.u) {
    try { const r = await fetch(u, {cache:'no-cache'}); if (!r.ok) continue;
      const t = await r.text(); if (hex(await crypto.subtle.digest('SHA-256', te.encode(t))) === l.h) return t; } catch {}
  }
  throw new Error('lib');
}
let libsP = null;
function ensureLibs(){
  if (window.qrcode && window.jsQR) return Promise.resolve();
  return libsP ||= (async ()=>{
    let c = await dbGet('meta','qrlib').catch(()=>null) || {};
    let changed = false;
    // v3.9.9 : l'empreinte est revérifiée à chaque chargement, pas seulement au téléchargement
    for (const l of LIBS) if (typeof c[l.k] !== 'string' || hex(await crypto.subtle.digest('SHA-256', te.encode(c[l.k]))) !== l.h) { c[l.k] = await fetchLib(l); changed = true; }
    if (changed) await dbPut('meta', c, 'qrlib');
    for (const l of LIBS) if (!window[l.g]) await new Promise((res,rej)=>{
      const s = document.createElement('script'); s.src = URL.createObjectURL(new Blob([c[l.k]], {type:'text/javascript'}));
      s.onload = ()=>{ URL.revokeObjectURL(s.src); res(); }; s.onerror = rej; document.head.appendChild(s);
    });
  })().catch(e=>{ libsP = null; throw e; });
}
const libErr = () => toast('Connexion nécessaire une seule fois pour installer le module QR');

/* ---------- Encodage d'une fiche ---------- */
/* v3.9.9 : la clé du QR n'est plus dans le code (public) de l'appli. C'est une clé de 256 bits tirée au hasard, commune au service,
   rangée dans les données chiffrées de SERVICE 2.0 et, sur le téléphone, chiffrée avec la clé des fiches (cifFicheKey, service2.js).
   Une photo de l'écran est donc illisible pour qui n'est pas relié à SERVICE 2.0. Le QR est daté : refusé après 5 minutes. */
const MAGIC = [0x43,0x49,0x46,0x32], OLD = [0x43,0x49,0x46,0x31]; // « CIF2 » ; « CIF1 » = ancien format, refusé
const TTL = 5*60e3, SKEW = 2*60e3, MAXOUT = 200e3;
const no = m => Object.assign(new Error(m), {say:true});
async function pipe(bytes, stream){ return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
/* décompression bornée : un QR piégé ne peut pas remplir la mémoire */
async function unpipe(bytes){
  const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = []; let n = 0;
  for (;;) { const {done, value} = await rd.read(); if (done) break; n += value.length; if (n > MAXOUT) { rd.cancel().catch(()=>{}); throw no('QR code refusé : contenu trop volumineux'); } out.push(value); }
  const u = new Uint8Array(n); let k = 0; for (const p of out) { u.set(p, k); k += p.length; } return u;
}
/* v3.9.9 : une fiche reçue n'est jamais prise telle quelle. Identifiants : lettres, chiffres, tirets ; textes : sans balises et bornés ;
   listes et profondeur bornées. Rien de ce qu'elle contient ne peut être interprété comme du code. */
const okId = v => typeof v === 'string' && /^[\w-]{4,64}$/.test(v);
function clean(v, d = 0){
  if (typeof v === 'string') return v.slice(0, 5000).replace(/</g, '‹').replace(/>/g, '›').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
  if (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v))) return v;
  if (!v || typeof v !== 'object' || d > 4) return undefined;
  if (Array.isArray(v)) return v.slice(0, 40).map(x=>clean(x, d + 1)).filter(x=>x !== undefined);
  const o = {};
  for (const [k, x] of Object.entries(v).slice(0, 200)) {
    if (!/^[A-Za-z]\w{0,39}$/.test(k) || k === 'constructor' || k === 'prototype') continue;
    let c = clean(x, d + 1); if (c === undefined) continue;
    if (typeof c === 'string' && /id$/i.test(k)) { if (!okId(c)) continue; }   // identifiants (fiche, groupe…) : placés dans des attributs
    else if (typeof c === 'string' && /^(type|sexe|docMode|pays|docPays|adrPays)$/.test(k)) c = c.replace(/["'`=]/g, '').slice(0, 40);
    o[k] = c;
  }
  return o;
}
function cleanFiche(d){
  if (!d || typeof d !== 'object' || Array.isArray(d) || !okId(d.id)) return null;
  const f = clean(d); for (const k of SKIP) delete f[k];
  f.type = f.type === 'CIF' ? 'CIF' : 'CI';
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(f.dateHeure || '')) delete f.dateHeure;
  f.vehicules = (Array.isArray(f.vehicules) ? f.vehicules : []).filter(v=>v && typeof v === 'object' && !Array.isArray(v)).slice(0, 10);
  if (f.vehRef && (typeof f.vehRef !== 'object' || Array.isArray(f.vehRef))) delete f.vehRef;
  if (f.createdAt && typeof f.createdAt !== 'number') delete f.createdAt;
  return f;
}
const SKIP = new Set(['photos','status','archivedAt','updatedAt','recu','obsOk']);
function slim(f){
  const o = {};
  for (const [k,v] of Object.entries(f)) {
    if (SKIP.has(k) || v === '' || v == null || v === false) continue;
    if (k === 'vehicules') { const vs = v.map(x=>Object.fromEntries(Object.entries(x).filter(([,y])=>y))).filter(x=>Object.keys(x).length); if (vs.length) o.vehicules = vs; continue; }
    o[k] = v;
  }
  return o;
}
async function encode(f){   // une fiche, ou une liste de fiches (v3.9.13)
  const key = await window.cifFicheKey();
  const z = await pipe(te.encode(JSON.stringify(Array.isArray(f) ? {at:Date.now(), l:f.map(slim)} : {at:Date.now(), f:slim(f)})), new CompressionStream('deflate-raw'));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:new Uint8Array(MAGIC)}, key, z));
  const out = new Uint8Array(4 + 12 + ct.length); out.set(MAGIC); out.set(iv, 4); out.set(ct, 16);
  return out;
}
async function decode(bytes){
  if (bytes.length < 30) return null;
  if (OLD.every((m,i)=>bytes[i]===m)) throw no('Ton collègue a une ancienne version de CIF : il doit la mettre à jour, puis réafficher le QR code');
  if (MAGIC.some((m,i)=>bytes[i]!==m)) return null;
  const open = k => crypto.subtle.decrypt({name:'AES-GCM', iv:bytes.slice(4,16), additionalData:new Uint8Array(MAGIC)}, k, bytes.slice(16));
  let pt; try { pt = await open(await window.cifFicheKey()); }
  catch (e) { if (e.say) throw e;   // clé changée depuis la dernière lecture : on la relit une fois
    try { pt = await open(await window.cifFicheKey(true)); } catch (x) { throw x.say ? x : no('Ce QR code ne vient pas d\'un collègue relié à SERVICE 2.0'); } }
  const o = JSON.parse(td.decode(await unpipe(new Uint8Array(pt)))), age = Date.now() - (+o.at || 0);
  if (age > TTL) throw no('QR code expiré (valable 5 minutes) : demande à ton collègue de le réafficher');
  if (age < -SKEW) throw no('Heure différente entre les deux téléphones : règle l\'heure automatique');
  if (Array.isArray(o.l)) return o.l.slice(0, MAXF).map(cleanFiche).filter(Boolean);
  return cleanFiche(o.f);
}
/* v3.9.13 : plusieurs contrôles en un seul scan. Le tout est chiffré d'un bloc ; trop gros pour un QR lisible à l'écran, il est découpé
   en images qui défilent (« CIFP », lot, n°, total, morceau). Le scanner les ramasse dans n'importe quel ordre, puis déchiffre. */
const PART = [0x43,0x49,0x46,0x50], ONE = 450, CHUNK = 300, MAXF = 20;
function split(b){
  if (b.length <= ONE) return [b];
  const n = Math.ceil(b.length / CHUNK), lot = crypto.getRandomValues(new Uint8Array(4)), out = [];
  for (let i = 0; i < n; i++) { const p = b.slice(i * CHUNK, (i + 1) * CHUNK), u = new Uint8Array(10 + p.length); u.set(PART); u.set(lot, 4); u[8] = i; u[9] = n; u.set(p, 10); out.push(u); }
  return out;
}
let LOT = null;
/* rend le bloc complet, ou null tant qu'il manque des morceaux */
function join(b){
  const id = hex(b.slice(4, 8)), i = b[8], n = b[9]; if (b.length < 11 || n < 2 || n > 120 || i >= n) return null;
  if (!LOT || LOT.id !== id || LOT.n !== n) LOT = {id, n, p:new Map(), done:false};
  if (LOT.done) return null; LOT.p.set(i, b.slice(10)); if (LOT.p.size < n) return null;
  LOT.done = true; const L = [...Array(n)].map((_, k)=>LOT.p.get(k)), u = new Uint8Array(L.reduce((t, x)=>t + x.length, 0)); let k = 0; for (const x of L) { u.set(x, k); k += x.length; } return u;
}
function qrCanvas(bytes){
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  let q = null;
  for (const ec of ['M','L']) { try { q = qrcode(0, ec); q.addData(bin, 'Byte'); q.make(); break; } catch { q = null; } }
  if (!q) return null;
  const n = q.getModuleCount(), quiet = 4, cell = Math.max(4, Math.floor(900 / (n + quiet*2)));
  const c = document.createElement('canvas'); c.width = c.height = (n + quiet*2) * cell;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#000';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k+quiet)*cell, (r+quiet)*cell, cell, cell);
  c.style.cssText = 'display:block;width:100%;max-width:420px;margin:0 auto;border-radius:10px;image-rendering:pixelated';
  return c;
}

/* ---------- Interface ---------- */
const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
const QR_ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h3M21 18v3h-3"/></svg>';
function mkSheet(id, title, body){
  const s = document.createElement('div'); s.id = id; s.className = 'sheet hidden';
  s.innerHTML = `<div class="top"><button class="ib" data-close aria-label="Retour">${BACK}</button><h2>${title}</h2></div><div class="body">${body}</div>`;
  document.body.appendChild(s); return s;
}

/* Affichage des QR (envoi) */
const show = mkSheet('qrShow', 'Partager par QR', `
  <p id="qsName" style="text-align:center;font-size:19px;font-weight:700;margin:12px 0 4px"></p>
  <p id="qsSub" style="text-align:center;color:var(--muted);font-size:13px;margin:0 0 14px"></p>
  <div id="qsBox"></div>
  <div style="text-align:center"><button type="button" id="qsMode" style="margin-top:14px;min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:12px;background:none;color:inherit;font:inherit;font-size:14px"></button></div>
  <div id="qsNav" style="display:flex;gap:10px;margin-top:14px"><button class="btn sec" id="qsPrev" style="flex:1">‹ Précédente</button><button class="btn" id="qsNext" style="flex:1">Suivante ›</button></div>
  <p class="hint" style="color:var(--muted);font-size:13px;margin-top:16px;line-height:1.45">Ton collègue ouvre CIF 2.0 › menu › Outils › <b>Scanner une fiche</b> et vise cet écran. Les photos ne sont pas transmises. Vos deux téléphones doivent être reliés à SERVICE 2.0. Monte la luminosité si le scan peine.</p>`);
let LIST = [], IDX = 0, showT = null, ALL = true, anim = null, turn = 0;
async function renderAll(){   // un seul QR pour toutes les fiches choisies
  const box = show.querySelector('#qsBox'), my = ++turn; box.innerHTML = '';
  show.querySelector('#qsName').textContent = `${LIST.length} contrôles, un seul scan`;
  let F; try { F = split(await encode(LIST)).map(qrCanvas); if (F.some(c=>!c)) throw 0; } catch (e) { closeShow(); return toast(e.say ? e.message : 'Partage impossible'); }
  if (my !== turn || !LIST.length) return;
  show.querySelector('#qsSub').textContent = LIST.map(ficheName).join(' · ') + (F.length > 1 ? ' — l\'image défile : ton collègue garde son téléphone face à l\'écran jusqu\'à la fin' : '');
  let i = 0; box.appendChild(F[0]); if (F.length > 1) anim = setInterval(()=>{ i = (i + 1) % F.length; box.replaceChildren(F[i]); }, 330);
  clearTimeout(showT); showT = setTimeout(closeShow, 3*6e4);
}
async function renderQR(){
  clearInterval(anim); const many = LIST.length > 1, md = show.querySelector('#qsMode');
  md.hidden = !many; md.textContent = ALL ? 'Un QR par contrôle (collègue pas à jour)' : 'Un seul QR pour tous';
  if (many && ALL) { show.querySelector('#qsNav').style.display = 'none'; return renderAll(); }
  turn++;
  const f = LIST[IDX]; if (!f) return;
  show.querySelector('#qsName').textContent = ficheName(f);
  show.querySelector('#qsSub').textContent = [f.type||'CI', fmtDT(f.dateHeure), LIST.length > 1 ? `fiche ${IDX+1} / ${LIST.length}` : ''].filter(Boolean).join(' · ');
  const box = show.querySelector('#qsBox'); box.innerHTML = '';
  let c; try { c = qrCanvas(await encode(f)); } catch (e) { closeShow(); return toast(e.say ? e.message : 'Partage impossible'); }
  box.appendChild(c || Object.assign(document.createElement('p'), {textContent:'Fiche trop longue pour un QR code : raccourcis les observations ou envoie-la par Outlook.', style:'color:#ff5a52;text-align:center'}));
  show.querySelector('#qsNav').style.display = LIST.length > 1 ? 'flex' : 'none';
  show.querySelector('#qsPrev').disabled = IDX === 0;
  show.querySelector('#qsNext').disabled = IDX === LIST.length - 1;
  clearTimeout(showT); showT = setTimeout(closeShow, 3*6e4); // le QR ne reste pas affiché indéfiniment
}
function closeShow(){ clearTimeout(showT); clearInterval(anim); turn++; show.classList.add('hidden'); show.querySelector('#qsBox').innerHTML = ''; LIST = []; }
async function showFiches(list){
  try { await window.cifFicheKey(); } catch (e) { return toast(e.message); }   // téléphone pas relié à SERVICE 2.0
  try { await ensureLibs(); } catch { return libErr(); }
  if (list.length > MAXF) toast(`${MAXF} contrôles au plus par QR : les ${MAXF} premiers`);
  LIST = list.slice(0, MAXF); IDX = 0; ALL = true; show.classList.remove('hidden'); show.querySelector('.body').scrollTop = 0; await renderQR();
}
show.querySelector('[data-close]').onclick = closeShow;
show.querySelector('#qsMode').onclick = ()=>{ ALL = !ALL; IDX = 0; renderQR(); };
show.querySelector('#qsPrev').onclick = ()=>{ if (IDX > 0) { IDX--; renderQR(); } };
show.querySelector('#qsNext').onclick = ()=>{ if (IDX < LIST.length-1) { IDX++; renderQR(); } };

/* Scanner (réception) */
const scan = mkSheet('qrScan', 'Scanner une fiche', `
  <div style="position:relative;margin-top:10px;border-radius:14px;overflow:hidden;background:#000;aspect-ratio:3/4">
    <video id="qcVideo" playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;display:block"></video>
    <div style="position:absolute;inset:14%;border:3px solid rgba(255,255,255,.75);border-radius:16px;pointer-events:none"></div>
  </div>
  <p id="qcStatus" style="text-align:center;color:var(--muted);font-size:14px;margin:12px 0"></p>
  <div id="qcList"></div>`);
const video = scan.querySelector('#qcVideo'), cv = document.createElement('canvas'), cx = cv.getContext('2d', {willReadFrequently:true});
let stream = null, timer = null, busy = false, seen = new Set(), got = [];
const status = t => scan.querySelector('#qcStatus').textContent = t;
function stopCam(){ clearTimeout(timer); timer = null; if (stream) stream.getTracks().forEach(t=>t.stop()); stream = null; video.srcObject = null; }
async function openScan(){
  try { await window.cifFicheKey(); } catch (e) { return toast(e.message); }
  try { await ensureLibs(); } catch { return libErr(); }
  seen = new Set(); got = []; LOT = null; scan.querySelector('#qcList').innerHTML = '';
  scan.classList.remove('hidden'); status('Ouverture de la caméra…');
  try {
    stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1280}, height:{ideal:720}}, audio:false});
    video.srcObject = stream; await video.play().catch(()=>{});
    status('Vise le QR code affiché sur le téléphone de ton collègue');
    tick();
  } catch (e) {
    status(e.name === 'NotAllowedError' ? 'Accès à la caméra refusé. Autorise-le dans Réglages iPhone › Safari › Caméra, puis réessaie.' : 'Caméra indisponible : ' + (e.message || e.name));
  }
}
function tick(){
  if (!stream) return;
  timer = setTimeout(async ()=>{
    if (!busy && video.readyState >= 2 && video.videoWidth) {
      const s = Math.min(1, 800 / Math.max(video.videoWidth, video.videoHeight));
      cv.width = Math.round(video.videoWidth * s); cv.height = Math.round(video.videoHeight * s);
      cx.drawImage(video, 0, 0, cv.width, cv.height);
      const img = cx.getImageData(0, 0, cv.width, cv.height);
      const r = jsQR(img.data, img.width, img.height, {inversionAttempts:'dontInvert'});
      if (r && r.binaryData) { busy = true; try { await receive(new Uint8Array(r.binaryData)); } finally { busy = false; } }
    }
    tick();
  }, 140);
}
async function receive(bytes){
  if (bytes.length > 10 && PART.every((m,i)=>bytes[i]===m)) {
    const whole = join(bytes); if (!whole) { if (LOT && !LOT.done) status(`Réception ${LOT.p.size} / ${LOT.n} : garde le téléphone face à l'écran`); return; }
    bytes = whole;
  }
  const sig = hex(bytes.slice(4,16)); if (seen.has(sig)) return; seen.add(sig);
  let d; try { d = await decode(bytes); } catch (e) { if (e.say) { seen.delete(sig); status(e.message); return; } d = null; }
  if (Array.isArray(d)) { if (!d.length) return status('Aucune fiche lisible dans ce QR code'); let n = 0; for (const x of d) if (await addOne(x)) n++; status(`${n} contrôle${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}${n < d.length ? `, ${d.length - n} déjà présent${d.length - n > 1 ? 's' : ''}` : ''} : c'est terminé`); window.render?.(); return; }
  if (!d || !d.id) { status('Ce QR code n\'est pas une fiche CIF 2.0'); return; }
  if (await addOne(d)) { status(`${got.length} fiche(s) reçue(s) — scanne la suivante ou reviens en arrière`); window.render?.(); } else status('Fiche déjà reçue — tu peux scanner la suivante');
}
async function addOne(d){
  const line = (txt, col) => scan.querySelector('#qcList').insertAdjacentHTML('afterbegin', `<div class="panel" style="padding:10px 12px;margin-top:8px;border-color:${col}"><b>${esc(ficheName(d))}</b> <span style="color:var(--muted)">· ${esc(d.type||'CI')} · ${esc(fmtDT(d.dateHeure))}</span><br><small style="color:${col}">${txt}</small></div>`);
  if (navigator.vibrate) navigator.vibrate(60);
  if (FICHES.some(f=>f.id === d.id)) { line('Déjà présente dans ton appli', '#9a9a9a'); return false; }
  const f = {...d, status:'pending', photos:[], vehicules:d.vehicules||[], recu:Date.now(), createdAt:d.createdAt||Date.now()};
  await saveFiche(f);
  if (learnFrom(f)) saveLearn().catch(()=>{});
  got.push(f.id);
  line('Ajoutée ✓', '#3ccf4e');
  return true;
}
scan.querySelector('[data-close]').onclick = ()=>{ stopCam(); scan.classList.add('hidden'); };
document.addEventListener('visibilitychange', ()=>{ if (document.hidden) { stopCam(); scan.classList.add('hidden'); closeShow(); } });

/* Boutons : Outils (scanner) et feuille de partage (afficher le QR) */
const h = [...document.querySelectorAll('#settings h3')].find(x=>x.textContent==='Outils');
if (h) {
  h.insertAdjacentHTML('afterend', `<button class="btn sec" id="t_scan" style="display:flex;align-items:center;justify-content:center;gap:10px">${QR_ICON}Scanner une fiche (QR)</button>`);
  $('#t_scan').onclick = ()=>{ $('#settings').classList.add('hidden'); openScan(); };
}
const cancel = document.querySelector('#shareSheet [data-sh=cancel]');
if (cancel) cancel.insertAdjacentHTML('beforebegin', `<button data-sh="qr"><b>Partager par QR code</b><small>Un seul scan pour toutes les fiches choisies, sans les photos</small></button>`);

/* Fermer au verrouillage */
new MutationObserver(()=>{ if (!$('#lock').classList.contains('hidden')) { stopCam(); scan.classList.add('hidden'); closeShow(); } }).observe($('#lock'), {attributes:true, attributeFilter:['class']});

/* Installe le module QR en arrière-plan dès qu'il y a du réseau (aucune donnée envoyée) */
setTimeout(()=>{ if (navigator.onLine) ensureLibs().catch(()=>{}); }, 8000);

/* v3.1.6 : lecture d'un QR quelconque (jeton d'accès SERVICE 2.0) → texte, ou null si annulé */
function scanText(hint){
  return new Promise(async resolve=>{
    try { await ensureLibs(); } catch { libErr(); return resolve(null); }
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483001;background:#000;display:flex;flex-direction:column;justify-content:center;gap:14px;padding:20px';
    ov.innerHTML = `<div style="position:relative;width:100%;aspect-ratio:1;max-width:420px;margin:0 auto;border-radius:16px;overflow:hidden;background:#111"><video playsinline muted autoplay style="width:100%;height:100%;object-fit:cover;display:block"></video><div style="position:absolute;inset:14%;border:3px solid rgba(255,255,255,.8);border-radius:16px"></div></div>
      <p style="color:#ddd;text-align:center;margin:0">Ouverture de la caméra…</p><button class="btn sec" type="button">Annuler</button>`;
    document.body.appendChild(ov);
    const v = ov.querySelector('video'), st = ov.querySelector('p'), c = document.createElement('canvas'), x = c.getContext('2d', {willReadFrequently:true});
    let s = null, t = null, done = false;
    const end = r => { if (done) return; done = true; clearTimeout(t); if (s) s.getTracks().forEach(k=>k.stop()); ov.remove(); resolve(r); };
    ov.querySelector('button').onclick = ()=>end(null);
    try { s = await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment', width:{ideal:1280}, height:{ideal:720}}, audio:false}); v.srcObject = s; await v.play().catch(()=>{}); st.textContent = hint || 'Vise le QR code'; }
    catch (e) { st.textContent = e.name === 'NotAllowedError' ? 'Accès à la caméra refusé. Autorise-le dans Réglages iPhone › Safari › Caméra.' : 'Caméra indisponible.'; return; }
    const loop = ()=>{ t = setTimeout(()=>{
      if (done) return;
      if (v.readyState >= 2 && v.videoWidth) {
        const k = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth*k); c.height = Math.round(v.videoHeight*k);
        x.drawImage(v, 0, 0, c.width, c.height); const r = jsQR(x.getImageData(0,0,c.width,c.height).data, c.width, c.height, {inversionAttempts:'dontInvert'});
        if (r && r.data) { if (navigator.vibrate) navigator.vibrate(60); return end(r.data); }
      }
      loop(); }, 140); };
    loop();
  });
}
/* v3.2.3 : QR lu dans une image (capture d'écran, photo) — pour un PC sans caméra */
async function imageText(file){
  try { await ensureLibs(); } catch { libErr(); return null; }
  const u = URL.createObjectURL(file);
  try {
    const im = await new Promise((res, rej)=>{ const i = new Image(); i.onload = ()=>res(i); i.onerror = rej; i.src = u; });
    for (const max of [1600, 900, 2400]) {
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
      const x = c.getContext('2d', {willReadFrequently:true}); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
      const r = jsQR(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height, {inversionAttempts:'attemptBoth'});
      if (r && r.data) return r.data;
    }
    return null;
  } catch { return null; } finally { URL.revokeObjectURL(u); }
}
/* v3.7.2 : QR d'un texte (accès SERVICE 2.0, administrateur), fermé seul après ttl secondes */
const tq = mkSheet('qrTk', 'QR code d\'accès', `<div id="tqBox" style="margin-top:12px"></div><p id="tqTtl" style="text-align:center;color:var(--muted);font-size:14px;margin:12px 0 0"></p><p id="tqNote" class="hint" style="color:var(--muted);font-size:13px;margin-top:12px;line-height:1.45"></p>`);
let tqT = null;
function closeTq(){ clearInterval(tqT); tq.classList.add('hidden'); tq.querySelector('#tqBox').innerHTML = ''; }
tq.querySelector('[data-close]').onclick = closeTq;
async function showText(txt, title, note, ttl){
  try { await ensureLibs(); } catch { return libErr(); }
  const c = qrCanvas(te.encode(txt)); if (!c) return toast('QR impossible');
  tq.querySelector('h2').textContent = title; tq.querySelector('#tqNote').textContent = note || '';
  const box = tq.querySelector('#tqBox'); box.innerHTML = ''; box.appendChild(c);
  tq.classList.remove('hidden');
  clearInterval(tqT); const end = Date.now() + (ttl || 60) * 1e3, t = tq.querySelector('#tqTtl');
  const tick = ()=>{ const left = Math.ceil((end - Date.now()) / 1e3); if (left <= 0) return closeTq(); t.textContent = `Se ferme dans ${left} s`; };
  tick(); tqT = setInterval(tick, 500);
}
window.QRS = {show:showFiches, showText, scan:openScan, scanText, imageText, encode, decode, split, receive};
})();
