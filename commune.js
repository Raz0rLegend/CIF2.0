'use strict';
/* CIF 2.0 — v3.1.0 : commune.js, la diffusion de recherche commune avec SERVICE 2.0.
   • La liste commune (personnes : nom, prénom, date de naissance ; véhicules) se saisit dans SERVICE 2.0. CIF la lit avec
     sa liaison SERVICE 2.0 (planning chiffré avec le code maître), la garde sur le téléphone et déclenche les mêmes alertes
     rouges que pour ma liste. CIF n'envoie toujours rien sur internet.
   • Ma liste locale reste telle quelle, photos comprises : une personne présente dans les deux n'apparaît qu'une fois,
     avec ma photo.
   • « Partager la fiche complète » (sur une fiche) : un fichier chiffré avec le code maître, photo comprise, à envoyer
     par AirDrop, Teams, mail… Le collègue l'ouvre avec « Importer une fiche reçue » : la photo va d'un téléphone à l'autre
     sans passer par GitHub. Sans le code maître, le fichier est illisible.
   • « Verser ma liste » : le même fichier, photos réduites (240 × 300), pour l'importer dans SERVICE 2.0 (Diffusions › Importer).
   • v3.1.1 : les photos de la liste commune (fichiers chiffrés à part dans SERVICE 2.0) sont téléchargées une fois et gardées chiffrées. */
