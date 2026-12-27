/* CIF 2.0 — stats.js : compte du mois à côté du filtre « Tous » (v3.9.20) : CIF, CI deux-roues, CI voiture.
   Un petit registre chiffré (LEARN.stats, repris dans la sauvegarde) garde pour chaque fiche son numéro interne, son genre et son
   mois, jamais l'identité : le compte reste juste quand les archives sont effacées. Une fiche supprimée avant d'être archivée est
   retirée du compte ; une fiche reçue d'un collègue par QR code n'est pas comptée. Mois = date du contrôle. 13 mois gardés.
   PV : comptés dans le détail par mois, même durée, même chiffrement. */
(() => {
  const kind = f => { if ((f.type || 'CI') === 'CIF') return 'C'; const t = (f.vehicules || []).map(v => v.type || 'Autre').find(x => x === '2RM' || x === 'VL'); return t === '2RM' ? 'M' : t === 'VL' ? 'V' : 'A'; };
  const ym = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const month = f => /^\d{4}-\d{2}/.test(f.dateHeure || '') ? f.dateHeure.slice(0, 7) : ym(new Date(f.createdAt || Date.now()));
  const name = (m, o) => new Date(+m.slice(0, 4), +m.slice(5) - 1, 1).toLocaleDateString('fr-FR', o);
  function sync() {
    if (!KEY) return;
    const S = LEARN.stats ||= {}; let ch = false;
    for (const f of FICHES) { if (f.recu) continue; const v = kind(f) + month(f); if (S[f.id] !== v) { S[f.id] = v; ch = true; } }
    const n = new Date(), lim = ym(new Date(n.getFullYear(), n.getMonth() - 12, 1));
    if (ch) { for (const id in S) if (S[id].slice(1) < lim) delete S[id]; for (const d in LEARN.pv) if (d.slice(0, 7) < lim) delete LEARN.pv[d]; for (const k in LEARN.pvc) if (LEARN.pvc[k][0].slice(0, 7) < lim) delete LEARN.pvc[k]; saveLearn().catch(() => {}); }
  }
  const count = m => { const c = {C: 0, M: 0, V: 0, A: 0}; for (const v of Object.values(LEARN.stats || {})) if (v.slice(1) === m) c[v[0]]++; return c; };

  document.head.insertAdjacentHTML('beforeend', `<style>
#vfPill{flex:none}
#stPill{display:inline-flex;align-items:center;gap:9px;margin-left:auto;padding:7px 10px;min-height:34px;border-radius:18px;border:1px solid var(--line);background:var(--panel);color:var(--muted);font:inherit;font-size:13px;white-space:nowrap}
#stPill b{color:var(--text,inherit);font-weight:700} #stPill span{display:inline-flex;align-items:center;gap:3px} #stPill svg{width:18px;height:18px}
@media(max-width:380px){#stPill{gap:6px;padding:7px 8px;font-size:12.5px} #stPill svg{width:16px;height:16px} #vfBar{padding-left:10px!important;padding-right:10px!important}}
#stBox{position:fixed;inset:0;z-index:29;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
#stBox>div{width:100%;max-width:560px;max-height:80vh;overflow-y:auto;background:var(--panel);border-radius:18px 18px 0 0;padding:18px 18px calc(env(safe-area-inset-bottom) + 18px)}
#stBox h2{margin:0 0 10px;font-size:18px} #stBox table{width:100%;border-collapse:collapse;font-size:16px} #stBox th{font-size:13px;font-weight:600;color:var(--muted)}
#stBox th,#stBox td{padding:11px 4px;text-align:center;border-bottom:1px solid var(--line)} #stBox th:first-child,#stBox td:first-child{text-align:left} #stBox tr.on td{font-weight:700;background:rgba(77,141,255,.16)} #stBox tr[data-m]{cursor:pointer}
#stBox h3{margin:18px 0 6px;font-size:16px}
#stBox .stn{display:flex;align-items:center;gap:10px;margin:4px 0 10px} #stBox .stn button{flex:0 0 58px;margin:0;font-size:26px;line-height:1} #stBox #pvNb{min-width:44px;text-align:center;font-size:22px}
#stBox .std{position:relative;flex:1;min-height:48px;display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);border-radius:12px} #stBox .std input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
#stBox button{width:100%;min-height:48px;margin-top:14px;border-radius:12px;border:1px solid var(--line);background:none;color:inherit;font:inherit}
#stBox button.go{background:#2455c3;border-color:#2455c3;color:#fff;font-weight:700}
#stBox button.pvl{display:flex;align-items:center;gap:12px;margin:0;padding:8px 4px;border:0;border-bottom:1px solid var(--line);border-radius:0;text-align:left} #stBox .pvl span:nth-child(2){flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted)}
</style>`);
  $('#vfBar').insertAdjacentHTML('beforeend', '<button type="button" id="stPill"></button>');
  function paint() {
    if (!KEY) return; sync();
    const m = ym(new Date()), c = count(m), p = $('#stPill');
    p.classList.toggle('hidden', !!VFILTER);
    p.setAttribute('aria-label', `${name(m, {month: 'long'})} : ${c.C} CIF, ${c.M} CI deux-roues, ${c.V} CI voiture, ${pvN(m)} PV`);
    p.innerHTML = `<span>${esc(name(m, {month: 'short'}))}</span><span>CIF <b>${c.C}</b></span><span>CI ${VICON['2RM']}<b>${c.M}</b></span><span>CI ${VICON.VL}<b>${c.V}</b></span><span>PV <b>${pvN(m)}</b></span>`;
  }
  /* ---------- Détail par mois et PV ----------
     LEARN.pv  : { 'AAAA-MM-JJ': nombre }, compté à la main avec « + » (aucun motif, ni nom, ni plaque)
     LEARN.pvc : { idDéclaration: [jour, nombre, campagne, idCampagne] }, déclarations de campagne où l'agent figure (déclarant ou
                 collègue ajouté), reprises des données communes ; refusées ou annulées : retirées. */
  const today = () => { const d = new Date(); return ym(d) + '-' + String(d.getDate()).padStart(2, '0'); };
  const dm = d => d.slice(8) + '/' + d.slice(5, 7), cap = t => t.replace(/^./, x => x.toUpperCase());
  const sum = (o, m, f) => Object.entries(o || {}).reduce((t, [k, v]) => t + (f(k, v)[0].slice(0, 7) === m ? f(k, v)[1] : 0), 0);
  const pvN = m => sum(LEARN.pv, m, (k, v) => [k, v]) + sum(LEARN.pvc, m, (k, v) => v);
  let q = Promise.resolve(); const save = () => (q = q.then(() => KEY && saveLearn()).catch(() => toast('Enregistrement impossible')));   // un appui après l'autre
  function syncCamp() {
    const D = KEY && window.cifCampPv?.(); if (!D) return;
    const P = LEARN.pvc ||= {}, was = JSON.stringify(P), ids = new Set(D.r.map(r => r.id));
    for (const id in P) if (!ids.has(id) && D.c.includes(P[id][3])) delete P[id];   // déclaration annulée (une campagne supprimée ou archivée garde ses PV)
    for (const r of D.r) if (r.status === 'no' || !r.n) delete P[r.id]; else P[r.id] = [r.date, r.n, r.title, r.camp];
    if (JSON.stringify(P) !== was) { save(); paint(); }
  }
  let cur = '', day = '';   // mois affiché, jour compté
  function view() {
    const box = $('#stBox'); if (!box) return;
    const ms = [...new Set([ym(new Date()), cur, ...Object.values(LEARN.stats || {}).map(v => v.slice(1)), ...Object.keys(LEARN.pv || {}).map(d => d.slice(0, 7)), ...Object.values(LEARN.pvc || {}).map(p => p[0].slice(0, 7))])].sort().reverse();
    const rows = ms.map(m => [m, count(m)]), oth = rows.some(([, c]) => c.A);
    const L = [...Object.entries(LEARN.pv || {}).map(([d, n]) => [d, n, '']), ...Object.values(LEARN.pvc || {})].filter(p => p[0].slice(0, 7) === cur).sort((a, b) => b[0].localeCompare(a[0]) || (a[2] ? 1 : -1));
    const el = box.firstElementChild, top = el.scrollTop;
    el.innerHTML = `<h2>Contrôles et PV par mois</h2><table><tr><th>Mois</th><th>CIF</th><th>CI 2 roues</th><th>CI voiture</th>${oth ? '<th>CI autres</th>' : ''}<th>PV</th></tr>
      ${rows.map(([m, c]) => `<tr data-m="${esc(m)}" class="${m === cur ? 'on' : ''}"><td>${esc(cap(name(m, {month: 'short', year: 'numeric'})))}</td><td>${c.C}</td><td>${c.M}</td><td>${c.V}</td>${oth ? `<td>${c.A}</td>` : ''}<td>${pvN(m)}</td></tr>`).join('')}</table>
      <h3>PV de ${esc(name(cur, {month: 'long', year: 'numeric'}))} : ${pvN(cur)}</h3>
      <div class="stn"><label class="std">${day === today() ? 'Aujourd\'hui' : esc(dm(day))} <small>▾</small><input type="date" id="pvD" aria-label="Jour des PV" value="${esc(day)}" max="${today()}"></label>
        <button type="button" data-n="-1" aria-label="Un PV de moins">−</button><b id="pvNb">${(LEARN.pv || {})[day] || 0}</b><button type="button" class="go" data-n="1" aria-label="Un PV de plus">+</button></div>
      ${L.map(([d, n, t]) => `<button type="button" class="pvl"${t ? ' disabled' : ` data-day="${esc(d)}"`}><span>${esc(dm(d))}</span><span>${t ? 'Campagne : ' + esc(t) : ''}</span><b>${n}</b></button>`).join('')}
      <button type="button" data-a="close">Fermer</button>`;
    el.scrollTop = top;
  }
  function click(e) {
    const box = $('#stBox'), b = e.target.closest('button,tr[data-m]');
    if (e.target === box || b?.dataset.a === 'close') return box.remove();
    if (!b) return;
    if (b.dataset.m) { cur = b.dataset.m; const t = today(); day = cur === t.slice(0, 7) ? t : cur + '-' + String(new Date(+cur.slice(0, 4), +cur.slice(5), 0).getDate()).padStart(2, '0'); }
    else if (b.dataset.day) day = b.dataset.day;
    else if (b.dataset.n) { const P = LEARN.pv ||= {}, n = Math.max(0, Math.min(999, (P[day] || 0) + +b.dataset.n)); if (n) P[day] = n; else delete P[day]; save(); paint(); }
    view();
  }
  $('#stPill').onclick = () => {
    $('#stBox')?.remove(); day = today(); cur = day.slice(0, 7); syncCamp();
    document.body.insertAdjacentHTML('beforeend', '<div id="stBox" role="dialog" aria-label="Contrôles et PV par mois"><div></div></div>');
    const box = $('#stBox'); box.onclick = click; view();
    box.addEventListener('change', e => { if (e.target.id !== 'pvD') return; const v = e.target.value; if (!v || v > today()) toast('Vérifie la date'); else { day = v; cur = v.slice(0, 7); } view(); });
    window.cifS2Refresh?.(true)?.then?.(() => { syncCamp(); view(); })?.catch?.(() => {});
  };
  { const base = window.cifCampChanged; window.cifCampChanged = () => { base?.(); syncCamp(); if ($('#stBox')) view(); }; }
  { const base = render; render = function (...a) { const r = base.apply(this, a); paint(); return r; }; }
  { const base = purge; purge = async function () { sync(); return base(); }; }   // compter avant d'effacer les vieilles archives
  { const base = removeFiche; removeFiche = async function (id) { const f = FICHES.find(x => x.id === id); await base(id); if (f && f.status !== 'archived' && LEARN.stats?.[id]) { delete LEARN.stats[id]; await saveLearn().catch(() => {}); } }; }
  { const base = lock; lock = function (...a) { $('#stBox')?.remove(); $('#stPill').innerHTML = ''; return base.apply(this, a); }; }
  if (KEY) paint();
})();
