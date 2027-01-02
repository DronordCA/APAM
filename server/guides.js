// Guides d'utilisation et carte des rôles. Envoyés par le serveur selon le rôle : un membre ne les reçoit jamais.
// Les mots entre « » reprennent les libellés exacts de l'application ; tests/guides.test.js le vérifie.
const open=(action,label)=>({action,label});
const news=wide=>({icon:'news',tone:'purple',title:'Publier une actualité',steps:[
 'Touche « Publier une actualité » en haut de l’onglet Actualités.',
 'Écris un titre et ton message. Tu peux ajouter une photo, un événement ou un sondage.',
 wide?'Choisis qui peut la lire : « Membres du club », ou « Tout le monde » pour l’afficher aussi sur le site public.':'Ton actualité est lue par les membres, dans l’application uniquement.',
 'Laisse « Alerter les membres abonnés » coché pour envoyer une notification. Décoche-le si ce n’est pas utile.',
 'Touche « Publier l’actualité ».'],
 tip:'Un sondage ne se modifie plus après publication : relis bien la question et les choix.',go:open('compose','Écrire une actualité')});
const edit=all=>({icon:'edit',tone:'blue',title:all?'Corriger et modérer':'Corriger une publication',steps:[
 `Ouvre les trois points en haut à droite ${all?'de la publication':'de ta publication'}.`,
 'Choisis « Modifier la publication » ou « Supprimer la publication ».',
 ...(all?['Pour retirer un commentaire déplacé, ouvre les commentaires et touche la corbeille.']:[])],
 tip:all?'Une suppression reste inscrite dans l’historique, avec ton nom.':'Tu ne peux modifier que tes propres publications.'});
const docs=hide=>({icon:'folder',tone:'orange',title:'Partager un document interne',steps:[
 hide?'Ouvre Documents dans la gestion du club.':'Ouvre « Documents internes » depuis Compte.',
 'Donne un titre et une catégorie, puis choisis un PDF de 950 Ko maximum.',
 hide?'Touche « Publier ».':'Touche « Publier le document ».'],
 tip:'Les documents internes sont lus par les instructeurs, les gestionnaires et le bureau. Les membres ne les voient pas.'+(hide?' Le bouton « Masquer » retire un document.':' Pour en retirer un, demande à un gestionnaire.'),
 go:hide?open('admin:docs','Ouvrir les documents'):open('docs','Ouvrir les documents')});
const join={icon:'users',tone:'orange',title:'Valider une inscription',steps:[
 'Ouvre Membres. Les demandes sont dans « Inscriptions à valider ».',
 'Vérifie que tu reconnais la personne : nom et adresse e-mail.',
 'Touche « Valider l’inscription ». La personne se reconnecte et entre dans l’application.'],
 tip:'« E-mail à confirmer » veut dire que la personne n’a pas encore ouvert le lien reçu par e-mail. Elle doit le faire elle-même. Dis-lui de regarder aussi dans ses spams.',go:open('admin:members','Ouvrir les membres')};
const asks={icon:'mail',tone:'purple',title:'Répondre aux demandes du site',steps:[
 'Ouvre « Demandes ». Tu y trouves les messages envoyés par le formulaire du site : vol découverte, formation, tarifs, adhésion.',
 'Touche « Répondre » pour écrire un e-mail, ou « Appeler » si la personne a laissé son numéro.',
 'Touche « Marquer traitée » une fois la réponse partie. Les autres responsables voient que c’est fait.'],
 tip:'La même demande arrive aussi dans la boîte e-mail du club. Regarde si quelqu’un a déjà répondu.',go:open('admin:requests','Ouvrir les demandes')};
const access=given=>({icon:'shield',tone:'green',title:'Changer le rôle ou l’accès',steps:[
 'Ouvre Membres et touche la personne.',
 `Choisis son rôle : ${given}.`,
 'Pour bloquer un accès, choisis « Suspendu ».',
 'Touche « Enregistrer les modifications ». La personne devra se reconnecter.'],
 tip:'Donne un rôle seulement à quelqu’un qui en a besoin. Chaque changement reste dans l’historique.',go:open('admin:members','Ouvrir les membres')});
const fleet={icon:'plane',tone:'teal',title:'Mettre à jour un avion',steps:[
 'Ouvre Flotte et touche l’avion concerné.',
 'Choisis son statut. Pour « Indisponible », écris le motif.',
 'Laisse « Alerter les abonnés si le statut change » coché, puis touche « Mettre à jour ».'],
 tip:'Ce statut informe les pilotes. Il ne remplace ni OpenFlyers, ni les documents de l’avion.',go:open('admin:fleet','Ouvrir la flotte')};
