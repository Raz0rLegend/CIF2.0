'use strict';
/* CIF 2.0 — v3.8.0 (PRÉPARÉ, branche « notifications ») : notifications sur le téléphone, par le même relais que SERVICE 2.0.
   Réglages du relais (adresse, clé publique VAPID, clé du relais) lus dans les données partagées, via la liaison SERVICE 2.0 :
   rien dans le code public. Sans eux, rien ne s'affiche, rien ne part.
   Envois : mission ajoutée ou mise à jour par un collègue du secteur, rappel 15 min avant une mission et à l'heure, stationnement abusif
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
    /* v3.9.13 : rendent le code de réponse du relais (0 = pas de réseau) : l'appelant sait si le rappel est vraiment programmé */
    async later(ref, at, to, kind){ if (!on()) return 0; const a = uniq(to); return a.length ? call('/later', {ref, at, to:a.slice(0, 150), kind}).then(r => r.status, () => 0) : 200; },
    async cancel(ref){ return on() ? call('/cancel', {ref}).then(r => r.status, () => 0) : 0; },
    /* essai complet d'un rappel : programmé dans 2 minutes, donc par le déclencheur planifié du relais (comme une vraie mission) */
    async test(){
      const s = await this.later('t:' + me() + '-essai', Date.now() + 120e3, [me()], 'testc'); if (s !== 200) return s ? `Relais : refus (HTTP ${s})` : 'Relais injoignable (réseau ?)';
      const c = await call('/check', {}).then(r => r.ok ? r.json() : {v:0}, () => ({v:0})), at = new Date(Date.now() + 180e3), h = `${at.getHours()}h${String(at.getMinutes()).padStart(2, '0')}`;
      return `Rappel d'essai demandé : il doit sonner avant ${h}. Verrouille le téléphone et attends.` + (!c.v ? ' Relais ancien : colle le nouveau worker.' : Date.now() - (c.cron || 0) > 20 * 60e3 ? ' Attention : le déclencheur planifié (Cron) ne donne pas signe de vie ; normal pendant les 15 premières minutes après un changement.' : ' Déclencheur planifié actif.');
    }
  };
})();
