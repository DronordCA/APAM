import shell from '../scripts/generated-shell.js';
// Compatibility with installed APAM web apps. Do not redirect the historical
// launch URL: the older bridge worker falls back to cached HTML on a non-2xx
// navigation response (including an opaque manual redirect).
export async function onRequest({request,env}){
 const headers={
  'Content-Type':'text/html; charset=utf-8',
  'Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff',
  'X-Robots-Tag':'noindex',
  'Referrer-Policy':'strict-origin-when-cross-origin',
  'Permissions-Policy':'geolocation=(), microphone=()',
  'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'; worker-src 'self'; manifest-src 'self'"
 };
 if(!['GET','HEAD'].includes(request.method))return new Response('Méthode non autorisée.',{status:405,headers:{...headers,Allow:'GET, HEAD','Content-Type':'text/plain; charset=utf-8'}});
 try{
  // The build embeds the exact environment-specific shell in this Function.
  // No asset-binding fetch, no canonical URL redirect, no cookies forwarded.
  const html=shell;
  if(!/\/assets\/apam-v4\/(?:[a-f0-9]{16}\/)?app\.js\?v=/.test(html)||html.includes('pause-v4.js'))throw Error('Shell incorrect');
  // APP_VERSION is unused by the application module; remove the legacy
  // inline declaration so the compatibility entry can use script-src self.
  return new Response(request.method==='HEAD'?null:html.replace(/<script>const APP_VERSION='[^']*';<\/script>/,''),{status:200,headers});
 }catch{
  return new Response('APAM : connexion temporairement indisponible. Réessayez.',{status:503,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
 }
}
