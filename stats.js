/* CIF 2.0 — stats.js : compte du mois à côté du filtre « Tous » (v3.9.20) : CIF, CI deux-roues, CI voiture.
   Un petit registre chiffré (LEARN.stats, repris dans la sauvegarde) garde pour chaque fiche son numéro interne, son genre et son
   mois, jamais l'identité : le compte reste juste quand les archives sont effacées. Une fiche supprimée avant d'être archivée est
   retirée du compte ; une fiche reçue d'un collègue par QR code n'est pas comptée. Mois = date du contrôle. 13 mois gardés.
   PV : saisis à la main dans le détail par mois (LEARN.pv), même durée, même chiffrement. */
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
    if (ch) { for (const id in S) if (S[id].slice(1) < lim) delete S[id]; if (LEARN.pv) LEARN.pv = LEARN.pv.filter(p => p.d.slice(0, 7) >= lim); saveLearn().catch(() => {}); }
  }
  const count = m => { const c = {C: 0, M: 0, V: 0, A: 0}; for (const v of Object.values(LEARN.stats || {})) if (v.slice(1) === m) c[v[0]]++; return c; };

  document.head.insertAdjacentHTML('beforeend', `<style>
#vfPill{flex:none}
#stPill{display:inline-flex;align-items:center;gap:11px;margin-left:auto;padding:7px 12px;min-height:34px;border-radius:18px;border:1px solid var(--line);background:var(--panel);color:var(--muted);font:inherit;font-size:14px;white-space:nowrap}
#stPill b{color:var(--text,inherit);font-weight:700} #stPill span{display:inline-flex;align-items:center;gap:5px} #stPill svg{width:20px;height:20px}
@media(max-width:380px){#stPill{gap:7px;padding:7px 9px;font-size:13px} #stPill svg{width:17px;height:17px} #vfBar{padding-left:10px!important;padding-right:10px!important}}
#stBox{position:fixed;inset:0;z-index:29;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
#stBox>div{width:100%;max-width:560px;max-height:80vh;overflow-y:auto;background:var(--panel);border-radius:18px 18px 0 0;padding:18px 18px calc(env(safe-area-inset-bottom) + 18px)}
#stBox h2{margin:0 0 10px;font-size:18px} #stBox table{width:100%;border-collapse:collapse;font-size:16px} #stBox th{font-size:13px;font-weight:600;color:var(--muted)}
#stBox th,#stBox td{padding:11px 4px;text-align:center;border-bottom:1px solid var(--line)} #stBox th:first-child,#stBox td:first-child{text-align:left} #stBox tr.on td{font-weight:700;background:rgba(77,141,255,.16)} #stBox tr[data-m]{cursor:pointer}
#stBox h3{margin:18px 0 6px;font-size:16px} #stBox .stv{color:var(--muted);margin:6px 0} #stBox .stl{display:block;margin:12px 0 5px;font-size:14px;color:var(--muted)}
#stBox input{width:100%;min-height:46px;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--field,var(--panel));color:inherit;font:inherit;font-size:16px}
#stBox .stn{display:flex;gap:8px} #stBox .stn input{text-align:center;font-weight:700} #stBox .stn button{flex:0 0 60px;margin:0;font-size:22px}
#stBox .stc{display:flex;flex-wrap:wrap;gap:8px;margin-top:9px} #stBox .stc button{width:auto;min-height:38px;margin:0;padding:6px 13px;border-radius:19px;font-size:14px}
#stBox button{width:100%;min-height:48px;margin-top:14px;border-radius:12px;border:1px solid var(--line);background:none;color:inherit;font:inherit}
#stBox button.go{background:#2455c3;border-color:#2455c3;color:#fff;font-weight:700} #stBox button.ko{color:#ff5a52;border-color:#ff5a52}
#stBox button.pvl{display:flex;align-items:center;gap:12px;margin:0;padding:8px 4px;border:0;border-bottom:1px solid var(--line);border-radius:0;text-align:left} #stBox .pvl span:nth-child(2){flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--muted)}
</style>`);
  $('#vfBar').insertAdjacentHTML('beforeend', '<button type="button" id="stPill"></button>');
  function paint() {
    if (!KEY) return; sync();
    const m = ym(new Date()), c = count(m), p = $('#stPill');
    p.classList.toggle('hidden', !!VFILTER);
    p.setAttribute('aria-label', `${name(m, {month: 'long'})} : ${c.C} CIF, ${c.M} CI deux-roues, ${c.V} CI voiture`);
    p.innerHTML = `<span>${esc(name(m, {month: 'short'}))}</span><span>CIF <b>${c.C}</b></span><span>CI ${VICON['2RM']}<b>${c.M}</b></span><span>CI ${VICON.VL}<b>${c.V}</b></span>`;
  }
  /* ---------- Détail par mois, et PV saisis par l'agent (LEARN.pv : date, nombre, motif facultatif ; ni nom ni plaque) ---------- */
  const today = () => { const d = new Date(); return ym(d) + '-' + String(d.getDate()).padStart(2, '0'); };
  const cap = t => t.replace(/^./, x => x.toUpperCase());
  const pvs = m => (LEARN.pv || []).filter(p => p.d.slice(0, 7) === m), pvN = m => pvs(m).reduce((t, p) => t + p.n, 0);
  let cur = '', form = null;   // mois affiché sous le tableau ; PV en cours de saisie {id, d, n, t}
  function months() { const now = ym(new Date()); return [...new Set([now, cur || now, ...Object.values(LEARN.stats || {}).map(v => v.slice(1)), ...(LEARN.pv || []).map(p => p.d.slice(0, 7))])].sort().reverse(); }
  function view() {
    const box = $('#stBox'); if (!box) return;
    const now = ym(new Date()), rows = months().map(m => [m, count(m)]), oth = rows.some(([, c]) => c.A), L = pvs(cur).sort((a, b) => b.d.localeCompare(a.d) || b.at - a.at);
    const mots = [...new Set((LEARN.pv || []).slice().sort((a, b) => b.at - a.at).map(p => p.t).filter(Boolean))].slice(0, 5);
    box.firstElementChild.innerHTML = form ? `<h2>${form.id ? 'Modifier les PV' : 'Ajouter des PV'}</h2>
      <label class="stl" for="pvD">Date</label><input type="date" id="pvD" value="${esc(form.d)}" max="${today()}">
      <label class="stl" for="pvN">Nombre de PV</label><div class="stn"><button type="button" data-n="-1" aria-label="Un de moins">−</button><input id="pvN" inputmode="numeric" maxlength="3" value="${form.n}"><button type="button" data-n="1" aria-label="Un de plus">+</button></div>
      <label class="stl" for="pvT">Motif (facultatif)</label><input id="pvT" maxlength="60" value="${esc(form.t)}" placeholder="ex. Stationnement" autocomplete="off">
      ${mots.length ? `<div class="stc">${mots.map(t => `<button type="button" data-mot="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
      <button type="button" class="go" data-a="save">Enregistrer</button>${form.id ? '<button type="button" class="ko" data-a="del">Supprimer</button>' : ''}<button type="button" data-a="back">Annuler</button>`
    : `<h2>Contrôles et PV par mois</h2><table><tr><th>Mois</th><th>CIF</th><th>CI 2 roues</th><th>CI voiture</th>${oth ? '<th>CI autres</th>' : ''}<th>PV</th></tr>
      ${rows.map(([m, c]) => `<tr data-m="${esc(m)}" class="${m === cur ? 'on' : ''}"><td>${esc(cap(name(m, {month: 'short', year: 'numeric'})))}</td><td>${c.C}</td><td>${c.M}</td><td>${c.V}</td>${oth ? `<td>${c.A}</td>` : ''}<td>${pvN(m)}</td></tr>`).join('')}</table>
      <h3>PV de ${esc(name(cur, {month: 'long', year: 'numeric'}))} : ${pvN(cur)}</h3>
      ${L.length ? L.map(p => `<button type="button" class="pvl" data-pv="${esc(p.id)}"><span>${esc(p.d.slice(8) + '/' + p.d.slice(5, 7))}</span><span>${esc(p.t || 'Sans motif')}</span><b>${p.n}</b></button>`).join('') : '<p class="stv">Aucun PV ce mois-ci.</p>'}
      <button type="button" class="go" data-a="add">+ Ajouter des PV</button><button type="button" data-a="close">Fermer</button>`;
  }
  const read = () => { form.d = $('#pvD').value; form.t = $('#pvT').value.trim(); form.n = Math.max(0, Math.min(999, parseInt($('#pvN').value, 10) || 0)); };
  async function click(e) {
    const box = $('#stBox'), b = e.target.closest('button,tr[data-m]');
    if (e.target === box) { if (!form) box.remove(); return; }
    if (!b) return; const a = b.dataset.a;
    if (b.dataset.m) { cur = b.dataset.m; return view(); }
    if (b.dataset.n) { read(); $('#pvN').value = Math.max(1, Math.min(999, form.n + +b.dataset.n)); return; }
    if (b.dataset.mot) { $('#pvT').value = b.dataset.mot; return; }
    if (b.dataset.pv) { const p = (LEARN.pv || []).find(x => x.id === b.dataset.pv); if (p) form = {...p}; return view(); }
    if (a === 'close') return box.remove();
    if (a === 'add') { const t = today(); form = {d: cur === t.slice(0, 7) ? t : cur + '-01', n: 1, t: ''}; return view(); }
    if (a === 'back') { form = null; return view(); }
    const old = LEARN.pv || [];
    if (a === 'save') { read(); if (!form.d || form.d > today()) return toast('Vérifie la date'); if (!form.n) return toast('Indique le nombre de PV');
      const p = {id: form.id || uid(), d: form.d, n: form.n, t: form.t, at: form.at || Date.now()}; LEARN.pv = [...old.filter(x => x.id !== p.id), p]; cur = p.d.slice(0, 7); }
    else if (a === 'del') { if (!await ask(`Supprimer ${form.n} PV du ${form.d.slice(8)}/${form.d.slice(5, 7)} ?`, 'Supprimer') || !form) return; LEARN.pv = old.filter(x => x.id !== form.id); }
    else return;
    try { await saveLearn(); toast(a === 'del' ? 'PV supprimés' : 'PV enregistrés'); form = null; } catch { LEARN.pv = old; toast('Enregistrement impossible'); }
    view();
  }
  $('#stPill').onclick = () => {
    $('#stBox')?.remove(); cur = ym(new Date()); form = null;
    document.body.insertAdjacentHTML('beforeend', '<div id="stBox" role="dialog" aria-label="Contrôles et PV par mois"><div></div></div>');
    $('#stBox').onclick = click; view();
  };
  { const base = render; render = function (...a) { const r = base.apply(this, a); paint(); return r; }; }
  { const base = purge; purge = async function () { sync(); return base(); }; }   // compter avant d'effacer les vieilles archives
  { const base = removeFiche; removeFiche = async function (id) { const f = FICHES.find(x => x.id === id); await base(id); if (f && f.status !== 'archived' && LEARN.stats?.[id]) { delete LEARN.stats[id]; await saveLearn().catch(() => {}); } }; }
  { const base = lock; lock = function (...a) { $('#stBox')?.remove(); form = null; $('#stPill').innerHTML = ''; return base.apply(this, a); }; }
  if (KEY) paint();
})();
