# Site et application APAM · 22 décembre 2026

Version de test sur [Cloudflare Pages](https://apam-v4-preview.pages.dev/), branche `v4-development`. Le domaine historique conserve son application actuelle.

## Parcours

Les onze pages publiques, y compris la page 404, proposent **Espace membres → Connexion** ou **Installer l’application**. Le guide reste en pied de page. Il est aussi accessible à la connexion, sur l’écran d’attente, sur l’accueil et dans Compte avec un navigateur. En mode autonome, le raccourci est masqué. Sur la V4 installée depuis le même domaine, choisir **Compte → Mise à jour**.

Seul l’accueil superpose la navigation à la photo. Les chiffres du canal LFOL pivotent une fois, sans valeur intermédiaire. La réduction des animations laisse la valeur en place. La fréquence est informative et statique. Consulter les publications et les NOTAM en vigueur avant le vol.

## Informations contrôlées

| Rubrique | Vérification et maintenance |
| --- | --- |
| Terrain | LFOL, L’Aigle Saint-Michel. Auto-information 126.855, [carte VAC LFOL](https://www.sia.aviation-civile.gouv.fr/media/dvd/eAIP_26_NOV_2026/Atlas-VAC/PDF_AIPparSSection/VAC/AD/AD-2.LFOL.pdf) et [AIP AD 1.6](https://www.sia.aviation-civile.gouv.fr/media/dvd/eAIP_26_NOV_2026/FRANCE/AIRAC-2026-11-26/pdf/FR-AD-1.6-fr-FR.pdf), cycle du 26 novembre 2026. Vérifier les nouveaux cycles au [SIA](https://www.sia.aviation-civile.gouv.fr/). En cas de changement, actualiser le texte, le libellé accessible et le test. |
| Association | [Annuaire des entreprises](https://annuaire-entreprises.data.gouv.fr/etablissement/40959349800028), siège à Saint-Sulpice-sur-Risle. Présidence confirmée pour cette révision, Frédéric Regnier. La composition non confirmée du bureau a été retirée. |
| Flotte et tarifs | F-GHKE, F-GBQH et F-GSZA. TB200 confirmé pour cette révision. Prix et conditions à demander au club. Aucun stock ou état opérationnel publié. |
| Formation et histoire | Présentation et chronologie issues du [site historique du club](https://aeroclubapam.fr/). Faire valider les archives et l’offre de formation par le bureau et les instructeurs. |
| Contact | Adresse fonctionnelle reprise de la [fiche OpenFlyers](https://openflyers.com/apam/), téléphone également présent sur la VAC. FormSubmit est un tiers. Vérifier la réception avec le destinataire avant ouverture. Aucun message de test envoyé. |
| Installation | QR distincts pour la préproduction et le domaine historique. Connexion, anciens liens de gestion et accès aux documents restent sur le domaine de l’application. |
| Informations légales | Pages mentions, confidentialité, cookies et CGU conservées en brouillon de préproduction. Faire confirmer la direction de publication, les prestataires, les droits sur les images et polices, les durées de conservation et les conditions applicables avant diffusion. |

## Données et accès

- L’export statique utilise une liste de fichiers autorisés. Il exclut anciens scripts de configuration, démos, SQL, documentation et sources du serveur. Le contrôle de motifs sensibles à la compilation complète la revue manuelle. Il ne vérifie pas les anciennes versions du dépôt.
- Les réponses publiques ne contiennent que les publications explicitement publiques et visibles, avec lieu, date et photo le cas échéant. Vérifier le contenu et les autorisations à chaque publication. Les noms, numéros et visages inscrits dans un texte ou une photo ne sont pas détectés automatiquement.
- L’application réencode les nouvelles photos avant l’envoi. La compilation retire les blocs de métadonnées EXIF et de texte des images statiques. Aucune ancienne publication ni pièce jointe stockée en base n’a été réécrite.
- Les brouillons de contact et de tarifs restent dans la gestion. Les commentaires des membres ne transmettent plus l’identifiant de connexion de l’auteur. Le registre vu par un membre ordinaire masque les auteurs et les renseignements liés aux achats exceptionnels.
- La prochaine connexion réussie d’un gestionnaire actif sur la préproduction corrige l’ancienne ligne du TB200 si le modèle et l’ancienne immatriculation correspondent et si F-GSZA est absent. Le statut et la note sont conservés. L’action est journalisée une fois. Vérifier ensuite **Club → Flotte**. Le registre historique reste inchangé.

## Validation et limites

Exécuter `npm run build:checked` sous Node 24. Les 52 tests incluent les rôles, la protection des brouillons, la migration sur base isolée, les entrées vers le guide et le mode autonome simulé. Contrôler la présentation avec `tests/public-layout.html` en local. Les contrôles de code et de fichiers distribués ne constituent ni une revue de toutes les données privées en base, ni une certification du domaine historique.

Avant de remplacer le site en service, prévoir une instance Cloudflare Pages avec Functions, une base D1 de production sauvegardée, l’authentification de production, une reprise des membres validée et un retour arrière testé. Conserver l’origine du domaine pour les installations existantes. Ne jamais relier le domaine public à la base de test. Vérifier physiquement sur iPhone et Android l’installation et la mise à jour depuis la version antérieure.

### Résultat sur la version 04d83e2409bf9655

Le contrôle de présentation dans Chrome a couvert 11 pages et 10 largeurs entre 320 et 1 650 pixels CSS. Aucun dépassement détecté sur les éléments mesurés. Les essais manuels ont couvert le menu mobile, le lien vers le guide, l’ouverture de l’écran de connexion sur ordinateur et son raccourci d’installation. Les deux QR codes ont été décodés. La comparaison des pixels des 19 images matricielles avant et après compilation est identique.

Le flux public de préproduction était vide au contrôle. Aucun accès à un compte réel n’a été nécessaire. La révision suivante ajoute une séparation du stockage des brouillons. Avant toute saisie sensible, vérifier aussi les anciens déploiements individuels Cloudflare encore accessibles et les retirer ou les protéger s’ils ont accès à la même base. La suppression du lien dans une version récente ne révoque pas un ancien déploiement.

### Protection supplémentaire des brouillons · a86b07bf40b8c1fe

La présentation reste identique. Le serveur écrit les textes du bureau sous une clé distincte de celle des anciennes versions. La prochaine connexion réussie d’un gestionnaire actif ou le prochain enregistrement du brouillon déplace la ligne historique si elle existe et si la nouvelle est absente. Si les deux clés coexistent, la plus récente dans le schéma est utilisée et aucune valeur historique n’est écrasée par la migration. Dans ce cas, faire vérifier l’ancienne ligne dans la console avant toute saisie sensible. Les tests simulent les anciennes requêtes de lecture, la conservation du contenu et deux connexions successives. Aucune migration sur une base hébergée n’a été constatée pendant ces tests.

Le projet Cloudflare Pages `apam-v4-preview` est celui testé. Le contrôle distinct du Worker `apam` était déjà en échec avant cette révision. Vérifier son usage et ses journaux dans Cloudflare avant de modifier cette intégration.
