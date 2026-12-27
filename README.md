# APAM · site et application
Site et espace membres : [aeroclubapam.fr](https://aeroclubapam.fr/).
Préproduction : [APAM Test](https://apam-v4-preview.pages.dev/). **Données fictives uniquement.**

| Branche | Usage |
| --- | --- |
| `v4-production` | Version officielle, déployée sur Cloudflare Pages |
| `v4-development` | Version pré-test, isolée de la production |
| `main` | Ancien hébergement GitHub Pages, conservé pour historique ; ne pas fusionner la V4 vers main |
| `archive/*`, `codex/*`, `revert-*` | Travaux historiques, hors cycle de publication V4 |

## Travailler et publier
1. Modifier exclusivement `v4-development`. Node 24 + Python 3 : `npm test`, `npm run build:closed`.
2. Vérifier le site et la PWA APAM Test, les droits et les données fictives. Contrôler `/verification.json` et `/api/v4/health`.
3. Une fois la recette approuvée, ouvrir une pull request **v4-development → v4-production**. Vérifier le diff, les tests et le commit. Fusionner seulement après accord de l'admin.
4. Cloudflare compile la production avec sa propre configuration Firebase/D1. Vérifier le commit sur `/verification.json`, le health, la connexion et Compte → Mise à jour.
5. Resynchroniser la branche de test par avance rapide/merge depuis la production uniquement si nécessaire. Ne pas copier de données ni de secrets entre environnements.

## Références
- [Atelier design multi-référentiels](docs/14-atelier-design-complet.md) : Astryx, Hallmark, Hairline UI, 21st et Unslop.
- [Revue Unslop et qualité visuelle](docs/13-revue-unslop.md) : étape de revue des changements visuels avant promotion.
- [Procédure de livraison et séparation des environnements](docs/11-cycle-de-livraison.md) : référence actuelle.
- [Architecture](docs/01-architecture.md), [accès](docs/03-acces-et-exploitation.md), [mise en production et compatibilité PWA](docs/10-application-publique.md).
- `assets/apam-v4/` : application ; `assets/public-v4.*` : site ; `functions/` : API ; `db/` : schéma ; `scripts/` : build ; `tests/` : tests ; `docs/` : documentation technique.
- Les anciennes étapes de migration des docs sont des archives, pas des instructions à rejouer sur la base réelle.
- Ne jamais publier le dépôt brut, une clé privée, un fichier de membres ou un export de base. Le build utilise une liste de fichiers autorisés.

Le domaine est enregistré chez OVHcloud ; DNS et hébergement Cloudflare ; authentification Firebase, données D1 ; réservations OpenFlyers. Aucun mot de passe ou donnée membre dans Git.
