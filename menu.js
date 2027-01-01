'use strict';
/* CIF 2.0 — v2.1.8 à 2.1.9 : menu.js
   Le bouton en haut à gauche ouvre un menu latéral (comme SERVICE 2.0) au lieu de la grande page de réglages.
   Chaque entrée ouvre seulement la rubrique voulue, ou lance directement l'action (outils, transfert, mise à jour).
   Les réglages eux-mêmes ne changent pas : ce sont les mêmes champs, simplement présentés rubrique par rubrique.
   v2.1.9 : jour / auto / nuit en pastille en bas du menu, comme dans SERVICE 2.0.
   Archives : par défaut, les contrôles archivés ne s'effacent plus jamais. */
try {
(()=>{
  const $ = s => document.querySelector(s);
  const SET = $('#settings'), BODY = SET?.querySelector('.set'), BTN = $('#btnSettings');
  if (!SET || !BODY || !BTN) return;

  /* ---------- Archives jamais effacées par défaut (une seule fois : l'ancien réglage par défaut « 30 jours » passe à « Jamais ») ---------- */
  const P0 = window.purge;
  if (typeof P0 === 'function') {
    purge = async function(){
      try {
        if (!SETTINGS.archNever) {
          SETTINGS.archNever = 1;
          if (+SETTINGS.purgeDays === 30) SETTINGS.purgeDays = 0;
          await dbPut('meta', SETTINGS, 'settings');
        }
      } catch (e) {}
      return P0.apply(this, arguments);
    };
  }

  const P = {
    scan:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.5M14 21h3M21 17v4"/>',
    adr:'<path d="M12 3 2 20h20L12 3z"/><path d="M12 10v4M12 17v.5"/>',
    radio:'<path d="M4.9 19.1a10 10 0 0 1 0-14.2M19.1 4.9a10 10 0 0 1 0 14.2M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4"/><circle cx="12" cy="12" r="2"/>',
    flag:'<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
    park:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M9.5 17V7h3.5a3 3 0 0 1 0 6H9.5"/>',
    search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
    share:'<path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    shield:'<path d="M12 3l7 3v5c0 4.6-3 8.300-7 10-4-1.700-7-5.400-7-10V6z"/><path d="M9 12l2.200 2.200L15.200 10"/>',
    archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/>',
    link:'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    pin:'<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    face:'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.5 1.2 3.5 1.2 5 0"/>',
    disk:'<path d="M5 3h11l3 3v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M7 3v5h8V3M7 21v-7h10v7"/>',
    refresh:'<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8M21 3v5h-5"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17.5v.5"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
    qr:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.5M17 21h4v-4M14 21v-3"/>',
    code:'<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
    trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h3M14 14h3M7 17h3"/>',
    book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h7"/>',
    gear:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>'
  };
  const ico = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[k] || P.gear}</svg>`;
  const esc2 = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ver = () => { try { return APP_VERSION; } catch (e) { return window.CIF?.version || ''; } };
  const optText = id => { const s = document.getElementById(id); return s?.selectedOptions?.[0]?.textContent.replace(/\s*\(.*\)\s*$/, '').trim() || ''; };

  document.head.insertAdjacentHTML('beforeend', `<style id="cifMenu">
#settings:not(.mpage){display:none!important}
#settings .mhide{display:none!important}
#cifDrawer{position:fixed;inset:0;z-index:45}
#cifDrawer .scrim{position:absolute;inset:0;background:rgba(0,0,0,.55);animation:mfade .18s ease-out}
#cifDrawer aside{position:absolute;top:0;bottom:0;left:0;width:min(84vw,330px);background:var(--panel);border-right:1px solid var(--line);color:var(--text);
  padding:calc(env(safe-area-inset-top) + 14px) 0 calc(14px + env(safe-area-inset-bottom));overflow-y:auto;-webkit-overflow-scrolling:touch;animation:mslide .2s ease-out;box-shadow:6px 0 24px rgba(0,0,0,.35)}
#cifDrawer.out .scrim{opacity:0;transition:opacity .16s}#cifDrawer.out aside{transform:translateX(-100%);transition:transform .16s ease-in}
@keyframes mslide{from{transform:translateX(-100%)}to{transform:none}}
@keyframes mfade{from{opacity:0}to{opacity:1}}
.mhead{display:flex;align-items:center;gap:12px;padding:0 16px 14px;border-bottom:1px solid var(--line)}
.mhead img{height:58px;width:auto;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4))}
.mhead b{display:block;font-size:17px}.mhead small{color:var(--muted);font-size:13px}
.msect{margin:16px 18px 4px;color:var(--muted);font-size:11.5px;text-transform:uppercase;letter-spacing:.08em;font-weight:700}
.mfold{display:flex;align-items:center;width:calc(100% - 20px);margin:10px 10px 2px;padding:8px 8px;border:0;background:none;border-radius:10px;text-align:left;font-family:inherit}
.mfold:active{background:rgba(127,127,127,.14)}
.mfold svg{width:16px;height:16px;margin-left:auto;transition:transform .18s}
.mfold.open svg{transform:rotate(90deg)}
.mfbody[hidden]{display:none}
.mitem{display:flex;align-items:center;gap:14px;width:calc(100% - 16px);margin:1px 8px;border:0;background:none;padding:11px 12px;border-radius:12px;text-align:left;font-size:15.5px;color:var(--text)}
.mitem:active{background:rgba(127,127,127,.18)}
.mitem.mqr{width:calc(100% - 24px);margin:14px 12px 8px;background:#d80f26;color:#fff;font-weight:600;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.mitem.mqr svg,html.jour .mitem.mqr svg{color:#fff;width:26px;height:26px}
.mitem.mqr span small{display:block;font-weight:400;font-size:12px;opacity:.85}
.mitem.mqr:active{background:#b40c20}
.mitem svg{width:21px;height:21px;color:var(--muted);flex:none}
.mitem .tagv{margin-left:auto;color:var(--muted);font-size:12px;background:rgba(127,127,127,.16);padding:2px 8px;border-radius:10px;white-space:nowrap}
.mitem.dev,.mitem.dev svg{color:#f5a524}
.mitem.danger,.mitem.danger svg{color:var(--danger)}
#cifDrawer aside{display:flex;flex-direction:column}
.tseg-wrap{margin-top:auto;padding:18px 16px 2px;display:flex;flex-direction:column;align-items:center;gap:6px}
.tseg{display:flex;gap:2px;padding:3px;border-radius:999px;background:rgba(127,127,127,.14);border:1px solid var(--line)}
.tseg button{width:44px;height:32px;border:0;border-radius:999px;background:none;color:var(--muted);display:grid;place-items:center}
.tseg button svg{width:18px;height:18px}
.tseg button.on{background:linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%);color:#111;box-shadow:0 1px 3px rgba(0,0,0,.3)}
html.jour .tseg button.on{background:#000;color:#eee}
html.jour .btn.sec{color:#141414}
.tseg-wrap small{font-size:11px;color:var(--muted);text-align:center}
</style>`);

  /* Entrées du menu. page : rubrique des réglages (titre h3) ou liste d'éléments ; act : bouton existant à toucher. */
  const SECTIONS = [
    /* v3.9.6 : ce qui sert sur la voie publique en premier */
    ['Terrain', [
      {act:'#t_diff', icon:'search', label:'Diffusions de recherche'}, {act:'#t_sig', icon:'radio', label:'Signalement'}, {act:'#t_abus', icon:'park', label:'Stationnements abusifs', tag:()=>window.cifAbusDue?.() || ''}, {act:'#t_infr', icon:'book', label:'Rechercher une infraction'}, {act:'#t_adr', icon:'adr'}, {act:'#t_fva', icon:'shield', label:'Assurance d\'un véhicule (FVA)', tag:()=>'site web'}
    ]],
    ['Outils', [
      {act:'#t_s2sheet', icon:'cal', label:'Feuille du jour'}, {act:'#t_camp', icon:'flag', label:'Campagnes', tag:()=>window.cifCampTag?.() || '', show:()=>!!window.cifCamp?.()}, {act:'#t_scan', icon:'scan'}
    ]],
    ['Réglages', [
      {page:'SERVICE 2.0', icon:'cal', label:'SERVICE 2.0', tag:()=>window.cifS2Id?.() || ''},
      {page:'Archives', icon:'archive', tag:()=>optText('s_purge').replace('Après ', '')},
      {page:'Contrôles groupés', icon:'link', tag:()=>optText('s_group').replace(/ d'écart$/, '')},
      {page:'Localisation', icon:'pin'},
      {page:'Déverrouillage biométrique', icon:'face', label:'Face ID', tag:()=>/^Désactiver/.test($('#bioToggle')?.textContent || '') ? 'activé' : ''},
      {page:'Sécurité', icon:'lock', label:'Sécurité et code', tag:()=>optText('s_lock')},
      {page:'Sauvegarde', icon:'disk'},
      '*'
    ]],
    ['Application', [
      {act:'#btnUpdate', icon:'refresh'},
      {page:'Application', icon:'info', label:'Nouveautés', title:'Application', tag:()=>'v' + ver()},
      {act:'#btnAbout', icon:'info', label:'À propos, mentions légales'},
      {els:['#devBtn','#devCode','#devSec','#storageInfo'], icon:'code', label:'Mode développeur', cls:'dev', title:'Mode développeur'},
      {act:'#wipe', icon:'trash', label:'Tout effacer', cls:'danger'}
    ]]
  ];
  const FOLD = new Set(['Réglages', 'Application']), FK = 'cif.menuFold';
  const foldAll = () => { try { return JSON.parse(localStorage.getItem(FK) || '{}'); } catch (e) { return {}; } };
  const foldOpen = t => !!foldAll()[t];
  const foldSet = (t, v) => { try { const a = foldAll(); a[t] = v; localStorage.setItem(FK, JSON.stringify(a)); } catch (e) {} };
  const KNOWN = new Set(['Outils', 'Transfert vers le PC', 'Zone sensible', 'Affichage', ...SECTIONS.flatMap(s=>s[1]).map(i=>i.page).filter(Boolean)]);

  const kids = () => [...BODY.children];
  function sectionEls(name){
    let on = false; const out = [];
    for (const el of kids()) { if (el.tagName === 'H3') { on = el.textContent.trim() === name; continue; } if (on) out.push(el); }
    return out;
  }
  const h3s = () => kids().filter(e=>e.tagName === 'H3').map(e=>e.textContent.trim());
  const ITEMS = [];

  function itemHTML(it, i){
    const el = it.act && $(it.act);
    if (it.act && !el) return '';
    if (it.page && !h3s().includes(it.page)) return '';
    if (it.show && !it.show()) return '';   // v3.7.0 : entrée affichée sous condition (ex. Campagnes : liaison SERVICE 2.0 faite)
    const label = it.label || (el ? el.textContent.trim() : it.page);
    let tag = ''; try { tag = it.tag ? it.tag() : ''; } catch (e) {}
    return `<button class="mitem ${it.cls || ''}" data-mi="${i}">${ico(it.icon)}<span>${esc2(label)}</span>${tag ? `<span class="tagv">${esc2(tag)}</span>` : ''}</button>`;
  }
  function drawerHTML(){
    ITEMS.length = 0;
    let h = `<div class="mhead"><img src="logo.png" alt=""><div><b>CIF 2.0</b><small>Version ${esc2(ver())}</small></div></div>`;
    { const it = {act:'#btnGuide', icon:'help', label:'Mode d\'emploi'}; ITEMS.push(it); h += `<div style="padding-top:10px">${itemHTML(it, 0)}</div>`; }   // v4.0.0 : toujours visible, en premier
    for (const [title, list] of SECTIONS) {
      let s = '';
      for (const it of list) {
        if (it === '*') { for (const n of h3s()) if (!KNOWN.has(n)) { ITEMS.push({page:n, icon:'gear'}); s += itemHTML(ITEMS[ITEMS.length-1], ITEMS.length-1); } continue; }
        ITEMS.push(it); s += itemHTML(it, ITEMS.length-1);
      }
      if (title === 'Outils') for (const b of sectionEls('Outils')) if (b.tagName === 'BUTTON' && b.id && !SECTIONS.some(z=>z[1].some(x=>x.act === '#' + b.id))) { ITEMS.push({act:'#' + b.id, icon:'gear'}); s += itemHTML(ITEMS[ITEMS.length-1], ITEMS.length-1); }
      if (!s) continue;
      /* v3.3.8 : Réglages et Application repliables (fermés par défaut, état retenu) pour alléger le menu */
      if (FOLD.has(title)) { const open = foldOpen(title);
        h += `<button class="msect mfold${open ? ' open' : ''}" data-fold="${esc2(title)}" aria-expanded="${open}"><span>${esc2(title)}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg></button><div class="mfbody"${open ? '' : ' hidden'}>${s}</div>`; }
      else h += `<div class="msect">${esc2(title)}</div>` + s;
    }
    /* v3.7.4 : QR code d'accès (administrateur), bouton rouge tout en bas du menu — même présentation que dans SERVICE 2.0 */
    if (window.cifS2QrOk?.()) h += `<button class="mitem mqr" data-mqr>${ico('qr')}<span>QR code d'accès<small>à faire scanner par un agent</small></span></button>`;
    { ITEMS.push({act:'#btnAbout'}); h += `<button type="button" class="mitem" data-mi="${ITEMS.length - 1}" style="display:block;width:100%;min-height:44px;margin:14px 0 4px;border:0;background:none;box-shadow:none;text-align:center;font:inherit;font-size:12.5px;color:var(--muted)">© 2025-2027 Kevin F.</button>`; }
    return h;
  }

  /* Affichage jour / auto / nuit : pastille en bas du menu (comme SERVICE 2.0) */
  const TM = {
    jour:['Toujours clair', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'],
    auto:['Automatique (jour / nuit)', '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>'],
    nuit:['Toujours sombre', '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>']
  };
  function themeHTML(){
    const sel = document.getElementById('s_theme'); if (!sel) return '';
    const m = sel.value || 'auto';
    const hint = ($('#themeHint')?.textContent || '').replace(/^Aujourd'hui : j/, 'J').replace(/, nuit ensuite \(Monaco\)\./, '').replace(/\.$/, '');
    return `<div class="tseg-wrap"><div class="tseg" role="group" aria-label="Affichage jour / nuit">${['jour','auto','nuit'].map(k =>
      `<button type="button" data-tm="${k}" class="${k === m ? 'on' : ''}" aria-label="${TM[k][0]}">${'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + TM[k][1] + '</svg>'}</button>`).join('')}</div><small>${esc2(hint)}</small></div>`;
  }
  function setTheme(k){
    const sel = document.getElementById('s_theme'); if (!sel) return;
    sel.value = k; sel.dispatchEvent(new Event('change'));
    const w = drawer?.querySelector('.tseg-wrap'); if (w) w.outerHTML = themeHTML();
  }

  let drawer = null;
  function openDrawer(){
    closeDrawer(true);
    drawer = document.createElement('div'); drawer.id = 'cifDrawer';
    drawer.innerHTML = `<div class="scrim"></div><aside>${drawerHTML()}${themeHTML()}</aside>`;
    document.body.appendChild(drawer);
    drawer.querySelector('.scrim').onclick = ()=>closeDrawer();
    drawer.querySelector('aside').onclick = e => { const f = e.target.closest('[data-fold]');
      if (f) { const b = f.nextElementSibling, open = b.hidden; b.hidden = !open; f.classList.toggle('open', open); f.setAttribute('aria-expanded', open); foldSet(f.dataset.fold, open);
        if (open) setTimeout(()=>b.lastElementChild?.scrollIntoView({block:'nearest', behavior:'smooth'}), 30); return; }
      if (e.target.closest('[data-mqr]')) { closeDrawer(); return window.cifS2ShowQr?.(); }
      const t = e.target.closest('[data-tm]'); if (t) return setTheme(t.dataset.tm); const b = e.target.closest('[data-mi]'); if (b) choose(ITEMS[+b.dataset.mi]); };
  }
  function closeDrawer(now){
    const d = drawer; drawer = null; if (!d) return;
    if (now) return d.remove();
    d.classList.add('out'); setTimeout(()=>d.remove(), 170);
  }
  function choose(it){
    if (!it) return;
    closeDrawer();
    if (it.act) { $(it.act)?.click(); return; }
    const els = it.els ? it.els.map(s=>$(s)).filter(Boolean) : sectionEls(it.page);
    for (const el of kids()) el.classList.toggle('mhide', !els.includes(el));
    const h2 = SET.querySelector('.top h2');
    if (h2 && h2.firstChild && h2.firstChild.nodeType === 3) h2.firstChild.textContent = (it.title || it.label || it.page) + ' ';
    $('#verTag')?.classList.toggle('mhide', it.page !== 'Application');
    SET.classList.add('mpage'); SET.classList.remove('hidden');
    SET.querySelector('.body')?.scrollTo?.(0, 0);
  }

  window.cifOpenLink = () => choose({page:'SERVICE 2.0', title:'SERVICE 2.0'});   // v3.9.7 : liste « Prêt à servir »
  window.cifOpenNews = () => choose({page:'Application', title:'Application'});   // v3.7.5 : bouton « Nouveautés » du bandeau de mise à jour
  // Le bouton garde ses actions habituelles (mise à jour des champs) ; seul l'affichage change.
  BTN.addEventListener('click', ()=>setTimeout(openDrawer, 0));
  // Retour d'une rubrique : on revient au menu
  $('#setBack')?.addEventListener('click', ()=>setTimeout(openDrawer, 0));
  // Rubrique fermée par n'importe quel chemin (verrouillage, outil lancé…) : on oublie la rubrique
  new MutationObserver(()=>{ if (SET.classList.contains('hidden') && SET.classList.contains('mpage')) SET.classList.remove('mpage'); }).observe(SET, {attributes:true, attributeFilter:['class']});
  // Verrouillage : le menu se ferme aussi
  new MutationObserver(()=>{ if (!$('#lock')?.classList.contains('hidden')) closeDrawer(true); }).observe($('#lock'), {attributes:true, attributeFilter:['class']});
})();
} catch (e) { console.error('[CIF] menu', e); setTimeout(()=>{ throw e; }); }
/* v3.7.5 : après une mise à jour, petit bandeau « Mise à jour installée » avec un bouton « Nouveautés »
   (même présentation dans SERVICE 2.0 et CIF 2.0). Il s'affiche une fois, appli ouverte, et se ferme seul au bout de 20 s. */
(() => {
  const K = 'cif.lastVer', cur = (window.CIF && CIF.version) || '';
  let prev = null; try { prev = localStorage.getItem(K); if (!prev) localStorage.setItem(K, cur); } catch (e) { return; }
  if (!prev || prev === cur) return;
  const st = document.createElement('style');
  st.textContent = `#newsBar{position:fixed;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 10px);z-index:900;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 14px;border-radius:14px;background:#14532d;color:#fff;box-shadow:0 6px 20px rgba(0,0,0,.35);font-size:14.5px;line-height:1.3;max-width:520px;margin:0 auto;animation:nbIn .25s ease-out}
#newsBar svg{width:22px;height:22px;flex:none;color:#86efac}
#newsBar .nb-t{flex:1;min-width:0}#newsBar .nb-t small{display:block;opacity:.8;font-size:12px}
#newsBar .nb-go{border:0;border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px;color:#111;background:linear-gradient(180deg,#fbfbfc 0%,#e3e5e9 45%,#b9bdc4 100%);flex:none}
#newsBar .nb-x{border:0;background:none;color:#fff;opacity:.7;font-size:20px;line-height:1;padding:4px 6px;flex:none}
@keyframes nbIn{from{transform:translateY(-12px);opacity:0}to{transform:none;opacity:1}}`;
  document.head.appendChild(st);
  const ready = () => !!window.cifOpenNews && document.getElementById('lock')?.classList.contains('hidden');
  let tries = 0;
  const show = () => {
    if (!ready()) { if (++tries < 600) setTimeout(show, 1000); return; }
    try { localStorage.setItem(K, cur); } catch (e) {}
    const b = document.createElement('div'); b.id = 'newsBar'; b.setAttribute('role', 'status');
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg><div class="nb-t">Mise à jour installée<small>Version ${cur}</small></div><button class="nb-go" type="button">Nouveautés</button><button class="nb-x" type="button" aria-label="Fermer">×</button>`;
    document.body.appendChild(b);
    const close = () => { clearTimeout(t); b.remove(); }, t = setTimeout(close, 20000);
    b.querySelector('.nb-x').onclick = close;
    b.querySelector('.nb-go').onclick = () => { close(); window.cifOpenNews(); };
  };
  setTimeout(show, 1200);
})();
