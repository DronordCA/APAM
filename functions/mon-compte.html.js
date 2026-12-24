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
  // ASSETS is the static deployment, not an external request. Use the
  // extensionless path to avoid Pages' automatic canonical HTML redirect.
  // Do not forward credentials or query parameters to the static asset.
  const asset=await env.ASSETS.fetch(new Request(new URL('/mon-compte',request.url),{redirect:'error'}));
  if(asset.status!==200)throw Error('Shell indisponible');
  const html=await asset.text();
  if(!html.includes('/assets/apam-v4/app.js?v=')||html.includes('pause-v4.js'))throw Error('Shell incorrect');
  // APP_VERSION is unused by the application module; remove the legacy
  // inline declaration so the compatibility entry can use script-src self.
  return new Response(request.method==='HEAD'?null:html.replace(/<script>const APP_VERSION='[^']*';<\/script>/,''),{status:200,headers});
 }catch{
  return new Response('APAM : connexion temporairement indisponible. Réessayez.',{status:503,headers:{...headers,'Content-Type':'text/plain; charset=utf-8'}});
 }
}
