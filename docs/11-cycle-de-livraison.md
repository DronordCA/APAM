# Cycle de livraison APAM
## Deux environnements séparés
- Officiel : https://aeroclubapam.fr/ ; Pages apam-v4-production ; branche v4-production ; commande `node scripts/production-check.js` ; sortie dist-access-check.
- APAM Test : https://apam-v4-preview.pages.dev/ ; Pages apam-v4-preview ; branche v4-development ; `npm run build:preview` ; sortie dist.
- Les deux utilisent les mêmes sources et le même assemblage final. APAM Test a un nom de PWA et un repère visuel distincts ; le formulaire public est simulé (aucun envoi au club). Ne pas faire de réservation réelle via OpenFlyers pour tester.
- Chaque projet a une base APAM_DB et un projet Firebase propres. L'identité du projet Auth est vérifiée au build ; marqueur settings.environment obligatoire côté API. Ne jamais importer de données ou comptes de production en test. Les secrets et identités n'entrent pas dans Git.
- Cloudflare Settings → Build → Branch control : chaque projet a la branche indiquée comme branche Production ; activer les déploiements automatiques de cette branche et définir Preview deployments sur None. Cela évite les builds inutiles déclenchés par l'autre branche. Les scripts bloquent déjà les branches ou projets incorrects.
- Les URL pages.dev de test ne sont pas privées par elles-mêmes ; noindex n'est pas un contrôle d'accès. Si nécessaire, activer Cloudflare Access avant un test confidentiel ; la configuration Access n'est pas automatique.

## Promotion
1. Développer sur v4-development, lancer `npm test` puis `npm run build:closed` (Node 24, Python 3).
2. Vérifier le build APAM Test, `/verification.json` (commit + environment preview) et `/api/v4/health`. Tester iPhone PWA, Safari, Android, bureau, droits, fonctionnalités et stockage fictif.
3. Ouvrir une PR de v4-development vers v4-production. Ne pas fusionner vers main, ne pas écraser de données. En cas de changement SQL, préparer et sauvegarder chaque base avant la migration et tester la compatibilité des déploiements.
4. Après validation de Pierre, fusionner vers v4-production. Cloudflare exécute le build de production et vérifie l'identité Firebase. Vérifier son commit via verification.json et le health accounts:open. Si un déploiement échoue, la version précédemment réussie reste en place.
5. Dans la PWA, Compte → Mise à jour. Les anciens raccourcis conservent leur origine et leur start_url ; ne pas changer le domaine. Les utilisateurs déjà connectés gardent leurs données et sessions (sauf révocation).
6. À la prochaine modification, intégrer le dernier commit de production dans v4-development si nécessaire, sans force-push.

## Nettoyage
Les sources V1 à V3, la boutique, les scripts Google historiques et OneSignal ne font plus partie de l'arbre actif V4. Leur historique reste dans Git (archive/site-avant-v4-20261222 et anciens commits/branches). Ne pas effacer les données ou réactiver un backend historique. main est conservée comme ancien artefact statique (pas une source de travail). Les anciennes PR vers main ne constituent pas des versions à publier.

## Zoom
La PWA installée verrouille les gestes de grossissement de page (pinch et double tap) : viewport dynamique, touch-action pan-x pan-y et interception des gestes multi-doigts WebKit. Les champs gardent une taille de 16 px sur tactile. Safari en mode navigateur garde le zoom pour l'accessibilité ; le zoom d'accessibilité du système n'est pas désactivé. Vérifier physiquement sur iOS ; WebKit peut imposer son propre comportement.

Le chemin historique /mon-compte.html est servi sans redirection par une Function contenant le shell exact généré par le build (scripts/generated-shell.js). Le build intègre le même mécanisme dans les deux environnements.

## Lancement des membres et cadence mensuelle

La 4.3.0 est candidate au lancement. La version officielle reste sur v4-production. Le travail quotidien, y compris les prototypes, reste sur v4-development et APAM Test. Les membres conservent leur application installée. Aucun déploiement automatique de développement vers le site officiel.

- Une fois par mois, sélectionner uniquement les changements validés, préparer une version candidate, geler les ajouts et documenter les nouveautés. Si la recette échoue, conserver la version stable. Pas de mise à jour vide.
- Une correction anticipée reste possible pour perte de données, anomalie de cuve, faille de sécurité ou accès bloqué. Isoler la correction, vérifier le retour arrière, faire valider la publication puis réintégrer la modification en développement.
- Avant diffusion, tester inscription, réception réelle du premier lien, reconnexion après coupure et attente du bureau. Tester un compte fictif avec boîte autorisée puis sa validation. Vérifier les confirmations et la récupération du mot de passe. Contrôler la réception auprès de plusieurs fournisseurs, dont AOL si une boîte de test est disponible. Ne jamais journaliser un lien ou une clé.
- Vérifier les rôles, les publications publiques et privées, les notifications et la mise à jour de la PWA sur iPhone et Android. Simuler deux soumissions et un redémarrage hors ligne sur la cuve de test, puis vérifier un seul mouvement au retour du réseau. Conserver le carnet en parallèle durant le premier mois.
- En cas de problème, rétablir le dernier déploiement validé sans effacer le stockage des appareils ni restaurer une ancienne base par-dessus les mouvements récents. Vérifier les inscriptions et les données en attente.

### État de la recette du 2 janvier 2027

Les deux confirmations Brevo de test sont arrivées sur Gmail. La langue Firebase par défaut est passée en français. La personnalisation de son modèle est indisponible sur ce projet. Ne pas confondre les essais Brevo et la livraison effective du premier lien Firebase.
La 4.3.0 reprend les composants et le style existants. Tests automatisés de reprise, de blocage avant validation et de temporisation. Revue visuelle locale partielle, navigateur Chromium absent. Les essais sur téléphones physiques restent à effectuer.
