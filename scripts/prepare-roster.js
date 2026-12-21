// Offline, default dry run. Input must be an explicitly approved JSON array
// containing only ordinary active members' email and display name.
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
export function prepareRoster(rows) {
 if (!Array.isArray(rows)||rows.length>5000) throw Error('Liste invalide (maximum 5000 entrées).');
 const keys=new Set(), clean=[];
 for(let i=0;i<rows.length;i++){
  const row=rows[i],line=i+1;
  if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).sort().join(',')!=='email,name')throw Error('Entrée '+line+' : seuls email et name sont autorisés.');
  if(typeof row.email!=='string'||typeof row.name!=='string')throw Error('Entrée '+line+' : champs invalides.');
  const email=row.email.trim().toLowerCase(),name=row.name.trim();
  if(email.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(email)||email.split('@').length!==2||/[\x00-\x20\x7f]/.test(email)||!name||name.length>100||/[\x00-\x1f\x7f]/.test(name))throw Error('Entrée '+line+' : e-mail ou nom invalide.');
  if(keys.has(email))throw Error('Entrée '+line+' : e-mail en double.');
  keys.add(email);clean.push({email,name});
 }
 const quote=v=>"'"+v.replaceAll("'","''")+"'";
 return {count:clean.length,sql:clean.map(r=>'INSERT INTO legacy_roster(email,name) VALUES('+quote(r.email)+','+quote(r.name)+') ON CONFLICT(email) DO NOTHING;').join('\n')+'\n'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const [, ,input,flag,output,...rest]=process.argv;
  if(!input||rest.length||((flag||output)&&(flag!=='--write'||!output)))throw Error('Usage : node scripts/prepare-roster.js <liste.json> [--write exports/roster.sql]');
  const {count,sql}=prepareRoster(JSON.parse(fs.readFileSync(input,'utf8')));
  if(output){
   const dir=path.resolve('exports'),target=path.resolve(output);
   if(!target.startsWith(dir+path.sep)||path.extname(target)!=='.sql')throw Error('Sortie .sql obligatoire dans exports/ (ignoré par Git).');
   fs.mkdirSync(dir,{recursive:true,mode:0o700});fs.writeFileSync(target,sql,{flag:'wx',mode:0o600});
   console.log(count+' entrées validées. Fichier SQL privé créé ; aucune base modifiée.');
  }else console.log(count+' entrées validées. Simulation seulement ; aucune donnée exportée ni base modifiée.');
 }catch(e){console.error('Migration refusée : '+(e instanceof SyntaxError?'JSON invalide.':e.code?'Erreur fichier.':e.message));process.exitCode=1;}
}
