# Site public APAM — V4

La refonte conserve le blason, les photographies et les polices du dépôt historique (Swiss911 Extra Compressed et Helvetica Neue Black Extended). Direction : typographie condensée, photographie de la flotte, bleu APAM, fond ivoire et sections éditoriales. Aucun visuel d'avion généré ni flux social embarqué.

## Navigation / contenu

| Fichier | Contenu et points d'entrée |
| --- | --- |
| index.html | Hero, trois appareils, association, école, trois dernières publications publiques, contact |
| activite.html | Actualités publiques, histoire, bureau, réseaux sociaux (liens simples) |
| devenir-pilote.html | Parcours de formation, PPL/LAPL, vol découverte, FAQ |
| tarifs.html | Trois appareils et accès OpenFlyers, demande de tarifs à jour |
| contact.html | Téléphone / e-mail / itinéraire, formulaire et FAQ, présélection par objet |
| mentions-legales.html / confidentialite.html / cgu.html / cookies.html | Présentation harmonisée, textes historiques conservés avec avertissement de préproduction ; détails techniques de cookies actualisés pour la V4 |
| install.html / mon-compte.html | Entrées existantes vers installation et PWA, indépendantes de la refonte publique |

Les pages sont autonomes, sans framework ; CSS commune `assets/public-v4.css` ; JS commun `assets/public-v4.js`. Chaque page dispose d'un titre, d'une description, d'un menu mobile accessible, d'un lien d'évitement et de liens directs. Images locales, chargement différé hors hero, animations discrètes désactivables. Les URLs historiques sont conservées.

## Données et services

- Les actualités publiques utilisent exclusivement `GET /api/v4/public/posts` et `GET /api/v4/public/photo/:id`. La sélection des publications est faite côté serveur : aucune actualité privée n'est lisible depuis le site public. Le texte distant est inséré via textContent, et les identifiants de photo sont encodés. Pas d'actualité inventée ; en cas d'erreur, message et bouton de nouvelle tentative.
- Le contact réutilise le prestataire déjà présent FormSubmit et l'adresse historique du formulaire apam61@orange.fr. Les champs optionnels sont réduits, le formulaire reste soumis à validation, les réponses non confirmées sont traitées comme échecs. La transmission réelle exige la validation du compte destinataire et un test de bout en bout convenu avec le bureau. Aucun message de test n'a été envoyé.
- Pas de prix ni de disponibilité aéronautique inventée, pas de météo ou d'information go/no-go ; demander la grille en cours au bureau. Le site n'est pas une source aéronautique opérationnelle.
- Aucun script de mesure d'audience, widget Facebook ni carte externe embarquée n'est chargé par les nouvelles pages. Les liens externes restent disponibles. Les fichiers historiques sont laissés dans le dépôt pour retour arrière ; ne plus lancer l'ancien script adapter-site.py sur le site refondu.

## Préproduction et validation

Déployer uniquement v4-development / apam-v4-preview.pages.dev. La branche principale n'est pas modifiée. `npm run build:checked` exécute les tests d'API, d'interface, de déploiement et de site, puis génère dist/. `tests/public-site.test.js` couvre les routes, ancres, ressources, flux/erreurs et le traitement des contenus publics.

Avant production : confirmer le bureau, les coordonnées (plusieurs adresses figurent historiquement dans le dépôt), la flotte et les tarifs ; vérifier le formulaire avec le bureau ; actualiser/formaliser les mentions légales et la confidentialité concernant Cloudflare, Firebase, D1 et FormSubmit ; tester sur les appareils réels. Les textes historiques ne constituent pas une validation juridique de la nouvelle architecture. Conserver le design de l'app indépendant (version de release distincte).

## Accueil interactif — En vol

La bannière associe un ciel d’illustration généré pour le site et trois maillages conçus à partir des profils, livrées et immatriculations des visuels APAM. Il s’agit de représentations simplifiées à usage graphique. L’affichage initial en WebP du Cessna provient du même modèle que le rendu interactif.

- `assets/flight/airframes.js` définit la flotte et construit les surfaces en mémoire. Les profils de la section flotte restent les fichiers historiques du club.
- `assets/flight/render.js` gère projection, lumière, profondeur et rendu WebGL. Un moteur logiciel sur canvas prend le relais si WebGL est absent. Si les deux sont indisponibles, l’illustration et les pages HTML restent utilisables.
- `assets/flight/flight.js` pilote la rotation, le suivi du pointeur, le défilement, la mise en pause et le changement de modèle. Glisser horizontalement pour tourner, ou utiliser les flèches clavier lorsque le bouton 360° a le focus. Le bouton Début réinitialise l’angle. Les mouvements automatiques sont suspendus hors champ et lorsque la page est masquée. La préférence système de réduction des animations est respectée.
- Aucun module tiers, stockage local supplémentaire ou appel à l’API privée. Les pages restent indépendantes du cache PWA.
- `tests/flight.test.js` vérifie les rotations sur 36 angles par modèle, le rendu logiciel, la profondeur, les ressources et les accès sans animation. Tester en préproduction la navigation tactile, les changements de modèle, la pause, le défilement et les liens. La scène est illustrative et ne simule pas les caractéristiques de vol.
