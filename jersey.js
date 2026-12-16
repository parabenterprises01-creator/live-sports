/* DPLS जर्सी डिझाइन · Parab Enterprises
   खेळाडू, संघ आणि कोणताही खरेदीदार आपली जर्सी डिझाइन करू शकतो.
   सगळे काम फोनवरच होते: सर्व्हरवर काहीही पाठवले किंवा साठवले जात नाही.
   DPLS किंवा परब एंटरप्रायझेस यापैकी एक लोगो बंधनकारक आहे; कोणता आणि त्याची जागा निवडता येते.
   index.html मध्ये फक्त एक <script> ओळ लागते. */
(function () {
  'use strict';
  if (window.DPLSJersey) return;

  var KEY = 'dpls_jersey_v1';
  var APPC = (typeof COLORS !== 'undefined' && COLORS) ? COLORS.map(function (c) { return c[0]; }) : [];
  var PAL = ['#0B1F4B', '#142E66', '#FFFFFF', '#1A1A1A', '#F2A541', '#7A1F2B', '#5BB8F0', '#9AA5B1'].concat(APPC)
    .filter(function (c, i, a) { return a.indexOf(c) === i; });
  var TXT = ['#FFFFFF', '#1A1A1A', '#F2A541', '#0B1F4B'];
  var TPL = [['plain', 'साधा'], ['hoops', 'आडवे पट्टे'], ['pins', 'उभे पट्टे'], ['sleeve', 'वेगळ्या बाह्या'],
    ['sash', 'तिरका पट्टा'], ['side', 'बाजूचे पट्टे'], ['yoke', 'खांद्यावर रंग']];
  var POS = [['fl', 'पुढे · छातीवर डावीकडे'], ['fr', 'पुढे · छातीवर उजवीकडे'], ['fc', 'पुढे · मध्यभागी खाली'],
    ['bt', 'मागे · कॉलरखाली'], ['bb', 'मागे · नंबरखाली'], ['sL', 'डावी बाही'], ['sR', 'उजवी बाही']];
  var POSOK = POS.map(function (p) { return p[0]; });
  // इतर कंपन्यांची/लीगची नावे जर्सीवर छापता येत नाहीत
  var BRANDS = ['nike', 'adidas', 'puma', 'reebok', 'asics', 'underarmour', 'newbalance', 'fila', 'yonex', 'ipl', 'bcci', 'icc',
    'dream11', 'mumbaiindians', 'chennaisuperkings', 'royalchallengers', 'kolkataknightriders', 'sunrisers', 'rajasthanroyals',
    'delhicapitals', 'punjabkings', 'gujarattitans', 'lucknowsupergiants', 'आयपीएल', 'बीसीसीआय', 'नायकी', 'नाइकी', 'आदिदास',
    'अदिदास', 'प्युमा', 'प्यूमा', 'रिबॉक'];

  var DEF = { tpl: 'plain', c1: '#0B1F4B', c2: '#F2A541', tc: '#FFFFFF', team: '', sp: '', name: '', num: '10', logo: null, dpos: 'fl', brand: 'dpls', neck: 'round', slv: 'half', size: 'M', list: '', tsrc: '' };
  var SIZES = ['S', 'M', 'L', 'XL', 'XXL'];
  var SZCH = { S: '36″', M: '38″', L: '40″', XL: '42″', XXL: '44″' };
  var BRANDS_OK = ['dpls', 'pe'];
  var NECK = [['round', 'गोल गळा (कॉलर नाही)'], ['v', 'V गळा'], ['polo', 'कॉलर (पोलो)']];
  var SLV = [['half', 'हाफ बाही'], ['full', 'फुल बाही']];
  function okOf(list, v) { return list.some(function (x) { return x[0] === v; }); }
  var D = load();
  var photo = null, ph = { z: 1, x: 0, y: 0 };      // फोटो फक्त या पानाच्या स्मृतीत, कधीही साठवला जात नाही
  var mode = 'design', el = null, opts = {}, dplsLogo = null, peLogo = null, uidN = 0, busy = false;

  /* ---------- छोटी साधने ---------- */
  function load() {
    var d = {};
    try { d = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { d = {}; }
    var o = {}; Object.keys(DEF).forEach(function (k) { o[k] = (d[k] === undefined || d[k] === null) ? DEF[k] : d[k]; });
    if (POSOK.indexOf(o.dpos) < 0) o.dpos = 'fl';
    if (BRANDS_OK.indexOf(o.brand) < 0) o.brand = 'dpls';
    if (!okOf(NECK, o.neck)) o.neck = 'round';
    if (!okOf(SLV, o.slv)) o.slv = 'half';
    if (SIZES.indexOf(o.size) < 0) o.size = 'M';
    return o;
  }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(D)); }
    catch (e) { try { var c = Object.assign({}, D, { logo: null }); localStorage.setItem(KEY, JSON.stringify(c)); } catch (x) {} }
  }
  function e(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(id) { return document.getElementById(id); }
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9ऀ-ॿ]/g, ''); }
  function banned(s) { var n = norm(s); return !!n && BRANDS.some(function (b) { return n.indexOf(b) >= 0; }); }
  function clean(s) { return banned(s) ? '' : String(s || ''); }
  function flash(t) { if (typeof alertBox === 'function') alertBox(t); }
  function isHex(c) { return /^#[0-9A-Fa-f]{6}$/.test(c); }
  function teams() {
    var out = [];
    ((typeof tours !== 'undefined' && tours) || []).forEach(function (t) {
      (t.teams || []).forEach(function (m, i) { if (m && m.name) out.push({ key: t.id + '|' + i, name: m.name, color: m.color, players: m.players || '', tour: (t.name || '') + (t.year ? ' ' + t.year : '') }); });
    });
    return out;
  }
  function parseList(txt) {
    return String(txt || '').split(/\n/).map(function (l) {
      l = l.trim(); if (!l) return null;
      var size = '', zm = l.match(/[\s,\-–:]+(XXL|2XL|XL|L|M|S)\s*$/i);
      if (zm) { size = zm[1].toUpperCase() === '2XL' ? 'XXL' : zm[1].toUpperCase(); l = l.slice(0, zm.index).trim(); }
      var m = l.match(/^(.*?)[\s,\-–:]*(\d{1,2})\s*$/), name = l, num = '';
      if (m && m[1].trim()) { name = m[1].trim(); num = m[2]; }
      name = name.replace(/[,\-–:]+$/, '').trim().slice(0, 14);
      return { name: name, num: num, size: size || 'M', szDef: !size, bad: banned(name) };
    }).filter(Boolean).slice(0, 40);
  }

  /* ---------- DPLS लोगो (बंधनकारक) ---------- */
  function getDplsLogo() {
    if (!peLogo) { try { var im = document.querySelector('img[alt="Parab Enterprises लोगो"]'); if (im && /^data:image\/(jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(im.src)) peLogo = im.src; } catch (x) {} }
    if (dplsLogo || !window.fetch) return;
    fetch('icon-192.png').then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res) { var f = new FileReader(); f.onload = function () { res(f.result); }; f.readAsDataURL(b); });
    }).then(function (u) { if (/^data:image\//.test(u)) { dplsLogo = u; refresh(); } }).catch(function () {});
  }
  function badge(x, y, s, brand) {
    if (brand === 'pe') {   // परब एंटरप्रायझेस: पांढऱ्या पट्टीवर रुंद लोगो
      var w = s * 1.5, h = s, bx = x - (w - s) / 2;
      var p = '<g class="dpls-logo brand-pe"><rect x="' + bx + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (s / 6) + '" fill="#FFFFFF" stroke="#0B1F4B" stroke-width="1.5"/>';
      if (peLogo) p += '<image href="' + peLogo + '" x="' + (bx + 2) + '" y="' + (y + 2) + '" width="' + (w - 4) + '" height="' + (h - 4) + '" preserveAspectRatio="xMidYMid meet"/>';
      else p += '<text x="' + (x + s / 2) + '" y="' + (y + s * 0.6) + '" text-anchor="middle" font-size="' + (s * 0.26) + '" font-weight="800" fill="#0B1F4B" font-family="sans-serif">PARAB</text>';
      return p + '</g>';
    }
    var g = '<g class="dpls-logo brand-dpls"><rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" rx="' + (s / 6) + '" fill="#0B1F4B" stroke="#F2A541" stroke-width="1.5"/>';
    if (dplsLogo) g += '<image href="' + dplsLogo + '" x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" preserveAspectRatio="xMidYMid meet"/>';
    else g += '<text x="' + (x + s / 2) + '" y="' + (y + s * 0.62) + '" text-anchor="middle" font-size="' + (s * 0.32) + '" font-weight="800" fill="#F2A541" font-family="sans-serif">DPLS</text>';
    return g + '</g>';
  }

  /* ---------- जर्सीचे चित्र (SVG) ---------- */
  function fit(txt, size, max) { var est = Array.from(txt).length * size * 0.6; return est > max ? ' textLength="' + max + '" lengthAdjust="spacingAndGlyphs"' : ''; }
  function txt(t, x, y, size, max, col, wt, extra) {
    if (!t) return '';
    return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + size + '" font-weight="' + (wt || 800) + '" fill="' + col +
      '" font-family="Mukta,\'Noto Sans Devanagari\',sans-serif"' + fit(t, size, max) + (extra || '') + '>' + e(t) + '</text>';
  }
  function full(d) { return d && d.slv === 'full'; }
  function neckOf(d) { return d && okOf(NECK, d.neck) ? d.neck : 'round'; }
  // गळ्याची रेषा: उजवीकडून (204,40) डावीकडे (96,40)
  function neckPath(d, back) {
    var n = neckOf(d);
    if (back) return 'Q150,56 96,40';
    if (n === 'v') return 'L150,96 L96,40';
    if (n === 'polo') return 'Q150,62 96,40';
    return 'Q150,76 96,40';
  }
  function shirt(back, d) {
    var L = full(d) ? 'L58,54 L22,120 L10,264 L44,268 L74,126' : 'L58,54 L18,98 L48,132 L74,112';
    var R = full(d) ? 'L226,126 L256,268 L290,264 L278,120 L242,54' : 'L226,112 L252,132 L282,98 L242,54';
    return 'M96,40 ' + L + ' L74,322 L226,322 ' + R + ' L204,40 ' + neckPath(d, back) + ' Z';
  }
  // गळा आणि बाह्यांच्या कडा
  function trims(d, back, c2, tc) {
    var n = neckOf(d), t = '';
    if (back) {
      t += '<path d="M96,40 Q150,56 204,40" stroke="' + c2 + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
      if (n === 'polo') t += '<path d="M98,37 Q150,52 202,37" stroke="' + c2 + '" stroke-width="10" fill="none" stroke-linecap="round"/>';
    } else if (n === 'v') {
      t += '<path d="M96,40 L150,96 L204,40" stroke="' + c2 + '" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    } else if (n === 'polo') {
      t += '<rect class="dj-placket" x="143" y="60" width="14" height="66" rx="3" fill="none" stroke="' + c2 + '" stroke-width="3"/>' +
        '<circle cx="150" cy="80" r="3.2" fill="' + tc + '" stroke="#000" stroke-opacity=".3"/><circle cx="150" cy="104" r="3.2" fill="' + tc + '" stroke="#000" stroke-opacity=".3"/>' +
        '<polygon class="dj-collar" points="96,38 150,61 128,86 88,56" fill="' + c2 + '" stroke="#000" stroke-opacity=".25" stroke-width="1.5" stroke-linejoin="round"/>' +
        '<polygon class="dj-collar" points="204,38 150,61 172,86 212,56" fill="' + c2 + '" stroke="#000" stroke-opacity=".25" stroke-width="1.5" stroke-linejoin="round"/>';
    } else {
      t += '<path d="M96,40 Q150,76 204,40" stroke="' + c2 + '" stroke-width="7" fill="none" stroke-linecap="round"/>';
    }
    if (!full(d)) t += '<line x1="20" y1="100" x2="48" y2="130" stroke="' + c2 + '" stroke-width="6"/><line x1="280" y1="100" x2="252" y2="130" stroke="' + c2 + '" stroke-width="6"/>';
    return t;
  }
  // बाहीवरील लोगोची जागा (फुल बाहीत थोडी खाली)
  function slvX(d, left) { return full(d) ? (left ? 30 : 244) : (left ? 39 : 235); }
  function slvY(d) { return full(d) ? 130 : 84; }
  // कॉलर असेल तर छातीवरील लोगो थोडा खाली
  function chestY(d) { return neckOf(d) === 'polo' ? 94 : 84; }
  function tplShapes(t, c) {
    var r = function (x, y, w, h) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; };
    switch (t) {
      case 'hoops': return r(0, 236, 300, 14) + r(0, 266, 300, 14) + r(0, 296, 300, 14);
      case 'pins': return r(104, 0, 10, 340) + r(186, 0, 10, 340);
      case 'sleeve': return r(0, 0, 74, 340) + r(226, 0, 74, 340);
      case 'sash': return '<polygon points="62,40 104,40 262,330 220,330" fill="' + c + '"/>';
      case 'side': return r(74, 0, 20, 340) + r(206, 0, 20, 340);
      case 'yoke': return '<path d="M0,0 L300,0 L300,92 Q150,124 0,92 Z" fill="' + c + '"/>';
      default: return '';
    }
  }
  // d: डिझाइन, side: 'f' | 'b', o: { head, w, h, name, num }
  function svg(d, side, o) {
    o = o || {};
    var id = 'dj' + (++uidN), back = side === 'b';
    var c1 = isHex(d.c1) ? d.c1 : DEF.c1, c2 = isHex(d.c2) ? d.c2 : DEF.c2, tc = isHex(d.tc) ? d.tc : DEF.tc;
    var vb = o.head ? '0 -130 300 470' : '0 0 300 340';
    var size = o.w ? ' width="' + o.w + '" height="' + o.h + '"' : '';
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '"' + size + ' role="img" aria-label="' + (back ? 'जर्सी मागची बाजू' : 'जर्सी पुढची बाजू') + '">' +
      '<defs><clipPath id="' + id + 'c"><path d="' + shirt(back, d) + '"/></clipPath>' +
      '<linearGradient id="' + id + 'g" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".22" stop-color="#fff" stop-opacity=".08"/>' +
      '<stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs>' +
      '<g clip-path="url(#' + id + 'c)"><rect x="0" y="0" width="300" height="340" fill="' + c1 + '"/>' + tplShapes(d.tpl, c2) +
      (full(d) ? '<line class="dj-cuff" x1="4" y1="252" x2="52" y2="258" stroke="' + c2 + '" stroke-width="10"/><line class="dj-cuff" x1="296" y1="252" x2="248" y2="258" stroke="' + c2 + '" stroke-width="10"/>' : '') +
      '<rect x="0" y="0" width="300" height="340" fill="url(#' + id + 'g)"/></g>' +
      trims(d, back, c2, tc) +
      '<path d="' + shirt(back, d) + '" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="2"/>';
    var p = d.dpos;
    if (!back) {
      s += txt(clean(d.team), 150, 160, 26, 132, tc);
      s += txt(clean(d.sp), 150, 204, 17, 124, tc, 700, ' opacity=".92"');
      if (d.logo) {
        var lx = p === 'fr' ? 92 : 172;
        s += '<image href="' + e(d.logo) + '" x="' + lx + '" y="' + chestY(d) + '" width="36" height="36" preserveAspectRatio="xMidYMid meet"/>';
      }
      if (p === 'fl') s += badge(92, chestY(d), 36, d.brand);
      if (p === 'fr') s += badge(172, chestY(d), 36, d.brand);
      if (p === 'fc') s += badge(132, 240, 36, d.brand);
      if (p === 'sL') s += badge(slvX(d, true), slvY(d), 26, d.brand);
      if (p === 'sR') s += badge(slvX(d, false), slvY(d), 26, d.brand);
    } else {
      var nm = o.name !== undefined ? o.name : d.name, nu = o.num !== undefined ? o.num : d.num;
      s += txt(clean(nm), 150, 106, 24, 132, tc);
      s += txt(String(nu || '').replace(/\D/g, '').slice(0, 2), 150, 232, 96, 124, tc);
      if (p === 'bt') s += badge(136, 50, 28, d.brand);
      if (p === 'bb') s += badge(132, 262, 36, d.brand);
      if (p === 'sL') s += badge(slvX(d, false), slvY(d), 26, d.brand);
      if (p === 'sR') s += badge(slvX(d, true), slvY(d), 26, d.brand);
    }
    if (o.head) {
      if (photo) {
        var r = 68, base = 2 * r * ph.z, ar = photo.w / photo.h;
        var w = ar >= 1 ? base * ar : base, h = ar >= 1 ? base : base / ar;
        var x = 150 - w / 2 + ph.x, y = -32 - h / 2 + ph.y;
        s += '<clipPath id="' + id + 'h"><circle cx="150" cy="-32" r="' + r + '"/></clipPath>' +
          '<g clip-path="url(#' + id + 'h)"><image href="' + photo.url + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" preserveAspectRatio="none"/></g>' +
          '<circle cx="150" cy="-32" r="' + r + '" fill="none" stroke="#fff" stroke-width="4"/>';
      } else {
        s += '<circle cx="150" cy="-32" r="68" fill="#23468C" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/>' +
          '<text x="150" y="-22" text-anchor="middle" font-size="22" fill="#fff" font-family="Mukta,sans-serif">📷 फोटो</text>';
      }
    }
    return s + '</svg>';
  }

  /* ---------- चित्रे फोनवरच लहान करणे ---------- */
  function readImg(file, max, cb) {
    if (!file || !/^image\//.test(file.type || '')) { flash('फक्त फोटो (चित्र) निवडा.'); return; }
    var url = URL.createObjectURL(file), im = new Image();
    im.onload = function () {
      var k = Math.min(1, max / Math.max(im.width, im.height)), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var cx = cv.getContext('2d'); cx.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url);
      var out = cv.toDataURL('image/png');
      if (out.length > 90000) out = cv.toDataURL('image/jpeg', 0.82);
      cb(out, w, h);
    };
    im.onerror = function () { URL.revokeObjectURL(url); flash('हा फोटो उघडता आला नाही. दुसरा फोटो निवडा.'); };
    im.src = url;
  }
  function pickLogo(inp) { var f = inp.files && inp.files[0]; inp.value = ''; readImg(f, 160, function (u) { D.logo = u; store(); draw(); }); }
  function pickPhoto(inp) { var f = inp.files && inp.files[0]; inp.value = ''; readImg(f, 420, function (u, w, h) { photo = { url: u, w: w, h: h }; ph = { z: 1, x: 0, y: 0 }; draw(); }); }

  /* ---------- PNG बनवणे आणि पाठवणे ---------- */
  function svgImg(str) {
    return new Promise(function (res, rej) {
      var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(str);
    });
  }
  function canvasOf(w, h, title) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var c = cv.getContext('2d'); c.fillStyle = '#0B1F4B'; c.fillRect(0, 0, w, h);
    c.textAlign = 'center'; c.fillStyle = '#F2A541'; c.font = '800 34px Mukta, sans-serif';
    if (title) c.fillText(title, w / 2, 50);
    return { cv: cv, c: c };
  }
  function foot(k) {
    var c = k.c, w = k.cv.width, h = k.cv.height;
    c.textAlign = 'right'; c.fillStyle = '#C3CEE6'; c.font = '600 18px Mukta, sans-serif';
    c.fillText('DPLS · Digambar Parab Live Sports', w - 20, h - 18);
  }
  function makePng() {
    var title = clean(D.team) || 'DPLS जर्सी';
    if (mode === 'team') {
      var L = parseList(D.list); if (!L.length) return Promise.reject('list');
      var cols = 4, tw = 220, th = 249, rows = Math.ceil(L.length / cols);
      var k = canvasOf(cols * (tw + 10) + 30, 90 + rows * (th + 46) + 40, title);
      return Promise.all(L.map(function (p) { return svgImg(svg(D, 'b', { w: tw, h: th, name: p.name, num: p.num })); })).then(function (ims) {
        ims.forEach(function (im, i) {
          var x = 20 + (i % cols) * (tw + 10), y = 80 + Math.floor(i / cols) * (th + 46);
          k.c.drawImage(im, x, y, tw, th);
          k.c.textAlign = 'center'; k.c.fillStyle = '#F4F7F5'; k.c.font = '700 20px Mukta, sans-serif';
          k.c.fillText((L[i].bad ? '' : L[i].name) + (L[i].num ? ' · ' + L[i].num : ''), x + tw / 2, y + th + 28);
        });
        foot(k); return k;
      });
    }
    if (mode === 'try') {
      var k2 = canvasOf(640, 860, title);
      return svgImg(svg(D, 'f', { head: true, w: 480, h: 752 })).then(function (im) { k2.c.drawImage(im, 80, 70, 480, 752); foot(k2); return k2; });
    }
    var k3 = canvasOf(1000, 640, title);
    return Promise.all([svgImg(svg(D, 'f', { w: 440, h: 499 })), svgImg(svg(D, 'b', { w: 440, h: 499 }))]).then(function (ims) {
      k3.c.drawImage(ims[0], 40, 80, 440, 499); k3.c.drawImage(ims[1], 520, 80, 440, 499);
      k3.c.textAlign = 'center'; k3.c.fillStyle = '#C3CEE6'; k3.c.font = '700 22px Mukta, sans-serif';
      k3.c.fillText('पुढची बाजू', 260, 606); k3.c.fillText('मागची बाजू', 740, 606);
      foot(k3); return k3;
    });
  }
  function save(share) {
    if (busy) return; busy = true; draw();
    makePng().then(function (k) {
      return new Promise(function (res) { k.cv.toBlob(res, 'image/png'); });
    }).then(function (blob) {
      busy = false; draw();
      if (!blob) throw 'blob';
      var file = null;
      try { file = new File([blob], 'dpls-jersey.png', { type: 'image/png' }); } catch (x) { file = null; }
      if (share && file && navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: 'DPLS जर्सी' }).catch(function () {});
      }
      var a = document.createElement('a'), u = URL.createObjectURL(blob);
      a.href = u; a.download = 'dpls-jersey.png'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(u); }, 4000);
      if (share) flash('फोटो फोनमध्ये सेव्ह झाला. आता तो WhatsApp वर पाठवता येईल.');
    }).catch(function (x) {
      busy = false; draw();
      flash(x === 'list' ? 'आधी खेळाडूंची यादी टाका.' : 'फोटो बनवता आला नाही. पुन्हा प्रयत्न करा.');
    });
  }

  /* ---------- स्क्रीन ---------- */
  function sw(field, list, cur) {
    return '<div class="sw">' + list.map(function (c) {
      return '<button type="button" aria-label="रंग ' + c + '" class="' + (c === cur ? 'on' : '') + '" style="background:' + c + ';border-color:' + (c === cur ? '#fff' : (c === '#FFFFFF' ? '#9AA5B1' : 'transparent')) + '" onclick="DPLSJersey._set(\'' + field + '\',\'' + c + '\')"></button>';
    }).join('') + '<label class="djcp" aria-label="दुसरा रंग निवडा"><input type="color" value="' + (isHex(cur) ? cur : '#000000') + '" onchange="DPLSJersey._set(\'' + field + '\',this.value.toUpperCase())">+</label></div>';
  }
  function field(id, label, val, max, extra) {
    return '<label class="djl">' + label + '<input id="dj_' + id + '" value="' + e(val) + '" maxlength="' + max + '" ' + (extra || '') +
      ' oninput="DPLSJersey._in(\'' + id + '\',this)" autocomplete="off"></label><div class="djbad" id="dj_' + id + '_b"' + (banned(val) ? '' : ' hidden') + '>इतर कंपनी किंवा लीगचे नाव वापरता येत नाही.</div>';
  }
  function previewHtml() {
    if (mode === 'try') return '<div class="djpv one">' + svg(D, 'f', { head: true }) + '</div>';
    if (mode === 'team') {
      var L = parseList(D.list);
      if (!L.length) return '<div class="djpv">' + svg(D, 'b') + '</div>';
      return '<div class="djgrid">' + L.map(function (p) {
        return '<div>' + svg(D, 'b', { name: p.name, num: p.num }) + '<span>' + e(p.bad ? '—' : p.name) + (p.num ? ' · ' + e(p.num) : '') + ' · ' + e(p.size) + '</span></div>';
      }).join('') + '</div>';
    }
    return '<div class="djpv">' + '<div>' + svg(D, 'f') + '<span>पुढे</span></div><div>' + svg(D, 'b') + '<span>मागे</span></div></div>';
  }
  function szChart() {
    return '<details class="hint" style="margin-top:6px"><summary style="cursor:pointer">📏 साईज तक्ता (छातीचे माप)</summary>' +
      SIZES.map(function (z) { return z + ' = ' + SZCH[z]; }).join(' · ') + '<br>अंदाजे माप. सप्लायरनुसार थोडा फरक असू शकतो.</details>';
  }
  function teamInfo() {
    var L = parseList(D.list), seen = {}, dup = [], noNum = 0, bad = 0;
    L.forEach(function (p) { if (!p.num) noNum++; else if (seen[p.num]) dup.push(p.num); else seen[p.num] = 1; if (p.bad) bad++; });
    var s = '<b>' + L.length + ' जर्सी</b>';
    if (dup.length) s += '<div class="djbad">हे नंबर दोनदा आले आहेत: ' + e(dup.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ')) + '</div>';
    if (noNum) s += '<div class="hint">' + noNum + ' जणांचा नंबर बाकी आहे.</div>';
    if (bad) s += '<div class="djbad">' + bad + ' नावे इतर कंपनी/लीगची वाटतात, ती छापली जाणार नाहीत.</div>';
    if (L.length) { var cnt = {}, def = 0; L.forEach(function (p) { cnt[p.size] = (cnt[p.size] || 0) + 1; if (p.szDef) def++; });
      s += '<div class="hint">साईज: ' + SIZES.filter(function (z) { return cnt[z]; }).map(function (z) { return z + ' – ' + cnt[z]; }).join(' · ') + '</div>';
      if (def) s += '<div class="hint" style="color:#ffcf6e">' + def + ' जणांचा साईज लिहिलेला नाही, तिथे M धरला आहे. गरज असल्यास ओळीच्या शेवटी साईज लिहा.</div>'; }
    if (L.length && L.length < 10) s += '<div class="hint">बल्क ऑर्डरसाठी किमान 10 नग लागतात (टी-शर्ट व इतर वस्तू मिळून).</div>';
    return s;
  }
  function html() {
    var T = teams(), h = '';
    h += '<div class="djtop"><b>👕 जर्सी डिझाइन</b><button type="button" class="djx" onclick="DPLSJersey.close()">✕ बंद</button></div>';
    h += '<div class="tabs sub djm">' + [['design', 'डिझाइन'], ['try', 'फोटो लावून पहा'], ['team', 'संघ यादी']].map(function (m) {
      return '<button type="button" class="' + (mode === m[0] ? 'on' : '') + '" onclick="DPLSJersey._mode(\'' + m[0] + '\')">' + m[1] + '</button>';
    }).join('') + '</div>';
    h += '<div id="djprev">' + previewHtml() + '</div>';
    h += '<div class="card">';
    if (T.length && mode !== 'try') {
      h += '<label class="djl">संघ निवडा (ऐच्छिक)<select onchange="DPLSJersey._team(this.value)"><option value="">— निवडा —</option>' +
        T.map(function (t) { return '<option value="' + e(t.key) + '"' + (t.key === D.tsrc ? ' selected' : '') + '>' + e(t.name) + ' · ' + e(t.tour) + '</option>'; }).join('') +
        '</select></label><div class="hint">संघ निवडल्यावर त्याचा ॲपमधील रंग आणि नाव आपोआप येते.</div>';
    }
    if (mode === 'design') {
      h += '<div class="djl">साचा</div><div class="chips djch">' + TPL.map(function (t) {
        return '<button type="button" class="' + (D.tpl === t[0] ? 'on' : '') + '" onclick="DPLSJersey._set(\'tpl\',\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>';
      h += '<div class="djl">गळा</div><div class="chips djch">' + NECK.map(function (t) {
        return '<button type="button" class="' + (D.neck === t[0] ? 'on' : '') + '" onclick="DPLSJersey._set(\'neck\',\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>';
      h += '<div class="djl">बाही</div><div class="chips djch">' + SLV.map(function (t) {
        return '<button type="button" class="' + (D.slv === t[0] ? 'on' : '') + '" onclick="DPLSJersey._set(\'slv\',\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>';
      h += '<div class="djl">मुख्य रंग</div>' + sw('c1', PAL, D.c1);
      h += '<div class="djl">दुसरा रंग (पट्टे, कॉलर)</div>' + sw('c2', PAL, D.c2);
      h += '<div class="djl">अक्षरांचा रंग</div>' + sw('tc', TXT, D.tc);
      h += '</div><div class="card"><h3>पुढची बाजू</h3>';
      h += field('team', 'संघाचे नाव', D.team, 18);
      h += field('sp', 'प्रायोजकाचे नाव (ऐच्छिक)', D.sp, 20);
      h += '<div class="djl">संघाचा लोगो (ऐच्छिक)</div><div class="row2"><label class="ghost djfile">🖼️ लोगो निवडा<input type="file" accept="image/*" onchange="DPLSJersey._logo(this)"></label>' +
        (D.logo ? '<button type="button" class="ghost" onclick="DPLSJersey._set(\'logo\',null)">लोगो काढा</button>' : '') + '</div>' +
        '<div class="hint">फक्त तुमच्या संघाचा लोगो वापरा. IPL, Nike, Adidas किंवा इतर कंपनीचे लोगो वापरू नका. लोगो तुमच्या फोनमध्येच राहतो.</div>';
      h += '</div><div class="card"><h3>मागची बाजू</h3>';
      h += field('name', 'खेळाडूचे नाव', D.name, 14);
      h += field('num', 'नंबर (0 ते 99)', D.num, 2, 'inputmode="numeric" pattern="[0-9]*"');
      h += '<div class="djl">साईज</div><div class="chips djch">' + SIZES.map(function (z) {
        return '<button type="button" class="' + (D.size === z ? 'on' : '') + '" onclick="DPLSJersey._set(\'size\',\'' + z + '\')">' + z + '</button>';
      }).join('') + '</div>' + szChart();
    } else if (mode === 'try') {
      h += '<div class="row2"><label class="big djfile">📷 तुमचा फोटो निवडा<input type="file" accept="image/*" onchange="DPLSJersey._photo(this)"></label></div>';
      h += '<div class="hint">फोटो फक्त या फोनमध्ये वापरला जातो. तो कुठेही पाठवला किंवा साठवला जात नाही, आणि पान बंद केल्यावर काढला जातो.</div>';
      if (photo) {
        h += '<label class="djl">मोठा/लहान<input type="range" min="1" max="3" step="0.05" value="' + ph.z + '" oninput="DPLSJersey._ph(\'z\',this.value)"></label>' +
          '<label class="djl">डावीकडे/उजवीकडे<input type="range" min="-90" max="90" step="1" value="' + ph.x + '" oninput="DPLSJersey._ph(\'x\',this.value)"></label>' +
          '<label class="djl">वर/खाली<input type="range" min="-90" max="90" step="1" value="' + ph.y + '" oninput="DPLSJersey._ph(\'y\',this.value)"></label>' +
          '<button type="button" class="ghost" onclick="DPLSJersey._clearPhoto()">फोटो काढा</button>';
      }
    } else {
      h += '<label class="djl">खेळाडूंची यादी (एका ओळीत एक: नाव, नंबर, साईज)<textarea id="dj_list" rows="7" placeholder="रोहन, 7, L&#10;सागर, 10, M&#10;अमित, 18, XL" oninput="DPLSJersey._in(\'list\',this)">' + e(D.list) + '</textarea></label>';
      var cur = T.find(function (t) { return t.key === D.tsrc; });
      if (cur && cur.players) h += '<button type="button" class="ghost" onclick="DPLSJersey._players()">संघातील खेळाडूंची नावे आणा</button>';
      h += szChart() + '<div id="dj_tinfo">' + teamInfo() + '</div>';
    }
    h += '</div><div class="card"><h3>लोगो <span class="djreq">बंधनकारक</span></h3>' +
      '<div class="hint">प्रत्येक जर्सीवर DPLS किंवा परब एंटरप्रायझेस यापैकी एक लोगो असतो. तो काढता येत नाही, फक्त कोणता लोगो आणि त्याची जागा निवडा.</div>' +
      '<div class="chips djch">' + [['dpls', 'DPLS लोगो'], ['pe', 'परब एंटरप्रायझेस लोगो']].map(function (b) {
        return '<button type="button" class="' + (D.brand === b[0] ? 'on' : '') + '" onclick="DPLSJersey._set(\'brand\',\'' + b[0] + '\')">' + b[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="djl">लोगोची जागा</div>' +
      '<select onchange="DPLSJersey._set(\'dpos\',this.value)">' + POS.map(function (p) { return '<option value="' + p[0] + '"' + (D.dpos === p[0] ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select></div>';
    h += '<div class="card"><button type="button" class="big" onclick="DPLSJersey._save(true)"' + (busy ? ' disabled' : '') + '>' + (busy ? 'थांबा…' : '📲 WhatsApp वर पाठवा') + '</button>' +
      '<button type="button" class="ghost" onclick="DPLSJersey._save(false)"' + (busy ? ' disabled' : '') + '>📥 फोटो फोनमध्ये सेव्ह करा</button>';
    if (typeof opts.onOrder === 'function') h += '<button type="button" class="big" onclick="DPLSJersey._order()">🛍️ हे डिझाइन ऑर्डरसाठी वापरा</button>';
    h += '<div class="hint djrules">एकेरी ऑर्डर: नंबर मोफत, नाव छापण्यासाठी जादा शुल्क. बल्क ऑर्डर (किमान 10 नग, टी-शर्ट व इतर वस्तू मिळून): नाव, नंबर, डिझाइन सगळे मोफत. कॉलर आणि फुल बाहीसाठी दोन्ही ऑर्डरमध्ये जादा शुल्क.' +
      (typeof opts.onOrder === 'function' ? '' : ' ऑर्डर DPLS शॉपमधून घेता येईल.') + '</div></div>';
    return h;
  }
  var CSS = '#dplsJ{position:fixed;inset:0;z-index:9000;background:var(--bg,#0B1F4B);color:var(--white,#F4F7F5);overflow-y:auto;-webkit-overflow-scrolling:touch}' +
    '#dplsJ .djin{max-width:560px;margin:0 auto;padding:12px 12px 40px;display:flex;flex-direction:column;gap:12px}' +
    '#dplsJ .djtop{display:flex;align-items:center;justify-content:space-between;font-size:20px}' +
    '#dplsJ .djx{flex:0 0 auto;height:40px;padding:0 16px;border-radius:20px;background:var(--card,#142E66);color:#fff;border:0;font:inherit;font-weight:700}' +
    '#dplsJ .djpv{display:flex;gap:8px;background:#fff;border-radius:18px;padding:10px}#dplsJ .djpv>div{flex:1;text-align:center;color:#0B1F4B;font-weight:700}' +
    '#dplsJ .djpv.one{justify-content:center}#dplsJ .djpv.one svg{max-width:300px}' +
    '#dplsJ svg{width:100%;height:auto;display:block}' +
    '#dplsJ .djgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;background:#fff;border-radius:18px;padding:8px;color:#0B1F4B;font-size:13px;font-weight:700;text-align:center}' +
    '#dplsJ .djl{display:flex;flex-direction:column;gap:4px;font-size:15px;font-weight:700}' +
    '#dplsJ input:not([type]),#dplsJ textarea,#dplsJ select{font:inherit;font-size:16px;padding:10px;border-radius:12px;border:1.5px solid #3A5A9C;background:#fff;color:#0B1F4B;width:100%;box-sizing:border-box}' +
    '#dplsJ input[type=range]{width:100%}' +
    '#dplsJ .djbad{color:#FFB4A8;font-size:14px}#dplsJ .djbad[hidden]{display:none}' +
    '#dplsJ .djch{flex-wrap:wrap;display:flex;gap:6px}#dplsJ .djch button{flex:0 0 auto;height:36px;padding:0 12px;border-radius:18px;border:1.5px solid #3A5A9C;background:transparent;color:#fff;font:inherit;font-size:14px}' +
    '#dplsJ .djch button.on{background:var(--gold,#F2A541);color:#1A1A1A;border-color:var(--gold,#F2A541)}' +
    '#dplsJ .djcp{width:34px;height:34px;border-radius:9px;border:2px dashed #C3CEE6;display:flex;align-items:center;justify-content:center;font-weight:800;position:relative;overflow:hidden}' +
    '#dplsJ .djcp input{position:absolute;inset:0;opacity:0;width:100%;height:100%}' +
    '#dplsJ .djfile{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden}#dplsJ .djfile input{position:absolute;inset:0;opacity:0}' +
    '#dplsJ .row2{display:flex;gap:8px}#dplsJ h3{margin:0}#dplsJ .djreq{font-size:12px;background:var(--gold,#F2A541);color:#1A1A1A;border-radius:8px;padding:2px 8px;vertical-align:middle}' +
    '#dplsJ .tabs.djm{display:flex!important}#dplsJ .djrules{line-height:1.5}' +
    '#dplsJ button[disabled]{opacity:.6}';

  function draw() {
    if (!el) return;
    var y = el.scrollTop;
    el.firstChild.innerHTML = html();
    el.scrollTop = y;
  }
  function refresh() {
    if (!el) return;
    var p = $('djprev'); if (p) p.innerHTML = previewHtml();
    var ti = $('dj_tinfo'); if (ti) ti.innerHTML = teamInfo();
  }

  /* ---------- उघडणे / बंद करणे ---------- */
  function onPop() { if (el) close(true); }
  function open(o) {
    opts = o || {};
    if (opts.mode && ['design', 'try', 'team'].indexOf(opts.mode) >= 0) mode = opts.mode;
    if (!document.getElementById('dplsJcss')) { var st = document.createElement('style'); st.id = 'dplsJcss'; st.textContent = CSS; document.head.appendChild(st); }
    if (!el) {
      el = document.createElement('div'); el.id = 'dplsJ'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'जर्सी डिझाइन');
      el.appendChild(document.createElement('div')).className = 'djin';
      document.body.appendChild(el);
      document.body.style.overflow = 'hidden';
      try { history.pushState({ dj: 1 }, ''); window.addEventListener('popstate', onPop); } catch (x) {}
    }
    getDplsLogo();
    draw();
  }
  function close(fromPop) {
    if (!el) return;
    el.remove(); el = null; photo = null; busy = false;          // फोटो लगेच काढून टाकला जातो
    document.body.style.overflow = '';
    window.removeEventListener('popstate', onPop);
    if (!fromPop) { try { if (history.state && history.state.dj) history.back(); } catch (x) {} }
  }

  /* ---------- बटणांचे काम ---------- */
  var MAX = { team: 18, sp: 20, name: 14, num: 2, list: 2000 };
  function inp(k, node) {
    var v = String(node.value || '');
    if (k === 'num') { var d = v.replace(/\D/g, '').slice(0, 2); if (d !== v) node.value = d; v = d; }
    v = v.slice(0, MAX[k] || 40);
    D[k] = v; store();
    var b = $('dj_' + k + '_b'); if (b) b.hidden = !banned(v);
    refresh();
  }
  function setK(k, v) {
    if (k === 'logo') D.logo = null;
    else if (k === 'dpos') { if (POSOK.indexOf(v) >= 0) D.dpos = v; }        // लोगो कधीच काढता येत नाही
    else if (k === 'brand') { if (BRANDS_OK.indexOf(v) >= 0) D.brand = v; }   // फक्त DPLS किंवा परब एंटरप्रायझेस
    else if (k === 'tpl') { if (TPL.some(function (t) { return t[0] === v; })) D.tpl = v; }
    else if (k === 'neck') { if (okOf(NECK, v)) D.neck = v; }
    else if (k === 'slv') { if (okOf(SLV, v)) D.slv = v; }
    else if (k === 'size') { if (SIZES.indexOf(v) >= 0) D.size = v; }
    else if (isHex(v)) D[k] = v.toUpperCase();
    store(); draw();
  }
  function pickTeam(key) {
    var t = teams().find(function (x) { return x.key === key; });
    D.tsrc = t ? key : '';
    if (t) {
      D.team = banned(t.name) ? '' : t.name.slice(0, 18);
      if (isHex(t.color)) { D.c1 = t.color.toUpperCase(); D.tc = (typeof fg === 'function' && fg(t.color) === '#1A1A1A') ? '#1A1A1A' : '#FFFFFF'; if (D.c2 === D.c1) D.c2 = D.c1 === '#F2A541' ? '#0B1F4B' : '#F2A541'; }
    }
    store(); draw();
  }
  function players() {
    var t = teams().find(function (x) { return x.key === D.tsrc; }); if (!t) return;
    var have = parseList(D.list).map(function (p) { return p.name; });
    var add = t.players.split(',').map(function (s) { return s.trim(); }).filter(function (s) { return s && have.indexOf(s.slice(0, 14)) < 0; });
    D.list = (D.list ? D.list.replace(/\s+$/, '') + '\n' : '') + add.map(function (n) { return n.slice(0, 14) + ', '; }).join('\n');
    store(); draw();
  }
  function design() {
    return { tpl: D.tpl, c1: D.c1, c2: D.c2, tc: D.tc, team: clean(D.team), sp: clean(D.sp), name: clean(D.name), num: D.num, logo: D.logo, dpos: D.dpos, brand: D.brand, neck: D.neck, slv: D.slv, size: D.size,
      list: mode === 'team' ? parseList(D.list).filter(function (p) { return !p.bad; }) : [] };
  }

  /* ---------- लाइव्ह स्कोअरच्या पट्टीत "👕 जर्सी" बटण ---------- */
  /* Launch पर्यंत "👕 जर्सी" बटण सगळ्यांपासून लपवलेले आहे.
     बटण परत आणायचे असेल तर खालची ओळ false करा. */
  var HIDE_UNTIL_LAUNCH = true;
  function addBtn() {
    if (HIDE_UNTIL_LAUNCH) return;
    try {
      if (typeof tab !== 'undefined' && tab !== 'l') return;
      var row = document.querySelector('#app .tabs.sub'); if (!row || row.querySelector('[data-dj]')) return;
      var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-dj', '1'); b.textContent = '👕 जर्सी';
      b.onclick = function () { open(); };
      row.appendChild(b);
    } catch (x) {}
  }
  if (typeof render === 'function') {
    var baseRender = render;
    render = function () { var r = baseRender.apply(this, arguments); addBtn(); return r; };
    addBtn();
  }

  window.DPLSJersey = {
    open: open, close: function () { close(false); }, design: design, svg: function (side, o) { return svg(D, side || 'f', o); },
    _mode: function (m) { mode = m; draw(); }, _in: inp, _set: setK, _team: pickTeam, _players: players,
    _logo: pickLogo, _photo: pickPhoto, _clearPhoto: function () { photo = null; draw(); },
    _ph: function (k, v) { ph[k] = +v; refresh(); }, _save: save,
    _order: function () { var d = design(), f = opts.onOrder; close(false); if (typeof f === 'function') f(d); },
    _D: function () { return D; }, _banned: banned, _parse: parseList
  };
})();
