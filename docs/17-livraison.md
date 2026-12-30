# Recette APAM du 30 décembre 2026

## Cuve
Après une première connexion active avec stock initialisé, utiliser son appareil personnel. Confirmer l’immatriculation et la quantité au millième de litre. Les avitaillements sont inscrits dans IndexedDB avant l’envoi. La mention « en attente » ne vaut pas confirmation. La date de registre est celle du serveur. Le bureau voit aussi le repère de saisie du téléphone en UTC, dont l’horloge peut être fausse.

Rouvrir avec du réseau sur le même compte et attendre la disparition des lignes. Si besoin, choisir Vérifier et synchroniser. Un refus reste visible. En cas de doute, communiquer au bureau la référence, le volume et l’avion. Ne jamais ressaisir une ligne incertaine. Un second plein identique bloqué doit être consigné sur papier et signalé. Une même opération saisie indépendamment sur deux appareils peut être comptée deux fois.

Pas d’expiration volontaire des lignes. La persistance est demandée au navigateur, qui peut la refuser. Suppression des données, panne ou perte du téléphone restent possibles. Conserver le carnet en parallèle un mois au minimum. Chaque soir rapprocher le registre, les saisies en attente et la quantité mesurée. Les achats, corrections et livraisons exigent du réseau.

## Notifications
Sur aeroclubapam.fr et APAM Test les bases, sessions et abonnements restent séparés. Compte → Mise à jour puis Notifications → Activer → Recevoir un test. Ajouter à l’écran d’accueil sur iPhone et ouvrir par cette icône. Vérifier téléphone verrouillé, puis se désabonner. Le test individuel vise seulement la session courante. Ne pas publier de fausse annonce.

Les gestionnaires peuvent cocher une alerte pour une nouvelle publication ou un changement de statut. Laisser l’écran ouvert pendant la diffusion en lots de quatre. Une nouvelle ouverture gestionnaire relance les travaux encore valides. Limite de 2 000 tentatives par jour UTC, trois essais maximum et expiration des travaux après 15 minutes. Une alerte ne garantit aucune livraison. Ne jamais s’y fier pour une consigne de sécurité. Déconnexion ou expiration de session impose une réactivation.

Le serveur initialise quatre tables supplémentaires par environnement lors du premier usage, sans modification du registre. Garder la base D1 et ses sauvegardes confidentielles, notamment push_keys et push_devices. Pour revenir en arrière, redéployer la version précédente sans supprimer les tables ni effacer le stockage des appareils. Rétablir un client compatible pour reprendre les lignes locales.

## Revue
Tests Node et SQLite sur données fictives, contrôles du build fermé et parcours Chromium de 320 à 1280 px. Accueil, lisibilité, retour, Compte, pastilles, thème sombre, permissions, publication publique avec annulation, modification, retrait, commentaires, flotte et administration. tests/offline.py utilise le vrai worker local, une coupure, la fermeture de page, un autre compte puis une réponse perdue. tests/push.test.js simule notamment 100 destinataires. Aucun vol, mouvement réel, envoi aux membres ou réservation pendant ces essais. Validation physique iOS et Android, quotas réels, réception, rapprochement du stock et reprise après perte matérielle non vérifiés.
