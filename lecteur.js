'use strict';
/* CIF 2.0 — lecteur.js (v4.0.0) : lecture des plaques par deux petits réseaux spécialisés, entièrement sur le téléphone (aucune photo envoyée).
   1. « repère » trouve la plaque dans l'image (voiture, 2 roues, penchée, loin) ; 2. « lit » en donne les caractères et le pays probable.
   Moteur : ONNX Runtime, version simple (processeur seul, un seul fil) : les versions qui passent par la carte graphique
   saturent la mémoire sur iPhone (iOS 26.2 et suivants). Fichiers du dossier moteur/ : origine et licences dans lib/README.md ;
   leur empreinte est vérifiée à chaque chargement, puis ils sont rangés sur le téléphone. Les « .bin.js » sont des données, jamais exécutées comme script.
   En essai : mode développeur seulement. Si le moteur fait fermer l'appli deux fois, il se désactive et l'ancienne lecture reprend seule. */
try {
(()=>{
  Object.assign(LIBX, {
    nOrt: {h:'f28b6bdd344d5e1d7af3df8cb84729adb1a6ce9b4e506e878165dfdca1dc501a', u:['./moteur/ort.js']},
    nMjs: {h:'745eb7c0ce6f18a6aa521971b2877babc7ffb27eecb58ab3bc6e5ef4692672e8', u:['./moteur/ort-charge.js']},
    nWasm: {bin:1, h:'207d02be4591c156b0a98f024f3d58005b5b04c92274d759fb390338c63559ea', u:['./moteur/ort-wasm.bin.js']},
    nDet: {bin:1, h:'938a34ce868da69432fd5a872f24337b86e3dc8753426e16ae18163f615c2a2c', u:['./moteur/plaque-repere.bin.js']},
    nLit: {bin:1, h:'384bbbd2cea3ef54761d3df70822ef3a349ee1a112aeafddbe0e3ba06bc6e47b', u:['./moteur/plaque-lit.bin.js']}
  });
  const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_', GUARD = 'cifNetTry', VER = window.CIF?.version || '';
  const REG = {0:'AL', 1:'AND', 5:'A', 9:'B', 12:'BG', 15:'HR', 16:'CY', 17:'CZ', 18:'DK', 19:'EST', 20:'FIN', 21:'F', 23:'D', 25:'GR', 27:'H', 30:'IRL', 32:'I', 33:'LV', 34:'FL', 35:'LT', 36:'L', 38:'M', 41:'MC', 43:'NL', 46:'N', 47:'PL', 48:'P', 50:'RO', 51:'RSM', 52:'SRB', 54:'SK', 55:'SLO', 56:'E', 57:'S', 58:'CH', 60:'TR', 62:'UA', 63:'GB'};
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { return null; } };
  const tries = () => { const [a, n] = (LS(GUARD) || '').split(':'); return a === VER ? +n || 0 : 0; };   /* une nouvelle version redonne sa chance au moteur */
  let eng = null, ko = false, core = null;
  const usable = () => !ko && !!window.cifIsDev?.() && tries() < 2;
  const url = (d, t) => URL.createObjectURL(new Blob([d], {type:t}));
  /* fichiers du téléphone, téléchargés (et vérifiés) une seule fois */
  async function files(KS, mo){
    const L = {}; let told = false;
    for (const k of KS) {
      let d = await dbGet('meta', k).catch(()=>null);
      if (!await libOk(k, d)) { if (!told) { told = true; toast(`Premier usage : téléchargement de la nouvelle lecture (≈ ${mo} Mo)…`); } d = await libGet(k); await dbPut('meta', d, k).catch(()=>{}); }
      L[k] = d;
    }
    return L;
  }
  /* moteur commun aux plaques et aux pièces */
  const runtime = () => core ||= (async ()=>{
    const L = await files(['nOrt','nMjs','nWasm'], 11);
    if (!window.ort) await new Promise((res, rej)=>{ const u = url(L.nOrt, 'text/javascript'), s = document.createElement('script'); s.src = u; s.onload = () => { URL.revokeObjectURL(u); res(); }; s.onerror = rej; document.head.appendChild(s); });
    const env = window.ort.env; env.logLevel = 'error'; env.wasm.numThreads = 1; env.wasm.proxy = false; env.wasm.wasmPaths = {mjs:url(L.nMjs, 'text/javascript'), wasm:url(L.nWasm, 'application/wasm')};
  })().catch(e=>{ core = null; throw e; });
  const session = (d, o = {}) => window.ort.InferenceSession.create(new Uint8Array(d), {executionProviders:['wasm'], graphOptimizationLevel:'all', ...o}).then(s=>{ const p = env => { for (const k of ['mjs','wasm']) if (env[k]) { URL.revokeObjectURL(env[k]); delete env[k]; } }; p(window.ort.env.wasm.wasmPaths || {}); return s; });   /* moteur démarré : adresses temporaires (11 Mo) rendues */
  window.cifNet = {files, runtime, session, VER, LS};
  async function start(){
    await runtime(); const L = await files(['nDet','nLit'], 13);
    LS(GUARD, VER + ':' + (tries() + 1));   /* effacé si la lecture à blanc se passe bien : deux fermetures brutales de suite = désactivé */
    const E = {det:await session(L.nDet), lit:await session(L.nLit)}, c = canvas(520, 124).canvas;
    await find(E, c); await chars(E, c, [0, 0, 520, 124], 0, 'F'); LS(GUARD, null);
    return E;
  }
  const engine = () => eng ||= start().catch(e=>{ ko = !/offline/.test(e?.message); eng = null; throw e; });
  const size = i => [i.naturalWidth || i.width, i.naturalHeight || i.height];
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', {willReadFrequently:true}); g.imageSmoothingQuality = 'high'; return g; };
  const gd = canvas(256, 256), gl = canvas(128, 64);

  /* plaque la plus sûre de l'image : [x, y, largeur, hauteur], ou null */
  async function find(E, img){
    const [w, h] = size(img), N = 256, k = Math.min(N / w, N / h), nw = w * k, nh = h * k, px = (N - nw) / 2, py = (N - nh) / 2;
    gd.fillStyle = '#727272'; gd.fillRect(0, 0, N, N); gd.drawImage(img, px, py, nw, nh);
    const d = gd.getImageData(0, 0, N, N).data, t = new Float32Array(3*N*N);
    for (let i = 0, j = 0; i < N*N; i++, j += 4) { t[i] = d[j] / 255; t[i + N*N] = d[j+1] / 255; t[i + 2*N*N] = d[j+2] / 255; }
    const o = (await E.det.run({images:new window.ort.Tensor('float32', t, [1, 3, N, N])}))[E.det.outputNames[0]].data; let b = -1;
    for (let i = 0; i + 7 <= o.length; i += 7) if (o[i+6] > .25 && (b < 0 || o[i+6] > o[b+6])) b = i;
    if (b < 0) return null;
    const x0 = Math.max(0, (o[b+1] - px) / k), y0 = Math.max(0, (o[b+2] - py) / k), x1 = Math.min(w, (o[b+3] - px) / k), y1 = Math.min(h, (o[b+4] - py) / k);
    return x1 - x0 > 20 && y1 - y0 > 8 ? [x0, y0, x1 - x0, y1 - y0] : null;
  }
  /* caractères d'une zone : {v, conf (le moins sûr des caractères), reg, rp} */
  async function chars(E, img, [x, y, w, h], m, pays){
    const [W, H] = size(img), X = Math.max(0, x - w*m), Y = Math.max(0, y - h*m*2), R = Math.min(W, x + w*(1+m)), B = Math.min(H, y + h*(1+2*m));
    gl.drawImage(img, X, Y, R - X, B - Y, 0, 0, 128, 64);
    const d = gl.getImageData(0, 0, 128, 64).data, t = new Uint8Array(128*64*3);
    for (let i = 0, j = 0; j < d.length; j += 4) { t[i++] = d[j]; t[i++] = d[j+1]; t[i++] = d[j+2]; }
    const o = await E.lit.run({[E.lit.inputNames[0]]:new window.ort.Tensor('uint8', t, [1, 64, 128, 3])}), q = o[E.lit.outputNames[0]].data, g = o[E.lit.outputNames[1]]?.data || [];
    const top = (s, ok) => { let b = -1; for (let c = 0; c < 37; c++) if ((!ok || ok.test(A[c])) && (b < 0 || q[s*37+c] > q[s*37+b])) b = c; return [A[b], q[s*37+b]]; };
    let S = []; for (let s = 0; s < 10; s++) { const r = top(s); if (r[0] !== '_') S.push([...r, s]); }
    /* plaque à 7 caractères de France ou d'Italie : deux lettres (jamais I, O ni U), trois chiffres, deux lettres */
    if (S.length === 7 && /^(F|I|MC)$/.test(pays)) {
      const F = S.map(([, , s], i)=>[...top(s, i < 2 || i > 4 ? /[A-HJ-NP-TV-Z]/ : /\d/), s]);
      if (F.filter((c, i)=>c[0] !== S[i][0]).length <= 2 && F.every(c=>c[1] > .02)) S = F.map((c, i)=>c[0] === S[i][0] ? c : [c[0], Math.max(c[1], .5), c[2]]);
    }
    let v = S.map(c=>c[0]).join('');
    if (pays === 'MC' || (v.length === 5 && /^VV\d{3}$|^\d{3}VV$/.test(v))) v = v.replace(/VV/, 'W');   /* W lu en deux V : Monaco n'a que 4 caractères */
    let r = 0; for (let i = 1; i < g.length; i++) if (g[i] > g[r]) r = i;
    return {v, conf:S.length ? Math.min(...S.map(c=>c[1])) : 0, reg:REG[r] || null, rp:g[r] || 0};
  }
  /* lecture complète ; sure : deux cadrages différents donnent la même plaque, nettement */
  async function read(img, pays){
    if (!usable()) return null;
    const E = await engine(), z = await find(E, img), [w, h] = size(img);
    const a = z && await chars(E, img, z, .02, pays), b = await chars(E, img, z || [0, 0, w, h], z ? .07 : 0, pays);
    const r = !a ? b : a.v === b.v ? {...a, conf:Math.max(a.conf, b.conf)} : a.conf >= b.conf ? a : b;
    if (r.v.length < 3 || !/\d/.test(r.v) || (!z && r.conf < .8)) return null;
    return {...r, box:z, sure:!!a && a.v === b.v && r.conf > .85, same:!!a && a.v === b.v};
  }
  window.cifPlateNet = {read, usable, warm:() => usable() ? engine() : Promise.resolve(null)};
})();
} catch (e) { console.error('[CIF] lecteur', e); setTimeout(()=>{ throw e; }); }
