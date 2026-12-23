'use strict';
/* CIF 2.0 — v3.9.4 : confort sur la voie publique.
   1. Écran masqué quand on quitte l'appli : l'aperçu des applis récentes ne montre pas une fiche ouverte.
   2. Raccourcis (appui long sur l'icône, Android) : « Nouveau contrôle », « Signalement » (?go=new / ?go=sig).
   3. « Signaler un problème » : petit rapport texte (version, écran, appareil, description) à partager sur WhatsApp.
      Aucune donnée de fiche, de contrôle ni de diffusion n'y figure.
   4. Hors réseau : une diffusion ou une déclaration de campagne faite sans réseau est gardée et part toute seule au retour
      du réseau (appli ouverte). */
try {
(() => {
  const $ = s => document.querySelector(s);
  const ver = () => (window.CIF && CIF.version) || '';

  /* ---------- 1. écran masqué ---------- */
  document.head.insertAdjacentHTML('beforeend', `<style id="cifTerrain">
#cifShield{position:fixed;inset:0;z-index:9999;display:none;place-items:center;background:#121212}
#cifShield img{width:96px;height:auto;opacity:.9}
html.cifHide #cifShield{display:grid}
.cifBugBtn{flex:0 0 auto;width:30px;height:30px;margin:0 5px;padding:0;border-radius:15px;border:0;display:grid;place-items:center;background:#e8a317;color:#1a1200;position:relative}
.cifBugBtn::after{content:'';position:absolute;inset:-7px -5px}
.cifBugBtn:active{transform:scale(.92)}
header>.ib{width:40px}
header>.cifBugBtn{margin:0 2px}
header>#title{margin-left:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:18px}
@media (max-width:359px){header>#title{font-size:0}}
#cifBugBox{position:fixed;inset:0;z-index:400;display:none;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.55)}
#cifBugBox.on{display:flex}
#cifBugBox .bx{width:100%;max-width:560px;background:var(--panel,#1e1e1e);color:inherit;border-radius:18px 18px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box}
#cifBugBox h3{margin:0 0 6px;font-size:18px}
#cifBugBox p{margin:0 0 10px;font-size:13.5px;opacity:.75;line-height:1.4}
#cifBugBox textarea{width:100%;min-height:110px;box-sizing:border-box;border-radius:12px;padding:10px;font:inherit;font-size:16px;background:rgba(255,255,255,.06);color:inherit;border:1px solid rgba(255,255,255,.15)}
#cifBugBox .rw{display:flex;gap:10px;margin-top:12px}
#cifBugBox button{flex:1;height:46px;border-radius:12px;border:0;font:inherit;font-weight:700}
#cifBugBox .ok{background:#25d366;color:#08140c}
#cifBugBox .no{background:rgba(255,255,255,.1);color:inherit}
</style>`);
  document.body.insertAdjacentHTML('beforeend', `<div id="cifShield" aria-hidden="true"><img src="logo.png" alt=""></div>`);
  const hide = on => document.documentElement.classList.toggle('cifHide', on);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') hide(true); else setTimeout(() => hide(false), 60); });
  window.addEventListener('pagehide', () => hide(true));
  window.addEventListener('pageshow', () => setTimeout(() => hide(false), 60));

  /* ---------- 2. raccourcis ---------- */
  const go = new URLSearchParams(location.search).get('go');
  if (go && typeof openApp === 'function') {
    const _oa = openApp;
    openApp = async function (...a) {
      const r = await _oa.apply(this, a);
      if (go) { const g = go; setTimeout(() => { if (g === 'new') $('#fab')?.click(); else if (g === 'sig') $('#t_sig')?.click(); }, 250);
        try { history.replaceState(null, '', location.pathname); } catch (e) {} }
      return r;
    };
  }

  /* ---------- 3. signaler un problème ---------- */
  /* dans l'en-tête de chaque écran, à droite du titre : jamais par-dessus un autre bouton (il recouvrait « Alerter ») */
  const BUG = `<button class="cifBugBtn" type="button" aria-label="Signaler un problème" title="Signaler un problème"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 10h8v5a4 4 0 0 1-8 0z"/><path d="M9.5 10a2.5 2.5 0 0 1 5 0M12 10v9M4 13h4M16 13h4M5.5 8l2.5 2M18.5 8 16 10M5.5 19l2.5-2M18.5 19 16 17"/></svg></button>`;
  const putBug = () => document.querySelectorAll('header > h1, .sheet > .top > h2').forEach(t => { if (!t.parentElement.querySelector('.cifBugBtn')) t.insertAdjacentHTML('afterend', BUG); });
  putBug(); setTimeout(putBug, 1500); setTimeout(putBug, 5000);   // des écrans sont créés par des modules chargés après celui-ci
  document.addEventListener('click', e => { if (e.target.closest?.('.cifBugBtn')) { e.preventDefault(); e.stopPropagation(); document.getElementById('cifBug').click(); } }, true);
  const btn = document.createElement('button'); btn.id = 'cifBug'; btn.type = 'button'; btn.textContent = 'Signaler un problème'; btn.hidden = true;
  document.body.appendChild(btn);
  document.body.insertAdjacentHTML('beforeend', `<div id="cifBugBox" role="dialog" aria-modal="true"><div class="bx">
    <h3>Signaler un problème</h3>
    <p>Décris ce qui ne va pas : ce que tu faisais, ce qui s'est passé. <b>Ni nom, ni plaque, ni photo de contrôle.</b> La version de l'appli et le modèle du téléphone sont ajoutés tout seuls.</p>
    <textarea id="cifBugTxt" maxlength="1500" placeholder="ex. En ajoutant une photo à une diffusion, l'appli reste bloquée…"></textarea>
    <div class="rw"><button class="no" type="button" data-b="no">Annuler</button><button class="ok" type="button" data-b="ok">Partager (WhatsApp…)</button></div></div></div>`);
  const box = $('#cifBugBox');
  const screen = () => {
    const open = [...document.querySelectorAll('section[id]:not(.hidden), .sheet:not(.hidden)[id], .modal:not(.hidden)[id], [role=dialog]:not(.hidden)[id]')]
      .filter(e => e.id !== 'cifBugBox' && e.offsetParent !== null).map(e => e.id);
    return open.length ? open.join(', ') : 'accueil';
  };
  const device = () => { const u = navigator.userAgent, i = /iPhone OS ([\d_]+)/.exec(u), a = /Android ([\d.]+)/.exec(u);
    return i ? 'iPhone, iOS ' + i[1].replace(/_/g, '.') : a ? 'Android ' + a[1] : (navigator.platform || 'appareil inconnu'); };
  let where = 'accueil';
  btn.addEventListener('click', () => { where = screen(); $('#cifBugTxt').value = ''; box.classList.add('on'); setTimeout(() => $('#cifBugTxt').focus(), 100); });
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-b]'); if (!b && e.target !== box) return;
    if (!b || b.dataset.b === 'no') { box.classList.remove('on'); return; }
    const d = $('#cifBugTxt').value.trim(); if (!d) { toast('Décris le problème en quelques mots'); return; }
    const txt = `CIF 2.0 — signalement de problème\nVersion : ${ver()}\nÉcran : ${where}\nAppareil : ${device()}${matchMedia('(display-mode: standalone)').matches ? ' (appli installée)' : ' (navigateur)'}\nDate : ${new Date().toLocaleString('fr-FR')}\n\n${d}`;
    box.classList.remove('on');
    try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch (x) { if (x.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(txt); toast('Rapport copié : colle-le dans WhatsApp'); } catch (x) { toast('Partage impossible sur cet appareil'); }
  });

  /* ---------- 4. hors réseau ---------- */
  const Q = [];
  const isNet = e => !navigator.onLine || e instanceof TypeError || /failed to fetch|load failed|network/i.test(String(e && e.message));
  const tag = () => { document.documentElement.classList.toggle('cifQueued', Q.length > 0); window.cifNetPaint?.(); };
  async function flush() {
    if (!Q.length || !navigator.onLine) return;
    const list = Q.splice(0); let ok = 0;
    for (const j of list) { try { await j.run(); ok++; } catch (e) { if (isNet(e)) Q.push(j); else toast(`${j.what} : ${e.message}`); } }
    tag(); if (ok) toast(ok === 1 ? `${list[0].what} envoyée (réseau revenu)` : `${ok} envois faits (réseau revenu)`);
  }
  const wrap = (name, what) => {
    const f = window[name]; if (typeof f !== 'function') return;
    window[name] = async (...a) => {
      try { return await f(...a); }
      catch (e) { if (!isNet(e)) throw e;
        Q.push({ what, run: () => f(...a) }); tag();
        const m = `Pas de réseau : ${what.toLowerCase()} gardée, elle partira au retour du réseau (laisse l'appli ouverte)`;
        toast(m); setTimeout(() => toast(m), 2300);   // l'écran appelant affiche parfois son propre message juste après
        return null; }
    };
  };
  setTimeout(() => { wrap('cifComAddP', 'Diffusion'); wrap('cifComAddV', 'Diffusion'); wrap('cifComCess', 'Cessation'); wrap('cifCampDeclare', 'Déclaration de campagne'); }, 0);
  window.addEventListener('online', () => setTimeout(flush, 1500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(flush, 1500); });
  setInterval(flush, 60e3);
  window.cifQueue = () => Q.length; window.cifQueueList = () => Q.map(j => j.what); window.cifQueueFlush = flush;
})();
} catch (e) { console.error('terrain.js', e); }
