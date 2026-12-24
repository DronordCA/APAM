# Application pendant la fermeture des comptes

La branche main sert le site statique et la PWA publique sur le domaine historique. La branche v4-development contient les sources et alimente uniquement la préproduction avec comptes de test. Ne jamais remplacer main par toute la branche de développement.

## Reproduire la version publique

Sous Node 24 et Python 3, exécuter `npm run build:closed` à la racine. Publier exclusivement le contenu de `dist-public/` en conservant les anciens fichiers CSS et JS nommés par empreinte pendant la durée des caches. Ne jamais publier `dist/` sur le site statique. Les gabarits publics dans `scripts/public-access/` reprennent les styles et pictogrammes V4. Aucun SDK d’authentification, identifiant de membre, formulaire de connexion ou enregistrement de vol ne sert à ce mode.

Le contrôle facultatif `python3 scripts/public-access/verify.py` requiert Playwright et Chromium. Il teste le résultat local avec un serveur temporaire sur la boucle locale. Utiliser CHROMIUM_PATH pour indiquer un exécutable spécifique.

| Écran | Éléments disponibles |
| --- | --- |
| Accueil | Heure de Paris, lien OpenFlyers, fiches et tarifs des avions, liens Club et Compte |
| Actualités | Annonce statique et réseaux publics. Éditer le gabarit pour changer l’annonce |
| Club | Téléphone, courriel, accès, école et découverte |
| Compte | Explication de la fermeture, préférence d’apparence locale, vérification de version, confidentialité |

Le manifeste conserve le départ sur /mon-compte.html. Le service worker reprend les anciennes routes, recharge les fichiers APAM, conserve les saisies carburant locales et refuse les requêtes API. Le shell reste consultable hors ligne une fois mis en cache. Les services externes, le site et la recherche de mise à jour nécessitent le réseau. Les applications installées depuis le domaine de test sont indépendantes.

