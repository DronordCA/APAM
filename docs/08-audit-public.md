# Audit du site APAM · 22 décembre 2026

> Archive de la version précédente. Voir [le contrôle actualisé](09-verification-publication.md) pour les corrections et les points en attente.

Périmètre de la branche `v4-development` sur [Cloudflare Pages](https://apam-v4-preview.pages.dev/). La V4 reste en préproduction. Cet audit porte sur le site public et les entrées de l’application. Il ne constitue ni une revue juridique ni un test complet de l’espace authentifié.

## Revue des pages

| Page | Observation et action |
| --- | --- |
| [Accueil](https://apam-v4-preview.pages.dev/) | Photo du Cessna conservée. Le titre apparaît en deux temps. Une courte trajectoire se dessine dans le ciel. Les avions entrent au défilement. |
| [Club](https://apam-v4-preview.pages.dev/activite) | Le lien des actualités arrive au début de la rubrique. Apparition des archives et du bureau. La liste des responsables reste à confirmer. |
| [Formation](https://apam-v4-preview.pages.dev/devenir-pilote) | Les quatre étapes se dévoilent successivement. Le dernier bouton qui ramenait au même écran conduit désormais aux avions. |
| [Flotte et tarifs](https://apam-v4-preview.pages.dev/tarifs) | Accès direct à la rubrique des tarifs, fiches adaptées aux tablettes, liens de réservation conservés. Aucun tarif ajouté sans grille validée. |
| [Contact](https://apam-v4-preview.pages.dev/contact) | Raccourcis vers le formulaire et les itinéraires. Contrôle des sujets proposés, des libellés et de la présélection « Vol découverte ». Aucun envoi réel. |
| [Installer l’application](https://apam-v4-preview.pages.dev/install) | Ancienne page isolée remplacée. Polices locales, navigation commune, aperçu illustratif sans données privées, guide manuel et installation native selon le navigateur. Les QR de test et historique ont été décodés séparément. |
| [Mentions légales](https://apam-v4-preview.pages.dev/mentions-legales) | Correction des mentions techniques relatives à l’hébergement de test et aux polices. Suppression de l’attribution contradictoire de la direction de publication en attendant confirmation. |
| [Confidentialité](https://apam-v4-preview.pages.dev/confidentialite) | Séparation des traitements de la V4 et de la gestion associative historique. Le tableau peut défiler indépendamment sur mobile. |
| [CGU](https://apam-v4-preview.pages.dev/cgu) | Ajout du sommaire, repères de lecture et correction du nom OpenFlyers. Les règles du club restent à valider. |
| [Cookies](https://apam-v4-preview.pages.dev/cookies) | Navigation directe entre les rubriques et repère de progression sur les navigateurs compatibles. |
| [Page introuvable](https://apam-v4-preview.pages.dev/404) | Page dédiée pour les anciens liens avec retour vers l’accueil ou le guide. Vérifier tout ancien lien diffusé avant bascule. |
| Compte, connexion, administration et présidence | Contrôle des cibles des redirections, du manifeste et de la version. Aucun changement de l’application, de ses rôles ou de ses données. |
| Ancienne boutique | Fichier historique dans GitHub, exclu des pages distribuées. Aucun lien interne ne le propose. |

## Points à confirmer avant production

1. Le bureau doit confirmer la direction de publication. La page du club indique Frédéric Regnier à la présidence et les anciennes mentions indiquaient Pierre Gandelin. Confirmer aussi la composition du bureau et l’équipe pédagogique.
2. Le formulaire et le pied de page utilisent `apam61@orange.fr`. Les documents historiques utilisent `aeroclubapam@gmail.com`. Confirmer qui reçoit les demandes générales et celles liées aux données personnelles. Tester la réception de FormSubmit avec le destinataire.
3. Faire valider les textes, les prestataires, les coordonnées, les traitements et les délais de conservation avant de lever les avertissements de préproduction. Vérifier les conditions de paiement, les remboursements et les tarifs actuels.
4. Installer sur un iPhone et un Android physiques, lancer depuis l’icône, tester la connexion avec un compte fictif et vérifier **Compte → Mise à jour**. L’installation de test et celle du domaine historique sont distinctes. Éviter les données réelles dans l’environnement de test.

## Contrôles reproductibles

- Exécuter `npm run build:checked` avec Node 24. Les 49 tests passent, dont les vérifications de toutes les pages publiques, liens locaux et ancres, de la sélection d’appareil et du cycle d’installation simulé. Les 11 pages publiques produites référencent les bons fichiers CSS et JavaScript versionnés. La version membre reste `766da14dc24a7f71`.
- Lancer `npm run preview` à la racine du dépôt de travail, puis ouvrir [la grille locale](http://localhost:8765/tests/public-layout.html). Utiliser **Vérifier les largeurs**. Les dimensions testées sont 320, 360, 390, 510, 540, 768, 821, 1 024, 1 366 et 1 650 pixels CSS. La grille est exclue du site distribué. Le serveur statique local ne fournit ni le flux d’actualités ni les fonctions Cloudflare.
- Le contrôle sous Chrome en préproduction a couvert les 11 pages et 10 largeurs, soit 110 combinaisons. Après correction, aucun débordement de page ou de titre détecté. Le contrôle mesure les largeurs et les limites visibles des principaux éléments. Il ne teste pas tous les niveaux de zoom ou toutes les tailles de texte système.
- Les vérifications visuelles et interactions ciblées ont porté sur l’apparition du titre et de la trajectoire, le guide mobile et ordinateur, le menu au clavier, les rubriques iPhone et Android, le sommaire et le sujet du formulaire. Les invitations d’installation ont été testées par simulation. Le contrôle ne couvre pas l’installation réelle, tous les navigateurs, les liens externes de bout en bout ou la réception des courriels.
