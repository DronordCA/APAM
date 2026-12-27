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

## Ancienne entrée du hangar (remplacée)
Le remplissage bleu est désormais une courte introduction visuelle, indépendante du pourcentage de téléchargement. Elle disparaît au premier geste ou automatiquement, même en cas de panne du script. Les portes et le hangar sont deux décors illustrés générés pour ce prototype. Les trois profils fixes se déplacent sur un plan distinct, avec un reflet atténué et une ligne de contact propre à chaque image. Le défilement permet de revenir en arrière. Les onglets sautent directement à un avion. Ce montage en profondeur simulée ne permet pas de tourner autour des avions. Contrôler la fluidité sur iPhone physique avant toute décision de publication. Build fermé local validé, 73 tests réussis.

## Hangar 3D stylisé • APAM Test uniquement

Cette version remplace le montage de profils et les deux décors précédents. La scène inclut les portes, les fermes du toit, les fenêtres, les projecteurs et trois avions modélisés pour une présentation illustrative. Les proportions et livrées sont stylisées. Ces modèles ne constituent pas des références techniques.

Dans prototypes/apam, exécuter `bash bake.sh` sous Linux avec Blender 4.3, g++, OpenMP, libwebp.so.7 et ImageMagick 7. scene.py crée la géométrie dans Blender et exporte les triangles. render.cpp calcule les mouvements de caméra et des portes, les couleurs, les ombres stylisées et les 160 images. Chaque fichier frames/N.webp contient quatre vues de 1440 × 900, de gauche à droite puis de haut en bas. Les trois affiches reprennent les vues 38, 92 et 146. Le build Pages de test ne copie que le lecteur et les images, sans outil de rendu.

Le lecteur charge les planches voisines à l’approche de la flotte et affiche une image fixe en cas d’échec. Avec réduction des animations, économie de données signalée ou écran trop court, les onglets sélectionnent les affiches. Sans JavaScript les trois affiches restent lisibles. Vérifier sur iPhone physique avant publication, en particulier les allers-retours rapides et la connexion mobile.

### Livrées et limites de la visite

Les profils locaux 152.webp, 200.webp et 172.webp servent de textures latérales. Le moteur les projette sur les fuselages et les dérives. Les ailes, hélices et trains ont leur propre géométrie. Pour modifier les proportions, ajuster ensemble les sections dans scene.py et les coordonnées de projection dans render.cpp. Contrôler les trois affiches et les vues intermédiaires après chaque rendu.

Les vitrages reproduisent les profils extérieurs. Une visite intérieure exige encore des planches de bord et des sièges modélisés pour chaque variante, avec des références et des droits de diffusion vérifiés. Aucun modèle de simulateur tiers n’est embarqué.

## Étude du F-GHKE sous Cycles

Sur APAM Test, ouvrir /prototype-apam/studio.html ou suivre « Explorer le Cessna 152 » depuis la flotte. Les essais portent sur une seule cellule et un nouveau décor. La galerie indépendante présente quatre angles fixes. Le travelling existant garde ses propres images. Seule la page de la galerie demande les quatre nouveaux fichiers WebP.

La visite fonctionne au balayage, avec les quatre liens ou avec les touches fléchées. Sélectionner une image ouvre son fichier en pleine résolution. Les ancres et le défilement horizontal fonctionnent sans JavaScript. La préférence de réduction des mouvements supprime les animations et le défilement progressif.

Depuis prototypes/apam, lancer sous Blender 4.3.2 avec Cycles CPU et le profil 152.webp présent dans ce dossier.

```sh
APAM_STUDIO=1 SIZE=80 SAMPLES=88 SHOTS=1,2 blender -b -t 8 --python-exit-code 1 -P scene.py
APAM_STUDIO=1 SIZE=80 SAMPLES=72 SHOTS=0,3 blender -b -t 8 --python-exit-code 1 -P scene.py
```

Les caméras 0 à 3 de studio.py correspondent au trois-quarts bas, au capot, à la dérive et à la vue de face. Les deux commandes remplacent les quatre fichiers studio-0.webp à studio-3.webp. Chaque sortie mesure 1440 × 864 pixels. Conserver ces dimensions pour les tests. Pour refaire le film d’origine, lancer bash bake.sh sans la variable APAM_STUDIO.

Le hangar est une création illustrative. Le profil du club guide la livrée côté gauche. Les fenêtres laissent entrevoir deux sièges, deux commandes et le haut du tableau de bord. Ces volumes sont approximatifs et destinés aux seules vues extérieures. Le hangar, les éclairages, la signalétique et les cales de roue sont des choix de mise en scène. Le côté opposé, le poste de pilotage et l’instrumentation exigent des références supplémentaires avant une visite complète. Aucune maquette tierce payante n’est utilisée.

Exécuter npm run build:closed puis vérifier une prévisualisation Cloudflare. Le script assemble-prototype.js contient la liste des ressources admises en préproduction. Les sources Blender restent hors du site. La publication de cette étude en production nécessiterait une intégration distincte.
