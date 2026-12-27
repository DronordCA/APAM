# APAM — atelier de design en préproduction

## Périmètre
Première itération à tester sur APAM Test avant toute publication. Les fonctions
métier, routes, permissions, données, bases et authentification ne changent pas.
Pas de dépendance externe, ni nouvelle police ou image téléchargée.

## Références et méthode
- Astryx : composants, cohérence entre états, contrastes et tailles tactiles.
- Hallmark : direction éditoriale propre au club et suppression de l'aspect générique.
- Hairline : traits fins, cadre technique discret autour des vraies photos de flotte.
- 21st : micro-interactions et hiérarchie des composants, sans copier une application.
- Unslop : revue des espacements, tailles de texte, alignements, états et animations.

Sources d'inspiration (pas de code tiers installé) : https://astryx.atmeta.com/ ;
https://github.com/Nutlope/hallmark ; https://21st.dev/ ; principes Hairline et Unslop.

## Changements
Site : héro photographique et typographie historique conservés, signature terrain
plus structurée, cartes de la flotte espacées avec cadres fins, boutons et liens
cohérents, mise en page des formations et du guide d'installation affinée.
Application : action Réserver un avion plus lisible, cartes neutres Cuve/Flotte,
taille des textes secondaires revue, champs avec état focus visible, inscription
plus claire, menu flottant conservé et finition des matériaux, retour tactile léger.
Les médiations de mouvement et transparence réduits restent en place.

## Recette
Valider la lisibilité sur téléphone (320 à 430 px), tablette et bureau ; mode sombre,
zoom PWA, clavier, navigation, saisie, retour, publication et membres. Utiliser
uniquement des comptes de test. Aucun essai avec des données de production.
