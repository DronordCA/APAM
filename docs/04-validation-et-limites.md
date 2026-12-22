# Validation et critères de mise en service

## Ce qui a été exécuté

- 15 scénarios API sur le vrai handler JS et le schéma SQL, via un adaptateur D1 simulé sur SQLite en mémoire. Voir `tests/api.test.js`. Pas de données réelles ni de réseau Firebase. Tests : authentification par session, droits, CSRF, stock non initialisé, initialisation, décimales, idempotence, stock négatif, achats et confidentialité, registre immuable, flotte, séparation public/privé, likes/commentaires, PDF, révocation des droits et absence de cache.
- Tests Chromium d’une révision intermédiaire de la démonstration autonome générée depuis les mêmes fichiers UI : accueil, lien OpenFlyers, avitaillement, likes/commentaires, administration, modification flotte, masquage des droits pour membre, mode sombre. Le navigateur de travail bloquait la navigation locale par politique ; les tests ont chargé le HTML autonome en mémoire. Cela ne teste ni le réseau ni le service worker réel. Certains clics de navigation ont été déclenchés via DOM pour contourner les limites du banc de test.
- 3 scénarios service worker simulés (préchargement, activation, exclusion API du cache). Contrôles de syntaxe JS et génération déterministe de release. Le build public a été validé avec les fichiers et assets historiques récupérés depuis GitHub et vérifiés par SHA. La navigation et les ressources statiques ont été contrôlées par analyse HTML ; le rendu visuel des pages publiques en production reste à valider.

## Portes de sortie obligatoires avant production

- [ ] Hébergement Pages Functions et D1 réellement disponible sur le compte club, quotas et conditions gratuits confirmés, domaine/branche de production identifiés.
- [ ] Déploiement préproduction HTTPS, migrations SQL sur D1 réel, tests transactionnels avec deux clients simultanés, test des erreurs et des limites D1.
- [ ] Auth Firebase réelle : inscription, e-mail vérifié, réinitialisation, activation, suspension, cookies, quotas, protection contre abus, révocation après reset à renforcer.
- [ ] Revue sécurité indépendante : accès aux données, autorisations concurrentes, CSP, cookies, cache, uploads, rétention, RGPD, secrets historiques et règles Firebase. Pas de certification de sécurité.
- [ ] Revue du site public complet : responsive, menus, hero, actualités, tarifs/contact, photos, liens légaux, formulaire contact. Adapter les mentions de confidentialité/CGU au nouveau traitement.
- [ ] Essai sur une PWA V3 réellement installée : iPhone/Safari, Android/Chrome, mise à jour via ancien bouton puis nouveau bouton, mode sombre, hors ligne, retour arrière. Aucun test physique effectué ici.
- [ ] Migration et inventaire stock réconciliés ; comptes e-mail validés ; archives sauvegardées et restauration testée ; ancienne API/Firestore anonymes neutralisés.
- [ ] Circuit achat exceptionnel, droits admin2/président, publication et documents approuvés par le bureau.
- [ ] Validation d'ergonomie par 2–3 membres et Admin 2, incluant clavier et lecteurs d'écran.

## Limitations / décisions non demandées explicitement

- Backend candidat Cloudflare D1 + Firebase Auth plutôt que Sheets/Firestore en écriture ; aucun coût garanti avant vérification du compte. Pas de configuration réelle créée.
- Les notifications push OneSignal sont reportées ; les communications récentes restent dans Actualités. Le temps réel est remplacé par actualisation à l'ouverture et après action. Les publications sont réservées aux responsables, membres commentent/aiment.
- Achat exceptionnel réservé aux responsables, pas de paiement intégré. Historique V3 archivé séparément ; pas de migration automatique des comptes, commentaires ou mouvements. Réinscription e-mail obligatoire.
- Site public : script d'adaptation, pas une refonte complète rendue. Champs contact/tarifs préparés mais non raccordés aux composants existants. Photos/typographies d'origine conservées dans le dépôt historique, non livrées dans ce kit.
- PDF 950 Ko, photo 500 Ko ; stockage D1 à valider. Pas d'analyse antivirus. Pas de recherche documentaire ni de calendrier indépendant.
- Les historiques UI sont limités (100 publications/mouvements/audits, 200 commentaires par publication). Pas de pagination ni d'export complet depuis l'interface. La suppression logique doit être complétée par une politique de purge.
- L'identifiant de mouvement incertain est conservé dans sessionStorage quand WebCrypto est disponible ; après fermeture de l'onglet, vérifier le registre avant toute nouvelle saisie. Une saisie différente reste bloquée dans le même onglet tant que le mouvement incertain n'est pas résolu.
- Le mécanisme de mise à jour est codé mais pas validé sur Cloudflare/iOS ; aucune garantie de zéro bug ni de 12 mois sans incident. L'ancien backend reste inchangé et ses risques historiques demeurent jusqu'à la bascule sécurisée.

