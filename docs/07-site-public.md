# Site public APAM — V4

La refonte conserve le blason, les photographies et les polices du dépôt historique (Swiss911 Extra Compressed et Helvetica Neue Black Extended). Direction : typographie condensée, photographie de la flotte, bleu APAM, fond ivoire et sections éditoriales. Les photographies proviennent du club. Seule la page d’accueil superpose le menu à la photographie. L’affichage du canal radio utilise une rotation CSS sans chiffres intermédiaires. Aucun flux social embarqué.

Voir aussi [l’audit du 22 décembre 2026](08-audit-public.md) et [les vérifications de la version suivante](09-verification-publication.md).

## Navigation / contenu

| Fichier | Contenu et points d'entrée |
| --- | --- |
| index.html | Hero, trois appareils, association, école, trois dernières publications publiques, contact |
| activite.html | Actualités publiques, histoire, bureau, réseaux sociaux (liens simples) |
| devenir-pilote.html | Parcours de formation, PPL/LAPL, vol découverte, FAQ |
| tarifs.html | Trois appareils et accès OpenFlyers, demande de tarifs à jour |
| contact.html | Téléphone / e-mail / itinéraire, formulaire et FAQ, présélection par objet |
| mentions-legales.html / confidentialite.html / cgu.html / cookies.html | Présentation harmonisée, textes révisés avec avertissement de préproduction |
| install.html | Guide par appareil, installation native quand elle est proposée, accès au compte et à l’aide |
| 404.html | Page de récupération avec liens absolus vers l’accueil et le guide |
| mon-compte.html | Application membre indépendante, manifest et mise à jour existants |
| admin.html / presidence.html / connexion-membres-password.html | Redirections historiques vers le compte et son écran de gestion |

Les pages sont autonomes, sans framework ; CSS commune `assets/public-v4.css` ; JS commun `assets/public-v4.js`. Chaque page dispose d'un titre, d'une description, d'un menu mobile accessible, d'un lien d'évitement et de liens directs. Images locales, chargement différé hors hero, animations discrètes désactivables. Les URLs historiques sont conservées.

## Données et services

- Les actualités publiques utilisent exclusivement `GET /api/v4/public/posts` et `GET /api/v4/public/photo/:id`. La sélection des publications est faite côté serveur : aucune actualité privée n'est lisible depuis le site public. Le texte distant est inséré via textContent, et les identifiants de photo sont encodés. Pas d'actualité inventée ; en cas d'erreur, message et bouton de nouvelle tentative.
- Le contact réutilise le prestataire déjà présent FormSubmit et l'adresse historique du formulaire apam61@orange.fr. Les champs optionnels sont réduits, le formulaire reste soumis à validation, les réponses non confirmées sont traitées comme échecs. La transmission réelle exige la validation du compte destinataire et un test de bout en bout convenu avec le bureau. Aucun message de test n'a été envoyé.
- Pas de prix ni de disponibilité aéronautique inventée, pas de météo ou d'information go/no-go ; demander la grille en cours au bureau. Le site n'est pas une source aéronautique opérationnelle.
- Aucun script de mesure d'audience, widget Facebook ni carte externe embarquée n'est chargé par les nouvelles pages. Les liens externes restent disponibles. Les fichiers historiques sont laissés dans le dépôt pour retour arrière ; ne plus lancer l'ancien script adapter-site.py sur le site refondu.

## Préproduction et validation

Déployer uniquement v4-development / apam-v4-preview.pages.dev. La branche principale n'est pas modifiée. `npm run build:checked` exécute les tests d'API, d'interface, de déploiement et de site, puis génère dist/. `tests/public-site.test.js` couvre les routes, ancres, ressources, flux/erreurs et le traitement des contenus publics.

Avant production : confirmer le bureau, les coordonnées (plusieurs adresses figurent historiquement dans le dépôt), la flotte et les tarifs ; vérifier le formulaire avec le bureau ; actualiser/formaliser les mentions légales et la confidentialité concernant Cloudflare, Firebase, D1 et FormSubmit ; tester sur les appareils réels. Les textes historiques ne constituent pas une validation juridique de la nouvelle architecture. Conserver le design de l'app indépendant (version de release distincte).

## Défilement et animations

L’accueil utilise la photo locale du Cessna et une ancre vers la flotte. La navigation au clavier, le défilement tactile et la molette restent natifs. Les titres et boutons entrent en léger décalage. Les blocs sous la ligne de flottaison apparaissent une seule fois grâce à IntersectionObserver. Sur les navigateurs compatibles, les photos d’archives se déplacent légèrement au rythme du défilement.

Le contenu reste lisible sans JavaScript. Le réglage de réduction des animations coupe les effets et le défilement animé. Pour vérifier, suivre la flèche de l’accueil, ouvrir un avion, revenir en arrière, puis recommencer avec la réduction des animations activée. Aucun moteur 3D ni script externe n’est requis.

La compilation génère dans `dist/assets` une copie des styles et du script publics dont le nom dépend du contenu. Les pages publiques utilisent ces noms pour éviter de réemployer les anciens styles après une mise à jour. Le mécanisme de mise à jour de l’application reste indépendant.

### Installation et séparation des environnements

Le menu Espace membres propose Connexion et Installer l’application. Le second choix, également présent en pied de page, sur la connexion, l’accueil et le compte web, ouvre `/install.html`. Cloudflare Pages présente aussi cette route sous `/install`. La page partage les fichiers publics versionnés. Le guide manuel est lisible sans JavaScript. Un navigateur compatible peut déclencher `beforeinstallprompt`. Le bouton consomme alors cette invitation une seule fois. Seul l’événement `appinstalled` confirme une installation. Le raccourci autonome ouvre le compte, y compris si le navigateur a mémorisé l’URL du guide.

Sur ordinateur, `assets/images/qr-preview.svg` renvoie à la branche de test sur `https://apam-v4-preview.pages.dev/install`. Les domaines de déploiement individuels de ce projet présentent aussi le code du domaine stable de test. L’adresse historique `https://aeroclubapam.fr/install.html` reste réservée au domaine de production correspondant. Les autres hôtes masquent le code. En cas de changement de domaine, régénérer et décoder le QR, puis mettre à jour la liste des hôtes et les tests. Les deux fichiers sont servis localement.

Les effets de progression, de navigation entre pages et de profondeur dépendent du navigateur. Le mode de réduction des animations désactive les mouvements du site. Vérifier la valeur radio dans la VAC de LFOL après toute modification du SIA.
