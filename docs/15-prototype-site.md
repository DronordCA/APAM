# Prototype éditorial APAM — ciel, flotte, club

27 décembre 2026. Prototype distinct du site officiel, accessible uniquement dans le build de préproduction `/prototype-apam/`. Aucun changement de page d'accueil existante, du shell PWA, des bases, de l'authentification ou de la production. Le prototype utilise les images et la typographie existantes du club ; les CTA pointent vers les pages APAM Test. Il n'est pas indexable et ne transmet aucune donnée.

## Intention et choix
- Un hero cinématographique photographique, une phrase et deux actions. La navigation fusionne avec l'image ; coordonnées et indicatif en pied de hero.
- Composition éditoriale, palette marine/bleu/papier, graisse condensée APAM. Une seule interaction importante : sélectionner un avion, avec photos détourées et immatriculations du club ; visite possible sans JavaScript.
- Le club et son histoire apparaissent à travers une archive existante. La fréquence radio est un élément typographique, pas un instrument de navigation.
- MotionSites : rythme de narration, entrées sobres, mouvement d'image unique, scène de flotte. Pas de défilement capturé, vidéo, média externe, animation infinie ou WebGL.
- Unslop/Hallmark : photographie dominante, hiérarchie claire, pas de fausses statistiques, badges, halos ou cartes répétées.
- Astryx : tokens de couleurs, polices, espacements, états partagés. 21st : composants adaptés au projet natif, navigation et onglets avec états. Hairline UI : cibles de 44px, mise en page responsive, focus, clavier, mouvement réduit.
- Les référentiels textuels existants sont employés ; aucun CLI, MCP ou linter tiers n'est exécuté. Pas de nouvelle dépendance.

## Recette
`npm run build:closed` : 72 tests passés, 374 références vérifiées ; assemblage de préproduction et copie du prototype effectués localement. Deux nouveaux tests vérifient l'isolation des fichiers, les références locales, l'absence de formulaire et de réseau applicatif, ainsi que la présence de la réduction de mouvement. Le prototype n'est ajouté qu'après vérification de l'environnement de test par `build-preview.js`. Les essais sur iPhone réel, mesure sur réseau ralenti et audit automatisé complet d'accessibilité restent à effectuer avant une promotion.

Déploiement APAM Test réussi ; contrôle visuel du hero, de la page complète et de l'archive chargée dans le navigateur bureau, sélection des deux autres avions testée. Ajustement suivant : préchargement de Swiss, contraste du hero renforcé et taille de fréquence adaptée aux petits écrans. Aucun test iPhone physique.

## Défilement cinématique et flotte

Le défilement natif pilote un rapprochement de la photo puis le passage entre les trois avions. Les onglets assurent un accès direct. Avec réduction de mouvement ou dans une fenêtre courte, les onglets fonctionnent sans séquence imposée. Sans JavaScript les trois profils sont accessibles dans le document.
Le profil du F-GBQH est une illustration générée à partir de C172.png (vitres, contours et livrée reconstitués), exclusivement dans ce prototype. Les deux autres profils sont ceux du dépôt. Aucun modèle 3D. Recette locale du build fermé réussie (72 tests). Reste à contrôler sur iPhone physique.

## Séquence panoramique
Les trois profils utilisent désormais des illustrations générées à partir des images du dépôt, au format 1774 × 887. Les dimensions apparentes sont harmonisées pour la présentation. Le paysage est illustratif et ne représente pas une localisation certifiée. Le premier plan se referme sur les lettres APAM. Le panorama et les profils avancent à des vitesses différentes. Les trois onglets restent accessibles indépendamment du mouvement. Sur petit écran ou avec réduction de mouvement, conserver les profils fixes lorsque la hauteur manque. Aucune modification de production.

## Entrée du hangar sur APAM Test
Le remplissage bleu est désormais une courte introduction visuelle, indépendante du pourcentage de téléchargement. Elle disparaît au premier geste ou automatiquement, même en cas de panne du script. Les portes et le hangar sont deux décors illustrés générés pour ce prototype. Les trois profils fixes se déplacent sur un plan distinct, avec un reflet atténué et une ligne de contact propre à chaque image. Le défilement permet de revenir en arrière. Les onglets sautent directement à un avion. Ce montage en profondeur simulée ne permet pas de tourner autour des avions. Contrôler la fluidité sur iPhone physique avant toute décision de publication. Build fermé local validé, 73 tests réussis.
