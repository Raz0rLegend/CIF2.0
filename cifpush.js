'use strict';
/* CIF 2.0 — v3.8.0 (PRÉPARÉ, branche « notifications ») : notifications sur le téléphone, par le même relais que SERVICE 2.0.
   Réglages du relais (adresse, clé publique VAPID, clé du relais) lus dans les données partagées, via la liaison SERVICE 2.0 :
   rien dans le code public. Sans eux, rien ne s'affiche, rien ne part.
   Envois : mission ajoutée ou mise à jour par un collègue du secteur, rappel 15 min avant une mission, stationnement abusif
   à vérifier (48 h), nouvelle diffusion de recherche, déclaration de campagne à valider (pour les gradés, dans SERVICE 2.0).
   Le texte affiché est fixé par le relais : aucun nom, aucune plaque, aucun lieu. */
(()=>{
  const KEY = 'cif.push';
  const cfg = () => window.cifPushCfg?.() || null;
  const me = () => window.cifS2Me?.() || '';
  const on = () => { const c = cfg(); return !!(c && c.url && c.vapid && c.key && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window); };
  const active = () => on() && Notification.permission === 'granted' && localStorage.getItem(KEY) === me();
  const call = (p, body) => fetch(cfg().url.replace(/\/+$/, '') + p, {method:'POST', headers:{'Content-Type':'application/json', Authorization:'Relay ' + cfg().key}, body:JSON.stringify(body)});
  const u8 = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
  async function enable(){
    if (!me()) return toast('Relie d\'abord CIF à SERVICE 2.0');
    const p = await Notification.requestPermission();
    if (p !== 'granted') return toast(/iPhone|iPad/.test(navigator.userAgent) ? 'Notifications refusées : Réglages iPhone › Notifications › CIF 2.0' : 'Notifications refusées par le téléphone');
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:u8(cfg().vapid)});
    const r = await call('/sub', {id:me(), app:'cif', sub:sub.toJSON()});
    if (!r.ok) return toast('Relais injoignable (HTTP ' + r.status + ')');
    localStorage.setItem(KEY, me()); await call('/ping', {to:[me()], kind:'testc'}).catch(()=>{});
    toast('Notifications activées sur ce téléphone');
  }
  async function disable(){
    try { const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
      if (sub) { await call('/unsub', {id:me(), app:'cif', endpoint:sub.endpoint}).catch(()=>{}); await sub.unsubscribe(); } } catch {}
    localStorage.removeItem(KEY); toast('Notifications désactivées sur ce téléphone');
  }
  const uniq = a => [...new Set((a || []).filter(Boolean))];
  window.cifPush = {
    on, active,
    toggle: () => (active() ? disable() : enable()).catch(e => toast('Notifications : ' + e.message)),
    admin(kind){ const c = cfg(); return c && c.url && c.key ? call('/ping', {to:['A29'], kind, who:me()}).catch(()=>{}) : null; },   // v3.9.7 : administrateur seul (codes faux)
    ping(to, kind){ if (!on()) return; const a = uniq(to).filter(x => x !== me()); for (let i = 0; i < a.length; i += 8) call('/ping', {to:a.slice(i, i + 8), kind}).catch(()=>{}); },
    later(ref, at, to, kind){ if (!on()) return; const a = uniq(to); if (a.length) call('/later', {ref, at, to:a.slice(0, 150), kind}).catch(()=>{}); },
    cancel(ref){ if (!on()) return; call('/cancel', {ref}).catch(()=>{}); }
  };
})();
