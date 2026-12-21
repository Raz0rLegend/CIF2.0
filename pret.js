'use strict';
/* CIF 2.0 — v3.9.7 : première installation et réseau.
   1. « Prêt à servir » : ce qu'il reste à faire, en haut de la liste des fiches, coché tout seul (même idée que SERVICE 2.0).
   2. Code maître collé : proposition de vider le presse-papiers dès que la liaison est faite.
   3. Bandeau « Hors réseau » : ce qui attend de partir, tant que ce n'est pas parti (file d'attente de terrain.js). */
try {
(() => {
  const $ = s => document.querySelector(s);
  const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent), PHONE = IOS || /Android/.test(navigator.userAgent);
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  document.head.insertAdjacentHTML('beforeend', `<style id="cifPret">
#lockForm p.rd-ios{margin:0 0 14px;padding:10px 12px;border-radius:12px;background:#3a2c0b;color:#ffe2a8;font-size:14px;line-height:1.4;text-align:left}
#rdCard{position:relative;z-index:2;margin:10px 12px 4px;padding:12px 14px 4px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}
#rdCard h3{margin:0 0 4px;font-size:16px}
#rdCard .rd-r{display:flex;align-items:center;gap:12px;width:100%;min-height:48px;padding:8px 0;border:0;border-top:1px solid var(--line);background:none;color:inherit;font:inherit;text-align:left;box-sizing:border-box}
#rdCard .rd-r:disabled{opacity:.5}
#rdCard .rd-r b{display:block;font-size:15px}
#rdCard .rd-r small{display:block;color:var(--muted);font-size:13px;line-height:1.35}
#rdCard .rd-o{flex:0 0 24px;height:24px;border-radius:12px;border:2px solid var(--muted);box-sizing:border-box;display:grid;place-items:center;font-size:14px;font-weight:800}
#rdCard .ok .rd-o{border-color:#3fb56b;background:#3fb56b;color:#08140c}
#netBar{display:none;align-items:center;gap:12px;padding:10px 14px;background:#4a3508;color:#ffe2a8;font-size:14px;line-height:1.35;position:relative;z-index:4}
#netBar.on{display:flex}
#netBar span{flex:1;min-width:0}
#netBar b{display:block;font-size:15px}
#netBar button{flex:0 0 auto;min-height:40px;padding:0 14px;border:0;border-radius:10px;background:#ffe2a8;color:#2a1d00;font:inherit;font-weight:700}
#clipBar{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 16px);z-index:9000;max-width:520px;margin:0 auto;padding:14px 16px;border-radius:16px;background:#1f2a3a;color:#e6eefb;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:15px;line-height:1.4}
#clipBar div{display:flex;gap:8px;margin-top:12px}
#clipBar button{flex:1;min-height:46px;border:0;border-radius:12px;font:inherit;font-weight:700;background:#33445c;color:inherit}
#clipBar button.p{background:#f2f2f2;color:#111}
</style>`);

  /* ---------- 1. prêt à servir ---------- */
  // iPhone : l'appli ouverte dans Safari et celle de l'écran d'accueil ne partagent rien, tout serait à refaire
  if (IOS && !installed()) $('#lockForm .app')?.insertAdjacentHTML('afterend', '<p class="rd-ios"><b>Installe d\'abord l\'appli :</b> dans Safari, touche Partager, puis « Sur l\'écran d\'accueil », et ouvre-la depuis son icône. Sinon, tout sera à refaire.</p>');
  const LATER = 'cif.readyLater', later = () => { try { return localStorage.getItem(LATER) === '1'; } catch (e) { return false; } };
  function items() {
    const link = !!window.cifS2Ready?.(), L = [{ok: true, t: 'Code personnel', s: ''}];
    if (PHONE && !installed()) L.push({t: 'Mettre l\'appli sur l\'écran d\'accueil', s: IOS ? 'Safari › Partager › « Sur l\'écran d\'accueil »' : 'Menu ⋮ du navigateur › « Ajouter à l\'écran d\'accueil »'});
    L.push({ok: link, a: 'link', t: 'Relier à SERVICE 2.0', s: link ? '' : 'Indicatif, code maître, puis QR code affiché par un gradé'});
    if (!link) L.push({t: 'Activer les notifications', s: 'Après la liaison', off: 1});
    else if (window.cifPush?.on()) L.push({ok: window.cifPush.active(), a: 'push', t: 'Activer les notifications', s: window.cifPush.active() ? '' : 'Missions, diffusions de recherche, stationnements abusifs'});
    return L;
  }
  function card() {
    $('#rdCard')?.remove(); if (later() || TAB === 'archived' || SEL) return;
    const L = items(); if (L.every(x => x.ok)) return;
    $('#list').insertAdjacentHTML('afterbegin', `<div id="rdCard"><h3>Prêt à servir</h3>${L.map(x => { const tap = x.a && !x.ok; return `<${tap || x.off ? 'button type="button"' : 'div'} class="rd-r${x.ok ? ' ok' : ''}"${tap ? ` data-rd="${x.a}"` : ''}${x.off ? ' disabled' : ''}><span class="rd-o">${x.ok ? '✓' : ''}</span><span><b>${x.t}</b>${x.s ? `<small>${x.s}</small>` : ''}</span></${tap || x.off ? 'button' : 'div'}>`; }).join('')}
      <button type="button" class="rd-r" data-rd="later"><small>Masquer cette liste</small></button></div>`);
  }
  { const _r = render; render = function (...a) { const r = _r.apply(this, a); try { card(); } catch (e) { console.error(e); } return r; }; }
  $('#list').addEventListener('click', async e => {
    const b = e.target.closest('[data-rd]'); if (!b) return; e.stopPropagation();
    if (b.dataset.rd === 'later') { try { localStorage.setItem(LATER, '1'); } catch (x) {} card(); }
    else if (b.dataset.rd === 'link') window.cifOpenLink?.();
    else { await window.cifPush.toggle(); card(); }
  }, true);
  window.cifReadyPaint = card;   // appelé par service2.js quand la liaison change

  /* ---------- 2. presse-papiers ---------- */
  let pasted = false;
  document.addEventListener('paste', e => { if (e.target.matches?.('#s2Code,#s2Re')) pasted = true; }, true);
  window.cifClipAsk = () => {
    if (!pasted || $('#clipBar')) return; pasted = false;
    document.body.insertAdjacentHTML('beforeend', `<div id="clipBar" role="dialog" aria-label="Vider le presse-papiers"><b>Code maître accepté.</b> Il est encore dans ton presse-papiers. Efface-le, sauf si tu dois aussi le coller dans SERVICE 2.0.<div><button type="button" class="k">J'en ai encore besoin</button><button type="button" class="p">Effacer</button></div></div>`);
    const b = $('#clipBar');
    b.querySelector('.k').onclick = () => { b.remove(); toast('Pense à copier un autre mot ensuite'); };
    b.querySelector('.p').onclick = async () => { try { await navigator.clipboard.writeText('-'); toast('Presse-papiers effacé'); } catch (x) { toast('Copie un autre mot pour l\'effacer'); } b.remove(); };
  };

  /* ---------- 3. hors réseau ---------- */
  $('#app > header, header').insertAdjacentHTML('afterend', '<div id="netBar" role="status"><span></span><button type="button">Réessayer</button></div>');
  const bar = $('#netBar');
  function net() {
    const off = !navigator.onLine, Q = window.cifQueueList?.() || [], n = Q.length;
    bar.classList.toggle('on', off || n > 0); if (!off && !n) return;
    const by = {}; Q.forEach(w => { by[w] = (by[w] || 0) + 1; });
    const what = Object.entries(by).map(([w, k]) => k > 1 ? `${k} × ${w.toLowerCase()}` : w.toLowerCase()).join(', ');
    bar.firstElementChild.innerHTML = `<b>${off ? 'Hors réseau' : 'Envoi en attente'}</b>${n ? `${esc(what)} : en attente d'envoi. Garde l'appli ouverte.` : 'Tes fiches restent enregistrées sur ce téléphone.'}`;
    bar.lastElementChild.hidden = off || !n;
  }
  bar.lastElementChild.onclick = () => window.cifQueueFlush?.();
  window.addEventListener('online', net); window.addEventListener('offline', net);
  window.cifNetPaint = net; net();
})();
} catch (e) { console.error('pret.js', e); }
