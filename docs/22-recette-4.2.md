# APAM Test 4.2.0 · 31 décembre 2026

## Parcours et accès

- Compte → Diagnostic est ouvert aux deux administrateurs et au président. L’écran compare le solde théorique à la somme des lignes confirmées et remonte les références en attente dont le service a connaissance. Il ne certifie ni le niveau physique ni la livraison des e-mails et notifications.
- Les saisies hors ligne restent dans IndexedDB sur le téléphone d’origine. Le serveur ignore les saisies tant que ce téléphone ne le contacte pas. Après une tentative de synchronisation incomplète, l’appareil peut signaler jusqu’à 20 références. Le diagnostic affiche jusqu’à 100 blocages récents et exclut les lignes confirmées. Avant de saisir à nouveau, vérifier le compte, le carnet et la référence. Ne pas désinstaller l’application.
- Compte → Tableau de bord est réservé au président et à l’admin principal. Le rapport utilise les dates de confirmation en heure de Paris et les quantités en millilitres. Le mois est sélectionnable et imprimable en PDF via le navigateur. Les encarts « aujourd’hui » restent actuels. La couverture se base sur les sorties des 30 jours précédents lorsque le registre est assez ancien. Le seuil configurable produit une indication visuelle. Toujours vérifier le niveau réel.
- Le nombre de comptes actifs reflète le dernier relevé du mois lors de la consultation du tableau. Les mois sans relevé ne sont pas extrapolés. Les pages vues sont agrégées sur cinq années glissantes. Ce changement ne reconstitue aucune donnée antérieure. Les environnements ne partagent pas les compteurs.
- Les membres peuvent participer à un événement futur, se retirer, voter ou modifier leur réponse. Le bureau peut clore un sondage. Les choix sont fixés dès la publication. Seuls les totaux et le choix personnel sont affichés aux membres. Les réponses sont liées au compte et ne constituent pas un scrutin anonyme. Les noms des participants figurent dans le rapport des responsables. Aucun vote ni participant dans le flux public.
- Les brouillons de texte, d’événement et de sondage sont enregistrés par compte et par publication sur le navigateur pendant sept jours. Joindre à nouveau la photo et choisir l’envoi d’alertes après reprise. L’abandon confirmé, la publication réussie et la déconnexion explicite suppriment les brouillons concernés.
- Le rôle admin principal conserve les droits du président et la gestion des rôles privilégiés. Aucune modification des procédures de signalement avion ou d’authentification OpenFlyers.

## Recette

102 tests Node, compilation fermée et assemblage de préproduction. Parcours Chromium avec SQLite en mémoire et données fictives, formulaire récupéré après actualisation, participation, vote, diagnostic, rapport de 320 à 1440 px, seuil et historique mensuel. Contrôle visuel de la publication, du diagnostic et du tableau de bord. Tests complémentaires hors ligne, permissions simulées, restauration locale et statistiques. Adaptation au mouvement réduit et présentation en colonnes sur ordinateur. Pas d’envoi externe.

Les tables club_polls, club_answers, club_months et club_signals sont créées à la demande. Prévoir une sauvegarde D1 avant promotion. Tester sur appareils réels, notamment clavier et impression, stockage longue durée, navigation en mode sombre et scénario avec deux téléphones et un compte responsable. Vérifier le seuil et le relevé mensuel avec le bureau. Aucune modification de production.

## 4.2.1 — 1er janvier 2027

- Le stock théorique de l’accueil, du registre et de la gestion garde ses décimales et son unité sur une ligne. Aucun changement des calculs ni de la synchronisation.
- Dans Actualités, le cœur modifie la réaction. Le nombre ouvre la liste nominative réservée aux membres actifs, y compris pour les réactions antérieures sur des publications publiques. Prévenir les membres avant la mise en service.
- Revue locale sur données fictives dans Chromium. Contrôle de la carte à 320, 375, 390, 430, 768 et 1440 pixels, avec 1 522,875 L. Liste ouverte et vide, fermeture au clavier et au bouton. Vérifier aussi sur iPhone installé, en mode sombre et avec texte agrandi avant promotion.
