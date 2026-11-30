// A single tiny 320x50 banner in a strip at the very bottom of the screen, well away from the tapping area
// (accidental taps on ads are against ad network rules). Does nothing until js/ads-config.js has an ID.
(function () {
  'use strict';
  const cfg = window.HTS_ADS || {};
  const bar = document.getElementById('adbar');
  if (!bar || !/^ca-pub-\d{10,20}$/.test(cfg.client || '') || !/^\d{6,20}$/.test(cfg.slot || '')) return;
  const ins = document.createElement('ins');
  ins.className = 'adsbygoogle';
  ins.style.cssText = 'display:inline-block;width:320px;height:50px';
  ins.dataset.adClient = cfg.client; ins.dataset.adSlot = cfg.slot;
  bar.querySelector('.adslot').appendChild(ins);
  const s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cfg.client)}`;
  document.head.appendChild(s);
  (window.adsbygoogle = window.adsbygoogle || []).push({});
  bar.hidden = false;
  const app = document.getElementById('app'); if (app) app.classList.add('with-ad');
})();
