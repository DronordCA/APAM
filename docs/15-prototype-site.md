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

Sur APAM Test, suivre « Explorer le Cessna 152 » depuis la flotte ou ouvrir /prototype-apam/studio#cockpit. Les cinq vues fixes de la galerie utilisent le Cessna 152 II du projet FlightGear. Le travelling conserve son modèle et ses images antérieurs. Aucune dépendance 3D supplémentaire dans le navigateur.

Le modèle et les textures proviennent de [awall086/c152](https://github.com/awall086/c152/tree/2cd4b722b11ca44652d0fbd8da3958212d792ef3). Adrián Fernández et Gilberto Agostinho sont crédités dans studio-credits.txt avec la licence GPL v2. L’adaptation du 28 décembre 2026 remplace les couleurs et le marquage américains par une interprétation du F-GHKE. Les bandes, les carénages et l’équipement du cockpit peuvent différer de ceux de l’avion du club. Aucun système de vol ni instrument simulé en direct.

### Refaire les vues

Avec Python 3.11, bpy 4.3.0 (Cycles CPU avec OpenImageDenoise), NumPy 1.26.4, ImageMagick, Inkscape et DejaVu Sans Bold, partir du dossier prototypes/apam. Le dépôt amont est utilisé comme source de données statiques. Ne pas le placer dans le dossier publié.

```sh
work=$(mktemp -d)
git clone https://github.com/awall086/c152.git "$work/c152"
git -C "$work/c152" checkout 2cd4b722b11ca44652d0fbd8da3958212d792ef3
export C152="$work/c152/Models"
inkscape markings.svg -o "$work/markings.png"
export APAM_MARKINGS="$work/markings.png"
APAM_STUDIO=1 SIZE=100 SAMPLES=9 SHOTS=4,0,1,2,3 python scene.py
```

Les vues 0 à 4 correspondent à l’avion entier, au capot, à la dérive, à la face et au cockpit. Les rendus detail-N.webp mesurent 3840 × 2304 pixels. Réduire chaque rendu publié en studio-N.webp à 1440 × 864 pixels (filtre Lanczos, qualité 90). La galerie sélectionne la 4K sur ordinateur et tablette haute densité dès qu’elle existe. Sur petit écran elle reste réservée à la visionneuse. Le code de rendu lit les positions et les maillages AC3D sans exécuter les scripts de simulation. La visite fonctionne au balayage, avec les cinq liens ou les flèches du clavier. Sélectionner une image ouvre la visionneuse, Échap la ferme. Les liens directs fonctionnent sans JavaScript.

### Revue APAM Test

Le cinquième lien tient sur téléphone grâce au libellé « Avion ». Essais Chromium avec réduction des mouvements en 320 × 568, 390 × 844, 844 × 390 et 1440 × 900. Vérifications de l’ancre du cockpit, des largeurs des liens, du zoom, des flèches et du retour à la galerie. Aucun essai sur iPhone physique. La galerie et les crédits sont limités au build de prévisualisation. Les sources Blender restent dans le dépôt.

### Définition et travelling du 28 décembre 2026

Sur ordinateur, le navigateur utilise les images de 3 840 pixels directement dans la galerie via picture. Le seuil est de 960 pixels CSS, ou de 700 pixels CSS pour une densité de 2× ou plus. Sur iPhone en portrait, la galerie utilise les images de 1 440 pixels et la visionneuse charge la variante 4K. Le clic ou le toucher cible la zone à agrandir. La souris permet de déplacer la photo agrandie.

Le lien « Entrer dans le cockpit » lance un plan continu de 80 images, sans piste sonore, calculé sous Cycles à 1 440 × 864 pixels. La caméra traverse la fenêtre droite. Les images fixes conservent une définition plus élevée que la vidéo. Avec la réduction des mouvements, l’utilisateur choisit quand démarrer. La molette et le curseur permettent de parcourir le plan dans la visionneuse. La vidéo est absente du chargement initial.

Pour recalculer la séquence de 80 images depuis prototypes/apam, activer les variables C152 et APAM_MARKINGS comme indiqué plus haut. Laisser APAM_AIRCRAFT et KEYS sans valeur.

```sh
APAM_STUDIO=1 APAM_TRAVEL="$work/flight" python scene.py
ffmpeg -framerate 24 -i "$work/flight/%03d.webp" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -g 12 -movflags +faststart -an visite.mp4
```

Les vues extérieures satinées utilisent cinq échantillons et le débruitage guidé par les normales et la couleur de surface. Le rendu évite la double surface du vitrage et atténue les reflets du béton. Pour renouveler les quatre angles, utiliser SHOTS=0,1,3,2 et SAMPLES=5. La vue du cockpit utilise SHOTS=4 et SAMPLES=9.

Contrôle du 28 décembre sur Cloudflare Pages avec Chromium et des écrans simulés. En 1 512 × 982 à 2×, les cinq vues chargent des fichiers de 3 840 pixels de large. En 390 × 844 à 3×, les cinq vignettes chargent des fichiers de 1 440 pixels. Le curseur atteint la dernière image et le bouton Cockpit 4K ouvre la photo en pleine définition dans les deux cas. La visionneuse télécharge la vidéo à la demande et la parcourt localement via une URL objet, même si le serveur renvoie un fichier entier. Safari et le matériel Apple réel restent à vérifier.

### Hangar de la flotte

Les liens de la flotte mènent à hangar.html#tb200 et hangar.html#cessna172. Le 152 conserve sa visite dédiée. Les deux vues supplémentaires sont des illustrations extérieures. La base FlightGear 172P adaptée aux couleurs du F-GBQH diffère du 172N réel. Le TB200 est construit dans tobago.py à partir du profil du club. Les crédits et la licence GPL v2 des modèles FlightGear figurent dans studio-credits.txt.

Dans prototypes/apam, avec l’environnement Blender du studio, définir work comme dossier temporaire absolu. Conserver la configuration du 152. Les commandes ci-dessous recalculent les deux vues.

```sh
git clone https://github.com/c172p-team/c172p "$work/skyhawk"
git -C "$work/skyhawk" checkout 66ae50bd092ab2487caea3f53fbee7640920cdb9
export C172="$work/skyhawk/Models" APAM_SKY_MARKINGS="$work/sky.png"
inkscape skyhawk.svg -o "$APAM_SKY_MARKINGS"
for n in 172 200; do
  mkdir -p "$work/$n"
  APAM_STUDIO=1 APAM_OUTPUT="$work/$n" APAM_AIRCRAFT=$n SIZE=100 SAMPLES=5 SHOTS=0 python scene.py
  cp "$work/$n/detail-0.webp" "detail-$n.webp"
  convert "detail-$n.webp" -filter Lanczos -resize 1440x864 -quality 90 "studio-$n.webp"
done
```

Contrôle local dans Chromium avec affichage simulé en 320 × 568, 390 × 844, 844 × 390 et 1 512 × 982. Vérification du lien direct, du choix des fichiers, de l’agrandissement et de la navigation. Safari sur iPhone et Mac reste à vérifier.


### Instruments du 152

Depuis la vue agrandie du cockpit ou le bouton « Cockpit 4K », choisir « Découvrir les instruments ». Les six gros plans utilisent la même image detail-4.webp. Le tableau gauges de studio.js repère les centres des cadrans sur une grille de 960 × 576. Si le cadrage change, vérifier les six centres avant publication. Les indications sont illustratives. Le guide se parcourt avec les boutons ou les flèches du clavier et se ferme avec Retour ou Échap.

Les six cadrans, le retour au cockpit et le changement de vue ont été testés dans Chromium aux quatre formats ci-dessus.
