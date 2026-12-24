'use strict';
/* CIF 2.0 — Stationnements abusifs (v3.3.0)
   Un agent signale un véhicule en stationnement abusif (jour et heure du constat). La liste est commune : rangée chiffrée
   (code maître) dans le dépôt privé de SERVICE 2.0 (abusifs.json), comme le planning et les diffusions.
   48 h après le constat, l'appli de chaque agent le signale « à vérifier » ; un agent clôture : verbalisé et enlevé (fourrière),
   ou véhicule parti. Les constats passés (main courante) se saisissent avec leur date et leur heure réelles.
   Sur le téléphone : copie gardée chiffrée avec la clé des fiches, effacée de la mémoire au verrouillage. */
(function(){
const MAXPH = 4, ICO_CAM = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-3px;margin-right:6px"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const phPath = id => `abus/${id}.json`, newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const PH = new Map();   /* vignettes déchiffrées (adresses blob:), en mémoire seulement, vidées au verrouillage */
const PATH = 'abusifs.json', DELAY = 48 * 3600e3, META_AB = 'abus', SEEN = 'cif.abSeen';
let DATA = null, lastSync = 0, busy = false;
const items = () => (DATA && Array.isArray(DATA.items)) ? DATA.items : [];
const nk = p => String(p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const isOpen = x => !x.closed;
const dueAt = x => Date.parse(x.at) + DELAY;
const isDue = x => isOpen(x) && Date.now() >= dueAt(x);
const PAYS = [['F','France'],['MC','Monaco'],['I','Italie'],['D','Allemagne'],['CH','Suisse'],['B','Belgique'],['NL','Pays-Bas'],['E','Espagne'],['GB','Royaume-Uni'],['PL','Pologne'],['RO','Roumanie'],['?','Autre']];
const fmt = iso => { const d = new Date(iso); return d.toLocaleDateString('fr-FR', {weekday:'short', day:'2-digit', month:'2-digit'}) + ' à ' + d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}).replace(':', 'h'); };
const dur = ms => { ms = Math.max(0, ms); const h = Math.floor(ms / 3600e3), m = Math.floor(ms % 3600e3 / 60e3); return h >= 24 ? `${Math.floor(h / 24)} j ${h % 24} h` : h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; };
const localNow = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60e3); return d.toISOString().slice(0, 16); };
const plateTxt = x => `${esc(x.plaque)}${x.pays && x.pays !== 'F' ? ` (${esc(x.pays)})` : ''}`;
const CLOSE_TXT = { enleve:'Verbalisé et enlevé (fourrière)', parti:'Véhicule parti', annule:'Supprimé (erreur de saisie)' };

/* ---------- copie locale, chiffrée avec la clé des fiches ---------- */
async function loadLocal(){ if (typeof KEY === 'undefined' || !KEY) return; try { const r = await dbGet('meta', META_AB); if (r && !DATA) { const d = await decJSON(KEY, r); DATA = d.data; lastSync = d.ts || 0; } } catch {} }
async function saveLocal(){ if (typeof KEY === 'undefined' || !KEY || !DATA) return; try { await dbPut('meta', await encJSON(KEY, {data:DATA, ts:lastSync}), META_AB); } catch {} }

/* ---------- liste commune ---------- */
async function refresh(quiet){
  if (!window.cifComCanWrite?.()) { paint(); return; }
  try { const d = await window.cifRepoRead(PATH); DATA = d || {items:[]}; lastSync = Date.now(); await saveLocal(); }
  catch (e) { if (!quiet) toast('Liste des abusifs non lue : ' + e.message); }
  paint(); notify(); sweep();
}
/* filet de sécurité : photos d'un dossier clôturé dont l'effacement avait échoué (réseau coupé…) */
let swept = 0;
async function sweep(){
  if (Date.now() - swept < 30 * 60e3) return;
  const left = items().filter(x => !isOpen(x) && Array.isArray(x.ph) && x.ph.length); if (!left.length) return;
  swept = Date.now(); const ids = left.flatMap(x => x.ph);
  await dropPhotos(ids);
  await edit(d => { let ch = false; for (const y of d.items) if (y.closed && y.ph) { delete y.ph; ch = true; } return ch ? undefined : false; }, 'Stationnements abusifs : photos des dossiers clôturés supprimées');
}
async function edit(fn, msg){
  if (busy) return false; busy = true;
  try {
    const out = await window.cifRepoEdit(PATH, d => { d = d && Array.isArray(d.items) ? d : {items:[]}; return fn(d) === false ? null : d; }, msg);
    if (out) DATA = out; lastSync = Date.now(); await saveLocal(); paint(); return true;
  } catch (e) { toast('Enregistrement impossible : ' + e.message); return false; }
  finally { busy = false; }
}