const tank={icon:'fuel',tone:'blue',title:'Tenir la cuve à jour',steps:[
 '« Livraison » : saisis la quantité livrée, à chaque remplissage de la cuve.',
 '« Achat exceptionnel » : pour un avion extérieur. Note l’immatriculation, l’acheteur, les litres et le montant.',
 'Quand l’acheteur a payé, touche « Marquer réglé ».',
 '« Régularisation » : pour corriger un écart constaté. Le motif est obligatoire.'],
 tip:'Le stock affiché est calculé. Mesure la cuve avant toute régularisation : un pilote hors ligne peut avoir un plein pas encore envoyé.',go:open('admin:fuel','Ouvrir la cuve')};
const report={icon:'chart',tone:'purple',title:'Suivre l’activité du club',steps:[
 '« Tableau de bord » : carburant du mois, comptes actifs et participants aux événements.',
 '« Imprimer / PDF » : garde une trace du mois pour le bureau.',
 '« Modifier le seuil » : choisis le niveau de cuve qui affiche une alerte dans le tableau de bord.',
 '« Statistiques du site » : pages vues sur le site public.',
 '« Historique » : les 100 dernières opérations, avec leur auteur.'],go:open('admin:report','Ouvrir le tableau de bord')};
const contacts={icon:'phone',tone:'green',title:'Mettre à jour les contacts',steps:[
 'Ouvre « Coordonnées et paramètres ».',
 'Écris un contact par ligne : intitulé, barre verticale, coordonnées. Exemple : Trésorier | 06 00 00 00 00.',
 'Touche « Enregistrer les contacts ».'],
 tip:'Tous les membres voient ces contacts. Demande l’accord de la personne avant d’afficher son numéro.',go:open('admin:settings','Ouvrir les paramètres')};
const check={icon:'shield',tone:'green',title:'Vérifier que tout fonctionne',steps:[
 'Ouvre « Diagnostic ». Cet écran se consulte seulement : tu ne peux rien abîmer.',
 'Un message rouge « Écart de stock » ? Compare le registre, les saisies en attente et le carnet avant de corriger.',
 '« Synchronisations à vérifier » : demande au pilote de rouvrir l’écran Carburant avec du réseau, sur le même téléphone.',
 '« E-mails du bureau » : touche « Vérifier » pour savoir si un message est bien arrivé.'],go:open('admin:diagnostic','Ouvrir le diagnostic')};
const relay={icon:'refresh',tone:'blue',title:'Prendre le relais',steps:[
 'Une inscription bloquée : regarde d’abord « E-mail à confirmer » dans Membres.',
 'Une notification non reçue : la personne vérifie Compte, Notifications, puis touche « Recevoir un test ».',
 'Un écran qui ne répond plus : la personne ouvre Compte, puis « Mise à jour ».',
 'Le problème continue : note le nom, le téléphone utilisé, l’écran et l’heure, puis préviens l’administrateur.'],
 tip:'Garde pour l’administrateur : une panne générale, une évolution de l’application, un changement de président ou d’adjoint.'};
const nominate={icon:'users',tone:'purple',title:'Nommer le président ou un adjoint',steps:[
 'Ouvre Membres et touche la personne.',
 'Choisis « Président » ou « Administrateur adjoint ».',
 'Touche « Enregistrer les modifications », puis confirme.',
 'La personne se reconnecte : son guide lui est proposé.'],
 tip:'Pour changer de président, nomme d’abord le nouveau, puis redonne à l’ancien le rôle qui lui convient.',go:open('admin:members','Ouvrir les membres')};
const away={icon:'calendar',tone:'blue',title:'Avant de t’absenter',steps:[
 'Vérifie dans Membres qu’un adjoint est nommé et que son accès est actif.',
 'Ouvre « Diagnostic » : aucun message rouge, aucune synchronisation en attente.',
 'Donne tes dates à l’adjoint et au président, avec un moyen de te joindre en cas de panne.']};
