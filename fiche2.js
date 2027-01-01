/* CIF 2.0 — v3.5.0 : nouvelle disposition de la fiche (validée sur maquette le 16/12/2026).
   Ce module ne crée aucune donnée : il DÉPLACE les éléments existants (mêmes identifiants, mêmes comportements)
   et ajoute quelques commandes qui appellent les boutons d'origine.
   Ordre : CI/CIF › photo pièce / photo plaque › ACCIDENT (+ autres types repliés) › options en grille fixe
   › blocs propres au type › identité (champs essentiels en rouge tant qu'ils sont vides) › document
   › véhicule et motif › plus de détails (repliés) › date, heure et lieu en bas. */
'use strict';
(() => {
  const $ = s => document.querySelector(s), $i = id => document.getElementById(id);
  const BODY = $('#form .body'); if (!BODY || !$i('typeSeg')) return;
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const cc = node => node && (node.closest('.cc') || node);
  const ICO = {
    id: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.5"/><path d="M5.5 16.5c.8-1.6 2-2.4 3.5-2.4s2.7.8 3.5 2.4M15 10h3M15 13h3"/></svg>',
    plate: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="8" width="20" height="8" rx="1.5"/><path d="M5 8v8M8 12h1M11 12h1M14 12h1M17 12h1"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  };

  document.head.insertAdjacentHTML('beforeend', `<style id="fiche2Css">
/* boutons photo en tête */
#f2scan{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0 4px}
#f2scan button{height:60px;border:0;border-radius:14px;display:flex;align-items:center;justify-content:center;gap:9px;font:inherit;font-size:15.5px;font-weight:700;color:#111;
  background:linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%);box-shadow:0 0 0 2px #d80f26,0 3px 10px rgba(0,0,0,.35)}
#f2scan svg{width:25px;height:25px;flex:none}
#f2scan button:active{transform:scale(.97)}
html.jour #form #f2scan button{box-shadow:0 0 0 2px #d80f26,0 2px 6px rgba(0,0,0,.15)!important}
#form #f2scan button{box-shadow:0 0 0 2px #d80f26,0 3px 10px rgba(0,0,0,.35)!important}
#mrzBtn{display:none!important}
/* ACCIDENT : bouton d'urgence à rayures + autres types repliés */
#form #accGrid{display:grid!important;grid-template-columns:1fr 1.6fr!important;gap:8px;margin-top:10px}
#form #accGrid > label.switch:has(#f_accident) .swl::before{content:none!important}
#accGrid > label.switch:has(#f_accident){position:relative;overflow:hidden;margin:0;min-height:46px;border:2px solid #e2483d;border-radius:9px;display:flex;align-items:center;justify-content:center;padding:0;
  background:repeating-linear-gradient(-45deg,#7a0f16 0 8px,#2a0c0e 8px 16px)}
#accGrid > label.switch:has(#f_accident)::before{content:'';position:absolute;inset:4px;border-radius:5px;background:rgba(20,6,7,.8)}
#accGrid > label.switch:has(#f_accident) .sw{display:none}
#accGrid > label.switch:has(#f_accident) .swl{position:relative;margin:0;color:#fff;font-weight:800;letter-spacing:.09em;text-transform:uppercase;font-size:14px;text-shadow:0 1px 2px #000}
#accGrid > label.switch:has(#f_accident:checked){background:repeating-linear-gradient(-45deg,#ff2d3b 0 8px,#8f0d16 8px 16px);box-shadow:0 0 0 2px #ff5a63,0 0 16px rgba(255,45,59,.55)}
#accGrid > label.switch:has(#f_accident:checked)::before{background:rgba(200,15,30,.82)}
#f2other{min-height:46px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--muted);font:inherit;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 10px}
#f2other.on{color:var(--text,#eee);border-color:#c9a227}
#f2other svg{width:15px;height:15px;transition:transform .18s}
#f2other.open svg{transform:rotate(90deg)}
#f2types{grid-column:1 / -1;display:grid;grid-template-columns:1fr 1fr;gap:8px}
#f2types[hidden]{display:none}
#f2types > label.switch{margin:0!important}
/* options : grille fixe 3 × 2, chaque commande garde sa place en CI comme en CIF */
#f2opts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 4px}
#f2opts > div{display:flex;min-width:0;min-height:46px}
#f2opts > div > *{flex:1;min-width:0}
#form label.f[for=f_resultat]{display:none}
#f2opts #f_resultat{height:46px;margin:0}
#f2opts label.switch{margin:0!important;min-height:46px!important;padding:0 6px!important;border:1px solid var(--line);border-radius:12px;justify-content:center;gap:5px;overflow:hidden}
#f2opts label.switch .sw{display:none}
#f2opts label.switch .swl{font-size:14px;font-weight:600;white-space:nowrap;margin:0}
#f2opts label.switch:has(input:checked){background:linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%);border-color:transparent}
#f2opts label.switch:has(input:checked) .swl{color:#111}
html.jour #f2opts label.switch:has(input:checked){background:#000}
html.jour #f2opts label.switch:has(input:checked) .swl{color:#eee}
#f2opts #f_verif,#f2opts #f_sds{flex:1 1 auto!important;width:100%;height:46px;margin:0}
/* v3.9.6 : champs essentiels vides : simple trait à gauche ; cadre rouge seulement après « Enregistrer » s'il en manque */
#form .body .f2need{box-shadow:inset 3px 0 0 rgba(226,72,61,.75)!important}
#form.f2try .body .f2need{border-color:#e2483d!important;box-shadow:0 0 0 2px rgba(226,72,61,.55)!important}
/* encadré « Accident · situation » */
#f2accSit{border:2px solid #e2483d;border-radius:14px;padding:4px 11px 11px;margin:12px 0 4px;background:rgba(226,72,61,.06)}
#f2accSit.hidden{display:none}
#f2accSit .f2t,#accBlock .memo-t{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#ff8a80;font-weight:700;margin:8px 0 0}
html.jour #f2accSit .f2t{color:#c0271f}
/* date d'expiration de la pièce : retirée de la fiche (la lecture la garde en mémoire) */
#form .f2hide{display:none!important}
/* plus de détails */
#f2more{display:flex;align-items:center;width:100%;min-height:48px;margin:16px 0 4px;padding:0 14px;border:1px solid var(--line);border-radius:12px;background:none;color:var(--text,#eee);font:inherit;font-size:15px;text-align:left}
#f2more small{margin-left:auto;margin-right:8px;color:var(--muted);font-size:12.5px}
#f2more svg{width:16px;height:16px;transition:transform .18s}
#f2more.open svg{transform:rotate(90deg)}
#f2moreBody[hidden]{display:none}
/* date, heure et lieu : remplis seuls, regroupés en bas */
#f2ctx{margin:16px 0 6px;padding:4px 12px 12px;border-radius:14px;border:1px solid var(--line);background:rgba(127,127,127,.06)}
#f2ctx .f2t{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);margin:8px 0 2px;display:flex;align-items:center;gap:6px}
#f2ctx .f2t svg{width:15px;height:15px}
/* liste : liseré de couleur à gauche selon le type (mêmes couleurs que les badges) */
#list .card.t-acc{box-shadow:inset 5px 0 0 #e2483d}
#list .card.t-at{box-shadow:inset 5px 0 0 #8a63d2}
#list .card.t-ceea{box-shadow:inset 5px 0 0 #1f5fa8}
#list .card.t-ipm{box-shadow:inset 5px 0 0 #0f766e}
#list .card.t-vif{box-shadow:inset 5px 0 0 #c2185b}
</style>`);

  /* ---------- 1. boutons photo ---------- */
  const scan = el('div', '', `<button type="button" id="f2id">${ICO.id}Photo pièce</button><button type="button" id="f2plate">${ICO.plate}Photo plaque</button>`); scan.id = 'f2scan';
  $i('typeSeg').after(scan);
  $i('f2id').onclick = () => $i('mrzBtn')?.click();
  $i('f2plate').onclick = () => {
    const go = () => { const b = [...document.querySelectorAll('#vehicles .pcam')].pop(); if (b) { b.click(); return true; } return false; };
    if (go()) return;
    $i('addVeh')?.click();
    let n = 0; const t = setInterval(() => { if (go() || ++n > 20) clearInterval(t); }, 50);   /* le bouton photo de la plaque arrive avec le véhicule */
  };

  /* ---------- 2. ACCIDENT + autres types ---------- */
  const grid = $i('accGrid');
  if (grid) {
    scan.after(grid);
    const types = el('div'); types.id = 'f2types'; types.hidden = true;
    const others = ['f_at', 'f_ceea', 'f_ipm', 'f_vif'].map(id => $i(id)?.closest('label')).filter(Boolean);
    const btn = el('button', '', ''); btn.type = 'button'; btn.id = 'f2other';
    grid.append(btn); others.forEach(l => types.append(l)); grid.append(types);
    const SHORT = { f_at: 'AT', f_ceea: 'CEEA', f_ipm: 'IPM', f_vif: 'VIF' };
    const paintTypes = (open) => {
      const on = Object.keys(SHORT).filter(id => $i(id)?.checked);
      if (open !== undefined) types.hidden = !open;
      if (on.length && open === undefined) types.hidden = false;
      btn.classList.toggle('on', !!on.length); btn.classList.toggle('open', !types.hidden);
      btn.innerHTML = (on.length ? on.map(id => SHORT[id] + ' ✓').join(' · ') : 'AT · CEEA · IPM · VIF') + ICO.chev;
    };
    btn.onclick = () => paintTypes(types.hidden);
    others.forEach(l => l.querySelector('input')?.addEventListener('change', () => paintTypes()));
    window.f2paintTypes = paintTypes;
    paintTypes(false);
  }

  /* ---------- 3. options en grille fixe ---------- */
  const opts = el('div'); opts.id = 'f2opts';
  const resSel = $i('f_resultat'), verif = $i('f_verif'), sds = $i('f_sds');
  const cell = node => { const d = el('div'); if (node) d.append(node); opts.append(d); return d; };
  const oldRows = [resSel?.closest('.cr'), $i('f_secours')?.closest('.cr')].filter(Boolean);
  (grid || scan).after(opts);
  cell(resSel); cell(verif); cell(sds);
  cell($i('f_secours')?.closest('label')); cell($i('f_requerant')?.closest('label')); cell($i('f_antec')?.closest('label'));
  oldRows.forEach(r => { if (r && !r.querySelector('input,select,button')) r.classList.add('f2hide'); });   /* gardée (le code s'en sert), juste masquée */
  { const fr = $i('f_resultat')?.options[0]; if (fr && fr.value === '') fr.textContent = 'Résultat'; }
  /* les blocs qui s'ouvrent avec ces options restent juste dessous */
  let after = opts;
  for (const id of ['secBox', 'permBox', 'antBlock', 'accBlock', 'depBlock', 'atBlock', 'ipmBlock', 'vifBlock', 'ivAppel']) { const b = $i(id); if (b) { after.after(b); after = b; } }

  /* ---------- 4. identité ---------- */
  const row = (...nodes) => { const r = el('div', 'cr'); nodes.filter(Boolean).forEach(n => { const c = n.classList?.contains('cc') ? n : (() => { const w = el('div', 'cc'); w.style.flex = '1 1 0px'; w.append(n); return w; })(); r.append(c); }); return r; };
  const profCC = cc($i('f_profession')), empCC = cc($i('f_employeur')), telCC = cc($i('f_telephone')), fil = $i('filWrap');
  const profRow = profCC?.closest('.cr');
  if (profRow && telCC) {
    const r1 = row(profCC, telCC), r2 = row(empCC, fil);
    profRow.before(r1); r1.after(r2); if (!profRow.querySelector('input,select,button')) profRow.classList.add('f2hide');
    /* « Accident · situation » : situation familiale, e-mail, enfants (déplacés depuis le bloc accident) */
    const sit = el('div', 'hidden', '<div class="f2t">Accident · situation</div>'); sit.id = 'f2accSit';
    const sitCC = cc($i('f_sitFam')), email = $i('f_email'), eLbl = $('label[for=f_email]'), kids = $i('f_nbEnfants')?.closest('.row');
    const sitRow = el('div', 'cr'); if (sitCC) sitRow.append(sitCC);
    if (email) { const w = el('div', 'cc'); w.style.flex = '1 1 0px'; if (eLbl) w.append(eLbl); w.append(email); sitRow.append(w); }
    sit.append(sitRow); if (kids) sit.append(kids);
    r2.after(sit);
    const acc = $i('accBlock'), mirror = () => sit.classList.toggle('hidden', !acc || acc.classList.contains('hidden'));
    if (acc) new MutationObserver(mirror).observe(acc, { attributes: true, attributeFilter: ['class'] });
    mirror();
  }
  /* téléphone : CIF seulement (il n'est plus dans le bloc « Compléments CIF » que l'appli masque en CI) */
  const curType = () => $('#typeSeg button.on')?.dataset.v || 'CIF';
  const cifB = $i('cifBlock');
  const syncType = () => { const ci = curType() === 'CI'; if (telCC) telCC.style.visibility = ci ? 'hidden' : ''; need(); };
  if (cifB) { new MutationObserver(syncType).observe(cifB, { attributes: true, attributeFilter: ['class', 'style'] }); const s = cifB.querySelector('.sect'); if (s) s.textContent = 'Document'; }
  $i('typeSeg').addEventListener('click', () => setTimeout(syncType, 0));
  /* date d'expiration de la pièce : retirée */
  { const x = $i('f_docExp'); if (x) { const c = x.closest('.cc') || x.parentNode; c.classList.add('f2hide'); } }

  /* ---------- 5. véhicule et motif ---------- */
  const vehSect = [...BODY.querySelectorAll(':scope > .sect')].find(s => /V[ée]hicule/.test(s.textContent)); if (vehSect) vehSect.textContent = 'Véhicule · motif';
  const motif = $i('f_motif'), mLbl = $('label[for=f_motif]'), chips = $i('motifChips'), addVeh = $i('addVeh');
  if (addVeh && motif) { addVeh.after(mLbl || '', motif, chips || ''); }

  /* ---------- 6. plus de détails (repliés ; ouverts d'office s'ils contiennent quelque chose) ---------- */
  const more = el('button', '', `Plus de détails<small>tutelle, SIGNA, photos…</small>${ICO.chev}`); more.type = 'button'; more.id = 'f2more';
  const moreBody = el('div'); moreBody.id = 'f2moreBody'; moreBody.hidden = true;
  const tut = $i('f_tutelle')?.closest('label'), tutB = $i('tutBlock'), obs = $i('f_observations'), oLbl = $('label[for=f_observations]'), signa = $i('signaRow');
  const phSect = [...BODY.querySelectorAll(':scope > .sect')].find(s => /^Photos/.test(s.textContent.trim())), photos = $i('photos'), phIn = $i('phInput');
  (chips || motif || addVeh).after(more); more.after(moreBody);
  [tut, tutB, oLbl, obs, signa, phSect, photos, phIn].forEach(n => n && moreBody.append(n));
  const setMore = open => { moreBody.hidden = !open; more.classList.toggle('open', open); };
  more.onclick = () => setMore(moreBody.hidden);
  const moreFilled = () => !!($i('f_tutelle')?.checked || obs?.value.trim() || $i('f_signa')?.checked || photos?.querySelector('img'));

  /* ---------- 7. date, heure et lieu en bas ---------- */
  const ctx = el('div', '', `<div class="f2t">${ICO.clock}Quand et où</div>`); ctx.id = 'f2ctx';
  moreBody.after(ctx);
  const ctxSect = [...BODY.querySelectorAll(':scope > .sect')].find(s => s.textContent.trim() === 'Contexte');
  const lieuLbl = $('label[for=f_lieuControle]'), lieuBox = $i('f_lieuControle')?.parentNode, geoHint = $i('geoHint');
  [$i('evHead'), $i('f_dateHeure'), $i('evList'), $i('intHint'), $i('ivMotif'), lieuLbl, lieuBox, geoHint].forEach(n => n && ctx.append(n));
  ctxSect?.classList.add('f2hide');
  const err = $i('formErr'); if (err) ctx.after(err);

  /* ---------- 8. boutons du bas ---------- */
  { const nx = $i('formNext'); if (nx) { nx.innerHTML = 'Personne<br>suivante'; nx.setAttribute('aria-label', 'Enregistrer et passer à la personne suivante (même heure, même lieu)'); } }

  /* ---------- 9. champs essentiels vides en rouge ---------- */
  const NEED_CI = ['f_nom', 'f_prenom', 'f_dateNaissance', 'f_naisVille', 'f_nationalite', 'f_profession', 'f_adrRue'];
  function need() {
    const cif = curType() === 'CIF', off = $('#docSeg button.on')?.dataset.v === 'Officiel';
    const sds = typeof sdsForm === 'function' && sdsForm(), ids = NEED_CI.filter(x => !sds || (x !== 'f_profession' && x !== 'f_adrRue')).concat(cif ? ['f_telephone'] : [], cif && off ? ['f_docNumero', 'f_docDate'] : []);
    document.querySelectorAll('#form .f2need').forEach(e => { if (!ids.includes(e.id) || e.value.trim()) e.classList.remove('f2need'); });
    ids.forEach(id => { const e = $i(id); if (e && !e.value.trim()) e.classList.add('f2need'); });
  }
  window.f2need = need;
  BODY.addEventListener('input', need); BODY.addEventListener('change', need);
  $i('docSeg')?.addEventListener('click', () => setTimeout(need, 0));

  /* v3.9.6 : premier appui sur « Enregistrer » (ou « Personne suivante ») avec des champs essentiels vides : ils passent en rouge
     et rien n'est enregistré ; un deuxième appui enregistre quand même. Prévenu une seule fois par ouverture de fiche. */
  const FORM = $i('form');
  document.addEventListener('click', e => {
    if (!e.target.closest?.('#formSave,#formNext') || FORM.classList.contains('f2try')) return;
    need(); const L = [...BODY.querySelectorAll('.f2need')].filter(x => x.offsetParent); if (!L.length) return;
    e.preventDefault(); e.stopPropagation(); FORM.classList.add('f2try');
    L[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
    const vide = id => L.some(x => x.id === id), sd = vide('f_profession') && vide('f_adrRue');
    toast(sd ? 'Champs en rouge à compléter. Sans domicile ni profession : S.D.S. Pour enregistrer quand même, touche encore' : `${L.length} champ${L.length > 1 ? 's' : ''} en rouge à compléter. Touche encore pour enregistrer quand même`);
  }, true);

  /* ---------- 10. motif repris de la fiche précédente (sauf accident) ---------- */
  const LM = 'cif.lastMotif';
  $i('formSave')?.addEventListener('click', remember, true); $i('formNext')?.addEventListener('click', remember, true);
  function remember() { try { const m = motif?.value.trim(); if ($i('f_accident')?.checked || !m) localStorage.removeItem(LM); else localStorage.setItem(LM, m); } catch (e) {} }

  /* ---------- à chaque ouverture de fiche ---------- */
  const base = window.openForm;
  if (typeof base === 'function') {
    window.openForm = function (f, ...rest) {
      const r = base.call(this, f, ...rest);
      FORM.classList.remove('f2try');
      setTimeout(() => {
        setMore(moreFilled()); window.f2paintTypes?.(); syncType();
        if (!f && motif && !motif.value) { let m = null; try { m = localStorage.getItem(LM); } catch (e) {}
          if (m) { motif.value = m; motif.dispatchEvent(new Event('input', { bubbles: true })); motif.dispatchEvent(new Event('change', { bubbles: true })); } }
        need(); BODY.scrollTop = 0;
      }, 0);
      return r;
    };
    try { openForm = window.openForm; } catch (e) {}
  }
  setTimeout(need, 0);
})();
