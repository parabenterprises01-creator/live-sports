/* DPLS · YouTube लाइव्ह बटण · Parab Enterprises
   लाइव्ह पानावर "YouTube वर लाइव्ह पाहा" बटण आणि ॲडमिनमध्ये चॅनेल लिंक सेटिंग.
   स्वतंत्र फाईल, त्यामुळे index.html मध्ये फक्त एक <script> ओळ लागते. */
(function () {
  'use strict';
  if (typeof render !== 'function' || typeof renderLive !== 'function' || window.DPLSYT) return;

  /* फक्त youtube.com वरची चॅनेल लिंक चालते: /@नाव, /channel/ID, /c/नाव */
  function cleanYT(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    var x;
    try { x = new URL(u); } catch (e) { return null; }
    var h = x.hostname.toLowerCase();
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].indexOf(h) < 0) return null;
    var m = x.pathname.match(/^\/(@[A-Za-z0-9._-]{3,30}|channel\/UC[A-Za-z0-9_-]{22}|c\/[A-Za-z0-9._-]{1,100})\/?/);
    if (!m) return null;
    return 'https://www.youtube.com/' + m[1];
  }
  function esc2(t) { return typeof esc === 'function' ? esc(t) : String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function chan() {
    var c = (typeof cfg === 'object' && cfg) || {};
    return { pe: cleanYT(c.ytPE) || '', dpls: cleanYT(c.ytDPLS) || '' };
  }
  var RED = 'display:flex;align-items:center;justify-content:center;gap:10px;width:100%;margin:10px 0;padding:13px;border-radius:14px;background:#E02A2A;color:#fff;font-weight:800;font-size:18px;text-decoration:none';
  var PLAY = '<svg width="28" height="20" viewBox="0 0 28 20" aria-hidden="true"><rect width="28" height="20" rx="5" fill="#fff"/><path d="M11 5l8 5-8 5z" fill="#E02A2A"/></svg>';
  function liveBtn(c) {
    var h = '<a class="ytbtn" href="' + esc2(c.pe + '/live') + '" target="_blank" rel="noopener noreferrer" style="' + RED + '">' + PLAY + 'YouTube वर लाइव्ह पाहा</a>';
    if (c.dpls) h += '<a class="ytbtn" href="' + esc2(c.dpls + '/live') + '" target="_blank" rel="noopener noreferrer" style="' + RED + ';background:#0B1F4B">' + PLAY + 'DPLS चॅनेलवर लाइव्ह पाहा</a>';
    return h + '<div class="m" style="text-align:center;font-size:13px;margin:-4px 0 8px">दाबल्यावर Parab Enterprises चे YouTube चॅनेल उघडेल</div>';
  }
  function offCard(c) {
    return '<div class="white" style="text-align:center"><b style="font-size:18px">आमचे YouTube चॅनेल</b><div class="m" style="margin:4px 0 6px">जुने सामने आणि पुढचे लाइव्ह इथे पाहा</div>' +
      '<a class="ytbtn" href="' + esc2(c.pe) + '" target="_blank" rel="noopener noreferrer" style="' + RED + '">' + PLAY + 'YouTube चॅनेल उघडा</a></div>';
  }

  var origLive = renderLive;
  renderLive = function () {
    var h = origLive.apply(this, arguments);
    try {
      var c = chan();
      if (!c.pe) return h;
      var any = (typeof live !== 'undefined' ? live : []).some(function (t) { return (t.light ? t.started : t.inn && t.inn.length) && (typeof inT !== 'function' || inT(t)); });
      if (!any) return h + offCard(c);
      var w = h.indexOf('<div class="white"');
      var a = w < 0 ? -1 : h.indexOf('<div class="adbig', w);
      return a < 0 ? h + liveBtn(c) : h.slice(0, a) + liveBtn(c) + h.slice(a);
    } catch (e) { return h; }
  };

  if (typeof adminAds === 'function') {
    var origAds = adminAds;
    adminAds = function () {
      var h = origAds.apply(this, arguments), c = (typeof cfg === 'object' && cfg) || {};
      return h + '<div class="white"><b style="font-size:17px">YouTube चॅनेल लिंक</b>' +
        '<div class="m" style="font-size:14px">लाइव्ह पानावर "YouTube वर लाइव्ह पाहा" बटण याच लिंकवर जाते. रिकामे ठेवले तर बटण दिसत नाही.</div>' +
        '<label>Parab Enterprises चॅनेल<input id="ytPE" placeholder="https://www.youtube.com/@..." value="' + esc2(c.ytPE || '') + '"></label>' +
        '<label>DPLS चॅनेल (असल्यास)<input id="ytDPLS" placeholder="https://www.youtube.com/@..." value="' + esc2(c.ytDPLS || '') + '"></label>' +
        '<button class="big" onclick="DPLSYT.save()">YouTube लिंक सेव्ह करा</button></div>';
    };
  }

  function save() {
    var a = document.getElementById('ytPE'), b = document.getElementById('ytDPLS');
    var pe = cleanYT(a && a.value), dp = cleanYT(b && b.value);
    if (pe === null || dp === null) { alertBox('YouTube चॅनेलची लिंक बरोबर नाही. उदा. https://www.youtube.com/@ParabEnterprises'); return; }
    if (!window.FB || !window.FB.set) { alertBox('इंटरनेट/लॉगिन तपासा आणि पुन्हा प्रयत्न करा.'); return; }
    window.FB.set('config', 'app', Object.assign({}, cfg, { ytPE: pe, ytDPLS: dp })).then(function () {
      cfg = Object.assign(cfg, { ytPE: pe, ytDPLS: dp });
      alertBox(pe ? 'YouTube लिंक सेव्ह झाली.' : 'YouTube लिंक काढली. बटण आता दिसणार नाही.');
      render();
    }).catch(function (e) { typeof err === 'function' ? err(e) : alertBox('सेव्ह झाले नाही.'); });
  }

  window.DPLSYT = { save: save, cleanYT: cleanYT };
})();
