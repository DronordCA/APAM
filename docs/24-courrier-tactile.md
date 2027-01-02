# APAM Test 4.2.3 · 1er janvier 2027

## Recette des inscriptions

- Firebase conserve la vérification et la récupération du mot de passe. Dans ses modèles, configurer le domaine du club, vérifier ses enregistrements DNS puis tester le lien sur mobile et ordinateur. Le suivi « accepté par Firebase » ne prouve pas la réception.
- Pour le modèle Firebase, proposer « APAM · Confirme ton adresse » puis « Bonjour, pour confirmer ton adresse, ouvre le lien ci-dessous. Reviens ensuite dans APAM et connecte-toi pour transmettre ta demande au bureau. Si tu n’as pas demandé d’accès, ignore ce message. Le bureau de l’APAM ». Conserver le lien généré par Firebase.
- La première inscription vérifiée en attente et le passage manuel de cette attente à l’état actif déclenchent chacun une confirmation Brevo si le service est activé. L’application ne transmet au prestataire que le destinataire et le message fixe en HTML et en texte. Elle ne transmet aucun mot de passe ni lien Firebase. Les dossiers déjà ouverts ne sont pas repris.
- Le code de cette version remplace le projet de correctif Resend dans docs/option-courrier. Ne pas appliquer les deux solutions.

## Mise en service ultérieure

1. Utiliser un compte Brevo gratuit du club. Authentifier le domaine, vérifier bienvenue@membres.aeroclubapam.fr et la réponse vers apam61@orange.fr. Contrôler les valeurs DKIM et DMARC proposées avec le gestionnaire du domaine, sans écraser la configuration existante ni ajouter un deuxième SPF. Désactiver le suivi des ouvertures et des clics. Garder le forfait gratuit sans achat de crédits.
2. Pour les essais réels, utiliser les boîtes de recette autorisées. Tester les modèles dans Brevo avant de basculer. Ne pas envoyer de lien réel à un tiers. Vérifier les retours AOL, Orange, Gmail, Outlook, iCloud, Yahoo et Free. Pour chaque test, relever l’heure, le fournisseur, le dossier de réception, le délai et le statut. Vérifier également la réinitialisation du mot de passe.
3. Avant promotion, vérifier la sauvegarde D1 et la notice du club. Uniquement sur la production après accord, stocker APAM_BREVO_KEY dans les secrets Cloudflare Pages. Activer APAM_CLUB_MAIL avec la valeur enabled puis redéployer. Pour arrêter les confirmations, retirer cette variable et redéployer. Les domaines de test restent bloqués. La configuration ne modifie pas la limite de 40 demandes par IP et par heure.
4. Avec un compte de recette neuf, tester les deux étapes et les statuts dans Diagnostic. L’administrateur principal et le président voient les 20 derniers envois. Vérifier interroge Brevo pour le message choisi. Un statut livré se rapporte au serveur destinataire et ne garantit pas le placement en boîte principale.
5. La table club_mail est créée sur demande. Une réservation unique par compte et étape évite les répétitions, même si la réponse est perdue. Aucun renvoi automatique en cas de doute. Une interruption peut donc laisser un envoi à contrôler manuellement. Les entrées de plus de 30 jours sont supprimées à la prochaine utilisation du service. Vérifier le journal Brevo avant tout renvoi. Une panne du courrier ne doit jamais bloquer une décision du bureau.

## Interface

Vérifier les cibles tactiles, le retour à la position de lecture et la remontée au début de l’onglet actif. Tester la sortie de la cuve avec une quantité en cours de saisie et annuler. Sur réseau lent, contrôler le libellé de progression et le changement d’onglet demandé pendant un chargement. La confirmation d’abandon ne sauvegarde pas un mouvement non soumis. Les écritures déjà enregistrées hors ligne suivent toujours le circuit de synchronisation existant.

Contrôles locaux sous Chromium avec données fictives, modes clair et sombre, mouvements réduits, simulation tactile et réseau ralenti. 107 tests Node et compilation fermée. Aucune réception réelle ni validation sur appareil iOS ou Android physique.
