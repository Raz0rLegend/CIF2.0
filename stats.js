/* CIF 2.0 — stats.js : compte du mois à côté du filtre « Tous » (v3.9.20) : CIF, CI deux-roues, CI voiture.
   Un petit registre chiffré (LEARN.stats, repris dans la sauvegarde) garde pour chaque fiche son numéro interne, son genre et son
   mois, jamais l'identité : le compte reste juste quand les archives sont effacées. Une fiche supprimée avant d'être archivée est
   retirée du compte ; une fiche reçue d'un collègue par QR code n'est pas comptée. Mois = date du contrôle. 13 mois gardés. */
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
    if (ch) { for (const id in S) if (S[id].slice(1) < lim) delete S[id]; saveLearn().catch(() => {}); }
  }
  const count = m => { const c = {C: 0, M: 0, V: 0, A: 0}; for (const v of Object.values(LEARN.stats || {})) if (v.slice(1) === m) c[v[0]]++; return c; };

  document.head.insertAdjacentHTML('beforeend', `<style>
#vfPill{flex:none}
#stPill{display:inline-flex;align-items:center;gap:11px;margin-left:auto;padding:7px 12px;min-height:34px;border-radius:18px;border:1px solid var(--line);background:var(--panel);color:var(--muted);font:inherit;font-size:14px;white-space:nowrap}
#stPill b{color:var(--text,inherit);font-weight:700} #stPill span{display:inline-flex;align-items:center;gap:5px} #stPill svg{width:20px;height:20px}
@media(max-width:380px){#stPill{gap:7px;padding:7px 9px;font-size:13px} #stPill svg{width:17px;height:17px} #vfBar{padding-left:10px!important;padding-right:10px!important}}
#stBox{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center}
#stBox>div{width:100%;max-width:560px;max-height:80vh;overflow-y:auto;background:var(--panel);border-radius:18px 18px 0 0;padding:18px 18px calc(env(safe-area-inset-bottom) + 18px)}
#stBox h2{margin:0 0 10px;font-size:18px} #stBox table{width:100%;border-collapse:collapse;font-size:16px} #stBox th{font-size:13px;font-weight:600;color:var(--muted)}
#stBox th,#stBox td{padding:11px 4px;text-align:center;border-bottom:1px solid var(--line)} #stBox th:first-child,#stBox td:first-child{text-align:left} #stBox tr.now td{font-weight:700}
#stBox button{width:100%;min-height:48px;margin-top:14px;border-radius:12px;border:1px solid var(--line);background:none;color:inherit;font:inherit}
</style>`);
  $('#vfBar').insertAdjacentHTML('beforeend', '<button type="button" id="stPill"></button>');
  function paint() {
    if (!KEY) return; sync();
    const m = ym(new Date()), c = count(m), p = $('#stPill');
    p.classList.toggle('hidden', !!VFILTER);
    p.setAttribute('aria-label', `${name(m, {month: 'long'})} : ${c.C} CIF, ${c.M} CI deux-roues, ${c.V} CI voiture`);
    p.innerHTML = `<span>${esc(name(m, {month: 'short'}))}</span><span>CIF <b>${c.C}</b></span><span>CI ${VICON['2RM']}<b>${c.M}</b></span><span>CI ${VICON.VL}<b>${c.V}</b></span>`;
  }
  $('#stPill').onclick = () => {
    const now = ym(new Date()), ms = [...new Set([now, ...Object.values(LEARN.stats || {}).map(v => v.slice(1))])].sort().reverse(), rows = ms.map(m => [m, count(m)]), oth = rows.some(([, c]) => c.A);
    document.body.insertAdjacentHTML('beforeend', `<div id="stBox" role="dialog" aria-label="Contrôles par mois"><div><h2>Contrôles par mois</h2><table><tr><th>Mois</th><th>CIF</th><th>CI 2 roues</th><th>CI voiture</th>${oth ? '<th>CI autres</th>' : ''}</tr>
      ${rows.map(([m, c]) => `<tr class="${m === now ? 'now' : ''}"><td>${esc(name(m, {month: 'long', year: 'numeric'}).replace(/^./, x => x.toUpperCase()))}</td><td>${c.C}</td><td>${c.M}</td><td>${c.V}</td>${oth ? `<td>${c.A}</td>` : ''}</tr>`).join('')}</table><button type="button">Fermer</button></div></div>`);
    const box = $('#stBox'); box.onclick = e => { if (e.target === box || e.target.closest('button')) box.remove(); };
  };
  { const base = render; render = function (...a) { const r = base.apply(this, a); paint(); return r; }; }
  { const base = purge; purge = async function () { sync(); return base(); }; }   // compter avant d'effacer les vieilles archives
  { const base = removeFiche; removeFiche = async function (id) { const f = FICHES.find(x => x.id === id); await base(id); if (f && f.status !== 'archived' && LEARN.stats?.[id]) { delete LEARN.stats[id]; await saveLearn().catch(() => {}); } }; }
  { const base = lock; lock = function (...a) { $('#stBox')?.remove(); $('#stPill').innerHTML = ''; return base.apply(this, a); }; }
  if (KEY) paint();
})();
