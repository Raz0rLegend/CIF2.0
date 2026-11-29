'use strict';
/* CIF 2.0 — v2.1.4 / 2.1.5 : theme.js, habillage aux couleurs du logo « Police Monaco – Contrôle » (rouge Monaco, argent chromé, noir).
   Le rouge d'alerte (intervention, pièce expirée, VIF…) n'est pas touché. Le badge de la Sûreté reste dans l'en-tête.
   Écran du code : nouveau logo (logo-controle.png) dès que le fichier est présent dans l'appli, sinon l'ancien reste. */
try {
(()=>{
  const RED = '#d80f26';
  const CHROME = 'linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%)';
  document.head.insertAdjacentHTML('beforeend', `<style id="cifTheme">
/* écran du code */
#lock{background:radial-gradient(130% 85% at 50% 22%,#2c3039 0%,#15171b 58%,#0b0c0e 100%)}
html.jour #lock{background:radial-gradient(130% 85% at 50% 22%,#ffffff 0%,#e9ebee 60%,#d7dade 100%)}
#lock img#lockIcon.ctl{height:210px;margin-bottom:16px;filter:drop-shadow(0 10px 26px rgba(0,0,0,.55))}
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
/* bouton + : argent chromé cerclé de rouge */
#fab{background:${CHROME};color:#111;box-shadow:0 0 0 3px ${RED},0 6px 18px rgba(0,0,0,.45)}
</style>`);
  /* v2.1.5 — iOS 26 : la zone de la barre d'état (heure, batterie) prend la teinte de l'élément plein écran collé en haut.
     L'en-tête est dans un conteneur, iOS ne le voyait pas et posait un dégradé gris flou par-dessus.
     Une bande fixe, pleine, de la couleur de l'en-tête (sans flou) occupe maintenant cette zone. */
  document.head.insertAdjacentHTML('beforeend', `<style>
#sbTint{position:fixed;top:0;left:0;right:0;height:max(env(safe-area-inset-top),6px);background:var(--panel);z-index:60;pointer-events:none}
body:has(#lock:not(.hidden)) #sbTint{background:#24272e}
html.jour body:has(#lock:not(.hidden)) #sbTint{background:#ffffff}
</style>`);
  if (!document.getElementById('sbTint')) document.body.insertAdjacentHTML('afterbegin', '<div id="sbTint" aria-hidden="true"></div>');
  /* nouveau logo sur l'écran du code, seulement s'il se charge (sinon l'ancien reste) */
  const img = document.getElementById('lockIcon');
  if (img) { const t = new Image(); t.onload = () => { img.src = t.src; img.classList.add('ctl'); }; t.src = 'logo-controle.png?v=' + (window.CIF?.version || ''); }
})();
} catch (e) { console.error('[CIF] theme', e); setTimeout(()=>{ throw e; }); }