## Révision ergonomique — validation

18 tests Node (15 API et 3 worker) réussis, dont répétition idempotente d’une publication et rejet du contenu différent. 10 parcours Chromium réussis sur la démo autonome, dont publication directe, confirmation publique, annulation, fuseau France depuis Montréal, validation membre, droits, bureau et mobile. Voir rapports. Aucun test physique iOS/Android ni réseau réel. La compression photo est codée mais non couverte par ce passage de tests. Le logo réel est référencé via le fichier historique ; la démo autonome utilise le mot-symbole APAM.

## Révision finale : permissions des publications

22 tests Node passent (API, SQLite local, service worker simulé). Ajout des parcours navigateur auteur, menu, édition et suppression ; leur exécution est à refaire sur un poste avec Chromium installé : le binaire du workspace actuel est absent. Les droits sont vérifiés indépendamment des tests d’interface. Aucun test Cloudflare/Firebase réel ni migration de données n’a été exécuté.

Build public : vérifié à partir des ressources historiques exactes, dossier dist généré sans les deux scripts de verrouillage legacy non référencés ; lien QR réparé vers l’image présente dans le dépôt (scan physique à vérifier). Les liens historiques /cdn-cgi/ sont fournis par Cloudflare et devront être testés sur le domaine réel.

## Révision ergonomique mobile — navigation, textes et réactions

- Une couche de navigation translucide indépendante du contenu : marge basse corrigée pour la zone de gestes iOS, quatre onglets de même largeur, aucune bande opaque sous la pilule, cibles tactiles d’au moins 44 px et repli opaque en cas de transparence réduite.
- Les identités des membres affichent nom, e-mail puis rôle et état d’accès sur des lignes distinctes. Les textes longs peuvent revenir à la ligne ; les formulaires, cartes, listes, boutons et écrans d’administration partagent une hiérarchie typographique cohérente, en modes clair et sombre.
- Les J’aime sont mis à jour localement, avec une écriture idempotente unique et retour au dernier état connu si la demande échoue. Le fil et le brouillon de commentaire ne sont pas reconstruits. Les commentaires ne produisent pas de confirmation générique. L’interface ne baisse plus son opacité pendant une requête ; les confirmations des opérations sensibles (stock, accès, publication publique, suppression) sont conservées.
- 35 tests Node réussis, dont quatre tests UI sans navigateur (réaction immédiate, échec réseau, confirmations sélectives, structure des identités et permissions). Build public réussi. `tests/browser.py` ajoute des contrôles de géométrie à 320, 390, 430, 768 et 1280 px avec des identités fictives longues. Leur exécution locale est bloquée par l’absence du binaire Chromium ; validation visuelle physique sur iOS toujours requise.
- Aucun changement de schéma D1, de règles de sécurité, d’API ou de site public historique dans cette révision.

## Révision du système visuel bleu

Voir [06-design-system.md](06-design-system.md) pour les tokens, les dimensions, la transposition PWA et ses limites. 37 tests Node réussis.

## Retour au design validé

Après le retour utilisateur, la proposition visuelle précédente (doc 06) est archivée. Le design de la révision 7d88890 est restauré à l’identique, sauf la salutation du haut de l’accueil (32 px, 800, tracking -0,4), conservée. Aucun changement d’API, de données ou d’autorisations.
