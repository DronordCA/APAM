# Déploiement, migration et mise à jour

**Ne pas fusionner vers main sans validation réelle de la préproduction.** Cette procédure suppose accès au dépôt, au compte Cloudflare et au compte Google/Firebase du club. Les commandes sont des exemples à exécuter sur une branche de travail et un environnement de test. Les identifiants et configurations réels ne sont pas fournis dans ce kit.

## 0. Préparation et sauvegardes

1. Confirmer le projet Cloudflare Pages, sa branche de production, son dossier de build, son propriétaire, le registrar et la date de renouvellement du domaine. Confirmer les quotas et conditions gratuites actuels de Pages Functions, D1 et Firebase Auth. Ne pas activer de facturation sans accord du bureau.
2. Exporter le dépôt historique (tag/commit `f50d8e9` si toujours HEAD), le code Apps Script, le Sheet APAM – Actualités, les collections Firestore (carburant, commentaires, réactions), les fichiers Drive et les réglages/règles Firebase et OneSignal. Chiffrer les exports contenant des données personnelles, stockage club hors dépôt public. Vérifier la restauration. Ne pas copier les PIN ou mots de passe dans V4.
3. Recenser les mouvements carburant en attente sur les anciens téléphones, les synchroniser/vérifier manuellement avant gel. Faire un inventaire physique et rapprocher les historiques Firestore et Sheets ; ne pas additionner les deux sources sans dédoublonnage. Les PIN historiques sont potentiellement exposés : ne pas les réutiliser. Examiner les incidents de confidentialité avec le responsable du traitement.
4. Identifier les membres, droits, actualités et fichiers réellement utiles. Demander aux membres une adresse e-mail personnelle et préparer l'annonce de réinscription. Ne pas inventer d'adresses. Les archives des anciens modules restent hors ligne, avec durée de conservation décidée par le club.

## 1. Intégrer le kit

```
git clone https://github.com/DronordCA/APAM.git
cd APAM
git switch v4-development
# La branche contient déjà les sources V4 et les cinq pages adaptées.
# Le script adapter-site.py est conservé pour référence et refuse un second passage.
npm test
npm run build
```

Le script adapte uniquement les cinq pages publiques connues : navigation sans boutique, lien direct vers la PWA, suppression du METAR et du faux statut vert en cas de panne, actualités via API V4, accessibilité de base. Il conserve le hero, les polices, les photos et les compositions. Vérifier tous les menus et liens, y compris install.html, mentions légales et autres pages historiques ; les tarifs/contact restent historiques tant que les champs V4 ne sont pas mappés à leurs composants réels. Les liens Boutique ont été retirés de la navigation des pages publiques et légales ; vérifier les autres références, les mentions légales et la politique de confidentialité avec le bureau avant bascule. Le build exclut boutique, anciens fichiers backend et docs du dossier `dist/`. Vérifier les références aux assets prelaunch désactivés ; retirer les anciennes configurations une fois tous les usages identifiés.

## 2. Environnement de préproduction

- Créer un projet Firebase Auth de test, activer e-mail/mot de passe et vérifier les modèles d'e-mails, domaine autorisé, protection contre abus. Ne pas réutiliser les comptes anonymes V3. Configurer la clé API du projet en variable `FIREBASE_API_KEY` dans Pages Functions. La clé identifie le projet ; aucun compte de service n'est requis pour ce prototype. Ne pas stocker de secret dans le dépôt.
- Créer une base D1 de test et lier `APAM_DB` dans les réglages de la préproduction. Appliquer `db/001.sql` sur cette base vide. Exemple CLI après authentification Wrangler : `npx wrangler d1 execute NOM_BASE_TEST --remote --file=db/001.sql`. Vérifier le nom de la base avant exécution. Configurer Pages : commande `npm run build`, sortie `dist`, Functions depuis le dossier `functions` à la racine. Le fichier `wrangler.example.toml` est un exemple, pas une configuration active.
- Déployer sur une URL de préproduction, pas sur le domaine des membres. Tester `/api/v4/health`. Créer un compte par l'interface, vérifier l'e-mail puis le promouvoir **une seule fois** dans la console D1 avec l'UID vérifié : `UPDATE members SET role='admin', state='active' WHERE uid='UID_VERIFIE';` Vérifier qu'une seule ligne a été modifiée. Ajouter un deuxième administrateur technique de secours. Ne jamais faire cette opération avec une adresse inconnue ou non vérifiée.
- Tester les droits, l'inscription, la réinitialisation, les sessions, les limites de fichiers, la sauvegarde et la restauration, les appareils réels. Vérifier le comportement des en-têtes Cloudflare, des cookies et du service worker sur HTTPS. Tester aussi les achats et le rapprochement de stock avec deux appareils simultanés.