La position affichée sur la photo est l’ARP de LFOL, publié dans [AD 1.3](https://www.sia.aviation-civile.gouv.fr/media/dvd/eAIP_26_NOV_2026/FRANCE/AIRAC-2026-11-26/html/eAIP/FR-AD-1.3-fr-FR.html). La fréquence est celle de la ligne LFOL d’AD 1.6. Vérifier ces valeurs à chaque changement du SIA. Mettre à jour index.html et tests/public-site.test.js ensemble.

## Préparer une production fermée, sans toucher au DNS

1. Créer un projet Pages distinct, apam-v4-production, sans domaine personnalisé, à partir d’une branche dédiée issue de cette révision. Sur la branche v4-production, utiliser `node scripts/production-check.js`, sortie `dist-access-check`. Cette étape vérifie la construction complète et publie uniquement un lien vers l’application officielle et les Functions verrouillées. Ne pas basculer le domaine avec cette sortie. Exclure les autres branches des déploiements automatiques et ne pas lier les aperçus à la D1 réelle.
2. Créer une base D1 de production vide. Dans la console D1 de la base neuve apam-v4-production, coller une seule fois le contenu de [console-production-neuve.sql](../db/console-production-neuve.sql). Ce fichier regroupe le schéma initial et le marquage de production, sans les mises à jour des bases historiques. Il remplace les étapes 001 et 004 pour une première installation. Le contrôle final doit donner production, 13 tables APAM, 5 protections, 3 avions, 0 membre et 0 session. Si la console masque le résultat, isoler la dernière requête SELECT. En cas d’erreur, arrêter et contrôler le schéma avant de reprendre. Pour régénérer et tester le fichier hors ligne après un changement du schéma, utiliser `python3 scripts/prepare-d1-console.py`. Ne jamais exécuter 003 sur cette base. La requête `SELECT value FROM settings WHERE key='environment'` doit renvoyer production. Si elle ne renvoie rien ou renvoie preview, arrêter et vérifier la liaison. Ne pas forcer la valeur.
3. Associer APAM_DB dans Pages, définir APAM_ENV à production et redéployer. À ce stade, aucune clé Firebase n’est nécessaire. Depuis un navigateur vierge sans service worker, seul GET /api/v4/health sur le domaine stable doit répondre 200 avec accounts égal à closed. Vérifier le refus 503 de toutes les autres routes. Le contrôle ne valide que la liaison D1. Changer une variable ne suffit pas à rouvrir les comptes.
4. Avant tout accès réel, préparer une authentification de production distincte, contrôler l’identité du projet, les domaines autorisés et la livraison des e-mails. Réserver l’accès initial à un compte de recette de confiance. Faire contrôler sauvegarde et restauration, droits du bureau, liste validée et rapprochement carburant conformément à 02-deploiement-migration.md. Couper les anciens accès Apps Script et Firestore et vérifier les sessions antérieures indépendamment du site.
5. Valider les mentions, l’hébergeur effectif et les traitements avec le bureau. Préparer une révision serveur séparée pour ouvrir et refermer les comptes. Tester sur appareils réels, depuis une ancienne installation et une installation neuve, ainsi que la marche arrière. Ne modifier ni DNS ni domaine principal avant validation.

En cas d’incident sur la PWA publique, republier la version statique de maintenance a626aa1 sur main. Vérifier le changement de release.json et le retour de l’écran de maintenance. Ne pas réactiver le portail historique.

## Validation du projet Firebase de production

Le projet Firebase dédié a pour ID `apam-v4-production` et pour numéro `555049301732` (paramètres généraux communiqués par le gestionnaire). Activer uniquement Email/Password dans Authentication. Dans ce projet Pages, en environnement Production, définir les variables APAM_ENV=production, FIREBASE_PROJECT_ID=apam-v4-production et FIREBASE_API_KEY (valeur apiKey de l’application Web du nouveau projet). La clé Web identifie le projet ; ne pas utiliser un compte de service ou une clé privée. Le build vérifie l'identité réelle de la clé via Identity Toolkit, accepte les deux identifiants exacts et bloque la compilation si la vérification échoue. L'ancienne version fermée reste en ligne si le nouveau build échoue. Le succès du build atteste de la vérification de cette configuration, pas d'un test d'inscription, de connexion ni de livraison du courrier électronique. Le contrôle D1 /api/v4/health reste inchangé et tous les accès membres restent refusés.

Après changement de variables, privilégier un nouveau déploiement issu de la dernière révision de la branche v4-production. Retry deployment sur une ancienne exécution peut reprendre son commit d'origine avec les nouvelles variables. La route /verification.json est émise seulement après la vérification Firebase et les tests réussis ; elle contient la révision Git réellement compilée, aucun identifiant de connexion. Comparer cette révision à la tête de branche avant de poursuivre.

## Recette du premier administrateur

Dans les réglages Production du projet Pages apam-v4-production, définir APAM_PILOT_UID et APAM_PILOT_EMAIL en variables Text. L'UID est celui du compte Firebase de production désigné par le bureau et l'adresse doit être son adresse exacte en minuscules. Ne pas consigner ces valeurs dans Git. Ne jamais définir un mot de passe Firebase dans Cloudflare. Redéployer la révision actuelle de v4-production, puis vérifier que /verification.json indique adminPilot: true et accounts: closed.

L’onglet Compte de la PWA publique renvoie vers la page de connexion sur https://apam-v4-production.pages.dev/mon-compte.html. Le formulaire est affiché même si les variables du pilote ne sont pas configurées ; sans elles, le serveur refuse la connexion. Les identifiants ne sont jamais saisis sur le site statique. Pas d'installation PWA sur ce domaine. L'utilisateur se connecte avec son mot de passe Firebase, et peut demander un renvoi du lien de vérification de son adresse e-mail depuis cet écran. Le serveur vérifie le projet Firebase, l'adresse et l'UID ; la première connexion vérifiée crée le compte administrateur actif uniquement si la table members est vide. Cette initialisation est auditée. Aucun compte existant n'est promu et les autres identités ne peuvent pas se connecter. Les écrans sont consultables en lecture seule, à l'exception de l'authentification, déconnexion et initialisation du compte. Les modifications de flotte, carburant, publications et membres restent refusées. Ne saisir aucune donnée opérationnelle pendant cette recette.

Pour fermer immédiatement l'accès de vérification, exécuter dans la console de la D1 de production dédiée :

```sql
INSERT INTO settings(key,value) VALUES('pilot_closed','1')
ON CONFLICT(key) DO UPDATE SET value=excluded.value;
```

Les sessions existantes ne donnent alors plus accès aux données. Le site public et les inscriptions restent fermés indépendamment de ce réglage. Ne pas rouvrir ce pilote ni activer les comptes généraux sans nouvelle validation.

## Ouverture des comptes V4

La révision d'ouverture remplace le mode de recette précédent. L'API n'accepte que le domaine stable apam-v4-production.pages.dev, la base marquée production, la configuration Firebase dédiée et l'administrateur initial désigné. Le compte exact doit être actif et son initialisation vérifiée journalisée (admin.bootstrap). Tant que cette condition n'est pas satisfaite, seul le mode de recette administrateur peut être utilisé. GET /api/v4/health indique accounts: open uniquement lorsque la base a effectivement franchi le contrôle. verification.json constate le build (accounts: database-gated), pas l'état de la base.

Les utilisateurs historiques doivent recréer leur accès avec leur nom, leur adresse personnelle et un mot de passe (12 caractères minimum). Le serveur demande à Firebase d'envoyer le message en français. Une adresse non vérifiée ne crée aucune ligne de membre dans D1. Après vérification, le compte est créé avec le rôle membre et l'état pending ; seule une liste transitoire préalablement validée par le bureau permet une activation automatique du rôle ordinaire. Aucun droit historique n'est restauré. Le bureau valide le compte dans Gérer le club → Membres. La réinitialisation et le renvoi du lien restent disponibles. Le remplissage automatique iOS peut employer Face ID ou Touch ID pour les identifiants enregistrés ; aucune clé d'accès WebAuthn ni biométrie ne sont implémentées par APAM.

Les mouvements de cuve restent refusés tant que le stock n'est pas initialisé par un responsable à partir d'un inventaire réel et rapproché. Ne pas saisir de stock estimé. Les publications et ressources commencent dans une base isolée ; aucun historique n'est importé automatiquement. Confirmer auprès du bureau les sauvegardes et la révocation des anciens backends avant d'abandonner les données historiques. Les bases légales, durées de conservation et modalités de traitement sont à valider par le responsable du club.

Le site historique reste sur GitHub Pages. Dans Compte, le bouton Se connecter ouvre l'application connectée sur son origine Cloudflare ; les anciennes PWA conservent leur raccourci et leur mécanisme de mise à jour mais ne peuvent pas hériter d'une session entre deux origines. L'application connectée a son propre manifeste, son guide /install.html et son service worker, qui ne met jamais en cache les réponses API. Les membres peuvent installer ce nouveau raccourci pour rester dans l'application. Une future bascule de l'origine historique sur Cloudflare, après validation DNS et tests, est nécessaire pour une transition entièrement transparente sans nouveau raccourci.

Fermeture d'urgence : dans la console D1 de production, exécuter `INSERT INTO settings(key,value) VALUES('accounts_closed','1') ON CONFLICT(key) DO UPDATE SET value=excluded.value;` ; toutes les routes membres, y compris les sessions existantes, sont alors refusées. Le site public reste disponible. Garder le marqueur de production et les identifiants de liaison. Ne pas réactiver l'ancien backend.


## Suppression de l'écran intermédiaire

Le site public et tous les anciens raccourcis pointent directement vers l'espace membres de production. Le shell statique historique /mon-compte.html n'affiche plus de navigation ni de données de flotte : son script redirige vers une URL fixe, sans transférer de paramètres, et ne supprime pas les mouvements carburant locaux. Hors ligne, il invite à se connecter. Le service worker historique conserve uniquement ce shell de transition, sans données privées. La page d'installation publique ne propose plus d'installer l'ancienne origine ; elle renvoie les utilisateurs vers la nouvelle application. L'ancienne PWA peut ouvrir le navigateur lors du passage entre origines ; pour conserver le mode autonome, installer le raccourci depuis la nouvelle origine ou réaliser la bascule DNS documentée plus haut.

## Origine commune : site et PWA sur aeroclubapam.fr

Cette étape remplace la sortie de recette décrite ci-dessus. Le build de production conserve la même commande et le même dossier `dist-access-check`, mais y assemble désormais le site public audité et le shell membre réel. Les liens membres sont internes, les anciens chemins restent valides, le manifeste conserve son scope et son URL de lancement. Les noms d’hôte autorisés par l’API sont exactement aeroclubapam.fr, www.aeroclubapam.fr et apam-v4-production.pages.dev ; la recette initiale reste limitée à ce dernier. Aucun changement de D1, de Firebase ou de comptes. Les cookies de session restent propres à chaque origine, donc une reconnexion est normale.

Avant la bascule : vérifier le déploiement et le contrôle health sur pages.dev, exporter la zone DNS actuelle (A, AAAA, CNAME, MX, TXT, SPF, DKIM, DMARC, vérifications et DNSSEC), identifier le registrar et valider la sauvegarde. Dans Cloudflare, ajouter le domaine à la zone du même compte, comparer tous les enregistrements importés, puis suivre la procédure de délégation du registrar et lier le domaine officiel et le www au projet Pages de production. Ne pas écraser les enregistrements de messagerie ni modifier DNSSEC sans procédure de migration. La configuration DNS est une opération distincte du build et ne se fait pas automatiquement.

Après activation du domaine et TLS : vérifier site, connexion, nouvel utilisateur, contrôle health et installation sur iPhone existant et neuf. Le worker remplace automatiquement les caches des générations historiques détectées après préchargement du shell, sans effacer localStorage. Une application déjà installée sur le domaine officiel devrait reprendre son mode autonome ; le test réel reste indispensable. Les installations sur pages.dev restent indépendantes. Ne pas supprimer l’ancien raccourci ni les données locales avant rapprochement des anciennes saisies. Conserver le site GitHub Pages pendant la transition pour retour arrière DNS ; lors d’un incident, fermer les accès dans D1 sans modifier les données.

### Compatibilité du chemin historique

Pages redirige normalement les chemins .html vers leur version sans extension. L'ancien worker de transition peut traiter la réponse de navigation opaque comme un échec et ressortir le shell de redirection mis en cache vers pages.dev. Le chemin /mon-compte.html est donc servi directement en HTTP 200 par une Function dédiée à partir du shell statique /mon-compte, sans transfert de cookie ni de paramètres, avec CSP et no-store. Aucun changement du manifeste ni des comptes. Le fichier _routes.json limite l'exécution de Functions à l'API et à ce chemin de compatibilité. Vérifier le chemin exact sur les deux domaines, puis sur une ancienne installation iOS ; un raccourci créé sur une autre origine reste indépendant.
