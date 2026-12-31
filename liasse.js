/* CIF 2.0 — liasse.js : « Préparer une liasse » (v3.9.24 : mode développeur seulement, pendant les essais).
   Personne choisie → cas (un ou plusieurs) → feuillets → vrai Word prérempli, toujours modifiable → partage (Outlook).
   Dépôt public : ce fichier ne contient que le moteur. Les modèles, le mémo des cas et la correspondance des champs forment un « pack »
   importé une fois par le développeur, chiffré dans le dépôt privé et sur chaque téléphone relié, jamais dans ce dépôt.
   Rien n'est envoyé ni gardé : la liasse est oubliée à la fermeture de l'écran ou au verrouillage.

   Pack : {types:[{id, nom, court, b64 (docx), fixe:[pages], units:[[feuillet, libellé, [pages]]], cas:[{g, l:[{id, l, u:[feuillets], f:[drapeaux], d:{réponses de départ}}]}],
   bascules, heures, q:[questions], set:[règles]}]}. Une page = un bloc entre deux sauts de page.
   Règles : T champ texte nommé, L liste nommée, D champ texte d'après sa valeur de départ, LO liste d'après son premier choix, C case d'après le texte qui la suit,
   X champ et Y case d'après leur place (élément e, rang i). Type « acc » : docs {mat, corpo, pieton, p104}, questions générales q, par véhicule qv, par personne qp. */
