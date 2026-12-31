# APAM 4.1.0 — Recette avant ouverture

30 décembre 2026 · Branche v4-development · Données fictives

## Décision proposée

Tester avec un petit groupe avant l’annonce générale. Les tests locaux valident les parcours ci-dessous. Ils ne démontrent ni la réception des e-mails et des notifications sur les téléphones des membres, ni la restauration de la base hébergée.

## Changements vérifiés

- **Connexion.** Le délai du navigateur pour les opérations Firebase passe de 12 à 30 secondes pour laisser le temps aux appels successifs. Les réponses de limitation au changement de mot de passe sont signalées. Une nouvelle tentative d’inscription indique comment reprendre le parcours sans confirmer l’existence du compte. Le traitement spécifique du compte déjà reconnu par le bureau reste inchangé.
- **Droits.** Un changement de compte dans un autre onglet provoque un refus si la session et le compte attendu par l’application ne correspondent plus. Le serveur garde la décision d’autorisation. Changement de rôle, fin de session et changement d’utilisateur effacent la vue précédente.
- **Cuve.** Choix explicite de l’avion, récapitulatif des achats et motifs, notes et références dans le CSV des 100 dernières lignes. Les achats en attente restent visibles même au-delà de cette fenêtre. La file d’avitaillements attend un accusé correspondant à chaque identifiant. Si une ligne reste en attente, conserver l’application et ses données, se reconnecter au même compte puis synchroniser. Comparer sa référence avec le registre avant toute ressaisie. Seuls les avitaillements confirmés bénéficient de la file locale.
- **Usage.** Indication d’attente après 650 ms. Les formulaires modifiés restent en place lors du retour du réseau. Une publication en cours peut être reprise sur le même écran. Fermer la fenêtre ne conserve pas le brouillon. Si l’adresse indique déjà la version cible, la mise à jour force le rechargement du document après activation. En cas de démarrage bloqué, un lien de reprise indépendant du module apparaît au bout de huit secondes. Navigation latérale dès 1 000 px et colonnes sur Accueil, Club et Compte. Sur mobile, maintien de la barre inférieure.
- **Statistiques.** Compte → Statistiques du site, également dans la gestion. Accès admin, admin 2 et président. Totaux sur 1, 7 et 30 jours à Paris. Dix pages publiques, aucune donnée rétroactive. Une actualisation peut ajouter une vue. Robots, blocages et pertes réseau peuvent fausser les totaux. Aucun suivi individuel. Le script respecte DNT et GPC, omet les cookies et le référent. La table site_views est créée au premier enregistrement, avec au plus 30 cases par page, réutilisées par rotation. Les cases inactives peuvent subsister hors affichage. Aucun changement des tables métier. La mesure est facultative pour le fonctionnement du site.

## Recette locale

- npm run build:closed avec Node 24, 97 tests réussis. Vérifications des rôles, sessions, inscriptions, visibilité des publications, documents, flotte, service worker, préférences de notification et diffusion à 100 appareils simulés. Assemblage des deux variantes Pages dans des répertoires temporaires. Contrôle du raccordement des dix pages et des flux Accueil et Club.
- tests/browser.py sur démonstration locale générée, parcours Chromium de 320 à 1 280 px, thème sombre, boutons, textes longs, administration et publications. Revue visuelle de l’accueil et du compte à 1 440 px. Navigation et couleurs APAM conservées.
- tests/offline.py avec serveur local, service worker et IndexedDB. Page fermée et rouverte hors ligne, doublon, autre utilisateur, réponse perdue puis nouvelle tentative avec la même référence. Publication tentée hors ligne puis reprise.
- tests/traffic.py sur navigateur avec requêtes interceptées, chiffres fictifs et largeurs de 320 à 1 440 px. Vérification des totaux, de l’origine et de l’absence de cookie et de référent.
- tests/ledger-restore.py sur SQLite isolé. 60 écritures de 1,001 L présentées deux fois avec huit exécuteurs. Stock initial 2 000 L. Après copie et réouverture, 61 lignes avec l’inventaire et 1 939,940 L. Intégrité et clés étrangères contrôlées.

## Conditions avant diffusion générale

1. Sur APAM Test, contrôler avec des boîtes de test autorisées la réception, le renvoi, la confirmation, l’approbation, la reconnexion et la réinitialisation. Une demande acceptée ne prouve pas la livraison. Éviter une inscription collective simultanée sur le Wi-Fi du club. Les opérations d’authentification partagent une limite de 40 demandes par IP et par tranche horaire. Une inscription suivie d’une connexion en consomme au moins deux.
2. Sur iPhone installé et Android installé, tester l’autorisation, le test individuel, le refus puis la désactivation. Vérifier les points de mise à jour et la reprise après mise en veille. Aucun message aux membres pendant la recette.
3. Sur appareils réels, enregistrer en mode avion avec un compte fictif. Redémarrer le téléphone, laisser passer plusieurs jours puis reconnecter. Rapprocher chaque référence et le stock. L’effacement des données locales ou de l’application peut supprimer les lignes non synchronisées. Maintenir le carnet papier en parallèle pendant un mois.
4. Tester la sauvegarde D1 et la restauration sur une base isolée avec données fictives. Vérifier l’inventaire initial et comparer avec le carnet. Contrôler la création de site_views et les compteurs en préproduction. Une restauration locale SQLite ne couvre pas une panne Cloudflare.
5. Vérifier Safari et les navigateurs Windows, clavier, zoom, connexion lente et photo prise depuis le téléphone. Contrôler qu’une actualité de test publique s’affiche sur Accueil et Club puis disparaît après retrait. Vérifier qu’un message réservé aux membres reste privé.

Aucune promotion de production ni intégration OpenFlyers dans cette recette.