/* ---------- alertes : 48 h écoulées ---------- */
const seen = () => { try { return new Set(JSON.parse(localStorage.getItem(SEEN) || '[]')); } catch { return new Set(); } };
function notify(){
  const due = items().filter(isDue); if (!due.length) return;
  const s = seen(), fresh = due.filter(x => !s.has(x.id)); if (!fresh.length) return;
  fresh.forEach(x => s.add(x.id)); localStorage.setItem(SEEN, JSON.stringify([...s].slice(-500)));
  const x = fresh[0];
  showAlert(fresh.length > 1 ? `${fresh.length} stationnements abusifs à vérifier (48 h écoulées)` : `Stationnement abusif à vérifier : ${x.plaque}${x.lieu ? ' — ' + x.lieu : ''} (48 h écoulées)`);
}
function showAlert(txt){
  let b = document.getElementById('abAlert');
  if (!b) { b = document.createElement('button'); b.id = 'abAlert'; b.type = 'button'; document.body.appendChild(b); b.onclick = ()=>{ b.remove(); openAbus(); }; }
  b.textContent = txt + ' — toucher pour ouvrir';
  clearTimeout(b._t); b._t = setTimeout(()=>b.remove(), 15000);
}
window.cifAbusDue = () => { const n = items().filter(isDue).length; return n ? String(n) : ''; };

/* ---------- écran ---------- */
const sheet = document.createElement('div');
sheet.id = 'abus'; sheet.className = 'sheet hidden';
sheet.innerHTML = `<div class="top">
    <button class="ib" id="abBack" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
    <h2>Stationnements abusifs</h2>
    <button class="ib" id="abSync" aria-label="Relire la liste"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg></button></div>
  <div class="body">
    <p class="abSt" id="abSt"></p>
    <button class="btn" id="abNew" type="button">+ Nouveau stationnement abusif</button>
    <div id="abForm" class="abCard" hidden>
      <h3 id="abFormT" style="margin:0 0 6px">Nouveau constat</h3>
      <div class="abRow"><div style="flex:0 0 108px"><label class="f">Pays</label><select id="abPays">${PAYS.map(([c, n]) => `<option value="${c}">${c === '?' ? 'Autre' : c + ' — ' + n}</option>`).join('')}</select></div>
        <div style="flex:1"><label class="f">Plaque</label><input id="abPlaque" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="AB-123-CD"></div></div>
      <label class="f">Marque, modèle, couleur</label><input id="abDesc" autocomplete="off" placeholder="ex. Renault Clio grise">
      <label class="f">Lieu</label><input id="abLieu" autocomplete="off" placeholder="Rue, numéro, repère">
      <label class="f">Constaté le</label><input id="abAt" type="datetime-local">
      <p class="abHint">Pour un constat déjà fait (main courante), mets la date et l'heure réelles du premier passage : le délai de 48 h part de là.</p>
      <label class="f">Observations (facultatif)</label><textarea id="abObs" rows="2" placeholder="Pneus marqués, avis apposé…"></textarea>
      <label class="f">Photos (facultatif, ${MAXPH} au plus)</label>
      <div class="abPhs" id="abPhs"></div>
      <button class="btn sec" id="abPhBtn" type="button">${ICO_CAM} Prendre ou ajouter une photo</button>
      <p class="abHint">Chiffrées comme le reste, visibles des collègues, et supprimées automatiquement à la clôture du dossier.</p>
      <div class="abRow" style="margin-top:12px"><button class="btn sec" id="abCancel" type="button">Annuler</button><button class="btn" id="abSave" type="button">Enregistrer</button></div>
    </div>
    <div id="abList"></div>
  </div>
  <input type="file" id="abPhIn" accept="image/*" multiple hidden>
  <div id="abView" hidden><img alt="" draggable="false"><button class="ib" type="button" aria-label="Fermer">✕</button><div class="zh">Pincer ou double-toucher pour zoomer</div></div>`;
