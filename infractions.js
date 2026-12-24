'use strict';
/* CIF 2.0 — v2.1.18 : infractions.js, outil « Rechercher une infraction » (menu › Outils).
   Répertoire commun à CIF 2.0 et SERVICE 2.0 (campagnes), tiré du memento EPSP : libellé, commentaire, texte qui prévoit,
   texte qui réprime, montant de la transaction. Un seul fichier, chiffré avec le code maître, rangé à côté du planning de
   SERVICE 2.0 (dépôt privé SERVICE2.0-data depuis la v3.1.6) : une correction ou un ajout se répercute dans les deux applis.
   Lecture seule ; CIF le déchiffre avec la clé de sa liaison SERVICE 2.0 et en garde une copie (toujours chiffrée) pour le hors-ligne. */
try {
(()=>{
  const META = 'infrDoc';
  const $ = s => document.querySelector(s);
  let DATA = null, OPEN = null, busy = false;

  const b2u = b => Uint8Array.from(atob(b), c=>c.charCodeAt(0));
  async function decrypt(doc){
    if (!doc) return null;
    if (!doc.enc) { const e = new Error('plain'); e.code = 'PLAIN'; throw e; }   // v3.9.18
    const key = window.cifS2Key?.(doc.v === 2 ? 2 : 1); if (!key) { const e = new Error('nokey'); e.code = 'NOKEY'; throw e; }
    let buf;
    try { buf = await crypto.subtle.decrypt({name:'AES-GCM', iv:b2u(doc.iv)}, key, b2u([].concat(doc.ct).join(''))); }
    catch { const e = new Error('badkey'); e.code = 'BADKEY'; throw e; }
    /* le répertoire est compressé (gzip) avant d'être chiffré */
    if (doc.z === 'gzip') buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return JSON.parse(new TextDecoder().decode(buf));
  }
  async function load(net){
    let doc = await dbGet('meta', META).catch(()=>null);
    if (net) {
      try { const t = await window.cifS2Get?.('infractions.json'); if (t) { const d = JSON.parse(t); if (d && d.enc) { doc = d; await dbPut('meta', d, META).catch(()=>{}); } } } catch {}   /* v3.1.6 : dépôt privé, lu avec le jeton de la liaison */
    }
    return decrypt(doc);
  }

  const N = s => norm(String(s || '')).replace(/[’']/g, ' ').replace(/[^a-z0-9§°]+/g, ' ').trim();
  const eur = e => e.montant != null ? e.montant.toLocaleString('fr-FR', {minimumFractionDigits: e.montant % 1 ? 2 : 0, maximumFractionDigits: 2}) + ' €'
    : (/^nstp/i.test(e.trans || '') ? 'Ne se transige pas' + (/d[ée]lit/i.test(e.trans) ? ' (délit)' : '') : (e.trans || '—'));
  const short = e => e.renvoi ? `→ voir ${e.renvoi}` : [e.prevu, e.reprime, eur(e)].filter(Boolean).join(' · ');

  document.head.insertAdjacentHTML('beforeend', `<style id="cifInfr">
#infr .body{padding-top:0}
#infr .iq{position:sticky;top:0;z-index:2;background:var(--panel);padding:10px 0 8px;margin:0}
#infr .iq input{font-size:17px}
#infr .iinfo{color:var(--muted);font-size:12px;margin:2px 2px 0}
#infr .ich{margin:18px 2px 4px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:700}
#infr .isec{margin:10px 2px 4px;font-size:13px;color:#c9a227;font-weight:600}
html.jour #infr .isec{color:#8a6a00}
#infr .it{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--line);background:none;padding:10px 4px;color:var(--text)}
#infr .it b{display:block;font-size:15.5px;font-weight:600;line-height:1.3}
#infr .it small{display:block;color:var(--muted);font-size:13px;margin-top:2px}
#infr .it .imm{display:inline-block;margin-left:6px;padding:0 6px;border-radius:6px;background:#7a1d1a;color:#ffd0cc;font-size:11px;font-weight:700;vertical-align:1px}
#infr .it mark{background:rgba(240,138,36,.35);color:inherit;border-radius:3px}
#infr .icard{margin:2px 0 10px;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--card)}
#infr .icard .k{font-size:11px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);padding:8px 12px 0}
#infr .icard .v{font-size:15.5px;padding:2px 12px 8px;white-space:pre-wrap;line-height:1.35}
#infr .icard .row3{display:grid;grid-template-columns:1fr 1fr 1fr;border-top:1px solid var(--line)}
#infr .icard .row3>div{border-right:1px solid var(--line)}#infr .icard .row3>div:last-child{border-right:0}
#infr .icard .big{font-size:20px;font-weight:800}
#infr .icard .immo{margin:0 12px 10px;padding:6px 10px;border-radius:8px;background:#3a1d1c;color:#ff8a80;font-weight:700;font-size:14px}
html.jour #infr .icard .immo{background:#fde3e1;color:#b3261e}
#infr .icard .src{font-size:11.5px;color:var(--muted);padding:0 12px 10px}
#infr .none{color:var(--muted);text-align:center;padding:40px 10px}
</style>`);
  const sheet = document.createElement('div');
  sheet.id = 'infr'; sheet.className = 'sheet hidden';
  sheet.innerHTML = `<div class="top">
      <button class="ib" id="infrBack" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
      <h2>Rechercher une infraction</h2></div>
    <div class="body">
      <div class="iq"><input id="infrQ" type="search" placeholder="stationnement, trottoir, casque, CR32…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><p class="iinfo" id="infrInfo"></p></div>
      <div id="infrOut"></div>
    </div>`;
  document.body.appendChild(sheet);
  const out = sheet.querySelector('#infrOut'), q = sheet.querySelector('#infrQ'), info = sheet.querySelector('#infrInfo');

  const hl = (txt, toks) => { let h = esc(txt); if (!toks.length) return h;
    const src = norm(txt); const marks = [];
    for (const t of toks) { let i = src.indexOf(t); while (i >= 0) { marks.push([i, i + t.length]); i = src.indexOf(t, i + t.length); } }
    if (!marks.length) return h;
    marks.sort((a, b)=>a[0] - b[0]); const m = []; for (const x of marks) { if (m.length && x[0] <= m[m.length-1][1]) m[m.length-1][1] = Math.max(m[m.length-1][1], x[1]); else m.push(x.slice()); }
    /* norm() garde la longueur du texte (accents retirés lettre par lettre) : les positions valent pour le texte d'origine */
    let o = '', p = 0; for (const [a, b] of m) { o += esc(txt.slice(p, a)) + '<mark>' + esc(txt.slice(a, b)) + '</mark>'; p = b; } return o + esc(txt.slice(p)); };
  const item = (e, toks) => `<button type="button" class="it" data-id="${esc(e.id)}"><b>${hl(e.lib, toks)}${e.immo ? '<span class="imm">IMMO</span>' : ''}</b><small>${esc(short(e))}</small></button>${OPEN === e.id ? card(e) : ''}`;
  function card(e){
    if (e.renvoi) return '';
    const f = (k, v) => v ? `<div class="k">${k}</div><div class="v">${esc(v)}</div>` : '';
    return `<div class="icard">
      ${f('Commentaire', e.comm && e.comm.replace(/\s*—\s*Immobilisation immédiate$/, ''))}
      ${e.immo ? '<div class="immo">Immobilisation immédiate</div>' : ''}
      <div class="row3"><div>${f('Prévu par', e.prevu || '—')}</div><div>${f('Réprimé par', e.reprime || '—')}</div><div><div class="k">Transaction</div><div class="v big">${esc(eur(e))}</div></div></div>
      <div class="src">${esc([e.chap, e.sec].filter(Boolean).join(' › '))}${e.page ? ` · memento p. ${e.page}` : ''}</div></div>`;
  }
  function render(){
    if (!DATA) return;
    const toks = N(q.value).split(' ').filter(Boolean);
    const items = DATA.items;
    let html = '';
    if (!toks.length) {
      let ch = null, sc = null;
      for (const e of items) {
        if (e.chap !== ch) { ch = e.chap; sc = null; html += `<div class="ich">${esc(ch)}</div>`; }
        if ((e.sec || null) !== sc) { sc = e.sec || null; if (sc) html += `<div class="isec">${esc(sc)}</div>`; }
        html += item(e, []);
      }
    } else {
      /* tous les mots tapés doivent se retrouver ; le libellé compte plus que le reste */
      const hits = [];
      for (const e of items) {
        const L = N(e.lib), A = ' ' + N([e.lib, e.sec, e.chap, e.comm, e.prevu, e.reprime, e.renvoi, e.trans].join(' ')).replace(/ /g, '  ') + ' ';
        let s = 0, ok = true;
        for (const t of toks) { if (L.includes(t)) s += (' ' + L).includes(' ' + t) ? 4 : 2; else if (A.includes(t)) s += A.includes(' ' + t) ? 1 : .5; else { ok = false; break; } }
        if (ok) hits.push([s - L.length / 1000, e]);
      }
      hits.sort((a, b)=>b[0] - a[0]);
      html = hits.length ? `<div class="ich">${hits.length} infraction${hits.length > 1 ? 's' : ''}</div>` + hits.map(([, e])=>item(e, toks)).join('')
        : `<div class="none">Aucune infraction pour « ${esc(q.value.trim())} »</div>`;
    }
    out.innerHTML = html;
  }
  q.addEventListener('input', ()=>{ OPEN = null; render(); });
  out.addEventListener('click', ev=>{
    const b = ev.target.closest('.it'); if (!b) return;
    const e = DATA.items.find(x=>x.id === b.dataset.id); if (!e) return;
    if (e.renvoi) { q.value = e.renvoi.replace(/^(la |le |l')/i, ''); OPEN = null; render(); sheet.querySelector('.body').scrollTop = 0; return; }
    OPEN = OPEN === e.id ? null : e.id; render();
    const nb = out.querySelector(`.it[data-id="${CSS.escape(e.id)}"]`); if (nb && OPEN) nb.scrollIntoView({block:'nearest'});
  });
  sheet.querySelector('#infrBack').onclick = ()=>sheet.classList.add('hidden');

  function showInfo(){ info.textContent = DATA ? `${DATA.items.filter(e=>!e.renvoi).length} infractions · ${DATA.source || 'répertoire commun'}${DATA.maj ? ` · mis à jour le ${DATA.maj.split('-').reverse().join('/')}` : ''}` : ''; }
  function fail(code){
    DATA = null; info.textContent = '';
    out.innerHTML = `<div class="none">${code === 'NOKEY' ? 'Le répertoire des infractions est chiffré avec le code maître.<br>Relie CIF à SERVICE 2.0 (menu › SERVICE 2.0 : indicatif et code maître) pour l\'ouvrir.'
      : code === 'BADKEY' ? 'Le répertoire est encore chiffré avec un ancien code maître. Un administrateur doit le rechiffrer dans SERVICE 2.0 : Code maître › Vérifier les fichiers.'
      : 'Répertoire pas encore téléchargé : il faut du réseau une première fois.'}</div>`;
  }
  async function openInfr(){
    sheet.classList.remove('hidden'); sheet.querySelector('.body').scrollTop = 0;
    if (busy) return; busy = true;
    try {
      /* v3.3.7 : copie du téléphone chiffrée avec un ancien code (code maître changé puis fichiers rechiffrés) : on l'ignore et on relit le dépôt */
      const local = await load(false).catch(e=>{ if (e.code === 'NOKEY') throw e; return null; });
      if (local) { DATA = local; showInfo(); render(); }
      const fresh = await load(true);
      if (fresh) { DATA = fresh; showInfo(); render(); } else if (!local) fail('');
    } catch (e) { fail(e.code); }
    busy = false;
    if (!matchMedia('(pointer:coarse)').matches) q.focus();
  }

  /* bouton dans Réglages › Outils (repris dans le menu) */
  const h = [...document.querySelectorAll('#settings h3')].find(x=>x.textContent === 'Outils');
  if (h) {
    let last = h; while (last.nextElementSibling && last.nextElementSibling.tagName !== 'H3') last = last.nextElementSibling;
    last.insertAdjacentHTML('afterend', `<button class="btn sec" id="t_infr">Rechercher une infraction</button>`);
    document.getElementById('t_infr').onclick = openInfr;
  }
  new MutationObserver(()=>{ if (!$('#lock').classList.contains('hidden')) sheet.classList.add('hidden'); }).observe($('#lock'), {attributes:true, attributeFilter:['class']});
  window.cifInfr = {open: openInfr};
})();
} catch (e) { console.error('[CIF] infractions', e); setTimeout(()=>{ throw e; }); }
