# Architecture et spécification fonctionnelle

## Vue d'ensemble

```
PWA /mon-compte.html  ── HTTPS même origine ──► /api/v4/* (Pages Functions)
Site public V4 ───────── GET public/posts ───►          │
                                                         ├── D1 (données + sessions + audit)
                                                         └── Firebase Auth REST (identité uniquement)
OpenFlyers ◄── lien direct (aucune donnée de réservation copiée)
```

Le navigateur ne possède ni clé d'administration, ni PIN, ni accès direct à la base. Les appels API sont JSON, avec cookie de session opaque `HttpOnly; Secure; SameSite=Strict`, durée maximale 30 jours. Seul le hash du cookie est conservé dans D1. Le serveur vérifie le rôle et l'état du membre à chaque requête. Les mutations exigent une origine identique. Limitation de débit par compte et, pour l'authentification, par IP hachée et adresse hachée. Firebase REST gère la vérification de l'e-mail et la réinitialisation. L'inscription crée un membre en attente, jamais actif par défaut. Le changement de droits révoque les sessions. Le reset Firebase ne révoque pas automatiquement les sessions D1 déjà ouvertes : prévoir suspension/révocation par l'admin en cas de compromission ; amélioration avant généralisation.

## Pages et parcours

| Page | Données / comportement |
|---|---|
| Connexion | login/register/reset/resend, e-mail vérifié, activation bureau |
| Accueil | lien OpenFlyers direct, stock théorique, flotte, événement prochain, 2 dernières publications distinctes |
| Carburant | stock, déclaration avion/quantité, confirmation, derniers mouvements ; exceptions dans administration |
| Flotte | immatriculation, modèle, statut déclaré, motif, date ; jamais un certificat de navigabilité |
| Actualités | fil chronologique, texte, photo facultative, événement facultatif, likes et commentaires, modération |
| Club | OpenFlyers, carburant, flotte, contacts, liens officiels, documents si habilité |
| Compte | profil, thème, sécurité, mise à jour, aide, administration conditionnelle, déconnexion |
| Administration | actions courantes, membres, publications, carburant, flotte, documents, paramètres, audit |
| Site public | hero photographique et typographies historiques, navigation responsive, actualités publiques ; pas de météo go/no-go |

Le design utilise la police système, une grille d'espacements, des cibles tactiles, un contraste contrôlé, une barre flottante avec backdrop-filter et repli opaque. Pas de bibliothèque d'animation. Le Liquid Glass est une approximation CSS, pas le composant Apple natif. Les dates affichées utilisent Europe/Paris ; le champ datetime-local de création est interprété en Europe/Paris, même si l’appareil est à l’étranger ; les heures ambiguës ou inexistantes sont refusées. Les écrans de saisie ne doivent pas être rafraîchis pendant l'édition.

## Matrice des droits

| Action | Membre | Instructeur / personnel | Admin 2 / président | Admin technique |
|---|---|---|---|---|
| Lire fil et données club | Oui | Oui | Oui | Oui |
| Déclarer avitaillement | Oui | Oui | Oui | Oui |
| Acheter exceptionnellement / enregistrer livraison / régulariser | Non | Non | Oui | Oui |
| Lire / déposer PDF internes | Non | Oui | Oui | Oui |
| Masquer documents | Non | Non | Oui | Oui |
| Like / commenter / masquer son commentaire | Oui | Oui | Oui | Oui |
| Créer une publication | Non | Non | Oui | Oui |
| Modifier / supprimer une publication | Auteur uniquement | Auteur uniquement | Toutes | Toutes |
| Modifier flotte | Non | Non | Oui | Oui |
| Activer / suspendre membres et attribuer rôle simple | Non | Non | Oui | Oui |
| Attribuer / modifier rôle administratif | Non | Non | Non | Oui |
| Modifier ses propres droits | Non | Non | Non | Non |

Les droits ne sont pas seulement masqués dans l'interface. Les contrôles sont dans l'API. L'admin technique peut attribuer des rôles administratifs à d'autres comptes ; le dernier admin actif est protégé par un trigger. Les rôles initiaux sont une décision de conception à faire approuver par le bureau. Pas de rôle mécanicien séparé dans cette version ; possibilité de l'ajouter si besoin réel.

## Modèle de données

`members(uid,email,name,role,state)` ; `sessions(hash,uid,expires)` ; `rate_limits(key,bucket,count)` ; `aircraft(reg,model,status,note,updated_at,updated_by)` ; `tank(id,stock_ml,updated_at)` ; `fuel(id,kind,reg,delta_ml,buyer,price_cents,payment,note,actor,created_at)` ; `posts`, `likes`, `comments`, `documents`, `audit`, `settings`. Les clés de relations sont dans `db/001.sql`. Les litres sont stockés en millilitres entiers et les montants en centimes. Une insertion carburant met à jour le stock dans le même statement transactionnel via trigger ; le registre n'est pas supprimable ni modifiable, sauf passage d'un achat de pending à settled. Un UUID est associé à chaque mouvement. Une répétition identique par le même auteur renvoie succès sans nouvelle déduction ; une répétition différente est rejetée. Le stock initial est NULL et la flotte unknown : aucune valeur fictive en production. Le stock est théorique, non une jauge physique. Les corrections sont des écritures signées et motivées.