document.body.appendChild(sheet);
const $a = s => sheet.querySelector(s);
const css = document.createElement('style');
css.textContent = `#abus .body{padding:12px 14px calc(30px + env(safe-area-inset-bottom));overflow:auto}
#abus .abSt{color:var(--muted);font-size:13px;margin:4px 0 12px}
#abus .abCard{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:12px 0}
#abus .abRow{display:flex;gap:10px}
#abus .abRow .btn{flex:1}
#abus .abHint{color:var(--muted);font-size:12.5px;margin:6px 0 0}
#abus h3{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin:22px 0 8px;font-weight:600}
#abus .abIt{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px;margin:0 0 10px}
#abus .abIt.due{border-color:var(--danger);box-shadow:0 0 0 1px var(--danger) inset}
#abus .abIt b.pl{font-family:ui-monospace,Menlo,monospace;font-size:18px;letter-spacing:.04em}
#abus .abIt .meta{color:var(--muted);font-size:13.5px;margin-top:4px}
#abus .abIt .when{font-size:14px;margin-top:6px;font-weight:600}
#abus .abIt.due .when{color:var(--danger)}
#abus .abIt .acts{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
#abus .abIt .acts button{flex:1 1 0;min-width:0;height:42px;border:0;border-radius:10px;font-weight:600;font-size:14.5px}
#abus .abIt .acts .enl{background:var(--danger);color:#fff}
#abus .abIt .acts .par{background:#2d4a7a;color:#fff}
#abus .abIt:not(.due) .acts .enl{background:#3a2a2a;color:#ffb3ae}
#abus .abIt .acts .del{flex:0 0 42px;background:#2b2b2b;color:var(--muted)}
#abus .abIt .acts .del svg{width:20px;height:20px;margin:auto}
#abus .abIt .done{margin-top:6px;font-size:13.5px}
#abus details summary{cursor:pointer;color:var(--muted);font-size:14px;margin:18px 0 8px}
#abus .abEmpty{color:var(--muted);font-size:14px;margin:6px 0}
#abAlert{position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:70;border:0;border-radius:12px;background:var(--danger);color:#fff;font-weight:600;padding:13px 14px;box-shadow:0 8px 24px rgba(0,0,0,.5)}
html.jour #abus .abIt .acts .del{background:#e9e9e9}
#abus .abPhs{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 8px}
#abus .abPhs:empty{display:none}
#abus .abTh{position:relative;width:72px;height:72px;border-radius:10px;overflow:hidden;background:#222;border:1px solid var(--line);flex:0 0 auto}
#abus .abTh img{width:100%;height:100%;object-fit:cover;display:block}
#abus .abTh .x{position:absolute;top:2px;right:2px;width:24px;height:24px;border:0;border-radius:12px;background:rgba(0,0,0,.65);color:#fff;font-size:14px;line-height:24px;padding:0}
#abus .abTh.ld::after{pointer-events:none;content:'';position:absolute;inset:0;margin:auto;width:20px;height:20px;border:2px solid #888;border-top-color:transparent;border-radius:50%;animation:abSpin 1s linear infinite}
@keyframes abSpin{to{transform:rotate(360deg)}}
#abus .abIt .abPhs{margin:8px 0 0}
#abus .abIt .acts .mod{flex:0 0 42px;background:#2b2b2b;color:#ddd}
#abus .abIt .acts .mod svg{width:20px;height:20px;margin:auto;display:block}
html.jour #abus .abIt .acts .mod{background:#e9e9e9;color:#333}
#abus .abIt .acts .ph{flex:0 0 42px;background:#2b2b2b;color:#ddd}
#abus .abIt .acts .ph svg{margin:auto;display:block}
html.jour #abus .abIt .acts .ph{background:#e9e9e9;color:#333}
#abView{position:fixed;inset:0;z-index:90;background:rgba(0,0,0,.96);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
#abView[hidden]{display:none}
#abView img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;max-height:none;-webkit-user-drag:none;will-change:transform}
#abView .zh{position:absolute;left:0;right:0;bottom:calc(14px + env(safe-area-inset-bottom));text-align:center;color:rgba(255,255,255,.55);font-size:12.5px;pointer-events:none}
#abView button{position:absolute;top:calc(10px + env(safe-area-inset-top));right:12px;color:#fff;font-size:22px;background:rgba(255,255,255,.12);border-radius:20px;width:40px;height:40px;border:0}`;
document.head.appendChild(css);

