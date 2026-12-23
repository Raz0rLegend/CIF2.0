'use strict';
/* CIF 2.0 — Signalement (v3.7.5)
   Aide-mémoire pour une diffusion de recherche à passer sur les ondes, en deux onglets :
   - Personne : motif, sexe, âge apparent, taille, corpulence, type, cheveux, yeux ; signes particuliers, tenue, direction prise.
   - Véhicule : motif, marque, modèle, couleur, genre, immatriculation et pays, occupants ; particularités, direction prise.
   Le texte à lire se compose au fur et à mesure (champs vides omis), à copier. « Diffuser à tous » l'ajoute à la liste commune
   des diffusions de recherche (personne sans nom : motif + signalement ; véhicule : plaque + description), partagée avec tous
   les téléphones reliés. Sinon rien n'est enregistré : le formulaire s'efface au verrouillage de l'appli. */
(function(){
const OPT = {
  sexe: ['Masculin', 'Féminin'],
  age: ['10 à 20 ans', '20 à 30 ans', '30 à 40 ans', '40 à 50 ans', '50 à 60 ans', '60 à 70 ans', '70 à 80 ans', 'plus de 80 ans'],
  taille: ['moins de 1 m 50', '1 m 50 à 1 m 60', '1 m 60 à 1 m 70', '1 m 70 à 1 m 80', '1 m 80 à 1 m 90', 'plus de 1 m 90'],
  corp: ['mince', 'maigre', 'normale', 'forte', 'athlétique'],
  type: ['européen', 'caucasien', 'méditerranéen', 'maghrébin', 'africain', 'antillais', 'asiatique', 'indien', 'métis', 'gens du voyage'],
  chc: ['blonds', 'châtains', 'bruns', 'noirs', 'roux', 'gris', 'blancs', 'poivre et sel', 'teints'],
  cha: ['courts', 'mi-longs', 'longs', 'raides', 'plats', 'ondulés', 'bouclés', 'frisés', 'crépus', 'rasés', 'dégarnis', 'calvitie', 'chauve', 'queue de cheval', 'tresses', 'chignon'],
  yeux: ['bleus', 'verts', 'gris', 'noisette', 'marron', 'noirs', 'vairons'],
  marque: ['Alfa Romeo', 'Audi', 'BMW', 'Citroën', 'Cupra', 'Dacia', 'DS', 'Ferrari', 'Fiat', 'Ford', 'Honda', 'Hyundai', 'Jeep', 'Kia', 'Lamborghini', 'Land Rover', 'Lexus', 'Maserati', 'Mazda', 'Mercedes', 'Mini', 'Mitsubishi', 'Nissan', 'Opel', 'Peugeot', 'Porsche', 'Renault', 'Rolls-Royce', 'Seat', 'Skoda', 'Smart', 'Suzuki', 'Tesla', 'Toyota', 'Volkswagen', 'Volvo', 'Yamaha', 'Piaggio', 'Kawasaki', 'Ducati', 'KTM', 'Harley-Davidson', 'Vespa', 'autre marque'],
  couleur: ['noire', 'blanche', 'grise', 'gris foncé', 'argent', 'bleue', 'bleu foncé', 'rouge', 'verte', 'jaune', 'orange', 'marron', 'beige', 'bordeaux', 'violette', 'dorée', 'bicolore'],
  genre: ['citadine', 'berline', 'break', 'SUV / crossover', '4x4', 'coupé', 'cabriolet', 'monospace', 'limousine', 'utilitaire', 'fourgon', 'pick-up', 'camion', 'scooter', 'moto', 'vélo / trottinette'],
  pays: ['France', 'Monaco', 'Italie', 'Suisse', 'Allemagne', 'Belgique', 'Espagne', 'Pays-Bas', 'Royaume-Uni', 'Luxembourg', 'Portugal', 'autre pays'],
  occ: ['1 occupant', '2 occupants', '3 occupants', '4 occupants', '5 occupants ou plus', 'nombre inconnu']
};
const PAYS = {France:'F', Monaco:'MC', Italie:'I', Suisse:'CH', Allemagne:'D', Belgique:'B', Espagne:'E', 'Pays-Bas':'NL', 'Royaume-Uni':'GB', Luxembourg:'L', Portugal:'P'};
const FP = [   // personne : [clé, libellé, type, aide]
  ['mot', 'Motif de la recherche', 'txt', 'vol à l\'arraché, fugue, agression…'],
  ['sexe', 'Sexe', 'sel'], ['age', 'Âge apparent', 'sel'], ['taille', 'Taille', 'sel'], ['corp', 'Corpulence', 'sel'], ['type', 'Type', 'sel'],
  ['chc', 'Cheveux : couleur', 'sel'], ['cha', 'Cheveux : aspect', 'sel'], ['yeux', 'Yeux', 'sel'],
  ['signes', 'Signes particuliers', 'txt', 'cicatrice, tatouage, barbe, lunettes…'], ['tenue', 'Tenue vestimentaire', 'txt', 'haut, bas, chaussures, couvre-chef, sac…'], ['dir', 'Direction prise', 'txt', 'à pied vers…, en scooter vers…']
];
const FV = [   // véhicule
  ['mot', 'Motif de la recherche', 'txt', 'délit de fuite, vol, refus d\'obtempérer…'],
  ['marque', 'Marque', 'sel'], ['modele', 'Modèle', 'line', 'Clio, Classe A, T-Max…'], ['couleur', 'Couleur', 'sel'], ['genre', 'Genre', 'sel'],
  ['plaque', 'Immatriculation', 'line', 'complète ou partielle'], ['pays', 'Pays d\'immatriculation', 'sel'], ['occ', 'Occupants', 'sel'],
  ['part', 'Particularités', 'txt', 'carrosserie abîmée, stickers, jantes, vitres teintées…'], ['dir', 'Direction prise', 'txt', 'vers…, par…']
];
let mode = 'p', V = {p:{}, v:{}};
const css = document.createElement('style');
css.textContent = `
#sig .body{padding:12px 14px calc(30px + env(safe-area-inset-bottom))}
#sig .seg{margin-bottom:12px}
#sig .grid{display:grid;grid-template-columns:1fr 1fr;gap:8px 10px}
#sig .grid[hidden]{display:none}
#sig label{display:block;font-size:12.5px;color:var(--muted);margin:0}
#sig label select,#sig label textarea,#sig label input{margin-top:4px;width:100%;box-sizing:border-box}
#sig .wide{grid-column:1 / -1}
#sig textarea{min-height:46px;resize:vertical;font:inherit;font-size:15px}
#sig .out{margin-top:14px;border:1px solid var(--line);border-radius:16px;padding:14px;background:var(--card)}
#sig .out h3{margin:0 0 6px;font-size:12px;letter-spacing:.12em;color:var(--muted);font-weight:700}
#sig .txt{font-size:17px;line-height:1.5;white-space:pre-wrap}
#sig .txt.empty{color:var(--muted);font-size:14px}
#sig .acts{display:flex;gap:8px;margin-top:12px}
#sig .acts .btn{flex:1}
`;
document.head.appendChild(css);
const field = ([k, l, t, ph]) => t === 'sel'
  ? `<label>${l}<select data-k="${k}"><option value="">—</option>${OPT[k].map(o => `<option>${o}</option>`).join('')}</select></label>`
  : t === 'line' ? `<label>${l}<input data-k="${k}" placeholder="${ph}" autocomplete="off" autocapitalize="${k === 'plaque' ? 'characters' : 'sentences'}"></label>`
  : `<label class="wide">${l}<textarea data-k="${k}" rows="2" placeholder="${ph}" autocomplete="off"></textarea></label>`;
const sheet = document.createElement('div');
sheet.id = 'sig'; sheet.className = 'sheet hidden';
sheet.innerHTML = `<div class="top">
    <button class="ib" id="sgBack" aria-label="Retour"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
    <h2>Signalement</h2><span></span></div>
  <div class="body"><div class="seg" id="sgSeg"><button type="button" data-m="p" class="on">Personne</button><button type="button" data-m="v">Véhicule</button></div>
  <div class="grid" data-g="p">${FP.map(field).join('')}</div>
  <div class="grid" data-g="v" hidden>${FV.map(field).join('')}</div>
  <div class="out"><h3>À LIRE SUR LES ONDES</h3><div class="txt" id="sgTxt"></div>
    <div class="acts"><button class="btn sec" id="sgClear">Effacer</button><button class="btn" id="sgCopy">Copier</button></div>
    <button class="btn" id="sgShare" style="width:100%;margin-top:8px">Diffuser à tous (liste commune)</button>
    <p class="hint" id="sgShareHint" style="color:var(--muted);font-size:12.5px;margin:8px 0 0"></p></div></div>`;
document.body.appendChild(sheet);
const end = s => s.trim().replace(/[.;,\s]+$/, '');
function body(m){   // lignes du signalement, sans la phrase d'introduction
  const W = V[m], v = k => (W[k] || '').trim(), out = [];
  if (m === 'p') {
    const s = [], who = v('sexe') === 'Féminin' ? 'Femme' : v('sexe') === 'Masculin' ? 'Homme' : 'Individu';
    if (v('age')) s.push('âge apparent ' + v('age'));
    if (v('taille')) s.push('taille ' + v('taille'));
    if (v('corp')) s.push('corpulence ' + v('corp'));
    if (v('type')) s.push('type ' + v('type'));
    const ch = [v('chc'), v('cha')].filter(Boolean);
    if (ch.length) s.push(/^(calvitie|chauve)$/.test(v('cha')) && !v('chc') ? v('cha') : 'cheveux ' + ch.join(', '));
    if (v('yeux')) s.push('yeux ' + v('yeux'));
    if (s.length || v('sexe')) out.push(`${who}${s.length ? ', ' + s.join(', ') : ''}.`);
    if (v('signes')) out.push('Signes particuliers : ' + end(v('signes')) + '.');
    if (v('tenue')) out.push('Tenue : ' + end(v('tenue')) + '.');
  } else {
    const s = [], mk = [v('marque') === 'autre marque' ? '' : v('marque'), v('modele')].filter(Boolean).join(' ');
    if (v('couleur')) s.push('de couleur ' + v('couleur'));
    if (v('genre')) s.push('type ' + v('genre'));
    if (v('plaque')) s.push('immatriculé ' + v('plaque').toUpperCase() + (v('pays') ? ' (' + v('pays') + ')' : ''));
    else if (v('pays')) s.push('immatriculation ' + (v('pays') === 'autre pays' ? 'étrangère' : v('pays')));
    if (v('occ')) s.push(v('occ') === 'nombre inconnu' ? 'nombre d\'occupants inconnu' : v('occ') + ' à bord');
    if (mk || s.length) out.push(`Véhicule${mk ? ' ' + mk : ''}${s.length ? ', ' + s.join(', ') : ''}.`);
    if (v('part')) out.push('Particularités : ' + end(v('part')) + '.');
  }
  if (v('dir')) out.push('Direction prise : ' + end(v('dir')) + '.');
  return out;
}
const text = m => { const mot = (V[m].mot || '').trim(), b = body(m); return (mot ? [`Recherchons ce jour, pour ${end(mot)} :`] : []).concat(b).join('\n'); };
const canShare = () => !!(window.cifComAddP && window.cifComAddV && window.cifComCanWrite?.());
function paint(){
  const t = text(mode), el = $('#sgTxt');
  el.textContent = t || 'Remplis les champs : le texte de la diffusion se compose ici.'; el.classList.toggle('empty', !t);
  sheet.querySelectorAll('#sgSeg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  sheet.querySelectorAll('.grid').forEach(g => { g.hidden = g.dataset.g !== mode; });
  $('#sgShare').hidden = !canShare();
  $('#sgShareHint').textContent = !canShare() ? 'Pour diffuser à tous : relie CIF à SERVICE 2.0 (menu › SERVICE 2.0).'
    : mode === 'p' ? 'Ajoute la personne, sans nom, à la liste commune des diffusions : tous les collègues la voient, avec le motif et le signalement.'
    : 'Ajoute le véhicule à la liste commune des diffusions (immatriculation nécessaire) : tous les collègues le voient, et une plaque lue ou saisie déclenche l\'alerte.';
}
sheet.addEventListener('input', e => { const k = e.target.dataset?.k; if (k) { V[mode][k] = e.target.value; paint(); } });
$('#sgSeg').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { mode = b.dataset.m; paint(); } });
function clear(all){ (all ? ['p', 'v'] : [mode]).forEach(m => { V[m] = {}; sheet.querySelectorAll(`.grid[data-g=${m}] [data-k]`).forEach(x => { x.value = ''; }); }); window.cifDurSet?.('s', ''); paint(); }
$('#sgBack').onclick = () => sheet.classList.add('hidden');
$('#sgClear').onclick = () => clear(false);
$('#sgCopy').onclick = async () => { const t = text(mode); if (!t) return toast('Rien à copier'); try { await navigator.clipboard.writeText(t); toast('Diffusion copiée'); } catch { toast('Copie impossible'); } };
$('#sgShare').onclick = async () => {
  const W = V[mode], mot = (W.mot || '').trim(), lines = body(mode);
  if (!mot) { toast('Indique le motif de la recherche'); sheet.querySelector(`.grid[data-g=${mode}] [data-k=mot]`).focus(); return; }
  if (!lines.length) return toast('Remplis au moins un élément du signalement');
  const plaque = (W.plaque || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (mode === 'v' && plaque.length < 2) { toast('Pour la liste commune, indique l\'immatriculation (même partielle)'); sheet.querySelector('.grid[data-g=v] [data-k=plaque]').focus(); return; }
  if (!await ask(mode === 'p' ? `Ajouter cette personne recherchée (${mot}) à la liste commune ? Tous les collègues la verront.` : `Ajouter le véhicule ${plaque} (${mot}) à la liste commune ? Tous les collègues le verront.`, 'Diffuser')) return;
  const b = $('#sgShare'); b.disabled = true; toast('Envoi…');
  try {
    if (mode === 'p') await window.cifComAddP({nom:'', prenom:'', motif:mot.slice(0, 80), sig:lines.join(' ').slice(0, 600), le:new Date().toLocaleDateString('fr-FR'), end:window.cifDur?.('s') || ''}, []);
    else { const r = await window.cifComAddV({plaque, pays:PAYS[W.pays] || (W.pays ? 'X' : 'F'), type:/scooter|moto/.test(W.genre || '') ? '2RM' : 'VL', desc:lines.join(' ').slice(0, 600), motif:mot.slice(0, 80), le:new Date().toLocaleDateString('fr-FR'), end:window.cifDur?.('s') || ''});
      if (r?.dup) { toast(`${plaque} est déjà dans la liste commune`); return; } }
    toast('Diffusion ajoutée à la liste commune'); window.cifDiffChanged?.();
  } catch (e) { toast('Envoi impossible : ' + e.message); }
  finally { b.disabled = false; }
};
function openSig(){ if (typeof KEY === 'undefined' || !KEY) return; paint(); sheet.classList.remove('hidden'); sheet.querySelector('.body').scrollTop = 0; }
window.cifSigOpen = openSig;
{ const _lk = lock; lock = function(...a){ sheet.classList.add('hidden'); clear(true); return _lk.apply(this, a); }; }
/* Bouton dans Réglages › Outils (repris dans le menu) */
const h = [...document.querySelectorAll('#settings h3')].find(x => x.textContent === 'Outils');
/* v3.9.17 : fichier des véhicules assurés (AGIRA), pour les plaques françaises : simple lien, rien n'est transmis au site */
const FVA_URL = 'https://www.consultation-fva.fr/';
if (h) { h.insertAdjacentHTML('afterend', `<a class="btn sec" id="t_fva" href="${FVA_URL}" target="_blank" rel="noopener noreferrer" style="margin-bottom:8px">Assurance d'un véhicule (FVA)</a>`); }
if (h) { h.insertAdjacentHTML('afterend', '<button class="btn sec" id="t_sig" style="margin-bottom:8px">Signalement</button>');
  $('#t_sig').onclick = () => { document.getElementById('settings').classList.add('hidden'); openSig(); }; }
})();
