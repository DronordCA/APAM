# Intégration GitHub–Cloudflare : environnement de test uniquement

Cette procédure ne demande aucun jeton Cloudflare dans GitHub. Elle relie nativement **un nouveau projet Pages** au dépôt APAM. Elle ne remplace aucune application existante, ne modifie aucun domaine, n'active aucun abonnement payant et ne transfère aucune donnée réelle. La connexion initiale est à réaliser une fois dans le compte Cloudflare du club.

## 1. Créer le projet Pages isolé

Dans Cloudflare : **Workers & Pages → Create application → Pages → Import an existing Git repository**. Choisir GitHub et autoriser uniquement le dépôt `DronordCA/APAM` (pas tous les dépôts). Si le dépôt était déjà autorisé, utiliser l'intégration existante. **Créer un nouveau projet**, jamais modifier l'ancien projet du club.

| Réglage | Valeur |
|---|---|
| Project name | `apam-v4-preview` |
| Production branch (du projet de test uniquement) | `v4-development` |
| Framework preset | None |
| Build command | `npm run build:preview` |
| Build output directory | `dist` |
| Root directory | Racine du dépôt (laisser vide) |
| Variables | Voir ci-dessous |
| Custom domains | Aucun |
| Autres branches | Désactiver les builds automatiques |

Si le nom Pages n'est pas disponible, arrêter et choisir un nom différent avec le mainteneur ; adapter les gardes de déploiement avant de créer le projet. Ne pas contourner une vérification qui échoue. Le mot « Production » dans les réglages d'un **nouveau projet de test** désigne son environnement principal ; il ne s'agit pas du site public actuel.

Variables du nouvel environnement principal dans **Settings → Variables and Secrets** (surtout pas les variables de l'ancien Pages) :

| Nom | Valeur |
|---|---|
| `NODE_VERSION` | `24.24.0` |
| `APAM_ENV` | `preview` |
| `FIREBASE_PROJECT_ID` | Identifiant du projet Firebase V4 de test : `apam-v4-preproduction` |
| `FIREBASE_API_KEY` | Clé Web Firebase de l'application **APAM V4 PWA Test** (copier depuis les réglages de ce projet, pas celui de production) |

Ne jamais utiliser la clé du projet Firebase historique, enregistrer un mot de passe dans ces variables, ni envoyer de secret par messagerie. Le build vérifie le projet auquel la clé Firebase est réellement rattachée via l'API publique de configuration Auth, avant même d'exécuter les tests. En cas de mauvais projet, de problème d'accès à Firebase ou d'échec des tests, il refuse le déploiement. Un premier build peut échouer sans variables : compléter le paramétrage et redéployer ensuite.

Le numéro officiel du projet de test, vérifié dans les paramètres généraux de la console Firebase, est `21627040273`. L'API Identity Toolkit peut retourner ce numéro sous forme de chaîne dans son champ `projectId`, plutôt que l'identifiant `apam-v4-preproduction`. Le script accepte uniquement ces deux identifiants du même projet, sans variable supplémentaire ; toute autre valeur ou identité absente bloque le build. Dans Cloudflare, conserver `FIREBASE_PROJECT_ID=apam-v4-preproduction`.

Le build de test ajoute un en-tête `X-Robots-Tag: noindex, nofollow` aux fichiers statiques. Ce n'est pas un contrôle d'accès : ne jamais y charger de données personnelles réelles.

## 2. Créer et initialiser la base D1 de test

Dans Cloudflare : **Storage & databases → D1 SQL Database → Create database**. Nom : `apam-v4-preview`. Vérifier que c'est une nouvelle base vide, dans le bon compte.

Depuis le terminal du mainteneur (Node.js installé), authentifier Wrangler auprès du compte du club, sans transmettre de jeton dans ChatGPT :

```sh
git clone --branch v4-development --single-branch https://github.com/DronordCA/APAM.git APAM-v4-preview
cd APAM-v4-preview
npx wrangler login
npx wrangler d1 list
```

Confirmer la présence du nom **exact** `apam-v4-preview` et l'identifiant de la base nouvellement créée. Si elle est absente ou le compte est incorrect, arrêter. Les deux commandes suivantes n'agissent qu'après cette vérification :

```sh
npx wrangler d1 execute apam-v4-preview --remote --file=db/001.sql
npx wrangler d1 execute apam-v4-preview --remote --file=db/003-preview-marker.sql
npx wrangler d1 execute apam-v4-preview --remote --command="SELECT key,value FROM settings WHERE key='environment'"
```

Le résultat attendu est `environment = preview`. Le marqueur n'est pas ajouté à une base déjà peuplée de membres ou de contenu. Il ne doit jamais être placé dans l'ancien environnement. Les SQL sont idempotents pour une base de test déjà initialisée. **Ne pas importer les données réelles dans la base de test.**

Dans le nouveau projet Pages : **Settings → Bindings → Add → D1 database** ; nom de liaison `APAM_DB`, choisir la nouvelle base `apam-v4-preview`. Configurer dans l'environnement principal du projet de test ; ne pas réutiliser de binding historique. Redéployer sur la branche `v4-development`.

## 3. Validation

- La fonction `/api/v4/health` sur le nouveau domaine Pages répond HTTP 200 et `{"ok":true,"version":"4.0.0"}` seulement quand la configuration d'environnement et le marqueur de la base de test sont présents. Le contrôle indique la disponibilité du schéma de base ; il ne remplace pas un test de bout en bout de Firebase.
- Créer des comptes de test, vérifier les e-mails, activer manuellement un membre puis confirmer ses droits ; ne reprendre aucun compte ni mot de passe historique pour cette étape.
- Créer un stock fictif, tester deux écritures indépendantes, publier/modérer des actualités de test ; vérifier la mise à jour PWA sur les appareils réels.
- Vérifier que le site et la PWA actuels sur le domaine historique n'ont pas changé.
- Si un test échoue, garder la branche principale intacte. Examiner le statut du build et le journal technique sans publier de données privées.

## 4. Déploiements suivants

Chaque push sur `v4-development` déclenche la compilation du projet Pages de test si le contrôle de branche est configuré. Aucun secret de déploiement n'est nécessaire dans GitHub. Les mises à jour de l'ancienne PWA de production ne sont **pas** déclenchées par ces pushes.

La bascule du site public, de ses membres et de son stockage vers V4 est un déploiement **distinct** après recette, sauvegardes vérifiées et validation du bureau. N'utiliser pas la commande `build:preview` pour la production ; `npm run build:checked` compile après tests, mais ne constitue pas à elle seule une autorisation de basculer.

Documentation officielle :
- GitHub / Pages : https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/
- Réglages du build : https://developers.cloudflare.com/pages/configuration/build-configuration/
- D1 / Pages Functions : https://developers.cloudflare.com/pages/functions/bindings/#d1-databases
- Wrangler D1 : https://developers.cloudflare.com/d1/cli-commands/
- Clés Firebase : https://firebase.google.com/docs/projects/api-keys
