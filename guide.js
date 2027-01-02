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
        { icon: 'menu', t: 'Menu ☰', d: 'Diffusions, signalement, abusifs, infractions, feuille du jour, et le **mode d\'emploi**.' },
        { icon: 'refresh', t: 'Bandeau bleu en haut', d: 'Une nouvelle version est prête : **touche-le**.' },
        { icon: 'help', t: 'Un bug ?', d: 'Le petit bouton **jaune à l\'insecte**, en haut de l\'écran : décris le problème et partage-le sur WhatsApp. Aucune donnée de fiche n\'y figure.' },
        { icon: 'help', t: 'Une question ?', d: 'L\'administrateur (A29). Et le **mode d\'emploi** en haut du menu ☰ : chaque fonction, étape par étape.' },
      ] },
  ],
});

/* v4.0.0 — Mode d'emploi (aide.js) : une question = des étapes courtes, avec les mots exacts de l'écran.
   Toute nouvelle fonction doit avoir sa question ici. */
{
  const tap = id => () => document.getElementById(id)?.click();
  const liaison = () => !!window.cifS2Id?.();
  Aide.setup({
    tour: () => Onboard.show(), ready: () => document.getElementById('lock')?.classList.contains('hidden'),
    groups: [
      { g: 'Contrôler', items: [
        { t: 'Faire une fiche', k: 'nouvelle controle ci cif commencer', s: ['Touche **Nouveau contrôle** en bas, puis choisis **CI** ou **CIF**.', 'Touche **Photo pièce** et **Photo plaque** : les champs se remplissent. Cadre orange : à vérifier.', 'Complète les champs marqués d\'un trait, choisis le résultat, puis **Enregistrer**.'], n: 'Sans pièce, choisis « Sur dires » et tape l\'identité. Ce que tu as déjà écrit n\'est jamais remplacé par une photo.', go: tap('fab'), b: 'Nouvelle fiche' },
        { t: 'Contrôler plusieurs personnes ensemble', k: 'passager groupe lier maillon relier', s: ['En bas de la fiche, touche **Personne suivante** : elle s\'enregistre et la suivante reprend l\'heure et le lieu.', 'Après coup, ouvre la fiche et touche **Ajouter une personne au même contrôle**.', 'Dans la liste, un **appui long sur le maillon** entre deux fiches les délie ou les relie.'] },
        { t: 'Signaler un accident, une ivresse ou une violence', k: 'ceea ipm vif at alcool depistage taux stupefiants', s: ['Dans la fiche, touche **ACCIDENT**, ou **AT · CEEA · IPM · VIF** pour les autres cas.', 'Les champs utiles s\'ajoutent : dépistages, heure, comportement.', 'Ce que tu remplis part avec la fiche envoyée.'] },
        { t: 'Noter l\'heure d\'un appel du PC', k: 'inter intervention urgence', s: ['Touche le bouton rouge **INTER** au moment de l\'appel, même sans déverrouiller.', 'Une fois sur place, touche le **bandeau rouge** en haut de la liste.', 'La fiche s\'ouvre avec l\'heure de l\'appel déjà notée.'] },
        { t: 'Noter ce qui se passe, heure par heure', k: 'chronus chronologie intervention', s: ['Ouvre la fiche et descends jusqu\'à **CHRONUS**.', 'Ajoute un moment : l\'heure actuelle est déjà mise.', 'La chronologie part avec la main courante détaillée.'] },
        { t: 'Retrouver une personne ou un véhicule', k: 'recherche loupe deja controle archive', s: ['Touche la **loupe** en haut de la liste.', 'Tape un nom, une plaque ou un lieu.', 'Au prochain contrôle de la même personne, l\'appli te le dit et propose de reprendre ses informations et tes observations.'], go: tap('btnSearch') },
      ] },
      { g: 'Envoyer et ranger', items: [
        { t: 'Envoyer mes fiches au chef de poste', k: 'mail outlook pc partager plusieurs', s: ['Touche la **case à cocher** en haut, puis les fiches à envoyer.', 'Touche **Envoyer**, puis **Envoyer par Outlook** (texte) ou **Partager avec les photos**.', 'De 5 h à 20 h, les gradés du jour sont déjà en destinataires. Avec des photos, leurs adresses sont copiées : colle-les dans « À ».'] },
        { t: 'Obtenir le texte de la main courante', k: 'mc copier rediger', s: ['Ouvre la fiche et touche **Envoyer**.', 'Choisis **Main courante**, ou **Main courante détaillée** pour ajouter antécédents, IPM et chronologie.', 'Envoie-toi le texte ou copie-le.'] },
        { t: 'Passer une fiche à un collègue', k: 'qr code transferer telephone', s: ['Toi : choisis la ou les fiches, **Envoyer**, puis **Partager par QR code**.', 'Ton collègue : menu ☰ › **Scanner une fiche (QR)**.', 'Un seul scan suffit pour toutes les fiches. Les photos ne passent pas.'], n: 'Le QR code dure 5 minutes, et les deux téléphones doivent être reliés à SERVICE 2.0.', go: tap('t_scan'), b: 'Scanner une fiche' },
        { t: 'Envoyer une fiche à une section spécialisée', k: 'mineurs glco dpa dri', show: liaison, s: ['Ouvre la fiche et descends à **Envoi vers une section spécialisée**.', 'Touche la section : le mail s\'ouvre, destinataire et copie déjà remplis.', 'Relis, puis envoie.'] },
        { t: 'Archiver, retrouver ou supprimer une fiche', k: 'archives effacer poubelle ranger', s: ['Une fiche traitée : ouvre-la et touche **Archiver**. La suivante s\'affiche.', 'Les archives sont derrière l\'icône **boîte**, en haut de la liste.', 'Pour supprimer, ouvre la fiche : la **poubelle** est en haut à droite.'] },
        { t: 'Suivre mon activité du mois', k: 'stats compteur pv objectifs nombre', s: ['Touche le **compteur** en haut à droite de la liste.', 'Compte tes PV avec **+**. Ceux des campagnes s\'ajoutent tout seuls.', 'La **molette** règle l\'activité demandée : rouge en dessous, bleu atteinte, vert dépassée.'], go: tap('stPill') },
      ] },
      { g: 'Pendant le service', items: [
        { t: 'Voir ou ajouter une mission du jour', k: 'missions secteur binome rappel service', s: ['Touche le **bouton bleu** au-dessus du +, ou **Modifier** sur l\'écran du code.', 'Mets l\'heure et la mission, puis **Ajouter la mission**. Ton secteur la reçoit aussi.', 'Une fois finie, touche-la : **✓** faite, **✕** pas faite.'], n: 'Tout s\'efface 1 h 30 après la fin de ton service.' },
        { t: 'Diffuser une recherche', k: 'diffusion recherche personne vehicule vole fugue alerte', s: ['Menu ☰ › **Diffusions de recherche**, puis ajoute une personne ou un véhicule.', 'Choisis le motif, la durée, et si tu la diffuses à tous.', 'Si quelqu\'un contrôle cette personne ou cette plaque, l\'alerte s\'affiche dans sa fiche.'], n: 'Recherche terminée : touche la coche verte « Cessation », l\'alerte disparaît pour tout le monde.', go: tap('t_diff') },
        { t: 'Passer un signalement sur les ondes', k: 'radio description vetements', s: ['Menu ☰ › **Signalement**, puis **Personne** ou **Véhicule**.', 'Coche la description : le texte à lire s\'écrit tout seul.', 'Lis-le, ou copie-le.'], go: tap('t_sig') },
        { t: 'Suivre un stationnement abusif', k: 'abusif 48h vehicule ventouse', s: ['Menu ☰ › **Stationnements abusifs** › **Nouveau stationnement abusif**.', 'Mets la plaque, le lieu et une photo.', 'À l\'échéance il passe « à vérifier » : note **Véhicule parti** ou **Verbalisé et enlevé**.'], go: tap('t_abus') },
        { t: 'Trouver une infraction', show: liaison, k: 'article code route amende natinf', s: ['Menu ☰ › **Rechercher une infraction**.', 'Tape un mot ou un article.', 'Touche l\'infraction pour voir le texte et le montant.'], go: tap('t_infr') },
        { t: 'Vérifier l\'assurance d\'un véhicule français', k: 'fva assurance plaque', s: ['Menu ☰ › **Assurance d\'un véhicule (FVA)**.', 'Le site officiel s\'ouvre : garde la carte grise sous la main.'], n: 'Plaques françaises seulement.' },
        { t: 'Identifier une matière dangereuse', k: 'adr camion citerne onu plaque orange', s: ['Menu ☰ › **Matières dangereuses (ADR)**.', 'Tape le numéro du bas de la plaque orange.', 'Le produit et ses dangers s\'affichent.'], go: tap('t_adr') },
        { t: 'Déclarer mes PV de campagne', k: 'campagne verbalisation', show: () => !!window.cifCamp?.(), s: ['Menu ☰ › **Campagnes**.', 'Choisis la campagne, le jour et tes nombres, et ajoute ton collègue.', 'Touche **Envoyer aux gradés** : ils valident.'], go: tap('t_camp') },
        { t: 'Voir qui travaille aujourd\'hui', k: 'feuille service jour equipe', show: liaison, s: ['Menu ☰ › **Feuille du jour**.'], go: tap('t_s2sheet') },
      ] },
      { g: 'Liasses', show: () => window.cifIsDev?.(), items: [
        { t: 'Préparer une liasse', k: 'word immobilisation accident corporel pv', s: ['Ouvre la fiche et touche **Préparer une liasse**. Pour un accident, choisis d\'abord toutes les personnes, puis **Envoyer** › **Liasse**.', 'Coche le cas : les bons feuillets se choisissent tout seuls.', 'Réponds à ce que tu sais, tout est facultatif, puis **Générer la liasse** et **Envoyer par mail**.', 'Ouvre le Word sur le PC, complète et relis avant d\'imprimer.'] },
      ] },
      { g: 'Mon téléphone', items: [
        { t: 'Relier CIF à SERVICE 2.0', k: 'liaison code maitre qr acces installation', s: ['Menu ☰ › **Réglages** › **SERVICE 2.0**.', 'Saisis ton indicatif et le **code maître**, donné de vive voix.', 'Scanne le **QR code d\'accès** affiché par un gradé.'], go: () => window.cifOpenLink?.() },
        { t: 'Sauvegarder mes fiches', k: 'sauvegarde changer telephone restaurer perdre', s: ['Touche le bandeau **Sauvegarde à faire**, ou menu ☰ › **Réglages** › **Sauvegarde**.', 'Choisis « Enregistrer dans Fichiers ».', 'Nouveau téléphone : **Restaurer une sauvegarde**, puis le code que tu avais ce jour-là.'], n: 'Tes fiches ne sont que sur ton téléphone. Sans sauvegarde, un téléphone perdu, ce sont des fiches perdues.' },
        { t: 'Changer mon code ou activer Face ID', k: 'mot de passe oublie empreinte verrouillage', s: ['Menu ☰ › **Réglages** › **Sécurité et code**, ou **Face ID**.', 'Le code se renouvelle tous les 2 mois, l\'appli te le demande.'], n: 'Code oublié : les fiches de ce téléphone ne peuvent pas être récupérées, sauf depuis une sauvegarde dont tu connais le code.' },
        { t: 'Mettre à jour l\'appli', k: 'version nouveautes', s: ['Touche le **bandeau bleu** en haut de l\'écran dès qu\'il apparaît.', 'Tes fiches ne bougent pas.', 'Ce qui a changé est dans menu ☰ › **Application** › **Nouveautés**.'] },
        { t: 'Signaler un problème', k: 'bug erreur marche pas insecte', s: ['Touche le bouton **jaune à l\'insecte**, en haut.', 'Décris ce qui s\'est passé et partage-le à l\'administrateur (A29).'], n: 'Aucune donnée de fiche ne part avec.' },
      ] },
    ],
  });
}
/* Astuces : une phrase, la première fois qu'on ouvre une fonction (aide.js) */
{
  const vis = id => () => { const e = document.getElementById(id); return !!e && !e.classList.contains('hidden') && e.getClientRects().length > 0; };
  let known = false; try { known = localStorage.getItem('cif.guide') === '1'; } catch (e) {}
  Aide.hints({
    key: 'cif.astuces', known, ready: () => document.getElementById('lock')?.classList.contains('hidden') && !document.getElementById('cifDrawer') && !vis('shareSheet')(),
    list: [
      { id: 'form', base: 1, when: vis('form'), t: 'Commence par « Photo pièce » et « Photo plaque » : la fiche se remplit toute seule.' },
      { id: 'missions', when: vis('svcEd'), t: 'Une mission ajoutée ici part aussi chez ton équipe du jour. Finie ? Touche-la pour confirmer.' },
      { id: 'diffusion', when: vis('diffusion'), t: 'Une recherche diffusée à tous alerte le collègue qui contrôle cette personne ou cette plaque.' },
      { id: 'sig', when: vis('sig'), t: 'Coche la description : le texte à lire sur les ondes s\'écrit tout seul.' },
      { id: 'abus', when: vis('abus'), t: 'Note le véhicule une fois : l\'appli te dit quand il faut revenir vérifier.' },
      { id: 'infr', when: vis('infr'), t: 'Pas besoin de l\'article : tape un mot, comme « téléphone » ou « feu ».' },
      { id: 'adr', when: vis('adr'), t: 'Tape le numéro du bas de la plaque orange.' },
      { id: 'camp', when: vis('camp'), t: 'Ajoute ton collègue à la déclaration : vos deux compteurs de PV se mettent à jour.' },
      { id: 'stats', up: 190, when: () => !!document.getElementById('stBox'), t: 'Compte tes PV avec « + ». Ceux des campagnes s\'ajoutent tout seuls.' },
      { id: 'detail', when: vis('detail'), t: 'Glisse le doigt à gauche ou à droite pour passer à la fiche suivante.' },
      { id: 'sel', up: 164, when: () => !!SEL, t: 'Touche les fiches à envoyer, ou « Tout », puis « Envoyer ».' },
    ],
  });
}
/* entrée « Mode d'emploi », en haut du menu ☰ */
{ const b = document.createElement('button'); b.id = 'btnGuide'; b.hidden = true; b.textContent = 'Mode d\'emploi'; b.onclick = () => Aide.show(); document.body.appendChild(b); }

