'use strict';
/* CIF 2.0 — lecture.js (v4.0.0) : lecture des pièces d'identité par réseaux spécialisés, entièrement sur le téléphone (aucune photo envoyée).
   1. « texte-repere » (PP-OCRv5) trouve les lignes ; 2. « texte-lit » (PP-OCRv5 latin) lit le texte imprimé, accents compris ;
   3. « bande-lit » (FastMRZ) ne lit que la bande « <<< ». L'analyse des champs reste celle de pieces.js, qui garde l'ancien moteur en second avis.
   Même moteur que les plaques (lecteur.js). En essai : mode développeur seulement ; deux fermetures brutales de suite au démarrage = désactivé. */
try {
(()=>{
  Object.assign(LIBX, {
    tDet: {bin:1, h:'1eb7b4f7ab657ebd1c66d5f79bca7497f29768a2e3c15e52daecbba1a8e4a039', u:['./moteur/texte-repere.bin.js']},
    tLit: {bin:1, h:'e3a6bfeea1c8a01d6fccfd480a0bd363fd907f8c65931e228bb2736f5c3e142f', u:['./moteur/texte-lit.bin.js']},
    tSig: {h:'5c397c267d7b8285ac13f4eee18d188573a607b403a1720c67d73882665be409', u:['./moteur/texte-signes.json']},
    tMrz: {bin:1, h:'a0eb0460d45d30bce02c79d1492c4528ba1b1f9ebcbbcc1f7ccfc3d6edef7318', u:['./moteur/bande-lit.bin.js']}
  });
  const N = window.cifNet; if (!N) return;
  const GUARD = 'cifDocTry', tries = () => { const [a, n] = (N.LS(GUARD) || '').split(':'); return a === N.VER ? +n || 0 : 0; };
  let eng = null, ko = false;
  const usable = () => !ko && !!window.cifIsDev?.() && tries() < 2;
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const g = c.getContext('2d', {willReadFrequently:true}); g.imageSmoothingQuality = 'high'; return g; };
  const engine = () => eng ||= (async ()=>{
    await N.runtime(); const L = await N.files(['tDet','tLit','tSig','tMrz'], 15);
    N.LS(GUARD, N.VER + ':' + (tries() + 1));
    const o = {enableCpuMemArena:false, enableMemPattern:false};   /* tailles d'image variables : pas de réserve de mémoire conservée */
    const E = {det:await N.session(L.tDet, o), lit:await N.session(L.tLit, o), mrz:await N.session(L.tMrz), A:['', ...JSON.parse(L.tSig), ' ']};
    await run(E, canvas(320, 200).canvas); N.LS(GUARD, null); return E;
  })().catch(e=>{ ko = !/offline/.test(e?.message); eng = null; throw e; });
  const T = (d, s) => new window.ort.Tensor('float32', d, s);

  /* lignes de texte : [{x0, y0, x1, y1, a}] en points de l'image, a = pente */
  async function boxes(E, c){
    const k = Math.min(1, 960 / Math.max(c.width, c.height)), w = Math.max(32, Math.round(c.width * k / 32) * 32), h = Math.max(32, Math.round(c.height * k / 32) * 32), g = canvas(w, h);
    g.drawImage(c, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, n = w * h, t = new Float32Array(3 * n), M = [.406, .456, .485], S = [.225, .224, .229];
    for (let i = 0, j = 0; i < n; i++, j += 4) for (let q = 0; q < 3; q++) t[i + q * n] = (d[j + 2 - q] / 255 - M[q]) / S[q];   /* bleu, vert, rouge */
    const p = (await E.det.run({[E.det.inputNames[0]]:T(t, [1, 3, h, w])}))[E.det.outputNames[0]].data, lab = new Uint8Array(n), B = [], st = [], X = c.width / w, Y = c.height / h;
    for (let i0 = 0; i0 < n; i0++) { if (lab[i0] || p[i0] < .3) continue;
      let a = 0, s = 0, mx = 0, my = 0, xx = 0, xy = 0, x0 = w, x1 = 0, y0 = h, y1 = 0; lab[i0] = 1; st.push(i0);
      while (st.length) { const i = st.pop(), x = i % w, y = (i / w) | 0; a++; s += p[i]; mx += x; my += y; xx += x * x; xy += x * y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x > 0 && !lab[i-1] && p[i-1] >= .3) { lab[i-1] = 1; st.push(i-1); } if (x < w-1 && !lab[i+1] && p[i+1] >= .3) { lab[i+1] = 1; st.push(i+1); } if (y > 0 && !lab[i-w] && p[i-w] >= .3) { lab[i-w] = 1; st.push(i-w); } if (y < h-1 && !lab[i+w] && p[i+w] >= .3) { lab[i+w] = 1; st.push(i+w); } }
      if (a < 12 || s / a < .5) continue;
      const vx = xx / a - (mx / a) ** 2, sl = vx > 30 ? (xy / a - mx * my / a / a) / vx : 0, L = x1 - x0 + 1, H = Math.min(y1 - y0 + 1, a / L * 1.08), cy = my / a, dl = L * H * 1.6 / (2 * (L + H));
      B.push({x0:Math.max(0, (x0 - dl) * X), x1:Math.min(c.width, (x1 + 1 + dl) * X), cy:cy * Y, cx:mx / a * X, h:(H + 2 * dl) * Y, a:sl * Y / X, w:L}); }
    return B;
  }
  /* la pente commune des lignes, pour remettre la pièce droite */
  const slope = B => { const L = B.filter(b=>b.w > 60).map(b=>[b.a, b.w]).sort((p, q)=>p[0] - q[0]); let s = L.reduce((t, x)=>t + x[1], 0) / 2; for (const [a, w] of L) { s -= w; if (s <= 0) return a; } return 0; };
  function turn(c, a){ const g = canvas(c.width, c.height); g.fillStyle = '#888'; g.fillRect(0, 0, c.width, c.height); g.translate(c.width / 2, c.height / 2); g.rotate(-Math.atan(a)); g.drawImage(c, -c.width / 2, -c.height / 2); return g.canvas; }

  async function line(E, c, b){
    const H = 48, w = Math.min(1600, Math.max(48, Math.round((b.x1 - b.x0) * H / b.h))), g = canvas(w, H); g.drawImage(c, b.x0, b.cy - b.h / 2, b.x1 - b.x0, b.h, 0, 0, w, H);
    const d = g.getImageData(0, 0, w, H).data, n = w * H, t = new Float32Array(3 * n); for (let i = 0, j = 0; i < n; i++, j += 4) for (let q = 0; q < 3; q++) t[i + q * n] = d[j + 2 - q] / 127.5 - 1;
    const o = (await E.lit.run({[E.lit.inputNames[0]]:T(t, [1, 3, H, w])}))[E.lit.outputNames[0]], [, L, C] = o.dims, p = o.data; let s = '', last = 0, q = 0, k = 0;
    for (let i = 0; i < L; i++) { let m = 0; for (let j = 1; j < C; j++) if (p[i*C + j] > p[i*C + m]) m = j; if (m && m !== last) { s += E.A[m] ?? ''; q += p[i*C + m]; k++; } last = m; }
    return {t:s.trim().replace(/[īēāōū]/g, c=>({ī:'ï', ē:'ê', ā:'â', ō:'ô', ū:'û'})[c]), p:k ? q / k : 0};
  }
  /* une ligne de la bande : zone serrée sur l'encre, puis lecture à 640 × 32 */
  const CH = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ<';
  async function band(E, c, b){
    const X = Math.max(0, b.x0 - b.h * .3), R = Math.min(c.width, b.x1 + b.h * .3), Y = Math.max(0, b.cy - b.h * .62), Q = Math.min(c.height, b.cy + b.h * .62), W = Math.round(R - X), Hh = Math.round(Q - Y); if (W < 60 || Hh < 8) return '';
    const g = canvas(W, Hh); g.drawImage(c, X, Y, W, Hh, 0, 0, W, Hh); const d = g.getImageData(0, 0, W, Hh).data, G = new Float32Array(W * Hh); for (let i = 0; i < G.length; i++) G[i] = .299 * d[i*4] + .587 * d[i*4+1] + .114 * d[i*4+2];
    /* encre : nettement plus sombre que la moyenne des colonnes voisines */
    const col = new Float32Array(W); for (let x = 0; x < W; x++) { let m = 0; for (let y = 0; y < Hh; y++) m += G[y*W + x]; col[x] = m / Hh; }
    const loc = new Float32Array(W), r = Hh; let acc = 0, a0 = 0, a1 = -1; for (let x = 0; x < W; x++) { while (a1 < Math.min(W - 1, x + r)) acc += col[++a1]; while (a0 < x - r) acc -= col[a0++]; loc[x] = acc / (a1 - a0 + 1); }
    const row = new Float32Array(Hh), cx = new Float32Array(W); for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) if (G[y*W + x] < loc[x] - 22) { row[y]++; cx[x]++; }
    /* bloc de lignes de points qui contient le milieu */
    const th = W * .035; let y0 = Hh >> 1, y1 = Hh >> 1; while (y0 > 0 && row[y0 - 1] > th) y0--; while (y1 < Hh - 1 && row[y1 + 1] > th) y1++;
    let x0 = 0, x1 = W - 1; while (x0 < W && cx[x0] < 2) x0++; while (x1 > x0 && cx[x1] < 2) x1--;
    if (y1 - y0 < Hh * .25) { y0 = Math.round(Hh * .2); y1 = Math.round(Hh * .8); } if (x1 - x0 < W * .5) { x0 = 0; x1 = W - 1; }
    y0 = Math.max(0, y0 - 2); y1 = Math.min(Hh, y1 + 3); x0 = Math.max(0, x0 - 3); x1 = Math.min(W, x1 + 4);
    const o = canvas(640, 32); o.drawImage(g.canvas, x0, y0, x1 - x0, y1 - y0, 0, 0, 640, 32); const e = o.getImageData(0, 0, 640, 32).data, v = new Float32Array(640 * 32); for (let i = 0; i < v.length; i++) v[i] = .299 * e[i*4] + .587 * e[i*4+1] + .114 * e[i*4+2];
    const s = Float32Array.from(v).sort(), lo = s[Math.floor(s.length * .02)], hi = Math.max(lo + 1, s[Math.floor(s.length * .98)]); for (let i = 0; i < v.length; i++) v[i] = Math.min(1, Math.max(0, (v[i] - lo) / (hi - lo)));
    const z = (await E.mrz.run({image:T(v, [1, 1, 32, 640])})).logits, L = z.dims[3], D = z.data; let out = '', last = 37; for (let i = 0; i < L; i++) { let m = 0; for (let q = 1; q < 38; q++) if (D[q*L + i] > D[m*L + i]) m = q; if (m !== 37 && m !== last) out += CH[m]; last = m; }
    return out;
  }
  /* Permis français rose : un petit carré penché et ouvert encadre le nom (1.) et les prénoms (2.), lu S, A, a, 0, M… Il est plus petit que les
     capitales et posé en hauteur, sans toucher la ligne d'écriture : aucune lettre n'est ainsi. Il est effacé de l'image, puis la ligne est relue. */
  function unmark(c, r){
    const x0 = Math.max(0, Math.floor(r.b[0].x0 - r.h)), x1 = Math.min(c.width, Math.ceil(Math.max(...r.b.map(b=>b.x1)) + r.h * 1.3)), y0 = Math.max(0, Math.floor(r.cy - r.h * .7)), y1 = Math.min(c.height, Math.ceil(r.cy + r.h * .7)), w = x1 - x0, h = y1 - y0; if (w < 60 || h < 14) return null;
    const g = canvas(w, h); g.drawImage(c, x0, y0, w, h, 0, 0, w, h); const im = g.getImageData(0, 0, w, h), d = im.data, n = w * h, G = new Float32Array(n); for (let i = 0; i < n; i++) G[i] = (d[i*4] + d[i*4+1] + d[i*4+2]) / 3;
    /* fond : 70e centile par tranche de largeur ; encre : nettement plus sombre */
    const st = Math.max(20, h), ink = new Uint8Array(n), bgc = []; for (let s = 0; s < w; s += st) { const e = Math.min(w, s + st), v = []; for (let y = 0; y < h; y += 2) for (let x = s; x < e; x += 2) v.push(G[y*w + x]); v.sort((p, q)=>p - q); const b = v[Math.floor(v.length * .7)], k = v[Math.floor(v.length * .01)], t = b - Math.max(18, (b - k) * .42); bgc.push(b); for (let y = 0; y < h; y++) for (let x = s; x < e; x++) if (G[y*w + x] < t) ink[y*w + x] = 1; }
    const lab = new Uint8Array(n), C = [], q = [];
    for (let i0 = 0; i0 < n; i0++) { if (!ink[i0] || lab[i0]) continue; let a = 0, l = w, rr = 0, t = h, b = 0; lab[i0] = 1; q.push(i0);
      while (q.length) { const i = q.pop(), x = i % w, y = (i / w) | 0; a++; if (x < l) l = x; if (x > rr) rr = x; if (y < t) t = y; if (y > b) b = y;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (ink[j] && !lab[j]) { lab[j] = 1; q.push(j); } } }
      if (a >= 5) C.push({l, r:rr, t, b}); }
    const big = C.filter(k=>k.b - k.t > h * .3 && k.r - k.l < h * 1.2); if (big.length < 3) return null;
    const med = a => a.sort((p, q)=>p - q)[a.length >> 1], base = med(big.map(k=>k.b)), up = [...big].sort((p, q)=>(q.b - q.t) - (p.b - p.t)), cap = med(up.slice(0, Math.max(3, up.length >> 1)).map(k=>k.b - k.t)), top = base - cap;
    /* seuls les morceaux « en l'air » (qui ne touchent pas la ligne d'écriture) sont réunis : une lettre voisine n'est jamais entraînée */
    const K = [], F = k => base - k.b > cap * .14; for (const k of C.filter(k=>k.b > top - cap * .5 && k.t < base + cap * .4).sort((p, q)=>p.l - q.l)) { const z = K.findLast ? K.findLast(z=>F(z) && F(k) && k.l <= z.r + cap * .12 && k.t < z.b && z.t < k.b + cap * .1) : null; if (z) { z.r = Math.max(z.r, k.r); z.t = Math.min(z.t, k.t); z.b = Math.max(z.b, k.b); } else K.push({...k}); }
    const sym = k => { const H = k.b - k.t, W = k.r - k.l; return H > cap * .35 && H < cap * .9 && W > cap * .35 && W < cap * 1.1 && F(k) && k.t > top - cap * .4; };
    /* au début (après « 1. ») ou à la fin de la ligne seulement */
    const body = K.filter(k=>k.b - k.t > cap * .4 && !sym(k)), hit = K.filter(sym).filter(k=>body.filter(z=>z.r < k.l + 2).length <= 1 || !body.some(z=>z.l > k.r - 2));
    if (!hit.length) return null;
    const o = canvas(c.width, c.height); o.drawImage(c, 0, 0); for (const k of hit) { const v = bgc[Math.min(bgc.length - 1, Math.floor(k.l / st))], m = Math.max(2, cap * .1); let s = [0, 0, 0], z = 0; for (let y = 0; y < h; y++) for (let x = Math.max(0, k.l - 4); x < Math.min(w, k.r + 4); x++) { const i = y * w + x; if (G[i] >= v - 8) { s[0] += d[i*4]; s[1] += d[i*4+1]; s[2] += d[i*4+2]; z++; } }
      o.fillStyle = z ? `rgb(${s.map(a=>Math.round(a / z)).join(',')})` : '#eee'; o.fillRect(x0 + k.l - m, y0 + k.t - m, k.r - k.l + 2 * m, k.b - k.t + 2 * m); }
    const L = K.filter(k=>!hit.includes(k)); return {c:o.canvas, x0:x0 + L[0].l - cap * .25, x1:x0 + Math.max(...L.map(k=>k.r)) + cap * .25, n:hit.length};
  }
  const tick = () => new Promise(r=>setTimeout(r));   /* l'écran reste vivant entre deux lignes */
  async function run(E, c){
    await tick(); await tick();
    let B = await boxes(E, c); const a = slope(B); if (Math.abs(a) > .012 && Math.abs(a) < .5) { c = turn(c, a); B = await boxes(E, c); }
    /* mêmes rangées : de haut en bas, puis de gauche à droite */
    B.sort((p, q)=>p.cy - q.cy); const R = []; for (const b of B) { const r = R.find(r=>Math.abs(r.cy - b.cy) < Math.min(r.h, b.h) * .5); if (r) { r.b.push(b); r.cy = r.b.reduce((t, x)=>t + x.cy, 0) / r.b.length; r.h = Math.max(r.h, b.h); } else R.push({cy:b.cy, h:b.h, b:[b]}); }
    const txt = [], cand = [];
    for (const r of R) { await tick(); r.b.sort((p, q)=>p.x0 - q.x0); const P = []; for (const b of r.b) { const l = await line(E, c, b); if (l.t && l.p > .55) P.push(l.t); } const t = P.join('  '), x0 = r.b[0].x0, x1 = Math.max(...r.b.map(b=>b.x1)); if (t) txt.push({t, cy:r.cy, r});
      /* bande : une seule suite de capitales, chiffres et « < » (le lecteur de texte prend parfois « < » pour C, K ou «) */
      const k = t.replace(/\s/g, ''); if (x1 - x0 > c.width * .4 && k.length >= 20 && !/[a-zà-ÿ]{2}|\//.test(t) && t.split(/\s+/).some(x=>x.length >= 16)) cand.push({x0, x1, cy:r.cy, h:r.h}); }
    /* rangées candidates à la bande : même bord gauche et même largeur (la ligne du nom peut être coupée avant les derniers « < ») */
    const mz = []; if (cand.length) { const W = Math.max(...cand.map(x=>x.x1)), X = Math.min(...cand.map(x=>x.x0)); for (const r of cand.slice(-4)) { const own = await band(E, c, r), full = (r.x0 - X > r.h || W - r.x1 > r.h) ? await band(E, c, {...r, x0:X, x1:W}) : ''; const sc = s => (/^(26|27|28|29|30|31|35|36|37|43|44|45)$/.test(s.length) ? 2 : 0) + (/</.test(s) ? 1 : 0); mz.push(sc(full) > sc(own) ? full : own); } }
    if (txt.some(x=>/PERMIS\s*DE\s*CONDUIRE/i.test(x.t))) for (const x of txt) { if (!/^\W?[12lI]\s?[.,:]?\s*\D/.test(x.t) || x === txt[0] || /CONDUIRE|FRAN/i.test(x.t)) continue; const u = unmark(c, x.r); if (!u) continue; await tick();
      const l = await line(E, u.c, {x0:Math.max(0, u.x0), x1:Math.min(c.width, u.x1), cy:x.r.cy, h:x.r.h}), k = /^\W?2/.test(x.t) ? 2 : 1;
      /* rubrique remise devant si la relecture l'a perdue ; petit reste de signe devant une majuscule retiré */
      const v = l.t.replace(/^\W*[12lI]?(?=[^A-Za-zÀ-ÿ]|[A-ZÀ-Ý])\s?[.,:]?\s*/, '').replace(/^[a-zª°º0-9*#"'«»]+\s?(?=[A-ZÀ-Ý])/, '').replace(k === 1 ? /(?<=[A-ZÀ-Ý])\s?[a-zª°º0-9*#"'«»]+$/ : /\s?[ª°º0-9*#"'«»]+$/, '');
      if (v.length > 1 && l.p > .6) { x.was = x.t; x.t = `${k}. ${v}`; } }
    return {text:txt.map(x=>x.t.replace(/^([1-5]|4\s?[a-d])\s?\.(?=\S)/, '$1. ')).join('\n'), mrz:mz.join('\n')};
  }
  /* c : image (canvas) de la pièce → {text, mrz}, ou null si le lecteur n'est pas disponible */
  let chain = Promise.resolve();
  const read = c => { if (!usable()) return Promise.resolve(null); const p = chain.then(engine).then(E=>run(E, c)); chain = p.catch(()=>{}); return p; };
  window.cifDocNet = {read, usable, warm:()=>usable() ? engine() : Promise.resolve(null)};
})();
} catch (e) { console.error('[CIF] lecture', e); setTimeout(()=>{ throw e; }); }