(() => {
  /* ---------- Fichier .docx (zip) ---------- */
  const pipe = async (u8, s) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(s)).arrayBuffer());
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return u => { let c = -1; for (const b of u) c = t[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }; })();
  async function unzip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), out = []; let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Modèle illisible');
    for (let n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true); n--;) {
      const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), kl = v.getUint16(p + 32, true), o = v.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      const s = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), d = u.slice(s, s + cs);
      if (!name.endsWith('/')) out.push([name, m ? await pipe(d, new DecompressionStream('deflate-raw')) : d]); p += 46 + nl + xl + kl;
    }
    return out;
  }
  async function zip(files) {
    const parts = [], cen = []; let off = 0;
    for (const [name, d] of files) {
      const nb = new TextEncoder().encode(name), c = await pipe(d, new CompressionStream('deflate-raw')), h = new DataView(new ArrayBuffer(30)), k = new DataView(new ArrayBuffer(46)), crc = CRC(d);
      h.setUint32(0, 0x04034b50, true); k.setUint32(0, 0x02014b50, true); k.setUint16(4, 20, true);
      for (const [w, b] of [[h, 4], [k, 6]]) { w.setUint16(b, 20, true); w.setUint16(b + 2, 0x800, true); w.setUint16(b + 4, 8, true); w.setUint16(b + 8, 0x21, true); w.setUint32(b + 10, crc, true); w.setUint32(b + 14, c.length, true); w.setUint32(b + 18, d.length, true); w.setUint16(b + 22, nb.length, true); }
      k.setUint32(42, off, true); parts.push(h.buffer, nb, c); cen.push(k.buffer, nb); off += 30 + nb.length + c.length;
    }
    const size = cen.reduce((t, x) => t + x.byteLength, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, e.buffer], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
  }

  /* ---------- Remplissage ---------- */
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main', XML = 'http://www.w3.org/XML/1998/namespace';
  const tag = (el, n) => [...el.getElementsByTagNameNS(W, n)], at = (el, n) => el.getAttributeNS(W, n), kid = (el, n) => el && [...el.childNodes].find(x => x.localName === n);
  const okx = s => String(s).replace(/[^\t\n\x20-\uD7FF\uE000-\uFFFD]/g, '').replace(/\s*\n\s*/g, ', ');
  const nrm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
  /* nombres, dates et heures en toutes lettres */
  const U = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'], DZ = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
  const num = n => { if (n < 20) return U[n]; const d = Math.floor(n / 10), u = n % 10; if (d === 7 || d === 9) return DZ[d] + (n === 71 ? ' et ' : '-') + U[10 + u]; return u ? DZ[d] + (u === 1 && d !== 8 ? ' et ' : '-') + U[u] : DZ[d] + (d === 8 ? 's' : ''); };
  const fem = s => s.replace(/un$/, 'une'), MO = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const FMT = {
    h: v => v.replace(':', 'h'), annee: v => num(+v.slice(8, 10)),
    jour: v => `${+v.slice(0, 2) === 1 ? 'premier' : num(+v.slice(0, 2))} ${MO[+v.slice(3, 5) - 1]}`,
    heure: v => { const [h, m] = v.split(':').map(Number); return `${fem(num(h))} heure${h > 1 ? 's' : ''}${m ? ' ' + fem(num(m)) : ''}`; }};
  const val = (t, V) => { const s = t.replace(/\{([^}|]+)(?:\|(\w+))?\}/g, (_, k, f) => { const x = k === 'CIRC' ? String(V[k] ?? '').replace(/[^\t\n\x20-\uD7FF\uE000-\uFFFD]/g, '') : okx(V[k] ?? ''); return x && f ? FMT[f](x) : x; }).replace(/^( à | \/ )$/, '').trim(); return s; };
  const cond = (c, V) => { const [k, x] = c.split('='); return x === undefined ? !!V[k] : String(V[k] ?? '') === x; };
  /* tous les champs d'un bloc : {b, s, e : passages début, milieu, fin ; res : passages du résultat ; code ; ff : réglages du formulaire} */
  function champs(root) {
    const st = new Map(), out = [];
    for (const r of tag(root, 'r')) {
      let box = r.parentNode; while (box && box !== root && box.localName !== 'txbxContent') box = box.parentNode; if (!st.has(box)) st.set(box, []); const S = st.get(box), c = S[S.length - 1];
      const fc = kid(r, 'fldChar'), t = fc && at(fc, 'fldCharType');
      if (t === 'begin') S.push({b: r, res: [], ctl: [r], code: '', ff: kid(fc, 'ffData'), fb: !!anc(r, 'Fallback')});
      else if (!c) continue; else if (t === 'separate') { c.s = r; c.ctl.push(r); } else if (t === 'end') { c.e = r; c.ctl.push(r); S.pop(); out.push(c); }
      else if (c.s) c.res.push(r); else { c.code += tag(r, 'instrText').map(x => x.textContent).join(''); c.ctl.push(r); }
    }
    return out.sort((a, b) => a.b.compareDocumentPosition(b.b) & 4 ? -1 : 1);
  }
  const anc = (el, n) => { while (el) { if (el.localName === n) return el; el = el.parentNode; } return null; };
  const txt = c => c.res.flatMap(r => tag(r, 't')).map(t => t.textContent).join('');
  function put(c, v) {   // garde la mise en forme du premier morceau
    const D = c.b.ownerDocument, mk = n => D.createElementNS(W, 'w:' + n); let r = c.res.find(x => kid(x, 't')) || c.res[0];
    if (!r) { if (!c.s) return false; r = mk('r'); const p = kid(c.s, 'rPr') || kid(c.b, 'rPr'); if (p) r.append(p.cloneNode(true)); c.s.after(r); c.res = [r]; }
    for (const x of c.res) [...x.childNodes].forEach(y => { if (['t', 'tab', 'br', 'sym'].includes(y.localName)) y.remove(); });
    String(v).split('\n').forEach((l, i) => { if (i) r.append(mk('br')); const t = mk('t'); t.setAttributeNS(XML, 'xml:space', 'preserve'); t.textContent = l; r.append(t); }); return true;
  }
  const liste = c => { const d = kid(c.ff, 'ddList'); return d ? {d, o: [...d.childNodes].filter(x => x.localName === 'listEntry').map(x => at(x, 'val'))} : null; };
  function choisir(c, v) { const l = liste(c), i = l ? l.o.findIndex(x => nrm(x) === nrm(v)) : -1; if (i < 0) return ''; let q = kid(l.d, 'result'); if (!q) { q = c.b.ownerDocument.createElementNS(W, 'w:result'); l.d.prepend(q); } q.setAttributeNS(W, 'w:val', i); return l.o[i]; }
  function cocher(c) { const k = kid(c.ff, 'checkBox'); if (!k) return; let q = kid(k, 'checked'); if (!q) { q = c.b.ownerDocument.createElementNS(W, 'w:checked'); k.append(q); } q.setAttributeNS(W, 'w:val', '1'); }
  /* texte de la ligne qui suit la case, jusqu'au champ suivant, et ligne entière */
  function autour(c) {
    const p = anc(c.b, 'p'); let on = false, in_ = 0, a = '', tout = '';
    for (const x of p.getElementsByTagNameNS(W, '*')) { if (x === c.e) on = true; if (x.localName === 'fldChar') { const t = at(x, 'fldCharType'); if (t === 'begin') { if (on) on = null; in_++; } else if (t === 'end') in_--; }
      else if (x.localName === 't' && !in_) { tout += x.textContent; if (on) a += x.textContent; } }
    return [nrm(a), nrm(tout)];
  }
  /* type de liasse, valeurs, pages voulues → {blob, manque : règles sans effet} */
  async function fill(T, V, pages) {   // T : {b64, pages ou cuts (débuts des blocs), fixe, set}
    const files = await unzip(Uint8Array.from(atob(T.b64), c => c.charCodeAt(0)).buffer), F = files.find(x => x[0] === 'word/document.xml');
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(F[1]), 'application/xml'), body = tag(doc, 'body')[0], E = [...body.childNodes].filter(x => x.localName !== 'sectPr'), P = T.cuts ? T.cuts.map((c, i) => E.slice(c, T.cuts[i + 1])) : [[]];
    if (!T.cuts) for (const el of E) { P[P.length - 1].push(el); if (tag(el, 'br').some(b => at(b, 'type') === 'page')) P.push([]); }
    if (!T.cuts && P.length !== T.pages) throw new Error('le modèle ne correspond pas au pack');
    const K = new Set([...T.fixe, ...pages]), last = Math.max(...K); P.forEach((els, i) => { if (!K.has(i)) els.forEach(x => x.remove()); else if (i === last && i < P.length - 1) els[els.length - 1].localName === 'p' && tag(els[els.length - 1], 'br').forEach(b => at(b, 'type') === 'page' && b.remove()); });   // le dernier paragraphe reste : un tableau ne peut pas finir le document
    const all = champs(body), N = {}, nb = new Map();
    for (const c of all) { let el = c.b; while (el.parentNode !== body) el = el.parentNode; c.pg = P.findIndex(x => x.includes(el)); c.eo = E.indexOf(el); if (c.ff && !c.fb) { c.i = nb.get(el) || 0; nb.set(el, c.i + 1); } c.n = c.ff ? at(kid(c.ff, 'name') || c.b, 'val') || '' : ''; c.k = c.ff && (kid(c.ff, 'ddList') ? 'L' : kid(c.ff, 'checkBox') ? 'C' : 'T'); if (c.k === 'T') c.d = nrm(txt(c)); if (c.k === 'C') c.a = autour(c); }
    for (const R of T.set.flatMap(r => /^\{[AB]\.PR_ADR\}$/.test(r.v || '') ? [r, {...r, i: r.i + 1, v: r.v.replace('ADR', 'EMP')}] : [r])) {   // l'employeur du propriétaire suit toujours son adresse
      if (R.si && !cond(R.si, V)) continue; const L = all.filter(c => c.k && (R.p === undefined || c.pg === R.p));
      if (R.t === 'C') { L.filter(c => c.k === 'C' && c.a[0].startsWith(nrm(R.a)) && (!R.i || c.a[1].includes(nrm(R.i)))).slice(0, 1).forEach(cocher); continue; }
      if (R.t === 'Y') { L.filter(c => c.eo === R.e && c.i === R.i && c.k === 'C').forEach(cocher); continue; }
      const v = val(R.v, V); if (!v) continue; let H = L.filter(c => R.t === 'X' ? c.eo === R.e && c.i === R.i && c.k !== 'C' : R.t === 'T' ? c.k === 'T' && c.n === R.n : R.t === 'D' ? c.k === 'T' && c.d === nrm(R.d) : c.k === 'L' && (R.t === 'L' ? c.n === R.n : nrm(liste(c).o[0]) === nrm(R.d)));
      if (R.k) H = [H.filter(c => !c.fb)[R.k - 1], H.filter(c => c.fb)[R.k - 1]].filter(Boolean);
      for (const c of H) { const x = c.k === 'L' ? choisir(c, v) : put(c, v) && v; const n = R.n || c.n; if (x && n && !(n in N)) N[n] = x; }
    }
    /* reprises : même valeur partout ; si la source est partie avec un feuillet retiré, la reprise devient du texte simple */
    const sig = new Set(tag(body, 'bookmarkStart').map(b => at(b, 'name')));
    for (const c of all) { const m = !c.ff && /^\s*REF\s+([^\s\\]+)/.exec(c.code); if (!m) continue; if (m[1] in N) put(c, N[m[1]]); if (!sig.has(m[1])) c.ctl.forEach(x => x.remove()); }
    F[1] = new TextEncoder().encode(new XMLSerializer().serializeToString(doc)); return zip(files);
  }

  /* ---------- Pack (modèles) : chiffré sur le téléphone ---------- */
  let PACK = null;
  async function packLoad() { if (PACK) return PACK; const r = await dbGet('meta', 'liasses'); if (r) try { PACK = await decJSON(KEY, r); } catch {} return PACK; }
  const packOk = p => p?.app === 'CIF2-liasses' && Array.isArray(p.types) && p.types.length > 0;
  async function packKeep(p, sha) { const o = {...p, sha: sha || ''}, r = await encJSON(KEY, o); await dbPut('meta', {iv: r.iv, data: r.data}, 'liasses'); return o; }
  /* v3.9.25 : par la liaison SERVICE 2.0 ; ne télécharge que si la version en ligne a changé */
  async function packSync() { const sha = await window.cifLiaSha(); if (!sha && PACK && window.cifS2Me?.() === 'A29') { const {sha: _, ...p} = PACK; PACK = await packKeep(p, await window.cifLiaPut(p)); toast('Modèles partagés par la liaison'); return true; }   // importés avant la 3.9.25
    if (!sha || sha === PACK?.sha) return false; const p = await window.cifLiaGet(); if (!packOk(p)) throw new Error('modèles illisibles'); PACK = await packKeep(p, sha); return true; }
  async function packImport(file) {
    const p = JSON.parse(await file.text()); if (!packOk(p)) throw new Error('ce fichier n\'est pas un pack de liasses');
    PACK = await packKeep(p); try { PACK = await packKeep(p, await window.cifLiaPut(p)); return 'Modèles enregistrés et partagés par la liaison'; } catch (e) { console.error(e); return 'Modèles enregistrés ici, mais pas partagés : ' + (e.message || 'erreur'); }
  }

  /* ---------- Valeurs tirées de la fiche ---------- */
  const veh = f => (f.passager && f.vehRef) || (f.vehicules || []).find(v => v.plaque || v.marque) || null;
  const TV = {VL: 'Automobile', '2RM': 'motocyclette', Camion: 'Poids-lourds'};
  const estLui = (f, v) => { const p = nrm(v.proprio); return /^l\.?m\.?$|^(lui|elle)[- ]?meme$/.test(p) || !!p && [nrm(`${f.nom} ${f.prenom}`), nrm(`${f.prenom} ${f.nom}`)].includes(p); };
  const doc = f => ({n: [f.docPays, f.docNumero && 'n° ' + f.docNumero].filter(Boolean).join(' '), d: [f.docDate, f.docLieu].filter(Boolean).join(', ')});
  function pers(f) {
    const v = veh(f) || {}, F = f.sexe === 'F', d = f.dateHeure || '', moto = v.type === '2RM', lui = estLui(f, v), tiers = v.proprio && !lui;
    return {NOM: (f.nom || '').toUpperCase(), PRENOM: f.prenom, NE: F ? 'née le' : 'né le', NAISSANCE: f.dateNaissance, LIEU_NAISSANCE: f.lieuNaissance, NATIONALITE: f.nationalite, FILIATION: f.filiation, ADRESSE: f.adresse, TEL: f.telephone, EMAIL: f.email, PROFESSION: f.profession, SEXE: f.sexe,
      LANGUE: /fran[cç]/i.test(f.nationalite || '') ? 'Français' : '', JUSTIF: f.docMode === 'Sur dires' ? 'sur ses dires' : f.docMode ? 'sur document officiel' : '', DOCTYPE: f.docMode === 'Sur dires' ? '' : f.docType,
      PLAQUE: v.plaque ? `${v.plaque} (${v.pays || 'F'})` : '', MARQUE: v.marque, MODELE: v.modele, COULEUR: v.couleur ? (window.coulF || String)(v.couleur) : '', TYPEVEH: TV[v.type] || '', PROPRIO: tiers ? v.proprio : '', PROPRIETE: lui ? 'Lui-même' : '', PERMIS: f.docType === 'PC' ? 'présentation physique du titre sécurisé' : '', PERMIS_DETAIL: f.docType === 'PC' ? [doc(f).n, doc(f).d].filter(Boolean).join(', ') : '', INDIC: window.cifS2Me?.() || '',
      DATE_FIN: d ? new Date(Date.UTC(+d.slice(0, 4), d.slice(5, 7) - 1, +d.slice(8, 10) + 1)).toISOString().slice(0, 10).split('-').reverse().join('/') : '', CONDUCTEUR: moto ? (F ? 'de la pilote' : 'du pilote') : F ? 'de la conductrice' : 'du conducteur',
      DATE: d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '', HEURE: d.slice(11, 16), LIEU: f.lieuControle, ALC_H: f.alcHeure, ALC1_R: f.alcTaux, STUP_H: f.stupHeure};
  }

  /* accident : valeurs d'une personne (préfixe A, B, P1… posé par l'appelant) */
  const AV = {VL: 'Automobile', '2RM': 'Motocyclette', Camion: 'Poids Lourd', 'Vélo': 'Cycle'};
  function persAcc(f, role) {
    const V = pers(f), v = role === 'P' ? {} : veh(f) || {}, F = f.sexe === 'F', lui = estLui(f, v), m = /^(?:de\s+)?(.+?)\s+et\s+(?:de\s+)?(.+)$/i.exec(f.filiation || ''), pc = f.docType === 'PC', dc = doc(f), off = f.docMode !== 'Sur dires';
    const n = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(f.dateNaissance || ''), d = f.dateHeure || '', age = n && d ? d.slice(0, 4) - n[3] - (d.slice(5, 7) + d.slice(8, 10) < n[2] + n[1] ? 1 : 0) : '';
    const o = {...V, NOMP: ficheName(f), PERE: m ? m[1] : f.filiation, MERE: m ? m[2] : '', AGE: age === '' ? '' : String(age), SIT: nrm(f.sitFam).slice(0, 4), ENF: f.nbEnfants, CHARGE: f.nbCharge, EMPLOYEUR: f.employeur, KM: f.kilometrage,
      PC_NUM: off && pc ? dc.n : '', PC_DEL: off && pc ? dc.d : '', PI_NOM: off && !pc && f.docType ? DOC_ABBR[f.docType] || f.docType : '', PI_NUM: off && !pc ? dc.n : '', PI_DEL: off && !pc ? dc.d : '',
      ALC_OUI: f.alcHeure || f.alcRes ? 1 : '', ALC_RES: f.alcRes, ALC_TX: taux(f.alcTaux), STUP_OUI: f.stupHeure || f.stupRes ? 1 : '', STUP_RES: f.stupRes, PIETON: role === 'P' ? 1 : '',
      QUAL: role === 'C' ? (F ? 'Conductrice' : 'Conducteur') : role === 'P' ? '' : F ? 'Passagère' : 'Passager', MOTO: v.type === '2RM' ? 1 : '', VTYPE: AV[v.type] || '', PR_NOM: lui ? ficheName(f) : v.proprio || '', ...(lui ? {} : {PR_NAIS: v.propNais, PR_LIEU: v.propLieu, PR_NAT: v.propNat, PR_PROF: v.propProf, PR_ADR: v.propAdr, PR_EMP: v.propEmp})};
    if (role === 'P') for (const k of ['PLAQUE', 'MARQUE', 'MODELE', 'COULEUR', 'KM']) o[k] = '';
    return o;
  }
  /* ---------- Écran ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style>
#ls .body{padding:12px 16px 24px} #ls h3{margin:20px 0 8px;font-size:15px;color:var(--muted);font-weight:600} #ls .test{padding:9px 12px;border-radius:10px;border:1px solid #d9a13b;font-size:14px}
#ls .duo{display:flex;gap:10px} #ls .duo button{flex:1;min-height:64px;font-size:17px;font-weight:700} #ls .opt{border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;font:inherit}
#ls .opt.on{border-color:#4d8dff;box-shadow:inset 0 0 0 1px #4d8dff;background:rgba(77,141,255,.16)} #ls .lig{display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:8px 14px;margin-bottom:8px;text-align:left}
#ls .lig span{flex:1;min-width:0} #ls .lig small{display:block;color:var(--muted);font-size:13px} #ls .lig i{flex:0 0 22px;height:22px;border-radius:6px;border:2px solid var(--border);font-style:normal;display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1} #ls .lig.on i{background:#2f6fe0;border-color:#2f6fe0;color:#fff} #ls .lig.rd i{border-radius:50%}
#ls .pers{padding:10px 14px;margin-bottom:8px;border:1px solid var(--line);border-radius:12px;background:var(--card)} #ls .pers b{display:block;margin-bottom:7px}
#ls select,#ls input{width:100%;min-height:46px;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:inherit;font:inherit;font-size:16px} #ls label{display:block;margin:0 0 10px;font-size:14px;color:var(--muted)} #ls label>*{margin-top:4px;color:var(--text)}
#ls .gr{margin:12px 0 6px;font-size:13px;color:var(--muted)} #ls .hr{display:grid;grid-template-columns:1fr 1fr;gap:0 10px} #ls details{margin-top:14px;border:1px solid var(--line);border-radius:12px;padding:0 14px} #ls summary{min-height:48px;display:flex;align-items:center;font-weight:600} #ls input[type=file]{display:none} #ls label.imp{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:12px;background:#2f6fe0;color:#fff;font-size:16px;font-weight:700} #ls label.ess{color:#ff5a52;font-weight:700;font-size:15px} #ls .ess textarea{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:2px solid #ff5a52;background:var(--field);font:inherit;font-weight:400;font-size:16px;line-height:1.4;resize:vertical} #ls .ess.ok2 textarea{border:1px solid var(--line);border-left:4px solid #ff5a52} html.jour #ls label.ess{color:#c62828} html.jour #ls .ess textarea{border-color:#c62828} #ls li.ess{color:#ff5a52;font-weight:700} html.jour #ls li.ess{color:#c62828} #ls .ok{text-align:center;padding:22px 10px 6px} #ls .ok svg{display:block;margin:0 auto} #ls .ok b{display:block;font-size:19px;margin-top:10px;overflow-wrap:anywhere} #ls ul{margin:6px 0;padding-left:20px;line-height:1.55} #ls footer .btn{flex:1} #ls footer .btn.go{background:#2f6fe0;color:#fff} #ls footer .btn:disabled{opacity:.4} #ls footer .btn.sec{background:none;border:1px solid var(--line);color:inherit}
html.jour #ls .test{background:#fff6e0}
</style>`);
  $('#detail').insertAdjacentHTML('afterend', `<div id="ls" class="sheet hidden"><div class="top"><button class="ib" id="lsBack" aria-label="Retour">${$('#detBack').innerHTML}</button><h2>Préparer une liasse</h2></div><div class="body"></div><footer class="actbar"></footer></div>`);
  let S = null;   // {L: fiches, t: type du pack, qui, cas:Set, bas:Set, off:Set, plus:Set, rep:{clé: réponse}, out}
  const close = () => { S = null; PACK = null; $('#ls').classList.add('hidden'); $('#ls .body').innerHTML = $('#ls footer').innerHTML = ''; };
  async function open(L) {
    if (!L.length) return; await packLoad(); S = {L, t: null, qui: L[0].id, cas: new Set(), bas: new Set(), off: new Set(), plus: new Set(), rep: {}, out: null, wait: !PACK, err: ''}; depart();
    $('#ls').classList.remove('hidden'); $('#ls .body').scrollTop = 0; view();
    const me = S; try { await packSync(); } catch (e) { me.err = e.message || 'erreur'; } if (S !== me) return;
    if (me.wait) { me.wait = false; depart(); view(); }   // déjà des modèles : la nouvelle version sert à la prochaine ouverture
  }
  const depart = () => { S.grav = 'COR'; S.role = {}; for (const f of S.L) S.role[f.id] = f.passager && S.L.some(x => x.id === f.avec) ? f.avec : veh(f) ? 'C' : 'P';
    S.t = (PACK?.types || []).find(t => (t.kind === 'acc') === (S.L.length > 1 || S.L.some(f => f.accident))) || PACK?.types[0] || null; };
  const who = () => S.L.find(f => f.id === S.qui), casL = () => S.t.cas.flatMap(g => g.l).filter(c => S.cas.has(c.id)), flags = () => new Set(casL().flatMap(c => c.f));
  /* feuillets du ou des cas, sans doublon, dans l'ordre du document */
  function feuillets() {
    const w = new Set(casL().flatMap(c => c.u)); for (const b of S.t.bascules) if (S.bas.has(b.k)) { for (const [x, y] of Object.entries(b.a || {})) if (w.delete(x)) w.add(y); for (const [x, y] of Object.entries(b.plus || {})) if (w.has(x)) w.add(y); }
    const cas = new Set(w); for (const x of S.plus) w.add(x); return S.t.units.filter(u => w.has(u[0])).map(u => ({id: u[0], l: u[1], p: u[2], cas: cas.has(u[0])}));
  }
  const pris = () => feuillets().filter(u => !S.off.has(u.id));
  /* réponses : ce qui est tapé, sinon la fiche, sinon la valeur de départ du cas, sinon le dernier choix de l'agent */
  function base() {
    const V = pers(who()); for (const c of casL()) for (const [k, x] of Object.entries(c.d || {})) V[k] ||= x; if (V.SEXE === 'F' && V.PROPRIETE === 'Lui-même') V.PROPRIETE = 'Elle-même';
    V.MOTIF ||= [...new Set(casL().map(c => c.m).filter(Boolean))].join(', '); const mem = LEARN.liasse || {}; for (const q of S.t.q) if (q.mem) V[q.k] ||= mem[q.k] || ''; return V;
  }
  function valeurs() {
    const V = {...base(), ...S.rep}; for (const f of flags()) V[f] = 1; for (const u of pris()) V['F_' + u.id] = 1; const lui = /^(lui|elle)-m/i.test(V.PROPRIETE || ''); V.TIERS = lui ? '' : 1; if (lui) { V.PROPRIO = V.PROPRIO_TPH = ''; V.PROPRIO_NE = V.NE; } return V;
  }
  const visibles = V => S.t.q.filter(q => (!q.f || V[q.f]) && (!q.tiers || V.TIERS));
  function chp(q, V) { const x = V[q.k] || ''; if (q.c === 'oui') return lig('oui', q.k, !!x, q.l); return `<label>${esc(q.l)}${Array.isArray(q.c) ? `<select data-k="${esc(q.k)}"><option value="">Choisir…</option>${[...new Set([...q.c, x].filter(Boolean))].map(o => `<option${o === x ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input data-k="${esc(q.k)}" type="${q.c === 'time' ? 'time' : 'text'}" value="${esc(x)}" autocomplete="off">`}</label>`; }
  const lig = (k, v, on, l, sm) => `<button type="button" class="opt lig${on ? ' on' : ''}" data-${k}="${esc(v)}"><i>${on ? '✓' : ''}</i><span>${esc(l)}${sm ? `<small>${esc(sm)}</small>` : ''}</span></button>`;
  const remp = () => window.cifS2Me?.() === 'A29' ? '<label class="imp" style="margin-top:22px;background:none;border:1px solid var(--line);color:inherit">Remplacer les modèles<input type="file" accept=".json,application/json" id="lsImp"></label>' : '';
  function view() {
    const B = $('#ls .body'), F = $('#ls footer'), y = B.scrollTop;
    if (!S.t) { F.innerHTML = ''; B.innerHTML = '<h3>Modèles de liasse</h3>' + (S.wait ? '<p>Téléchargement par la liaison SERVICE 2.0…</p>' : `<p>${S.err ? 'Téléchargement impossible : ' + esc(S.err) : 'Aucun modèle n\'est encore partagé.'}</p>`
      + (window.cifS2Me?.() === 'A29' ? '<label class="imp">Importer et partager les modèles<input type="file" accept=".json,application/json" id="lsImp"></label>' : '')); return; }
    if (S.out) { const ul = L => `<ul>${L.map(m => m[0] === '!' ? `<li class="ess">${esc(m.slice(1))}</li>` : `<li>${esc(m)}</li>`).join('')}</ul>`;
      B.innerHTML = `<div class="ok"><svg viewBox="0 0 24 24" width="54" height="54" fill="none" stroke="#3ccf4e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/></svg>${S.out.files.map(f => `<b>${esc(f.name)}</b>`).join('')}</div>
      <h3>Dans ce Word</h3>${ul(S.out.sh.map(s => `${s.id} · ${s.l}`))}${S.out.miss.length ? `<h3>À compléter dans le Word</h3>${ul(S.out.miss)}` : ''}${S.out.def.length ? `<h3>Listes à vérifier (choix de départ du modèle)</h3>${ul(S.out.def)}` : ''}`;
      F.innerHTML = '<button type="button" class="btn sec" data-a="edit">Modifier</button><button type="button" class="btn go" data-a="mail">Envoyer par mail</button>'; B.scrollTop = 0; return; }
    const T2 = PACK.types.length > 1 ? `<div class="duo">${PACK.types.map(t => `<button type="button" class="opt${S.t === t ? ' on' : ''}" data-type="${esc(t.id)}">${esc(t.nom)}</button>`).join('')}</div>` : '';
    if (S.t.kind === 'acc') { vueAcc(B, F, T2); B.scrollTop = y; return; }
    const ok = S.cas.size > 0, V = ok ? valeurs() : {}, sh = ok ? feuillets() : [], pr = ok ? pris() : [], n = pr.length, det = new Set([...B.querySelectorAll('details[open]')].map(d => d.id));
    const Hs = pr.filter(u => S.t.heures.includes(u.id)), bas = ok ? S.t.bascules.filter(b => [...Object.keys(b.a || {}), ...Object.keys(b.plus || {})].some(x => casL().some(c => c.u.includes(x)))) : [];
    B.innerHTML = `${T2}${S.L.length > 1 ? `<h3>Pour qui ?</h3>${S.L.map(f => lig('qui', f.id, S.qui === f.id, ficheName(f))).join('')}` : `<div class="pers">${esc(ficheName(S.L[0]))}</div>`}
      <h3>Quel cas ? (un ou plusieurs)</h3>${S.t.cas.map(g => `<div class="gr">${esc(g.g)}</div>${g.l.map(c => lig('cas', c.id, S.cas.has(c.id), c.l, S.cas.has(c.id) ? c.u.join(', ') : '')).join('')}`).join('')}
      ${bas.length ? `<h3>Précisions</h3>${bas.map(b => lig('bas', b.k, S.bas.has(b.k), b.l)).join('')}` : ''}
      ${ok ? `<h3>Feuillets</h3>${sh.map(u => lig('sh', u.id, !S.off.has(u.id), u.id, u.l)).join('')}
      <details id="lsPlus"${det.has('lsPlus') ? ' open' : ''}><summary>Ajouter un feuillet</summary>${S.t.units.filter(u => !sh.some(x => x.id === u[0])).map(u => lig('plus', u[0], false, u[0], u[1])).join('')}</details>
      <h3>À compléter (facultatif)</h3>${visibles(V).map(q => chp(q, V)).join('')}${Hs.length ? `<div class="gr">Heure de début des actes</div><div class="hr">${Hs.map(u => chp({k: 'H_' + u.id, l: u.id, c: 'time'}, V)).join('')}</div>` : ''}` : ''}`;
    B.insertAdjacentHTML('beforeend', remp());
    F.innerHTML = `<button type="button" class="btn go" data-a="gen"${n ? '' : ' disabled'}>${n ? `Générer la liasse (${n} feuillet${n > 1 ? 's' : ''})` : 'Générer la liasse'}</button>`; B.scrollTop = y;
  }
  const LIB = {NOM: 'Nom', PRENOM: 'Prénom', NAISSANCE: 'Date de naissance', LIEU_NAISSANCE: 'Lieu de naissance', NATIONALITE: 'Nationalité', FILIATION: 'Filiation', ADRESSE: 'Adresse', TEL: 'Téléphone', EMAIL: 'Mail', PROFESSION: 'Profession', MARQUE: 'Marque', MODELE: 'Modèle', COULEUR: 'Couleur', PLAQUE: 'Immatriculation', DATE: 'Date', HEURE: 'Heure', LIEU: 'Lieu'};
  const mkFile = (b, ...p) => new File([b], p.map(x => String(x).toUpperCase().replace(/[^\p{L}\d-]/gu, '')).filter(Boolean).join('_') + '.docx', {type: b.type});
  function retenir(L, V) { const mem = LEARN.liasse ||= {}; let ch = false; for (const q of L) if (q.mem && V[q.k] && mem[q.k] !== V[q.k]) { mem[q.k] = V[q.k]; ch = true; } if (ch) saveLearn(); }

  /* ---------- Accident ---------- */
  /* parties (deux au plus dans les modèles) : véhicules d'abord ; passagers : A2, A3… */
  function parties() {
    const R = S.role, P = [...S.L.filter(f => R[f.id] === 'C'), ...S.L.filter(f => R[f.id] === 'P')].map((f, i) => ({f, l: String.fromCharCode(65 + i), role: R[f.id]})), pas = [];
    for (const p of P) S.L.filter(f => R[f.id] === p.f.id).forEach((f, i) => pas.push({f, l: p.l + (i + 2), role: p.f.id, de: p}));
    const c = P.filter(p => p.role === 'C').length, err = P.length > 2 ? 'Les modèles s\'arrêtent à deux parties : passe une personne en passager, ou refais une sélection de deux parties.' : !c ? 'Il faut au moins un conducteur.' : S.grav === 'MAT' && c < P.length ? 'L\'échange d\'identité matériel ne prévoit pas de piéton.' : '';
    return {P, pas, err};
  }
  const accDoc = P => S.grav === 'MAT' ? 'mat' : P.some(p => p.role === 'P') ? 'pieton' : 'corpo';
  const accV = (p, k) => { const V = persAcc(p.f, p.role), pre = p.f.id + ':'; for (const [a, x] of Object.entries(S.rep)) if (a.startsWith(pre)) V[a.slice(pre.length)] = x; return k ? V[k] || '' : V; };
  const accG = () => { const V = {...S.rep, [S.grav]: 1}, mem = LEARN.liasse || {}; for (const q of S.t.q) if (q.mem) V[q.k] ??= mem[q.k] || ''; return V; };
  const accQ = (L, V) => L.filter(q => (!q.f || q.f === S.grav) && (!q.moto || V.MOTO));
  function accSh(P, pas) {
    const D = S.t.docs[accDoc(P)], out = D.units.filter(u => P.length > 1 || !/ B1?$/.test(u[0])).map(u => ({id: u[0], l: u[1], p: u[2]}));
    if (S.grav === 'COR') pas.forEach(x => out.push({id: '104 ' + x.l, l: `Passager ${x.de.l} : ${ficheName(x.f)}, Word à part`, pas: x})); return out;
  }
  function vueAcc(B, F, T2) {
    const {P, pas, err} = parties(), G = accG(), ouv = new Set([...B.querySelectorAll('details[open]')].map(d => d.id)), sh = err ? [] : accSh(P, pas), n = sh.filter(u => !S.off.has(u.id)).length;
    const bloc = (id, t, h) => h ? `<details id="${id}"${ouv.has(id) ? ' open' : ''}><summary>${esc(t)}</summary>${h}</details>` : '', tq = accQ(S.t.q, {}), gq = tq.filter(q => q.k !== 'CIRC'), circ = tq.find(q => q.k === 'CIRC'), gs = [...new Set(gq.map(q => q.g || ''))];
    const ask = (p, L) => { const V = accV(p); return accQ(L, V).map(q => chp({...q, k: `${p.f.id}:${q.k}`}, {[`${p.f.id}:${q.k}`]: V[q.k]})).join(''); };
    B.innerHTML = `${T2}<h3>Quel accident ?</h3><div class="duo">${[['COR', 'Corporel'], ['MAT', 'Matériel']].map(([k, l]) => `<button type="button" class="opt${S.grav === k ? ' on' : ''}" data-grav="${k}">${l}</button>`).join('')}</div>
      <h3>Qui est qui ?</h3>${S.L.map(f => { const p = [...P, ...pas].find(x => x.f === f), C = S.L.filter(x => x !== f && S.role[x.id] === 'C'); return `<div class="pers"><b>${p ? esc(p.l) + ' : ' : ''}${esc(ficheName(f))}</b><select data-role="${esc(f.id)}" aria-label="Rôle">${[['C', 'Conducteur'], ['P', 'Piéton'], ...C.map(x => [x.id, 'Passager de ' + ficheName(x)])].map(([v, l]) => `<option value="${esc(v)}"${S.role[f.id] === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`; }).join('')}
      ${err ? `<div class="test">${esc(err)}</div>` : `<h3>Feuillets</h3>${sh.map(u => lig('sh', u.id, !S.off.has(u.id), u.id, u.l)).join('')}
      ${circ ? `<label style="margin-top:20px" class="ess${G.CIRC ? ' ok2' : ''}">${esc(circ.l)}<textarea data-k="CIRC" rows="5" placeholder="L'essentiel : ce qui s'est passé">${esc(G.CIRC || '')}</textarea></label>` : ''}
      <h3>À compléter (facultatif)</h3>${gq.filter(q => !q.g).map(q => chp(q, G)).join('')}${gs.filter(Boolean).map((g, i) => bloc('lsG' + i, g, gq.filter(q => q.g === g).map(q => chp(q, G)).join(''))).join('')}
      ${P.map(p => bloc('lsP' + p.l, `${p.l} : ${ficheName(p.f)}`, (p.role === 'C' ? ask(p, S.t.qv) : '') + ask(p, S.t.qp))).join('')}${pas.map(p => bloc('lsP' + p.l, `${p.l} : ${ficheName(p.f)}`, ask(p, S.t.qp))).join('')}`}`;
    B.insertAdjacentHTML('beforeend', remp());
    F.innerHTML = `<button type="button" class="btn go" data-a="gen"${n ? '' : ' disabled'}>${n ? `Générer la liasse (${n} feuillet${n > 1 ? 's' : ''})` : 'Générer la liasse'}</button>`;
  }
  async function genAcc() {
    const me = S, {P, pas, err} = parties(); if (err) return; const sh = accSh(P, pas).filter(u => !S.off.has(u.id)), g = pers(P[0].f), G = {...accG(), DATE: g.DATE, HEURE: g.HEURE, LIEU: g.LIEU}, V = {...G}, miss = [];
    const pose = (p, x) => { const v = accV(p); if (p.role !== 'P' && p.role !== 'C') { v.VTYPE = accV(p.de, 'VTYPE'); v.MOTO ||= accV(p.de, 'MOTO'); }
      if (nrm(v.PR_NOM) === nrm(v.NOMP) && v.PR_NOM) Object.assign(v, {PR_NAIS: v.NAISSANCE, PR_LIEU: v.LIEU_NAISSANCE, PR_NAT: v.NATIONALITE, PR_PROF: v.PROFESSION, PR_ADR: v.ADRESSE, PR_EMP: v.EMPLOYEUR});
      v.VEHTXT = [v.VTYPE, v.MARQUE, v.MODELE, v.COULEUR && 'de couleur ' + v.COULEUR.toLowerCase(), v.PLAQUE && (/^(automobile|moto|camionnette|trottinette)/i.test(v.VTYPE) ? 'immatriculée ' : 'immatriculé ') + v.PLAQUE].filter(Boolean).join(' '); v.T4 = {'Automobile': 'Auto', 'Autobus': 'Bus', 'Autocar': 'Bus', 'Poids Lourd': 'Poids Lourd'}[v.VTYPE] || ''; v.T2 = v.MOTO; if (!v.CASQUE) v.CASQUE = '';
      for (const [k, y] of Object.entries(v)) V[`${x}.${k}`] = y; return v; };
    P.forEach(p => pose(p, p.l)); pas.slice(0, 4).forEach((p, i) => pose(p, 'P' + (i + 1))); V.PASSAGERS = pas.map(p => ficheName(p.f)).join(' / '); V.AFFAIRE = [...P, ...pas].map(p => ficheName(p.f)).join(' / ');
    for (const [k, l] of [['DATE', 'Date'], ['HEURE', 'Heure'], ['LIEU', 'Lieu']]) if (!G[k]) miss.push(l);
    const REQ = ['NOM', 'PRENOM', 'NAISSANCE', 'LIEU_NAISSANCE', 'NATIONALITE', 'ADRESSE', 'TEL']; for (const p of [...P, ...pas]) { const v = accV(p), l = [...REQ, ...(p.role === 'C' ? ['MARQUE', 'MODELE', 'COULEUR', 'PLAQUE'] : [])].filter(k => !v[k]).map(k => LIB[k]).concat(accQ([...(p.role === 'C' ? S.t.qv : []), ...S.t.qp], v).filter(q => !v[q.k]).map(q => q.l)); if (l.length) miss.push(`${p.l} (${ficheName(p.f)}) : ${l.join(', ')}`); }
    const def = S.grav === 'COR' && sh.some(u => !u.pas) ? [...P.filter(p => p.role === 'C' && !accV(p, 'ETATV')).map(p => `Véhicule ${p.l} : état général`), 'Personne contrôlée et véhicule FVV : « non » au départ'] : [];
    const l = accQ(S.t.q, {}).filter(q => !G[q.k] && q.c !== 'oui' && q.k !== 'CIRC').map(q => q.l); if (l.length) miss.push(l.join(', ')); if (S.grav === 'COR' && !G.CIRC) miss.unshift('!Circonstances en rapport avec l\'accident'); if (S.grav === 'COR') miss.push('Auditions (105) : texte type à adapter', 'État physique et prise de sang (104)');
    const btn = $('#ls [data-a=gen]'); btn.disabled = true; btn.textContent = 'Préparation…';
    try { const D = S.t.docs[accDoc(P)], d = G.DATE ? G.DATE.slice(6) + G.DATE.slice(3, 5) + G.DATE.slice(0, 2) : '', files = [], main = sh.filter(u => !u.pas);
      if (main.length) files.push(mkFile(await fill(D, V, main.flatMap(u => u.p)), d, 'accident', S.grav === 'MAT' ? 'materiel' : 'corporel', ...P.map(p => p.f.nom || '')));
      for (const u of sh.filter(x => x.pas)) { const W2 = {...V}; pose(u.pas, 'X'); for (const k of Object.keys(V)) if (k.startsWith('X.')) W2[k] = V[k]; W2['X.LETTRE'] = u.pas.l; files.push(mkFile(await fill(S.t.docs.p104, W2, []), d, '104', u.pas.l, u.pas.f.nom || '')); }
      if (S !== me) return; retenir(S.t.q, G); S.out = {sh, miss, def, files}; }
    catch (e) { console.error(e); toast('Liasse impossible : ' + (e.message || 'erreur')); } if (S === me) view();
  }

  async function gen() {
    if (S.t.kind === 'acc') return genAcc();
    const me = S, sh = pris(), V = valeurs(), vis = visibles(V), miss = Object.keys(LIB).filter(k => !V[k]).map(k => LIB[k]), def = [], liste = new Set(S.t.set.filter(r => r.t[0] === 'L').flatMap(r => [...r.v.matchAll(/\{([^}|]+)/g)].map(m => m[1])));
    vis.filter(q => !V[q.k]).forEach(q => (liste.has(q.k) ? def : miss).push(q.l)); const h = sh.filter(u => S.t.heures.includes(u.id) && !V['H_' + u.id]).map(u => u.id); if (h.length) miss.push('Heure de début : ' + h.join(', ')); miss.push('Numéros de procédure, déclarations et heures de fin');
    const btn = $('#ls [data-a=gen]'); btn.disabled = true; btn.textContent = 'Préparation…';
    try { const b = await fill(S.t, V, sh.flatMap(u => u.p)); if (S !== me) return;
      retenir(S.t.q, V);
      const d = V.DATE ? V.DATE.slice(6) + V.DATE.slice(3, 5) + V.DATE.slice(0, 2) : ''; S.out = {sh: [{id: 'Saisie', l: 'page de saisie'}, ...sh], miss, def, files: [mkFile(b, d, V.PLAQUE.replace(/ \(.*$/, '') || V.NOM || 'liasse')]}; }
    catch (e) { console.error(e); toast('Liasse impossible : ' + (e.message || 'erreur')); } if (S === me) view();
  }
  async function mail() {
    const files = S.out.files;
    if (navigator.canShare?.({files})) { try { await navigator.share({files, title: files[0].name.replace(/\.docx$/, '')}); } catch (e) { if (e.name !== 'AbortError') toast('Partage impossible'); } return; }
    for (const file of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); } toast('Word téléchargé : joins-le à ton mail');
  }
  $('#ls').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !S) return; const d = b.dataset, flip = (s, v) => s.has(v) ? s.delete(v) : s.add(v);
    if (b.id === 'lsBack') { if (S.out) { S.out = null; return view(); } return close(); }
    if (d.a === 'gen') return gen(); if (d.a === 'mail') return mail(); if (d.a === 'edit') { S.out = null; return view(); }
    if (d.type) { S.t = PACK.types.find(t => t.id === d.type); S.off.clear(); } else if (d.grav) { S.grav = d.grav; S.off.clear(); } else if (d.oui) S.rep[d.oui] = S.rep[d.oui] ? '' : 1; else if (d.cas) flip(S.cas, d.cas); else if (d.bas) flip(S.bas, d.bas); else if (d.qui) { S.qui = d.qui; S.rep = {}; } else if (d.plus) { S.plus.add(d.plus); S.off.delete(d.plus); } else if (d.sh) { if (S.t.kind !== 'acc' && S.plus.has(d.sh) && !feuillets().find(u => u.id === d.sh).cas) S.plus.delete(d.sh); else flip(S.off, d.sh); } else return; view(); });
  $('#ls').addEventListener('change', async e => { if (!S) return; const r = e.target.dataset.role; if (r) { S.role[r] = e.target.value; if (e.target.value !== 'C') for (const f of S.L) if (S.role[f.id] === r) S.role[f.id] = veh(f) && !f.passager ? 'C' : 'P'; S.off.clear(); return view(); } const k = e.target.dataset.k; if (k) { S.rep[k] = e.target.value.trim(); if (k === 'CIRC') e.target.closest('label').classList.toggle('ok2', !!S.rep.CIRC); if (k === 'PROPRIETE' || /:VTYPE$/.test(k)) view(); return; }
    if (e.target.id === 'lsImp' && e.target.files[0]) { const me = S; try { const m = await packImport(e.target.files[0]); if (S === me) { depart(); view(); } toast(m); } catch (x) { toast('Import impossible : ' + (x.message || 'erreur')); } } });

  /* ---------- Accès : Envoyer › Liasse (feuille d'envoi, app.js), ou bas d'une fiche ouverte ---------- */
  { const base = openDetail; openDetail = async function (f, ...a) { const r = await base(f, ...a); if (DETAIL !== f.id) return r; $('#detLiasse')?.remove(); if (!window.cifIsDev?.()) return r;
    $('#detBody').insertAdjacentHTML('beforeend', '<button type="button" class="addveh" id="detLiasse" style="margin:8px 0 0;height:48px">Préparer une liasse</button>');
    $('#detLiasse').onclick = () => { const x = FICHES.find(y => y.id === DETAIL); if (x) open([x, ...FICHES.filter(y => y.passager && y.avec === x.id && y.status === x.status)]); }; return r; }; }
  { const base = lock; lock = function (...a) { close(); return base.apply(this, a); }; }
  window.cifLiasse = {open: L => open(L.slice().sort((a, b) => (a.dateHeure || '').localeCompare(b.dateHeure || '')))};
})();
