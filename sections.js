'use strict';
/* CIF 2.0 — v3.9.5 : envoi d'une ou plusieurs fiches enregistrées vers une section spécialisée (Mineurs, GLCO, DPA, DRI).
   Adresses, copie à l'état-major et texte : réglés dans SERVICE 2.0 (Réglages › Accès et sécurité), lus chiffrés, gardés ici
   avec les noms, chiffrés avec la clé des fiches. Le mail s'ouvre prérempli : l'agent relit et touche « Envoyer ». */
try {
(() => {
  const $ = s => document.querySelector(s);
  const TXT = '{bonjour},\n\nComme demandé ce jour par notre CSCO, vous trouverez ci-joint {fiche} {personne}.\n\nRespectueusement.';
  const cfg = () => window.cifSections?.() || null;   // null : CIF pas relié à SERVICE 2.0
  const ICO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style id="cifSpCss">
.spbar{margin-top:14px;border:1px solid var(--line);border-radius:14px;background:var(--panel);padding:12px 14px}
.spbar .st{display:flex;align-items:center;gap:10px;font-weight:700;font-size:14px;color:var(--muted);margin-bottom:10px}
.spbar .st svg{color:#7fb3ff;flex:0 0 auto}
.spgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.spgrid button{height:44px;min-width:0;border-radius:12px;border:1px solid var(--line);background:rgba(127,179,255,.14);color:inherit;font:inherit;font-weight:700;font-size:14px;padding:0 4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.spgrid button.off{opacity:.4}
#spSheet{position:fixed;inset:0;z-index:300;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)}
#spSheet.on{display:flex}
#spSheet .bx{width:100%;max-width:560px;box-sizing:border-box;background:var(--panel,#1e1e1e);border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px}
#spSheet h3{margin:0;font-size:17px}
#spSheet p{margin:0;font-size:13.5px;line-height:1.4;color:var(--muted)}
#spSheet .ch{min-height:52px;border-radius:12px;border:1px solid var(--line);background:rgba(127,179,255,.14);color:inherit;font:inherit;text-align:left;padding:10px 14px}
#spSheet .ch b,#spSheet .ch small{display:block}
#spSheet .ch small{opacity:.7;margin-top:2px;line-height:1.35}
#spSheet .no{height:46px;border-radius:12px;border:0;background:var(--line);color:inherit;font:inherit;font-weight:700}
</style>`);
  document.body.insertAdjacentHTML('beforeend', '<div id="spSheet" role="dialog" aria-modal="true"><div class="bx"></div></div>');
  const sheet = $('#spSheet');
  const pick = html => new Promise(res => {
    sheet.firstElementChild.innerHTML = html; sheet.classList.add('on');
    sheet.onclick = e => { const b = e.target.closest('[data-r]'); if (!b && e.target !== sheet) return; sheet.classList.remove('on'); sheet.onclick = null; res(b ? b.dataset.r : ''); };
  });
  { const _lk = lock; lock = function (...a) { sheet.classList.remove('on'); sheet.firstElementChild.innerHTML = ''; return _lk.apply(this, a); }; }

  /* ---------- texte ---------- */
  const anon = f => !(f.nom || '').trim() && !(f.prenom || '').trim();
  const who = f => { const fem = f.sexe === 'F'; if (anon(f)) return 'd\'une personne sans identité établie';
    return (isSDS(f) ? (fem ? 'de la disant se nommer ' : 'du disant se nommer ') : (fem ? 'de la nommée ' : 'du nommé ')) + ficheName(f); };
  const join = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
  function mail(list, c){
    const h = new Date().getHours(), V = {
      bonjour: h >= 18 || h < 5 ? 'Bonsoir' : 'Bonjour',
      fiche: list.length > 1 ? 'les fiches d\'interpellation détaillées' : 'la fiche d\'interpellation détaillée',
      personne: join(list.map(who)) };
    const intro = (c.txt || TXT).replace(/\{(bonjour|fiche|personne)\}/g, (_, k) => V[k]);
    return { subject: `Fiche${list.length > 1 ? 's' : ''} d'interpellation : ${list.map(f => ficheName(f)).join(' / ')}`,
      text: intro + '\n\n— — — — —\n\n' + list.map(ficheText).join('\n\n— — — — —\n\n') };
  }

  /* ---------- envoi ---------- */
  async function send(list, i){
    const c = cfg(), s = c?.list?.[i]; if (!s || !list.length) return false;
    if (!s.mail.length) { toast(`Adresse ${s.nom} non renseignée (SERVICE 2.0 › Réglages)`); return false; }
    computeGroups();
    const m = mail(list, c), n = list.reduce((a, f) => a + (f.photos || []).length, 0);
    let how = 'txt';
    if (n) how = await pick(`<h3>Envoyer à : ${esc(s.nom)}</h3><p>${list.length > 1 ? list.length + ' fiches' : esc(ficheName(list[0]))}</p>
      <button class="ch" type="button" data-r="txt"><b>Sans les photos</b><small>Destinataire, état-major en copie et texte déjà remplis</small></button>
      <button class="ch" type="button" data-r="ph"><b>Avec ${n > 1 ? 'les ' + n + ' photos' : 'la photo'}</b><small>Texte et photos déjà mis. Adresses copiées : colle-les dans « À » (l'état-major s'y trouvera aussi, pas en copie)</small></button>
      <button class="no" type="button" data-r="">Annuler</button>`);
    if (!how) return false;
    if (how === 'txt') {
      const enc = t => encodeURIComponent(String(t).replace(/\r?\n/g, '\r\n')), adr = a => a.map(encodeURIComponent).join(',');
      location.href = `mailto:${adr(s.mail)}?${c.cc.length ? 'cc=' + adr(c.cc) + '&' : ''}subject=${enc(m.subject)}&body=${enc(m.text)}`;
      return true;
    }
    try { await navigator.clipboard.writeText(s.mail.concat(c.cc).join(', ')); toast('Adresses copiées : colle-les dans « À »'); } catch { toast('Adresses non copiées : à saisir dans « À »'); }
    const files = [];
    for (const f of list) { const base = ((f.nom || 'fiche') + '_' + (f.prenom || '')).replace(/[^\w-]+/g, '_');
      for (const [k, id] of (f.photos || []).entries()) { const b = await photoBuf(id); if (b) files.push(new File([b], `${base}_${k + 1}.jpg`, {type:'image/jpeg'})); } }
    await shareOut({title:m.subject, text:m.text, files}, m.text);
    return true;
  }
  const grid = c => `<div class="spgrid">${c.list.map((s, i) => `<button type="button" data-sec="${i}" data-r="${i}" class="${s.mail.length ? '' : 'off'}">${esc(s.nom)}</button>`).join('')}</div>`;

  /* ---------- fiche enregistrée : bande juste au-dessus de la chronologie ---------- */
  function bar(f){
    $('#spBar')?.remove();
    const body = $('#detBody'), c = cfg(); if (!body || !c) return;
    const h = `<div id="spBar" class="spbar"><div class="st">${ICO}Envoi vers une section spécialisée</div>${grid(c)}</div>`, ch = $('#chronus');
    if (ch) ch.insertAdjacentHTML('beforebegin', h); else body.insertAdjacentHTML('beforeend', h);
    $('#spBar').onclick = e => { const b = e.target.closest('[data-sec]'); if (b) send([f], +b.dataset.sec); };
  }
  { const _od = openDetail; openDetail = async function (f, ...a) { const r = await _od(f, ...a); if (DETAIL === f.id) bar(f); return r; }; }

  /* ---------- feuille d'envoi (une fiche ou plusieurs sélectionnées) ---------- */
  $('#shareSheet [data-sh=share]').insertAdjacentHTML('afterend', '<button data-sh="sec"><b>Vers une section spécialisée</b><small id="shSecHint"></small></button>');
  const shBtn = $('#shareSheet [data-sh=sec]');
  { const _sf = shareFiches; shareFiches = function (list) {
      const c = cfg(); shBtn.classList.toggle('hidden', !c); if (c) $('#shSecHint').textContent = c.list.map(s => s.nom).join(', ') + ' : état-major en copie';
      let want = false; const mark = () => { want = true; }; shBtn.addEventListener('click', mark, {once:true});
      return Promise.resolve(_sf(list)).then(async r => {
        shBtn.removeEventListener('click', mark); if (!want) return r;
        const x = await pick(`<h3>Envoyer vers une section spécialisée</h3><p>${list.length > 1 ? list.length + ' fiches' : esc(ficheName(list[0]))}</p>${grid(c)}<button class="no" type="button" data-r="">Annuler</button>`);
        if (x !== '' && await send(list, +x) && SEL) { SEL = null; render(); }
      });
    }; }
})();
} catch (e) { console.error('sections.js', e); }
