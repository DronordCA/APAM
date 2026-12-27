---
name: apam-hairline
description: Revue de stabilité et ergonomie web APAM inspirée des compétences officielles Hairline UI ; utiliser sur APAM Test.
---

# Revue Hairline UI adaptée à APAM

Source : https://hairlineui.com/skills (Hairline UI, instructions MIT). Adaptation locale, pas une copie du vérificateur officiel.

- Mobile : comparer 320, 375, 390 et 430 px. Rechercher le véritable élément qui déborde et le corriger ; cibles tactiles de 44 px quand possible ; champs 16 px ; tester la zone système et le clavier. Ne pas masquer un débordement global. Préserver le zoom Safari et l'agrandissement système ; le verrou PWA autonome est une décision explicite de Pierre.
- Sombre : vérifier couleurs sémantiques sur surface, focus, sélecteurs natifs et premier affichage.
- Scroll : distinguer découpage visuel et vrai conteneur défilant, éviter les mouvements de mise en page et les menus masqués.
- Boutons : états actifs, focus, chargement, absence de double validation, retour discret mais visible en échec.
- Performance : vérifier mouvement réduit, animations hors écran, vitesse sous CPU ralenti et réseau lent ; ne pas déclarer ces essais réalisés si navigateur et profils ne sont pas disponibles.
- Anti-clichés : repérer halos, gradients gratuits, statistiques inventées, répétitions, symboles superflus. Préserver l'identité du club.
- Sources complémentaires : https://hairlineui.com/skills/fix-mobile ; https://hairlineui.com/skills/fix-dark-leaks ; https://hairlineui.com/skills/fix-scroll ; https://hairlineui.com/skills/fix-buttons ; https://hairlineui.com/skills/fix-ai-tells ; https://hairlineui.com/skills/fix-ui-lag ; https://hairlineui.com/skills/fix-3g ; https://hairlineui.com/skills/kill-framer-motion.
- Ne pas télécharger/exécuter de scripts tiers automatiquement ni utiliser de comptes ou données de production ; lister les vérifications effectuées et celles restant à réaliser.
