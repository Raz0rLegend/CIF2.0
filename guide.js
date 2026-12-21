/* v3.4.1 — Guide de démarrage de CIF 2.0 (module commun onboard.js, même présentation que dans SERVICE 2.0) */
'use strict';
Onboard.setup({
  key: 'cif.guide', name: 'CIF 2.0', logo: 'logo-controle.png',
  /* première ouverture = aucun code encore créé sur ce téléphone (écran « Créer ton code ») */
  isFirst: () => {
    const l = document.getElementById('lock'); if (!l || l.classList.contains('hidden')) return null;
    return lockMode === 'setup';
  },
  slides: [
    { icon: 'shield', title: 'Bienvenue dans CIF 2.0',
      lead: 'Tes fiches de contrôle CI et CIF, remplies vite et envoyées au chef de poste.',
      rows: [
        { icon: 'plus', t: 'Bouton +', d: 'Une nouvelle fiche. **Personne suivante** enregistre et enchaîne (même heure, même lieu).' },
        { icon: 'cam', t: 'Photo pièce, photo plaque', d: 'Les deux gros boutons en haut de la fiche : les champs se remplissent (cadre orange = à vérifier). **Cadre rouge** = champ essentiel encore vide.' },
        { icon: 'send', t: 'Envoyer', d: 'Touche la case à cocher en haut, choisis les fiches, puis **Envoyer**.' },
      ] },
    { icon: 'lock', title: 'Ton code, ta sécurité', numbered: true,
      lead: 'Tout reste **chiffré sur ce téléphone**.',
      rows: [
        { t: 'Crée ton code', d: '6 chiffres minimum. Il chiffre tes fiches : **sans lui, elles sont perdues**.' },
        { t: 'Face ID', d: 'Menu ☰ › Réglages › Face ID, pour ne plus taper le code.' },
        { t: 'Liaison SERVICE 2.0', d: 'Menu ☰ › Réglages › SERVICE 2.0 : **code maître** et **QR code d\'accès**, les mêmes que dans SERVICE.' },
      ] },
    { icon: 'help', title: 'Les bons réflexes',
      rows: [
        { icon: 'siren', t: 'INTER', d: 'Touche-le **au moment de l\'appel du PC**, même sans déverrouiller : l\'heure est notée. La fiche s\'ouvre ensuite depuis le bandeau rouge.' },
        { icon: 'menu', t: 'Menu ☰', d: 'Diffusions de recherche, stationnements abusifs, infractions, feuille du jour.' },
        { icon: 'refresh', t: 'Bandeau bleu en haut', d: 'Une nouvelle version est prête : **touche-le**.' },
        { icon: 'help', t: 'Un bug ?', d: 'Le petit bouton **jaune à l\'insecte**, en haut de l\'écran : décris le problème et partage-le sur WhatsApp. Aucune donnée de fiche n\'y figure.' },
        { icon: 'help', t: 'Une question ?', d: 'L\'administrateur (A29). Ce guide se revoit dans menu ☰ › Application.' },
      ] },
  ],
});
/* entrée du menu ☰ › Application */
{ const b = document.createElement('button'); b.id = 'btnGuide'; b.hidden = true; b.textContent = 'Guide de démarrage'; b.onclick = () => Onboard.show(); document.body.appendChild(b); }
