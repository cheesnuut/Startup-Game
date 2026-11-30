// Ads, kept well away from the tapping area (accidental taps on ads are against ad network rules):
//  - a tiny 320x50 strip under the top bar, on every screen;
//  - on wide screens only, a 160x600 rail on each side of the game.
// Nothing loads until js/ads-config.js has a publisher ID and slot numbers.
(function () {
  'use strict';
  const cfg = window.HTS_ADS || {};
  if (!/^ca-pub-\d{10,20}$/.test(cfg.client || '')) return;
  const okSlot = (v) => /^\d{6,20}$/.test(v || '');
  const unit = (box, slot, w, h) => {
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle'; ins.style.cssText = `display:inline-block;width:${w}px;height:${h}px`;
    ins.dataset.adClient = cfg.client; ins.dataset.adSlot = slot;
    box.appendChild(ins); (window.adsbygoogle = window.adsbygoogle || []).push({});
  };
  let any = false;
  const bar = document.getElementById('adbar');
  if (bar && okSlot(cfg.slot)) {
    bar.hidden = false; unit(bar.querySelector('.adslot'), cfg.slot, 320, 50); any = true;
    const app = document.getElementById('app'); if (app) app.classList.add('with-ad');
  }
  const rails = [...document.querySelectorAll('.adrail')];
  if (rails.length && okSlot(cfg.sideSlot) && window.matchMedia('(min-width: 1200px)').matches) {
    for (const r of rails) { r.hidden = false; unit(r.querySelector('.adslot'), cfg.sideSlot, 160, 600); }
    document.body.classList.add('with-rails'); any = true;
  }
  if (!any || document.querySelector('script[src*="adsbygoogle.js"]')) return; // the page already loads Google's script in <head>
  const s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.client)}`;
  document.head.appendChild(s);
})();
