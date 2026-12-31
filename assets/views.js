// Aggregate only. Never send a query string, referrer or session cookie.
if (typeof location !== 'undefined' && ['aeroclubapam.fr','www.aeroclubapam.fr','apam-v4-preview.pages.dev'].includes(location.hostname)
    && navigator.doNotTrack !== '1' && !navigator.globalPrivacyControl) {
  const page = location.pathname.replace(/^\//,'').replace(/\.html$/,'') || 'index';
  if (/^(index|activite|tarifs|contact|devenir-pilote|install|cookies|confidentialite|cgu|mentions-legales)$/.test(page)) {
    const countView = () => {
      if (document.hidden || document.prerendering) return;
      document.removeEventListener('visibilitychange',countView);
      fetch('/api/v4/public/view',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({page})}).catch(()=>{});
    };
    document.addEventListener('visibilitychange',countView);
    countView();
  }
}
