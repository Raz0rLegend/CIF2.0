'use strict';
/* CIF 2.0 — villes.js (v4.0.0) : ville de naissance à l'étranger, trouvée sur le téléphone (aucune recherche envoyée).
   « Tizi Ou… » propose « Tizi Ouzou (DZ) Algérie » ; tapée en entier, sans toucher la liste, le pays s'ajoute tout seul s'il ne fait pas de doute :
   « Tizi Ouzou, Algérie » → « né à Tizi Ouzou en Algérie ». Les communes de France et Monaco gardent leur code postal.
   Liste villes-monde.json (≈ 0,8 Mo, une seule fois) : GeoNames, CC BY 4.0, noms français courants ajoutés ; chaque ligne = pays (2 lettres),
   taille (A = inconnue, puis une lettre par doublement de la population), nom|autres noms ; de la plus peuplée à la moins peuplée. */
try {
(()=>{
  const v = $('#f_naisVille'), p = $('#f_naisPays'), hint = $('#naisHint'); if (!v || !p) return;
  LIBX.monde = {h:'c688a1692bef018e83abd6f6c3ac5bb22331879848e0b940b620333f16ffb441', u:['./villes-monde.json']};
  const key = s => norm(s).replace(/['’.-]/g, ' ').replace(/\s+/g, ' ').trim();
  /* à l'oreille : « Tissi Ouzou », « Marrakesh », « Boumerdess » */
  const ear = s => key(s).replace(/ou|oo|w/g, 'u').replace(/y/g, 'i').replace(/ph/g, 'f').replace(/[sc]h/g, 'j').replace(/ck|[cqk]/g, 'k').replace(/z/g, 's').replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/[es]$|\s/g, '');
  let W = null, busy = null, ears = null, last = '';
  async function load(){
    if (W) return W;
    return busy ||= (async ()=>{
      let t = await dbGet('meta', 'monde').catch(()=>null);
      if (!await libOk('monde', t)) { t = await libGet('monde'); await dbPut('meta', t, 'monde').catch(()=>{}); }
      const d = JSON.parse(t), L = d.villes.split('\n'), cc = [], lv = [], nm = [], ks = [];
      for (let i = 0; i < L.length; i++) {
        const l = L[i], n = l.slice(3); cc.push(l.slice(0, 2)); lv.push(l.charCodeAt(2) - 65); nm.push(n.split('|')[0]); ks.push('|' + key(n) + '|');
        if (i % 8000 === 7999) await new Promise(r=>setTimeout(r));   /* l'écran reste fluide */
      }
      return W = {pays:d.pays, cc, lv, nm, ks};
    })().catch(e=>{ busy = null; throw e; });
  }
  let NC = null;
  const natCode = n => { if (!NC) { NC = {}; for (const c in PAYS_ADJ) if (PAYS_ADJ[c]) { NC[norm(PAYS_ADJ[c])] = c; NC[norm(adjFem(PAYS_ADJ[c]))] = c; } } return NC[norm(n || '')] || ''; };
  const french = k => { if (!CITIES) return false; const s = CITIES._set ||= new Set(CITIES.nk.map(x=>x.trim())); return s.has(k); };
  /* pays d'une ville écrite en entier : objet {cc, n (nom français), pays} si c'est net, null si plusieurs pays sont possibles ou si c'est une commune française, undefined si inconnue */
  function decide(ville, nat){
    const k = key(ville); if (!W || k.length < 2) return undefined;
    if (/^\d/.test(k) || french(k)) return null;
    const best = {}, nom = {}, t = '|' + k + '|'; for (let i = 0; i < W.ks.length; i++) if (W.ks[i].includes(t) && !(W.cc[i] in best)) { best[W.cc[i]] = W.lv[i]; nom[W.cc[i]] = W.nm[i]; }
    const L = Object.entries(best).sort((a, b)=>b[1] - a[1]); if (!L.length) return undefined;
    const out = c => ({cc:c, n:nom[c], pays:W.pays[c]}), n = natCode(nat), own = n && n !== 'FR' && n !== 'MC' && n in best;
    if (own && L[0][1] - best[n] < 4) return out(n);
    if (own) return null;
    return L[0][1] >= 13 && (L.length === 1 || L[0][1] - L[1][1] >= 3) ? out(L[0][0]) : null;
  }
  function search(raw, nat){
    const k = key(raw), n = natCode(nat), R = []; if (!W || k.length < 2) return R;
    const a = '|' + k, b = ' ' + k;
    for (let i = 0; i < W.ks.length; i++) { const s = W.ks[i], st = s.includes(a); if (st || (k.length > 3 && s.includes(b))) R.push([(s.includes(a + '|') ? 6 : 0) + (st ? 3 : 0) + (W.cc[i] === n ? 4 : 0) + W.lv[i] * .6, i]); }
    if (!R.length && k.length >= 5) {   /* rien d'écrit ainsi : noms qui se prononcent presque pareil */
      ears ||= W.nm.map(ear); const e = ear(raw), M = e.length > 6 ? 2 : 1;
      for (let i = 0; i < ears.length; i++) { const x = ears[i]; if (x[0] !== e[0] || Math.abs(x.length - e.length) > M) continue; const d = lev(e, x, M); if (d <= M) R.push([-d * 5 + (W.cc[i] === n ? 4 : 0) + W.lv[i] * .6, i]); }
    }
    return R.sort((x, y)=>y[0] - x[0]).slice(0, 8).map(([s, i])=>({n:W.nm[i], cc:W.cc[i], pays:W.pays[W.cc[i]], ex:W.ks[i].includes(a + '|'), lv:W.lv[i]}));
  }
  function lev(a, b, M){
    let P = Array.from({length:b.length + 1}, (_, j)=>j);
    for (let i = 1; i <= a.length; i++) { const Q = [i]; let m = i; for (let j = 1; j <= b.length; j++) { Q[j] = Math.min(P[j] + 1, Q[j-1] + 1, P[j-1] + (a[i-1] === b[j-1] ? 0 : 1)); m = Math.min(m, Q[j]); } if (m > M) return 9; P = Q; }
    return P[b.length];
  }
  /* liste sous le champ : communes de France d'abord, ou villes du monde d'abord si la personne est étrangère ou si seul l'étranger a ce nom exact */
  const _show = villeShow;
  villeShow = function(inp){
    _show(inp); if (!inp || inp.id !== 'f_naisVille') return;
    const raw = inp.value.trim(); if (!raw || /^\d/.test(raw) || raw.includes(',')) return;
    if (!W) { load().then(()=>{ if (document.activeElement === inp) sgShow(inp); }).catch(()=>{}); return; }
    const nat = $('#f_nationalite').value, w = search(raw, nat); if (!w.length) return;
    const fr = sgBox.classList.contains('hidden') ? [] : [...sgBox.querySelectorAll('button')].map(b=>b.dataset.v), k = key(raw), n = natCode(nat);
    const first = (n && n !== 'FR' && n !== 'MC') || (w[0].ex && w[0].lv >= 13 && !fr.some(x=>key(x.slice(6)) === k)), F = fr.slice(0, Math.max(first ? 3 : 4, 8 - w.length)), O = w.slice(0, 8 - F.length);
    const bF = F.map(x=>`<button type="button" data-v="${esc(x)}">${esc(x)}</button>`).join(''), bW = O.map(x=>`<button type="button" data-v="${esc(x.n + ', ' + x.pays)}">${esc(x.n)} <b>(${esc(x.cc)})</b> <small style="color:var(--muted)">${esc(x.pays)}</small></button>`).join('');
    sgInput = inp; sgBox.innerHTML = first ? bW + bF : bF + bW; sgBox.classList.remove('hidden'); sgPlace(inp);
  };
  /* ville tapée (ou lue sur une pièce) sans choisir dans la liste : pays ajouté s'il est net. Retiré à la main, il n'est pas remis. */
  async function auto(){
    const raw = v.value.trim(); if (!raw || /^\d/.test(raw) || raw.includes(',') || raw === last) return;
    try { await Promise.all([load(), loadCities()]); } catch { return; }
    if (v.value.trim() !== raw || document.activeElement === v) return;
    const r = decide(raw, $('#f_nationalite').value); if (!r) { if (r === null && !french(key(raw))) hint.textContent = 'Plusieurs pays ont une ville de ce nom : touche le champ pour choisir.'; return; }
    last = r.n; p.value = ''; v.value = `${r.n}, ${r.pays}`; _join(); hint.textContent = `${r.pays} (${r.cc}), ajouté d'après la ville`;
  }
  const _join = naisJoin; naisJoin = function(){ _join(); if (document.activeElement !== v) setTimeout(auto, 250); };
  v.addEventListener('input', ()=>{ hint.textContent = ''; }); v.addEventListener('focus', ()=>load().catch(()=>{}));
  v.addEventListener('change', ()=>setTimeout(auto, 250)); $('#f_nationalite').addEventListener('change', ()=>setTimeout(auto, 250));
  { const _of = openForm; openForm = function(f, d){ last = ''; hint.textContent = ''; _of(f, d); }; }
  /* main courante : un pays déjà écrit n'est jamais remplacé par celui de la nationalité, et la ville passe avant la nationalité */
  { const _pn = paysNaissance; paysNaissance = function(f){ if ((f.naisVille || '').includes(',')) return ''; if ((f.naisPays || '').trim()) return ''; const r = decide(f.naisVille || '', f.nationalite); return r === undefined ? _pn(f) : r ? r.pays : ''; }; }
  Object.assign(PAYS_PREP, {'saint-marin':'à', 'barbade':'à la', 'bahamas':'aux', 'bahrein':'à', 'oman':'à', 'djibouti':'à', 'maurice':'à', 'taiwan':'à', 'hong kong':'à', 'macao':'à', 'porto rico':'à', 'gibraltar':'à', 'jersey':'à', 'guernesey':'à', 'curacao':'à', 'aruba':'à', 'anguilla':'à', 'montserrat':'à', 'nauru':'à', 'tuvalu':'à', 'kiribati':'à', 'niue':'à', 'guam':'à', 'suriname':'au', 'guinee-bissau':'en', 'fidji':'aux', 'tonga':'aux', 'samoa':'aux', 'samoa americaines':'aux', 'palaos':'aux', 'bermudes':'aux', 'grenade':'à la', 'dominique':'à la', 'trinite-et-tobago':'à', 'sao tome-et-principe':'à', 'antigua-et-barbuda':'à', 'sainte-lucie':'à', 'sainte-helene':'à', 'saint-christophe-et-nieves':'à', 'saint-vincent-et-les-grenadines':'à', 'el salvador':'au', 'wallis-et-futuna':'à', 'timor oriental':'au', 'micronesie':'en'});
  { const _ep = enPays; enPays = x => /^[îi]les\s/i.test(x.trim()) ? 'aux ' + x.trim() : /^[îi]le\s/i.test(x.trim()) ? "à l'" + x.trim() : norm(x) === 'el salvador' ? 'au Salvador' : _ep(x); }
  window.cifVilles = {load, search, decide};
  /* rangée d'avance sur le téléphone, pour servir sans réseau ; mise en mémoire (≈ 11 Mo) seulement quand on touche le champ, rendue au verrouillage */
  setTimeout(async ()=>{ try { if (db && navigator.onLine && !await dbGet('meta', 'monde')) await dbPut('meta', await libGet('monde'), 'monde'); } catch {} }, 15000);
  { const _l = lock; lock = function(...a){ W = busy = ears = null; return _l.apply(this, a); }; }
})();
/* Observations : correction des fautes et soulignement du clavier, majuscule en début de phrase */
(()=>{
  const o = $('#f_observations'); if (!o) return;
  for (const [a, x] of [['lang','fr'],['spellcheck','true'],['autocorrect','on'],['autocapitalize','sentences'],['autocomplete','on']]) o.setAttribute(a, x);
})();
} catch (e) { console.error('[CIF] villes', e); setTimeout(()=>{ throw e; }); }
