# Notifications APAM Test

Réservées au domaine stable apam-v4-preview.pages.dev et à la base de préproduction validée. Pas de compte ou de donnée réelle. Les autres domaines n’affichent pas les commandes et ne peuvent pas inscrire d’appareil. Aucun changement de production. Pour installer les dépendances serveur du dépôt, utiliser npm ci avec Node 24.

## Essai sur téléphone

1. Ouvrir https://apam-v4-preview.pages.dev/mon-compte.html dans Safari, ajouter APAM Test à l’écran d’accueil et lancer depuis cette icône sur iOS 16.4 ou ultérieur. Ne pas confondre avec APAM officiel.
2. Utiliser un compte fictif actif. Dans Compte, vérifier Mise à jour, puis ouvrir Notifications. Choisir les rubriques, activer et autoriser sur le téléphone. Le refus se corrige dans les réglages du système.
3. Toucher Recevoir un test. Seul l’appareil courant est visé. Une acceptation par le service ne garantit pas la réception.
4. Depuis un deuxième compte de test habilité, créer une actualité et cocher Alerter les membres abonnés. Garder la page ouverte pendant la diffusion. Vérifier la réception téléphone verrouillé puis l’ouverture du fil. Refaire avec un changement de statut de flotte et contrôler la fiche. Pas de notification pour une simple note ou une publication modifiée.
5. Désactiver une rubrique puis les deux via Désactiver sur cet appareil. Vérifier que la déconnexion arrête les envois. Au terme de la session ou après révocation, réactiver depuis le compte. Un message déjà accepté peut encore arriver.

## Exploitation

- API POST /api/v4/push/ avec state, subscribe, off, test et drain. Session active et origine vérifiées. Le bureau seul déclenche la diffusion des événements. Une inscription par session. Les alertes ne contiennent que la catégorie, sans titre, note ni nom.
- Création à la demande de quatre tables D1 de test. push_keys contient la paire VAPID de test générée côté serveur, push_devices les abonnements, push_jobs les envois, push_budget les compteurs. Ne jamais partager la base ou ses exports. Avant toute éventuelle production, prévoir une clé dédiée via un secret Cloudflare, une revue des traitements et un mécanisme de livraison autonome.
- Lots de quatre, 2 000 tentatives par journée UTC au plus, test individuel inclus. File D1 sans abonnement supplémentaire. Le navigateur du gestionnaire lance les lots après publication et à la réouverture. Les erreurs temporaires sont réessayées jusqu’à trois tentatives avec délai. Les messages non traités sont abandonnés après 15 minutes. Les réponses 404 et 410 retirent les abonnements invalides. En cas de fermeture immédiate de l’écran du responsable, la diffusion peut rester partielle. Ne pas utiliser pour une consigne urgente.
- Vérification locale Chromium 320, 375, 390, 430 et 1280 px, thèmes clair et sombre, réponses API et navigateur simulées. Test du serveur compilé sous workerd avec D1 locale et interception des envois. Tests automatisés avec destinataires fictifs. Pas de test sur matériel Apple ou Android réel, ni de mesure des quotas du compte. Pas de validation pour promotion.
