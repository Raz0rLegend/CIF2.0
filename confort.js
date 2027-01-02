'use strict';
/* CIF 2.0 — confort.js (v4.0.0) : barre du bas, avancement de la fiche, « déjà contrôlé aujourd'hui », relecture avant l'envoi, bouton photo unique. */
try {
(()=>{
  const $i = id => document.getElementById(id), BODY = $('#form .body');
  document.head.insertAdjacentHTML('beforeend', `<style>
/* couleurs trop pâles en mode jour */
html.jour{--date:#55555c;--date-ndn:#15803d;--date-om:#7c3aed;--date-cd:#c81e1e;--date-nc:#8a5a00}
html.jour #ageHint:not([style*="background"]){color:#1d4ed8!important}
html.jour #geoHint,html.jour #naisHint,html.jour #mrzInfo{color:#4a4a52!important}
/* ----- barre du bas : INTER, Véhicule, Nouveau contrôle ----- */
#dock{position:fixed;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom) - var(--gb,0px));z-index:6;display:flex;gap:8px;padding:8px 10px;background:var(--panel);border-top:1px solid var(--line)}
#dock.hidden{display:none}
#dock button{position:static;flex:0 0 74px;width:auto;height:54px;margin:0;border:0;border-radius:14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font:700 11.5px/1.1 Inter,-apple-system,system-ui,sans-serif;letter-spacing:0;box-shadow:none;animation:none}
#dock button::before,#dock button::after{display:none}
#dock button.hidden{display:none}
#dock button svg{width:24px;height:24px}
#dock #interFab{background:#d32f2f;color:#fff}
#dock #expressFab{background:#1f4fbf;color:#fff}
#dock #fab{flex:1 1 auto;min-width:0;flex-direction:row;gap:9px;font-size:17px;box-shadow:inset 0 0 0 2px #d80f26}
html.jour #dock #fab{box-shadow:none}
/* ----- fiches de la liste ----- */
#list .card{margin:10px 10px 0;border:1px solid var(--line);border-radius:14px;padding:12px 12px 4px 14px;overflow:hidden}
html.jour #list .card{background:#fff}html.jour #list .card.sel{background:#dfe9fb}
#list .card .name .vics{margin:0 0 0 7px;vertical-align:-3px}
#list .card .r2{display:block;margin-top:6px}
#list .card .meta:empty{display:none}
#list .card .acts:not(.hidden){display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border-top:1px solid var(--line);margin-top:4px}
#list .card .acts .ib{width:auto;height:auto;min-height:50px;padding:6px 0 5px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:inherit;font:600 12.5px/1 Inter,-apple-system,system-ui,sans-serif}
#list .card .acts .ib::after{content:attr(data-l)}
#list .glink svg{margin-top:-6px}
/* ----- avancement ----- */
#steps{display:flex;gap:6px;padding:8px 12px 6px;border-bottom:1px solid var(--line);background:var(--panel);flex:none}
#steps button{flex:1;min-width:0;min-height:36px;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important;padding:0;color:var(--muted);font:600 12.5px/1.2 Inter,-apple-system,system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;gap:5px;white-space:nowrap}
#steps i{display:block;width:100%;height:5px;border-radius:3px;background:#e04848}
#steps .ok i{background:#2e9e57}
/* ----- déjà contrôlé aujourd'hui ----- */
#deja{margin:10px 0 2px;padding:11px 13px;border-radius:12px;background:#f39c34;color:#141414;font-size:15px;line-height:1.35}
#deja.hidden{display:none}#deja b{display:block;font-size:15.5px;margin-bottom:2px}
/* ----- relecture ----- */
#relire{position:fixed;inset:0;z-index:61;background:rgba(0,0,0,.6);display:flex;align-items:flex-end}
#relire .box{width:100%;max-height:88%;overflow-y:auto;overscroll-behavior:contain;background:var(--panel);border-radius:18px 18px 0 0;padding:18px 16px calc(16px + env(safe-area-inset-bottom))}
#relire h3{margin:0 0 4px;font-size:19px}#relire p{margin:0 0 10px;color:var(--muted);font-size:14.5px}#relire h4{margin:14px 0 6px;font-size:15px}
#relire .ln{display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid var(--line)}
#relire .ln>span{flex:1;min-width:0;overflow-wrap:anywhere}#relire .ln small{display:block;color:var(--muted);font-size:13px}#relire .ln b{font-size:18px;letter-spacing:.02em}
#relire .ln button{flex:none;min-height:44px;padding:0 13px;border-radius:11px;border:1px solid var(--line);background:none;color:inherit;font:600 14.5px Inter,-apple-system,system-ui,sans-serif}
#relire .ln button.ok{background:#2e9e57;border-color:#2e9e57;color:#fff}
#relire .btn{margin-top:10px}
/* ----- photo unique ----- */
#f2scan.un{grid-template-columns:1fr}#f2scan.un #f2id,#f2scan.un #f2plate{display:none}#f2scan:not(.un) #f2auto{display:none}
</style>`);

  /* ---------- 1. barre du bas : les boutons d'origine y sont rangés, avec leurs actions ---------- */
  { const fab = $i('fab'), dock = document.createElement('div'); dock.id = 'dock'; $('nav.tabs').before(dock);
    for (const b of [$i('interFab'), $i('expressFab'), fab]) if (b) dock.append(b);
    $i('expressFab')?.insertAdjacentHTML('beforeend', '<span>Véhicule</span>'); fab.insertAdjacentHTML('beforeend', '<span>Nouveau contrôle</span>');
    const sync = () => dock.classList.toggle('hidden', fab.classList.contains('hidden')); new MutationObserver(sync).observe(fab, {attributes:true, attributeFilter:['class']}); sync(); }

  /* ---------- 2. avancement de la fiche : vert = complet, rouge = nombre de champs essentiels vides ; un appui y mène ---------- */
  const steps = document.createElement('div'); steps.id = 'steps'; $('#form .top').after(steps);
  const STEP = () => { const off = $('#docSeg button.on')?.dataset.v === 'Officiel', cif = $('#typeSeg button.on')?.dataset.v === 'CIF', miss = l => l.filter(id=>$i(id)?.classList.contains('f2need')), empty = id => $i(id)?.value.trim() ? [] : [id];
    return [['Identité', miss(['f_nom','f_prenom','f_dateNaissance','f_naisVille','f_nationalite','f_profession','f_telephone','f_adrRue']), 'f_nom'], ...(cif && off ? [['Document', miss(['f_docNumero','f_docDate']), 'f_docType']] : []), ['Motif', empty('f_motif'), 'f_motif'], ['Lieu', empty('f_lieuControle'), 'f_lieuControle']]; };
  let sig = '';
  const paint = () => { if (!EDIT) return; const S = STEP(), k = JSON.stringify(S); if (k === sig) return; sig = k;
    steps.innerHTML = S.map(([n, m, f])=>`<button type="button" class="${m.length ? '' : 'ok'}" data-go="${m[0] || f}" aria-label="${n} : ${m.length ? m.length + ' à compléter' : 'complet'}"><i></i><span>${n}${m.length ? ' · ' + m.length : ' ✓'}</span></button>`).join(''); };
  let pt = 0; const soon = () => { clearTimeout(pt); pt = setTimeout(()=>{ window.f2need?.(); paint(); deja(); }, 60); };
  steps.onclick = e => { const b = e.target.closest('[data-go]'), el = b && $i(b.dataset.go); if (!el) return; el.scrollIntoView({block:'center', behavior:'smooth'}); if (!b.classList.contains('ok')) setTimeout(()=>el.focus({preventScroll:true}), 320); };
  for (const ev of ['input','change','click']) BODY.addEventListener(ev, soon);
  { const _d = draftSoon; draftSoon = function(...a){ soon(); return _d.apply(this, a); }; }   /* appelée aussi après chaque lecture de pièce ou de plaque */

  /* ---------- 3. même personne ou même véhicule déjà contrôlé aujourd'hui (sur ce téléphone), hors personnes du même contrôle ---------- */
  const box = document.createElement('div'); box.id = 'deja'; box.className = 'hidden'; $i('f2scan')?.after(box);
  let told = '';
  function deja(){
    if (!EDIT) return; const me = EDIT.f, t0 = new Date($i('f_dateHeure').value || Date.now()).getTime(), day = d => new Date(d).toDateString();
    const near = f => { const t = new Date(f.dateHeure).getTime(); return f.id !== me.id && !isNaN(t) && (day(t) === day(t0) || Math.abs(t - t0) < 12 * 36e5); };   /* même jour, ou moins de 12 h d'écart (service de nuit) */
    const n = norm($i('f_nom').value), p = norm($i('f_prenom').value), dn = $i('f_dateNaissance').value.trim(), P = [...document.querySelectorAll('#vehicles [data-k=plaque]')].map(x=>normPlate(x.value)).filter(x=>x.length >= 4);
    const mates = new Set([me.avec, ...(typeof groupMates === 'function' ? groupMates(me).map(x=>x.id) : [])].filter(Boolean));
    const out = []; for (const f of FICHES) { if (!near(f)) continue;
      const who = n.length > 1 && p.length > 1 && norm(f.nom) === n && norm(f.prenom) === p && (!dn || !f.dateNaissance || f.dateNaissance === dn), car = !mates.has(f.id) && f.avec !== me.id && (f.vehicules || []).find(v=>P.includes(normPlate(v.plaque)));
      if (who || car) out.push([who ? 'Personne déjà contrôlée' : `Véhicule ${car.plaque} déjà contrôlé`, f]); }
    const k = out.map(([a, f])=>a + f.id).join('|'); if (k === box.dataset.k) return; box.dataset.k = k;
    box.classList.toggle('hidden', !out.length);
    box.innerHTML = out.slice(0, 3).map(([a, f])=>`<div><b>${esc(a)} ${day(new Date(f.dateHeure)) === day(Date.now()) ? "aujourd'hui" : 'le ' + esc(new Date(f.dateHeure).toLocaleDateString('fr-FR'))} à ${esc(new Date(f.dateHeure).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}))}</b>${esc([ficheName(f), f.type || 'CI', effRes(f), f.motif, f.lieuControle].filter(Boolean).join(' · '))}</div>`).join('<hr style="border:0;border-top:1px solid rgba(0,0,0,.25);margin:8px 0">');
    if (out.length && told !== k) { told = k; navigator.vibrate?.([120,80,120]); toast(out[0][0] + " aujourd'hui"); }
  }

  /* ---------- 4. relecture avant l'envoi : les champs lus par la caméra et jamais confirmés (orange) ---------- */
  const LBL = {nom:'Nom', prenom:'Prénom', dateNaissance:'Date de naissance', naisVille:'Lieu de naissance', nationalite:'Nationalité', adrRue:'Adresse', adrVille:'Commune', adrPays:'Pays', docNumero:'Numéro de la pièce', docDate:'Délivrée le', docExp:'Expire le', docLieu:'Délivrée à / par', docType:'Pièce'};
  const marks = () => { const L = [...document.querySelectorAll('#form [id^=f_][data-chk]')].map(e=>({k:e.id.slice(2)})); document.querySelectorAll('#vehicles [data-k=plaque][data-chk]').forEach(e=>L.push({k:'plaque', v:normPlate(e.value)})); return L; };
  const orange = (e, o) => { if (!e) return; e.style.outline = '2px solid #f39c34'; e.style.outlineOffset = o; e.dataset.chk = '1'; };
  { const _c = closeForm; closeForm = function(save){ if (save && EDIT) EDIT.f.chk = marks(); return _c.apply(this, arguments); };
    const _s = snapshot; snapshot = function(){ const f = _s.apply(this, arguments); if (f) f.chk = marks(); return f; };
    const _r = renderVehicles; renderVehicles = function(){ const V = marks().filter(x=>x.k === 'plaque').map(x=>x.v), r = _r.apply(this, arguments); document.querySelectorAll('#vehicles [data-k=plaque]').forEach(e=>{ if (V.includes(normPlate(e.value))) orange(e, '-2px'); }); return r; };
    const _o = openForm; openForm = function(f, d){ sig = told = ''; delete box.dataset.k; const r = _o.apply(this, arguments);
      for (const c of EDIT?.f.chk || []) c.k === 'plaque' ? document.querySelectorAll('#vehicles [data-k=plaque]').forEach(e=>{ if (normPlate(e.value) === c.v) orange(e, '-2px'); }) : $i('f_' + c.k)?.value.trim() && orange($i('f_' + c.k), '-1px');
      $i('f2scan')?.classList.toggle('un', !!window.cifPhotoAuto?.ready()); setTimeout(soon, 30); return r; }; }
  const todo = f => (f.chk || []).map(c=>({...c, val:c.k === 'plaque' ? (f.vehicules || []).find(v=>normPlate(v.plaque) === c.v)?.plaque : f[c.k]})).filter(c=>c.val && (c.k === 'plaque' || LBL[c.k]));
  const relire = L => new Promise(res=>{
    const S = document.createElement('div'); S.id = 'relire'; S.setAttribute('role', 'dialog'); S.setAttribute('aria-label', "À vérifier avant l'envoi"); document.body.append(S);
    const end = v => { S.remove(); res(v); };
    const draw = () => { const R = L.map(f=>[f, todo(f)]).filter(x=>x[1].length); if (!R.length) return end(true);
      const n = R.reduce((a, x)=>a + x[1].length, 0);
      S.innerHTML = `<div class="box"><h3>À vérifier avant l'envoi</h3><p>${n} information${n > 1 ? 's lues' : ' lue'} par la caméra, pas encore confirmée${n > 1 ? 's' : ''}.</p>` + R.map(([f, T])=>`${L.length > 1 || R.length > 1 ? `<h4>${esc(ficheName(f))}</h4>` : ''}` + T.map(c=>`<div class="ln" data-id="${esc(f.id)}" data-c="${esc(c.k + '|' + (c.v || ''))}"><span><small>${esc(c.k === 'plaque' ? 'Plaque' : LBL[c.k])}</small><b>${esc(c.val)}</b></span><button type="button" data-r="fix">Corriger</button><button type="button" class="ok" data-r="ok">Juste</button></div>`).join('')).join('') +
        `<button type="button" class="btn" data-r="all">Tout est juste, continuer</button><button type="button" class="btn sec" data-r="no">Annuler</button></div>`; };
    const drop = async (f, k) => { f.chk = k ? f.chk.filter(c=>c.k + '|' + (c.v || '') !== k) : []; await saveFiche(f); };
    S.onclick = async e => { const b = e.target.closest('[data-r]'); if (!b) { if (e.target === S) end(false); return; } const ln = b.closest('.ln'), f = ln && L.find(x=>x.id === ln.dataset.id);
      if (b.dataset.r === 'no') return end(false);
      if (b.dataset.r === 'all') { for (const x of L) if (x.chk?.length) await drop(x); return end(true); }
      if (b.dataset.r === 'ok') { await drop(f, ln.dataset.c); return draw(); }
      end(false); if (typeof closeDetail === 'function') closeDetail(); openForm(f); const k = ln.dataset.c.split('|')[0], el = k === 'plaque' ? $('#vehicles [data-k=plaque][data-chk]') : $i('f_' + k); setTimeout(()=>{ el?.scrollIntoView({block:'center'}); el?.focus({preventScroll:true}); }, 350); };
    draw(); });
  { const _s = shareFiches; shareFiches = async function(list, ...a){ if (list.some(f=>todo(f).length) && !await relire(list)) return; return _s.call(this, list, ...a); }; const _l = lock; lock = function(...a){ $i('relire')?.remove(); box.innerHTML = ''; box.className = 'hidden'; return _l.apply(this, a); }; }

  /* ---------- 5. un seul bouton photo : pièce ou plaque reconnue toute seule (nouveau lecteur, mode développeur) ---------- */
  $i('f2scan')?.insertAdjacentHTML('beforeend', `<button type="button" id="f2auto"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Photo : pièce ou plaque</button>`);
  const au = $i('f2auto'); if (au) au.onclick = () => window.cifPhotoAuto.open();
})();
} catch (e) { console.error('[CIF] confort', e); setTimeout(()=>{ throw e; }); }