function card(x){
  const due = isDue(x), open = isOpen(x);
  const when = !open ? '' : due ? `Délai de 48 h écoulé depuis ${dur(Date.now() - dueAt(x))} : à vérifier`
    : `Vérification possible le ${fmt(new Date(dueAt(x)).toISOString())} (dans ${dur(dueAt(x) - Date.now())})`;
  const c = x.closed;
  return `<div class="abIt${due ? ' due' : ''}" data-id="${esc(x.id)}">
    <b class="pl">${plateTxt(x)}</b>${x.desc ? ` · ${esc(x.desc)}` : ''}
    ${x.lieu ? `<div>${esc(x.lieu)}</div>` : ''}
    <div class="meta">Constaté le ${fmt(x.at)} par ${esc(x.by || '?')}${x.obs ? ` · ${esc(x.obs)}` : ''}${x.modif ? ` · modifié par ${esc(x.modif.by || '?')}` : ''}</div>
    ${open && Array.isArray(x.ph) && x.ph.length ? `<div class="abPhs">${x.ph.map(id => `<div class="abTh ld" data-ph="${esc(id)}"><img alt=""></div>`).join('')}</div>` : ''}
    ${open ? `<div class="when">${when}</div>
      <div class="acts"><button type="button" class="enl" data-ab="enleve">Verbalisé et enlevé</button><button type="button" class="par" data-ab="parti">Véhicule parti</button>${(x.ph || []).length < MAXPH ? `<button type="button" class="ph" data-ab="photo" aria-label="Ajouter une photo">${ICO_CAM.replace('margin-right:6px', '')}</button>` : ''}<button type="button" class="mod" data-ab="modif" aria-label="Modifier">${ICON.edit}</button><button type="button" class="del" data-ab="annule" aria-label="Supprimer (erreur de saisie)">${ICON.trash}</button></div>`
      : `<div class="done">${esc(CLOSE_TXT[c.type] || c.type)} — ${fmt(c.at)} par ${esc(c.by || '?')}</div>`}
  </div>`;
}
function paint(){
  if (sheet.classList.contains('hidden')) return;
  const can = !!window.cifComCanWrite?.();
  $a('#abSt').textContent = !can ? 'Liste commune : active l\'accès aux données (menu › SERVICE 2.0, QR code d\'accès) pour la voir et y ajouter des constats.'
    : lastSync ? `Liste commune · à jour à ${new Date(lastSync).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}).replace(':', 'h')}` : 'Liste commune · lecture…';
  $a('#abNew').disabled = !can;
  const L = items(), due = L.filter(isDue).sort((a, b) => dueAt(a) - dueAt(b)), cur = L.filter(x => isOpen(x) && !isDue(x)).sort((a, b) => dueAt(a) - dueAt(b));
  const done = L.filter(x => !isOpen(x) && x.closed.type !== 'annule').sort((a, b) => Date.parse(b.closed.at) - Date.parse(a.closed.at));
  $a('#abList').innerHTML = `<h3>À vérifier (${due.length})</h3>${due.length ? due.map(card).join('') : '<p class="abEmpty">Aucun stationnement à vérifier.</p>'}
    <h3>En cours (${cur.length})</h3>${cur.length ? cur.map(card).join('') : '<p class="abEmpty">Aucun constat en cours.</p>'}
    <details><summary>Clôturés (${done.length})</summary><input id="abQ" placeholder="Rechercher une plaque, un lieu…" autocomplete="off" style="margin-bottom:10px"><div id="abDone">${done.slice(0, 100).map(card).join('')}</div></details>`;
  loadThumbs();
  const q = $a('#abQ'); if (q) q.oninput = () => { const t = nk(q.value), t2 = q.value.trim().toLowerCase();
    $a('#abDone').innerHTML = done.filter(x => !t2 || nk(x.plaque).includes(t) || String(x.lieu || '').toLowerCase().includes(t2) || String(x.desc || '').toLowerCase().includes(t2)).slice(0, 100).map(card).join(''); };
}
/* ---------- photos ---------- */
/* réduite (1600 px au plus, JPEG) : la plaque et les détails restent lisibles, l'envoi reste léger */
function shrinkPh(file){
  return new Promise((res, rej) => { const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob(async b => b ? res(new Uint8Array(await b.arrayBuffer())) : rej(new Error('photo illisible')), 'image/jpeg', .78); };
    im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('photo illisible')); }; im.src = u; });
}
const urlOf = bytes => URL.createObjectURL(new Blob([bytes], {type:'image/jpeg'}));
async function upload(list){   /* → identifiants des photos envoyées (celles déjà envoyées sont retirées si une échoue) */
  const ids = [];
  try { for (const b of list) { const id = newId(); await window.cifBlobPut(phPath(id), b, 'Stationnements abusifs : photo ajoutée'); ids.push(id); PH.set(id, urlOf(b)); } }
  catch (e) { await dropPhotos(ids); throw e; }
  return ids;
}
async function dropPhotos(ids){
  for (const id of ids || []) { await window.cifBlobDel?.(phPath(id), 'Stationnements abusifs : photo supprimée (dossier clôturé)'); const u = PH.get(id); if (u) URL.revokeObjectURL(u); PH.delete(id); }
}
let loading = false;
async function loadThumbs(){
  if (loading) return; loading = true;
  try { for (const el of sheet.querySelectorAll('.abTh[data-ph]')) {
      const id = el.dataset.ph; let u = PH.get(id);
      if (!u) { try { const b = await window.cifBlobGet(phPath(id)); if (b) { u = urlOf(b); PH.set(id, u); } } catch {} }
      sheet.querySelectorAll(`.abTh[data-ph="${CSS.escape(id)}"]`).forEach(t => { t.classList.remove('ld'); if (u) t.querySelector('img').src = u; else { t.title = 'Photo indisponible'; t.classList.add('ko'); } });
    } } finally { loading = false; }
  /* la liste a été redessinée pendant la lecture : on reprend les vignettes restées vides */
  if (sheet.querySelector('.abTh.ld[data-ph]') && !sheet.classList.contains('hidden') && typeof KEY !== 'undefined' && KEY) setTimeout(loadThumbs, 50);
}
/* photos du formulaire, pas encore envoyées */
let pend = [];
function paintPend(){
  $a('#abPhs').innerHTML = pend.map((p, i) => `<div class="abTh${p.u ? '' : ' ld'}"${p.id ? ` data-ph="${esc(p.id)}"` : ''}><img${p.u ? ` src="${p.u}"` : ''} alt=""><button type="button" class="x" data-rm="${i}" aria-label="Retirer">✕</button></div>`).join('');
  $a('#abPhBtn').hidden = pend.length >= MAXPH;
}
function clearPend(){ pend.forEach(p => { if (!p.id) URL.revokeObjectURL(p.u); }); pend = []; paintPend(); }
let phFor = null;   /* null : formulaire ; sinon identifiant du constat auquel ajouter la photo */
$a('#abPhBtn').onclick = () => { phFor = null; $a('#abPhIn').value = ''; $a('#abPhIn').click(); };
$a('#abPhs').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) { const p = pend.splice(+b.dataset.rm, 1)[0]; if (p && !p.id) URL.revokeObjectURL(p.u); paintPend(); return; }
  const im = e.target.closest('.abTh img'); if (im) view(im.src); });