## 3. Migration de données (manuelle contrôlée, aucun script sur données réelles)

| Source | Destination / méthode |
|---|---|
| Membres Sheet | Réinscription e-mail vérifiée, activation manuelle et attribution des droits ; rapprocher nom/identité avec liste bureau. Aucun PIN importé. |
| Carburant Firestore + éventuel Sheet | Export d'archive, rapprochement et gel ; ouvrir V4 par une régularisation positive égale au stock physique vérifié, motif « inventaire de bascule ». Historique V3 conservé séparément, pas réimporté dans le stock. |
| Actualités publiques et membres | Relecture et republication des contenus utiles par admin, avec visibilité vérifiée. Préserver les dates originales dans le texte si nécessaire. |
| Commentaires / réactions | Archive seulement, pas de réimport automatique sans mapping d'identité fiable. |
| Documents Drive | Sélection des PDF encore valides, upload dans V4 par habilité, vérification de version. Révoquer les liens publics anciens après validation. |
| Flotte | Vérifier immatriculations et modèles ; chaque statut initial est non renseigné, responsable renseigne après vérification. |
| Contacts / tarifs | Renseigner contacts utiles ; valider le mapping des tarifs et contact public avant raccordement. |

## 4. Bascule et sécurité

Planifier un créneau avec le bureau. Annoncer le changement d'authentification et l'absence temporaire de push. Geler les écritures V3 après inventaire, sauvegarder une dernière fois. Désactiver les endpoints historiques d'écriture et les accès anonymes Firestore après validation de la migration ; révoquer secrets/abonnements obsolètes et désactiver le trigger licences. Ne pas laisser l'ancien backend vulnérable accessible après V4. Ne pas supprimer les données historiques sans politique de conservation. Publier la branche main seulement après approbation et validation du domaine, des droits, du stock et de la restauration. Le kit ne réalise aucune de ces actions automatiquement.

## 5. Mise à jour PWA existante

Les éléments d'identité restent `/mon-compte.html`, `/manifest.json`, `scope=/`, `/sw.js`, même origine et icônes historiques. Le fichier HTML contient toujours `APP_VERSION='4.0.0'` pour que le détecteur V3 reconnaisse le changement. `npm run build` calcule une empreinte déterministe du code, produit `release.json`, versionne les URL des assets et génère le worker. Aucun bump manuel du cache n'est nécessaire pour un changement de code. Le worker installe le shell complet avant activation, ne met jamais en cache `/api/`, ni les documents privés. Il accepte le message historique `SKIP_WAITING` et nettoie uniquement les caches APAM connus. La page Compte contient Mise à jour : vérifie le manifeste de release au réseau, attend installation/activation, recharge l'URL historique. Les erreurs ne sont pas présentées comme des succès. L'ancien bouton V3 devrait détecter la nouvelle version ; **compatibilité à valider sur une vraie PWA V3 installée**, iOS et Android. Il faut se reconnecter avec le nouveau compte, pas réinstaller en principe. Les anciennes données localStorage et queues V3 ne sont pas effacées automatiquement : sauvegarder les queues, puis nettoyer les clés historiques sur les appareils lors de la migration (ne jamais réutiliser les PIN). La démo autonome n'installe pas de service worker.

## 6. Retour arrière

Conserver le dernier build validé et les sauvegardes. Si V4 échoue avant toute écriture, revenir au build précédent sécurisé. Après écriture V4, ne jamais réactiver les écritures V3 sans rapprochement des mouvements : risque de double comptabilisation. Mettre les écritures en pause, exporter D1, analyser l'incident et restaurer un build compatible avec la base. Ne pas réactiver les accès anonymes ou secrets compromis pour gagner du temps.
