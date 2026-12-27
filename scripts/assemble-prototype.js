import {mkdirSync,copyFileSync,appendFileSync} from 'node:fs';
// Never called by the public or production build. Fixed allowlist, no member data.
export function assemblePrototype(out){
 const dest=out+'/prototype-apam';
 mkdirSync(dest,{recursive:true});
 for(const file of ['152.webp','172.webp','200.webp','doors.webp','hangar.webp','index.html','site.css','site.js'])copyFileSync('prototypes/apam/'+file,dest+'/'+file);
 appendFileSync(out+'/_headers', '\n/prototype-apam/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache, must-revalidate\n  Content-Security-Policy: default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\'; font-src \'self\'; connect-src \'none\'; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'none\'\n');
}
