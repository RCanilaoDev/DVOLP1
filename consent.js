(() => {
  'use strict';
  const config = document.currentScript.dataset;
  const preview = config.preview !== 'false';
  const key = preview ? 'mlav_privacy_preview_v1' : 'mlav_privacy_v1';
  const expiry = 180 * 24 * 60 * 60 * 1000;
  const notice = document.getElementById('mlav-cookie-notice');
  const modal = document.getElementById('mlav-cookie-settings');
  const analytics = document.getElementById('mlav-cookie-analytics');
  const recordings = document.getElementById('mlav-cookie-recordings');
  const recordingRow = document.getElementById('mlav-cookie-recordings-row');
  // Never record the intake page. Preview only simulates the user choices.
  const recordingAvailable = preview || Boolean(config.clarityId && !document.querySelector('#intake, form'));
  recordingRow.hidden = !recordingAvailable;
  if (!preview) document.querySelectorAll('.mlav-cookie-preview').forEach(el => { el.hidden = true; });
  let chosen = null, opener = null, gtmLoaded = false, clarityLoaded = false;
  const noTracking = { analytics: false, recordings: false };
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      if (saved && Number.isFinite(saved.expires) && saved.expires > Date.now() &&
          typeof saved.analytics === 'boolean' && typeof saved.recordings === 'boolean') {
        return { analytics: saved.analytics, recordings: saved.recordings };
      }
    } catch (_) { /* No storage: default to off. */ }
    return null;
  }
  function persist(value) {
    try { localStorage.setItem(key, JSON.stringify({...value, expires: Date.now() + expiry})); }
    catch (_) { /* Current-page choice still works. */ }
  }
  function clearAnalyticsCookies() {
    const domains = ['', location.hostname, '.' + location.hostname];
    document.cookie.split(';').map(v => v.trim().split('=')[0])
      .filter(n => /^(_ga($|_)|_gid$|_gat($|_)|_gcl_)/.test(n))
      .forEach(name => domains.forEach(domain => {
        document.cookie = name+'=; Max-Age=0; Path=/; SameSite=Lax'+(domain?'; Domain='+domain:'');
      }));
  }
  function googleConsent(state, action) {
    window.dataLayer = window.dataLayer || [];
    function gtag(){ window.dataLayer.push(arguments); }
    gtag('consent', action, { analytics_storage: state ? 'granted' : 'denied',
      ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied' });
  }
  function loadGtm() {
    if (gtmLoaded || !/^GTM-[A-Z0-9]+$/.test(config.gtmId || '')) return;
    // Basic consent mode: no Google request until analytics opt-in.
    googleConsent(false, 'default');
    googleConsent(true, 'update');
    window.dataLayer.push({'gtm.start': Date.now(), event:'gtm.js'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(config.gtmId);
    document.head.append(script);
    gtmLoaded = true;
  }
  function loadClarity() {
    if (clarityLoaded || !recordingAvailable || !/^[a-z0-9]+$/i.test(config.clarityId || '')) return;
    window.clarity = window.clarity || function(){ (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(config.clarityId);
    document.head.append(script);
    clarityLoaded = true;
  }
  function apply(value) {
    if (preview) return; // Preserve preview's existing network and form restrictions.
    if (value.analytics) loadGtm();
    if (value.recordings) loadClarity();
    const revokeGtm = gtmLoaded && !value.analytics;
    const revokeClarity = clarityLoaded && !value.recordings;
    // Reload after revocation to remove already-executing vendor scripts.
    if (revokeGtm) { googleConsent(false, 'update'); clearAnalyticsCookies(); }
    if (revokeClarity) window.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'denied'});
    if (revokeGtm || revokeClarity) location.reload();
  }
  function manage(button) {
    opener = button;
    analytics.checked = Boolean(chosen?.analytics);
    recordings.checked = recordingAvailable && Boolean(chosen?.recordings);
    modal.showModal();
    modal.querySelector('[data-consent-action="close"]').focus();
  }
  function save(value) {
    chosen = { analytics: !!value.analytics, recordings: recordingAvailable && !!value.recordings };
    persist(chosen);
    notice.hidden = true;
    if (modal.open) modal.close();
    apply(chosen);
  }
  modal.addEventListener('close', () => {
    if (opener && !opener.closest('[hidden]')) opener.focus();
    else document.querySelector('.mlav-footer-privacy button')?.focus({preventScroll:true});
    opener = null;
  });
  document.querySelectorAll('[data-consent-action]').forEach(button => button.addEventListener('click', () => {
    switch(button.dataset.consentAction) {
      case 'manage': manage(button); break;
      case 'close': modal.close(); break;
      case 'accept': save({ analytics:true, recordings:true }); break;
      case 'reject': case 'dismiss': save(noTracking); break;
      case 'save': save({ analytics:analytics.checked, recordings:recordings.checked }); break;
    }
  }));
  chosen = read();
  notice.hidden = !!chosen;
  if (chosen) apply(chosen);
})();
