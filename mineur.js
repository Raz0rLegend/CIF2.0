'use strict';
/* CIF 2.0 — v3.9.10 : mineur contrôlé avec d'autres personnes : les adultes du même contrôle sont proposés comme responsable légal.
   Dans le formulaire (sous « Responsable légal ») et dans la fiche enregistrée, si le parent a été saisi après l'enfant.
   L'appli ne devine pas le lien : l'agent touche « Père », « Mère » ou « Autre ». */
try {
(() => {
  const box = $('#respBox'), inp = $('#f_respLegal'); if (!box || !inp) return;
  document.head.insertAdjacentHTML('beforeend', `<style id="cifMineur">
.rlS{margin-top:8px;padding:8px 12px 10px;border:1px solid var(--line);border-radius:12px;background:var(--panel)}
.rlS:empty{display:none}
.rlS .h{font-size:12.5px;color:var(--muted)}
.rlS .p{display:flex;align-items:center;gap:6px;margin-top:8px}
.rlS .p span{flex:1;min-width:0;font-size:15px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}
.rlS .p small{display:block;font-weight:400;font-size:12.5px;color:var(--muted)}
.rlS .p button{flex:0 0 auto;min-height:40px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:none;color:inherit;font:inherit;font-size:14px;font-weight:600}
</style>`);
  inp.insertAdjacentHTML('afterend', '<div class="rlS" id="rlForm"></div>');

  /* personnes du même contrôle : liées par « personne suivante » / passager, regroupées dans la liste, ou enregistrées dans le même créneau */
  function mates(f, at) {
    const root = f.avec || f.id, w = +SETTINGS.groupMin * 6e4, t = new Date(at || f.dateHeure).getTime(), ids = new Set((GROUPS.get(f.id)?.ids) || []), known = GROUPS.has(f.id) || FICHES.some(x => x.id === f.id);
    return FICHES.filter(x => x.id !== f.id && (x.id === root || x.avec === root || ids.has(x.id) || (!known && w && !x.gCut && Math.abs(new Date(x.dateHeure) - t) <= w)));
  }
  const name = x => [(x.nom || '').toUpperCase(), x.prenom].filter(Boolean).join(' ');
  function adults(f, nom, at) {
    const seen = new Set(), fam = normK(nom);
    return mates(f, at).filter(x => x.nom && !isMinor(x)).filter(x => { const k = normK(x.nom) + normK(x.prenom); return seen.has(k) ? false : seen.add(k); })
      .map(x => ({x, same: !!fam && normK(x.nom) === fam, age: ageOf(x)})).sort((a, b) => b.same - a.same).slice(0, 4);
  }
  const html = (L, cur) => { const R = L.filter(({x}) => !normK(cur).includes(normK(name(x)))); return !R.length ? '' : `<div class="h">Présent${R.length > 1 ? 's' : R[0].x.sexe === 'F' ? 'e' : ''} pendant ce contrôle : responsable légal ?</div>` + R.map(({x, same, age}) => `<div class="p"><span>${esc(name(x))}<small>${[same ? 'même nom' : '', age === null ? 'âge non renseigné' : `${age} ans`].filter(Boolean).join(' · ')}</small></span>${(x.sexe === 'F' ? ['Mère', 'Autre'] : x.sexe === 'M' ? ['Père', 'Autre'] : ['Père', 'Mère', 'Autre']).map(l => `<button type="button" data-rl="${esc(x.id)}" data-l="${l}">${l}</button>`).join('')}</div>`).join(''); };
  const text = (x, l) => name(x) + (l === 'Autre' ? '' : ` (${l.toLowerCase()})`) + (x.telephone ? `, tél. ${x.telephone}` : '');
  const join = (a, b) => (a = String(a || '').trim()) ? `${a} et ${b}` : b;

  const show = () => { const b = $('#rlForm'); if (!EDIT || !KEY || box.classList.contains('hidden')) { b.innerHTML = ''; return; }
    const a = ageOf({dateNaissance: $('#f_dateNaissance').value, dateHeure: $('#f_dateHeure').value}); b.innerHTML = a !== null && a < 18 ? html(adults(EDIT.f, $('#f_nom').value, $('#f_dateHeure').value), inp.value) : ''; };
  { const _s = syncNew; syncNew = function (...a) { const r = _s.apply(this, a); show(); return r; }; }
  { const _o = openForm; openForm = function (...a) { const r = _o.apply(this, a); show(); return r; }; }
  inp.addEventListener('input', show); $('#f_nom').addEventListener('change', show);
  $('#rlForm').addEventListener('click', e => { const b = e.target.closest('[data-rl]'), x = b && FICHES.find(y => y.id === b.dataset.rl); if (!x || !EDIT) return; inp.value = join(inp.value, text(x, b.dataset.l)); show(); draftSoon(); });

  /* fiche enregistrée d'un mineur sans responsable légal */
  { const _d = openDetail; openDetail = async function (f) { await _d(f); if (DETAIL !== f.id || !isMinor(f) || f.respLegal || f.status !== 'pending') return;
    const h = html(adults(f, f.nom), ''); if (!h) return;
    $('#detBody .hero')?.insertAdjacentHTML('afterend', `<div class="rlS" id="rlDet">${h}</div>`);
    $('#rlDet').onclick = async e => { const b = e.target.closest('[data-rl]'), x = b && FICHES.find(y => y.id === b.dataset.rl); if (!x) return; f.respLegal = text(x, b.dataset.l); try { await saveFiche(f); toast('Responsable légal ajouté'); } catch { toast('Enregistrement impossible'); } render(); openDetail(f); }; }; }
})();
} catch (e) { console.error('mineur.js', e); }
