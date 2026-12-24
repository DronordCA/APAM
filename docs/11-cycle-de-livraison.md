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
