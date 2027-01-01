# APAM Test 4.1.1 — notifications

Cette version actualise la procédure de la fiche 16. Les deux environnements gardent leurs abonnements séparés.

## Parcours

Après ouverture d’un compte actif sur un appareil compatible, APAM propose l’activation. Sur iPhone, ouvrir depuis l’icône installée. Le bouton Autoriser déclenche la permission système si nécessaire. Plus tard reporte la proposition de sept jours sur cet appareil. Les réglages restent accessibles dans Compte → Notifications. Un blocage système doit être levé dans les réglages de l’appareil. Une déconnexion ou l’expiration de la session met fin à l’abonnement lié à la session.

Pour le président et l’administrateur principal, une option supplémentaire permet de recevoir les demandes d’inscription. Le nom déclaré peut apparaître sur l’écran verrouillé. En cas de nom manquant, non conforme ou identique à la partie locale de l’adresse, la formulation reste générique. Une personne déjà abonnée peut ajouter cette rubrique sans changer ses préférences de flotte et d’actualités.

Après vérification de l’adresse, au premier retour authentifié qui crée un membre en attente, le serveur prépare les alertes en arrière-plan. Un compte activé automatiquement, un e-mail non confirmé ou une nouvelle connexion à un dossier existant ne déclenchent pas de nouvel envoi. Le destinataire et la demande sont recontrôlés avant envoi. Le clic ouvre la liste des membres. Aucun droit n’est accordé par une notification. En cas de panne, la liste des inscriptions reste la référence. Les reprises différées dépendent du traitement de la file par l’application. Un envoi déjà accepté peut arriver après un changement de rôle.

La table push_registration est créée à la demande et référence les appareils abonnés. Les choix sont supprimés avec les appareils. Aucun changement au registre de la cuve ni au compteur de visites.

## Essais

99 tests Node et compilation fermée. Chromium simulé à 320 px, acceptation, refus, report, préférences existantes, quatre rôles et lien vers les membres. Contrôle des formulaires et de l’absence de débordement dans le dialogue. Régression hors ligne et publication après reconnexion. Essais locaux sans envoi à un service réel. Réception physique iOS et Android, rendu natif, mode sombre du dialogue et interruption sur réseau mobile à vérifier sur APAM Test avec des comptes fictifs avant promotion.