const alerts=office=>['Active les notifications',office?'Compte, « Notifications ». Coche aussi « Demandes d’inscription »':'Compte, puis « Notifications »'];
const guides={
 admin:{role:'Administrateur',intro:'Tu gardes la main sur l’application et tu nommes ceux qui la font vivre.',
  start:[alerts(true),['Nomme le président','Membres, touche la personne, puis son rôle'],['Nomme un administrateur adjoint','Une personne de confiance, pour tes absences']],
  topics:[nominate,away,check,join,asks,access('Membre, Instructeur ou Gestionnaire'),report,news(true),fleet,tank,contacts,edit(true),docs(true)],
  limits:['Changer ton propre rôle','Retirer le dernier administrateur']},
 instructor:{role:'Instructeur',intro:'Tu informes les membres et tu partages les documents utiles.',
  start:[alerts(),['Parcours les actualités','Pour voir ce que lisent les membres'],['Publie ta première actualité','Quand tu as quelque chose à annoncer']],
  topics:[news(false),edit(false),docs(false)],
  limits:['Publier sur le site public','Valider ou modifier des membres','Modifier la flotte ou les mouvements exceptionnels de la cuve']},
 staff:{role:'Gestionnaire',intro:'Tu fais vivre le club au quotidien.',
  start:[alerts(),['Regarde les inscriptions à valider','Compte, tuile Membres'],['Contrôle la flotte et la cuve','Compte, tuiles Flotte et Cuve']],
  topics:[join,asks,news(true),fleet,tank,edit(true),access('Membre ou Instructeur'),docs(true)],
  limits:['Modifier un gestionnaire, le président ou un administrateur','Ouvrir le tableau de bord, les statistiques et l’historique','Modifier les contacts du bureau']},
 president:{role:'Président',intro:'Tu diriges le club et tu choisis qui t’aide à le gérer.',
  start:[alerts(true),['Vérifie les contacts du bureau','Ce sont ceux que voient les membres'],['Nomme tes gestionnaires','Une ou deux personnes de confiance suffisent']],
  topics:[join,asks,access('Membre, Instructeur ou Gestionnaire'),news(true),report,fleet,tank,contacts,edit(true),docs(true)],
  limits:['Modifier un administrateur ou un autre président','Ouvrir le diagnostic technique']},
 admin2:{role:'Administrateur adjoint',intro:'Tu fais tourner l’application quand l’administrateur est absent.',
  start:[alerts(true),['Ouvre le diagnostic une première fois','Pour savoir à quoi ressemble une situation normale'],['Lis « Prendre le relais »','C’est le cœur de ton rôle']],
  topics:[relay,check,join,asks,access('Membre, Instructeur ou Gestionnaire'),report,news(true),fleet,tank,contacts,edit(true),docs(true)],
  limits:['Nommer ou remplacer le président','Modifier un administrateur ou un autre adjoint','Accéder au code et à l’hébergement']}
};
const map=[
 {key:'admin',tone:'purple',role:'Administrateur',line:'Conçoit et maintient l’application',can:['Tous les droits, sur tous les comptes','Seul à nommer le président et un adjoint','Garde le code et l’hébergement']},
 {key:'admin2',tone:'blue',role:'Administrateur adjoint',line:'Prend le relais en l’absence de l’administrateur',can:['Tout ce que fait le président','Diagnostic et suivi des e-mails'],not:'Ne touche ni au président, ni aux administrateurs'},
 {key:'president',tone:'green',role:'Président',line:'Dirige le club',can:['Tout ce que fait le gestionnaire','Nomme les gestionnaires','Contacts du bureau','Bilans, statistiques et historique'],not:'Ne touche pas aux administrateurs'},
 {key:'staff',tone:'teal',role:'Gestionnaire',line:'Fait vivre le club au quotidien',can:['Tout ce que fait l’instructeur','Publie sur le site public et modère','Gère les membres et les instructeurs','Répond aux demandes du site','Met à jour la flotte et la cuve'],not:'Ne touche pas aux rôles supérieurs'},
 {key:'instructor',tone:'orange',role:'Instructeur',line:'Informe et partage',can:['Tout ce que fait le membre','Publie des actualités aux membres','Corrige ses propres publications','Lit et ajoute les documents internes'],not:'Ne gère ni membres, ni flotte, ni cuve'},
 {key:'member',tone:'slate',role:'Membre',line:'Suit la vie du club',can:['Lit, aime et commente les actualités','Répond aux sondages et événements','Note le carburant de ses vols','Consulte flotte, cuve et contacts']}
];
// Chacun reçoit son guide et ceux des rôles qu'il gère. La carte suit la hiérarchie du club :
// l'administrateur voit tout ; le président et l'adjoint voient tout sauf lui ; les autres, leur rôle et ceux du dessous.
const team={admin:['admin2','president','staff','instructor'],admin2:['staff','instructor'],president:['staff','instructor'],staff:['instructor'],instructor:[]};
const seen={admin:map.map(r=>r.key),admin2:['admin2','president','staff','instructor','member'],staff:['staff','instructor','member'],instructor:['instructor','member']};
seen.president=seen.admin2;
// Espaces et tirets insécables : pas de guillemet ni de « e- » seul en fin de ligne.
const tidy=v=>JSON.parse(JSON.stringify(v).replace(/« /g,'«\u00a0').replace(/ ([»:?;])/g,'\u00a0$1').replace(/([Ee])-mail/g,'$1\u2011mail'));
export const guidesFor=role=>tidy({own:role,guides:Object.fromEntries([role,...team[role]].map(r=>[r,guides[r]])),map:map.filter(r=>seen[role].includes(r.key))});
