/* ===== service2.js ===== */
try {
/* CIF 2.0 — v2.1.8 : liaison avec SERVICE 2.0 (planning opérationnel).
   v2.1.14 : ouverte à tous (elle était réservée au mode développeur pendant l'essai) ; réglage dans le menu, rubrique « SERVICE 2.0 ».
   v2.1.14 : rubrique « Costa / Fairmont » toute prête dans les missions du jour.
   v2.1.16 : type de mission OPS / Ronde / Point fixe à choisir d'un toucher.
   Affiche la feuille de service du jour dans le carré « Service du jour » de l'écran du code.
   - Lecture seule : un simple téléchargement du planning publié (chiffré) sur GitHub ; rien de CIF n'est envoyé.
   - Le code service n'est jamais gardé : seule une clé de déchiffrement non exportable est rangée sur ce téléphone.
   - Sans liaison réglée : rien ne s'affiche et rien n'est téléchargé. */
(()=>{
  const SRC = 'https://raw.githubusercontent.com/Raz0rLegend/SERVICE2.0/data/planning.json';
  const META = 's2link';   // { id, key: CryptoKey, last: { at, today, tomorrow, date } }
  let LINK = null, busy = false;

  /* ----- horaires des vacations (repris de SERVICE 2.0) ----- */
  const BL = [['05:00','13:00','M',['PS1','PS2','PS3','PS4','MV1','MV2','MV3','SBM1','SBM2','SBM3','CPM','ACPM']], ['07:15','14:45','M',['JE1']],
    ['07:45','15:15','M',['SR1','SR2','WURT1','WURT2','JE2']], ['13:00','20:00','A',['PS11','PS12','PS13','PS14','SBM11','SBM12','SBM13','MV11','MV12','MV13','CPAM','ACPAM','SR3','JE3','WURT3']],
    ['14:15','21:45','A',['SR4','SR5','WURT4','WURT5','JE4','JE5']]];
  const VAC = {}; BL.forEach(([s, e, sh, vs]) => vs.forEach(v => { VAC[v] = {s, e, sh}; }));
  VAC.CHPGM = {s:'05:00', e:'13:00', sh:'M', n:'CHPG M'}; VAC.CHPGAM = {s:'13:00', e:'20:00', sh:'A', n:'CHPG AM'};
  const ABS = {R:'Repos', RC:'Repos compensateur', CA:'Congé annuel', M:'Maladie', AT:'Accident du travail'};
  const PS = /^PS\d+$/;
  const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const P = s => { const [y,m,d] = s.split('-').map(Number); return Date.UTC(y, m-1, d); };
  const monday = s => { const t = new Date(P(s)); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay()+6)%7)); return t.toISOString().slice(0,10); };
  const addD = (s, n) => { const t = new Date(P(s)); t.setUTCDate(t.getUTCDate()+n); return t.toISOString().slice(0,10); };
  const hh = t => t.replace(':','h');
  function groupOf(st, id){ for (const g of ['A','B']) if ((st.order?.[g] || []).includes(id)) return g; return id[0] === 'B' ? 'B' : 'A'; }
  function shiftOf(st, id, W){
    const wk = st.weeks[W]; if (wk?.moved?.[id]) return wk.moved[id];
    if (st.settings?.shiftLock?.[id]) return st.settings.shiftLock[id];
    const wi = Math.round((P(W) - P(monday(st.settings.cycleStart))) / (7*864e5));
    const morning = ((wi % 2) + 2) % 2 === 0 ? 'A' : 'B';
    return groupOf(st, id) === morning ? 'M' : 'A';
  }
  // texte d'un jour : « PS1 05h00–13h00 · avec A31 » / « Repos »
  function dayText(st, id, date){
    const W = monday(date), wk = st.weeks?.[W]; if (!wk?.cells?.[id]) return null;
    const d = Math.round((P(date) - P(W)) / 864e5), c = wk.cells[id][d]; if (!c) return null;
    if (ABS[c]) return ABS[c];
    const f = st.settings?.fixed?.[id];
    let h = f && c === (f.code || 'CS') ? {s:f.start, e:f.end} : VAC[c];
    if (!h) { const u = (st.urgents || []).find(x=>x.code === c) || (st.extraVacs || []).find(x=>x.id === c); if (u) h = {s:u.start, e:u.end, n:u.name}; }
    if (!h && /^DISPO2?$/.test(c)) h = shiftOf(st, id, W) === 'M' ? {s:'05:00', e:'13:00'} : {s:'13:00', e:'20:00'};
    const name = (h && h.n) || (c === 'DISPO' ? 'Dispo' : c === 'DISPO2' ? 'Dispo 2' : c);
    const mates = PS.test(c) ? Object.keys(wk.cells).filter(x=>x !== id && wk.cells[x][d] === c) : [];
    return `${name}${h ? ' ' + hh(h.s) + '–' + hh(h.e) : ''}${mates.length ? ' · avec ' + mates.join(', ') : ''}`;
  }

  /* ----- feuille de service du jour, comme la feuille imprimée : « (05h00 - 13h00) PS1 / Equipage matin 1 : [A27] » ----- */
  const LBL = c => {
    const m = /^(ACPM|CPM|ACPAM|CPAM|DISPO2?|PS|MV|SBM|JE|SR|WURT)(\d*)$/.exec(c); if (!m) return null;
    const n = m[2], am = n && (+n >= 11 || /^(JE|SR|WURT)$/.test(m[1]) && +n >= 3), when = am ? 'après-midi' : 'matin';
    return { ACPM:'Assistant CHEF DE POSTE MATIN', CPM:'CHEF DE POSTE MATIN', ACPAM:'Assistant CHEF DE POSTE APRES MIDI', CPAM:'CHEF DE POSTE APRES MIDI',
      PS:`Equipage ${when} ${n}`, MV:`Monaco-Ville ${when} ${n}`, SBM:`SBM ${when} ${n}`, JE:`Jardin Exotique ${when} ${n}`, SR:`Saint Roman ${when} ${n}`, WURT:`Wurtemberg ${when} ${n}` }[m[1]] || null;
  };
  const sheetDate = () => { const n = new Date(); return iso(n.getHours() >= 22 ? new Date(n.getTime() + 864e5) : n); };   // à partir de 22h : la feuille du lendemain
  function sheetLines(st, date){
    const W = monday(date), wk = st.weeks?.[W]; if (!wk) return null;
    const d = Math.round((P(date) - P(W)) / 864e5), out = [], held = {};
    const dropped = st.settings?.droppable || ['SR3','JE3'];
    for (const id of Object.keys(wk.cells)) {
      const c = wk.cells[id][d]; if (!c || ABS[c]) continue;
      held[c] = (held[c] || 0) + 1;
      const f = st.settings?.fixed?.[id];
      let h = f && c === (f.code || 'CS') ? {s:f.start, e:f.end} : VAC[c], lbl = LBL(c);
      if (!h) { const u = (st.urgents || []).find(x=>x.code === c) || (st.extraVacs || []).find(x=>x.id === c); if (u) { h = {s:u.start, e:u.end}; lbl = u.name || lbl; } }
      if (/^DISPO2?$/.test(c)) { const sh = shiftOf(st, id, W); h = sh === 'M' ? {s:'05:00', e:'13:00'} : {s:'13:00', e:'20:00'}; lbl = `${c === 'DISPO2' ? 'Dispo 2' : 'Dispo'} ${sh === 'M' ? 'Matin' : 'après-midi'}`; }
      if (c === 'CS') lbl = 'Chef de section';
      if (VAC[c]?.n) lbl = VAC[c].n;
      out.push({ s: h?.s || '99:99', e: h?.e || '', c, lbl: lbl || c, who: `[${id}]` });
    }
    // postes permanents restés vides
    BL.forEach(([s, e, sh, vs]) => vs.forEach(v => {
      if (dropped.includes(v) || (st.removed || []).some(x=>x.code === v && x.from <= date && date <= x.to)) return;
      for (let k = held[v] || 0; k < (PS.test(v) ? 2 : 1); k++) out.push({ s, e, c: v, lbl: LBL(v), who: '— à pourvoir —', miss: true });
    }));
    return out.sort((a, b) => a.s.localeCompare(b.s) || a.c.localeCompare(b.c, 'fr', {numeric:true}) || a.who.localeCompare(b.who, 'fr', {numeric:true}));
  }
  // image de la feuille (fond blanc, lignes grises, comme la feuille imprimée) pour le carré « Service du jour »
  let sheetUrl = '', sheetKey = '';
  async function sheetImage(sh){
    const key = JSON.stringify(sh); if (key === sheetKey && sheetUrl) return sheetUrl;
    const W = 1400, LH = 30, top = 70, cv = document.createElement('canvas');
    cv.width = W; cv.height = top + LH * sh.lines.length + 50;
    const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#111'; g.font = 'bold 26px Arial, Helvetica, sans-serif';
    const [y, m, dd] = sh.date.split('-');
    g.fillText(`DPU / SPG : ${sh.lines.filter(l=>!l.miss).length} · ${dd}/${m}/${y} · SERVICE 2.0`, 16, 44);
    g.font = '21px Arial, Helvetica, sans-serif';
    sh.lines.forEach((l, i) => {
      const yy = top + LH * i;
      g.strokeStyle = '#c8c8c8'; g.lineWidth = 1; g.strokeRect(6, yy, W - 12, LH);
      g.fillStyle = '#444'; g.fillText(`- (${hh(l.s)} - ${hh(l.e)}) ${l.c} / ${l.lbl} :`, 14, yy + 22);
      g.fillStyle = l.miss ? '#c62828' : '#111'; g.font = 'bold 21px Arial, Helvetica, sans-serif'; g.fillText(l.who, 900, yy + 22); g.font = '21px Arial, Helvetica, sans-serif';
    });
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (sheetUrl) URL.revokeObjectURL(sheetUrl);
    sheetUrl = URL.createObjectURL(blob); sheetKey = key; return sheetUrl;
  }

  /* ----- clé : dérivée du code service comme dans SERVICE 2.0 (PBKDF2, 150 000 itérations), non exportable ----- */
  /* v3.1.5 : SERVICE 2.0 (v2.1.9) chiffre maintenant avec une clé plus lente à attaquer (v2 : 600 000 itérations).
     CIF garde les deux clés : v1 pour les anciens fichiers (répertoire des infractions, anciennes photos), v2 pour le reste.
     Une liaison faite avant demande une seule fois le code service pour fabriquer la clé v2. */
  const KDF = {1:{salt:'SERVICE2.0|planning|v1', it:150000}, 2:{salt:'SERVICE2.0|planning|v2', it:600000}};
  const keyFor = v => v === 2 ? LINK?.key2 : LINK?.key;
  async function derive(code, v = 1){
    const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', salt:enc.encode(KDF[v].salt), iterations:KDF[v].it, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']);   /* v3.1.0 : chiffrer aussi, pour partager une fiche diffusion d'appli à appli */
  }
  const b2u = b => Uint8Array.from(atob(b), c=>c.charCodeAt(0));
  async function fetchPlanning(keys){
    const r = await fetch(SRC + '?t=' + Date.now(), {cache:'no-store'});
    if (!r.ok) throw new Error('planning introuvable (HTTP ' + r.status + ')');
    const doc = await r.json();
    if (!doc.enc) return doc;
    const key = keys[doc.v === 2 ? 2 : 1];
    if (!key) throw new Error('sécurité renforcée : ressaisis le code service (menu › SERVICE 2.0)');
    try { const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, key, b2u([].concat(doc.ct).join(''))); return JSON.parse(new TextDecoder().decode(pt)); }
    catch { throw new Error('code service incorrect'); }
  }
  const bothKeys = async code => ({1: await derive(code, 1), 2: await derive(code, 2)});
  async function load(){ LINK = await dbGet('meta', META).catch(()=>null) || null; }
  async function save(){ if (LINK) await dbPut('meta', LINK, META).catch(()=>{}); else await dbDel('meta', META).catch(()=>{}); }

  async function refresh(force){
    if (!LINK?.key || busy) return;
    const today = iso(new Date());
    if (!force && LINK.last?.date === today && LINK.last?.sheet?.date === sheetDate() && Date.now() - (LINK.last.ts || 0) < 30*60e3) return;
    busy = true;
    try {
      const st = await fetchPlanning({1: LINK.key, 2: LINK.key2});
      /* v3.1.0 : diffusions de recherche communes (saisies dans SERVICE 2.0), gardées sur le téléphone pour les alertes hors réseau */
      LINK.shared = { p: Array.isArray(st.diffP) ? st.diffP : [], v: Array.isArray(st.diffV) ? st.diffV : [], ts: Date.now() };
      try { window.cifDiffChanged?.(); } catch {}
      if (!(st.order?.A || []).concat(st.order?.B || []).includes(LINK.id)) throw new Error(`indicatif ${LINK.id} absent du planning`);
      const sd = sheetDate(), lines = sheetLines(st, sd);
      // semaines publiées où figure l'indicatif : pour dire précisément ce qui manque
      const pub = Object.keys(st.weeks || {}).filter(W => st.weeks[W]?.cells?.[LINK.id]).sort(), cur = monday(today);
      const wks = { cur, n: pub.length, prev: pub.filter(W => W < cur).pop() || '', next: pub.find(W => W > cur) || '' };
      LINK.last = { date: today, ts: Date.now(), today: dayText(st, LINK.id, today), tomorrow: dayText(st, LINK.id, addD(today, 1)), err: '', sheet: lines ? { date: sd, lines } : null, wks };
    } catch (e) { LINK.last = Object.assign({}, LINK.last, { err: e.message, ts: Date.now() }); }
    busy = false; await save(); paint(); paintSec();
  }

  /* ----- écran du code : ligne en tête des missions du jour ----- */
  document.head.insertAdjacentHTML('beforeend', `<style>
#s2Sec{margin-top:4px}#s2Sec .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}#s2Sec .row2 .btn{margin:0}
</style>`);
  const dmy = W => W ? W.slice(8,10) + '/' + W.slice(5,7) : '';
  function missTxt(L){
    const w = L.wks; if (!w) return 'Auj. : pas publié';
    if (!w.n) return 'Aucune semaine publiée dans SERVICE 2.0 (le brouillon ne compte qu\'après « Publier »)';
    return `Semaine du ${dmy(w.cur)} pas publiée` + (w.next ? ` · prochaine publiée : ${dmy(w.next)}` : w.prev ? ` · dernière publiée : ${dmy(w.prev)}` : '');
  }
  function paint(){
    document.querySelector('#lsvc .mi.s2')?.remove();   // plus de ligne dans « Missions du jour » : la liaison ne se montre que dans le carré
    const sq = document.querySelector('#lsvc .sq'); if (!sq) return;
    if (!LINK?.key) return;
    if (svcUrl) { sq.dataset.s2 = ''; return; }   // v3.1.2 : une photo du service prise sur le téléphone passe avant la feuille générée
    const L = LINK.last, sh = L?.sheet;
    // carré de gauche : la feuille de service générée à la place de la photo
    if (sh?.lines?.length) { sheetImage(sh).then(url => { if (document.querySelector('#lsvc .sq') === sq) { sq.innerHTML = `<img src="${url}" alt="Feuille de service SERVICE 2.0">`; sq.dataset.s2 = '1'; } }).catch(()=>{}); return; }
    if (!L || sq.querySelector('img')) return;   // une photo est en place : on la laisse
    const j = new Date(P(sheetDate())).toLocaleDateString('fr-FR', {weekday:'short', day:'2-digit', month:'2-digit', timeZone:'UTC'});
    const why = L.err ? '⚠ ' + L.err : 'pas encore publiée';
    sq.innerHTML = `<div style="font-size:12px;line-height:1.35;padding:8px;text-align:center;opacity:.8"><b>SERVICE 2.0</b><br>Feuille du ${esc(j)}<br>${esc(why)}</div>`; sq.dataset.s2 = '0';
  }
  // toucher le carré : la feuille générée en plein écran (le zoom fonctionne comme pour la photo)
  document.getElementById('lsvc')?.addEventListener('click', e => {
    const sq = e.target.closest('.sq'); if (!sq || sq.dataset.s2 !== '1' || !sheetUrl) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const v = document.getElementById('svcView'); v.querySelector('img').src = sheetUrl; v.classList.remove('hidden');
  }, true);
  { const _r = renderLockSvc; renderLockSvc = async function(){ await _r(); paint(); refresh(); }; }

  /* ----- réglages : rubrique « SERVICE 2.0 » (une entrée du menu) ----- */
  window.cifS2Id = () => LINK?.key ? LINK.id : '';
  window.cifS2Key = v => keyFor(v === 2 ? 2 : 1) || null;
  /* v3.1.0 : diffusions communes + chiffrement des fiches partagées d'appli à appli (clé du code service) */
  window.cifShared = () => LINK?.key && LINK.shared ? LINK.shared : { p: [], v: [], ts: 0 };
  window.cifS2Refresh = () => refresh(true);
  window.cifS2CanEnc = () => !!(LINK?.key2 || (LINK?.key && LINK.key.usages && LINK.key.usages.includes('encrypt')));
  window.cifS2Upgrade = async code => {   // liaison faite avant la v3.1.0 : la clé ne savait que déchiffrer ; on la refait une fois
    if (!LINK?.id) throw new Error('nolink');
    const G = window.cifGuard, w = G ? await G.wait('svc') : 0;
    if (w) throw new Error(`Trop d'essais : réessaie dans ${G.fmt(w)}`);
    const k = await bothKeys(String(code || '').trim());
    try { await fetchPlanning(k); } catch (e) { if (G && /incorrect/.test(e.message)) throw new Error(await G.fail('svc')); throw e; }   // vérifie le code sur le planning publié
    G && await G.ok('svc');
    LINK.key = k[1]; LINK.key2 = k[2]; await save(); return true;
  };
  window.cifS2Enc = async obj => {
    const iv = crypto.getRandomValues(new Uint8Array(12)), pt = new TextEncoder().encode(JSON.stringify(obj));
    const v = LINK.key2 ? 2 : 1, ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, keyFor(v), pt));
    let bin = ''; for (let i = 0; i < ct.length; i += 0x8000) bin += String.fromCharCode.apply(null, ct.subarray(i, i + 0x8000));
    return { enc: 1, v, iv: btoa(String.fromCharCode(...iv)), ct: btoa(bin) };
  };
  /* v3.1.1 : photo d'une diffusion commune (data/diff/<id>.json, octets JPEG chiffrés) → octets, ou null */
  window.cifS2Photo = async id => {
    if (!LINK?.key || !/^[a-z0-9]+$/.test(id || '')) return null;
    const r = await fetch(`https://raw.githubusercontent.com/Raz0rLegend/SERVICE2.0/data/diff/${id}.json`); if (!r.ok) return null;
    const doc = JSON.parse(await r.text());
    const key = keyFor(doc.v === 2 ? 2 : 1); if (!key) return null;
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, key, b2u(doc.ct)));
  };
  window.cifS2Dec = async doc => { const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, keyFor(doc.v === 2 ? 2 : 1), b2u([].concat(doc.ct).join(''))); return JSON.parse(new TextDecoder().decode(pt)); };   /* v2.1.18 : clé de lecture (non exportable) pour le répertoire des infractions, chiffré comme le planning */
  function paintSec(){
    const set = document.querySelector('#settings .set'); if (!set) return;
    let el = document.getElementById('s2Sec');
    if (!el) {
      const before = [...set.children].find(x=>x.tagName === 'H3' && /^Sauvegarde$/.test(x.textContent.trim()));
      const html = '<h3>SERVICE 2.0</h3><div id="s2Sec"></div>';
      if (before) before.insertAdjacentHTML('beforebegin', html); else set.insertAdjacentHTML('beforeend', html);
      el = document.getElementById('s2Sec');
    }
    const L = LINK?.last;
    el.innerHTML = `<p class="hint">La feuille de service du jour, tirée du planning publié dans SERVICE 2.0, s'affiche dans le carré « Service du jour » de l'écran du code (toucher pour l'agrandir). À partir de 22 h, c'est celle du lendemain. Lecture seule ; aucune donnée de CIF n'est envoyée. Le code service n'est pas gardé, seulement une clé de lecture sur ce téléphone.</p>
      ${LINK?.key ? `<p class="hint">Relié : <b>${esc(LINK.id)}</b>${L ? ` · ${L.err ? '⚠ ' + esc(L.err) : (L.today ? 'Auj. : ' + esc(L.today) : esc(missTxt(L)))}` : ''}</p>
        ${LINK.key2 ? '' : `<p class="hint" style="color:#ff9f43">Sécurité renforcée dans SERVICE 2.0 : ressaisis une fois le code service pour continuer à recevoir le planning et les diffusions.</p>
        <label class="f">Code service</label><input id="s2Re" type="password" inputmode="numeric" autocomplete="off"><div class="row2"><button class="btn" id="s2ReOk">Valider le code service</button><span></span></div>`}
        <div class="row2"><button class="btn sec" id="s2Now">Relire maintenant</button><button class="btn sec" id="s2Off">Retirer la liaison</button></div>`
      : `<label class="f">Indicatif SERVICE 2.0</label><input id="s2Id" placeholder="ex. A29" autocapitalize="characters" autocomplete="off">
        <label class="f">Code service</label><input id="s2Code" type="password" inputmode="numeric" autocomplete="off">
        <div class="row2"><button class="btn" id="s2Ok">Relier et tester</button><span></span></div>`}`;
    el.querySelector('#s2Ok')?.addEventListener('click', async ()=>{
      const id = (el.querySelector('#s2Id').value || '').trim().toUpperCase().replace(/[\s-]+/g,'').replace(/^([A-Z]+)0+(\d)/,'$1$2'), code = el.querySelector('#s2Code').value;
      if (!id || !code) return toast('Indicatif et code service nécessaires');
      const G = window.cifGuard, w = G ? await G.wait('svc') : 0;   /* v3.1.4 : même protection que le code de l'appli */
      if (w) return toast(`Trop d'essais : réessaie dans ${G.fmt(w)}`);
      toast('Test de la liaison…');
      try { const key = await bothKeys(code); let st;
        try { st = await fetchPlanning(key); } catch (e) { if (G && /incorrect/.test(e.message)) return toast(await G.fail('svc')); throw e; }
        G && await G.ok('svc');
        if (!(st.order?.A || []).concat(st.order?.B || []).includes(id)) return toast(`Indicatif ${id} absent du planning`);
        LINK = { id, key: key[1], key2: key[2] }; await save(); await refresh(true); toast('Liaison SERVICE 2.0 active'); }
      catch (e) { toast('Liaison impossible : ' + e.message); }
    });
    el.querySelector('#s2ReOk')?.addEventListener('click', async ()=>{
      const code = el.querySelector('#s2Re').value; if (!code) return toast('Code service nécessaire');
      toast('Vérification…');
      try { await window.cifS2Upgrade(code); await refresh(true); paintSec(); toast('Code service validé'); } catch (e) { toast(e.message); }
    });
    el.querySelector('#s2Now')?.addEventListener('click', async ()=>{ await refresh(true); toast(LINK?.last?.err ? '⚠ ' + LINK.last.err : 'Planning relu'); });
    el.querySelector('#s2Off')?.addEventListener('click', async ()=>{ LINK = null; await save(); paintSec(); paint(); toast('Liaison retirée'); });
  }
  document.getElementById('btnSettings')?.addEventListener('click', ()=>setTimeout(paintSec, 20));
  /* ----- v2.1.14 : missions du jour, rubrique toute prête « Costa / Fairmont » (début, fin, « + » pour l'ajouter) ----- */
  document.head.insertAdjacentHTML('beforeend', `<style>
#svcEd .cf{display:grid;grid-template-columns:1fr 1fr 52px;gap:6px;margin-top:8px;align-items:center}
#svcEd .cf input{min-width:0}
#svcEd .cf button{height:46px;border:0;border-radius:10px;background:#f2f2f2;color:#111;font-size:26px;font-weight:700;line-height:1}
html.jour #svcEd .cf button{background:#0d0d0d;color:#eee}
#svcEd .cfl{display:flex;justify-content:space-between;margin-top:18px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
#svcEd .cfl small{text-transform:none;letter-spacing:0}
#svcEd .mty{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:8px}
#svcEd .mty button{border:1px solid #444;background:#202020;color:var(--muted);border-radius:10px;padding:10px 4px;font-size:15px}
#svcEd .mty button.on{background:#f2f2f2;color:#111;border-color:#f2f2f2;font-weight:700}
html.jour #svcEd .mty button{background:#fff;border-color:#bbb;color:#444}
html.jour #svcEd .mty button.on{background:#0d0d0d;color:#eee;border-color:#0d0d0d}
</style>`);
  const CF = 'Costa / Fairmont';
  /* v2.1.16 : type de la mission (OPS, Ronde, Point fixe) choisi d'un toucher, placé devant le texte : « OPS – Marché de Noël » */
  const MTY = ['OPS', 'Ronde', 'Point fixe']; let mty = '';
  document.getElementById('svcEd')?.addEventListener('click', e=>{
    if (!e.target.closest('[data-se="add"]') || !mty) return;
    const t = document.getElementById('svcT'); if (!t || !document.getElementById('svcD')?.value) return;   /* heure manquante : l'appli la demande, rien n'est changé */
    const v = t.value.trim(); t.value = v ? `${mty} – ${v}` : mty; mty = '';
  }, true);
  if (typeof renderSvcEd === 'function') {
    const _e = renderSvcEd;
    renderSvcEd = function(){
      _e.apply(this, arguments);
      const add = document.querySelector('#svcEd .add'); if (!add) return;
      add.insertAdjacentHTML('beforebegin', `<div class="cfl"><span>${CF}</span><small>début · fin</small></div>
        <div class="cf"><input type="time" id="cfD" aria-label="Costa / Fairmont : heure de début"><input type="time" id="cfF" aria-label="Costa / Fairmont : heure de fin"><button type="button" id="cfAdd" aria-label="Ajouter la mission Costa / Fairmont">+</button></div>
        <div class="sect">Autre mission</div>
        <div class="mty" role="group" aria-label="Type de mission">${MTY.map(k=>`<button type="button" data-mty="${k}" class="${k === mty ? 'on' : ''}">${k}</button>`).join('')}</div>`);
      document.querySelectorAll('#svcEd [data-mty]').forEach(b=>b.onclick = ()=>{ mty = mty === b.dataset.mty ? '' : b.dataset.mty; document.querySelectorAll('#svcEd [data-mty]').forEach(x=>x.classList.toggle('on', x.dataset.mty === mty)); });
      document.getElementById('cfAdd').onclick = async ()=>{
        const d = document.getElementById('cfD').value, f = document.getElementById('cfF').value;
        if (!d || !f) return toast('Heure de début et heure de fin de la mission Costa / Fairmont');
        SVC.items.push({d, f, t:CF}); svcTouch(); await svcSave(); renderSvcEd(); toast(`${CF} ajoutée : ${hm(d)} – ${hm(f)}`);
      };
    };
  }
  load().then(()=>{ paint(); paintSec(); refresh(); }).catch(()=>{});
  setInterval(()=>{ if (!document.getElementById('lock')?.classList.contains('hidden')) refresh(); }, 10*60e3);
})();
} catch (e) { console.error('[CIF] service2.js', e); setTimeout(()=>{ throw e; }); }
