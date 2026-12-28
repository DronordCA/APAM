import {mkdirSync,copyFileSync,appendFileSync} from 'node:fs';
// Never called by the public or production build. Fixed allowlist, no member data.
export function assemblePrototype(out){
 const dest=out+'/prototype-apam';
 mkdirSync(dest,{recursive:true});
 for(const file of ['poster-038.webp','poster-092.webp','poster-146.webp','index.html','site.css','site.js','studio-0.webp','studio-1.webp','studio-2.webp','studio-3.webp','studio-4.webp','detail-4.webp','detail-0.webp','detail-1.webp','detail-2.webp','detail-3.webp','studio-credits.txt','studio.css','studio.html','studio.js','visite.mp4','hangar.html','detail-172.webp','detail-200.webp','studio-172.webp','studio-200.webp'])copyFileSync('prototypes/apam/'+file,dest+'/'+file);
 mkdirSync(dest+'/frames');
 for(let i=0;i<40;i++)copyFileSync('prototypes/apam/frames/'+i+'.webp',dest+'/frames/'+i+'.webp');
 appendFileSync(out+'/_headers', '\n/prototype-apam/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache, must-revalidate\n  Content-Security-Policy: default-src \'self\'; script-src \'self\'; style-src \'self\'; img-src \'self\'; font-src \'self\'; connect-src https://apam-v4-preview.pages.dev/prototype-apam/visite.mp4; media-src \'self\' blob:; object-src \'none\'; base-uri \'none\'; frame-ancestors \'none\'; form-action \'none\'\n');
}