try {
(()=>{
  const sh = document.getElementById('diffusion'); if (!sh) return;
  const SVC_URL = 'https://raz0rlegend.github.io/SERVICE2.0/#diffusions';
  ICON.share = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>';
  const pk = s => String(s||'').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const linked = () => !!(window.cifS2Id && window.cifS2Id());
  const hm = ts => ts ? new Date(ts).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'}) : '';
  const dayFR = ts => { const d = new Date(ts), t = new Date(); return d.toDateString() === t.toDateString() ? `à ${hm(ts)}` : `le ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')} à ${hm(ts)}`; };
  const u8b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const b64u8 = b => Uint8Array.from(atob(b), c=>c.charCodeAt(0));

  document.head.insertAdjacentHTML('beforeend', `<style>
#comBox{margin:10px 0 6px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.03)}
#comBox .st{font-size:13px;color:var(--muted);line-height:1.35}
#comBox .st b{color:inherit}
#comBox .cb{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}
#comBox .cb button{border:1px solid #444;background:#202020;color:inherit;border-radius:10px;padding:9px 6px;font-size:13.5px;line-height:1.2}
#comBox .cb button.wide{grid-column:1/-1}
.drow .ctag{display:inline-block;margin-top:2px;font-size:11.5px;opacity:.85}
.drow.com{opacity:.92}
html.jour #comBox{background:rgba(0,0,0,.03)} html.jour #comBox .cb button{background:#f4f4f4;border-color:#ccc}
</style>`);

  const box = document.createElement('div'); box.id = 'comBox';
  const tabs = sh.querySelector('#diffTabs'), body = sh.querySelector('.body');
  if (tabs) tabs.insertAdjacentElement('afterend', box); else body.prepend(box);
  box.insertAdjacentHTML('afterend', '<input type="file" id="comFile" hidden>');

  function paint(){
    const S = window.cifShared ? window.cifShared() : {p:[], v:[], ts:0};
    const st = !linked() ? '<b>Liste commune</b> : relie CIF à SERVICE 2.0 (menu › SERVICE 2.0) pour la recevoir.'
      : S.ts ? `<b>Liste commune</b> : ${S.p.length} personne${S.p.length > 1 ? 's' : ''} · ${S.v.length} véhicule${S.v.length > 1 ? 's' : ''} · à jour ${dayFR(S.ts)}`
      : '<b>Liste commune</b> : en cours de téléchargement…';
    const w = !!window.cifComCanWrite?.();
    box.innerHTML = `<div class="st">${st}<br>${w ? 'Ajoute directement dans la liste commune (choix « Liste commune » sous le formulaire) ; la corbeille d\'une fiche commune la retire pour tout le monde. Tes fiches « Ce téléphone seulement » ne quittent pas le téléphone.' : 'Pour ajouter et retirer dans la liste commune, active l\'accès aux données (menu › SERVICE 2.0, QR code d\'accès). Tes fiches restent sur ce téléphone, photos comprises.'}</div>
      <div class="cb">${w ? '' : '<button type="button" data-cm="open">Gérer la liste commune</button>'}<button type="button" data-cm="imp"${w ? ' class="wide"' : ''}>Importer une fiche reçue</button>
      <button type="button" data-cm="pour" class="wide">Verser ma liste dans la liste commune</button></div>`;
  }
  /* v3.1.1 : photos de la liste commune, téléchargées une seule fois puis gardées chiffrées avec les autres photos du téléphone
     (LEARN.comPh : identifiant SERVICE → photo locale). Une photo retirée de la liste commune est effacée du téléphone. */
  let phBusy = false;
  async function syncPhotos(){
    if (phBusy || typeof KEY === 'undefined' || !KEY || !window.cifS2Photo) return;
    phBusy = true;
    try {
      const S = window.cifShared(), want = new Set(S.p.flatMap(x => [x.ph, ...(x.phs || [])]).filter(Boolean)), map = LEARN.comPh ||= {}; let ch = false;
      for (const id of Object.keys(map)) if (!want.has(id) && S.ts) { await removePhoto(map[id]).catch(()=>{}); delete map[id]; ch = true; }
      for (const id of want) {
        if (map[id]) continue;
        let b = null; try { b = await window.cifS2Photo(id); } catch {}
        if (!b) continue;
        map[id] = await savePhoto(new Blob([b], {type:'image/jpeg'})); ch = true;
      }
      if (ch) { await saveLearn().catch(()=>{}); (window.cifDiffLists || []).forEach(f => { try { f(); } catch {} }); }
    } finally { phBusy = false; }
  }
  // photo réduite (240 × 300, JPEG) pour verser dans la liste commune
  const shrink = buf => new Promise(res => {
    const u = URL.createObjectURL(new Blob([buf], {type:'image/jpeg'})), im = new Image();
    im.onload = () => { const W = 240, H = 300, r = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(u); res(cv.toDataURL('image/jpeg', 0.6).split(',')[1]); };
    im.onerror = () => { URL.revokeObjectURL(u); res(null); }; im.src = u;
  });
  window.cifDiffChanged = () => { paint(); syncPhotos(); (window.cifDiffLists || []).forEach(f => { try { f(); } catch {} }); try { if (typeof KEY !== 'undefined' && KEY) render(); } catch {} };

  // clé capable de chiffrer : une liaison faite avant la v3.1.0 demande le code maître une fois
  async function ensureEnc(){
    if (!linked()) { toast('Relie d\'abord CIF à SERVICE 2.0 (menu › SERVICE 2.0)'); return false; }
    if (window.cifS2CanEnc()) return true;
    const code = prompt('Code maître (demandé une seule fois) pour chiffrer les fiches que tu partages :');
    if (!code) return false;
    try { await window.cifS2Upgrade(code); return true; }
    catch (e) { toast(/incorrect|essai/.test(e.message) ? e.message : 'Vérification impossible (réseau ?)'); return false; }
  }
  async function shareFile(doc, name, title){
    const file = new File([JSON.stringify(doc)], name, {type:'application/json'});
    if (navigator.canShare && navigator.canShare({files:[file]})) {
      try { await navigator.share({files:[file], title}); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  }

  // sur une fiche de ma liste : fiche complète, photo comprise
  window.cifDiffShare = async list => {
    if (!await ensureEnc()) return;
    const p = [];
    for (const d of list) {
      const x = {nom:d.nom||'', prenom:d.prenom||'', dn:d.dn||'', motif:d.motif||'', end:d.end||'', le:d.le||''}, P = d.photos && d.photos.length ? d.photos : d.photo ? [d.photo] : [];
      x.photos = []; x.ia = []; for (const id of P) { try { const b = await photoBuf(id); if (b) { if ((d.ia || []).includes(id)) x.ia.push(x.photos.length); x.photos.push(u8b64(new Uint8Array(b))); } } catch {} }
      if (!x.ia.length) delete x.ia;   // v3.6.3 : positions des photos IA
      if (x.photos.length) x.photo = x.photos[0]; else delete x.photos;   // « photo » : lisible par les CIF plus anciens
      p.push(x);
    }
    const doc = await window.cifS2Enc({kind:'cif-diffusion', v:1, at:Date.now(), by:window.cifS2Id(), p, v:[]});
    await shareFile(doc, 'Fiche diffusion CIF.json', 'Fiche diffusion (chiffrée)');
  };

  /* v3.2.0 : une personne vers la liste commune, photo réduite (240 × 300) ; la photo locale sert de copie de la photo commune */
  /* v3.6.0 : plusieurs photos ; r.kept : photos locales devenues la copie d'une photo commune (own) */
  async function b64s(locals, flags){ const L = [], B = [], F = []; for (const [i, id] of locals.entries()) { try { const b = await photoBuf(id); const x = b && await shrink(b); if (x) { L.push(id); B.push(x); F.push(!!(flags && flags[i])); } } catch {} } return {L, B, F}; }
  async function comSaveP(d, localPh, own, iaFlags){   // own : les photos locales n'appartiennent à aucune fiche locale → elles deviennent la copie des photos communes
    const loc = (Array.isArray(localPh) ? localPh : [localPh]).filter(Boolean), {L, B, F} = await b64s(loc, iaFlags || loc.map(id => (d.ia || []).includes(id)));
    const r = await window.cifComAddP({nom:d.nom || '', prenom:d.prenom || '', dn:d.dn || '', motif:d.motif || '', end:d.end || '', le:d.le || ''}, B, F);
    if (r) r.kept = [];
    if (r && r.ids && own) { const map = LEARN.comPh ||= {}; r.ids.forEach((ph, i) => { if (L[i]) { map[ph] = L[i]; r.kept.push(L[i]); } }); await saveLearn().catch(()=>{}); }
    return r;
  }
  window.cifComSaveP = comSaveP;
  window.cifComSavePUpd = async (id, x, addLocal, delPh, iaKeep, iaAdd) => {
    const {L, B, F} = await b64s(addLocal || [], iaAdd);
    const r = await window.cifComUpdP(id, x, B, delPh, iaKeep, F);
    const map = LEARN.comPh ||= {}; r.ids.forEach((ph, i) => { if (L[i]) map[ph] = L[i]; });
    for (const id2 of addLocal || []) if (!L.includes(id2)) await removePhoto(id2).catch(()=>{});
    await saveLearn().catch(()=>{});
    return r;
  };
  box.addEventListener('click', async e => {
    const a = e.target.closest('[data-cm]')?.dataset.cm; if (!a) return;
    if (a === 'open') { window.open(SVC_URL, '_blank'); return; }
    if (a === 'imp') { if (!linked()) return toast('Relie d\'abord CIF à SERVICE 2.0 (menu › SERVICE 2.0)'); document.getElementById('comFile').click(); return; }
    if (a === 'pour') {
      const S = window.cifShared();
      /* v3.1.7 : une personne déjà dans la liste commune mais sans photo est reversée si ce téléphone a sa photo */
      const P0 = (LEARN.diff || []).filter(d => diffOn(d) && d.nom && d.prenom && (!S.p.some(x => sameP(d, x)) || (d.photo && S.p.some(x => sameP(d, x) && !x.ph))));
      const v = (LEARN.diffVeh || []).filter(d => diffOn(d) && pk(d.plaque).length >= 3 && !S.v.some(x => pk(x.plaque) === pk(d.plaque))).map(d => ({type:d.type||'VL', plaque:d.plaque, pays:d.pays||'F', desc:d.desc||'', motif:d.motif||'', le:d.le||'', end:d.end||''}));
      if (!P0.length && !v.length) return toast('Tout ta liste figure déjà dans la liste commune');
      const nph = P0.filter(d => d.photo).length;
      /* v3.2.0 : liaison active avec le jeton d'accès → envoi direct dans la liste commune, sans fichier */
      if (window.cifComCanWrite?.()) {
        if (!await ask(`Envoyer ${P0.length} personne${P0.length > 1 ? 's' : ''}${nph ? ` (dont ${nph} avec photo réduite)` : ''} et ${v.length} véhicule${v.length > 1 ? 's' : ''} dans la liste commune ?`, 'Envoyer', false)) return;
        let n = 0, err = 0;
        for (const d of P0) { try { toast(`Envoi… ${++n}/${P0.length + v.length}`); await comSaveP(d, d.photos && d.photos.length ? d.photos : d.photo); } catch { err++; } }
        for (const x of v) { try { toast(`Envoi… ${++n}/${P0.length + v.length}`); await window.cifComAddV(x); } catch { err++; } }
        window.cifDiffChanged?.(); toast(err ? `${err} envoi${err > 1 ? 's' : ''} en échec (réseau ?) : réessaie` : 'Liste commune mise à jour'); return;
      }
      if (!await ask(`Créer le fichier chiffré (${P0.length} personne${P0.length > 1 ? 's' : ''}${nph ? ` dont ${nph} avec photo réduite` : ''}, ${v.length} véhicule${v.length > 1 ? 's' : ''}) à importer dans SERVICE 2.0 › Diffusions de recherche ?`, 'Créer', false)) return;
      if (!await ensureEnc()) return;
      const p = [];
      for (const d of P0) { const x = {nom:d.nom, prenom:d.prenom, dn:d.dn||'', motif:d.motif||'', end:d.end||'', le:d.le||''}; if (d.photo) { try { const b = await photoBuf(d.photo); if (b) x.photo = await shrink(b); } catch {} } if (!x.photo) delete x.photo; p.push(x); }
      const doc = await window.cifS2Enc({kind:'cif-diffusion', v:1, at:Date.now(), by:window.cifS2Id(), p, v});
      await shareFile(doc, 'Diffusions CIF vers SERVICE.json', 'Diffusions à verser (chiffré)');
      toast('Ouvre SERVICE 2.0 › Diffusions de recherche › Importer');
    }
  });

  // fiche reçue d'un collègue : ajoutée à ma liste, avec sa photo (gardée chiffrée sur ce téléphone)
  document.getElementById('comFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f || !KEY) return;
    let data;
    try { data = await window.cifS2Dec(JSON.parse(await f.text())); if (!data || data.kind !== 'cif-diffusion') throw 0; }
    catch { return toast('Fiche illisible : pas une fiche diffusion, ou autre code maître'); }
    let np = 0, nv = 0, nph = 0; const okEnd = e => /^\d{4}-\d\d-\d\d$/.test(e || '') ? e : '';
    const L = LEARN.diff ||= [];
    for (const x of data.p || []) {
      if (!x.nom && !x.prenom && !x.motif) continue;
      let d = x.nom ? L.find(l => sameP(l, x)) : L.find(l => !l.nom && !l.prenom && l.motif === x.motif);
      if (!d) { d = {id:uid(), nom:String(x.nom||'').toUpperCase(), prenom:x.prenom||'', dn:x.dn||'', motif:x.motif||'', end:okEnd(x.end), le:/^\d\d\/\d\d\/\d{4}$/.test(x.le || '') ? x.le : '', photo:null, photos:[], at:Date.now()}; L.push(d); np++; }
      if (!d.motif && x.motif) d.motif = x.motif;
      /* v3.6.0 : toutes les photos de la fiche reçue (si ma fiche n'en a pas encore) */
      const got = x.photos || (x.photo ? [x.photo] : []);
      if (got.length && !(d.photos && d.photos.length) && !d.photo) { d.photos = []; d.ia = []; for (const [i, b] of got.slice(0, 4).entries()) { try { const pid = await savePhoto(new Blob([b64u8(b)], {type:'image/jpeg'})); d.photos.push(pid); if ((x.ia || []).includes(i)) d.ia.push(pid); nph++; } catch {} } d.photo = d.photos[0] || null; }
    }
    const V = LEARN.diffVeh ||= [];
    for (const x of data.v || []) {
      if (pk(x.plaque).length < 3 || V.some(l => pk(l.plaque) === pk(x.plaque))) continue;
      V.push({id:uid(), type:x.type||'VL', plaque:x.plaque, pays:x.pays||'F', desc:x.desc||'', motif:x.motif||'', le:x.le||'', end:okEnd(x.end), at:Date.now()}); nv++;
    }
    try { await saveLearn(); } catch { return toast('Enregistrement impossible'); }
    window.cifDiffChanged();
    toast(np || nv || nph ? `Ajouté à ta liste : ${np} personne${np > 1 ? 's' : ''}${nv ? `, ${nv} véhicule${nv > 1 ? 's' : ''}` : ''}${nph ? ` · ${nph} photo${nph > 1 ? 's' : ''}` : ''}` : 'Déjà dans ta liste');
  });

  // à l'ouverture de l'écran Diffusion : état de la liste commune (et relecture en arrière-plan)
  new MutationObserver(() => { if (!sh.classList.contains('hidden')) paint(); }).observe(sh, {attributes:true, attributeFilter:['class']});
  paint();
})();
} catch (e) { console.error('commune.js', e); }
