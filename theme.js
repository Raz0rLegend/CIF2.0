'use strict';
/* CIF 2.0 — v2.1.4 à 2.1.7 : theme.js, habillage aux couleurs du logo « Police Monaco – Contrôle » (rouge Monaco, argent chromé, noir).
   Le rouge d'alerte (intervention, pièce expirée, VIF…) n'est pas touché. Le badge de la Sûreté reste dans l'en-tête.
   Écran du code : nouveau logo (logo-controle.png), posé dans style.css pour qu'il s'affiche dès le lancement. */
try {
(()=>{
  const RED = '#d80f26';
  const CHROME = 'linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%)';
  document.head.insertAdjacentHTML('beforeend', `<style id="cifTheme">
/* écran du code : même fond que l'appli (noir la nuit, clair le jour) ; logo posé par style.css dès le premier affichage */
#lock .app{color:#cfd3da;letter-spacing:.3em}
html.jour #lock .app{color:#5b616b}
#lock .app::after{content:'';display:block;width:120px;height:3px;margin:8px auto 0;border-radius:2px;background:linear-gradient(90deg,${RED} 0 50%,#f2f2f2 50% 100%)}
/* boutons principaux : argent chromé */
.btn:not(.sec):not(.danger):not(.bio){background:${CHROME};color:#111;box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 2px 6px rgba(0,0,0,.35)}
.seg button.on{background:${CHROME};color:#111;box-shadow:0 1px 3px rgba(0,0,0,.35)}
/* en-tête : liseré rouge et blanc comme sous « CONTRÔLE » */
#app > header::after{content:'';position:absolute;left:0;right:0;bottom:-1px;height:3px;background:linear-gradient(90deg,${RED} 0 50%,#f2f2f2 50% 100%);pointer-events:none}
html.jour #app > header::after{background:linear-gradient(90deg,${RED} 0 50%,#ffffff 50% 100%);box-shadow:0 1px 0 #c9ccd2}
/* barre du bas : onglet actif chromé, filet rouge au-dessus */
nav.tabs button.on{background:${CHROME};color:#111;box-shadow:inset 0 3px 0 ${RED}}
/* v3.4.0 : écran du code en mode jour, bouton noir comme SERVICE 2.0 (au lieu du chromé) */
html.jour #lock .btn:not(.sec):not(.danger):not(.bio){background:#000;color:#eee;box-shadow:none}
/* v3.4.0 : même barre du bas que SERVICE 2.0 (onglets en pastilles arrondies) */
nav.tabs{gap:6px;padding:6px 8px calc(6px + env(safe-area-inset-bottom))}
nav.tabs button{height:52px;border-radius:14px;font-size:11.5px;font-weight:600;gap:3px}
/* bouton + : argent chromé cerclé de rouge */
#fab{background:${CHROME};color:#111;box-shadow:0 0 0 3px ${RED},0 6px 18px rgba(0,0,0,.45)}
/* v2.1.12 — finitions : bandeau du formulaire en gros boutons (comme la fiche enregistrée), liste vide lisible, filigrane plus discret le jour */
#form > footer{gap:8px;padding:8px 12px calc(8px + env(safe-area-inset-bottom));background:var(--panel)}
#form > footer button{height:50px;border-radius:12px;background:#2b2b2b;font-size:16px;font-weight:600}
#form > footer button#formNext{background:rgba(79,140,255,.16);color:#8dbbff!important;font-size:13.5px!important}
#form > footer button.primary{background:${CHROME};color:#111;font-weight:700;box-shadow:0 1px 0 rgba(255,255,255,.6) inset,0 2px 6px rgba(0,0,0,.35)}
html.jour #form > footer button{background:#dcdce0;color:#141414}
html.jour #form > footer button#formNext{background:rgba(31,95,214,.12);color:#1f5fd6!important}
html.jour #form > footer button.primary{background:#000;color:#eee;box-shadow:none}
#list > .empty{position:relative;z-index:1;margin:48px 18px 0;padding:26px 20px;border-radius:16px;line-height:1.55;font-size:15.5px;background:color-mix(in srgb,var(--panel) 80%,transparent);border:1px solid var(--line);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)}
html.jour #wm{opacity:.045}
</style>`);
  /* v2.1.6 — iOS 27 : l'appli démarre sous la barre de l'heure et de la batterie (index.html, barre « default »),
     iOS n'y pose plus son dégradé flou. La bande de la v2.1.5 n'a plus d'objet. */
})();
} catch (e) { console.error('[CIF] theme', e); setTimeout(()=>{ throw e; }); }
