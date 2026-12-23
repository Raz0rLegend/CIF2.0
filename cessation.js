'use strict';
/* CIF 2.0 — v3.9.13 : cessation de recherche, motifs tout prêts, diffusion éphémère ou permanente.
   • Coche verte : cessation. La diffusion quitte la liste (plus d'alerte rouge) et passe dans « Recherches terminées ».
   • Éphémère : ne vaut que pour le jour même ; à minuit elle s'éteint seule (d.end = 'AAAA-MM-JJ', dernier jour valable).
   • Au contrôle, une personne ou une plaque anciennement diffusée est signalée en orange, avec son motif : cessation notée, ou
     simple fin de journée sans cessation (à vérifier : ce n'est pas la même chose).
   Les recherches terminées sont rangées À PART des diffusions en cours (st.diffOld, LEARN.diffOld) : une version plus ancienne de
   l'appli ne les voit donc pas et ne peut pas les signaler « recherchées ».
   Conservation : 12 mois après une cessation, 30 jours après une éphémère ou pour une fiche sans nom (règle dans service2.js). */
try {
(() => {
  const sh = document.getElementById('diffusion'); if (!sh) return;
  const MOT = { p: ['Vol', 'Cambriolage', 'Agression', 'Agression sexuelle', 'Viol', 'Violences conjugales', 'Escroquerie', 'Stupéfiants', 'Fugue', 'Fugue foyer de l\'enfance', 'Disparition inquiétante', 'Fiche de recherche'],
    v: ['Vol', 'Délit de fuite', 'Refus d\'obtempérer', 'Cambriolage', 'Agression', 'Enlèvement', 'Fugue'] };
  const pk = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const fr = x => { const d = new Date(typeof x === 'string' && x.length === 10 ? x + 'T12:00' : x); return isNaN(d) ? '?' : d.toLocaleDateString('fr-FR'); };
  const plate = d => `${formatPlate(d.plaque, d.pays || 'F')} (${d.pays || 'F'})`;
  const title = d => d.k === 'v' ? plate(d) : diffName(d);
  document.head.insertAdjacentHTML('beforeend', `<style id="cifCess">
.mchips{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 9px}
.mchips button{border:1px solid #4a4a4a;background:#202020;color:var(--text);border-radius:18px;min-height:36px;padding:0 13px;font:inherit;font-size:14px}
.mchips button.on{background:#e01b1b;border-color:#e01b1b;color:#fff;font-weight:700}
.durB{display:flex;gap:8px;margin-top:6px}
.durB button{flex:1;min-height:48px;border:1px solid #444;background:#202020;color:var(--muted);border-radius:10px;padding:6px 4px;font:inherit;font-size:15px;line-height:1.2}
.durB button small{display:block;font-size:11.5px;font-weight:400;opacity:.85}
.durB button.on{background:#f2f2f2;color:#111;border-color:#f2f2f2;font-weight:700}
.durB button.on[data-d=jour]{background:#ffb84d;border-color:#ffb84d;color:#241500}
.eph{display:inline-block;white-space:nowrap;margin-top:3px;padding:1px 8px;border-radius:7px;background:#4a3208;color:#ffcf80;font-size:12px;font-weight:700}
#diffusion .drow button.okc{flex:none;opacity:1;color:#fff;background:#23853f;border-radius:50%;width:38px;height:38px;padding:0;display:grid;place-items:center;margin:0 2px}
#diffusion .drow button.okc svg{width:22px;height:22px}
.oldD{margin-top:18px;border:1px solid var(--line);border-radius:12px;padding:0 12px}
.oldD summary{padding:13px 0;font-size:15px;font-weight:600;cursor:pointer}
.oldD .oldr{display:flex;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--line)}
.oldD .oldr>div{flex:1;min-width:0;overflow-wrap:anywhere}
.oldD small{display:block;color:var(--muted);font-size:12.5px;margin-top:2px}
.oldD .oldr button{border:0;background:none;color:inherit;opacity:.75;padding:8px}
.oldD .oldr button svg{width:22px;height:22px}
.oalert{margin-top:8px;padding:10px 12px;border-radius:12px;border:2px solid #d98a1c;background:#33230a;color:#fff;font-size:15px;line-height:1.35}
.oalert b{color:#ffc266;letter-spacing:.03em}
.oalert small{display:block;color:#f1dcb0;font-size:13px;margin-top:2px}
.oldB:empty{display:none}
html.jour .mchips button,html.jour .durB button{background:#fff;color:#333;border-color:#8f8f98}
html.jour .mchips button.on{background:#e01b1b;border-color:#e01b1b;color:#fff}
html.jour .durB button.on{background:#222;color:#fff;border-color:#222}
html.jour .durB button.on[data-d=jour]{background:#ffb84d;border-color:#ffb84d;color:#241500}
html.jour .eph{background:#ffe7bd;color:#6b4300}
html.jour .oalert{background:#fff4e0;color:#1c1300}html.jour .oalert b{color:#8a4b00}html.jour .oalert small{color:#5a430f}
</style>`);

  /* ----- motifs tout prêts : un appui place le motif en tête, le détail tapé derrière est gardé ----- */
  const chips = (inp, k) => {
    const box = document.createElement('div'); box.className = 'mchips'; box.innerHTML = MOT[k].map(m => `<button type="button">${esc(m)}</button>`).join('');
    const L = [...MOT[k]].sort((a, b) => b.length - a.length);
    const head = () => { const t = inp.value.trim().toLowerCase(); return L.find(m => t === m.toLowerCase() || t.startsWith(m.toLowerCase() + ' — ')) || ''; };
    const paint = () => { const h = head(); box.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.textContent === h)); };
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault();
      const h = head(), rest = (h ? inp.value.trim().slice(h.length).replace(/^ — /, '') : inp.value).trim(), m = b.textContent === h ? '' : b.textContent;
      inp.value = [m, rest].filter(Boolean).join(' — '); inp.dispatchEvent(new Event('input', {bubbles: true})); paint(); });
    inp.addEventListener('input', paint); paint(); box.paint = paint; return box;
  };
  /* ----- durée ----- */
  const durs = {};
  const durBox = k => { const w = document.createElement('div'); w.innerHTML = '<label class="f">Durée de la diffusion</label><div class="durB"><button type="button" data-d="perm" class="on">Permanente<small>jusqu\'à la cessation</small></button><button type="button" data-d="jour">Éphémère<small>jusqu\'à ce soir minuit</small></button></div>';
    let v = 'perm'; const set = x => { v = x ? 'jour' : 'perm'; w.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.d === v)); };
    w.addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) set(b.dataset.d === 'jour'); });
    durs[k] = { get: () => v === 'jour' ? dayISO() : '', set }; return w; };
  const pC = chips($('#d_mot'), 'p'), vC = chips($('#v_motif'), 'v');
  $('#d_mot').before(pC); $('#v_motif').before(vC);
  $('#d_photo').before(durBox('p')); $('#v_destBox').before(durBox('v'));
  { const sg = document.getElementById('sig'); if (sg) { for (const m of ['p', 'v']) { const t = sg.querySelector(`.grid[data-g=${m}] [data-k=mot]`); if (!t) continue; const c = chips(t, m); c.classList.add('wide'); t.closest('label').after(c); (sg._chips ||= []).push(c); }
    const b = document.getElementById('sgShare'); if (b) b.before(durBox('s')); } }
  window.cifDur = k => durs[k] ? durs[k].get() : '';
  window.cifDurSet = (k, end) => { durs[k]?.set(!!end); pC.paint(); vC.paint(); document.getElementById('sig')?._chips?.forEach(c => c.paint()); };

  /* ----- date de diffusion (v3.9.14) : celle où la recherche a été diffusée, pas celle de la saisie. Vide si inconnue, jamais devinée. ----- */
  document.head.insertAdjacentHTML('beforeend', '<style>#mMsg{max-height:56vh;overflow-y:auto}.leRow{display:flex;gap:8px}.leRow input{flex:1;min-width:0}.leRow button{flex:none;border:1px solid #4a4a4a;background:#202020;color:var(--text);border-radius:10px;padding:0 12px;font:inherit;font-size:14px}html.jour .leRow button{background:#fff;color:#333;border-color:#8f8f98}#d_phs .dph button.crb{position:static;width:100%;height:34px;margin-top:6px;border-radius:8px;background:#3a3a3f;color:#fff;font-size:12.5px;font-weight:700;line-height:34px;padding:0}</style>');
  const dFR = n => { const d = new Date(); d.setDate(d.getDate() - n); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; };
  window.cifLeOk = v => { if (!v) return true; const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(v); if (!m) return false; const d = new Date(+m[3], +m[2] - 1, +m[1]); return d.getMonth() === +m[2] - 1 && d.getTime() <= Date.now(); };
  sh.addEventListener('click', e => { const b = e.target.closest('[data-le]'); if (b) $('#' + b.dataset.le).value = dFR(+b.dataset.n); });

  /* ----- date écrite à la fin du motif : « Vol - 20/12 », « Vol – 20/12/2026 », « Vol - le 20 décembre » → {motif, le}, sinon null.
     Sans année : la dernière fois que cette date est passée. Une date au milieu du texte, ou à venir, n'est pas touchée. ----- */
  const MOIS = ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'];
  window.cifMotDate = t => {
    const m = /^(.*\S)\s+[-–—]\s*(?:du |le )?(\d{1,2})(?:er)?(?:\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{4}|\d{2}))?|\s+([a-zà-ÿ]+)\.?(?:\s+(\d{4}))?)\s*\.?$/i.exec(String(t || '').trim()); if (!m) return null;
    const mo = m[3] ? +m[3] : MOIS.indexOf(m[5].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()) + 1, day = +m[2], now = new Date(); if (mo < 1 || mo > 12) return null;
    let y = +(m[4] || m[6] || 0); if (y && y < 100) y += 2000; const ok = yy => { const d = new Date(yy, mo - 1, day); return d.getMonth() === mo - 1 && d <= now; };
    if (!y) y = ok(now.getFullYear()) ? now.getFullYear() : now.getFullYear() - 1; if (y < 2000 || !ok(y)) return null;
    return {motif: m[1].replace(/\s*[-–—,;:]$/, ''), le: `${String(day).padStart(2, '0')}/${String(mo).padStart(2, '0')}/${y}`};
  };
  const fix = document.createElement('button'); fix.type = 'button'; fix.className = 'addveh'; fix.id = 'fixLe'; fix.hidden = true; document.getElementById('comBox')?.after(fix);
  const fixList = () => { const S = window.cifShared?.() || {p: [], v: []}, com = window.cifS2Me?.() === 'A29' && window.cifComCanWrite?.() ? S.p.concat(S.v).map(d => ({d, com: 1})) : [];
    return com.concat((LEARN.diff || []).concat(LEARN.diffVeh || []).map(d => ({d}))).map(x => ({...x, r: window.cifMotDate(x.d.motif)})).filter(x => x.r); };
  const paintFix = () => { const n = fixList().length; fix.hidden = !n; fix.textContent = `Date écrite dans le motif : ${n} diffusion${n > 1 ? 's' : ''} à mettre à jour`; };
  fix.onclick = async () => {
    const L = fixList(); if (!L.length) return paintFix();
    const txt = L.map(({d, r}) => `• ${d.plaque ? plate(d) : diffName({...d, motif: ''})} : ${r.motif}, diffusée le ${r.le}`);
    if (!await ask(`Mettre la date du motif dans « Date de diffusion » ?\n\n${txt.join('\n')}`, 'Mettre à jour', false)) return;
    fix.disabled = true;
    try { const ids = L.filter(x => x.com).map(x => x.d.id); if (ids.length) { toast('Mise à jour de la liste commune…'); await window.cifComFixLe(ids); }
      const loc = L.filter(x => !x.com); loc.forEach(({d, r}) => Object.assign(d, r)); if (loc.length) await saveLearn();
      window.cifDiffChanged?.(); toast(`${L.length} date${L.length > 1 ? 's' : ''} de diffusion mise${L.length > 1 ? 's' : ''} à jour`);
    } catch (e) { toast('Mise à jour impossible : ' + e.message); } finally { fix.disabled = false; paintFix(); }
  };

  /* ----- recherches terminées ----- */
  const olds = () => { const loc = (LEARN.diffOld || []).map(d => ({...d, loc: true})), com = (window.cifShared?.().o || []);
    return com.concat(loc).sort((a, b) => String(b.off?.at || '').localeCompare(String(a.off?.at || ''))); };
  const why = d => d.off?.why === 'cess' ? `Recherche cessée le ${fr(d.off.at)}${d.off.by ? ` (${d.off.by})` : ''}` : `Diffusion du jour, éteinte le ${fr(d.end)} à minuit : aucune cessation notée`;
  /* fiches de CE téléphone : celles dont la journée est finie, ou dont la recherche a cessé dans la liste commune, passent dans les terminées */
  const same = (k, a, b) => k === 'v' ? pk(a.plaque) === pk(b.plaque) : !!(a.nom && a.prenom && b.nom && b.prenom) && sameP(a, b);
  let sweeping = false;
  async function sweepLocal(){
    if (sweeping || typeof KEY === 'undefined' || !KEY) return; sweeping = true;
    try { let ch = false; const S = window.cifShared?.() || {p: [], v: [], o: []};
      for (const [k, key] of [['p', 'diff'], ['v', 'diffVeh']]) {
        const keep = [];
        for (const d of LEARN[key] || []) {
          const c = !S[k].some(x => same(k, x, d)) && (S.o || []).find(x => x.k === k && x.off?.why === 'cess' && same(k, x, d) && Date.parse(x.off.at) > (d.at || 0));
          if (diffOn(d) && !c) { keep.push(d); continue; }
          (LEARN.diffOld ||= []).push({...d, k, off: c ? {...c.off} : {at: new Date().toISOString(), by: '', why: 'fin'}}); ch = true;
        }
        if (LEARN[key]) LEARN[key] = keep;
      }
      const old = LEARN.diffOld || [], live = old.filter(cifOldKeep);
      if (live.length !== old.length) { for (const d of old) if (!live.includes(d)) for (const id of diffPhotos(d)) await removePhoto(id).catch(() => {}); LEARN.diffOld = live; ch = true; }
      if (ch) await saveLearn().catch(() => {});
    } finally { sweeping = false; }
  }
  for (const k of ['p', 'v']) { const el = document.createElement('details'); el.className = 'oldD'; el.dataset.k = k; $(k === 'p' ? '#diffList' : '#vdList').after(el); }
  function paintOld(){
    const can = !!window.cifComCanWrite?.();
    sh.querySelectorAll('.oldD').forEach(el => { const L = olds().filter(d => d.k === el.dataset.k); el.hidden = !L.length;
      el.innerHTML = `<summary>Recherches terminées (${L.length})</summary>` + L.map(d => `<div class="oldr" data-id="${esc(d.id)}" data-loc="${d.loc ? 1 : ''}"><div><b>${esc(title(d))}</b>${d.dn ? ` · né(e) le ${esc(d.dn)}` : ''}${d.motif && (d.nom || d.k === 'v') ? `<small>${esc(d.motif)}</small>` : ''}${d.le ? `<small>Diffusée le ${esc(d.le)}</small>` : ''}<small>${esc(why(d))}</small></div>${d.loc || can ? `<button type="button" data-o="back" aria-label="Remettre en recherche">${ICON.restore}</button><button type="button" data-o="del" aria-label="Effacer définitivement">${ICON.trash}</button>` : ''}</div>`).join(''); });
  }
  const after = () => { window.cifDiffChanged?.(); };
  sh.addEventListener('click', async e => {
    /* coche verte */
    const ok = e.target.closest('.okc');
    if (ok) { e.stopPropagation(); const k = ok.dataset.k, L = k === 'v' ? window.cifVehList() : diffList(), d = L.find(x => x.id === ok.closest('.drow').dataset.id); if (!d) return;
      const S = window.cifShared?.() || {p: [], v: []}, tw = d.shared ? S[k].find(x => 'c:' + x.id === d.id) : S[k].find(x => same(k, x, d)), can = !!window.cifComCanWrite?.();
      const name = title({...d, k});
      if (!await ask(`Cessation de recherche : ${name} ? L'alerte rouge disparaît${tw && can ? ' pour tout le monde' : ' sur ce téléphone'} ; la fiche reste dans « Recherches terminées ».`, 'Cessation', false)) return;
      ok.disabled = true;
      try { let r = true; if (tw && can) { toast('Cessation en cours…'); r = await window.cifComCess(k, tw.id); }
        if (!d.shared) { const key = k === 'v' ? 'diffVeh' : 'diff'; LEARN[key] = LEARN[key].filter(x => x.id !== d.id); (LEARN.diffOld ||= []).push({...d, k, off: {at: new Date().toISOString(), by: window.cifS2Id?.() || '', why: 'cess'}}); await saveLearn(); }
        after(); if (r !== null) toast(tw && !can ? 'Cessation notée sur ce téléphone seulement' : 'Cessation enregistrée');
      } catch (er) { toast('Cessation impossible : ' + er.message); } finally { ok.disabled = false; }
      return; }
    const b = e.target.closest('[data-o]'); if (!b) return; const row = b.closest('.oldr'), d = olds().find(x => String(x.id) === row.dataset.id && !!x.loc === !!row.dataset.loc); if (!d) return;
    const back = b.dataset.o === 'back';
    if (!await ask(back ? `Remettre ${title(d)} en recherche${d.end ? ' jusqu\'à ce soir minuit' : ''} ? L'alerte rouge revient${d.loc ? ' sur ce téléphone' : ' pour tout le monde'}.` : `Effacer définitivement ${title(d)} des recherches terminées${d.loc ? '' : ', pour tout le monde'} ? Il n'y aura plus aucun rappel au contrôle.`, back ? 'Remettre' : 'Effacer')) return;
    try {
      if (d.loc) { LEARN.diffOld = LEARN.diffOld.filter(x => x.id !== d.id);
        if (back) { const {off, k, loc, ...x} = d; (LEARN[k === 'v' ? 'diffVeh' : 'diff'] ||= []).push({...x, end: d.end ? dayISO() : '', at: Date.now()}); } else for (const id of diffPhotos(d)) await removePhoto(id).catch(() => {});
        await saveLearn(); }
      else { toast('Enregistrement…'); await (back ? window.cifComBack(d.id) : window.cifComOldDel(d.id)); }
      after(); toast(back ? 'Remis en recherche' : 'Effacé');
    } catch (er) { toast('Impossible : ' + er.message); }
  }, true);
  (window.cifDiffLists ||= []).push(() => { sweepLocal().then(() => { if (!sh.classList.contains('hidden')) { paintOld(); paintFix(); } }); });
  new MutationObserver(() => { if (!sh.classList.contains('hidden')) sweepLocal().then(() => { paintOld(); paintFix(); }); }).observe(sh, {attributes: true, attributeFilter: ['class']});

  /* ----- au contrôle : anciennement recherché ----- */
  const uniq = L => { const s = new Set(); return L.filter(d => { const k = d.k + (d.k === 'v' ? pk(d.plaque) : normK(d.nom) + normK(d.prenom)); if (s.has(k)) return false; s.add(k); return true; }); };   // la plus récente seulement
  const oldP = f => !normK(f.nom) || !normK(f.prenom) || diffMatches(f).some(x => x.full) ? [] : uniq(olds().filter(d => d.k === 'p' && d.nom && d.prenom && same('p', d, {nom: f.nom, prenom: f.prenom, dn: f.dateNaissance})));
  const oldV = p => pk(p).length < 3 || window.cifVehList().some(d => pk(d.plaque) === pk(p)) ? [] : uniq(olds().filter(d => d.k === 'v' && pk(d.plaque) === pk(p)));
  const vehs = f => [...(f.vehicules || []), ...(f.vehRef ? [f.vehRef] : [])].filter(v => v && v.plaque);
  const oldF = f => oldP(f).concat(uniq(vehs(f).flatMap(v => oldV(v.plaque))));
  const oAlert = d => `<div class="oalert"><b>${d.k === 'v' ? 'VÉHICULE ANCIENNEMENT RECHERCHÉ' : 'PERSONNE ANCIENNEMENT RECHERCHÉE'}</b><br>${esc(title(d))}${d.dn ? ` · né(e) le ${esc(d.dn)}` : ''}${d.motif ? `<br>Motif : ${esc(d.motif)}` : ''}<small>${d.le ? `Diffusée le ${esc(d.le)}. ` : ''}${d.off?.why === 'cess' ? `${esc(why(d))}. Rien en cours dans la liste.` : `Diffusée pour la journée du ${esc(fr(d.end))}, aucune cessation notée : à vérifier.`}</small></div>`;
  $('#diffAlert').insertAdjacentHTML('afterend', '<div class="oldB" id="oldP"></div>');
  let seen = '';
  { const _s = diffAlertShow; diffAlertShow = function(){ _s.apply(this, arguments); if (!EDIT) return;
    const L = oldP({nom: $('#f_nom').value, prenom: $('#f_prenom').value, dateNaissance: $('#f_dateNaissance').value}), h = L.map(oAlert).join(''), key = L.map(d => d.id).join();
    if ($('#oldP').innerHTML !== h) $('#oldP').innerHTML = h; if (key && key !== seen) toast('Personne anciennement recherchée'); seen = key; }; }
  const vShow = box => { if (!box) return; let el = box.querySelector('.oldB'); if (!el) { (box.querySelector('.vdiff') || box.querySelector('[data-k=hint]') || box.querySelector('.platerow'))?.insertAdjacentHTML('afterend', '<div class="oldB"></div>'); el = box.querySelector('.oldB'); } if (el) el.innerHTML = oldV(box.querySelector('[data-k=plaque]')?.value).map(oAlert).join(''); };
  for (const ev of ['input', 'change']) document.addEventListener(ev, e => { if (e.target.matches?.('#vehicles [data-k=plaque], #vehicles [data-k=pays]')) vShow(e.target.closest('.veh')); });
  { const _pt = plateTidy; plateTidy = function(inp){ const r = _pt.apply(this, arguments); if (inp) vShow(inp.closest('.veh')); return r; }; }
  { const _rv = renderVehicles; renderVehicles = function(...a){ const r = _rv.apply(this, a); document.querySelectorAll('#vehicles .veh').forEach(vShow); return r; }; }
  { const _r = render; render = function(){ _r(); if (!olds().length) return;
    document.querySelectorAll('#list .card[data-id]').forEach(c => { const f = FICHES.find(x => x.id === c.dataset.id); if (f && !c.classList.contains('wanted') && oldF(f).length) c.querySelector('.name')?.insertAdjacentHTML('afterbegin', '<span class="badge" style="background:transparent;color:#ffb84d;border:1px solid #d98a1c">ANC. RECHERCHÉ</span>'); }); }; }
  { const _od = openDetail; openDetail = async function(f){ await _od(f); if (DETAIL !== f.id) return; const L = oldF(f); if (!L.length) return;
    (document.getElementById('detVDiff') || document.getElementById('detDiff') || document.querySelector('#detBody .hero'))?.insertAdjacentHTML('afterend', `<div id="detOld">${L.map(oAlert).join('')}</div>`); }; }

  /* ----- minuit : les éphémères s'éteignent même si l'appli est restée ouverte ----- */
  let day = dayISO(); const tick = () => { if (dayISO() === day) return; day = dayISO(); if (typeof KEY !== 'undefined' && KEY) { after(); if (EDIT) { diffAlertShow(); document.querySelectorAll('#vehicles .veh').forEach(vShow); } } };
  setInterval(tick, 20e3); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tick(); });
})();
} catch (e) { console.error('[CIF] cessation.js', e); setTimeout(() => { throw e; }); }