$a('#abPhIn').onchange = async e => {
  const files = [...e.target.files]; if (!files.length) return;
  if (phFor === null) {
    const room = MAXPH - pend.length; if (files.length > room) toast(`${MAXPH} photos au plus`);
    for (const f of files.slice(0, room)) { try { const b = await shrinkPh(f); pend.push({b, u: urlOf(b)}); } catch { toast('Photo illisible'); } }
    paintPend(); return;
  }
  const id = phFor, x = items().find(y => y.id === id); if (!x || !isOpen(x)) return;
  const room = MAXPH - (x.ph || []).length; if (room <= 0) return toast(`${MAXPH} photos au plus`);
  toast('Envoi de la photo…'); let ids = [];
  try { const bs = []; for (const f of files.slice(0, room)) bs.push(await shrinkPh(f)); ids = await upload(bs); }
  catch (err) { return toast('Photo non envoyée : ' + err.message); }
  const ok = await edit(d => { const y = d.items.find(z => z.id === id); if (!y || y.closed) return false; y.ph = (y.ph || []).concat(ids).slice(0, MAXPH); }, 'Stationnements abusifs : photo ajoutée');
  if (ok) toast(ids.length > 1 ? 'Photos ajoutées' : 'Photo ajoutée'); else await dropPhotos(ids);
};
/* ---------- visionneuse avec zoom (v3.3.6) : pincer, glisser, double-toucher ; molette et souris sur PC ---------- */
const Z = { s: 1, x: 0, y: 0, bw: 0, bh: 0 };
const zv = $a('#abView'), zi = zv.querySelector('img');
function zFit(){
  const W = zv.clientWidth, H = zv.clientHeight, w = zi.naturalWidth || 1, h = zi.naturalHeight || 1, k = Math.min(W / w, H / h);
  Z.bw = w * k; Z.bh = h * k; zi.style.width = Z.bw + 'px'; zi.style.height = Z.bh + 'px'; Z.s = 1; Z.x = (W - Z.bw) / 2; Z.y = (H - Z.bh) / 2; zApply();
}
function zClamp(){
  const W = zv.clientWidth, H = zv.clientHeight, w = Z.bw * Z.s, h = Z.bh * Z.s;
  Z.x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, Z.x));
  Z.y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, Z.y));
}
function zApply(anim){ zClamp(); zi.style.transition = anim ? 'transform .2s ease' : 'none'; zi.style.transform = `translate(${Z.x}px,${Z.y}px) scale(${Z.s})`; zv.querySelector('.zh').hidden = Z.s > 1.01; }
function zTo(s, cx, cy, anim){   /* zoom vers l'échelle s en gardant le point (cx, cy) de l'écran sous le doigt */
  s = Math.min(6, Math.max(1, s)); const px = (cx - Z.x) / Z.s, py = (cy - Z.y) / Z.s;
  Z.s = s; Z.x = cx - px * s; Z.y = cy - py * s; zApply(anim);
}
function view(src){ zv.hidden = false; zi.onload = zFit; zi.src = src; if (zi.complete && zi.naturalWidth) zFit(); }
function zClose(){ zv.hidden = true; Z.s = 1; }
zv.querySelector('button').addEventListener('click', e => { e.stopPropagation(); zClose(); });
{
  let st = null, lastTap = 0, moved = false;
  const pts = e => [...e.touches].map(t => [t.clientX, t.clientY]);
  zv.addEventListener('touchstart', e => { e.preventDefault(); const p = pts(e); moved = false;
    st = p.length >= 2 ? { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mx: (p[0][0] + p[1][0]) / 2, my: (p[0][1] + p[1][1]) / 2, s: Z.s, x: Z.x, y: Z.y }
      : { px: p[0][0], py: p[0][1], x: Z.x, y: Z.y }; }, { passive: false });
  zv.addEventListener('touchmove', e => { e.preventDefault(); if (!st) return; const p = pts(e);
    if (p.length >= 2 && st.d) { moved = true; const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), mx = (p[0][0] + p[1][0]) / 2, my = (p[0][1] + p[1][1]) / 2;
      const s = Math.min(6, Math.max(1, st.s * d / st.d)), cx = (st.mx - st.x) / st.s, cy = (st.my - st.y) / st.s; Z.s = s; Z.x = mx - cx * s; Z.y = my - cy * s; zApply(); }
    else if (p.length === 1 && st.px !== undefined) { if (Math.hypot(p[0][0] - st.px, p[0][1] - st.py) > 8) moved = true; if (Z.s > 1) { Z.x = st.x + p[0][0] - st.px; Z.y = st.y + p[0][1] - st.py; zApply(); } }
  }, { passive: false });
  zv.addEventListener('touchend', e => { e.preventDefault();
    if (e.touches.length === 1) { const t = e.touches[0]; st = { px: t.clientX, py: t.clientY, x: Z.x, y: Z.y }; return; }   /* on relâche un doigt : on continue à glisser */
    if (e.touches.length) return;
    const t = e.changedTouches[0], now = Date.now();
    if (!moved) {
      if (now - lastTap < 320) { lastTap = 0; clearTimeout(zv._t); Z.s > 1.05 ? zTo(1, t.clientX, t.clientY, true) : zTo(2.5, t.clientX, t.clientY, true); }
      else { lastTap = now; clearTimeout(zv._t); zv._t = setTimeout(() => { if (Z.s <= 1.01) zClose(); }, 330); }   /* simple toucher sans zoom : fermer */
    }
    st = null; }, { passive: false });
  /* PC */
  zv.addEventListener('wheel', e => { e.preventDefault(); zTo(Z.s * Math.exp(-e.deltaY * 0.0022), e.clientX, e.clientY); }, { passive: false });
  let md = null;
  zv.addEventListener('mousedown', e => { if (e.target.closest('button')) return; md = { px: e.clientX, py: e.clientY, x: Z.x, y: Z.y, m: false }; });
  window.addEventListener('mousemove', e => { if (!md) return; if (Math.hypot(e.clientX - md.px, e.clientY - md.py) > 4) md.m = true; if (Z.s > 1) { Z.x = md.x + e.clientX - md.px; Z.y = md.y + e.clientY - md.py; zApply(); } });
  window.addEventListener('mouseup', () => { setTimeout(() => { md = null; }, 0); });
  zv.addEventListener('click', e => { if (e.target.closest('button') || (md && md.m)) return; clearTimeout(zv._c); zv._c = setTimeout(() => { if (Z.s <= 1.01) zClose(); }, 280); });
  zv.addEventListener('dblclick', e => { clearTimeout(zv._c); Z.s > 1.05 ? zTo(1, e.clientX, e.clientY, true) : zTo(2.5, e.clientX, e.clientY, true); });
  window.addEventListener('resize', () => { if (!zv.hidden) zFit(); });
}
$a('#abList').addEventListener('click', e => { const im = e.target.closest('.abTh')?.querySelector('img'); if (im && im.src) view(im.src); });

