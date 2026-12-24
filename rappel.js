'use strict';
/* CIF 2.0 — v3.9.8 : rappel des observations d'un contrôle précédent.
   La même personne (nom et prénom ; date de naissance si elle est connue des deux côtés) ou la même plaque revient :
   les observations déjà notées s'affichent dans le formulaire, avec leur date. « C'est réglé » : le rappel ne revient plus,
   l'observation reste dans l'ancienne fiche.
   Cherché dans les fiches de CE téléphone seulement (elles ne sont pas partagées). Le rappel n'est ni recopié ni envoyé. */
try {
(() => {
  const anchor = $('#diffAlert'); if (!anchor) return;
  const MAX = 3, J = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
  document.head.insertAdjacentHTML('beforeend', `<style id="cifRappel">
.rapB:empty{display:none}
.rap{margin-top:8px;padding:10px 12px;border-radius:12px;border:2px solid #d99a1c;background:#3a2a08;color:#fff;font-size:15px;line-height:1.35}
.rap .h{display:block;font-size:12.5px;font-weight:700;letter-spacing:.03em;color:#ffce6b}
.rap .o{display:block;font-weight:600;margin-top:3px;white-space:pre-line;overflow-wrap:anywhere}
.rap .p{display:block;font-size:13px;color:#f1dcb0;margin-top:2px}
.rap button{margin-top:8px;min-height:40px;padding:0 14px;border:1px solid #d99a1c;border-radius:10px;background:none;color:#fff;font:inherit;font-size:14px;font-weight:600}
.rapM{margin-top:6px;font-size:13px;color:var(--muted)}
html.jour .rap{background:#fff4d9;color:#1c1300}html.jour .rap .h{color:#7a4f00}html.jour .rap .p{color:#5a430f}html.jour .rap button{color:#1c1300}
</style>`);
  anchor.insertAdjacentHTML('afterend', '<div class="rapB" id="rapP"></div>');

  const when = f => { const d = new Date(f.dateHeure); return isNaN(d) ? 'Date inconnue' : `${J[d.getDay()]} ${fmtDT(f.dateHeure)}`; };
  const plates = f => [...(f.vehicules || []), ...(f.vehRef ? [f.vehRef] : [])].map(v => normPlate(v && v.plaque)).filter(p => p.length >= 4);
  // carte grise ou assurance marquée « non présentée » dans la fiche (boutons sous le véhicule) : compte comme une observation
  const DOC = [['cg', 'Carte grise'], ['as', 'Assurance']];
  const docs = f => (f.vehicules || []).flatMap(v => DOC.filter(([k]) => v && v[k] === 'ko').map(([, l]) => `${l} non présentée${v.plaque ? ` (${v.plaque})` : ''}`));
  const text = f => [...docs(f), (f.observations || '').trim()].filter(Boolean).join('\n');
  // contrôles précédents avec une observation, du plus récent au plus ancien
  const past = () => { const now = $('#f_dateHeure').value || '9999'; return FICHES.filter(f => f.id !== EDIT.f.id && !f.obsOk && text(f) && (f.dateHeure || '') <= now).sort((a, b) => (b.dateHeure || '').localeCompare(a.dateHeure || '')); };
  const sameWho = () => { const n = normK($('#f_nom').value), p = normK($('#f_prenom').value), dn = $('#f_dateNaissance').value.trim(), full = /^\d{2}\/\d{2}\/\d{4}$/.test(dn) ? dn : '';
    return !n || !p ? [] : past().filter(f => normK(f.nom) === n && normK(f.prenom) === p && (!full || !f.dateNaissance || f.dateNaissance === full)).map(f => ({f, sure: !!full && f.dateNaissance === full})); };
  const card = (f, head, sub) => `<div class="rap"><span class="h">${head} · ${esc(when(f))}</span><span class="o">${esc(text(f))}</span>${sub ? `<span class="p">${sub}</span>` : ''}<button type="button" data-rapok="${esc(f.id)}">C'est réglé</button></div>`;
  const put = (box, L, html) => { const h = L.slice(0, MAX).map(html).join('') + (L.length > MAX ? `<div class="rapM">+ ${L.length - MAX} observation${L.length - MAX > 1 ? 's' : ''} plus ancienne${L.length - MAX > 1 ? 's' : ''}</div>` : ''); if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; } };

  const seen = new Set();
  function show() {
    if (!EDIT || !KEY) return;
    const W = sameWho(), ids = new Set(W.map(x => x.f.id));
    put($('#rapP'), W, ({f, sure}) => card(f, 'OBSERVATION', sure ? '' : 'Même nom et prénom : date de naissance à vérifier'));
    const V = [];
    document.querySelectorAll('#vehicles .veh').forEach(v => {
      let box = v.querySelector('.rapB'); if (!box) { (v.querySelector('[data-k=hint]') || v.querySelector('.platerow'))?.insertAdjacentHTML('afterend', '<div class="rapB"></div>'); box = v.querySelector('.rapB'); if (!box) return; }
      const p = normPlate(v.querySelector('[data-k=plaque]')?.value), L = p.length < 4 ? [] : past().filter(f => !ids.has(f.id) && plates(f).includes(p)); V.push(...L);
      put(box, L, f => card(f, 'OBSERVATION · MÊME VÉHICULE', esc([(f.nom || '').toUpperCase(), f.prenom].filter(Boolean).join(' ')) + (f.nom ? ' était contrôlé(e) : ' : '') + 'le conducteur peut être différent')); });
    const fresh = [...W.map(x => x.f), ...V].filter(f => !seen.has(f.id)); fresh.forEach(f => seen.add(f.id));
    if (fresh.length && !diffMatches({nom: $('#f_nom').value, prenom: $('#f_prenom').value, dateNaissance: $('#f_dateNaissance').value}).some(x => x.full)) { toast('Déjà contrôlé : observation à lire'); navigator.vibrate?.(120); }
  }
  let t = 0; const later = () => { clearTimeout(t); t = setTimeout(show, 250); };
  for (const ev of ['input', 'change', 'focusout']) $('#form').addEventListener(ev, e => { if (e.target.matches?.('#f_nom,#f_prenom,#f_dateNaissance,#f_dateHeure,#vehicles input,#vehicles select')) later(); });
  { const _o = openForm; openForm = function (...a) { seen.clear(); const r = _o.apply(this, a); show(); return r; }; }
  { const _i = idInherit; idInherit = function (...a) { const r = _i.apply(this, a); later(); return r; }; }
  { const _v = renderVehicles; renderVehicles = function (...a) { const r = _v.apply(this, a); later(); return r; }; }
  { const _t = plateTidy; plateTidy = function (...a) { const r = _t.apply(this, a); later(); return r; }; }
  { const _c = closeForm; closeForm = function (...a) { clearTimeout(t); return _c.apply(this, a); }; }
  $('#form').addEventListener('click', async e => {
    const b = e.target.closest('[data-rapok]'); if (!b) return; e.preventDefault();
    const f = FICHES.find(x => x.id === b.dataset.rapok); if (!f) return;
    f.obsOk = Date.now(); try { await saveFiche(f); toast('Réglé : ce rappel ne reviendra plus'); } catch { delete f.obsOk; toast('Enregistrement impossible'); } show();
  });
  // une observation modifiée ensuite redevient un rappel
  $('#f_observations').addEventListener('input', () => { if (EDIT) delete EDIT.f.obsOk; });
  const more = $('#f2more small'); if (more) more.textContent = 'observations, photos, SIGNA…';
  { const lk = $('#lock'); if (lk) new MutationObserver(() => { if (!lk.classList.contains('hidden')) document.querySelectorAll('.rapB').forEach(b => { b.innerHTML = ''; delete b.dataset.h; }); }).observe(lk, {attributes: true, attributeFilter: ['class']}); }
})();
} catch (e) { console.error('rappel.js', e); }
