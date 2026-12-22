# Système visuel APAM V4

La référence visuelle fournie par le développeur APAM est transposée à la PWA (annexe CSS). Ce document décrit les valeurs et les adaptations, sans modifier le périmètre des fonctionnalités.

## Tokens

Les variables de `assets/apam-v4/app.css` sont l'unique source de vérité. Les surfaces, textes, séparateurs, couleurs sémantiques et ombres gardent les valeurs de référence, en clair et sombre.

| Token | Clair | Sombre |
|---|---|---|
| Fond | #F7F6F2 | #0C0C0E |
| Carte | #FFFFFF | #19191D |
| Surface secondaire | #F2F0EB | #26262B |
| Champ | #F7F6F2 | #101013 |
| Texte | #1B1A18 | #F4F4F2 |
| Texte secondaire | #6E6A61 | #BDBBB4 |
| Accent APAM | #216BC1 | #6EA8F0 |
| Accent profond | #12549C | #A7CBFF |
| Accent doux | #E4EEFB | #182C49 |
| Dégradé de bouton | #2875CF → #1555A8 | #2F72C1 → #205AA9 |

Les deux sources lumineuses ont les dimensions 300 et 260 px et le flou 80 px ; la première utilise un bleu doux à la place du doré, la deuxième garde le vert menthe. Le logo historique APAM (y compris ses couleurs officielles) reste intact.

## Échelle et composants

- Police système (-apple-system, BlinkMacSystemFont, SF Pro, system-ui). Tailles en rem, 16 px de base : titres 32/800/tracking -0,4, sections 17/700/-0,2, carte importante 22/800, chiffre héros 62, secondaire 42, texte de ligne 15–16, corps 13, métadonnées 11–12, eyebrow 11/800/+0,5.
- Pages : 20 px horizontaux, 8 px en haut et 140 px en bas, plus les zones de sécurité. Titres et sections décalés de 2 et 4 px. Écart de section 22 px, cartes 10–12 px.
- Cartes : rayon 22 et petite ombre ; verre 24 et héros 26, flou 20 px/saturation 180 %, liseré intérieur adaptatif. Champs 12, blocs 14–16, alertes 18. Icônes de lignes 44 et tuiles des réglages 28 × 28/rayon 7/symbole 13.
- Navigation : une capsule flottante sans bande opaque, quatre onglets APAM identiques à la V4, petite capsule bleu doux uniquement derrière l'icône active. Position basse respectant `safe-area-inset-bottom` ; pas de recopie de la navigation métier d'une autre application.
- Retour circulaire 44 px ; boutons pressés échelle 0,96 et opacité 0,92 sur 60 ms, retour 320 ms avec courbe ressort. Feedback tactile court si l'API Vibrate est disponible. Respect des préférences de mouvement et transparence réduits.
- Les confirmations utiles sont des capsules de 2,6 s, sans voile global ; les incidents restent visibles plus longtemps. Likes et commentaires ordinaires ne déclenchent aucun message de succès. Les confirmations sensibles restent obligatoires.

## Adaptations et points de validation

- Une PWA ne peut pas utiliser SwiftUI TabView, Dynamic Type, SF Symbols ni les haptiques UIKit. Les icônes originales APAM au trait arrondi, le responsive CSS et les préférences système constituent l'équivalent web. Rayon CSS circulaire si la forme squircle n'est pas supportée ; pas de simulation de Face ID, ni d'animation native de défilement des chiffres.
- Sur écran tactile, les champs éditables utilisent 16 px (évite le zoom automatique de Safari). Les petites tailles, teintes des textes actionnables et cibles tactiles sont adaptées pour la lisibilité ; à 320 px les chiffres des petites cartes sont réduits. Le mode clair est le défaut pour un nouvel utilisateur, les réglages déjà mémorisés sont conservés.
- Les libellés du club, quatre rubriques, données et autorisations ne changent pas ; l'accueil salue la personne par son prénom, et le site public est indépendant (voir 07-site-public.md).
- 38 tests Node réussis lors de la correction de la PWA, dont vérification du balisage, de la palette et des règles de réaction ; compilation réussie. `tests/browser.py` contient les contrôles visuels/géométriques de la navigation, des dimensions et des cinq largeurs. Chromium absent du workspace, donc ces parcours ne sont pas exécutés ici ; contrôler l'app installée sur iOS avant production.

### Zone supérieure en PWA
La toile et la couleur de thème restent synchronisées. Les halos sont fondus progressivement sous la zone système via un masque dégradé compatible WebKit, sans bande blanche fixe ni changement de hauteur au défilement. La barre inférieure reste inchangée. Vérifier sur un iPhone réel (Safari et installation PWA), en clair et sombre.