let editId = null;   /* v3.3.5 : constat en cours de modification */
function formReset(){ editId = null; phFor = null; $a('#abFormT').textContent = 'Nouveau constat'; for (const id of ['#abPlaque', '#abDesc', '#abLieu', '#abObs']) $a(id).value = ''; $a('#abPays').value = 'F'; $a('#abAt').value = localNow(); clearPend(); }
function formEdit(x){
  formReset(); editId = x.id; $a('#abFormT').textContent = 'Modifier le constat';
  $a('#abPays').value = x.pays || 'F'; $a('#abPlaque').value = x.plaque || ''; $a('#abDesc').value = x.desc || ''; $a('#abLieu').value = x.lieu || ''; $a('#abObs').value = x.obs || '';
  const d = new Date(x.at); $a('#abAt').value = new Date(d - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
  pend = (x.ph || []).map(id => ({id, u: PH.get(id) || ''})); paintPend(); loadThumbs();
  $a('#abForm').hidden = false; $a('#abNew').hidden = true; sheet.querySelector('.body').scrollTop = 0;
}
$a('#abNew').onclick = () => { formReset(); $a('#abForm').hidden = false; $a('#abNew').hidden = true; $a('#abPlaque').focus(); };
$a('#abCancel').onclick = () => { $a('#abForm').hidden = true; $a('#abNew').hidden = false; clearPend(); editId = null; };
$a('#abPlaque').addEventListener('input', e => { const p = e.target.selectionStart; e.target.value = e.target.value.toUpperCase(); try { e.target.setSelectionRange(p, p); } catch {} });
$a('#abSave').onclick = async () => {
  const plaque = $a('#abPlaque').value.trim().toUpperCase().replace(/\s+/g, ' '), atV = $a('#abAt').value;
  if (!nk(plaque)) return toast('Plaque obligatoire');
  const at = atV ? new Date(atV) : new Date();
  if (isNaN(at)) return toast('Date du constat invalide');
  if (at.getTime() > Date.now() + 5 * 60e3) return toast('Le constat ne peut pas être dans le futur');
  if (editId) return saveEdit(plaque, at);
  const dup = items().find(x => isOpen(x) && nk(x.plaque) === nk(plaque));
  if (dup && !await ask(`${dup.plaque} est déjà en cours (constaté le ${fmt(dup.at)} par ${dup.by}). Enregistrer quand même un second constat ?`, 'Enregistrer', false)) return;
  const rec = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), pays: $a('#abPays').value, plaque, desc: $a('#abDesc').value.trim(), lieu: $a('#abLieu').value.trim(),
    at: at.toISOString(), obs: $a('#abObs').value.trim(), by: window.cifS2Me?.() || '?', saisi: new Date().toISOString() };
  $a('#abSave').disabled = true; toast(pend.length ? 'Envoi des photos…' : 'Enregistrement…');
  /* (création) */
  if (pend.length) { try { rec.ph = await upload(pend.map(p => p.b)); } catch (e) { $a('#abSave').disabled = false; return toast('Photos non envoyées : ' + e.message); } toast('Enregistrement…'); }
  const ok = await edit(d => { d.items.push(rec); }, 'Stationnements abusifs : nouveau constat');
  if (ok) { const all = window.cifAllAgents?.() || [], due = Date.parse(rec.at) + DELAY; window.cifPush?.ping(all, 'abn');   // v3.9.0 : tout le monde prévenu du nouveau constat
    if (due > Date.now()) window.cifPush?.later('ab:' + rec.id, due, all, 'abus'); }   // v3.8.0 : tout le monde prévenu à 48 h
  $a('#abSave').disabled = false;
  if (!ok && rec.ph) await dropPhotos(rec.ph);
  if (ok) { clearPend(); toast(Date.now() >= dueAt(rec) ? 'Enregistré — 48 h déjà écoulées : à vérifier' : `Enregistré — à vérifier à partir du ${fmt(new Date(dueAt(rec)).toISOString())}`); $a('#abForm').hidden = true; $a('#abNew').hidden = false; }
};
async function saveEdit(plaque, at){
  const id = editId, x = items().find(y => y.id === id); if (!x || !isOpen(x)) { toast('Ce constat n\'est plus en cours'); return; }
  const fresh = pend.filter(p => !p.id), keep = pend.filter(p => p.id).map(p => p.id);
  $a('#abSave').disabled = true; toast(fresh.length ? 'Envoi des photos…' : 'Enregistrement…');
  let added = [];
  if (fresh.length) { try { added = await upload(fresh.map(p => p.b)); } catch (e) { $a('#abSave').disabled = false; return toast('Photos non envoyées : ' + e.message); } }
  let removed = [];
  const ok = await edit(d => { const y = d.items.find(z => z.id === id); if (!y || y.closed) return false;
    Object.assign(y, { pays: $a('#abPays').value, plaque, desc: $a('#abDesc').value.trim(), lieu: $a('#abLieu').value.trim(), at: at.toISOString(), obs: $a('#abObs').value.trim(), modif: { at: new Date().toISOString(), by: window.cifS2Me?.() || '?' } });
    removed = (y.ph || []).filter(p => !keep.includes(p)); const ph = keep.filter(p => (y.ph || []).includes(p)).concat(added).slice(0, MAXPH);
    if (ph.length) y.ph = ph; else delete y.ph; }, 'Stationnements abusifs : constat modifié');
  $a('#abSave').disabled = false;
  if (!ok) { await dropPhotos(added); return; }
  if (removed.length) await dropPhotos(removed);
  clearPend(); editId = null; $a('#abForm').hidden = true; $a('#abNew').hidden = false;
  toast('Constat modifié'); paint();
}
$a('#abList').addEventListener('click', async e => {
  const b = e.target.closest('[data-ab]'); if (!b) return;
  const id = b.closest('[data-id]').dataset.id, x = items().find(y => y.id === id); if (!x || !isOpen(x)) return;
  const t = b.dataset.ab;
  if (t === 'photo') { phFor = id; $a('#abPhIn').value = ''; $a('#abPhIn').click(); return; }
  if (t === 'modif') { formEdit(x); return; }
  const nph = (x.ph || []).length, phTxt = nph ? ` ${nph > 1 ? `Les ${nph} photos seront supprimées` : 'La photo sera supprimée'}.` : '';
  const msg0 = t === 'enleve' ? (isDue(x) ? `${x.plaque} : verbalisé et enlevé par la fourrière ?` : `Les 48 h ne sont pas encore écoulées (vérification possible le ${fmt(new Date(dueAt(x)).toISOString())}). Noter quand même ${x.plaque} verbalisé et enlevé ?`)
    : t === 'parti' ? `${x.plaque} : le véhicule n'est plus là ? Le constat sera clôturé.` : `Supprimer le constat de ${x.plaque} (erreur de saisie) ? Il disparaîtra pour tout le monde.`;
  const msg = msg0 + phTxt;
  if (!await ask(msg, t === 'annule' ? 'Supprimer' : 'Confirmer', t !== 'parti')) return;
  const me = window.cifS2Me?.() || '?', at = new Date().toISOString();
  let gone = [];
  const ok = await edit(d => { const y = d.items.find(z => z.id === id); if (!y || y.closed) return false; gone = y.ph || [];
    if (t === 'annule') d.items = d.items.filter(z => z.id !== id); else { y.closed = { type: t, at, by: me }; delete y.ph; } }, 'Stationnements abusifs : constat mis à jour');
  if (ok) window.cifPush?.cancel('ab:' + id);   // v3.8.0 : plus de notification à 48 h
  if (ok && gone.length) await dropPhotos(gone);   /* dossier archivé : les photos sont effacées du dépôt */
  if (ok) toast(t === 'enleve' ? 'Noté : verbalisé et enlevé' : t === 'parti' ? 'Noté : véhicule parti' : 'Constat supprimé');
});
$a('#abBack').onclick = () => sheet.classList.add('hidden');
$a('#abSync').onclick = () => { toast('Lecture de la liste…'); refresh(); };

