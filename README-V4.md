# APAM V4 — candidat de développement 4.0.0 — révision ergonomique

**État : candidat V4 de préproduction sur branche de travail, non déployé en production.** Base historique : `DronordCA/APAM`, commit `f50d8e98cc98a787c1281a0cc227e558966fa5dc`. L’identité graphique publique et les assets historiques sont conservés. Les réglages Cloudflare/Firebase, les données et la branche principale ne sont pas modifiés par cette intégration. Ne pas fusionner avant validation des étapes de migration et contrôle du déploiement.

## Démarrage rapide

- Démonstration : exécuter `npm run demo` puis ouvrir `APAM-V4-demo.html` (généré dans le dossier parent) dans un navigateur moderne. Toutes les données sont fictives et les opérations sont en mémoire. Aucun appel API réel. Le lien OpenFlyers est un lien externe réel.
- Code : `npm test` (Node 22+), `npm run demo` (génère le HTML autonome dans le dossier parent), `npm run release` (empreinte et service worker).
- Aperçu local : `python3 -m http.server 8765` depuis le kit, puis `http://localhost:8765/mon-compte.html?demo=1`. La démo intégrée est limitée au loopback. Ne pas exposer le serveur Python sur Internet.
- Pour une intégration complète, suivre `docs/02-deploiement-migration.md`. Ne pas publier sur main avant validation des portes de sortie.

## Livrables

| Chemin | Rôle |
|---|---|
| `mon-compte.html` | Point d'entrée historique PWA, conservé |
| `assets/apam-v4/app.js` | UI, navigation, formulaires, appels API, mises à jour |
| `assets/apam-v4/app.css` | Design system responsive, clair/sombre, verre translucide |
| `assets/apam-v4/icons.js` | Iconographie SVG locale |
| `assets/apam-v4/demo.js` | Données et API simulées, jamais utilisées en production |
| `functions/api/v4/[[route]].js` | API Cloudflare Pages Functions, authentification, rôles, opérations |
| `db/001.sql` | Schéma D1, contraintes, triggers de stock et protection du dernier admin |
| `sw.template.js`, `sw.js`, `release.json` | Mise à jour PWA et cache shell uniquement |
| `assets/public-v4.css`, `assets/public-v4.js` | Design et interactions du site public refondu |
| `docs/07-site-public.md` | Navigation, contenus, services, validation du site public |
| `scripts/build-public.js` | Build avec liste de fichiers publics ; sources serveur et docs exclues |
| `tests/api.test.js` | Tests locaux API et SQLite, adaptateur D1 simulé |
| `tests/browser.py` | Tests de la démo via Chromium/Playwright |
| `docs/` | Architecture, migration, accès, exploitation, tests et limites |

## Décisions techniques

Cloudflare Pages Functions + D1 comme candidat backend unique, Firebase Authentication (e-mail/mot de passe vérifié) comme fournisseur d'identité. Cette décision évite les écritures directes Firestore et les PIN historiques. Les comptes et quotas doivent être validés par le club avant mise en service. Aucun abonnement nouveau n'est présumé acquis. Pas de OneSignal/push en V4 initiale : les communications récentes restent dans Actualités. Le rétablissement de notifications push sécurisées est une phase séparée. Les pages publiques conservent leur design historique ; le script propose de supprimer Boutique et la météo automatisée, et de raccorder les actualités. La mise en page et le raccordement des tarifs détaillés restent à vérifier sur le clone complet.

**Ne pas déployer le dossier source brut.** Exécuter le build sur le clone intégral de la branche avec les assets historiques ; dossier publié `dist/`, fonctions depuis `functions/`.

## Révision ergonomique

Accueil sans bandeau supérieur ; véritable icône historique sur connexion et administration (mot-symbole APAM dans la démo autonome). Publication directe depuis Actualités pour les trois rôles de gestion, même formulaire depuis la gestion. Événement/photo facultatifs, audience privée par défaut, confirmation avant publication publique, compression locale des photos compatibles. Administration mobile orientée actions, menu latéral sur ordinateur, entrée `/admin.html`. Pas de collecte du téléphone en V4 initiale. Démo bureau autonome : `APAM-V4-demo-administration.html`.

## Derniers ajustements validés visuellement dans le brief

Menu ⋯ pour l’auteur ou les responsables uniquement, modification et suppression confirmée avec contrôle serveur et audit. Les membres n’ont que les réactions et commentaires sur les publications d’autrui. Icônes de compte différenciées (apparence, sécurité, mise à jour, administration), accueil neutre inchangé. Voir la matrice des accès et les tests dédiés dans `tests/api.test.js`.

## Reprise des comptes historiques

Une liste privée et explicitement approuvée de membres ordinaires actifs permet une activation unique après vérification de l’e-mail. Aucun secret, PIN ni rôle privilégié n'est migré. Les autres comptes restent en attente ; les décisions manuelles du bureau priment. Voir `scripts/prepare-roster.js`, `db/002-legacy-roster.sql` et la procédure de migration. 29 tests locaux passent ; l’intégration réelle Cloudflare / Firebase reste à valider avant fusion.

## Déploiement de test automatisé

Le nouveau projet Cloudflare Pages de préproduction peut être relié nativement à GitHub, sans jeton Cloudflare stocké dans le dépôt. Utiliser uniquement la procédure `docs/05-integration-cloudflare.md`. `npm run build:preview` vérifie les cibles de déploiement et le rattachement de la clé Firebase, exécute les tests puis construit le dossier statique de test non indexable. La fonction API du test refuse une base non marquée. L'intégration Cloudflare reste à réaliser ; aucun domaine ni aucune donnée de production ne change.
