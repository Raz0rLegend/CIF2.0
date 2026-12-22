'use strict';
/* CIF 2.0 — v3.9.8 : améliorer une photo de diffusion, et reconnaître une image IA.
   1. Améliorer : lumière, contraste et netteté, calculés sur le téléphone, sans IA et sans envoi. L'outil renforce ce qui est dans la photo,
      il n'ajoute aucun trait. L'original est gardé à côté ; la mention « Améliorée » est écrite dans l'image, donc elle la suit partout.
   2. Image IA : repérée par son nom de fichier ou par la signature que certains outils y inscrivent. Ne rien trouver ne prouve rien. */
(() => {
  const MAX = 900, AUTO = {lum: 65, net: 45};
  document.head.insertAdjacentHTML('beforeend', `<style id="cifAmelio">
#d_phs .dph{width:92px}
#d_phs .dph img{height:110px}
#d_phs .dph button.amb{position:static;width:100%;height:34px;margin-top:6px;border-radius:8px;background:#f0b429;color:#1a1200;font:700 13px/34px inherit;font-weight:700;font-size:13px}
#d_phs .dph .iab.am{background:#1f8a4c;top:91px;left:0;bottom:auto;border-radius:0 6px 0 10px;padding:3px 6px}
#amSheet{position:fixed;inset:0;z-index:950;background:var(--bg);color:var(--text);display:flex;flex-direction:column;padding-top:env(safe-area-inset-top)}
#amSheet .t{flex:0 0 56px;display:flex;align-items:center;gap:12px;padding:0 12px;border-bottom:1px solid var(--line)}
#amSheet .t button{width:44px;height:44px;border:0;background:none;color:inherit;font-size:24px;padding:0}
#amSheet .t b{font-size:18px}
#amSheet .b{flex:1;min-height:0;display:flex;flex-direction:column;gap:10px;padding:14px 16px calc(env(safe-area-inset-bottom) + 18px);max-width:560px;width:100%;margin:0 auto;box-sizing:border-box}
#amSheet .v{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
#amSheet canvas{max-width:100%;max-height:100%;border-radius:14px;background:#000}
#amSheet .g{margin-left:auto;padding:5px 10px;border-radius:8px;background:#000;color:#fff;font-size:13px;font-weight:700}
#amSheet .h{font-size:13px;line-height:1.4;color:var(--muted);min-height:36px}
#amSheet label{display:flex;justify-content:space-between;font-size:15px;font-weight:600}
#amSheet input[type=range]{width:100%;height:34px;margin:0;padding:0;border:0;-webkit-appearance:none;appearance:none;background:linear-gradient(var(--border),var(--border)) center/100% 5px no-repeat;box-shadow:none}
#amSheet input::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;border-radius:14px;background:#f0b429;border:0;box-shadow:0 1px 4px rgba(0,0,0,.4)}
#amSheet input::-moz-range-thumb{width:28px;height:28px;border-radius:14px;background:#f0b429;border:0}
#amSheet .a{display:flex;gap:10px}
#amSheet .a button{height:50px;border:0;border-radius:12px;font:inherit;font-weight:700}
#amSheet .a .r{flex:0 0 130px;background:#3a3a3a;color:#fff}
#amSheet .a .k{flex:1;background:#f0b429;color:#1a1200}
#amSheet .a button:disabled{opacity:.5}
</style>`);

  /* flou gaussien approché : trois moyennes glissantes, coût indépendant du rayon */
  function box(a, o, W, H, r) {
    const n = 2 * r + 1, t = new Float32Array(a.length);
    for (let y = 0; y < H; y++) { const l = y * W; let s = a[l] * (r + 1); for (let i = 1; i <= r; i++) s += a[l + Math.min(W - 1, i)];
      for (let x = 0; x < W; x++) { t[l + x] = s / n; s += a[l + Math.min(W - 1, x + r + 1)] - a[l + Math.max(0, x - r)]; } }
    for (let x = 0; x < W; x++) { let s = t[x] * (r + 1); for (let i = 1; i <= r; i++) s += t[Math.min(H - 1, i) * W + x];
      for (let y = 0; y < H; y++) { o[y * W + x] = s / n; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } }
  }
  function blur(a, W, H, sg) { const r = Math.max(1, Math.round((Math.sqrt(4 * sg * sg + 1) - 1) / 2)), o = new Float32Array(a.length), p = new Float32Array(a.length); box(a, o, W, H, r); box(o, p, W, H, r); box(p, o, W, H, r); return o; }
  const wait = () => new Promise(r => setTimeout(r, 0));

  async function analyse(buf) {
    const bmp = await createImageBitmap(buf instanceof Blob ? buf : new Blob([buf], {type: 'image/jpeg'})), k = Math.min(1, MAX / Math.max(bmp.width, bmp.height)), W = Math.max(1, Math.round(bmp.width * k)), H = Math.max(1, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(bmp, 0, 0, W, H); bmp.close?.();
    const src = x.getImageData(0, 0, W, H), d = src.data, n = W * H, Y = new Float32Array(n), B = new Float32Array(n), R = new Float32Array(n);
    for (let i = 0, j = 0; i < n; i++, j += 4) { const y = (.299 * d[j] + .587 * d[j + 1] + .114 * d[j + 2]) / 255; Y[i] = y; B[i] = d[j + 2] / 255 - y; R[i] = d[j] / 255 - y; }
    const L = Math.max(W, H), sg = Math.max(1, L / 190), s = L > 300 ? blur(Y, W, H, L / 900) : Y.slice(); let e = s.slice(); const q = new Float32Array(n);
    for (let t = 0; t < 12; t++) { const p = blur(e, W, H, sg); for (let i = 0; i < n; i++) q[i] = s[i] / (p[i] + .001); const w = blur(q, W, H, sg); for (let i = 0; i < n; i++) e[i] *= w[i]; await wait(); }
    const hist = new Uint32Array(1024); for (let i = 0; i < n; i++) hist[Math.min(1023, Math.max(0, s[i] * 1023 | 0))]++;
    const at = f => { let c2 = 0; for (let i = 0; i < 1024; i++) { c2 += hist[i]; if (c2 >= n * f) return i / 1023; } return 1; };
    return {W, H, src, Y: s, S: e, B: blur(B, W, H, L / 300), R: blur(R, W, H, L / 300), lo: at(.005), hi: Math.max(at(.995), at(.005) + .05)};
  }
  function paint(cx, m, o) {
    const l = o.lum / 100, f = o.net / 60, lo = m.lo * l, hi = 1 + (m.hi - 1) * l, g = 1 - .22 * l, cs = 1 + .75 * l, im = cx.createImageData(m.W, m.H), D = im.data, n = m.W * m.H;
    const lut = new Float32Array(2049); for (let i = 0; i <= 2048; i++) lut[i] = Math.pow(i / 2048, g) * 255;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      let v = (m.Y[i] + (m.S[i] - m.Y[i]) * f - lo) / (hi - lo); v = lut[v <= 0 ? 0 : v >= 1 ? 2048 : v * 2048 | 0];
      const r = m.R[i] * cs * 255, b = m.B[i] * cs * 255; D[j] = v + r; D[j + 1] = v - (.299 * r + .114 * b) / .587; D[j + 2] = v + b; D[j + 3] = 255; }
    cx.putImageData(im, 0, 0);
  }
  function stamp(cx, W, H) {   // la mention fait partie de l'image
    const s = Math.max(11, Math.round(W * .05)), t = 'Améliorée'; cx.font = `700 ${s}px system-ui,sans-serif`; const w = cx.measureText(t).width;
    cx.fillStyle = '#1f8a4c'; cx.fillRect(0, H - s * 1.6, w + s, s * 1.6); cx.fillStyle = '#fff'; cx.textBaseline = 'middle'; cx.fillText(t, s / 2, H - s * .78);
  }

  let close = null;
  /* buf : photo d'origine ; o : réglages précédents → {blob, lum, net}, ou null si fermé */
  window.cifImprove = (buf, o0) => new Promise(done => {
    close?.(); const o = {...AUTO, ...(o0 || {})}; let m = null, orig = false, raf = 0;
    const sh = document.createElement('div'); sh.id = 'amSheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', 'Améliorer la photo');
    sh.innerHTML = `<div class="t"><button type="button" aria-label="Fermer sans garder">✕</button><b>Améliorer la photo</b><span class="g">Traitement…</span></div><div class="b"><div class="v"><canvas width="3" height="4"></canvas></div>
      <div style="text-align:center;font-size:13px;color:var(--muted)">Garde le doigt sur la photo pour revoir l'original</div>
      <div><label for="amLum"><span>Lumière</span><span id="amLumV"></span></label><input id="amLum" type="range" min="0" max="100"><label for="amNet"><span>Netteté</span><span id="amNetV"></span></label><input id="amNet" type="range" min="0" max="100"></div>
      <div class="h"></div><div class="a"><button type="button" class="r">Réglage auto</button><button type="button" class="k" disabled>Garder ce résultat</button></div></div>`;
    document.body.appendChild(sh); const q = s => sh.querySelector(s), cv = q('canvas'), cx = cv.getContext('2d');
    const end = v => { if (!close) return; close = null; cancelAnimationFrame(raf); m = null; sh.remove(); done(v); }; close = () => end(null);
    const draw = () => { raf = 0; q('#amLumV').textContent = q('#amLum').value = o.lum; q('#amNetV').textContent = q('#amNet').value = o.net;
      q('.h').textContent = o.net > 70 ? 'Trop de netteté fait apparaître des halos et du grain qui ne sont pas dans la scène.' : 'Sans IA : l\'outil renforce ce qui est dans la photo, il n\'ajoute aucun trait.';
      if (!m) return; q('.g').textContent = orig ? 'Original' : 'Améliorée'; if (orig) cx.putImageData(m.src, 0, 0); else paint(cx, m, o); };
    const later = () => { if (!raf) raf = requestAnimationFrame(draw); };
    q('#amLum').oninput = e => { o.lum = +e.target.value; later(); }; q('#amNet').oninput = e => { o.net = +e.target.value; later(); };
    q('.v').onpointerdown = e => { e.preventDefault(); orig = true; later(); }; for (const t of ['pointerup', 'pointercancel', 'pointerleave']) q('.v').addEventListener(t, () => { if (orig) { orig = false; later(); } });
    q('.v').oncontextmenu = e => e.preventDefault();
    q('.r').onclick = () => { Object.assign(o, AUTO); later(); }; q('.t button').onclick = () => end(null);
    q('.k').onclick = () => { if (!m) return; q('.k').disabled = true; orig = false; draw(); stamp(cx, m.W, m.H); cv.toBlob(b => end(b ? {blob: b, lum: o.lum, net: o.net} : null), 'image/jpeg', .88); };
    draw(); analyse(buf).then(r => { if (!close || !sh.isConnected) return; m = r; cv.width = r.W; cv.height = r.H; q('.k').disabled = false; draw(); }, () => { toast('La photo n’a pas pu être lue'); end(null); });
  });
  { const _l = lock; lock = function (...a) { close?.(); return _l.apply(this, a); }; }

  /* ---------- image IA ---------- */
  const NAME = /(^|[^a-zà-ÿ])(ia|ai)([^a-zà-ÿ]|$)|chat-?gpt|dall[-_· ]?e|gemini|midjourney|firefly|copilot|openai|remini|stable[-_ ]?diffusion|generated[-_ ]image|image[-_ ]?gen/i;
  const MARK = /trainedAlgorithmicMedia|Made with Google AI|Edited with Google AI|Google Generative AI|(?:c2pa|jumb)[\s\S]*(?:OpenAI|ChatGPT|GPT-4o|DALL|Adobe Firefly|Bing Image Creator)|(?:OpenAI|ChatGPT|GPT-4o|DALL|Adobe Firefly|Bing Image Creator)[\s\S]*(?:c2pa|jumb)|tEXtparameters\0/;
  window.cifIsIA = async file => {
    if (NAME.test(String(file.name || '').replace(/\.[a-z0-9]+$/i, ''))) return 'nom';
    try { const part = async (a, b) => new TextDecoder('latin1').decode(await file.slice(a, b).arrayBuffer()), N = 1 << 20;
      if (MARK.test(await part(0, N)) || (file.size > N && MARK.test(await part(Math.max(N, file.size - N), file.size)))) return 'signature'; } catch {}
    return '';
  };
})();
