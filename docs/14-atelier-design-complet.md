# APAM — atelier design et recette multi-référentiels

Date : 27 décembre 2026. Branche v4-development exclusivement.

## Référentiels officiels et mode d'intégration
- **Unslop** : compétence textuelle existante dans .agents/skills/unslop (voir 13-revue-unslop.md).
- **Hallmark** : instructions et références textuelles de la compétence MIT (Together AI) dans .agents/skills/hallmark ; [source figée](https://github.com/Nutlope/hallmark/tree/04977e15f3dfd6ee4b74c887dac3eb52665d6c92/skills/hallmark). Mode audit/retouches, pas de thème générique. Catalogue de thèmes, photos, scripts de lint et capture facultatifs non importés.
- **21st** : compétence principale find/show/check et métadonnées Codex (Apache 2.0) dans .agents/skills/21st ; [source figée](https://github.com/21st-dev/skill/tree/f52b22843b9554c2629f29b1effee5f635ebe8db/skills/21st). Les fonctions CLI/MCP ne sont pas connectées : ne pas prétendre que find/check a été exécuté. Pas de publication de composants, vidéo, synchronisation de thème ou envoi de code vers 21st.
- **Astryx** : guide officiel MIT de Meta dans docs/vendor/astryx ; [source figée](https://github.com/meta/astryx/tree/5303f046a3ccde649cd0e659334d3342df5c0f8a/plugins/astryx/skills/astryx). Astryx Core requiert React 19 et StyleX ; APAM est en HTML/CSS/JavaScript natif. Garder la pile APAM, adopter des tokens cohérents et les principes de composants, états, thèmes et accessibilité. Ne pas exécuter init ou ajouter la bibliothèque sans décision technique séparée.
- **Hairline UI** : [skills officiels](https://hairlineui.com/skills) (MIT). Adaptation APAM dans .agents/skills/apam-hairline/SKILL.md ; guide de revue mobile, dark mode, scroll, boutons, performance, IA et réseau lent. Les fichiers et vérificateurs tiers ne sont pas installés ni exécutés. Le nom Hairline désigne aussi [les figures isométriques de Lucas Marques](https://github.com/lucasmarkes/hairline/tree/034f4bf9902c6adcf3cf39d82f85e6010cb4e094/skills) ; leurs instructions et références textuelles MIT sont conservées dans docs/vendor/hairline pour lever l'ambiguïté. Pas d'illustrations animées ajoutées.

Toutes les copies textuelles des sources GitHub sont préservées avec leur licence, et les scripts externes, médias, services distants, extensions ou bibliothèques runtime ne sont pas importés. Il ne s'agit pas d'une installation complète des exécutables externes. Les URL publiques et licences permettent une installation ultérieure ciblée, après revue et validation des prérequis. Aucun secret ni donnée membre n'est envoyé à ces services. Rien de cet atelier n'est distribué dans dist/ (liste fermée).

## Ordre de travail
1. Prendre les besoins du pilote/club, le logo et les photos existantes ; établir l'intention et les invariants métier (Hallmark / Unslop).
2. Rechercher des solutions pertinentes si les interfaces externes sont disponibles et autorisées, adapter au système existant, ne pas copier exactement une interface propriétaire (21st).
3. Vérifier cohérence des tokens, composants, thèmes, états et contrastes (Astryx).
4. Revue mobile, clavier, longs textes, défilement, safe area, ouverture de menus, chargement et erreurs (Hairline UI). Contrôler le mouvement réduit et le mode sombre.
5. Faire une revue finale de sobriété et de caractère APAM (Unslop/Hallmark), tests avant/après, puis npm run build:closed. Contrôler préproduction et demander l'accord de Pierre avant fusion.

## Première passe appliquée
- Application : suppression du halo derrière la connexion et le chargement ; maintien du fond et de la navigation vitrée validés pour les membres. Boutons primaires et envoi de commentaires bleu uni ; contraste textes secondaires renforcé clair/sombre ; rouge d'erreur plus sombre en mode clair ; poids du titre de connexion modéré, entrées sans dépassement, focus et hover des menus mieux ciblés ; animation like sans rebond ; groupe visuellement clippé sans conteneur de défilement parasite.
- Site : désactivation du mouvement d'image lié au défilement sur tactile (garde les entrées courtes et l'identité photographique), focus visible sur menu et actions. Conserver le hero, les polices, les photographies, les coordonnées et fréquences, le style F1 approuvé.
- Aucun changement intentionnel des fonctions, droits, bases, API, authentification, structure de pages, domaine ou contrat PWA. Version de cache régénérée.
- Recette locale : 70 tests automatisés réussis (dont nouveau contrôle du contraste des trois rôles de texte secondaires sur les surfaces clair/sombre), assemblage et audit de 374 références, redirection et hors-ligne vérifiés. Pas de Chromium local opérationnel, pas de mesure 3G/CPU ou de parcours authentifié sur un iPhone réel ; l'audit visuel complet n'est pas un résultat certifié. Aucun linter Hallmark/Hairline ni CLI Astryx/21st exécuté.
