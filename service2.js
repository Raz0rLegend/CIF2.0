/* ===== service2.js ===== */
try {
/* CIF 2.0 — v2.1.8 : liaison avec SERVICE 2.0 (planning opérationnel).
   v2.1.14 : ouverte à tous (elle était réservée au mode développeur pendant l'essai) ; réglage dans le menu, rubrique « SERVICE 2.0 ».
   v2.1.14 : rubrique « Costa / Fairmont » toute prête dans les missions du jour.
   v2.1.16 : type de mission OPS / Ronde / Point fixe à choisir d'un toucher.
   Affiche la feuille de service du jour dans le carré « Service du jour » de l'écran du code.
   - Lecture seule : un simple téléchargement du planning publié (chiffré) sur GitHub ; rien de CIF n'est envoyé.
   - Le code maître n'est jamais gardé : seule une clé de déchiffrement non exportable est rangée sur ce téléphone.
   - Sans liaison réglée : rien ne s'affiche et rien n'est téléchargé. */
(()=>{
  /* v3.1.6 : les données de SERVICE 2.0 sont dans un dépôt GitHub PRIVÉ. Il faut le jeton d'accès, remis par un gradé
     en QR code (chiffré avec le code maître) ; il est gardé ici chiffré avec la clé de la liaison. */
  const API = 'https://api.github.com/repos/Raz0rLegend/SERVICE2.0-data/contents/';
  const TKPRE = 'S2T2:';
  async function gh(path, tk){
    const r = await fetch(API + path + '?ref=main', {cache:'no-store', headers:{Accept:'application/vnd.github.raw', Authorization:'Bearer ' + tk, 'X-GitHub-Api-Version':'2022-11-28'}});
    if (r.status === 401 || (r.status === 403 && r.headers.get('x-ratelimit-remaining') !== '0')) { const e = new Error('jeton d\'accès refusé : scanne le QR code d\'accès à jour (menu › SERVICE 2.0)'); e.code = 'NOTOKEN'; throw e; }
    return r;
  }
  async function tkOpen(L){   // jeton de la liaison, en clair en mémoire seulement
    L = L || LINK; if (!L?.tk || !L.key2) return '';
    try { return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:L.tk.iv}, L.key2, L.tk.ct)); } catch { return ''; }
  }
  async function tkSeal(tk, key2){ const iv = crypto.getRandomValues(new Uint8Array(12)); return {iv, ct: await crypto.subtle.encrypt({name:'AES-GCM', iv}, key2, new TextEncoder().encode(tk))}; }
  /* v3.7.2 : QR daté (S2T2), valable 5 minutes ; l'ancien format sans heure (S2T1) est refusé. Jeton et code maître inchangés. */
  const TKOLD = 'S2T1:', TKTTL = 5*60e3, TKSKEW = 2*60e3;
  async function tkFromQr(txt, key2){   // texte du QR → jeton (le QR ne s'ouvre qu'avec le bon code maître)
    txt = String(txt || '');
    if (txt.startsWith(TKOLD)) throw new Error('QR code d\'une ancienne version : le gradé doit mettre à jour SERVICE 2.0, puis l\'afficher à nouveau');
    if (!txt.startsWith(TKPRE)) throw new Error('Ce QR code n\'est pas l\'accès SERVICE 2.0');
    const all = b2u(txt.slice(TKPRE.length));
    let o;
    try { o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:all.slice(0,12)}, key2, all.slice(12)))); }
    catch { throw new Error('code maître incorrect'); }
    const age = Date.now() - (+o.at || 0);
    if (age > TKTTL) throw new Error('QR code expiré (valable 5 minutes) : demande qu\'on l\'affiche à nouveau');
    if (age < -TKSKEW) throw new Error('l\'heure du téléphone est fausse : règle l\'heure automatique, puis scanne à nouveau');
    return String(o.k || '');
  }
  async function tkToQr(){   // administrateur : QR d'accès daté, comme celui des gradés dans SERVICE 2.0
    const tk = await tkOpen(); if (!tk) throw new Error('ce téléphone n\'a pas d\'accès à partager');
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, LINK.key2, new TextEncoder().encode(JSON.stringify({k:tk, at:Date.now()}))));
    const all = new Uint8Array(12 + ct.length); all.set(iv); all.set(ct, 12);
    return TKPRE + u8b(all);
  }
  /* v3.7.4 : QR code d'accès de l'administrateur, affiché depuis le bouton rouge en bas du menu (comme dans SERVICE 2.0) */
  window.cifS2QrOk = () => !!(LINK?.adm && LINK.key2 && LINK.tk);
  window.cifS2ShowQr = async () => {
    try { await window.QRS.showText(await tkToQr(), 'QR code d\'accès', 'À scanner par l\'agent, devant toi (CIF › menu › SERVICE 2.0, ou SERVICE 2.0 › Accès aux données), après avoir saisi le code maître. Valable 5 minutes. Ne le photographie pas et ne l\'envoie pas.', 60); }
    catch (e) { toast(e.message); }
  };
  /* v3.7.3 : empreinte du code développeur de SERVICE 2.0 (seulement s'il a été changé : 12 caractères minimum, v ≥ 2) */
  const devFp = st => { const d = st?.cfg?.dev; return d && d.v >= 2 && d.s && d.h ? { s: String(d.s), h: String(d.h) } : null; };
  window.cifDevCheck = async code => {   // null : pas d'empreinte (pas de liaison, ou code pas encore changé dans SERVICE 2.0)
    const d = LINK?.dev; if (!d) return null;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(code)), 'PBKDF2', false, ['deriveBits']);
    const b = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', salt:new TextEncoder().encode(d.s), iterations:600000, hash:'SHA-256'}, base, 256));
    let x = ''; for (const c of b) x += String.fromCharCode(c); return btoa(x) === d.h;
  };
  /* v3.7.2 : administrateur = A29 (développeur) ou compte « admin » de SERVICE 2.0 */
  const isAdm = (st, id) => id === 'A29' || (st?.users || []).some(u => String(u.login || '').toUpperCase().replace(/[\s-]+/g,'') === id );   // v3.9.1 : tout gradé (compte SERVICE 2.0) a les outils d'administration, sauf le mode développeur
  /* v3.2.0 : CIF écrit directement dans la liste commune (dépôt privé) : ajout et retrait de personnes et de véhicules, photos
     réduites et chiffrées. Lecture du planning, modification de la seule liste de diffusion, réécriture avec contrôle de version
     (si SERVICE 2.0 a enregistré entre-temps, on relit et on recommence ; SERVICE fusionne de son côté). */
  const u8b = u => { let b = ''; for (let i = 0; i < u.length; i += 0x8000) b += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(b); };
  const comId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  async function ghReq(path, tk, opt = {}){
    const r = await fetch(API + path, Object.assign({}, opt, {cache:'no-store', headers:Object.assign({Accept:'application/vnd.github+json', Authorization:'Bearer ' + tk, 'X-GitHub-Api-Version':'2022-11-28'}, opt.headers || {})}));
    if (r.status === 401) { const e = new Error('jeton d\'accès refusé : scanne le QR code d\'accès à jour'); e.code = 'NOTOKEN'; throw e; }
    return r;
  }
  async function decDoc(doc){
    if (!doc?.enc) throw new Error('fichier non chiffré refusé');   // v3.9.18 : tout est écrit chiffré, un fichier en clair n'est pas authentique
    const key = keyFor(doc.v === 2 ? 2 : 1); if (!key) throw new Error('code maître à ressaisir (menu › SERVICE 2.0)');
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, key, b2u([].concat(doc.ct).join('')))));
  }
  async function encBytes(u8){ const iv = crypto.getRandomValues(new Uint8Array(12)); return {iv:u8b(iv), ct:u8b(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, LINK.key2, u8)))}; }
  const canWrite = () => !!(LINK?.key2 && LINK?.tk);
  window.cifComCanWrite = canWrite;
  /* v3.7.0 : ce que le téléphone garde des données communes : diffusions, campagnes qui le concernent et ses propres déclarations */
  function sharedFrom(st){
    const me = LINK.id, day = iso(new Date()), lim = addD(day, -10);
    const c = (Array.isArray(st.campaigns) ? st.campaigns : []).filter(x => (!x.agents || !x.agents.length || x.agents.includes(me)) && x.to >= lim)
      .map(x => ({id:x.id, title:x.title, from:x.from, to:x.to, places:x.places || [], infr:x.infr || [], closed:!!x.closed, by:x.by}));
    const r = (Array.isArray(st.campReports) ? st.campReports : []).filter(x => x.by === me || (x.with || []).includes(me)).filter(x => c.some(y => y.id === x.camp))
      .map(x => ({id:x.id, camp:x.camp, by:x.by, with:x.with || [], date:x.date, counts:x.counts || {}, status:x.status, note:x.note || ''}));
    /* v3.9.20 : PV de campagne pour le compte du mois (stats.js) : toutes les déclarations où figure l'agent, même ajouté par un collègue hors de sa campagne */
    const all = Array.isArray(st.campaigns) ? st.campaigns : [];
    const pv = {c: all.map(x => x.id), r: (Array.isArray(st.campReports) ? st.campReports : []).filter(x => x.date && (x.by === me || (x.with || []).includes(me)))
      .map(x => ({id:x.id, camp:x.camp, date:x.date, status:x.status, title:String(all.find(y => y.id === x.camp)?.title || '').slice(0, 60) || 'campagne', n:Object.values(x.counts || {}).reduce((a, n) => a + (+n || 0), 0)}))};
    return {p: Array.isArray(st.diffP) ? st.diffP : [], v: Array.isArray(st.diffV) ? st.diffV : [], o: Array.isArray(st.diffOld) ? st.diffOld : [], c, r, pv, ts: Date.now()};
  }
  /* v3.9.13 : recherches terminées (st.diffOld : la fiche + k 'p' ou 'v' + off {at, by, why : 'cess' cessation, 'fin' éphémère éteinte}).
     Rangées à part : une ancienne version de l'appli ne les voit pas. Ménage fait à chaque écriture, jamais pour lui seul. */
  const phsOf = d => [d.ph, ...(d.phs || [])].filter(Boolean);
  function sweepDiff(st){
    st.diffOld = Array.isArray(st.diffOld) ? st.diffOld : []; const now = new Date().toISOString();
    for (const [k, key] of [['p', 'diffP'], ['v', 'diffV']]) { const off = st[key].filter(d => !diffOn(d)); if (!off.length) continue;
      st[key] = st[key].filter(diffOn); for (const d of off) st.diffOld.push({...d, k, off:{at:now, by:'', why:'fin'}}); }
    const live = new Set(st.diffP.concat(st.diffV).map(d => d.id)), keep = st.diffOld.filter(d => !live.has(d.id) && cifOldKeep(d)), dead = st.diffOld.filter(d => !live.has(d.id) && !cifOldKeep(d)).flatMap(phsOf);
    st.diffOld = keep; if (!keep.length) delete st.diffOld; return dead;
  }
  const QUIET = ['Alerte codes', 'Clé de partage'];
  async function comEdit(fn, what){   // what : « Campagne » pour une déclaration de PV (v3.7.0), sinon diffusions
    if (!canWrite()) throw new Error('liaison SERVICE 2.0 à activer (menu › SERVICE 2.0)');
    const tk = await tkOpen(); if (!tk) throw new Error('jeton d\'accès illisible : rescanne le QR code d\'accès');
    for (let i = 0; i < 4; i++) {
      const r = await ghReq('planning.json?ref=main', tk); if (!r.ok) throw new Error('planning introuvable (HTTP ' + r.status + ')');
      const j = await r.json();
      const txt = j.content ? new TextDecoder().decode(b2u(j.content.replace(/\s/g, ''))) : await (await gh('planning.json', tk)).text();
      const st = await decDoc(JSON.parse(txt));
      st.diffP = Array.isArray(st.diffP) ? st.diffP : []; st.diffV = Array.isArray(st.diffV) ? st.diffV : [];
      const dead = sweepDiff(st);
      const known = new Set(st.diffP.concat(st.diffV).map(x => x.id)), nRep = (st.campReports || []).length;   // v3.8.0 : pour les notifications
      const msg = fn(st); if (!msg) return st;
      if (Array.isArray(st.log) && !QUIET.includes(what)) { st.log.push({at:new Date().toISOString(), by:LINK.id, action:what || 'Diffusion', detail:msg + ' (depuis CIF 2.0)'}); if (st.log.length > 2000) st.log.splice(0, st.log.length - 2000); }
      const e = await encBytes(new TextEncoder().encode(JSON.stringify(st)));
      const doc = {enc:'AES-GCM', v:2, iv:e.iv, ct:e.ct};
      const put = await ghReq('planning.json', tk, {method:'PUT', body:JSON.stringify({message:`${QUIET.includes(what) ? what : what === 'Campagne' ? 'Campagne : déclaration de PV' : 'Diffusions de recherche mises à jour'} — ${LINK.id} (CIF)`, content:u8b(new TextEncoder().encode(JSON.stringify(doc))), sha:j.sha, branch:'main'})});
      if (put.ok) { LINK.shared = sharedFrom(st); await save(); dead.forEach(comPhotoDel);
        try { const P = window.cifPush;
          if (st.diffP.concat(st.diffV).some(x => x.id && !known.has(x.id))) P?.ping((st.order?.A || []).concat(st.order?.B || []), 'diff');
          if ((st.campReports || []).length > nRep) { const g = (st.order?.A || []).includes(LINK.id) ? 'A' : 'B';
            P?.ping((st.users || []).filter(u => u.role === 'admin' || (st.order?.[g] || []).includes(String(u.login || '').toUpperCase())).map(u => String(u.login || '').toUpperCase()), 'camp'); }
        } catch {}
        return st; }
      if (put.status !== 409 && put.status !== 422) throw new Error('enregistrement refusé (HTTP ' + put.status + ')');
    }
    throw new Error('liste modifiée en même temps ailleurs : réessaie');
  }
  async function comPhotoPut(b64){
    const tk = await tkOpen(), id = comId(), e = await encBytes(b2u(b64));
    const r = await ghReq(`diff/${id}.json`, tk, {method:'PUT', body:JSON.stringify({message:`Diffusions : photo ajoutée — ${LINK.id} (CIF)`, content:u8b(new TextEncoder().encode(JSON.stringify({enc:'AES-GCM', bin:1, v:2, iv:e.iv, ct:e.ct}))), branch:'main'})});
    if (!r.ok) throw new Error('photo non envoyée (HTTP ' + r.status + ')');
    return id;
  }
  async function comPhotoDel(id){
    try { const tk = await tkOpen(), r = await ghReq(`diff/${id}.json?ref=main`, tk); if (!r.ok) return;
      await ghReq(`diff/${id}.json`, tk, {method:'DELETE', body:JSON.stringify({message:`Diffusions : photo retirée — ${LINK.id} (CIF)`, sha:(await r.json()).sha, branch:'main'})}); } catch {}
  }
  /* v3.3.5 : photos jointes à un dossier (stationnements abusifs) : octets JPEG chiffrés avec la clé du code maître,
     un fichier par photo dans le dépôt privé, supprimé quand le dossier est clôturé. Intitulés sans plaque ni nom. */
  const blobOk = p => /^abus\/[a-z0-9]{6,40}\.json$/.test(p || '');
  window.cifBlobPut = async (path, bytes, msg) => {
    if (!blobOk(path)) throw new Error('chemin refusé');
    const tk = await tkOpen(), e = await encBytes(bytes);
    const r = await ghReq(path, tk, {method:'PUT', body:JSON.stringify({message:msg || 'Photo ajoutée (CIF)', content:u8b(new TextEncoder().encode(JSON.stringify({enc:'AES-GCM', bin:1, v:2, iv:e.iv, ct:e.ct}))), branch:'main'})});
    if (!r.ok) throw new Error('photo non envoyée (HTTP ' + r.status + ')');
  };
  window.cifBlobGet = async path => {
    if (!LINK?.key || !blobOk(path)) return null;
    const t = await window.cifS2Get(path).catch(()=>null); if (!t) return null;
    const doc = JSON.parse(t), key = keyFor(doc.v === 2 ? 2 : 1); if (!key) return null;
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, key, b2u(doc.ct)));
  };
  window.cifBlobDel = async (path, msg) => {
    if (!blobOk(path)) return false;
    try { const tk = await tkOpen(), r = await ghReq(`${path}?ref=main`, tk); if (r.status === 404) return true; if (!r.ok) return false;
      const d = await ghReq(path, tk, {method:'DELETE', body:JSON.stringify({message:msg || 'Photo supprimée (CIF)', sha:(await r.json()).sha, branch:'main'})}); return d.ok; } catch { return false; }
  };
  /* v3.9.25 : modèles de liasse, chiffrés avec la clé du code maître dans le dépôt privé (liasses/modeles.json).
     cifLiaSha() → version en ligne, '' si absente ; cifLiaGet() → modèles ; cifLiaPut(o) → version enregistrée (développeur seulement). */
  const LIA = 'liasses/modeles.json';
  window.cifLiaSha = async () => { const tk = await tkOpen(); if (!tk) throw new Error('liaison SERVICE 2.0 à activer (menu › SERVICE 2.0)');
    const r = await ghReq('liasses?ref=main', tk); if (r.status === 404) return ''; if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).find(x => x.name === 'modeles.json')?.sha || ''; };
  window.cifLiaGet = async () => { const r = await gh(LIA, await tkOpen()); if (!r.ok) throw new Error('HTTP ' + r.status); return decDoc(await r.json()); };
  window.cifLiaPut = async o => { if (!canWrite() || LINK.id !== 'A29') throw new Error('réservé au développeur');
    const tk = await tkOpen(), sha = await window.cifLiaSha(), e = await encBytes(new TextEncoder().encode(JSON.stringify(o)));
    const r = await ghReq(LIA, tk, {method:'PUT', body:JSON.stringify({message:'Modèles de liasse mis à jour (CIF)', content:u8b(new TextEncoder().encode(JSON.stringify({enc:'AES-GCM', v:2, iv:e.iv, ct:e.ct}))), ...(sha ? {sha} : {}), branch:'main'})});
    if (!r.ok) throw new Error('HTTP ' + r.status); return (await r.json()).content?.sha || ''; };
  const nk = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  /* v3.3.0 : fichiers chiffrés à part dans le dépôt privé (ex. stationnements abusifs), même clé que le planning (code maître).
     cifRepoRead(path) → contenu, ou null s'il n'existe pas ; cifRepoEdit(path, fn, msg) → lecture, fn(contenu) modifie, réécriture
     avec contrôle de version (si un collègue a écrit entre-temps : on relit et on recommence). */
  window.cifRepoRead = async path => {
    if (!canWrite()) throw new Error('accès aux données à activer (menu › SERVICE 2.0)');
    const tk = await tkOpen(), r = await ghReq(path + '?ref=main', tk);
    if (r.status === 404) return null; if (!r.ok) throw new Error('HTTP ' + r.status);
    const j = await r.json(); return decDoc(JSON.parse(new TextDecoder().decode(b2u(j.content.replace(/\s/g, '')))));
  };
  window.cifRepoEdit = async (path, fn, msg) => {
    if (!canWrite()) throw new Error('accès aux données à activer (menu › SERVICE 2.0)');
    const tk = await tkOpen();
    for (let i = 0; i < 4; i++) {
      const r = await ghReq(path + '?ref=main', tk); let sha, data;
      if (r.status === 404) data = null; else if (!r.ok) throw new Error('HTTP ' + r.status);
      else { const j = await r.json(); sha = j.sha; data = await decDoc(JSON.parse(new TextDecoder().decode(b2u(j.content.replace(/\s/g, ''))))); }
      const out = fn(data); if (!out) return data;
      const e = await encBytes(new TextEncoder().encode(JSON.stringify(out)));
      const put = await ghReq(path, tk, {method:'PUT', body:JSON.stringify(Object.assign({message:`${String(msg || path).split(':')[0].trim()} — ${LINK.id} (CIF)`, content:u8b(new TextEncoder().encode(JSON.stringify({enc:'AES-GCM', v:2, iv:e.iv, ct:e.ct}))), branch:'main'}, sha ? {sha} : {}))});
      if (put.ok) return out;
      if (put.status !== 409 && put.status !== 422) throw new Error('enregistrement refusé (HTTP ' + put.status + ')');
    }
    throw new Error('modifié en même temps ailleurs : réessaie');
  };
  window.cifS2Me = () => LINK?.id || '';
  window.cifPushCfg = () => LINK?.key2 ? LINK.push || null : null;
  /* v3.9.3 : destinataires de l'envoi au chef de poste selon l'heure : 5 h-13 h CPM + ACPM, 13 h-20 h CPAM + ACPAM, sinon personne (gradés de nuit) */
  window.cifCP = () => { const n = new Date(), h = n.getHours(), dt = `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
    const half = h >= 5 && h < 13 ? 'M' : h >= 13 && h < 20 ? 'A' : ''; if (!half) return { to: [], why: 'nuit' };
    const to = (LINK?.names?.cp?.[dt]?.[half] || []).slice(0, 2); return { to, why: to.length ? '' : 'aucune', label: half === 'M' ? 'CPM et ACPM' : 'CPAM et ACPAM' }; };
  window.cifAllAgents = () => (LINK?.agents?.A || []).concat(LINK?.agents?.B || []);

  /* personne : { nom, prenom, dn, motif } ; photo : JPEG 240 × 300 en base64, ou rien. Renvoie { id, ph, added } */
  /* v3.6.0 : plusieurs photos (ph = la 1re, phs = les suivantes) ; personne inconnue (sans nom) : un intitulé (motif) suffit,
     jamais fusionnée avec une autre. Renvoie { id, ph, ids : identifiants des photos gardées (dans l'ordre envoyé), added, dup } */
  const lbl = x => [x.nom, x.prenom].filter(Boolean).join(' ') || 'personne inconnue';
  window.cifComAddP = async (x, photos, iaFlags) => {   /* v3.6.3 : iaFlags[i] : photo i retravaillée par IA → liste ia */
    const B = (Array.isArray(photos) ? photos : [photos]).filter(Boolean), ids = [];
    try { for (const b of B) ids.push(await comPhotoPut(b)); } catch (e) { ids.forEach(comPhotoDel); throw e; }
    let out = null;
    try {
      await comEdit(st => {
        const d = x.nom && x.prenom ? st.diffP.find(y => y.nom && nk(y.nom) === nk(x.nom) && nk(y.prenom) === nk(x.prenom)) : null;
        if (d) {
          const plus = d.end && !x.end; if (plus) d.end = '';   // éphémère redemandée en permanente
          if (!ids.length) { out = {id:d.id, ph:'', ids:[], added:false, dup:!plus}; if (plus) { d.mod = LINK.id; d.modAt = new Date().toISOString(); } return plus ? `${lbl(d)} : permanente` : ''; }
          const all = [d.ph, ...(d.phs || []), ...ids].filter(Boolean); d.ph = all[0]; d.phs = all.slice(1); if (x.motif && !d.motif) d.motif = x.motif;
          const nia = ids.filter((p, i) => iaFlags && iaFlags[i]); if (nia.length) d.ia = [...(d.ia || []), ...nia];
          d.mod = LINK.id; d.modAt = new Date().toISOString(); out = {id:d.id, ph:ids[0], ids, added:false}; return `photo ajoutée à ${lbl(d)}`;
        }
        const id = comId(), ia = ids.filter((p, i) => iaFlags && iaFlags[i]); st.diffP.push({id, nom:x.nom || '', prenom:x.prenom || '', dn:x.dn || '', le:x.le || '', motif:x.motif || '', ...(x.end ? {end:x.end} : {}), ...(x.sig ? {sig:String(x.sig).slice(0, 600)} : {}), ph:ids[0] || '', phs:ids.slice(1), ...(ia.length ? {ia} : {}), by:LINK.id, at:new Date().toISOString(), from:'CIF'});
        out = {id, ph:ids[0] || '', ids, added:true}; return `${lbl(x)} ajouté(e)`;
      });
    } catch (e) { ids.forEach(comPhotoDel); throw e; }
    if (out && !out.ids.length) ids.forEach(comPhotoDel);
    return out;
  };
  /* v3.6.0 : modifier une fiche de la liste commune : identité, intitulé, photos ajoutées (base64) ou retirées (identifiants communs) */
  window.cifComUpdP = async (id, x, addB64, delIds, iaKeep, iaAdd) => {   /* v3.6.3 : iaKeep : photos déjà en ligne marquées IA ; iaAdd[i] : photo ajoutée i marquée IA */
    const ids = [];
    try { for (const b of addB64 || []) ids.push(await comPhotoPut(b)); } catch (e) { ids.forEach(comPhotoDel); throw e; }
    let gone = [];
    try {
      await comEdit(st => {
        const d = st.diffP.find(y => y.id === id); if (!d) throw new Error('fiche retirée entre-temps');
        const del = new Set(delIds || []), all = [d.ph, ...(d.phs || [])].filter(Boolean);
        gone = all.filter(p => del.has(p)); const keep = all.filter(p => !del.has(p)).concat(ids);
        const ia = keep.filter(p => (iaKeep || []).includes(p) || ids.some((q, i) => q === p && iaAdd && iaAdd[i]));
        Object.assign(d, {nom:x.nom || '', prenom:x.prenom || '', dn:x.dn || '', motif:x.motif || '', end:x.end || '', ...(x.le !== undefined ? {le:x.le} : {}), ph:keep[0] || '', phs:keep.slice(1), ia, mod:LINK.id, modAt:new Date().toISOString()});
        return `${lbl(d)} modifié(e)`;
      });
    } catch (e) { ids.forEach(comPhotoDel); throw e; }
    gone.forEach(comPhotoDel);
    return {ids};
  };
  /* v3.9.9 : clé de partage des fiches par QR (share.js). Tirée au hasard par le premier téléphone relié qui en a besoin, gardée dans
     le planning chiffré (st.fk) ; sur le téléphone, rangée avec les noms, chiffrée avec la clé des fiches. */
  const okFk = x => !!x && typeof x.k === 'string' && /^[A-Za-z0-9+/]{43}=$/.test(x.k);
  let fkP = null;
  window.cifFicheKey = async again => {
    const E = m => Object.assign(new Error(m), {say:true});
    if (!KEY || !LINK?.key2 || !LINK?.tk) throw E('Partage par QR : relie d\'abord CIF à SERVICE 2.0 (menu › SERVICE 2.0)');
    let k = !again && LINK.names?.fk;
    if (!k) {
      fkP ||= (async () => { let v = '';
        const st = await comEdit(s => { if (okFk(s.fk)) return ''; s.fk = {k:u8b(crypto.getRandomValues(new Uint8Array(32))), at:new Date().toISOString(), by:LINK.id}; return 'x'; }, 'Clé de partage');
        v = st.fk.k; if (LINK && KEY) { (LINK.names ||= {ts:Date.now()}).fk = v; await save(); } return v; })().finally(() => { fkP = null; });
      try { k = await fkP; } catch { throw E('Partage par QR : connexion nécessaire une première fois'); }
    }
    return crypto.subtle.importKey('raw', b2u(k), {name:'AES-GCM'}, false, ['encrypt', 'decrypt']);
  };
  /* v3.9.7 : 6 codes faux ou plus avant le bon code → fiche pour l'administrateur dans SERVICE 2.0 (onglet Gestion), une fois l'appli rouverte */
  let telling = false;
  window.cifCodeAlert = async () => {
    if (telling || !KEY || !canWrite()) return; telling = true;
    try {
      const a = await dbGet('meta', 'codeAlert'); if (!a) return;
      const id = 'k' + comId(), iso = t => new Date(t).toISOString();
      await comEdit(st => { st.secu = (Array.isArray(st.secu) ? st.secu : []).concat(Object.assign({id, app:'cif', by:LINK.id, n:a.n, at:iso(a.at)}, a.wiped ? {wiped:true} : {ok:iso(a.ok)})).slice(-60); return 'x'; }, 'Alerte codes');
      await dbDel('meta', 'codeAlert'); window.cifPush?.admin('codecf'); toast(`${a.n} codes faux : l'administrateur en est informé`);
    } catch (e) { /* pas de réseau : nouvel essai à la prochaine ouverture ou au retour du réseau */ } finally { telling = false; }
  };
  window.addEventListener('online', () => setTimeout(() => window.cifCodeAlert(), 3000));
  window.cifComAddV = async x => {
    let out = null;
    await comEdit(st => {
      if (st.diffV.some(y => nk(y.plaque) === nk(x.plaque))) { out = {dup:true}; return ''; }
      const id = comId(); st.diffV.push({id, type:x.type === '2RM' ? '2RM' : 'VL', plaque:x.plaque, pays:x.pays || 'F', desc:x.desc || '', motif:x.motif || 'Vol', le:x.le || '', ...(x.end ? {end:x.end} : {}), by:LINK.id, at:new Date().toISOString(), from:'CIF'});
      out = {id, added:true}; return `${x.plaque} ajouté`;
    });
    return out;
  };
  /* v3.9.14 : date écrite à la fin du motif (« Vol - 20/12 ») → date de diffusion ; ids : fiches montrées et acceptées à l'écran */
  window.cifComFixLe = async ids => { let n = 0;
    await comEdit(st => { n = 0; const at = new Date().toISOString();
      for (const d of st.diffP.concat(st.diffV)) { const r = ids.includes(d.id) && window.cifMotDate(d.motif); if (r) { Object.assign(d, {motif:r.motif, le:r.le, mod:LINK.id, modAt:at}); n++; } }
      return n ? `${n} date${n > 1 ? 's' : ''} de diffusion reprise${n > 1 ? 's' : ''} du motif` : ''; });
    return n; };
  /* v3.9.14 : modifier un véhicule de la liste commune ; la plaque ne peut pas devenir celle d'un autre véhicule déjà diffusé */
  window.cifComUpdV = (id, x) => comEdit(st => {
    const d = st.diffV.find(y => y.id === id); if (!d) throw new Error('fiche retirée entre-temps');
    if (st.diffV.some(y => y !== d && nk(y.plaque) === nk(x.plaque))) throw new Error('cette plaque est déjà dans la liste commune');
    Object.assign(d, {type:x.type === '2RM' ? '2RM' : 'VL', plaque:x.plaque, pays:x.pays || 'F', desc:x.desc || '', motif:x.motif || 'Vol', le:x.le || '', end:x.end || '', mod:LINK.id, modAt:new Date().toISOString()});
    return `${d.plaque} modifié`;
  });
  /* v3.9.13 : cessation (la fiche passe dans les recherches terminées), remise en recherche, effacement d'une recherche terminée */
  window.cifComCess = async (kind, id) => { let n = 0;
    await comEdit(st => { const key = kind === 'v' ? 'diffV' : 'diffP', d = st[key].find(y => y.id === id); if (!d) return '';
      st[key] = st[key].filter(y => y !== d); (st.diffOld ||= []).push({...d, k:kind, off:{at:new Date().toISOString(), by:LINK.id, why:'cess'}}); n = 1; return `cessation : ${kind === 'v' ? d.plaque : lbl(d)}`; });
    return !!n; };
  const oldPop = (st, id) => { const d = (st.diffOld || []).find(y => y.id === id); if (d) { st.diffOld = st.diffOld.filter(y => y !== d); if (!st.diffOld.length) delete st.diffOld; } return d; };
  window.cifComBack = id => comEdit(st => { const d = oldPop(st, id); if (!d) throw new Error('fiche retirée entre-temps');
    const {k, off, ...x} = d, L = k === 'v' ? st.diffV : st.diffP;
    if (L.some(y => k === 'v' ? nk(y.plaque) === nk(x.plaque) : x.nom && x.prenom && nk(y.nom) === nk(x.nom) && nk(y.prenom) === nk(x.prenom))) throw new Error('déjà de nouveau en recherche');
    if (x.end) x.end = dayISO(); L.push({...x, mod:LINK.id, modAt:new Date().toISOString()}); return `${k === 'v' ? x.plaque : lbl(x)} : de nouveau en recherche`; });
  window.cifComOldDel = async id => { let ph = []; await comEdit(st => { const d = oldPop(st, id); if (!d) return ''; ph = phsOf(d); return 'recherche terminée effacée'; }); ph.forEach(comPhotoDel); };
  /* retrait pour tout le monde (personne 'p' ou véhicule 'v', identifiant de la liste commune) */
  window.cifComDel = async (kind, id) => {
    let ph = [];
    await comEdit(st => {
      const L = kind === 'v' ? st.diffV : st.diffP, d = L.find(y => y.id === id); if (!d) return '';
      ph = [d.ph, ...(d.phs || [])].filter(Boolean); if (kind === 'v') st.diffV = L.filter(y => y !== d); else st.diffP = L.filter(y => y !== d);
      return `${kind === 'v' ? d.plaque : lbl(d)} retiré${kind === 'v' ? '' : '(e)'}`;
    });
    ph.forEach(comPhotoDel);
  };
  window.cifS2Get = async path => { const tk = await tkOpen(); if (!tk) return null; const r = await gh(path, tk); return r.ok ? r.text() : null; };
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
  /* v3.9.13 : horaires d'un jour travaillé {s, e}, ou null (repos, absence, code sans horaire connu) */
  function dayHours(st, id, date){
    const W = monday(date), c = st.weeks?.[W]?.cells?.[id]?.[Math.round((P(date) - P(W)) / 864e5)]; if (!c || ABS[c]) return null;
    const f = st.settings?.fixed?.[id]; if (f && c === (f.code || 'CS')) return f.end ? {s:f.start, e:f.end} : null;
    if (VAC[c]) return {s:VAC[c].s, e:VAC[c].e};
    const u = (st.urgents || []).find(x=>x.code === c) || (st.extraVacs || []).find(x=>x.id === c); if (u) return u.end ? {s:u.start, e:u.end} : null;
    return /^DISPO2?$/.test(c) ? (shiftOf(st, id, W) === 'M' ? {s:'05:00', e:'13:00'} : {s:'13:00', e:'20:00'}) : null;
  }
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
      out.push({ s: h?.s || '99:99', e: h?.e || '', c, lbl: lbl || c, who: `[${id}]`, id });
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
  async function sheetImage(sh, names){
    const key = JSON.stringify([sh, names || null]); if (key === sheetKey && sheetUrl) return sheetUrl;
    const W = 1600, LH = 30, top = 70, cv = document.createElement('canvas');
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
      g.fillStyle = l.miss ? '#c62828' : '#111'; g.font = 'bold 21px Arial, Helvetica, sans-serif'; g.fillText(names && l.id && names[l.id] ? `[${l.id} - ${names[l.id]}]` : l.who, 900, yy + 22); g.font = '21px Arial, Helvetica, sans-serif';
    });
    const blob = await new Promise(res => cv.toBlob(res, 'image/png'));
    if (sheetUrl) URL.revokeObjectURL(sheetUrl);
    sheetUrl = URL.createObjectURL(blob); sheetKey = key; return sheetUrl;
  }

  /* ----- clé : dérivée du code maître comme dans SERVICE 2.0 (PBKDF2, 150 000 itérations), non exportable ----- */
  /* v3.1.5 : SERVICE 2.0 (v2.1.9) chiffre maintenant avec une clé plus lente à attaquer (v2 : 600 000 itérations).
     CIF garde les deux clés : v1 pour les anciens fichiers (répertoire des infractions, anciennes photos), v2 pour le reste.
     Une liaison faite avant demande une seule fois le code maître pour fabriquer la clé v2. */
  const KDF = {1:{salt:'SERVICE2.0|planning|v1', it:150000}, 2:{salt:'SERVICE2.0|planning|v2', it:600000}};
  const keyFor = v => v === 2 ? LINK?.key2 : LINK?.key;
  async function derive(code, v = 1){
    const enc = new TextEncoder(), base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', salt:enc.encode(KDF[v].salt), iterations:KDF[v].it, hash:'SHA-256'}, base, {name:'AES-GCM', length:256}, false, ['encrypt', 'decrypt']);   /* v3.1.0 : chiffrer aussi, pour partager une fiche diffusion d'appli à appli */
  }
  const b2u = b => Uint8Array.from(atob(b), c=>c.charCodeAt(0));
  async function fetchPlanning(keys, tk){
    tk = tk || await tkOpen();
    if (!tk) { const e = new Error('accès aux données à activer : scanne le QR code d\'accès (menu › SERVICE 2.0)'); e.code = 'NOTOKEN'; throw e; }
    const r = await gh('planning.json', tk);
    if (!r.ok) throw new Error('planning introuvable (HTTP ' + r.status + ')');
    const doc = await r.json();
    if (!doc?.enc) throw new Error('fichier non chiffré refusé');   // v3.9.18 : tout est écrit chiffré, un fichier en clair n'est pas authentique
    const key = keys[doc.v === 2 ? 2 : 1];
    if (!key) throw new Error('sécurité renforcée : ressaisis le code maître (menu › SERVICE 2.0)');
    try { const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, key, b2u([].concat(doc.ct).join(''))); return JSON.parse(new TextDecoder().decode(pt)); }
    catch { throw new Error('code maître incorrect'); }
  }
  const bothKeys = async code => ({1: await derive(code, 1), 2: await derive(code, 2)});
  /* v3.2.2 : la liste commune des diffusions et les noms des fonctionnaires ne sont gardés sur le téléphone que chiffrés avec la
     clé des fiches (code de l'appli). Appli verrouillée : ils ne restent qu'en mémoire, et sont rangés chiffrés au déverrouillage. */
  async function load(){ LINK = await dbGet('meta', META).catch(()=>null) || null; }
  async function save(){
    if (!LINK) { await dbDel('meta', META).catch(()=>{}); return; }
    const o = Object.assign({}, LINK); delete o.shared; delete o.names;
    if (typeof KEY !== 'undefined' && KEY && (LINK.shared || LINK.names)) { try { o.sec = await encJSON(KEY, { shared: LINK.shared || null, names: LINK.names || null }); LINK.sec = o.sec; } catch {} }
    await dbPut('meta', o, META).catch(()=>{});
  }
  window.cifLinkSave = save;   // v3.9.28 : après un changement de code
  async function unseal(){   // au déverrouillage : relecture de la partie chiffrée, et chiffrement de ce qui serait encore en clair
    if (!LINK || typeof KEY === 'undefined' || !KEY) return;
    if (LINK.sec) { try { const d = await decJSON(KEY, LINK.sec);
      if (d.shared && (!LINK.shared || (d.shared.ts || 0) > (LINK.shared.ts || 0))) LINK.shared = d.shared;
      if (d.names && (!LINK.names || (d.names.ts || 0) > (LINK.names.ts || 0))) LINK.names = d.names; } catch {} }
    await save(); try { window.cifDiffChanged?.(); } catch {}
  }
  { const _oa = openApp; openApp = async function(...a){ const r = await _oa.apply(this, a); try { await unseal(); } catch {} return r; }; }
  { const _lk = lock; lock = function(...a){ if (LINK) { delete LINK.shared; delete LINK.names; } return _lk.apply(this, a); }; }
  window.cifSections = () => (LINK?.key && LINK?.names?.secs) || null;
  window.cifS2Names = () => (LINK?.names?.map) || {};

  async function refresh(force){
    if (!LINK?.key || busy) return;
    const today = iso(new Date());
    if (!force && LINK.last?.date === today && LINK.last?.sheet?.date === sheetDate() && Date.now() - (LINK.last.ts || 0) < 30*60e3) return;
    busy = true;
    try {
      const st = await fetchPlanning({1: LINK.key, 2: LINK.key2});
      /* v3.1.0 : diffusions de recherche communes (saisies dans SERVICE 2.0), gardées sur le téléphone pour les alertes hors réseau */
      LINK.shared = sharedFrom(st);
      try { window.cifDiffChanged?.(); } catch {}
      try { window.cifCampChanged?.(); } catch {}
      if (!(st.order?.A || []).concat(st.order?.B || []).includes(LINK.id)) throw new Error(`indicatif ${LINK.id} absent du planning`);
      const sd = sheetDate(), lines = sheetLines(st, sd);
      // semaines publiées où figure l'indicatif : pour dire précisément ce qui manque
      const pub = Object.keys(st.weeks || {}).filter(W => st.weeks[W]?.cells?.[LINK.id]).sort(), cur = monday(today);
      const wks = { cur, n: pub.length, prev: pub.filter(W => W < cur).pop() || '', next: pub.find(W => W > cur) || '' };
      /* v3.2.2 : noms des fonctionnaires gardés à part, chiffrés avec la clé des fiches (jamais sur l'écran du code) */
      const nm = {}; (lines || []).forEach(l => { const n = l.id && st.info?.[l.id]?.nom; if (n) nm[l.id] = n; });
      /* v3.9.3 : adresses du chef de poste et de son adjoint, aujourd'hui et demain (matin CPM + ACPM, après-midi CPAM + ACPAM).
         Saisies par un gradé dans SERVICE 2.0 ; gardées ici avec les noms, chiffrées avec la clé des fiches. */
      const cp = {}; for (const dt of [today, addD(today, 1)]) { try { const W = monday(dt), wk = st.weeks?.[W], d = Math.round((P(dt) - P(W)) / 864e5);
        const mails = codes => Object.keys(wk?.cells || {}).filter(id => codes.includes(wk.cells[id][d])).map(id => String(st.info?.[id]?.mail || '').trim()).filter(m => /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(m));
        cp[dt] = { M: mails(['CPM', 'ACPM']), A: mails(['CPAM', 'ACPAM']) }; } catch {} }
      /* v3.9.5 : sections spécialisées et état-major (SERVICE 2.0 › Réglages), même rangement chiffré que les noms */
      const okM = a => (Array.isArray(a) ? a : []).map(String).filter(m => /^[^\s@<>,;"?&]+@[^\s@<>,;"?&]+\.[a-z]{2,}$/i.test(m)).slice(0, 10), sc = st.cfg?.sections || {};
      const secs = { list: ['Mineurs', 'GLCO', 'DPA', 'DRI'].map((d, i) => ({ nom: String(sc.list?.[i]?.nom || d), mail: okM(sc.list?.[i]?.mail) })), cc: okM(sc.cc), txt: String(sc.txt || '') };
      LINK.names = { map: nm, cp, secs, fk: okFk(st.fk) ? st.fk.k : '', ts: Date.now() };
      let mates = []; try { const W = monday(today), wk = st.weeks?.[W], d = Math.round((P(today) - P(W)) / 864e5), mine = wk?.cells?.[LINK.id]?.[d];
        if (mine && !ABS[mine]) mates = Object.keys(wk.cells).filter(id => id !== LINK.id && wk.cells[id][d] === mine); } catch {}
      LINK.mates = { date: today, ids: mates };
      LINK.garde = gardeFrom(st, today);
      LINK.sect = sectFrom(st, today);   // v3.7.6 : secteur et équipiers d'hier, aujourd'hui et demain (missions partagées)
      LINK.adm = isAdm(st, LINK.id); LINK.dev = devFp(st);
      { const pc = st.cfg?.push; LINK.push = pc && pc.url && pc.vapid && pc.key ? {url:String(pc.url), vapid:String(pc.vapid), key:String(pc.key)} : null; }   // v3.8.0 : relais de notifications
      LINK.agents = { A: (st.order?.A || []).slice(), B: (st.order?.B || []).slice() };   // v3.7.1 : indicatifs seuls, pour « Ajouter un collègue »
      LINK.last = { date: today, ts: Date.now(), today: dayText(st, LINK.id, today), tomorrow: dayText(st, LINK.id, addD(today, 1)), err: '', sheet: lines ? { date: sd, lines } : null, wks };
    } catch (e) { LINK.last = Object.assign({}, LINK.last, { err: e.message, ts: Date.now() }); }
    busy = false; await save(); if (KEY && LINK?.names && !LINK.names.fk) window.cifFicheKey().catch(()=>{}); paint(); paintSec(); try { if (KEY) window.cifReadyPaint?.(); } catch {}
  }

  /* v3.2.2 : « Feuille du jour » (menu › Outils), avec les noms, seulement appli déverrouillée */
  window.cifS2Sheet = async () => {
    if (!LINK?.key) return toast('Relie d\'abord CIF à SERVICE 2.0 (menu › SERVICE 2.0)');
    if (!LINK.last?.sheet?.lines?.length) { await refresh(true); }
    const sh = LINK.last?.sheet; if (!sh?.lines?.length) return toast(LINK.last?.err ? LINK.last.err : 'Feuille du jour pas encore publiée');
    $('#viewer img').src = await sheetImage(sh, LINK.names?.map || {}); $('#viewer').classList.remove('hidden');
  };
  { const h = [...document.querySelectorAll('#settings h3')].find(x=>x.textContent==='Outils');
    h?.insertAdjacentHTML('afterend', '<button class="btn sec" id="t_s2sheet" style="margin-bottom:8px">Feuille du jour (SERVICE 2.0)</button>');
    document.getElementById('t_s2sheet')?.addEventListener('click', ()=>{ document.getElementById('settings').classList.add('hidden'); window.cifS2Sheet(); }); }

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
    const why = L.err ? '' + L.err : 'pas encore publiée';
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
  /* v3.1.0 : diffusions communes + chiffrement des fiches partagées d'appli à appli (clé du code maître) */
  window.cifShared = () => { if (!LINK?.key || !LINK.shared) return { p: [], v: [], o: [], ts: 0 };
    const S = LINK.shared, P = S.p || [], V = S.v || [], fin = (d, k) => ({...d, k, off:{at:d.end + 'T23:59:59', by:'', why:'fin'}});   // l'échéance est relue à chaque fois : elle vaut aussi hors réseau
    return {...S, p:P.filter(diffOn), v:V.filter(diffOn), o:(S.o || []).concat(P.filter(d => !diffOn(d)).map(d => fin(d, 'p')), V.filter(d => !diffOn(d)).map(d => fin(d, 'v')))}; };
  window.cifS2Refresh = () => refresh(true);
  /* ----- v3.7.6 : missions du jour partagées avec les collègues du même secteur -----
     Secteur : une PS (ou toute autre vacation) avec ceux qui ont le même code ce jour-là ; WURT, MV, SBM, SR et JE par
     demi-journée (WURT1-2 / WURT3-4-5, MV1-2-3 / MV11-12-13…). Les missions vont dans missions.json (dépôt privé), chiffrées
     avec le code maître, rangées par jour et par secteur ; on ne garde qu'hier, aujourd'hui et demain. */
  const SECT_A = {WURT:[3,4,5], MV:[11,12,13], SBM:[11,12,13], SR:[3,4,5], JE:[3,4,5]};
  function sectKey(code){
    code = String(code || '').toUpperCase(); if (code === 'JE1WE') code = 'JE1';
    const m = /^([A-Z]+)(\d+)$/.exec(code);
    return m && SECT_A[m[1]] ? m[1] + '-' + (SECT_A[m[1]].includes(+m[2]) ? 'A' : 'M') : code;
  }
  function sectFrom(st, today){
    const out = {};
    for (const dt of [addD(today, -1), today, addD(today, 1)]) {
      const W = monday(dt), wk = st.weeks?.[W], d = Math.round((P(dt) - P(W)) / 864e5), mine = wk?.cells?.[LINK.id]?.[d];
      if (!mine || ABS[mine]) continue;
      const k = sectKey(mine);
      out[dt] = { code: mine, key: k, h: dayHours(st, LINK.id, dt), mates: Object.keys(wk.cells).filter(id => id !== LINK.id && wk.cells[id][d] && !ABS[wk.cells[id][d]] && sectKey(wk.cells[id][d]) === k) };
    }
    return out;
  }
  /* v3.9.13 : salle de garde (CPM, ACPM, CPAM, ACPAM) : qui est sur chaque secteur aujourd'hui et demain (indicatifs seulement) */
  const GARDE = ['CPM', 'ACPM', 'CPAM', 'ACPAM'];
  function gardeFrom(st, today){
    const out = {};
    for (const dt of [today, addD(today, 1)]) { const W = monday(dt), wk = st.weeks?.[W], d = Math.round((P(dt) - P(W)) / 864e5);
      if (!GARDE.includes(wk?.cells?.[LINK.id]?.[d])) continue;
      const m = out[dt] = {}; for (const id of Object.keys(wk.cells)) { const c = wk.cells[id][d]; if (c && !ABS[c]) (m[sectKey(c)] ||= []).push(id); } }
    return out;
  }
  /* secteurs à qui adresser une mission : [nom, clé du matin, clé de l'après-midi] */
  const TGT = [['Ronde Württemberg', 'WURT-M', 'WURT-A'], ['SBM', 'SBM-M', 'SBM-A'], ['MV', 'MV-M', 'MV-A'], ['SR', 'SR-M', 'SR-A'], ['JE', 'JE-M', 'JE-A'], ['PS1 / PS11', 'PS1', 'PS11'], ['PS2 / PS12', 'PS2', 'PS12'], ['PS3 / PS13', 'PS3', 'PS13'], ['PS4 / PS14', 'PS4', 'PS14']];
  const keyEnd = {}; Object.entries(VAC).forEach(([c, h]) => { const k = sectKey(c); if (!keyEnd[k] || h.e > keyEnd[k]) keyEnd[k] = h.e; });
  let misTag = '', misCache = null;
  async function misRead(tk, fresh){   // {doc, sha} ; doc = {days:{date:{secteur:[missions]}}}
    const h = {Accept:'application/vnd.github+json', Authorization:'Bearer ' + tk, 'X-GitHub-Api-Version':'2022-11-28'};
    if (!fresh && misTag && misCache) h['If-None-Match'] = misTag;
    const r = await fetch(API + 'missions.json?ref=main', {cache:'no-store', headers:h});
    if (r.status === 304) return misCache;
    if (r.status === 404) return (misCache = {doc:{days:{}}, sha:null});
    if (!r.ok) throw new Error('missions (HTTP ' + r.status + ')');
    const j = await r.json(); misTag = r.headers.get('etag') || '';
    let doc = {days:{}};
    try { doc = await decDoc(JSON.parse(new TextDecoder().decode(b2u(j.content.replace(/\s/g, ''))))); if (!doc || typeof doc.days !== 'object') doc = {days:{}}; } catch {}   // code maître changé : on repart de zéro (missions éphémères)
    return (misCache = {doc, sha:j.sha});
  }
  window.cifMis = {
    key: dt => LINK?.key2 && LINK.tk && LINK.sect?.[dt] ? LINK.sect[dt].key : null,
    me: () => LINK?.id || '',
    mates: dt => LINK?.sect?.[dt]?.mates || [],
    hours: dt => LINK?.sect?.[dt]?.h || null,
    /* v3.9.13 : missions adressées à un secteur par la salle de garde */
    garde: dt => !!(LINK?.key2 && LINK.tk && LINK.garde?.[dt]),
    targets: () => TGT.map(x => x[0]),
    tkey: (name, aft) => TGT.find(x => x[0] === name)?.[aft ? 2 : 1] || '',
    who: (dt, key) => (LINK?.garde?.[dt] || {})[key] || [],
    pmOf: key => TGT.find(x => x[1] === key)?.[2] || '',          // secteur de l'après-midi qui prend la suite d'un secteur du matin
    amOf: key => TGT.find(x => x[2] === key)?.[1] || '',
    end: key => keyEnd[key] || '13:00',
    async pull(){   // missions partagées des secteurs où je suis : [{date, key, items}]
      if (!canWrite() || !LINK.sect) return null;
      const tk = await tkOpen(); if (!tk) return null;
      const {doc} = await misRead(tk);
      const at = (dt, k) => (doc.days[dt] || {})[k] || [], am = k => TGT.find(x => x[2] === k)?.[1];
      const out = Object.entries(LINK.sect).map(([dt, x]) => ({date: dt, key: x.key, items: at(dt, x.key), prev: am(x.key) ? at(dt, am(x.key)).filter(i => i.gd) : []}));
      for (const dt of Object.keys(LINK.garde || {})) for (const t of TGT) for (const k of [t[1], t[2]]) { const L = at(dt, k).filter(i => i.gd); if (L.length) out.push({date: dt, key: k, items: L, prev: []}); }   // salle de garde : tout ce qu'elle a envoyé
      return out;
    },
    async push(list){   // [{date, key, item}] : chaque mission remplace la version plus ancienne du même id
      if (!canWrite() || !list.length) return false;
      const tk = await tkOpen(); if (!tk) return false;
      const keep = new Set(LINK.sect ? Object.keys(LINK.sect) : []), today = iso(new Date());
      [addD(today, -1), today, addD(today, 1)].forEach(x => keep.add(x));
      for (let i = 0; i < 4; i++) {
        const {doc, sha} = await misRead(tk, true);
        for (const {date, key, item} of list) {
          const day = doc.days[date] = doc.days[date] || {}, arr = day[key] = day[key] || [], j = arr.findIndex(x => x.sid === item.sid);
          if (j < 0) { arr.push(item); continue; }
          const old = arr[j]; if ((item.at || 0) >= (old.at || 0)) arr[j] = item;
          const done = [item, old].filter(x => x.st).sort((a, b) => (b.stAt || 0) - (a.stAt || 0))[0];   // v3.9.13 : une mission faite le reste, même si un collègue l'a modifiée après
          if (done) { arr[j] = {...arr[j], st:done.st, stAt:done.stAt}; }
        }
        Object.keys(doc.days).forEach(dt => { if (!keep.has(dt)) delete doc.days[dt]; });
        const e = await encBytes(new TextEncoder().encode(JSON.stringify(doc)));
        const body = {message:`Missions du jour — ${LINK.id} (CIF)`, content:u8b(new TextEncoder().encode(JSON.stringify({enc:'AES-GCM', v:2, iv:e.iv, ct:e.ct}))), branch:'main'};
        if (sha) body.sha = sha;
        const put = await ghReq('missions.json', tk, {method:'PUT', body:JSON.stringify(body)});
        if (put.ok) { misTag = ''; misCache = null; return true; }
        if (put.status !== 409 && put.status !== 422) return false;
      }
      return false;
    }
  };
  /* v3.7.0 : campagnes (créées par les gradés dans SERVICE 2.0) ; l'agent déclare ses PV depuis CIF, un gradé valide dans SERVICE */
  window.cifCamp = () => LINK?.key ? { me: LINK.id, c: LINK.shared?.c || [], r: LINK.shared?.r || [], mates: LINK.mates?.date === iso(new Date()) ? LINK.mates.ids : [], agents: LINK.agents || {A: [], B: []} } : null;
  window.cifCampPv = () => (LINK?.key && LINK.shared?.pv) || null;
  window.cifCampDeclare = async rep => {
    const r = Object.assign({id: comId(), by: LINK.id, at: new Date().toISOString(), status: 'wait', from: 'CIF'}, rep);
    await comEdit(st => {
      const c = (st.campaigns || []).find(x => x.id === r.camp);
      if (!c) throw new Error('campagne introuvable (retirée entre-temps ?)');
      if (c.closed) throw new Error('campagne clôturée');
      if (c.agents && c.agents.length && !c.agents.includes(LINK.id)) throw new Error('cette campagne ne te concerne pas');
      if (r.date < c.from || r.date > c.to) throw new Error('jour hors de la période de la campagne');
      const n = Object.values(r.counts).reduce((a, x) => a + x, 0);
      (st.campReports ||= []).push(r);
      return `${c.title} : participation ${r.date} (${n} PV)`;
    }, 'Campagne');
    try { window.cifCampChanged?.(); } catch {}
    return r;
  };
  window.cifCampCancel = async id => {
    await comEdit(st => { const L = st.campReports || [], x = L.find(y => y.id === id && y.by === LINK.id && y.status === 'wait'); if (!x) throw new Error('déclaration déjà traitée par un gradé'); st.campReports = L.filter(y => y !== x); return `déclaration ${x.date} annulée`; }, 'Campagne');
    try { window.cifCampChanged?.(); } catch {}
  };
  window.cifS2CanEnc = () => !!(LINK?.key2 || (LINK?.key && LINK.key.usages && LINK.key.usages.includes('encrypt')));
  /* v3.1.6 : (re)liaison complète. Code maître → clés ; jeton d'accès : celui déjà gardé, sinon scan du QR montré par un gradé.
     Le QR ne s'ouvre qu'avec le bon code maître, puis le planning privé est lu pour tout vérifier. */
  /* v3.2.3 : accès par scan du QR (téléphone), par image du QR (PC sans caméra : capture d'écran du QR), ou par saisie du jeton GitHub
     (administrateur). Dans les trois cas le code maître est vérifié sur le planning privé avant d'enregistrer. */
  async function activate(id, code, src = {}){
    const G = window.cifGuard, w = G ? await G.wait('svc') : 0;
    if (w) throw new Error(`Trop d'essais : réessaie dans ${G.fmt(w)}`);
    const k = await bothKeys(String(code || '').trim());
    let tk = LINK && LINK.id === id ? await tkOpen({tk: LINK.tk, key2: k[2]}) : '';
    if (src.token) tk = String(src.token).trim();
    if (!tk) {
      if (!window.QRS?.scanText) throw new Error('module QR indisponible');
      const txt = src.file ? await window.QRS.imageText(src.file) : await window.QRS.scanText('Vise le QR code d\'accès affiché par le gradé (SERVICE 2.0 › Réglages)');
      if (!txt) throw new Error(src.file ? 'aucun QR code lisible dans cette image' : 'scan annulé');
      try { tk = await tkFromQr(txt, k[2]); } catch (e) { if (G && /incorrect/.test(e.message)) throw new Error(await G.fail('svc')); throw e; }
    }
    let st;
    try { st = await fetchPlanning(k, tk); } catch (e) { if (G && /incorrect/.test(e.message)) throw new Error(await G.fail('svc')); throw e; }
    G && await G.ok('svc');
    if (!(st.order?.A || []).concat(st.order?.B || []).includes(id)) throw new Error(`Indicatif ${id} absent du planning`);
    LINK = Object.assign({}, LINK && LINK.id === id ? LINK : {}, { id, key: k[1], key2: k[2], tk: await tkSeal(tk, k[2]), adm: isAdm(st, id), dev: devFp(st) });
    await save(); setTimeout(() => window.cifCodeAlert?.(), 1500); window.cifClipAsk?.(); window.cifReadyPaint?.(); return true;
  }
  window.cifS2Ready = () => !!(LINK?.key && LINK.key2 && LINK.tk);
  window.cifS2Upgrade = async (code, src) => {   // liaison ancienne (clé de lecture seule, ou sans jeton d'accès) : on la refait une fois
    if (!LINK?.id) throw new Error('nolink');
    return activate(LINK.id, code, src);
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
    const t = await window.cifS2Get(`diff/${id}.json`).catch(()=>null); if (!t) return null;
    const doc = JSON.parse(t);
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
    el.innerHTML = `<p class="hint">La feuille de service du jour, tirée du planning publié dans SERVICE 2.0, s'affiche dans le carré « Service du jour » de l'écran du code (toucher pour l'agrandir). À partir de 22 h, c'est celle du lendemain. Lecture seule ; aucune donnée de CIF n'est envoyée. Le code maître n'est pas gardé, seulement une clé de lecture sur ce téléphone.</p>
      ${LINK?.key ? `<p class="hint">Relié : <b>${esc(LINK.id)}</b>${L ? ` · ${L.err ? '' + esc(L.err) : (L.today ? 'Auj. : ' + esc(L.today) : esc(missTxt(L)))}` : ''}</p>
        ${LINK.key2 && LINK.tk ? '' : `<p class="hint" style="color:#ff9f43">Les données de SERVICE 2.0 sont maintenant dans un espace privé. Saisis le code maître, puis scanne le <b>QR code d'accès</b> qu'un gradé affiche sur son téléphone (SERVICE 2.0 › Réglages › Accès aux données).</p>
        <label class="f">Code maître</label><input id="s2Re" type="password" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off"><div class="row2"><button class="btn" id="s2ReOk">Scanner le QR code d'accès</button><span></span></div>
        <div class="row2" style="margin-top:6px"><button class="btn sec" id="s2Img">Image du QR (PC)</button><button class="btn sec" id="s2TkBtn">Jeton (administrateur)</button></div>
        <div id="s2TkBox" hidden><label class="f">Jeton GitHub</label><input id="s2TkIn" type="password" autocomplete="off" placeholder="github_pat_…"><div class="row2"><button class="btn" id="s2TkOk">Valider le jeton</button><span></span></div></div>
        <input type="file" id="s2File" accept="image/*" hidden>`}
        ${window.cifPush?.on() ? `<div class="row2"><button class="btn sec" id="s2Push">Notifications sur ce téléphone : ${window.cifPush.active() ? 'activées' : 'désactivées'}</button>${window.cifPush.active() ? '<button class="btn sec" id="s2PushT">Tester un rappel (2 min)</button>' : '<span></span>'}</div><p class="hint" id="s2PushR"></p>` : ''}
        <div class="row2"><button class="btn sec" id="s2Now">Relire maintenant</button><button class="btn sec" id="s2Off">Retirer la liaison</button></div>`
      : `<label class="f">Indicatif SERVICE 2.0</label><input id="s2Id" placeholder="ex. A29" autocapitalize="characters" autocomplete="off">
        <label class="f">Code maître</label><input id="s2Code" type="password" inputmode="text" autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off">
        <p class="hint">Un gradé doit ensuite te montrer le QR code d'accès (SERVICE 2.0 › Réglages › Accès aux données).</p>
        <div class="row2"><button class="btn" id="s2Ok">Relier (scanner le QR)</button><span></span></div>
        <div class="row2" style="margin-top:6px"><button class="btn sec" id="s2Img">Image du QR (PC)</button><button class="btn sec" id="s2TkBtn">Jeton (administrateur)</button></div>
        <div id="s2TkBox" hidden><label class="f">Jeton GitHub</label><input id="s2TkIn" type="password" autocomplete="off" placeholder="github_pat_…"><div class="row2"><button class="btn" id="s2TkOk">Valider le jeton</button><span></span></div></div>
        <input type="file" id="s2File" accept="image/*" hidden>`}`;
    el.querySelector('#s2Ok')?.addEventListener('click', async ()=>{
      const id = (el.querySelector('#s2Id').value || '').trim().toUpperCase().replace(/[\s-]+/g,'').replace(/^([A-Z]+)0+(\d)/,'$1$2'), code = el.querySelector('#s2Code').value;
      if (!id || !code) return toast('Indicatif et code maître nécessaires');
      try { await activate(id, code); await refresh(true); paintSec(); toast('Liaison SERVICE 2.0 active'); }
      catch (e) { toast(/essai|incorrect|absent|annulé/.test(e.message) ? e.message : 'Liaison impossible : ' + e.message); }
    });
    el.querySelector('#s2ReOk')?.addEventListener('click', async ()=>{
      const code = el.querySelector('#s2Re').value; if (!code) return toast('Code maître nécessaire');
      try { await window.cifS2Upgrade(code); await refresh(true); paintSec(); toast('Accès SERVICE 2.0 activé'); } catch (e) { toast(e.message); }
    });
    /* PC : image du QR, ou jeton saisi par l'administrateur */
    const go = async src => {
      const nw = !!el.querySelector('#s2Id');
      const id = nw ? (el.querySelector('#s2Id').value || '').trim().toUpperCase().replace(/[\s-]+/g,'').replace(/^([A-Z]+)0+(\d)/,'$1$2') : LINK?.id;
      const code = (el.querySelector(nw ? '#s2Code' : '#s2Re')?.value) || '';
      if (!id || !code) return toast(nw ? 'Indicatif et code maître nécessaires' : 'Code maître nécessaire');
      toast('Vérification…');
      try { await activate(id, code, src); await refresh(true); paintSec(); toast(nw ? 'Liaison SERVICE 2.0 active' : 'Accès SERVICE 2.0 activé'); }
      catch (e) { toast(/essai|incorrect|absent|annulé|lisible/.test(e.message) ? e.message : 'Liaison impossible : ' + e.message); }
    };
    el.querySelector('#s2Img')?.addEventListener('click', ()=>el.querySelector('#s2File').click());
    el.querySelector('#s2File')?.addEventListener('change', e=>{ const f = e.target.files[0]; e.target.value = ''; if (f) go({file:f}); });
    el.querySelector('#s2TkBtn')?.addEventListener('click', ()=>{ const b = el.querySelector('#s2TkBox'); b.hidden = !b.hidden; if (!b.hidden) el.querySelector('#s2TkIn').focus(); });
    el.querySelector('#s2TkOk')?.addEventListener('click', ()=>{ const t = el.querySelector('#s2TkIn').value.trim(); if (!t) return toast('Colle le jeton GitHub'); el.querySelector('#s2TkIn').value = ''; go({token:t}); });
    el.querySelector('#s2Push')?.addEventListener('click', async ()=>{ await window.cifPush.toggle(); paintSec(); });
    el.querySelector('#s2PushT')?.addEventListener('click', async e=>{ e.target.disabled = true; el.querySelector('#s2PushR').textContent = 'Envoi…'; el.querySelector('#s2PushR').textContent = await window.cifPush.test().catch(x => 'Essai impossible : ' + x.message); e.target.disabled = false; });
    el.querySelector('#s2Now')?.addEventListener('click', async ()=>{ await refresh(true); toast(LINK?.last?.err ? '' + LINK.last.err : 'Planning relu'); });
    el.querySelector('#s2Off')?.addEventListener('click', async ()=>{ LINK = null; await save(); paintSec(); paint(); window.cifReadyPaint?.(); toast('Liaison retirée'); });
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
        await svcAdd({d, f, t:CF});   // v3.9.13 : partagée et rappelée comme les autres (elle ne l'était pas)
      };
    };
  }
  load().then(async ()=>{ if (typeof KEY !== 'undefined' && KEY) await unseal(); paint(); paintSec(); refresh(); }).catch(()=>{});
  setInterval(()=>{ if (!document.getElementById('lock')?.classList.contains('hidden')) refresh(); }, 10*60e3);
})();
} catch (e) { console.error('[CIF] service2.js', e); setTimeout(()=>{ throw e; }); }
