/* CIF 2.0 — liasse.js : « Préparer une liasse » (branche liasse, documents d'essai).
   Personnes choisies → accident ou immobilisation (un ou plusieurs cas) → feuillets → Word prérempli, modifiable → partage (Outlook).
   Tout est fait sur le téléphone : rien n'est envoyé ni gardé, le Word est oublié à la fermeture de l'écran ou au verrouillage.
   ATTENTION, dépôt public : les vraies liasses et le mémo des cas iront chiffrés dans le dépôt privé, jamais dans ce fichier ni dans liasses/.

   Un modèle est un .docx ordinaire : page de résumé dont chaque valeur est un signet (NOM, PRENOM…), puis des feuillets qui commencent
   par un titre portant un signet F_xxx et reprennent les valeurs par des champs REF. Le moteur remplit les signets et les champs, retire les
   feuillets inutiles et répète ceux qui valent pour chaque partie ou passager. */
(() => {
  /* ---------- Réglages d'essai ---------- */
  const T = {
    imo: {nom: 'Immobilisation', court: 'IMO', url: 'liasses/essai-imo.docx',
      cas: [['alc', 'Alcool', ['I01', 'I02', 'I03']], ['stup', 'Stupéfiants', ['I04', 'I05', 'I06']], ['npa', 'Défaut d\'assurance', ['I07', 'I08', 'I09']]],
      f: {I01: 'Alcool : PV de constatation', I02: 'Alcool : notification des résultats', I03: 'Alcool : fiche d\'immobilisation', I04: 'Stupéfiants : PV de constatation', I05: 'Stupéfiants : notification des résultats', I06: 'Stupéfiants : fiche d\'immobilisation', I07: 'Assurance : PV de non-présentation', I08: 'Assurance : avis au propriétaire', I09: 'Assurance : fiche d\'immobilisation'}},
    acc: {nom: 'Accident', court: 'ACCIDENT', url: 'liasses/essai-accident.docx',
      f: {A01: 'Constatations', A02: 'Identité et véhicule', A03: 'Dépistages', 104: 'Passager', A04: 'Mesures prises'}}
  };
  const RES = ['Négatif', 'Positif', 'Refus'], VIDE = '……';
  /* ce qu'il faut demander : clé, libellé, choix (sinon texte ou heure), cas concernés */
  const Q = {
    alc: [['ALC_H', 'Alcool : heure du test', 'time'], ['ALC_R', 'Alcool : résultat']],
    stup: [['STUP_H', 'Stupéfiants : heure du test', 'time'], ['STUP_R', 'Stupéfiants : résultat', RES]],
    npa: [['ASSUREUR', 'Compagnie déclarée']],
    imo: [['IMMO', 'Lieu d\'immobilisation', ['Sur place', 'Fourrière']]],
    acc: [['ECLAIRAGE', 'Éclairage', ['Plein jour', 'Nuit, éclairage public allumé', 'Nuit sans éclairage', 'Aube ou crépuscule']], ['CHAUSSEE', 'État de la chaussée', ['Sèche', 'Mouillée', 'Grasse', 'En travaux']], ['METEO', 'Temps', ['Clair', 'Couvert', 'Pluie', 'Brouillard']], ['MESURES', 'Mesures de sécurité']],
    veh: [['LEVIER', 'Levier de vitesse', ['Point mort', '1re', '2e', '3e', '4e', '5e', '6e', 'Marche arrière', 'Position P', 'Position D']]]
  };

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
  const tag = (el, n) => [...el.getElementsByTagNameNS(W, n)], at = (el, n) => el.getAttributeNS(W, n);
  const okx = s => String(s).replace(/[^\t\n\x20-\uD7FF\uE000-\uFFFD]/g, '');
  /* écrit la valeur dans un passage : garde la mise en forme du premier morceau ; une valeur absente est surlignée en jaune */
  function put(run, val) {
    const D = run.ownerDocument, mk = n => D.createElementNS(W, 'w:' + n); [...run.childNodes].forEach(x => { if (x.localName !== 'rPr') x.remove(); });
    okx(val || VIDE).split('\n').forEach((l, i) => { if (i) run.append(mk('br')); const t = mk('t'); t.setAttributeNS(XML, 'xml:space', 'preserve'); t.textContent = l; run.append(t); });
    if (!val) { let p = run.firstChild; if (p?.localName !== 'rPr') { p = mk('rPr'); run.prepend(p); } const h = mk('highlight'); h.setAttributeNS(W, 'w:val', 'yellow'); const after = [...p.childNodes].find(x => ['u', 'effect', 'bdr', 'shd', 'fitText', 'vertAlign', 'rtl', 'cs', 'em', 'lang'].includes(x.localName)); p.insertBefore(h, after || null); }
  }
  /* champs REF d'un bloc ; plain : la valeur devient du texte simple (feuillet répété : elle ne vient plus de la page de résumé) */
  function refs(el, V, plain) {
    for (const p of [el.localName === 'p' ? el : null, ...tag(el, 'p')].filter(Boolean)) {
      let st = 0, name = '', res = [], ctl = [];
      for (const r of [...p.childNodes].filter(x => x.localName === 'r')) {
        const fc = tag(r, 'fldChar')[0], t = fc && at(fc, 'fldCharType');
        if (t === 'begin') { st = 1; name = ''; res = []; ctl = [r]; } else if (!st) continue;
        else if (t === 'separate') { st = 2; ctl.push(r); }
        else if (t === 'end') { ctl.push(r); st = 0; const m = /^\s*REF\s+(\w+)/.exec(name); if (m && m[1] in V && res[0]) { put(res[0], V[m[1]]); res.slice(1).forEach(x => x.remove()); if (plain) ctl.forEach(x => x.remove()); } }
        else if (st === 1) { name += tag(r, 'instrText').map(x => x.textContent).join(''); ctl.push(r); } else res.push(r);
      }
    }
  }
  function marks(doc, V) {
    for (const b of tag(doc, 'bookmarkStart')) { const n = at(b, 'name'); if (!(n in V)) continue; let x = b.nextSibling, first = null; while (x && !(x.localName === 'bookmarkEnd' && at(x, 'id') === at(b, 'id'))) { const nx = x.nextSibling; if (x.localName === 'r') { if (first) x.remove(); else first = x; } x = nx; } if (first) put(first, V[n]); }
  }
  /* plan : [[feuillet, valeurs propres ou null, complément du titre]…] dans l'ordre voulu */
  async function fill(url, V, plan) {
    const r = await fetch(url); if (!r.ok) throw new Error('Modèle introuvable'); const files = await unzip(await r.arrayBuffer()), F = files.find(x => x[0] === 'word/document.xml');
    const doc = new DOMParser().parseFromString(new TextDecoder().decode(F[1]), 'application/xml'), body = tag(doc, 'body')[0], blocs = {}; let cur = '';
    for (const el of [...body.childNodes]) { if (el.localName === 'sectPr') { cur = ''; continue; } const m = tag(el, 'bookmarkStart').map(b => at(b, 'name')).find(n => /^F_/.test(n)); if (m) cur = m.slice(2); if (cur) { (blocs[cur] ||= []).push(el); el.remove(); } }
    marks(doc, V); [...body.childNodes].forEach(el => el.nodeType === 1 && refs(el, V, false));
    const end = [...body.childNodes].find(x => x.localName === 'sectPr') || null, seen = new Set();
    for (const [id, own, plus] of plan) { if (!blocs[id]) throw new Error(`Feuillet ${id} absent du modèle`);
      blocs[id].forEach((el, i) => { const c = el.cloneNode(true); refs(c, own ? {...V, ...own} : V, !!own);
        if (!i && plus) { const t = tag(c, 't').pop(); if (t) t.textContent += plus; }
        if (seen.has(id)) { const ids = new Set(tag(c, 'bookmarkStart').map(b => at(b, 'id'))); [...tag(c, 'bookmarkStart'), ...tag(c, 'bookmarkEnd')].forEach(b => ids.has(at(b, 'id')) && b.remove()); }   // un signet ne peut exister qu'une fois
        body.insertBefore(c, end); }); seen.add(id); }
    F[1] = new TextEncoder().encode(new XMLSerializer().serializeToString(doc)); return zip(files);
  }

  /* ---------- Valeurs tirées des fiches ---------- */
  const veh = f => (f.passager && f.vehRef) || (f.vehicules || []).find(v => v.plaque || v.marque) || null;
  const pers = f => { const v = veh(f); return {
    NOM: (f.nom || '').toUpperCase(), PRENOM: f.prenom, NAISSANCE: f.dateNaissance, LIEU_NAISSANCE: f.lieuNaissance, NATIONALITE: f.nationalite, FILIATION: f.filiation, ADRESSE: f.adresse, TELEPHONE: f.telephone, PROFESSION: f.profession, EMPLOYEUR: f.employeur,
    PIECE: f.docMode === 'Sur dires' ? 'Sur dires' : [docLabel(f), f.docNumero && 'n° ' + f.docNumero].filter(Boolean).join(' '), VEHICULE: v ? [v.marque, v.modele, v.couleur].filter(Boolean).join(' ') : '', PLAQUE: v?.plaque ? `${v.plaque} (${v.pays || 'F'})` : '',
    ALC_H: f.alcHeure, ALC_R: [f.alcRes, f.alcTaux && taux(f.alcTaux)].filter(Boolean).join(', '), STUP_H: f.stupHeure, STUP_R: f.stupRes}; };
  const quand = f => { const d = f.dateHeure || ''; return {DATE: d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '', HEURE: d.slice(11, 16), LIEU: f.lieuControle || ''}; };

  /* ---------- Écran ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style>
#ls .body{padding:12px 16px 24px} #ls h3{margin:20px 0 8px;font-size:15px;color:var(--muted);font-weight:600} #ls .test{padding:9px 12px;border-radius:10px;border:1px solid #d9a13b;font-size:14px}
#ls .duo{display:flex;gap:10px} #ls .duo button{flex:1;min-height:64px;font-size:17px;font-weight:700} #ls .opt{border:1px solid var(--line);border-radius:12px;background:var(--card);color:inherit;font:inherit}
#ls .opt.on{border-color:#4d8dff;box-shadow:inset 0 0 0 1px #4d8dff;background:rgba(77,141,255,.16)} #ls .lig{display:flex;align-items:center;gap:12px;width:100%;min-height:50px;padding:8px 14px;margin-bottom:8px;text-align:left}
#ls .lig span{flex:1;min-width:0} #ls .lig small{display:block;color:var(--muted);font-size:13px} #ls .lig i{flex:0 0 22px;height:22px;border-radius:6px;border:2px solid var(--border);font-style:normal;display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1} #ls .lig.on i{background:#2f6fe0;border-color:#2f6fe0;color:#fff} #ls .lig.rd i{border-radius:50%}
#ls .pers{padding:10px 14px;margin-bottom:8px;border:1px solid var(--line);border-radius:12px;background:var(--card)} #ls .pers b{display:block;margin-bottom:7px}
#ls select,#ls input{width:100%;min-height:46px;box-sizing:border-box;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--field);color:inherit;font:inherit;font-size:16px} #ls label{display:block;margin:0 0 10px;font-size:14px;color:var(--muted)} #ls label>*{margin-top:4px;color:var(--text)}
#ls .ok{text-align:center;padding:22px 10px 6px} #ls .ok svg{display:block;margin:0 auto} #selBar button{font-size:15px;padding:0 4px;white-space:nowrap} #ls .ok b{display:block;font-size:19px;margin-top:10px;overflow-wrap:anywhere} #ls ul{margin:6px 0;padding-left:20px;line-height:1.55} #ls footer .btn{flex:1} #ls footer .btn.go{background:#2f6fe0;color:#fff} #ls footer .btn:disabled{opacity:.4} #ls footer .btn.sec{background:none;border:1px solid var(--line);color:inherit}
html.jour #ls .test{background:#fff6e0}
</style>`);
  $('#detail').insertAdjacentHTML('afterend', `<div id="ls" class="sheet hidden"><div class="top"><button class="ib" id="lsBack" aria-label="Retour">${$('#detBack').innerHTML}</button><h2>Préparer une liasse</h2></div><div class="body"></div><footer class="actbar"></footer></div>`);
  let S = null;   // {L: fiches, type, qui, cas:Set, off:Set, rep:{clé: valeur}, role:{id: 'C'|'P'|'<id du conducteur>'}, out}
  const close = () => { S = null; $('#ls').classList.add('hidden'); $('#ls .body').innerHTML = $('#ls footer').innerHTML = ''; };
  function open(L) {
    if (!L.length) return; S = {L, type: '', qui: L[0].id, cas: new Set(), off: new Set(), rep: {}, role: {}, out: null};
    for (const f of L) S.role[f.id] = f.passager && L.some(x => x.id === f.avec) ? f.avec : veh(f) ? 'C' : 'P';
    if (L.some(f => f.accident) || L.length > 1) S.type = 'acc';
    $('#ls').classList.remove('hidden'); $('#ls .body').scrollTop = 0; view();
  }
  const parties = () => { const P = S.L.filter(f => 'CP'.includes(S.role[f.id])); return P.map((f, i) => [String.fromCharCode(65 + i), f]); };
  const who = () => S.L.find(f => f.id === S.qui);
  const titre = () => { if (S.type === 'imo') return T.imo.cas.filter(c => S.cas.has(c[0])).map(c => c[1]).join(', '); const p = parties(), n = p.filter(([, f]) => S.role[f.id] === 'P').length; return `Corporel ${p.length} partie${p.length > 1 ? 's' : ''}${n ? `, dont ${n} piéton${n > 1 ? 's' : ''}` : ''}`; };
  /* questions affichées : [clé de réponse, libellé, choix, valeur déjà connue] */
  function asks() {
    if (S.type === 'imo') { const v = pers(who()); return ['alc', 'stup', 'npa'].filter(k => S.cas.has(k)).flatMap(k => Q[k]).concat(S.cas.size ? Q.imo : []).map(([k, l, c]) => [k, l, c, v[k] || '']); }
    const out = Q.acc.map(([k, l, c]) => [k, l, c, '']);
    for (const [a, f] of parties()) if (S.role[f.id] === 'C') { const v = pers(f); for (const [k, l, c] of [...Q.veh, ...Q.alc, ...Q.stup]) out.push([`${k}:${f.id}`, `Véhicule ${a}, ${l[0].toLowerCase() + l.slice(1)}`, c, v[k] || '']); }
    return out;
  }
  const rep = (k, known) => S.rep[k] ?? known ?? '';
  /* feuillets possibles : [identifiant unique, feuillet, libellé, valeurs propres, complément du titre] */
  function sheets() {
    const t = T[S.type]; if (S.type === 'imo') { const w = new Set(t.cas.filter(c => S.cas.has(c[0])).flatMap(c => c[2])); return Object.keys(t.f).filter(k => w.has(k)).map(k => [k, k, t.f[k], null, '']); }
    const P = parties(), own = (a, f, q) => { const v = pers(f), o = {...v, LETTRE: a, QUALITE: q}; for (const k of ['LEVIER', 'ALC_H', 'ALC_R', 'STUP_H', 'STUP_R']) o[k] = rep(`${k}:${f.id}`, v[k]); if (q === 'Piéton') o.VEHICULE = o.PLAQUE = o.LEVIER = 'Sans objet'; return o; }, out = [['A01', 'A01', t.f.A01, null, '']];
    for (const [a, f] of P) { const c = S.role[f.id] === 'C'; out.push(['A02' + f.id, 'A02', `${a} : ${ficheName(f)}`, own(a, f, c ? 'Conducteur' : 'Piéton'), a]); if (c) out.push(['A03' + f.id, 'A03', `Dépistages ${a} : ${ficheName(f)}`, own(a, f, 'Conducteur'), ` ${a}`]);
      for (const x of S.L) if (S.role[x.id] === f.id) out.push(['104' + x.id, '104', `Passager ${a} : ${ficheName(x)}`, own(a, x, 'Passager'), ` ${a}`]); }
    out.push(['A04', 'A04', t.f.A04, null, '']); return out;
  }
  function view() {
    const B = $('#ls .body'), F = $('#ls footer'), y = B.scrollTop;
    if (S.out) { B.innerHTML = `<div class="ok"><svg viewBox="0 0 24 24" width="54" height="54" fill="none" stroke="#3ccf4e" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.5 3 3 6-6.5"/></svg><b>${esc(S.out.file.name)}</b></div>
      <h3>Dans ce Word</h3><ul><li>Page de résumé</li>${S.out.sh.map(s => `<li>${esc(s[1])} · ${esc(s[2])}</li>`).join('')}</ul>${S.out.miss.length ? `<h3>À compléter à la main (en jaune dans le Word)</h3><ul>${S.out.miss.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : ''}`;
      F.innerHTML = '<button type="button" class="btn sec" data-a="edit">Modifier</button><button type="button" class="btn go" data-a="mail">Envoyer par mail</button>'; B.scrollTop = 0; return; }
    const imo = S.type === 'imo', ready = S.type && (!imo || S.cas.size), sh = ready ? sheets() : [], n = sh.filter(s => !S.off.has(s[0])).length;
    B.innerHTML = `<div class="test">Version d'essai : documents inventés, sans valeur.</div><h3>Quelle liasse ?</h3><div class="duo">${['acc', 'imo'].map(k => `<button type="button" class="opt${S.type === k ? ' on' : ''}" data-type="${k}">${T[k].nom}</button>`).join('')}</div>
      ${!S.type ? '' : imo ? (S.L.length > 1 ? `<h3>Pour qui ?</h3>${S.L.map(f => `<button type="button" class="opt lig rd${S.qui === f.id ? ' on' : ''}" data-qui="${esc(f.id)}"><i>${S.qui === f.id ? '✓' : ''}</i><span>${esc(ficheName(f))}</span></button>`).join('')}` : `<h3>Personne</h3><div class="pers">${esc(ficheName(S.L[0]))}</div>`)
        + `<h3>Quel cas ? (un ou plusieurs)</h3>${T.imo.cas.map(([k, l, f]) => `<button type="button" class="opt lig${S.cas.has(k) ? ' on' : ''}" data-cas="${k}"><i>${S.cas.has(k) ? '✓' : ''}</i><span>${esc(l)}<small>${f.join(', ')}</small></span></button>`).join('')}`
        : `<h3>${esc(titre())}</h3>${S.L.map(f => { const p = parties().find(([, x]) => x === f), C = S.L.filter(x => x !== f && S.role[x.id] === 'C'); return `<div class="pers"><b>${p ? p[0] + ' : ' : ''}${esc(ficheName(f))}</b><select data-role="${esc(f.id)}" aria-label="Rôle">${[['C', 'Conducteur'], ['P', 'Piéton'], ...C.map(x => [x.id, 'Passager de ' + ficheName(x)])].map(([v, l]) => `<option value="${esc(v)}"${S.role[f.id] === v ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`; }).join('')}`}
      ${ready ? `<h3>À compléter (facultatif)</h3>${asks().map(([k, l, c, v]) => { const x = rep(k, v); return `<label>${esc(l)}${Array.isArray(c) ? `<select data-k="${esc(k)}"><option value="">Non renseigné</option>${[...new Set([...c, x].filter(Boolean))].map(o => `<option${o === x ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>` : `<input data-k="${esc(k)}" type="${c || 'text'}" value="${esc(x)}" autocomplete="off">`}</label>`; }).join('')}
      <h3>Feuillets</h3>${sh.map(s => { const on = !S.off.has(s[0]); return `<button type="button" class="opt lig${on ? ' on' : ''}" data-sh="${esc(s[0])}"><i>${on ? '✓' : ''}</i><span>${esc(s[1])}<small>${esc(s[2])}</small></span></button>`; }).join('')}` : ''}`;
    F.innerHTML = `<button type="button" class="btn go" data-a="gen"${n ? '' : ' disabled'}>${n ? `Générer la liasse (${n} feuillet${n > 1 ? 's' : ''})` : 'Générer la liasse'}</button>`; B.scrollTop = y;
  }
  async function gen() {
    const me = S, sh = sheets().filter(s => !S.off.has(s[0])), first = S.type === 'imo' ? who() : S.L[0], V = {CAS: titre(), ...quand(first)}, miss = [];
    if (S.type === 'imo') { const v = pers(first), k = new Set(asks().map(a => a[0])); Object.assign(V, v); for (const x of ['ALC_H', 'ALC_R', 'STUP_H', 'STUP_R', 'ASSUREUR', 'IMMO']) V[x] = k.has(x) ? rep(x, v[x]) : 'Sans objet'; }
    else { for (const [k] of Q.acc) V[k] = rep(k); V.PARTIES = [...parties().map(([a, f]) => `${a} : ${ficheName(f)} (${S.role[f.id] === 'C' ? 'conducteur' : 'piéton'})`), ...S.L.filter(f => !'CP'.includes(S.role[f.id])).map(f => `${ficheName(f)} (passager de ${ficheName(S.L.find(x => x.id === S.role[f.id]))})`)].join('\n'); }
    const LIB = {NOM: 'Nom', PRENOM: 'Prénom', NAISSANCE: 'Date de naissance', LIEU_NAISSANCE: 'Lieu de naissance', NATIONALITE: 'Nationalité', FILIATION: 'Filiation', ADRESSE: 'Adresse', TELEPHONE: 'Téléphone', PROFESSION: 'Profession', EMPLOYEUR: 'Employeur', PIECE: 'Pièce d\'identité', VEHICULE: 'Véhicule', PLAQUE: 'Immatriculation', DATE: 'Date', HEURE: 'Heure', LIEU: 'Lieu'};
    const vides = (v, w) => { const l = Object.keys(LIB).filter(k => k in v && !v[k]).map(k => LIB[k]); if (l.length) miss.push((w ? w + ' : ' : '') + l.join(', ')); };
    if (S.type === 'imo') vides(V, ''); else { vides({DATE: V.DATE, HEURE: V.HEURE, LIEU: V.LIEU}, ''); for (const f of S.L) { const v = pers(f); if (S.role[f.id] !== 'C') { delete v.VEHICULE; delete v.PLAQUE; } vides(v, ficheName(f)); } }
    asks().forEach(([k, l, , v]) => { if (!rep(k, v)) miss.push(l); });
    const btn = $('#ls [data-a=gen]'); btn.disabled = true; btn.textContent = 'Préparation…';
    try { const b = await fill(T[S.type].url, V, sh.map(s => [s[1], s[3], s[4]])); if (S !== me) return;
      S.out = {sh, miss, file: new File([b], `Liasse ${T[S.type].court} ${(first.nom || 'sans nom').toUpperCase().replace(/[^\p{L}\d -]/gu, '')} ${(first.dateHeure || '').slice(0, 10)}.docx`, {type: b.type})}; }
    catch (e) { console.error(e); toast('Liasse impossible : ' + (e.message || 'erreur')); } if (S === me) view();
  }
  async function mail() {
    const file = S.out.file;
    if (navigator.canShare?.({files: [file]})) { try { await navigator.share({files: [file], title: file.name.replace(/\.docx$/, '')}); } catch (e) { if (e.name !== 'AbortError') toast('Partage impossible'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); toast('Word téléchargé : joins-le à ton mail');
  }
  $('#ls').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !S) return; const d = b.dataset, flip = (s, v) => s.has(v) ? s.delete(v) : s.add(v);
    if (b.id === 'lsBack') { if (S.out) { S.out = null; return view(); } return close(); }
    if (d.a === 'gen') return gen(); if (d.a === 'mail') return mail(); if (d.a === 'edit') { S.out = null; return view(); }
    if (d.type) { S.type = d.type; S.off.clear(); } else if (d.cas) flip(S.cas, d.cas); else if (d.qui) { S.qui = d.qui; S.rep = {}; } else if (d.sh) flip(S.off, d.sh); else return; view(); });
  $('#ls').addEventListener('change', e => { const d = e.target.dataset; if (!S) return; if (d.k) S.rep[d.k] = e.target.value.trim();
    if (d.role) { S.role[d.role] = e.target.value; if (e.target.value !== 'C') for (const f of S.L) if (S.role[f.id] === d.role) S.role[f.id] = veh(f) && !f.passager ? 'C' : 'P'; S.off.clear(); view(); } });

  /* ---------- Accès : barre de sélection et fiche ouverte ---------- */
  $('#selSend').insertAdjacentHTML('beforebegin', '<button type="button" id="selLiasse">Liasse</button>');
  $('#selLiasse').onclick = () => { const L = FICHES.filter(f => SEL?.has(f.id)).sort((a, b) => (a.dateHeure || '').localeCompare(b.dateHeure || '')); if (!L.length) return toast('Sélectionne d\'abord les personnes concernées'); open(L); };
  { const base = render; render = function (...a) { const r = base.apply(this, a); $('#selLiasse').disabled = !SEL?.size; return r; }; }
  { const base = openDetail; openDetail = async function (f, ...a) { const r = await base(f, ...a); if (DETAIL !== f.id) return r; $('#detLiasse')?.remove();
    $('#detBody').insertAdjacentHTML('beforeend', '<button type="button" class="addveh" id="detLiasse" style="margin:8px 0 0;height:48px">Préparer une liasse</button>');
    $('#detLiasse').onclick = () => { const x = FICHES.find(y => y.id === DETAIL); if (x) open([x, ...FICHES.filter(y => y.passager && y.avec === x.id && y.status === x.status)]); }; return r; }; }
  { const base = lock; lock = function (...a) { close(); return base.apply(this, a); }; }
  window.cifLiasse = {fill};
})();