/* À propos : menu ☰ › Application, et la mention en bas du menu */
window.cifAbout = () => Aide.about({ name: 'CIF 2.0', version: window.CIF?.version || '', logo: 'logo-controle.png', copy: '© 2025-2027 Kevin F.', by: 'Conçue et développée par Kevin F.', note: 'Projet personnel, non officiel, ni commandé ni validé par la Direction de la Sûreté Publique.',
  parts: [
    ['Mentions légales', '**Éditeur** : Kevin F., à titre personnel et non commercial.\n**Contact** : l\'administrateur de l\'application (A29).\n**Hébergeur** : GitHub Pages, GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis.\n**Notifications** : Cloudflare, Inc. Seul l\'indicatif y passe, aucune fiche ni planning.'],
    ['Droits d\'auteur', 'Le code, les écrans et les textes de cette application sont protégés. Toute copie, modification, diffusion ou réutilisation, même partielle, demande l\'accord écrit de l\'auteur.'],
    ['Utilisation', 'L\'application est réservée aux personnes à qui l\'accès a été donné. C\'est une aide : chacun relit et vérifie avant d\'envoyer. Elle est fournie en l\'état, sans garantie.'],
    ['Données', 'Les fiches et leurs photos sont chiffrées et restent sur ce téléphone. Elles n\'en sortent que si tu les envoies, les partages ou les sauvegardes.\nLes diffusions, missions, campagnes et stationnements abusifs partagés sont chiffrés chez GitHub.\nAvec du réseau, la position du contrôle est envoyée à OpenStreetMap pour trouver l\'adresse, sans identité.\nNi publicité, ni mesure d\'audience, ni cookie.'],
    ['Éléments tiers', 'Les armoiries, insignes et documents officiels restent à leurs titulaires. Lecture des pièces et QR codes : Tesseract, jsQR, html2canvas et qrcode-generator, sous leurs licences libres. Villes du monde : GeoNames (CC BY 4.0).'],
  ] });
{ const b = document.createElement('button'); b.id = 'btnAbout'; b.hidden = true; b.textContent = 'À propos et mentions légales'; b.onclick = () => window.cifAbout(); document.body.appendChild(b); }
