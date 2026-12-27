# Règles de travail APAM V4

- Modifier `v4-development` uniquement, sauf demande explicite de promotion de Pierre. Utiliser des données et comptes fictifs ; ne jamais copier les données ou secrets de production.
- Pour toute tâche de conception ou de revue visuelle, utiliser la compétence officielle locale [Unslop](.agents/skills/unslop/SKILL.md) et suivre [la procédure APAM](docs/13-revue-unslop.md). La direction graphique approuvée par Pierre, le logo, les préférences d'ergonomie, l'accessibilité et les fonctionnalités priment sur les suggestions génériques.
- Les scripts facultatifs et exemples visuels amont ne sont pas inclus : ne pas les télécharger ou lancer automatiquement. Ne pas envoyer de données membre à un outil externe.
- Avant toute promotion, suivre [le cycle de livraison](docs/11-cycle-de-livraison.md) et documenter la revue des écrans modifiés. Une revue non réalisée ou partielle doit être signalée, pas déclarée réussie.

## Revue multi-référentiels
- Consulter [l'atelier design](docs/14-atelier-design-complet.md), la compétence Unslop, Hallmark, 21st, le guide Astryx et la revue Hairline UI adaptée ; appliquer leur démarche au design APAM existant. Les directives de projet priment : pas de migration React, pas de thème générique, pas de scripts tiers, de service distant ou de frais sans demande spécifique. Ne pas affirmer qu'un CLI ou un vérificateur est disponible lorsqu'il ne l'est pas. Documenter la recette réellement exécutée et ses limites. Les sources vendoriées servent à la revue et ne sont pas livrées à la PWA.

- Pour une évolution du site public impliquant des animations, consulter aussi [MotionSites Web Builder](.agents/skills/motionsites-web-builder/SKILL.md) et, si nécessaire, [Cinematic Scroll Websites](.agents/skills/cinematic-scroll-websites/SKILL.md) ou [Walk-in](.agents/skills/walk-in/SKILL.md). Appliquer uniquement les principes utiles, dans le design APAM et dans sa pile native. Aucun média tierce partie, téléchargement de scripts, connexion MCP, abonnement ou modification de production implicites. Références et exemples non inclus : consulter l'amont seulement si nécessaire, respecter la licence.
