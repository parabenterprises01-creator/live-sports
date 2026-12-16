/* DPLS शॉप · Parab Enterprises
   Shop tab for DPLS merchandise (dropshipping, UPI QR + admin check).
   Kept in its own file so index.html needs only one <script> line. */
(function () {
  'use strict';
  if (typeof render !== 'function' || window.DPLSShop) return;

  var S = {
    mode: 'buy',          // buy | mine | org | admin
    v: 'home',            // buy screens: home | item | pay | done
    tid: null, sel: null, draft: null, lastId: null,
    items: null, lists: null, cfg: null, loadedAt: 0, loading: false,
    mine: null,
    adm: 'orders', aSt: 'pending', aOrders: null, aItems: null, aCost: {}, aCfg: null, aPriv: null, edit: null, img: null,
    oSales: null, oLists: {}, aLists: null,
    kind: 'single',       // single | bulk | jersey
    bulk: [], bItem: null, pre: null,
    busy: false
  };
  /* माल प्रकार: [key, नाव, साईज, लोगो कुठे लावता येतो] */
  var CATS = [
    ['tshirt', 'टी-शर्ट / जर्सी', 'S, M, L, XL, XXL', 'छातीवर डावीकडे, छातीवर उजवीकडे, पुढे मध्यभागी खाली, मागे कॉलरखाली, मागे नंबरखाली, डावी बाही, उजवी बाही'],
    ['pant', 'ट्रॅक पँट', 'S, M, L, XL, XXL', 'डाव्या मांडीवर, उजव्या मांडीवर, मागे कमरेजवळ'],
    ['cap', 'कॅप', 'एकच साईज', 'पुढे, डाव्या बाजूला, उजव्या बाजूला, मागे'],
    ['hat', 'हॅट', 'एकच साईज', 'पुढे, बाजूला, मागे'],
    ['shoe', 'शूज', 'UK 6, UK 7, UK 8, UK 9, UK 10, UK 11', 'बाहेरच्या बाजूला, आतल्या बाजूला, जिभेवर, टाचेवर'],
    ['socks', 'सॉक्स', 'एकच साईज', 'घोट्याजवळ, पोटरीवर, पावलावर'],
    ['hband', 'हँड बँड', 'एकच साईज', 'मध्यभागी, बाजूला'],
    ['headband', 'हेड बँड', 'एकच साईज', 'कपाळावर मध्यभागी, बाजूला'],
    ['rumal', 'रुमाल / नॅपकिन', 'एकच साईज', 'कोपऱ्यात, मध्यभागी'],
    ['other', 'इतर', '', 'पुढे, मागे, बाजूला']
  ];
  var BULK_MIN = 10, BULK_MAX = 300;
  /* लोगो: DPLS किंवा परब एंटरप्रायझेस (एक बंधनकारक) */
  var BRANDS = [['dpls', 'DPLS लोगो'], ['pe', 'परब एंटरप्रायझेस लोगो']];
  /* टी-शर्टचा गळा आणि बाही; कॉलर आणि फुल बाहीला जादा भाव (टक्के, ॲडमिन बदलू शकतो) */
  var NECKS = [['round', 'गोल गळा (कॉलर नाही)'], ['v', 'V गळा'], ['polo', 'कॉलर (पोलो)']];
  var SLVS = [['half', 'हाफ बाही'], ['full', 'फुल बाही']];
  var STY_PCT = 30;
  /* जर्सी डिझाइनमधील लोगोची जागा → शॉपमधील नाव */
  var JPOS = { fl: 'छातीवर डावीकडे', fr: 'छातीवर उजवीकडे', fc: 'पुढे मध्यभागी खाली', bt: 'मागे कॉलरखाली', bb: 'मागे नंबरखाली', sL: 'डावी बाही', sR: 'उजवी बाही' };
  var KEY = 'dpls_shop_orders';
  var H48 = 48 * 3600 * 1000;
  var ST = {
    pending: 'पैसे तपासणी बाकी', paid: 'पक्की झाली', shipped: 'माल पाठवला',
    delivered: 'माल मिळाला', cancelled: 'रद्द', refunded: 'रद्द · पैसे परत केले', expired: 'रद्द · 48 तासांत पैसे जुळले नाहीत'
  };
  var SALE = { paid: 1, shipped: 1, delivered: 1 };

  function fb() { return window.FB; }
  function now() { return Date.now(); }
  function rs(n) { return '₹' + (Math.round(+n || 0)).toLocaleString('en-IN'); }
  function tourName(tid) { var t = (tours || []).find(function (x) { return x.id === tid; }); return t ? (t.name + (t.year ? ' ' + t.year : '')) : ''; }
  function code(id) { return String(id || '').slice(-6).toUpperCase(); }
  function rid() {
    var a = 'abcdefghijkmnpqrstuvwxyz23456789', b = new Uint8Array(20), s = '';
    crypto.getRandomValues(b); for (var i = 0; i < 20; i++) s += a[b[i] % a.length]; return s;
  }
  function stOf(o) { return o.status === 'pending' && now() - (o.created || 0) > H48 ? 'expired' : o.status; }
  function myIds() { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } }
  function addMyId(id) { var a = myIds().filter(function (x) { return x !== id; }); a.unshift(id); try { localStorage.setItem(KEY, JSON.stringify(a.slice(0, 30))); } catch (e) {} }
  function v(id) { var e = document.getElementById(id); return e ? String(e.value || '').trim() : ''; }
  function upi(total, note) {
    return 'upi://pay?pa=' + UPI + '&pn=' + encodeURIComponent('Parab Enterprises') + '&am=' + total + '&cu=INR&tn=' + encodeURIComponent(note);
  }
  function wa(phone, text) {
    var p = String(phone || '').replace(/\D/g, ''); if (p.length === 10) p = '91' + p;
    return 'https://wa.me/' + p + (text ? '?text=' + encodeURIComponent(text) : '');
  }
  function csv(t) { return String(t || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
  function catOf(k) { var c = CATS.find(function (x) { return x[0] === k; }) || CATS[CATS.length - 1]; return { k: c[0], n: c[1], sizes: csv(c[2]), logos: csv(c[3]) }; }
  function logosOf(it) { return (it.logos && it.logos.length) ? it.logos : catOf(it.cat).logos; }
  function opts(a, sel) { return a.map(function (x) { return '<option' + (x === sel ? ' selected' : '') + '>' + esc(x) + '</option>'; }).join(''); }
  function kv(a, k) { var x = a.find(function (y) { return y[0] === k; }); return x ? x[1] : ''; }
  function has(a, k) { return a.some(function (y) { return y[0] === k; }); }
  function brandN(k) { return kv(BRANDS, k) || 'DPLS लोगो'; }
  function styled(it) { return !!it && it.cat === 'tshirt'; }
  function pctOf(it, k) { var p = it && it[k]; return (p == null || p === '') ? STY_PCT : +p; }
  function styFee(it, price, neck, slv) {
    if (!styled(it)) return 0;
    return (neck === 'polo' ? Math.floor(price * pctOf(it, 'cPct') / 100) : 0) + (slv === 'full' ? Math.floor(price * pctOf(it, 'fPct') / 100) : 0);
  }
  function kvOpts(a, sel, fee) { return a.map(function (x) { var f = fee ? fee(x[0]) : 0; return '<option value="' + x[0] + '"' + (x[0] === sel ? ' selected' : '') + '>' + esc(x[1]) + (f ? ' (+' + rs(f) + ' प्रति नग)' : '') + '</option>'; }).join(''); }
  function styTxt(x) { return [x.neck && kv(NECKS, x.neck), x.slv && kv(SLVS, x.slv)].filter(Boolean).join(', '); }
  function logoTxt(x) { return brandN(x.brand) + (x.logo ? ', जागा: ' + x.logo : ''); }
  function oLabel(o) { return o.type === 'bulk' ? 'संघाची ऑर्डर' + (o.team ? ' · ' + o.team : '') : o.item; }
  /* Launch पर्यंत शॉप सगळ्यांपासून लपवलेला आहे (ॲडमिन आणि आयोजकही).
     शॉप परत आणायचा असेल तर खालची ओळ false करा. */
  var HIDE_UNTIL_LAUNCH = true;
  function canSee() { if (HIDE_UNTIL_LAUNCH) return false; return !!(cfg && cfg.shopOn) || role.admin || role.org; }
  function isOrg() { return role.org && typeof myTours === 'function' && myTours().length > 0; }

  /* ---------- data ---------- */
  function loadShop(force) {
    if (!fb() || !fbOk || S.loading) return;
    if (!force && S.items && now() - S.loadedAt < 10 * 60 * 1000) return;
    S.loading = true;
    Promise.all([
      fb().q('shopItems', [['active', '==', true]]),
      fb().q('shopList', [['on', '==', true]]),
      fb().get('shopCfg', 'main').catch(function () { return null; })
    ]).then(function (r) {
      S.items = {}; r[0].forEach(function (x) { S.items[x._id] = x; });
      S.lists = r[1]; S.cfg = r[2] || {}; S.loadedAt = now(); S.loading = false; render();
    }).catch(function (e) { S.loading = false; S.items = S.items || {}; S.lists = S.lists || []; S.cfg = S.cfg || {}; render(); err(e); });
  }
  function loadMineOrders() {
    var ids = myIds(); S.mine = null; render();
    Promise.all(ids.map(function (id) { return fb().get('shopOrders', id).then(function (o) { return o ? Object.assign({ _id: id }, o) : null; }).catch(function () { return null; }); }))
      .then(function (a) { S.mine = a.filter(Boolean); render(); });
  }
  function loadAdmin() {
    S.aOrders = null; S.aItems = null; render();
    Promise.all([
      fb().q('shopOrders'), fb().q('shopItems'), fb().q('shopCost'),
      fb().get('shopCfg', 'main').catch(function () { return null; }),
      fb().get('shopCfg', 'priv').catch(function () { return null; }),
      fb().q('shopList').catch(function () { return []; })
    ]).then(function (r) {
      S.aLists = {}; (r[5] || []).forEach(function (l) { S.aLists[l.tid + '_' + l.itemId] = l; });
      S.aOrders = r[0].sort(function (a, b) { return (b.created || 0) - (a.created || 0); });
      S.aItems = r[1].sort(function (a, b) { return (a.name || '').localeCompare(b.name || ''); });
      S.aCost = {}; r[2].forEach(function (x) { S.aCost[x._id] = x; });
      S.aCfg = r[3] || {}; S.aPriv = r[4] || {}; render();
    }).catch(function (e) { S.aOrders = S.aOrders || []; S.aItems = S.aItems || []; render(); err(e); });
  }
  function loadOrg() {
    S.oSales = null; S.oLists = {}; render();
    var mt = myTours();
    Promise.all([
      fb().q('shopItems', [['active', '==', true]]),
      fb().q('shopSales', [['orgs', 'array-contains', mail()]]).catch(function () { return []; })
    ].concat(mt.map(function (t) { return fb().q('shopList', [['tid', '==', t.id]]).catch(function () { return []; }); })))
      .then(function (r) {
        S.items = S.items || {}; r[0].forEach(function (x) { S.items[x._id] = x; });
        S.oSales = r[1];
        mt.forEach(function (t, i) { S.oLists[t.id] = {}; r[2 + i].forEach(function (l) { S.oLists[t.id][l.itemId] = l; }); });
        render();
      }).catch(function (e) { S.oSales = []; render(); err(e); });
  }

  /* ---------- render hook ---------- */
  var baseRender = render;
  function tabBtn() {
    var b = document.getElementById('tP');
    if (!b) {
      var tl = document.getElementById('tS'); if (!tl) return null;
      b = document.createElement('button'); b.id = 'tP'; b.type = 'button'; b.textContent = '🛍️ शॉप';
      b.onclick = function () { setTab('p'); };
      tl.parentNode.appendChild(b);
      var st = document.createElement('style');
      st.textContent = '.tabs.three button{font-size:15px;padding:0 4px;white-space:nowrap}';
      document.head.appendChild(st);
    }
    return b;
  }
  function shopRender() {
    var b = tabBtn(), show = canSee();
    if (b) { b.style.display = show ? '' : 'none'; b.classList.toggle('on', tab === 'p'); b.parentNode.classList.toggle('three', show); }
    if (tab === 'p' && !show) tab = 'l';
    if (tab !== 'p') return baseRender.apply(this, arguments);
    if (fb() && fb().follow) fb().follow(null);
    document.getElementById('tS').classList.remove('on');
    document.getElementById('tL').classList.remove('on');
    var keep = {};
    document.querySelectorAll('#app input,#app select,#app textarea').forEach(function (e) {
      if (e.id && e.type !== 'file' && e.type !== 'checkbox') keep[e.id] = e.value;
      if (e.id && e.type === 'checkbox') keep[e.id] = e.checked;
    });
    var app = document.getElementById('app');
    app.innerHTML = '<div id="msg" class="flash" style="display:none;background:var(--red);color:#fff"></div>' +
      (navigator.onLine === false ? '<div class="offl">📴 नेटवर्क नाही. शॉपसाठी नेटवर्क लागते.</div>' : '') +
      shopHtml() + footer();
    Object.keys(keep).forEach(function (k) {
      var e = document.getElementById(k); if (!e) return;
      if (e.tagName === 'SELECT' && ![].some.call(e.options, function (o) { return o.value === keep[k]; })) return;
      if (e.type === 'checkbox') e.checked = keep[k]; else if (keep[k] !== '' && !e.dataset.fresh) e.value = keep[k];
    });
    var g = document.getElementById('gbtn'); g && fb() && fb().renderBtn && fb().renderBtn(g);
  }
  window.render = shopRender;

  /* ---------- page ---------- */
  function shopHtml() {
    if (!fbOk) return empty('सर्व्हरशी जोडणी होत आहे…');
    var modes = [['buy', 'माल'], ['mine', 'माझ्या ऑर्डर']];
    if (isOrg()) modes.push(['org', 'आयोजक']);
    if (role.admin) modes.push(['admin', 'ॲडमिन']);
    if (!modes.some(function (m) { return m[0] === S.mode; })) S.mode = 'buy';
    var h = '<div class="tabs sub">' + modes.map(function (m) {
      return '<button class="' + (S.mode === m[0] ? 'on' : '') + '" onclick="DPLSShop.mode(\'' + m[0] + '\')">' + m[1] + '</button>';
    }).join('') + '</div>';
    if (role.admin && !(cfg && cfg.shopOn)) h += '<div class="warnbox" style="background:#5a3b0a;border-radius:12px;padding:8px 12px;font-size:14px">शॉप सध्या फक्त तुम्हाला आणि आयोजकांना दिसतो. प्रेक्षकांना दाखवण्यासाठी ॲडमिन → माहिती मध्ये चालू करा.</div>';
    if (S.ask) h += askHtml();
    if (S.mode === 'mine') return h + mineHtml();
    if (S.mode === 'org') return h + orgHtml();
    if (S.mode === 'admin') return h + adminHtml();
    return h + buyHtml();
  }

  function sellerBox() {
    var c = S.cfg || {};
    return '<div class="card" style="font-size:14px;gap:4px"><b>विक्रेता: Parab Enterprises</b>' +
      '<span class="hint" style="white-space:normal">पत्ता: ' + esc(c.addr || 'लवकरच') + '</span>' +
      '<span class="hint" style="white-space:normal">संपर्क: ' + esc(cfg.phone) + ' · ' + esc(cfg.email) + '</span>' +
      '<span class="hint" style="white-space:normal">तक्रार अधिकारी: ' + esc(c.griev || 'Parab Enterprises') + (c.gphone ? ' · ' + esc(c.gphone) : '') + '</span>' +
      '<span class="hint" style="white-space:normal">' + esc(c.policy || 'माल सप्लायरकडून थेट तुमच्या पत्त्यावर येतो. माल उपलब्ध नसल्यास किंवा ऑर्डर रद्द झाल्यास पूर्ण पैसे UPI ने परत केले जातात. चुकीचा किंवा खराब माल मिळाल्यास 7 दिवसांत फोटोसह WhatsApp करा.') + '</span>' +
      '<a class="gold" href="' + wa(cfg.phone, 'DPLS शॉप बद्दल') + '" target="_blank" rel="noopener">WhatsApp वर बोला</a></div>';
  }

  function img(it, h) {
    return it.img ? '<img src="' + esc(it.img) + '" alt="" loading="lazy" style="width:100%;height:' + h + 'px;object-fit:contain;background:#fff;border-radius:12px">' :
      '<div style="height:' + h + 'px;border-radius:12px;background:var(--line);display:flex;align-items:center;justify-content:center;font-size:40px">🛍️</div>';
  }

  /* ---------- buyer ---------- */
  function buyHtml() {
    if (!S.items) { loadShop(); return empty('शॉप उघडत आहे…'); }
    if (S.v === 'item') return itemHtml();
    if (S.v === 'pay') return payHtml();
    if (S.v === 'done') return doneHtml();
    var K = [['single', 'एकट्याची ऑर्डर'], ['bulk', 'संघाची ऑर्डर (10+)'], ['jersey', '👕 जर्सी बनवा']];
    var kh = '<div class="chips">' + K.map(function (k) { return '<button class="' + (S.kind === k[0] ? 'on' : '') + '" onclick="DPLSShop.kind(\'' + k[0] + '\')">' + k[1] + '</button>'; }).join('') + '</div>';
    if (S.kind === 'jersey') return kh + jerseyHtml();
    return kh + shopListHtml();
  }
  function shopListHtml() {
    var ls = (S.lists || []).filter(function (l) { return S.items[l.itemId]; });
    var tids = []; ls.forEach(function (l) { if (tids.indexOf(l.tid) < 0 && tourName(l.tid)) tids.push(l.tid); });
    if (!tids.length) return empty('शॉप लवकरच सुरू होईल', 'आयोजकांनी माल निवडला की इथे दिसेल.') + sellerBox();
    if (!S.tid || tids.indexOf(S.tid) < 0) S.tid = tids.length === 1 ? tids[0] : null;
    var h = '';
    if (tids.length > 1) h += '<select aria-label="टूर्नामेंट" onchange="DPLSShop.tour(this.value)"><option value="">टूर्नामेंट निवडा</option>' +
      tids.map(function (t) { return '<option value="' + esc(t) + '"' + (S.tid === t ? ' selected' : '') + '>' + esc(tourName(t)) + '</option>'; }).join('') + '</select>';
    if (!S.tid) return h + empty('कोणत्या टूर्नामेंटचा माल पाहायचा?', 'वर टूर्नामेंट निवडा.') + sellerBox();
    var mine = ls.filter(function (l) { return l.tid === S.tid; });
    var ci = function (l) { var k = S.items[l.itemId].cat; var i = CATS.findIndex(function (c) { return c[0] === k; }); return i < 0 ? 99 : i; };
    mine.sort(function (a, b) { return ci(a) - ci(b); });
    if (S.kind === 'bulk') return h + bulkHtml(mine) + sellerBox();
    if (S.pre) h += '<div class="warnbox" style="border-radius:12px;padding:8px 12px;font-size:14px;background:var(--line)">तुमचे जर्सी डिझाइन: ' + esc([S.pre.pname, S.pre.pnum].filter(Boolean).join(' · ') || 'नाव/नंबर नाही') + ' · ' + esc(styTxt(S.pre)) + ' · ' + esc(brandN(S.pre.brand)) + '. आता खालून जर्सी निवडा.</div>';
    h += '<div class="hint" style="white-space:normal">प्रत्येक मालावर लोगो असतो: DPLS किंवा परब एंटरप्रायझेस. कोणता लोगो आणि तो कुठे हवा ते ऑर्डर करताना निवडा.</div>';
    h += '<div class="card"><h3>' + esc(tourName(S.tid)) + ' · शॉप</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      mine.map(function (l) {
        var it = S.items[l.itemId];
        return '<div role="button" tabindex="0" onclick="DPLSShop.open(\'' + esc(l._id) + '\')" style="cursor:pointer;display:flex;flex-direction:column;gap:4px">' +
          img(it, 120) + '<b style="font-size:15px">' + esc(it.name) + '</b><span class="hint">' + esc(catOf(it.cat).n) + '</span><span class="gold">' + rs(l.price) + '</span></div>';
      }).join('') + '</div></div>';
    return h + sellerBox();
  }
  function curList() { return (S.lists || []).find(function (l) { return l._id === S.sel; }); }
  function itemHtml() {
    var l = curList(), it = l && S.items[l.itemId];
    if (!it) { S.v = 'home'; return buyHtml(); }
    var sizes = (it.sizes || []).filter(Boolean), fee = it.nameFee || 0, pre = S.pre || {}, sty = styled(it);
    var cf = function (k) { return styFee(it, l.price, k, 'half'); }, ff = function (k) { return styFee(it, l.price, 'round', k); };
    return '<div class="card">' + img(it, 220) + '<h3>' + esc(it.name) + ' · <span class="gold">' + rs(l.price) + '</span></h3>' +
      (it.desc ? '<div class="hint" style="white-space:normal">' + esc(it.desc) + '</div>' : '') +
      '<div class="hint" style="white-space:normal">पोचवण्याचा खर्च किमतीतच आहे. माल सप्लायरकडून थेट घरी येईल.</div>' +
      '<div class="row">' + (sizes.length ? '<label style="flex:1">साईज<select id="shSize">' + opts(sizes, pre.size) + '</select></label>' : '') +
      '<label style="flex:1">नग<input id="shQty" type="number" min="1" max="20" value="1" inputmode="numeric"></label></div>' +
      (sty ? '<div class="row"><label style="flex:1">गळा<select id="shNk">' + kvOpts(NECKS, pre.neck || 'round', cf) + '</select></label>' +
        '<label style="flex:1">बाही<select id="shSl">' + kvOpts(SLVS, pre.slv || 'half', ff) + '</select></label></div>' : '') +
      '<div class="row"><label style="flex:1">कोणता लोगो?<select id="shBr">' + kvOpts(BRANDS, pre.brand || 'dpls') + '</select></label>' +
      '<label style="flex:1">लोगो कुठे हवा?<select id="shLogo">' + opts(logosOf(it), pre.logo) + '</select></label></div>' +
      (it.pers ? '<div class="row"><label style="flex:2">नाव छापायचे असल्यास' + (fee ? ' (+' + rs(fee) + ' प्रति नग)' : '') + '<input id="shPn" maxlength="20" value="' + esc(pre.pname || '') + '"></label><label style="flex:1">नंबर (मोफत)<input id="shPnum" maxlength="3" inputmode="numeric" value="' + esc(pre.pnum || '') + '"></label></div>' +
        '<div class="hint" style="white-space:normal">नंबर मोफत छापला जातो. 10 किंवा जास्त नग घेणाऱ्या संघाला नावही मोफत: वर "संघाची ऑर्डर" निवडा.</div>' : '') +
      '<label>तुमचे नाव<input id="shName" maxlength="60" autocomplete="name"></label>' +
      '<label>फोन नंबर (WhatsApp)<input id="shPhone" type="tel" maxlength="10" inputmode="numeric" autocomplete="tel"></label>' +
      '<label>पूर्ण पत्ता<textarea id="shAddr" rows="3" maxlength="300" style="border-radius:10px;border:1px solid var(--line);font:inherit;padding:8px 10px"></textarea></label>' +
      '<label>पिन कोड<input id="shPin" maxlength="6" inputmode="numeric" autocomplete="postal-code"></label>' +
      '<div class="hint" style="white-space:normal">ही माहिती फक्त माल पोचवण्यासाठी वापरली जाईल. <a class="gold" href="privacy.html">गोपनीयता धोरण</a></div>' +
      '<button class="big" onclick="DPLSShop.next()">पुढे: पैसे भरा</button>' +
      '<button class="ghost" onclick="DPLSShop.back()">← मागे</button></div>';
  }
  function next() {
    var l = curList(), it = l && S.items[l.itemId]; if (!it) return;
    var d = {
      tid: l.tid, tour: tourName(l.tid).slice(0, 100), itemId: l.itemId, item: String(it.name || '').slice(0, 100),
      kind: 'single', brand: v('shBr'), logo: v('shLogo').slice(0, 40),
      size: v('shSize').slice(0, 30), pname: it.pers ? v('shPn').slice(0, 20) : '', pnum: it.pers ? v('shPnum').replace(/\D/g, '').slice(0, 3) : '',
      qty: Math.floor(+v('shQty') || 0), price: l.price, name: v('shName'), phone: v('shPhone').replace(/\D/g, '').slice(-10),
      addr: v('shAddr'), pin: v('shPin').replace(/\D/g, '')
    };
    if (d.qty < 1 || d.qty > 20) return alertBox('नग 1 ते 20 मध्ये टाका.');
    if (!has(BRANDS, d.brand)) return alertBox('कोणता लोगो हवा ते निवडा: DPLS किंवा परब एंटरप्रायझेस.');
    if (!d.logo) return alertBox('लोगो कुठे हवा ते निवडा.');
    if (styled(it)) {
      d.neck = v('shNk'); d.slv = v('shSl');
      if (!has(NECKS, d.neck) || !has(SLVS, d.slv)) return alertBox('गळा आणि बाही निवडा.');
    }
    if (d.name.length < 2) return alertBox('तुमचे नाव टाका.');
    if (!/^[6-9]\d{9}$/.test(d.phone)) return alertBox('10 अंकी मोबाईल नंबर टाका.');
    if (d.addr.length < 10) return alertBox('पूर्ण पत्ता टाका.');
    if (!/^\d{6}$/.test(d.pin)) return alertBox('6 अंकी पिन कोड टाका.');
    d.nfee = d.pname ? (it.nameFee || 0) : 0;
    d.sfee = styFee(it, d.price, d.neck, d.slv);
    d.total = (d.price + d.nfee + d.sfee) * d.qty; d.id = S.draft && S.draft.id || rid();
    S.draft = d; S.v = 'pay'; render(); window.scrollTo(0, 0);
  }
  function payHtml() {
    var d = S.draft; if (!d) { S.v = 'home'; return buyHtml(); }
    var note = 'DPLS shop ' + code(d.id);
    return '<div class="white" style="align-items:center;text-align:center">' +
      (d.kind === 'bulk' ? '<b style="font-size:18px">संघाची ऑर्डर · ' + d.qty + ' नग · ' + rs(d.total) + '</b>' :
        '<b style="font-size:18px">' + esc(d.item) + (d.qty > 1 ? ' × ' + d.qty : '') + ' · ' + rs(d.total) + '</b>' +
        ((d.nfee || d.sfee) ? '<span class="m" style="font-size:13px">माल ' + rs(d.price) + (d.sfee ? ' + ' + esc(styTxt(d)) + ' ' + rs(d.sfee) : '') + (d.nfee ? ' + नाव छपाई ' + rs(d.nfee) : '') + (d.qty > 1 ? ', प्रति नग' : '') + '</span>' : '')) +
      '<span class="m">परब एंटरप्रायझेसच्या QR वर भरा</span>' +
      '<img src="upi-qr.png" alt="परब एंटरप्रायझेस UPI QR" style="width:230px;height:230px;padding:10px;background:#fff">' +
      '<span style="font-size:13px;word-break:break-all">UPI: ' + esc(UPI) + '</span>' +
      '<a class="big" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="' + upi(d.total, note) + '">UPI ॲपने ' + rs(d.total) + ' भरा</a>' +
      '<span class="m" style="font-size:13px">पैसे भरल्यावर UPI ॲपमधला 12 अंकी व्यवहार क्रमांक (UTR / Ref No.) खाली टाका.</span>' +
      '<input id="shUtr" maxlength="12" inputmode="numeric" placeholder="12 अंकी UTR" style="text-align:center;font-size:18px;letter-spacing:2px">' +
      '<button class="big" ' + (S.busy ? 'disabled' : '') + ' onclick="DPLSShop.place()">' + (S.busy ? 'पाठवत आहे…' : 'ऑर्डर पाठवा') + '</button>' +
      '<span class="m" style="font-size:13px">परब एंटरप्रायझेस बँकेत पैसे तपासेल आणि मग ऑर्डर पक्की होईल.</span></div>' +
      '<button class="ghost" onclick="DPLSShop.v(\'' + (d.kind === 'bulk' ? 'home' : 'item') + '\', 1)">← माहिती बदला</button>';
  }
  function place() {
    var d = S.draft; if (!d || S.busy) return;
    var utr = v('shUtr').replace(/\D/g, '');
    if (!/^\d{12}$/.test(utr)) return alertBox('UPI ॲपमधला 12 अंकी UTR क्रमांक टाका.');
    var o = d.kind === 'bulk' ? {
      type: 'bulk', tid: d.tid, tour: d.tour, team: d.team, lines: d.lines, qty: d.qty, total: d.total
    } : {
      type: 'single', tid: d.tid, tour: d.tour, itemId: d.itemId, item: d.item, size: d.size, pname: d.pname, pnum: d.pnum, brand: d.brand, logo: d.logo,
      qty: d.qty, price: d.price, nfee: d.nfee, sfee: d.sfee, total: d.total
    };
    if (d.kind !== 'bulk' && d.neck) { o.neck = d.neck; o.slv = d.slv; }
    Object.assign(o, { name: d.name.slice(0, 60), phone: d.phone, addr: d.addr.slice(0, 300), pin: d.pin, utr: utr, status: 'pending', created: now() });
    S.busy = true; render();
    fb().set('shopOrders', d.id, o).then(function () {
      addMyId(d.id); S.lastId = d.id; S.draft = null; S.busy = false; S.v = 'done'; S.pre = null;
      if (d.kind === 'bulk') S.bulk = []; render(); window.scrollTo(0, 0);
    }).catch(function (e) { S.busy = false; render(); err(e); });
  }
  /* ---------- संघाची (बल्क) ऑर्डर ---------- */
  function bulkPieces() { return S.bulk.reduce(function (a, l) { return a + l.qty; }, 0); }
  function bulkTotal() { return S.bulk.reduce(function (a, l) { return a + l.price * l.qty; }, 0); }
  function bulkHtml(mine) {
    if (!mine.length) return empty('या टूर्नामेंटमध्ये अजून माल नाही');
    var cur = mine.find(function (l) { return l._id === S.bItem; }) || mine[0]; S.bItem = cur._id;
    var it = S.items[cur.itemId], sizes = (it.sizes || []).filter(Boolean), n = bulkPieces(), sty = styled(it);
    var cf = function (k) { return styFee(it, cur.price, k, 'half'); }, ff = function (k) { return styFee(it, cur.price, 'round', k); };
    var h = '<div class="card"><h3>संघाची ऑर्डर</h3>' +
      '<div class="hint" style="white-space:normal">किमान ' + BULK_MIN + ' नग (टी-शर्ट आणि इतर माल मिळून). संघाच्या ऑर्डरला नाव, नंबर, लोगो आणि त्याची जागा सगळे मोफत. फक्त कॉलर आणि फुल बाहीला जादा भाव. प्रत्येक खेळाडूच्या जर्सीसाठी वेगळी ओळ जोडा.</div>' +
      '<label>माल<select id="bkI" onchange="DPLSShop.bitem(this.value)">' + mine.map(function (l) {
        var x = S.items[l.itemId]; return '<option value="' + esc(l._id) + '"' + (l._id === cur._id ? ' selected' : '') + '>' + esc(x.name) + ' · ' + rs(l.price) + '</option>';
      }).join('') + '</select></label>' +
      '<div class="row">' + (sizes.length ? '<label style="flex:1">साईज<select id="bkS">' + opts(sizes) + '</select></label>' : '') +
      '<label style="flex:1">नग<input id="bkQ" type="number" min="1" max="100" value="1" inputmode="numeric"></label></div>' +
      (sty ? '<div class="row"><label style="flex:1">गळा<select id="bkNk">' + kvOpts(NECKS, (S.pre && S.pre.neck) || 'round', cf) + '</select></label>' +
        '<label style="flex:1">बाही<select id="bkSl">' + kvOpts(SLVS, (S.pre && S.pre.slv) || 'half', ff) + '</select></label></div>' : '') +
      '<div class="row"><label style="flex:1">कोणता लोगो?<select id="bkB">' + kvOpts(BRANDS, (S.pre && S.pre.brand) || 'dpls') + '</select></label>' +
      '<label style="flex:1">लोगो कुठे हवा?<select id="bkL">' + opts(logosOf(it), S.pre && S.pre.logo) + '</select></label></div>' +
      (it.pers ? '<div class="row"><label style="flex:2">नाव (मोफत)<input id="bkN" maxlength="20"></label><label style="flex:1">नंबर (मोफत)<input id="bkU" maxlength="3" inputmode="numeric"></label></div>' : '') +
      '<button class="ghost" onclick="DPLSShop.badd()">+ यादीत जोडा</button>' +
      (S.pre && S.pre.list && S.pre.list.length ? '<button class="big" onclick="DPLSShop.bteam()">👕 जर्सी डिझाइनमधील संघ यादी जोडा (' + S.pre.list.length + ' खेळाडू, प्रत्येकाचा साईज)</button>' : '') + '</div>';
    h += '<div class="card list"><h3>यादी · ' + n + ' नग · ' + rs(bulkTotal()) + '</h3>' + (S.bulk.length ? S.bulk.map(function (l, i) {
      return '<div class="it"><span>' + (i + 1) + '. <b>' + esc(l.item) + '</b> × ' + l.qty +
        '<div class="hint" style="white-space:normal">' + [l.size, styTxt(l) + (l.sfee ? ' +' + rs(l.sfee) : ''), l.pname && 'नाव ' + l.pname, l.pnum && 'नंबर ' + l.pnum, 'लोगो: ' + logoTxt(l)].filter(Boolean).map(esc).join(' · ') + '</div></span>' +
        '<span style="display:flex;gap:10px;align-items:center"><b>' + rs(l.price * l.qty) + '</b><a href="#" aria-label="काढा" style="color:#ff8a7a;font-size:20px;text-decoration:none" onclick="event.preventDefault();DPLSShop.brm(' + i + ')">✕</a></span></div>';
    }).join('') : '<div class="hint">अजून काही जोडले नाही.</div>') +
      (n < BULK_MIN ? '<div class="hint" style="color:#ffcf6e;white-space:normal">आणखी ' + (BULK_MIN - n) + ' नग जोडल्यावर ऑर्डर देता येईल.</div>' : '') + '</div>';
    if (n < BULK_MIN) return h;
    return h + '<div class="card"><h3>पोचवण्याचा पत्ता</h3>' +
      '<label>संघाचे नाव<input id="bkT" maxlength="60"></label>' +
      '<label>तुमचे नाव<input id="shName" maxlength="60" autocomplete="name"></label>' +
      '<label>फोन नंबर (WhatsApp)<input id="shPhone" type="tel" maxlength="10" inputmode="numeric" autocomplete="tel"></label>' +
      '<label>पूर्ण पत्ता<textarea id="shAddr" rows="3" maxlength="300" style="border-radius:10px;border:1px solid var(--line);font:inherit;padding:8px 10px"></textarea></label>' +
      '<label>पिन कोड<input id="shPin" maxlength="6" inputmode="numeric" autocomplete="postal-code"></label>' +
      '<div class="hint" style="white-space:normal">ही माहिती फक्त माल पोचवण्यासाठी वापरली जाईल. <a class="gold" href="privacy.html">गोपनीयता धोरण</a></div>' +
      '<button class="big" onclick="DPLSShop.bnext()">पुढे: ' + rs(bulkTotal()) + ' भरा</button></div>';
  }
  function bulkTeam() {
    var l = (S.lists || []).find(function (x) { return x._id === S.bItem; }), it = l && S.items[l.itemId], P = (S.pre && S.pre.list) || [];
    if (!it || !P.length) return;
    if (bulkPieces() + P.length > BULK_MAX || S.bulk.length + P.length > 60) return alertBox('यादी खूप मोठी आहे. WhatsApp करा.');
    var br = v('bkB'), lg = v('bkL').slice(0, 40), nk = v('bkNk'), sl = v('bkSl'), sizes = (it.sizes || []).filter(Boolean);
    if (!has(BRANDS, br)) return alertBox('कोणता लोगो हवा ते निवडा: DPLS किंवा परब एंटरप्रायझेस.');
    if (!lg) return alertBox('लोगो कुठे हवा ते निवडा.');
    if (styled(it) && (!has(NECKS, nk) || !has(SLVS, sl))) return alertBox('गळा आणि बाही निवडा.');
    var miss = [];
    P.forEach(function (p) {
      if (sizes.length && sizes.indexOf(p.size) < 0) miss.push(p.name + ' (' + p.size + ')');
      var line = { itemId: l.itemId, item: String(it.name || '').slice(0, 100), size: p.size, qty: 1, pname: it.pers ? p.name : '', pnum: it.pers ? p.num : '', brand: br, logo: lg, price: l.price };
      if (styled(it)) { line.neck = nk; line.slv = sl; }
      line.sfee = styFee(it, l.price, line.neck, line.slv); line.price = l.price + line.sfee;
      S.bulk.push(line);
    });
    render();
    alertBox(P.length + ' खेळाडू यादीत जोडले.' + (miss.length ? ' हा साईज या मालात नाही, तपासा: ' + miss.slice(0, 5).join(', ') : ''));
  }
  function bulkAdd() {
    var l = (S.lists || []).find(function (x) { return x._id === S.bItem; }), it = l && S.items[l.itemId]; if (!it) return;
    var q = Math.floor(+v('bkQ') || 0);
    if (q < 1 || q > 100) return alertBox('नग 1 ते 100 मध्ये टाका.');
    if (bulkPieces() + q > BULK_MAX) return alertBox('एका ऑर्डरमध्ये जास्तीत जास्त ' + BULK_MAX + ' नग. जास्त हवे असल्यास WhatsApp करा.');
    if (S.bulk.length >= 60) return alertBox('एका ऑर्डरमध्ये जास्तीत जास्त 60 ओळी.');
    var line = { itemId: l.itemId, item: String(it.name || '').slice(0, 100), size: v('bkS').slice(0, 30), qty: q,
      pname: it.pers ? v('bkN').slice(0, 20) : '', pnum: it.pers ? v('bkU').replace(/\D/g, '').slice(0, 3) : '', brand: v('bkB'), logo: v('bkL').slice(0, 40), price: l.price };
    if (!has(BRANDS, line.brand)) return alertBox('कोणता लोगो हवा ते निवडा: DPLS किंवा परब एंटरप्रायझेस.');
    if (!line.logo) return alertBox('लोगो कुठे हवा ते निवडा.');
    if (styled(it)) {
      line.neck = v('bkNk'); line.slv = v('bkSl');
      if (!has(NECKS, line.neck) || !has(SLVS, line.slv)) return alertBox('गळा आणि बाही निवडा.');
    }
    line.sfee = styFee(it, l.price, line.neck, line.slv); line.price = l.price + line.sfee;
    S.bulk.push(line);
    ['bkN', 'bkU'].forEach(function (k) { var e = document.getElementById(k); if (e) e.value = ''; });
    var qe = document.getElementById('bkQ'); if (qe) qe.value = '1';
    render();
  }
  function bulkNext() {
    if (S.busy) return;
    var n = bulkPieces();
    if (n < BULK_MIN) return alertBox('किमान ' + BULK_MIN + ' नग हवे.');
    var gone = S.bulk.filter(function (l) {
      var x = (S.lists || []).find(function (y) { return y.tid === S.tid && y.itemId === l.itemId; }), it = S.items[l.itemId];
      if (x && it) { l.sfee = styFee(it, x.price, l.neck, l.slv); l.price = x.price + l.sfee; }
      return !x || !it;
    });
    if (gone.length) return alertBox(gone[0].item + ' आता शॉपमध्ये नाही. ती ओळ काढा.');
    var d = { kind: 'bulk', tid: S.tid, tour: tourName(S.tid).slice(0, 100), team: v('bkT').slice(0, 60), lines: S.bulk.map(function (l) { return Object.assign({}, l); }),
      qty: n, total: bulkTotal(), name: v('shName'), phone: v('shPhone').replace(/\D/g, '').slice(-10), addr: v('shAddr'), pin: v('shPin').replace(/\D/g, '') };
    if (d.name.length < 2) return alertBox('तुमचे नाव टाका.');
    if (!/^[6-9]\d{9}$/.test(d.phone)) return alertBox('10 अंकी मोबाईल नंबर टाका.');
    if (d.addr.length < 10) return alertBox('पूर्ण पत्ता टाका.');
    if (!/^\d{6}$/.test(d.pin)) return alertBox('6 अंकी पिन कोड टाका.');
    d.id = S.draft && S.draft.kind === 'bulk' && S.draft.id || rid();
    S.draft = d; S.v = 'pay'; render(); window.scrollTo(0, 0);
  }

  /* ---------- जर्सी बनवा (वेगळ्या जर्सी डिझाइन सुविधेकडे) ---------- */
  function jerseyHtml() {
    var J = window.DPLSJersey, has = J && typeof J.open === 'function';
    return '<div class="card" style="text-align:center"><h3>👕 तुमची जर्सी बनवा</h3>' +
      '<div class="hint" style="white-space:normal">रंग, गळा, बाही, नाव, नंबर आणि लोगो (DPLS किंवा परब एंटरप्रायझेस) निवडा, आणि तुमचा फोटो लावून जर्सी कशी दिसते ते पाहा. फोटो तुमच्या फोनमध्येच राहतो, कुठेही पाठवला जात नाही.</div>' +
      (has ? '<button class="big" onclick="DPLSShop.design()">जर्सी डिझाइन उघडा</button>' +
        '<button class="ghost" onclick="DPLSShop.design(\'try\')">📷 फोटो लावून पाहा</button>' +
        '<div class="hint" style="white-space:normal">डिझाइन आवडले की तिथूनच ऑर्डर करता येईल.</div>' :
        '<div class="hint" style="white-space:normal">जर्सी डिझाइन लवकरच इथे येईल. तोपर्यंत "एकट्याची ऑर्डर" किंवा "संघाची ऑर्डर" मधून जर्सी घेता येईल.</div>') + '</div>';
  }
  function openDesign(m) {
    var J = window.DPLSJersey; if (!J || typeof J.open !== 'function') return render();
    try { J.open({ from: 'shop', mode: m === 'try' ? 'try' : 'design', onOrder: useDesign }); } catch (e) { err(e); }
  }
  function useDesign(dz) {
    dz = dz || {};
    S.pre = { pname: String(dz.name || '').slice(0, 20), pnum: String(dz.num != null ? dz.num : dz.number || '').replace(/\D/g, '').slice(0, 3), logo: JPOS[dz.dpos] || '',
      brand: has(BRANDS, dz.brand) ? dz.brand : 'dpls', neck: has(NECKS, dz.neck) ? dz.neck : 'round', slv: has(SLVS, dz.slv) ? dz.slv : 'half', size: String(dz.size || '').slice(0, 10),
      list: (Array.isArray(dz.list) ? dz.list : []).slice(0, 60).map(function (p) { return { name: String(p.name || '').slice(0, 20), num: String(p.num || '').replace(/\D/g, '').slice(0, 3), size: String(p.size || 'M').slice(0, 10) }; }) };
    S.kind = S.pre.list.length ? 'bulk' : 'single'; S.mode = 'buy'; S.v = 'home';
    if (typeof setTab === 'function' && tab !== 'p') setTab('p'); else render();
    window.scrollTo(0, 0);
  }

  function doneHtml() {
    return '<div class="card" style="text-align:center"><h3>✅ ऑर्डर मिळाली</h3>' +
      '<div>ऑर्डर कोड: <b class="gold" style="font-size:20px">' + code(S.lastId) + '</b></div>' +
      '<div class="hint" style="white-space:normal">परब एंटरप्रायझेस पैसे तपासून ऑर्डर पक्की करेल. स्टेटस "माझ्या ऑर्डर" मध्ये दिसेल. काही अडचण असल्यास हा कोड सांगून WhatsApp करा.</div>' +
      '<button class="big" onclick="DPLSShop.mode(\'mine\')">माझ्या ऑर्डर पाहा</button>' +
      '<button class="ghost" onclick="DPLSShop.v(\'home\')">आणखी माल पाहा</button></div>';
  }

  function mineHtml() {
    if (!myIds().length) return empty('अजून ऑर्डर नाही', 'या फोनवरून दिलेल्या ऑर्डर इथे दिसतील.');
    if (!S.mine) return empty('ऑर्डर उघडत आहे…');
    return '<div class="card list"><h3>माझ्या ऑर्डर</h3>' + S.mine.map(function (o) {
      var st = stOf(o);
      return '<div class="it" style="flex-direction:column;align-items:stretch;gap:2px"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(oLabel(o)) + (o.qty > 1 ? ' × ' + o.qty : '') + '</b><b>' + rs(o.total) + '</b></div>' +
        '<span class="hint">कोड ' + code(o._id) + ' · ' + new Date(o.created).toLocaleDateString('en-IN') + (o.size ? ' · ' + esc(o.size) : '') + '</span>' +
        '<span class="' + (SALE[st] ? 'gold' : '') + '" style="font-size:14px">' + ST[st] + '</span></div>';
    }).join('') + '</div><button class="ghost" onclick="DPLSShop.mode(\'mine\')">पुन्हा तपासा</button>' +
      '<a class="ghost" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="' + wa(cfg.phone, 'DPLS शॉप ऑर्डर') + '" target="_blank" rel="noopener">WhatsApp वर बोला</a>';
  }

  /* ---------- organizer ---------- */
  function orgHtml() {
    if (!S.oSales) return empty('उघडत आहे…');
    var items = Object.keys(S.items || {}).map(function (k) { return Object.assign({ _id: k }, S.items[k]); });
    return myTours().map(function (t) {
      var L = S.oLists[t.id] || {};
      var sales = S.oSales.filter(function (s) { return s.tid === t.id && SALE[s.status]; });
      var tot = sales.reduce(function (a, s) { return a + (s.total || 0); }, 0), share = sales.reduce(function (a, s) { return a + (s.orgShare || 0); }, 0);
      return '<div class="card"><h3>' + esc(t.name) + ' ' + (t.year || '') + ' · शॉप</h3>' +
        '<div class="row"><div style="flex:1"><div class="hint">पक्की विक्री</div><b>' + sales.length + ' ऑर्डर · ' + rs(tot) + '</b></div><div style="flex:1"><div class="hint">तुमचा 50% वाटा</div><b class="gold">' + rs(share) + '</b></div></div>' +
        '<div class="hint" style="white-space:normal">माल निवडा आणि विक्री किंमत ठरवा. किमान किंमत = खरेदी + पोचवणे. नफा = विक्री − किमान, तो 50-50 वाटला जाईल.</div>' +
        (items.length ? '<div class="list">' + items.map(function (it) {
          var l = L[it._id], id = 'shP_' + t.id + '_' + it._id;
          return '<div class="it" style="flex-direction:column;align-items:stretch;gap:6px"><div style="display:flex;justify-content:space-between"><b>' + esc(it.name) + '</b><span class="hint" style="flex:0 0 auto">किमान ' + rs(it.min) + '</span></div>' +
            '<div class="row" style="align-items:center"><input id="' + id + '" type="number" inputmode="numeric" min="' + (it.min || 0) + '" placeholder="विक्री किंमत ₹" value="' + (l ? l.price : '') + '" style="flex:1">' +
            '<button class="' + (l && l.on ? 'ghost' : 'big') + '" style="flex:1;height:44px;font-size:15px;margin:0" onclick="DPLSShop.list(\'' + t.id + '\',\'' + it._id + '\',' + !(l && l.on) + ')">' + (l && l.on ? 'शॉपमधून काढा' : 'शॉपमध्ये ठेवा') + '</button></div>' +
            (l && l.on ? '<span class="gold" style="font-size:13px">शॉपमध्ये आहे · ' + rs(l.price) + ' · प्रति नग तुमचा वाटा ' + rs(Math.floor((l.price - (it.min || 0)) / 2)) + '</span>' : '') +
            (l && l.on && l.price < (it.min || 0) ? '<span style="color:#ff8a7a;font-size:13px">खरेदी किंमत वाढली आहे; किंमत बदला.</span>' : '') + '</div>';
        }).join('') + '</div>' : '<div class="hint">परब एंटरप्रायझेसने अजून माल जोडलेला नाही.</div>') +
        (sales.length ? '<div class="list"><b>पक्क्या ऑर्डर</b>' + sales.map(function (s) {
          return '<div class="it"><span>' + esc(s.item) + (s.qty > 1 ? ' × ' + s.qty : '') + '<div class="hint">' + new Date(s.created).toLocaleDateString('en-IN') + ' · ' + ST[s.status] + '</div></span><b>' + rs(s.total) + '</b></div>';
        }).join('') + '</div>' : '') + '</div>';
    }).join('');
  }
  function setList(tid, itemId, on) {
    var it = S.items[itemId], price = Math.round(+v('shP_' + tid + '_' + itemId) || 0);
    if (on && (!price || price < (it.min || 0))) return alertBox('विक्री किंमत किमान ' + rs(it.min) + ' ठेवा.');
    var old = (S.oLists[tid] || {})[itemId];
    if (!on && old) price = old.price;
    var d = { tid: tid, itemId: itemId, price: price, on: !!on, by: mail(), up: now() };
    fb().set('shopList', tid + '_' + itemId, d).then(function () {
      S.oLists[tid] = S.oLists[tid] || {}; S.oLists[tid][itemId] = Object.assign({ _id: tid + '_' + itemId }, d);
      S.loadedAt = 0; alertBox(on ? 'माल शॉपमध्ये ठेवला.' : 'माल शॉपमधून काढला.'); render();
    }).catch(err);
  }

  /* ---------- admin ---------- */
  function adminHtml() {
    var secs = [['orders', 'ऑर्डर'], ['items', 'माल'], ['acct', 'हिशोब'], ['info', 'माहिती']];
    var h = '<div class="chips">' + secs.map(function (s) { return '<button class="' + (S.adm === s[0] ? 'on' : '') + '" onclick="DPLSShop.adm(\'' + s[0] + '\')">' + s[1] + '</button>'; }).join('') + '</div>';
    if (!S.aOrders || !S.aItems) return h + empty('उघडत आहे…');
    if (S.adm === 'items') return h + aItemsHtml();
    if (S.adm === 'acct') return h + acctHtml();
    if (S.adm === 'info') return h + infoHtml();
    return h + aOrdersHtml();
  }
  function grp(st) { return st === 'expired' ? 'cancelled' : st === 'refunded' ? 'cancelled' : st; }
  function aOrdersHtml() {
    var G = [['pending', 'तपासणी बाकी'], ['paid', 'पक्की'], ['shipped', 'पाठवलेल्या'], ['delivered', 'दिलेल्या'], ['cancelled', 'रद्द']];
    var cnt = {}; S.aOrders.forEach(function (o) { var g = grp(stOf(o)); cnt[g] = (cnt[g] || 0) + 1; });
    var utrs = {}; S.aOrders.forEach(function (o) { utrs[o.utr] = (utrs[o.utr] || 0) + 1; });
    var list = S.aOrders.filter(function (o) { return grp(stOf(o)) === S.aSt; });
    return '<div class="chips">' + G.map(function (g) { return '<button class="' + (S.aSt === g[0] ? 'on' : '') + '" onclick="DPLSShop.ast(\'' + g[0] + '\')">' + g[1] + ' (' + (cnt[g[0]] || 0) + ')</button>'; }).join('') + '</div>' +
      (list.length ? list.map(function (o) { return orderCard(o, utrs[o.utr] > 1); }).join('') : empty('इथे ऑर्डर नाही')) +
      '<button class="ghost" onclick="DPLSShop.adm(\'orders\')">ऑर्डर पुन्हा तपासा</button>';
  }
  function btn(lbl, fn, cls) { return '<button class="' + (cls || 'ghost') + '" style="flex:1;height:44px;font-size:15px;margin:0" onclick="' + fn + '">' + lbl + '</button>'; }
  function minOf(itemId) { var it = (S.aItems || []).find(function (x) { return x._id === itemId; }) || {}; return it.min || 0; }
  function aItem(itemId) { return (S.aItems || []).find(function (x) { return x._id === itemId; }) || null; }
  /* सप्लायरचा खर्च: किमान + (कॉलर/फुल बाहीचा तोच टक्का किमानवर) + नाव छपाई */
  function supOf(o) {
    if (o.sup != null) return o.sup;
    if (o.type === 'bulk') return (o.lines || []).reduce(function (a, l) { var m = minOf(l.itemId); return a + (m + styFee(aItem(l.itemId), m, l.neck, l.slv)) * (l.qty || 0); }, 0);
    var m = o.min != null ? o.min : minOf(o.itemId);
    return (m + styFee(aItem(o.itemId), m, o.neck, o.slv) + (o.nfee || 0)) * o.qty;
  }
  function bulkCheck(o) {
    if (o.type !== 'bulk') return '';
    var L = o.lines || [], exp = 0, n = 0, bad = [];
    L.forEach(function (l) {
      var x = (S.aLists || {})[o.tid + '_' + l.itemId], p = x && x.on ? x.price + styFee(aItem(l.itemId), x.price, l.neck, l.slv) : null;
      if (p == null) bad.push(l.item + ' शॉपमध्ये नाही'); else if (p !== l.price) bad.push(l.item + ' ची किंमत आता ' + rs(p));
      exp += (p == null ? l.price : p) * l.qty; n += l.qty;
    });
    if (n < BULK_MIN) bad.push('फक्त ' + n + ' नग');
    if (n !== o.qty) bad.push('नगांची बेरीज जुळत नाही');
    if (exp !== o.total) bad.push('अपेक्षित रक्कम ' + rs(exp) + ', ऑर्डरमध्ये ' + rs(o.total));
    return bad.join(' · ');
  }
  function orderCard(o, dup) {
    var st = stOf(o), id = o._id, b = [], chk = bulkCheck(o);
    if (o.status === 'pending') { b.push(btn('पैसे मिळाले', "DPLSShop.st('" + id + "','paid')", 'big')); b.push(btn('रद्द', "DPLSShop.st('" + id + "','cancelled')")); }
    if (o.status === 'paid') { b.push('<a class="big" style="flex:1;height:44px;font-size:15px;display:flex;align-items:center;justify-content:center;text-decoration:none" target="_blank" rel="noopener" href="' + supplierLink(o) + '">सप्लायरला पाठवा</a>'); b.push(btn('पाठवला', "DPLSShop.st('" + id + "','shipped')")); }
    if (o.status === 'shipped') b.push(btn('मिळाला', "DPLSShop.st('" + id + "','delivered')", 'big'));
    if (o.status === 'paid' || o.status === 'shipped') b.push(btn('रद्द', "DPLSShop.st('" + id + "','cancelled')"));
    if (o.status === 'cancelled' && o.paidAt) b.push(btn('पैसे परत केले', "DPLSShop.st('" + id + "','refunded')", 'big'));
    return '<div class="white" style="gap:4px"><div style="display:flex;justify-content:space-between"><b>' + esc(oLabel(o)) + (o.qty > 1 ? ' × ' + o.qty : '') + '</b><b>' + rs(o.total) + '</b></div>' +
      '<span class="m" style="font-size:14px">कोड ' + code(id) + ' · ' + new Date(o.created).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' + esc(o.tour) + '</span>' +
      (o.type === 'bulk' ? '<div style="font-size:14px;display:flex;flex-direction:column;gap:2px">' + (o.lines || []).map(function (l, i) {
        return '<span>' + (i + 1) + '. ' + esc(l.item) + ' × ' + l.qty + ' · ' + [l.size, styTxt(l), l.pname && 'नाव ' + l.pname, l.pnum && 'नंबर ' + l.pnum, 'लोगो: ' + logoTxt(l)].filter(Boolean).map(esc).join(' · ') + '</span>';
      }).join('') + '</div>' : '') +
      (chk ? '<span style="color:var(--red);font-weight:700;font-size:14px">⚠ ' + esc(chk) + '. पैसे पक्के करण्याआधी तपासा.</span>' : '') +
      ((o.type !== 'bulk' && (o.size || o.pname || o.pnum || o.logo)) ? '<span style="font-size:14px">' + [o.size && 'साईज ' + esc(o.size), o.neck && esc(styTxt(o)) + (o.sfee ? ' (+' + rs(o.sfee) + ')' : ''), o.pname && 'नाव ' + esc(o.pname) + (o.nfee ? ' (+' + rs(o.nfee) + ')' : ''), o.pnum && 'नंबर ' + esc(o.pnum), o.logo && 'लोगो: ' + esc(logoTxt(o))].filter(Boolean).join(' · ') + '</span>' : '') +
      '<span style="font-size:14px"><b>UTR ' + esc(o.utr) + '</b>' + (dup ? ' <span style="color:var(--red);font-weight:700">⚠ हा UTR दुसऱ्या ऑर्डरमध्येही आहे</span>' : '') + '</span>' +
      '<span style="font-size:14px">' + esc(o.name) + ' · <a href="' + wa(o.phone) + '" target="_blank" rel="noopener" style="color:#1E6FD9">' + esc(o.phone) + ' (WhatsApp)</a></span>' +
      '<span style="font-size:14px;white-space:pre-wrap">' + esc(o.addr) + ' · ' + esc(o.pin) + '</span>' +
      '<span style="font-size:14px;font-weight:700">' + ST[st] + (o.status === 'cancelled' && o.paidAt ? ' · पैसे परत करायचे बाकी' : '') + '</span>' +
      (b.length ? '<div class="row" style="flex-wrap:wrap;margin-top:4px">' + b.join('') + '</div>' : '') + '</div>';
  }
  function supplierLink(o) {
    var t = 'नवीन ऑर्डर (Parab Enterprises) ' + code(o._id) + '\nप्रत्येक मालावर ग्राहकाने निवडलेला लोगो (DPLS किंवा परब एंटरप्रायझेस) छापायचा आहे.' + (o.type === 'bulk' ?
      '\nसंघ: ' + (o.team || '') + '\nएकूण नग: ' + o.qty + (o.lines || []).map(function (l, i) {
        return '\n' + (i + 1) + '. ' + l.item + ' × ' + l.qty + (l.size ? ', साईज ' + l.size : '') + (l.neck ? ', ' + styTxt(l) : '') + (l.pname ? ', नाव ' + l.pname : '') + (l.pnum ? ', नंबर ' + l.pnum : '') + ', लोगो: ' + logoTxt(l);
      }).join('') :
      '\nमाल: ' + o.item + (o.size ? '\nसाईज: ' + o.size : '') + (o.neck ? '\nगळा आणि बाही: ' + styTxt(o) : '') + '\nनग: ' + o.qty +
      (o.pname ? '\nजर्सीवर नाव: ' + o.pname : '') + (o.pnum ? '\nजर्सी नंबर: ' + o.pnum : '') + (o.logo ? '\nलोगो: ' + logoTxt(o) : '')) +
      '\nनाव: ' + o.name + '\nफोन: ' + o.phone + '\nपत्ता: ' + o.addr + ' ' + o.pin;
    var p = (S.aPriv || {}).supPhone;
    return p ? wa(p, t) : 'https://wa.me/?text=' + encodeURIComponent(t);
  }
  function setStatus(id, st, sure) {
    var o = S.aOrders.find(function (x) { return x._id === id; }); if (!o || S.busy) return;
    var again = function () { setStatus(id, st, true); };
    if (!sure && st === 'cancelled') return ask('ही ऑर्डर रद्द करायची?' + (o.paidAt ? ' पैसे ग्राहकाला UPI ने परत करावे लागतील.' : ''), 'हो, रद्द करा', again);
    if (!sure && st === 'paid') return ask((bulkCheck(o) ? '⚠ ' + bulkCheck(o) + '. ' : '') + 'बँकेत UTR ' + o.utr + ' आणि ' + rs(o.total) + ' जुळले का?', 'हो, पैसे मिळाले', again);
    if (!sure && st === 'refunded') return ask(o.name + ' यांना ' + rs(o.total) + ' UPI ने परत केले का?', 'हो, परत केले', again);
    var up = { status: st, upd: now() };
    if (st === 'paid') up.paidAt = now();
    var t = (tours || []).find(function (x) { return x.id === o.tid; }) || {};
    if (st === 'paid' && o.type !== 'bulk') up.min = o.min != null ? o.min : minOf(o.itemId);
    if (st === 'paid') up.sup = supOf(Object.assign({}, o, up));
    var sup = up.sup != null ? up.sup : supOf(o);
    var profit = Math.max(0, o.total - sup), org = Math.floor(profit / 2);
    var sale = { tid: o.tid, tour: o.tour, orgs: orgsOf(t), item: oLabel(o), qty: o.qty, total: o.total, sup: sup, profit: profit, orgShare: org, parabShare: profit - org, status: st, created: o.created, paidAt: o.paidAt || up.paidAt || null };
    if (o.type !== 'bulk') sale.min = up.min != null ? up.min : o.min;
    S.busy = true;
    fb().set('shopOrders', id, up, true).then(function () {
      Object.assign(o, up);
      return (o.paidAt ? fb().set('shopSales', id, sale) : Promise.resolve());
    }).then(function () { S.busy = false; alertBox('स्टेटस बदलला: ' + ST[st]); render(); })
      .catch(function (e) { S.busy = false; render(); err(e); });
  }

  function aItemsHtml() {
    var e = S.edit, c = e && e._id ? (S.aCost[e._id] || {}) : {};
    var form = '<div class="card"><h3>' + (e && e._id ? 'माल बदला' : 'नवीन माल जोडा') + '</h3>' +
      '<label>प्रकार<select id="shIK" onchange="DPLSShop.cat(this.value)">' + CATS.map(function (c) { return '<option value="' + c[0] + '"' + ((e ? e.cat || 'other' : 'tshirt') === c[0] ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select></label>' +
      '<label>मालाचे नाव<input id="shIN" maxlength="60" data-fresh="1" value="' + esc(e ? e.name : '') + '"></label>' +
      '<label>माहिती (कापड, रंग, इ.)<input id="shID" maxlength="200" data-fresh="1" value="' + esc(e ? e.desc || '' : '') + '"></label>' +
      '<label>साईज (स्वल्पविरामाने)<input id="shIS" maxlength="120" data-fresh="1" value="' + esc(e ? (e.sizes || []).join(', ') : catOf('tshirt').sizes.join(', ')) + '"></label>' +
      '<label>लोगो (DPLS किंवा परब एंटरप्रायझेस) कुठे लावता येतो (स्वल्पविरामाने; ग्राहक यातून निवडेल)<input id="shIL" maxlength="300" data-fresh="1" value="' + esc((e ? logosOf(e) : catOf('tshirt').logos).join(', ')) + '"></label>' +
      '<div class="row"><label style="flex:1">खरेदी किंमत ₹<input id="shIC" type="number" inputmode="numeric" data-fresh="1" value="' + (c.cost != null ? c.cost : '') + '"></label>' +
      '<label style="flex:1">पोचवण्याचा खर्च ₹<input id="shIH" type="number" inputmode="numeric" data-fresh="1" value="' + (c.ship != null ? c.ship : '') + '"></label></div>' +
      '<label style="flex-direction:row;align-items:center;gap:8px"><input id="shIP" type="checkbox" style="width:22px;height:22px" ' + ((e ? e.pers : true) ? 'checked' : '') + '> नाव/नंबर छापता येतो</label>' +
      '<label>नाव छपाईचा जादा खर्च ₹ प्रति नग (फक्त एकट्याच्या ऑर्डरला; नंबर मोफत)<input id="shIF2" type="number" inputmode="numeric" data-fresh="1" value="' + (e && e.nameFee != null ? e.nameFee : '') + '"></label>' +
      '<div class="row"><label style="flex:1">कॉलरचा जादा भाव % (फक्त टी-शर्ट)<input id="shICp" type="number" inputmode="numeric" data-fresh="1" value="' + (e ? pctOf(e, 'cPct') : STY_PCT) + '"></label>' +
      '<label style="flex:1">फुल बाहीचा जादा भाव % (फक्त टी-शर्ट)<input id="shIFp" type="number" inputmode="numeric" data-fresh="1" value="' + (e ? pctOf(e, 'fPct') : STY_PCT) + '"></label></div>' +
      '<label style="flex-direction:row;align-items:center;gap:8px"><input id="shIA" type="checkbox" style="width:22px;height:22px" ' + (!e || e.active !== false ? 'checked' : '') + '> आयोजकांना दाखवा</label>' +
      '<label>फोटो<input id="shIF" type="file" accept="image/*" onchange="DPLSShop.pic(this)" style="padding-top:8px"></label>' +
      ((S.img || (e && e.img)) ? '<img src="' + esc(S.img || e.img) + '" alt="" style="height:120px;object-fit:contain;background:#fff;border-radius:10px">' : '') +
      '<button class="big" onclick="DPLSShop.saveItem()">' + (S.busy ? 'साठवत आहे…' : 'साठवा') + '</button>' +
      (e ? '<button class="ghost" onclick="DPLSShop.editItem(null)">रद्द करा</button>' : '') + '</div>';
    var list = '<div class="card list"><h3>सगळा माल (' + S.aItems.length + ')</h3>' + (S.aItems.map(function (it) {
      var cc = S.aCost[it._id] || {};
      return '<div class="it"><span><b>' + esc(it.name) + '</b><div class="hint">' + esc(catOf(it.cat).n) + (it.nameFee ? ' · नाव छपाई ' + rs(it.nameFee) : '') + (styled(it) ? ' · कॉलर +' + pctOf(it, 'cPct') + '%, फुल बाही +' + pctOf(it, 'fPct') + '%' : '') + '</div><div class="hint">खरेदी ' + rs(cc.cost) + ' + पोचवणे ' + rs(cc.ship) + ' = किमान ' + rs(it.min) + (it.active === false ? ' · लपवलेला' : '') + '</div></span>' +
        '<a href="#" class="gold" onclick="event.preventDefault();DPLSShop.editItem(\'' + it._id + '\')">बदला</a></div>';
    }).join('') || '<div class="hint">अजून माल नाही.</div>') + '</div>';
    return form + list;
  }
  function editItem(id) {
    S.edit = id ? S.aItems.find(function (x) { return x._id === id; }) : null; S.img = null;
    document.querySelectorAll('#app [data-fresh]').forEach(function (x) { x.value = ''; });
    render(); window.scrollTo(0, 0);
  }
  function pic(inp) {
    var f = inp.files && inp.files[0]; if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      var im = new Image();
      im.onload = function () {
        var m = 480, w = im.width, h = im.height, k = Math.min(1, m / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
        var q = 0.7, u = c.toDataURL('image/jpeg', q);
        while (u.length > 90000 && q > 0.3) { q -= 0.1; u = c.toDataURL('image/jpeg', q); }
        S.img = u; render();
      };
      im.src = r.result;
    };
    r.readAsDataURL(f);
  }
  function saveItem() {
    if (S.busy) return;
    var e = S.edit, name = v('shIN'), cost = Math.round(+v('shIC')), ship = Math.round(+v('shIH'));
    if (!name) return alertBox('मालाचे नाव टाका.');
    if (!(cost > 0) || !(ship >= 0) || v('shIH') === '') return alertBox('खरेदी किंमत आणि पोचवण्याचा खर्च टाका.');
    var fee = v('shIF2') === '' ? 0 : Math.round(+v('shIF2'));
    if (!(fee >= 0 && fee <= 1000)) return alertBox('नाव छपाईचा खर्च 0 ते 1000 मध्ये टाका.');
    var logos = csv(v('shIL')).map(function (x) { return x.slice(0, 40); }).slice(0, 10);
    if (!logos.length) return alertBox('लोगो कुठे लावता येतो ते किमान एक जागा लिहा.');
    var cp = v('shICp') === '' ? STY_PCT : Math.round(+v('shICp')), fp = v('shIFp') === '' ? STY_PCT : Math.round(+v('shIFp'));
    if (!(cp >= 0 && cp <= 100) || !(fp >= 0 && fp <= 100)) return alertBox('कॉलर आणि फुल बाहीचा जादा भाव 0 ते 100 टक्के मध्ये टाका.');
    var id = e && e._id || gid('i');
    var it = {
      cat: v('shIK') || 'other', name: name, desc: v('shID'), sizes: csv(v('shIS')).slice(0, 12), logos: logos, nameFee: fee, cPct: cp, fPct: fp,
      min: cost + ship, pers: !!(document.getElementById('shIP') || {}).checked, active: !!(document.getElementById('shIA') || {}).checked,
      img: S.img || (e && e.img) || '', up: now()
    };
    S.busy = true; render();
    fb().set('shopCost', id, { cost: cost, ship: ship, up: now() }).then(function () { return fb().set('shopItems', id, it); }).then(function () {
      S.busy = false; S.edit = null; S.img = null; S.loadedAt = 0;
      document.querySelectorAll('#app [data-fresh]').forEach(function (x) { x.value = ''; });
      alertBox('माल साठवला.'); loadAdmin();
      setTimeout(function () { var k = document.getElementById('shIK'); if (k && !S.edit) DPLSShop.cat(k.value); }, 0);
    }).catch(function (x) { S.busy = false; render(); err(x); });
  }

  function acctHtml() {
    var sold = S.aOrders.filter(function (o) { return SALE[o.status]; });
    var by = {}, mon = {};
    sold.forEach(function (o) {
      var sup = supOf(o), p = Math.max(0, o.total - sup), og = Math.floor(p / 2);
      var t = by[o.tid] = by[o.tid] || { name: o.tour, n: 0, total: 0, sup: 0, org: 0, parab: 0 };
      t.n++; t.total += o.total; t.sup += sup; t.org += og; t.parab += p - og;
      var m = new Date(o.paidAt || o.created).toISOString().slice(0, 7);
      var mm = mon[m] = mon[m] || { n: 0, total: 0, items: {} }; mm.n++; mm.total += o.total;
      (o.type === 'bulk' ? o.lines || [] : [o]).forEach(function (l) { mm.items[l.item] = (mm.items[l.item] || 0) + l.qty; });
    });
    var refund = S.aOrders.filter(function (o) { return o.status === 'cancelled' && o.paidAt; });
    var rows = Object.keys(by).map(function (k) {
      var t = by[k];
      return '<div class="white" style="gap:2px"><b>' + esc(t.name) + ' · ' + t.n + ' ऑर्डर</b>' +
        line('एकूण विक्री', t.total) + line('सप्लायर + पोचवणे + नाव छपाई', t.sup) + line('आयोजकाचा 50%', t.org) + line('Parab Enterprises 50%', t.parab) + '</div>';
    }).join('');
    var months = Object.keys(mon).sort().reverse().map(function (m) {
      var mm = mon[m], top = Object.keys(mm.items).sort(function (a, b) { return mm.items[b] - mm.items[a]; })[0];
      return '<div class="it"><span>' + m + '<div class="hint">जास्त विकलेला: ' + esc(top) + '</div></span><b>' + mm.n + ' · ' + rs(mm.total) + '</b></div>';
    }).join('');
    return '<div class="hint" style="white-space:normal">शॉपचा हिशोब जाहिरातींच्या 40/40/10/10 वाटणीपासून वेगळा आहे. फक्त पक्क्या ऑर्डर मोजल्या आहेत.</div>' +
      (refund.length ? '<div class="flash" style="background:var(--red);color:#fff;border-radius:12px;padding:8px 12px">' + refund.length + ' रद्द ऑर्डरचे पैसे परत करायचे बाकी</div>' : '') +
      (rows || empty('अजून पक्की विक्री नाही')) + (months ? '<div class="card list"><h3>महिन्यानुसार</h3>' + months + '</div>' : '');
  }
  function line(a, n) { return '<div style="display:flex;justify-content:space-between;font-size:15px"><span>' + a + '</span><b>' + rs(n) + '</b></div>'; }

  function infoHtml() {
    var c = S.aCfg || {}, p = S.aPriv || {};
    return '<div class="card"><h3>शॉप सर्वांना दाखवा</h3><div class="hint" style="white-space:normal">बंद असताना शॉप टॅब फक्त तुम्हाला आणि आयोजकांना दिसतो.</div>' +
      '<button class="' + (cfg.shopOn ? 'ghost' : 'big') + '" onclick="DPLSShop.onoff(' + !cfg.shopOn + ')">' + (cfg.shopOn ? 'प्रेक्षकांसाठी बंद करा' : 'प्रेक्षकांसाठी चालू करा') + '</button></div>' +
      '<div class="card"><h3>शॉपवर दाखवायची माहिती</h3>' +
      '<label>Parab Enterprises चा पत्ता<input id="shCA" maxlength="200" value="' + esc(c.addr || '') + '"></label>' +
      '<label>तक्रार अधिकाऱ्याचे नाव<input id="shCG" maxlength="60" value="' + esc(c.griev || '') + '"></label>' +
      '<label>तक्रार अधिकाऱ्याचा फोन<input id="shCP" maxlength="15" value="' + esc(c.gphone || '') + '"></label>' +
      '<label>रद्द / परतावा धोरण<textarea id="shCR" rows="4" maxlength="600" style="border-radius:10px;border:1px solid var(--line);font:inherit;padding:8px 10px">' + esc(c.policy || '') + '</textarea></label>' +
      '<h3>सप्लायर (फक्त तुम्हाला दिसेल)</h3>' +
      '<label>सप्लायरचे नाव<input id="shSN" maxlength="60" value="' + esc(p.supName || '') + '"></label>' +
      '<label>सप्लायरचा WhatsApp नंबर<input id="shSP" maxlength="15" inputmode="numeric" value="' + esc(p.supPhone || '') + '"></label>' +
      '<button class="big" onclick="DPLSShop.saveInfo()">साठवा</button></div>';
  }
  function saveInfo() {
    var c = { addr: v('shCA'), griev: v('shCG'), gphone: v('shCP'), policy: v('shCR'), up: now() };
    var p = { supName: v('shSN'), supPhone: v('shSP').replace(/\D/g, ''), up: now() };
    Promise.all([fb().set('shopCfg', 'main', c), fb().set('shopCfg', 'priv', p)]).then(function () {
      S.aCfg = c; S.aPriv = p; S.cfg = c; alertBox('माहिती साठवली.'); render();
    }).catch(err);
  }
  function onoff(on) {
    fb().set('config', 'app', { shopOn: !!on }, true).then(function () { cfg.shopOn = !!on; alertBox(on ? 'शॉप आता सर्वांना दिसेल.' : 'शॉप प्रेक्षकांसाठी बंद केला.'); render(); }).catch(err);
  }

  function ask(t, yes, fn) { S.ask = { t: t, y: yes, f: fn }; render(); }
  function askHtml() {
    return '<div class="adpop"><div class="white" style="text-align:center"><b style="font-size:17px">' + esc(S.ask.t) + '</b></div>' +
      '<button class="big" style="margin-top:10px" onclick="DPLSShop.yes()">' + esc(S.ask.y) + '</button>' +
      '<button class="ghost" style="margin-top:8px" onclick="DPLSShop.no()">नाही</button></div>';
  }

  /* ---------- public handlers ---------- */
  window.DPLSShop = {
    mode: function (m) {
      S.mode = m;
      if (m === 'buy') { S.v = 'home'; loadShop(); }
      if (m === 'mine') loadMineOrders();
      if (m === 'org') loadOrg();
      if (m === 'admin') loadAdmin();
      render();
    },
    tour: function (t) { S.tid = t || null; S.bulk = []; render(); },
    kind: function (k) { S.kind = k; S.v = 'home'; render(); },
    bitem: function (id) { S.bItem = id; render(); },
    badd: bulkAdd, bteam: bulkTeam, bnext: bulkNext,
    brm: function (i) { S.bulk.splice(i, 1); render(); },
    design: openDesign, useDesign: useDesign,
    cat: function (k) {
      var c = catOf(k), a = document.getElementById('shIS'), b = document.getElementById('shIL'), p = document.getElementById('shIP');
      if (a) a.value = c.sizes.join(', '); if (b) b.value = c.logos.join(', ');
      if (p) p.checked = k === 'tshirt' || k === 'pant';
    },
    open: function (id) { S.sel = id; S.v = 'item'; S.draft = null; render(); window.scrollTo(0, 0); },
    back: function () { S.v = 'home'; render(); },
    v: function (x) { S.v = x; if (x === 'home') S.draft = null; render(); },
    next: next, place: place, list: setList,
    adm: function (x) { S.adm = x; if (x === 'orders') loadAdmin(); else render(); },
    ast: function (x) { S.aSt = x; render(); },
    yes: function () { var f = S.ask && S.ask.f; S.ask = null; render(); if (f) f(); },
    no: function () { S.ask = null; render(); },
    st: setStatus, editItem: editItem, pic: pic, saveItem: saveItem, saveInfo: saveInfo, onoff: onoff,
    _S: S
  };
  render();
})();
