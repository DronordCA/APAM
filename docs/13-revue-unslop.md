# APAM — revue Unslop avant livraison

## Installation et provenance
La compétence officielle Unslop de Damir Sokolovsky (@heydamir), CC BY 4.0, est conservée dans `.agents/skills/unslop/`. Source figée : https://github.com/heydamir/unslop/tree/86c7e48a902b3ebab404a79489efdf16ae068773/skills/unslop
Guide : https://github.com/heydamir/unslop/blob/86c7e48a902b3ebab404a79489efdf16ae068773/README.md

La partie textuelle de la compétence (instructions, références et métadonnées Codex) est copiée sans modification ; les scripts et illustrations facultatifs de capture/vidéo restent dans le dépôt amont et ne sont pas installés. La revue de l'interface APAM n'en a pas besoin. Aucun paquet npm, processus de fond, service payant ni transfert de données membre. Ne pas exécuter de script tiers ni mettre à jour la copie sans revue préalable. Le build est une liste fermée : ces documents ne sont pas servis au public.

## Procédure de revue
Pour chaque modification visuelle : lire le SKILL.md officiel et les références signs.md, tokens.md et, si nécessaire, visuals.md ; observer APAM Test et examiner les fichiers sources correspondants. Établir les défauts observables, proposer une direction et appliquer les corrections par ordre : espace, couleurs, icônes, textes, typographie, composition, détails, images, mouvement. Garder ce qui fonctionne déjà.
- Vérifier les écrans concernés (site public, connexion, accueil, cuve, flotte, actualités, compte et gestion), clair/sombre, petits écrans et grands textes. Les essais authentifiés se font uniquement avec des comptes fictifs.
- Contrôler alignement, focus, contrastes, état vide/chargement/erreur, textes longs, cibles tactiles, navigation et mouvement réduit. Vérifier au moins une PWA iPhone réelle avant promotion si concernée.
- Produire un rapport court dans la PR : défauts, corrections, exceptions voulues par Pierre, captures/vérifications réellement effectuées, limites restantes. Si aucun défaut ne justifie une refonte, ne pas modifier pour modifier.
- Exécuter npm test et npm run build:closed ; vérifier le déploiement test et obtenir l'accord de Pierre avant toute fusion vers v4-production.
Unslop est une compétence de revue visuelle guidée par un agent, pas un test automatisé de provenance IA, ni une certification. Cette étape est une exigence de revue humaine/agent, pas une vérification CI capable de juger le design à elle seule.

## Premier audit — 27 décembre 2026
Base : commit 1c7467212c947bd9dc98fb4b05601c0fb93e8e6c, préproduction. Vérification de la capture du site et de la connexion de l'itération précédente, et lecture des styles. Mode retouches ciblées : identité déjà définie.

Direction APAM : outil quotidien des pilotes et du bureau ; caractère calme, précis, accueillant ; univers carnet de vol, instruments et aérodrome ; moments forts réservés à la photographie du site et à la réservation de l'application ; signature typographique des coordonnées et de la fréquence sur le héros.

| Observation | Emplacement | Suite proposée |
| --- | --- | --- |
| Halo bleu/vert décoratif derrière la connexion | app.css, .ambience | Comparer un canevas neutre sans halo, notamment pendant le défilement iOS |
| Dégradé du bouton principal | app.css, --accent-gradient | Comparer un bleu uni ; conserver une action dominante bleue |
| Contraste faible des teintes text3/text4 | app.css :root | Recenser les usages de texte réel et renforcer ceux dont le contraste est insuffisant ; sur blanc #98948B ≈ 3,02:1 et #A5A199 ≈ 2,57:1 |
| Titres denses et poids 800 | app.css h1/h2/h3 | Tester des poids plus modérés aux endroits où cela améliore la lecture, sans changer la police choisie |
| Rebond du like et défilement animé du héros | app.css --spring / public-v4.css animation-timeline | Évaluer sur téléphone ; garder le feedback fonctionnel et la préférence de mouvement réduit |
| Logo, vraie photographie, grands titres du site, signature radio et deux actions | accueil public | Conserver : identité voulue, pas un modèle générique |
| Salutation personnalisée, navigation vitrée et icônes de réglages colorées | application | Exceptions voulues par Pierre ; ne pas les supprimer mécaniquement. Préférer des effets limités et des contrastes clairs |
| Repère APAM TEST | environnement de test | Conserver : évite de confondre les deux environnements |

Aucune retouche graphique dans ce commit d'intégration, pour ne pas modifier un design déjà approuvé sans nouvelle recette. Les écrans authentifiés et l'iPhone physique n'ont pas été inspectés dans ce premier audit ; aucune conclusion définitive sur l'ensemble de l'application. Les points relevés seront traités à la prochaine itération visuelle.
