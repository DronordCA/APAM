# Inscription · APAM Test 4.2.2

La version officielle 4.2.1 reste indépendante. Aucun envoi réel pendant la recette. Aucune modification du domaine ni des droits. Le bureau ne doit jamais demander un mot de passe, un lien de validation ou un code.

## Suivi

Le membre vérifie l’adresse avant de créer le compte. Le bouton Annuler permet de la corriger. L’application indique le résultat de la demande à Firebase, distingue l’adresse confirmée du compte actif et explique la reconnexion après le lien. L’ouverture de la session transmet la demande au bureau. Une validation manuelle ferme l’ancienne session. La date de validation est accessible dans Compte pour les nouvelles validations enregistrées, tant que les droits restent inchangés.

Dans Gestion → Membres → E-mail à confirmer, consulter la dernière demande. Le résultat « acceptée » ne prouve ni livraison ni lecture. En cas de délai, contrôler l’adresse directement avec le membre, puis vérifier les indésirables. Après cinq minutes, demander un seul renvoi. Si le problème persiste, relever l’heure, le domaine destinataire et le statut auprès du bureau. En cas de refus ou limite, vérifier les quotas et les paramètres Firebase avant toute nouvelle tentative. Sans réponse, l’envoi est incertain. Ne pas recréer un compte à la suite d’une interruption. Ne jamais activer un compte en attente sur la seule base du nom.

La table registration_mail est créée à la demande. Elle ne conserve que le dernier résultat et son horodatage, associés à la demande en attente. Suppression en cascade lors du nettoyage du dossier. Les anciennes tentatives ne peuvent pas être reconstituées. Une erreur du suivi ne doit pas bloquer l’envoi. Avant promotion, vérifier la sauvegarde D1 et la suppression en cascade sur la base de test.

## Contrôles

103 tests Node et build fermé. Cas simulés de quota, service indisponible, réponse incomplète, renvoi, confirmation, session révoquée et contrôle des droits. Chromium 320 px avec API simulée, annulation puis confirmation, retour sans renvoi et accès validé. Reste à contrôler sur appareils physiques, avec des boîtes de recette autorisées chez plusieurs opérateurs et un expéditeur authentifié. La configuration de la messagerie et les confirmations par e-mail après validation restent distinctes de ces corrections.