async function openAbus(){
  sheet.classList.remove('hidden'); sheet.querySelector('.body').scrollTop = 0;
  $a('#abForm').hidden = true; $a('#abNew').hidden = false;
  await loadLocal(); paint(); refresh(true);
}
window.cifAbusOpen = openAbus;

/* Bouton dans Réglages › Outils (repris dans le menu) */
const h = [...document.querySelectorAll('#settings h3')].find(x => x.textContent === 'Outils');
if (h) { h.insertAdjacentHTML('afterend', '<button class="btn sec" id="t_abus" style="margin-bottom:8px">Stationnements abusifs</button>');
  $('#t_abus').onclick = () => { document.getElementById('settings').classList.add('hidden'); openAbus(); }; }

/* appli déverrouillée : lecture au démarrage puis toutes les 10 minutes (alerte quand un délai de 48 h vient de s'écouler) */
const tick = async () => { if (typeof KEY === 'undefined' || !KEY || document.hidden) return; await loadLocal(); if (Date.now() - lastSync > 9 * 60e3) await refresh(true); else notify(); };
{ const _oa = openApp; openApp = async function(...a){ const r = await _oa.apply(this, a); setTimeout(tick, 1500); return r; }; }
window.cifAbusCheck = tick;
setInterval(tick, 10 * 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
setTimeout(tick, 2000);
/* verrouillage : écran fermé, rien en mémoire */
new MutationObserver(() => { if (!$('#lock').classList.contains('hidden')) { sheet.classList.add('hidden'); document.getElementById('abAlert')?.remove(); DATA = null; lastSync = 0; PH.forEach(u => URL.revokeObjectURL(u)); PH.clear(); clearPend(); zClose(); $a('#abView img').removeAttribute('src'); } }).observe($('#lock'), {attributes:true, attributeFilter:['class']});
})();
