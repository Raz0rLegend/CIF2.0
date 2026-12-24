'use strict';
/* CIF 2.0 — Campagnes (v3.7.0)
   Les campagnes sont créées par les gradés dans SERVICE 2.0 (période, lieux, infractions, agents concernés).
   Dans CIF, l'agent compte ses PV au fil de la patrouille (« + » par infraction ; compteur gardé sur ce téléphone, rien n'est
   envoyé), puis « Déclarer ma journée » : jour, équipier, nombre par infraction, note. La déclaration part dans les données
   communes chiffrées (code maître) et attend la validation d'un gradé dans SERVICE 2.0.
   Seulement avec la liaison SERVICE 2.0 (QR code d'accès + code maître). Aucune donnée sur les personnes verbalisées. */
(function(){
const CNT = 'cif.campCnt';   // { [idCampagne]: { date:'AAAA-MM-JJ', n:{ [idInfraction]: nombre } } }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const dmy = s => s ? s.slice(8,10) + '/' + s.slice(5,7) : '';
const dayTxt = s => new Date(s + 'T12:00').toLocaleDateString('fr-FR', {weekday:'long', day:'2-digit', month:'2-digit'});
const data = () => window.cifCamp?.() || null;
const active = c => !c.closed && c.from <= today() && today() <= c.to;
const cntAll = () => { try { return JSON.parse(localStorage.getItem(CNT) || '{}'); } catch { return {}; } };
const cnt = c => { const a = cntAll()[c.id]; return a && a.date === today() ? a.n : {}; };
const setCnt = (c, n) => { const a = cntAll(); a[c.id] = {date: today(), n}; for (const k of Object.keys(a)) if (a[k].date !== today()) delete a[k]; try { localStorage.setItem(CNT, JSON.stringify(a)); } catch {} };
const total = n => Object.values(n || {}).reduce((x, y) => x + (+y || 0), 0);
const ST = {wait:['en attente','cw'], ok:['validée','cok'], no:['refusée','cno']};
const ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>';

const css = document.createElement('style');
css.textContent = `
#camp .body{padding:12px 14px calc(30px + env(safe-area-inset-bottom))}
#camp .cpc{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px}
#camp .cpc h3{margin:0;font-size:16.5px}
#camp .cpc .meta{color:var(--muted);font-size:12.5px;margin-top:3px}
#camp .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
#camp .chips span{font-size:12px;padding:3px 9px;border-radius:10px;background:rgba(127,127,127,.18)}
#camp .row{display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line)}
#camp .row:first-of-type{margin-top:10px}
#camp .row .l{flex:1;font-size:14.5px;line-height:1.25}
#camp .row .m{width:40px;height:40px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font-size:22px;padding:0}
#camp .row .n{min-width:30px;text-align:center;font-size:20px;font-weight:800}
#camp .row .p{width:56px;height:46px;border-radius:13px;border:0;font-size:26px;font-weight:700;padding:0;background:linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%);color:#111}
html.jour #camp .row .p{background:#000;color:#fff}
#camp .tot{display:flex;justify-content:space-between;margin-top:10px;padding-top:10px;border-top:1px solid var(--line);font-size:14px;color:var(--muted)}
#camp .tot b{color:var(--text,inherit);font-size:15px}
#camp .soon{opacity:.7}
#camp .sect{margin:16px 2px 6px}
#camp .mine{border:1px solid var(--line);border-radius:14px;padding:2px 12px}
#camp .mine div{display:flex;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--line);font-size:13.5px}
#camp .mine div:last-child{border:0}
#camp .mine span{flex:1}
#camp .mine button{border:0;background:none;color:var(--muted);font:inherit;font-size:12.5px;text-decoration:underline;padding:0 2px}
.cst{font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:9px;font-style:normal;white-space:nowrap}
.cw{background:#3a2a14;color:#ffcf8a}.cok{background:#173a22;color:#7be29a}.cno{background:#3d1717;color:#ff9a90}
html.jour .cw{background:#fff1d6;color:#7a4b00}html.jour .cok{background:#ddf5e4;color:#11662f}html.jour .cno{background:#fde2e0;color:#a3201a}
#campDecl{border:1px solid var(--line);border-radius:16px;padding:14px;margin-bottom:12px}
#campDecl h3{margin:0 0 8px;font-size:17px}
#campDecl .mates{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 4px}
#campDecl .mates button{padding:8px 12px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;font:inherit;font-weight:600;font-size:14px}
#campDecl .mates button.on{background:#2f6fe0;border-color:#2f6fe0;color:#fff}
#campDecl .rec{border:1px solid var(--line);border-radius:12px;padding:8px 12px;font-size:14px;margin:10px 0}
#campDecl .rec div{display:flex;justify-content:space-between;padding:3px 0}
#campBan{display:flex;align-items:center;gap:10px;margin:10px 12px 0;padding:11px 13px;border-radius:13px;background:#1f2b3d;border:1px solid #2f4a6e;color:#fff;font:inherit;font-size:13.5px;text-align:left;width:calc(100% - 24px)}
#campBan[hidden]{display:none}
#campBan svg{width:22px;height:22px;color:#9cc0ff;flex:none}
#campBan b{flex:1;font-weight:600}
#campBan small{display:block;font-weight:400;color:#a9bfdc;font-size:12px;margin-top:1px}
html.jour #campBan{background:#e8f0fe;border-color:#b9cdf3;color:#10294f}
html.jour #campBan small{color:#3c5b8a}html.jour #campBan svg{color:#2f6fe0}
`;
document.head.appendChild(css);

/* ---------- écran ---------- */
const sheet = document.createElement('div');
sheet.id = 'camp'; sheet.className = 'sheet hidden';
sheet.innerHTML = `<div class="top">
    <button class="ib" id="cpBack" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
    <h2>Campagnes</h2>
    <button class="ib" id="cpSync" aria-label="Relire"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.3-5.7"/><path d="M20 4v5h-5"/></svg></button></div>
  <div class="body" id="cpBody"></div>`;
document.body.appendChild(sheet);
let decl = null;   // { camp, date, with:Set, note }

function paint(){
  const D = data(), B = $('#cpBody'); if (!B) return;
  if (!D) { B.innerHTML = '<p class="hint" style="color:var(--muted);font-size:14px">Relie d\'abord CIF à SERVICE 2.0 (menu › SERVICE 2.0) : QR code d\'accès et code maître.</p>'; return; }
  const cur = D.c.filter(active), soon = D.c.filter(c => !c.closed && c.from > today());
  let h = '';
  if (decl) {
    const c = D.c.find(x => x.id === decl.camp), n = cnt(c);
    const mates = [...new Set([...(D.mates || []), ...decl.with])];
    h += `<div id="campDecl"><h3>Déclarer ma journée</h3><div style="color:var(--muted);font-size:13px">${esc(c.title)}</div>
      <label class="f" for="cpDate">Jour</label><input type="date" id="cpDate" value="${decl.date}" min="${c.from}" max="${today() < c.to ? today() : c.to}">
      <label class="f" style="margin-top:12px">Équipiers${D.mates?.length ? ' (d\'après le service du jour, touche pour retirer)' : ' (touche pour retirer)'}</label>
      <div class="mates">${mates.map(id => `<button type="button" data-mate="${esc(id)}" class="${decl.with.has(id) ? 'on' : ''}">${esc(id)}</button>`).join('')}<button type="button" data-mate="" class="${decl.with.size ? '' : 'on'}">Seul</button></div>
      <div style="display:flex;gap:8px;margin-top:6px"><select id="cpAdd" style="flex:1"><option value="">+ Ajouter un collègue</option>${['A', 'B'].map(g => (D.agents?.[g] || []).filter(id => id !== D.me && !mates.includes(id)).length ? `<optgroup label="Groupe ${g}">${D.agents[g].filter(id => id !== D.me && !mates.includes(id)).map(id => `<option>${esc(id)}</option>`).join('')}</optgroup>` : '').join('')}<option value="?">Autre (saisir l'indicatif)…</option></select></div>
      <input id="cpOther" placeholder="Indicatif du collègue (ex. B12)" autocomplete="off" autocapitalize="characters" style="margin-top:6px" hidden>
      <div class="rec">${c.infr.map(i => `<div><span>${esc(i.label)}</span><b>${n[i.id] || 0}</b></div>`).join('')}<div style="border-top:1px solid var(--line);margin-top:4px;padding-top:6px"><span>Total</span><b>${total(n)} PV</b></div></div>
      <label class="f" for="cpNote">Note (facultatif)</label><input id="cpNote" value="${esc(decl.note || '')}" placeholder="ex. 2 enlèvements fourrière" autocomplete="off">
      <div style="display:flex;gap:8px;margin-top:14px"><button type="button" class="btn" id="cpSend" style="flex:1;background:#d80f26;color:#fff">Envoyer aux gradés</button><button type="button" class="btn" id="cpX" style="flex:0 0 110px;background:#333;color:#fff">Annuler</button></div>
      <p style="text-align:center;color:var(--muted);font-size:12.5px;margin:10px 0 0">Signée ${esc(D.me)} · validée ou refusée par un gradé dans SERVICE 2.0</p></div>`;
  }
  if (!cur.length && !decl) h += '<p class="hint" style="color:var(--muted);font-size:14px;margin:8px 2px 14px">Aucune campagne en cours qui te concerne.</p>';
  for (const c of cur) { if (decl) break; const n = cnt(c);
    h += `<div class="cpc" data-c="${esc(c.id)}"><h3>${esc(c.title)}</h3><div class="meta">du ${dmy(c.from)} au ${dmy(c.to)}${c.by ? ' · créée par ' + esc(c.by) : ''}</div>
      ${c.places.length ? `<div class="chips">${c.places.map(p => `<span>${esc(p)}</span>`).join('')}</div>` : ''}
      ${c.infr.map(i => `<div class="row"><div class="l">${esc(i.label)}</div><button type="button" class="m" data-d="-1" data-i="${esc(i.id)}" aria-label="Retirer un PV">−</button><span class="n">${n[i.id] || 0}</span><button type="button" class="p" data-d="1" data-i="${esc(i.id)}" aria-label="Ajouter un PV">+</button></div>`).join('')}
      <div class="tot"><span>Aujourd'hui, ${dayTxt(today())}</span><b>${total(n)} PV</b></div>
      <button type="button" class="btn" data-decl="${esc(c.id)}" style="margin-top:12px">Déclarer ma journée</button></div>`; }
  if (soon.length && !decl) h += `<div class="sect">À venir</div>` + soon.map(c => `<div class="cpc soon"><h3>${esc(c.title)}</h3><div class="meta">du ${dmy(c.from)} au ${dmy(c.to)}</div></div>`).join('');
  const mine = D.r.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  if (mine.length && !decl) h += `<div class="sect">Mes déclarations</div><div class="mine">${mine.map(r => { const c = D.c.find(x => x.id === r.camp), s = ST[r.status] || ST.wait;
    const crew = [r.by, ...(r.with || [])].filter(x => x !== D.me);
    return `<div><span>${dmy(r.date)} · ${crew.length ? 'avec ' + esc(crew.join(', ')) : 'seul'} · ${total(r.counts)} PV${c && D.c.filter(active).length > 1 ? ' · ' + esc(c.title) : ''}</span>${r.status === 'wait' && r.by === D.me ? `<button type="button" data-cancel="${esc(r.id)}">annuler</button>` : ''}<i class="cst ${s[1]}">${s[0]}</i></div>`; }).join('')}</div>`;
  B.innerHTML = h;
}

$('#cpBody').addEventListener('click', async e => {
  const D = data(); if (!D) return;
  const st = e.target.closest('[data-d]');
  if (st) { const c = D.c.find(x => x.id === st.closest('[data-c]').dataset.c); const n = {...cnt(c)}; n[st.dataset.i] = Math.max(0, (n[st.dataset.i] || 0) + +st.dataset.d); setCnt(c, n); try { if (+st.dataset.d > 0) navigator.vibrate?.(15); } catch {} paint(); paintBan(); return; }
  const dc = e.target.closest('[data-decl]');
  if (dc) { const c = D.c.find(x => x.id === dc.dataset.decl); if (!total(cnt(c))) return toast('Compte d\'abord tes PV avec les « + »');
    decl = {camp: c.id, date: today(), with: new Set(D.mates?.length === 1 ? D.mates : []), note: ''}; paint(); sheet.querySelector('.body').scrollTop = 0; return; }
  const m = e.target.closest('[data-mate]');
  if (m && decl) { const id = m.dataset.mate; if (!id) decl.with.clear(); else if (decl.with.has(id)) decl.with.delete(id); else decl.with.add(id); decl.note = $('#cpNote').value; decl.date = $('#cpDate').value; paint(); return; }
  if (e.target.closest('#cpX')) { decl = null; paint(); return; }
  if (e.target.closest('#cpOk')) { const v = $('#cpOther').value.trim().toUpperCase().replace(/\s+/g, ''); if (v && v !== D.me) { decl.with.add(v); decl.note = $('#cpNote').value; decl.date = $('#cpDate').value; paint(); } return; }
  if (e.target.closest('#cpSend')) {
    const b = $('#cpSend'); if (b.disabled) return;
    const c = D.c.find(x => x.id === decl.camp), n = cnt(c), date = $('#cpDate').value, other = $('#cpOther').hidden ? '' : $('#cpOther').value.trim().toUpperCase().replace(/\s+/g, '');
    if (!date || date < c.from || date > c.to) return toast('Jour hors de la période de la campagne');
    if (date > today()) return toast('Ce jour n\'est pas encore passé');
    if (!total(n)) return toast('Aucun PV compté');
    const counts = {}; c.infr.forEach(i => { counts[i.id] = n[i.id] || 0; });
    const w = [...decl.with, ...(other ? [other] : [])].filter(x => x && x !== D.me);
    b.disabled = true; toast('Envoi de la déclaration…');
    try { await window.cifCampDeclare({camp: c.id, date, with: [...new Set(w)], counts, note: $('#cpNote').value.trim()});
      setCnt(c, {}); decl = null; paint(); paintBan(); toast('Déclaration envoyée aux gradés'); }
    catch (er) { toast('Envoi impossible : ' + er.message); b.disabled = false; }
    return;
  }
  const cx = e.target.closest('[data-cancel]');
  if (cx) { if (!await ask('Annuler cette déclaration ? Elle n\'a pas encore été validée.', 'Annuler la déclaration')) return;
    try { toast('Annulation…'); await window.cifCampCancel(cx.dataset.cancel); paint(); toast('Déclaration annulée'); } catch (er) { toast('Impossible : ' + er.message); } }
});
/* v3.7.1 : « + Ajouter un collègue » : liste des indicatifs du planning (groupes A et B), ou saisie libre ; plusieurs possibles */
$('#cpBody').addEventListener('change', e => {
  if (e.target.id !== 'cpAdd' || !decl) return;
  const v = e.target.value; decl.note = $('#cpNote').value; decl.date = $('#cpDate').value;
  if (v === '?') { $('#cpOther').hidden = false; $('#cpOther').focus(); $('#cpOther').insertAdjacentHTML('afterend', $('#cpOk') ? '' : '<button type="button" class="btn sec" id="cpOk" style="margin-top:6px">Ajouter</button>'); e.target.value = ''; return; }
  if (v) { decl.with.add(v); paint(); }
});
$('#cpBack').onclick = () => { decl = null; sheet.classList.add('hidden'); };
$('#cpSync').onclick = async () => { toast('Relecture…'); await window.cifS2Refresh?.(); paint(); paintBan(); };
function openCamp(){ if (typeof KEY === 'undefined' || !KEY) return; decl = null; paint(); sheet.classList.remove('hidden'); sheet.querySelector('.body').scrollTop = 0; window.cifS2Refresh?.().then(() => { if (!decl) paint(); paintBan(); }).catch(()=>{}); }
window.cifCampOpen = openCamp;
window.cifCampChanged = () => { if (!sheet.classList.contains('hidden') && !decl) paint(); paintBan(); };

/* ---------- bandeau discret sur l'accueil : campagne en cours qui me concerne ---------- */
const ban = document.createElement('button');
ban.id = 'campBan'; ban.type = 'button'; ban.hidden = true;
document.getElementById('list')?.before(ban);
function paintBan(){
  const D = data(), cur = D ? D.c.filter(active) : [];
  if (!cur.length || typeof KEY === 'undefined' || !KEY) { ban.hidden = true; return; }
  const c = cur[0], n = total(cnt(c));
  ban.innerHTML = `${ICO}<b>${esc(c.title)}<small>Campagne en cours${cur.length > 1 ? ` (+${cur.length - 1})` : ''} · ${n ? n + ' PV aujourd\'hui' : 'touche pour compter tes PV'}</small></b><span style="font-size:18px;opacity:.7">›</span>`;
  ban.hidden = false;
}
ban.onclick = openCamp;
{ const _r = render; render = function(...a){ const r = _r.apply(this, a); try { paintBan(); } catch {} return r; }; }
{ const _lk = lock; lock = function(...a){ sheet.classList.add('hidden'); ban.hidden = true; decl = null; return _lk.apply(this, a); }; }

/* Bouton dans Réglages › Outils (repris dans le menu) */
const h = [...document.querySelectorAll('#settings h3')].find(x => x.textContent === 'Outils');
if (h) { h.insertAdjacentHTML('afterend', '<button class="btn sec" id="t_camp" style="margin-bottom:8px">Campagnes</button>');
  $('#t_camp').onclick = () => { document.getElementById('settings').classList.add('hidden'); openCamp(); }; }
window.cifCampTag = () => { const D = data(); const n = D ? D.c.filter(active).length : 0; return n ? String(n) : ''; };
})();