L'achat exceptionnel est enregistré par un responsable : acheteur, immatriculation, quantité, montant total, règlement en attente/confirmé. Aucun paiement bancaire intégré. Les champs financiers et acheteur sont réservés aux managers. Le bureau doit confirmer ce circuit et la politique d'exception avant déploiement. Historique UI limité aux 100 derniers mouvements, export CSV de ces mouvements seulement ; export exhaustif via sauvegarde D1. Pagination à ajouter si l'usage le justifie.

Les photos sont limitées à 500 Ko et les PDF à 950 Ko ; stockage base64 dans D1 pour éviter une dépendance stockage supplémentaire. Contrôle du type et signature minimale ; PDF servis en téléchargement, sans rendu HTML. Ce n'est pas une analyse antivirus. Les documents ne sont accessibles qu'avec session et rôle habilité ; aucun lien Drive public. Confirmer quotas et tailles D1 sur compte réel. Les images publiques ne sont exposées que pour les publications publiques non masquées.

## Contrat API

Préfixe `/api/v4/`. GET `health`, `public/posts`, `public/photo/:id` publics. Les brouillons de tarifs et de contact sont uniquement accessibles dans `admin`. GET `me` (même pending), `data`, `comments?post=UUID`, `photo/:id` membres actifs ; GET `document/:id` réservé ; GET `admin` managers. POST `login`, `register`, `reset`, `resend`, `logout`; POST authentifiés `profile`, `fuel`, `fuel/settle`, `fleet`, `like`, `comment`, `comment/hide`, `post`, `post/hide`, `document`, `document/hide`, `member`, `settings`. Les champs et validations exacts sont dans le fichier API. Réponses JSON `{ok:true}` ou `{error:...}` ; codes 400, 401, 403, 404, 409, 429, 503. Aucune réponse privée mise en cache. Pas d'API legacy utilisée par V4.

## Dégradation contrôlée

Pas d'écriture hors ligne. Si la réponse n'arrive pas, aucune confirmation de succès ; vérifier le registre, réessayer avec le même UUID. Le navigateur garde un identifiant et une empreinte de mouvement incertain dans sessionStorage si WebCrypto disponible ; pas de données d'acheteur stockées. Une saisie différente est bloquée jusqu'à résolution. Après fermeture de l'onglet, la garantie d'idempotence dépend de l'UUID conservé : vérifier le registre avant toute ressaisie. Les données en mémoire sont signalées obsolètes en cas de panne. Pas de persistance locale des données membres. Pas de push dans la première version. Les publications ne sont pas en temps réel : actualisation à l'ouverture/retour au premier plan et après mutation.

### Révision de l’ergonomie

Accueil sans bandeau, logo historique `/icon-180x180.png` sur connexion et gestion. Les responsables accèdent à la publication depuis Actualités ou Compte > Gérer le club. Le même formulaire est partagé, privé par défaut ; une confirmation est nécessaire avant publication publique. La navigation est masquée pendant la rédaction, l’abandon d’un texte est confirmé et l’actualisation automatique est suspendue pendant la composition. Les identifiants de publication sont stables sur le même formulaire et le serveur vérifie l’idempotence (contenu et auteur identiques). Les photos JPEG/PNG/WebP de plus de 500 Ko sont réduites localement ; pas de support HEIC garanti. Administration mobile par actions, bureau avec menu latéral ; `/admin.html` redirige vers la même session. Pas de téléphone supplémentaire tant qu’un besoin métier distinct d’OpenFlyers n’est pas établi.

### Publication : modification et suppression

Le menu ⋯ apparaît uniquement pour les responsables (admin, admin2, président) ou pour l’auteur, identifié par son UID en base. Les autres membres ne peuvent que réagir/commenter. Les endpoints POST `post/update` et `post/hide` réévaluent les droits côté serveur, sans utiliser le rôle ni l’identité transmis par le client. Le serveur renvoie un indicateur `is_author` personnel uniquement dans `/data`. Une modification préserve l’auteur, la date, les réactions et commentaires ; la photo est conservée sauf remplacement/suppression explicite. Un ancien responsable devenu membre peut modifier ou supprimer ses publications, mais pas rendre publique une publication jusque-là privée. Les suppressions sont logiques : retrait du fil, des actualités et des images publiques ; conservation interne pour audit et politique de rétention. Les deux opérations sont journalisées. Aucun changement de schéma D1 nécessaire.
