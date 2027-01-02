# APAM 4.3.1 · Lancement auprès des membres

Base : version officielle 4.2.3, reprise d'inscription de la 4.3.0 et corrections de l'audit du 2 janvier 2027.

## Changements à connaître
- **Inscriptions :** 240 demandes par heure et par connexion Internet (40 avant). La limite de 10 essais par adresse e-mail en 15 minutes ne change pas.
- **Carburant :** l'auteur d'un plein peut l'annuler pendant 24 heures. Le registre reste immuable : une écriture inverse « Annulation » est ajoutée et déduite du rapport. Une quantité supérieure à 150 L (F-GHKE), 215 L (F-GSZA) ou 210 L (F-GBQH) affiche une alerte non bloquante. Valeurs constructeur maximales, à ajuster dans `tankMax` si besoin.
- **Démarrage :** un seul appel `GET /api/v4/start`. Les anciennes versions continuent d'utiliser `me` et `data`. Sur réseau faible, la copie locale s'ouvre après 2,5 s.
- **Retour Android et iOS :** une entrée d'historique par niveau d'écran.
- **Notifications :** valables 24 h. Le serveur envoie les 4 premières (8 si aucun des 4 téléphones n'accepte). Depuis la 4.3.2, chaque téléphone qui reçoit une alerte fait partir les suivantes depuis son service worker, application fermée. L'ouverture de l'application par un membre reste un secours.
- **Sessions :** la première connexion après un changement de mot de passe ferme les anciennes sessions. Bouton « Déconnecter mes autres appareils » dans Sécurité du compte.
- **Noms :** un nom déjà porté est refusé. Chaque changement figure dans l'historique.
- **Suppression de compte :** la demande apparaît dans Gestion du club. L'effacement reste manuel, dans D1 et Firebase.
- **Compteur de visites :** 2 000 vues par page et par jour au maximum.

## 4.3.2 · Abonnements et actualités
- L'ancienne application (OneSignal) a pu laisser dans le téléphone un abonnement créé avec une autre clé, refusé à l'envoi. L'application le détecte, le remplace à l'ouverture, et « Recevoir un test » répare puis réessaie.
- Un abonnement refusé (400, 403, 404, 410) est retiré du serveur au lieu d'être gardé sans effet.
- Une alerte reçue actualise l'application ouverte. Toucher l'alerte ouvre la rubrique et recharge les données, avec trois essais au réveil. Application ouverte : actualisation chaque minute, ou en touchant l'onglet actif.

## 4.4.0 · Barre en verre et réactions à jour
- Barre translucide avec pastille glissante sur téléphone et tablette. Imitation CSS : pas de réfraction, indisponible sur le web iOS.
- Ouvrir Actualités, Accueil ou une publication relit les données, au plus une fois toutes les 5 secondes.

## 4.5.0 · Style Santé
- Direction visuelle demandée par Pierre le 2 janvier 2027 : style du code actuel de Nacho (gris du système, chiffres arrondis, en-têtes de carte colorés), à la place du fond crème.
- Cuve : évolution du stock, litres avitaillés et répartition par avion, calculés dans l'application à partir des mouvements déjà reçus. Aucune requête ni donnée supplémentaire. Limite : les 100 derniers mouvements ; l'écran indique alors la date de départ.
- Un plein annulé est exclu des litres avitaillés. Le niveau passé lu au doigt s'efface dès qu'on relâche.
- Chiffres arrondis : police du système Apple, remplacée par la police normale sur Android.

## 4.6.0 · Compte, gestion et fluidité
- Compte : raccourcis de gestion sous le nom pour les responsables, avec le nombre d'inscriptions à valider.
- Gestion, notifications et commentaires : l'écran s'affiche tout de suite, les données arrivent ensuite. Données de gestion relues au plus toutes les 20 secondes en naviguant, chaque minute depuis Compte.
- Photos déjà chargées réutilisées pendant la session (30 minutes), toujours absentes du cache du navigateur.
- Zoom de la page installée : toujours bloqué. L'écouteur tactile bloquant n'existe plus que pendant un geste à deux doigts.

## 4.7.0 · Connexion et finitions
- Connexion et inscription redessinées : affichage seulement, mêmes champs, mêmes appels et mêmes règles. Bouton pour voir le mot de passe, remasqué avant l'envoi.
- Corrige un débordement de la 4.6.0 et versions précédentes : commentaires ouverts, photo et bouton d'envoi dépassaient de la carte. Contrôle ajouté à `tests/browser.py`.

## 4.7.1 · Saisie du carburant
- Quantités et montants dans un champ texte à clavier décimal : virgule et point acceptés quelle que soit la langue de l'appareil. Avant, « 12,5 » pouvait devenir 125 sur un appareil non réglé en français (la confirmation affichait la valeur).
- Régularisation : choix « Ajouter » ou « Retirer », le clavier décimal d'iOS n'ayant pas de signe moins.

## 1.0.0 · Première version publiée aux membres
- Décision de Pierre, 2 janvier 2027 : la numérotation repart à 1.0.0 (suite de la 4.7.1). La mise à jour se fonde sur l'empreinte de publication, pas sur ce numéro.
- Alerte aux membres cochée d'office pour une actualité et pour un changement de statut d'avion.
- Inscription et profil : Prénom et Nom séparés, enregistrés « Prénom NOM ». Anciens comptes : prénom reconnu au mieux, corrigeable dans Mes informations.
- Aucun lien vers le site public dans l'application. Confidentialité intégrée, même texte que `confidentialite.html` (test de concordance).

## Base de données
Aucune migration manuelle. L'index `audit_target` est créé à la prochaine connexion d'un responsable.

## Non vérifié
Téléphones réels, réception des e-mails et des notifications, comportement du balayage Retour sur iOS.

## Retour arrière
Rétablir le déploiement précédent dans Cloudflare Pages. Les annulations déjà enregistrées restent valides et s'affichent comme des régularisations.

## Rôles (avant le lancement)

| Rôle affiché | Valeur en base | Droits |
| --- | --- | --- |
| Membre | `member` | Lecture, réactions, réponses, carburant de ses vols |
| Instructeur | `instructor` | + publier pour les membres, documents internes |
| Gestionnaire | `staff` | + site public, modération, flotte, cuve, membres et instructeurs |
| Président | `president` | + gestionnaires, coordonnées et textes, tableau de bord, statistiques, historique, seuil |
| Administrateur adjoint | `admin2` | + diagnostic, suivi des e-mails |
| Administrateur | `admin` | Tous les comptes ; seul à nommer le président, un adjoint ou un administrateur |

Chacun ne modifie et n’attribue que les rôles situés sous le sien. `tests/roles.test.js` vérifie chaque rôle sur chaque action.
Chaque rôle, sauf Membre, a son guide (`server/guides.js`, envoyé par `GET guide` selon le rôle) : Compte → Ton guide. Un message le propose une seule fois par appareil (`guideEdition` dans app.js pour le remontrer à tous) ; la carte « Qui fait quoi » est en haut du guide. Chacun voit son guide et ceux des rôles qu’il gère ; la carte suit la hiérarchie.
Avant la fusion : les comptes déjà « Personnel du club » deviennent Gestionnaire, et « Membre du bureau » devient Administrateur adjoint. Les vérifier dans Membres.

## Version ordinateur et demandes du site

- Dès 1000 px : menu latéral (`side()`), colonnes, tableaux, réglages en deux volets. Styles à la fin de `app.css`, sous `.desk`. En dessous de 1000 px, rien ne change.
- Le formulaire de contact envoie en parallèle l’e-mail (FormSubmit) et `POST public/request`. Un seul des deux suffit pour confirmer au visiteur.
- Table `club_requests`, créée à la première demande, effacée après 12 mois. Limites : 6 par heure et par connexion, 150 par jour au total, champ piège contre les robots.
- Lecture, traitement et suppression : gestionnaires, président, adjoint et administrateur. Chaque action est inscrite dans l’historique, sans données personnelles.
