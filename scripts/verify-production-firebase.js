// Firebase Auth est isolé de la préproduction et du projet historique.
// Le numéro ci-dessous est celui communiqué depuis la console du club.
export const PROD_ID='apam-v4-production';
export const PROD_NUMBER='555049301732';

export async function verifyProductionFirebase(env,fetcher=fetch){
 if(env.APAM_ENV!=='production'||env.FIREBASE_PROJECT_ID!==PROD_ID)
  throw Error('Environnement ou identifiant Firebase de production incorrect.');
 if(typeof env.FIREBASE_API_KEY!=='string'||!env.FIREBASE_API_KEY.trim())
  throw Error('Clé Firebase de production absente.');
 let info;
 try{
  const url=new URL('https://identitytoolkit.googleapis.com/v1/projects');
  url.searchParams.set('key',env.FIREBASE_API_KEY.trim());
  const res=await fetcher(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(10000)});
  if(!res.ok)throw Error();
  info=await res.json();
 }catch{
  // Ne jamais journaliser la requête (qui contient la clé), la réponse ou les erreurs du réseau.
  throw Error('Vérification du projet Firebase indisponible.');
 }
 if(info?.projectId!==PROD_ID&&info?.projectId!==PROD_NUMBER)
  throw Error('La clé Firebase ne correspond pas au projet de production attendu.');
}
