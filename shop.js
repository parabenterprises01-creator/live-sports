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
    oSales: null, oLists: {},
    busy: false
  };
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
  function canSee() { return !!(cfg && cfg.shopOn) || role.admin || role.org; }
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
      fb().get('shopCfg', 'priv').catch(function () { return null; })
    ]).then(function (r) {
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
    var ls = (S.lists || []).filter(function (l) { return S.items[l.itemId]; });
    var tids = []; ls.forEach(function (l) { if (tids.indexOf(l.tid) < 0 && tourName(l.tid)) tids.push(l.tid); });
    if (!tids.length) return empty('शॉप लवकरच सुरू होईल', 'आयोजकांनी माल निवडला की इथे दिसेल.') + sellerBox();
    if (!S.tid || tids.indexOf(S.tid) < 0) S.tid = tids.length === 1 ? tids[0] : null;
    var h = '';
    if (tids.length > 1) h += '<select aria-label="टूर्नामेंट" onchange="DPLSShop.tour(this.value)"><option value="">टूर्नामेंट निवडा</option>' +
      tids.map(function (t) { return '<option value="' + esc(t) + '"' + (S.tid === t ? ' selected' : '') + '>' + esc(tourName(t)) + '</option>'; }).join('') + '</select>';
    if (!S.tid) return h + empty('कोणत्या टूर्नामेंटचा माल पाहायचा?', 'वर टूर्नामेंट निवडा.') + sellerBox();
    var mine = ls.filter(function (l) { return l.tid === S.tid; });
    h += '<div class="card"><h3>' + esc(tourName(S.tid)) + ' · शॉप</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">' +
      mine.map(function (l) {
        var it = S.items[l.itemId];
        return '<div role="button" tabindex="0" onclick="DPLSShop.open(\'' + esc(l._id) + '\')" style="cursor:pointer;display:flex;flex-direction:column;gap:4px">' +
          img(it, 120) + '<b style="font-size:15px">' + esc(it.name) + '</b><span class="gold">' + rs(l.price) + '</span></div>';
      }).join('') + '</div></div>';
    return h + sellerBox();
  }
  function curList() { return (S.lists || []).find(function (l) { return l._id === S.sel; }); }
  function itemHtml() {
    var l = curList(), it = l && S.items[l.itemId];
    if (!it) { S.v = 'home'; return buyHtml(); }
    var sizes = (it.sizes || []).filter(Boolean);
    return '<div class="card">' + img(it, 220) + '<h3>' + esc(it.name) + ' · <span class="gold">' + rs(l.price) + '</span></h3>' +
      (it.desc ? '<div class="hint" style="white-space:normal">' + esc(it.desc) + '</div>' : '') +
      '<div class="hint" style="white-space:normal">पोचवण्याचा खर्च किमतीतच आहे. माल सप्लायरकडून थेट घरी येईल.</div>' +
      '<div class="row">' + (sizes.length ? '<label style="flex:1">साईज<select id="shSize">' + sizes.map(function (s) { return '<option>' + esc(s) + '</option>'; }).join('') + '</select></label>' : '') +
      '<label style="flex:1">नग<input id="shQty" type="number" min="1" max="20" value="1" inputmode="numeric"></label></div>' +
      (it.pers ? '<div class="row"><label style="flex:2">जर्सीवर नाव<input id="shPn" maxlength="20"></label><label style="flex:1">नंबर<input id="shPnum" maxlength="3" inputmode="numeric"></label></div>' : '') +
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
      size: v('shSize').slice(0, 30), pname: v('shPn').slice(0, 20), pnum: v('shPnum').replace(/\D/g, '').slice(0, 3),
      qty: Math.floor(+v('shQty') || 0), price: l.price, name: v('shName'), phone: v('shPhone').replace(/\D/g, '').slice(-10),
      addr: v('shAddr'), pin: v('shPin').replace(/\D/g, '')
    };
    if (d.qty < 1 || d.qty > 20) return alertBox('नग 1 ते 20 मध्ये टाका.');
    if (it.pers && !d.pname && !d.pnum) return alertBox('जर्सीवर नाव किंवा नंबर टाका.');
    if (d.name.length < 2) return alertBox('तुमचे नाव टाका.');
    if (!/^[6-9]\d{9}$/.test(d.phone)) return alertBox('10 अंकी मोबाईल नंबर टाका.');
    if (d.addr.length < 10) return alertBox('पूर्ण पत्ता टाका.');
    if (!/^\d{6}$/.test(d.pin)) return alertBox('6 अंकी पिन कोड टाका.');
    d.total = d.price * d.qty; d.id = S.draft && S.draft.id || rid();
    S.draft = d; S.v = 'pay'; render(); window.scrollTo(0, 0);
  }
  function payHtml() {
    var d = S.draft; if (!d) { S.v = 'home'; return buyHtml(); }
    var note = 'DPLS shop ' + code(d.id);
    return '<div class="white" style="align-items:center;text-align:center">' +
      '<b style="font-size:18px">' + esc(d.item) + (d.qty > 1 ? ' × ' + d.qty : '') + ' · ' + rs(d.total) + '</b>' +
      '<span class="m">परब एंटरप्रायझेसच्या QR वर भरा</span>' +
      '<img src="upi-qr.png" alt="परब एंटरप्रायझेस UPI QR" style="width:230px;height:230px;padding:10px;background:#fff">' +
      '<span style="font-size:13px;word-break:break-all">UPI: ' + esc(UPI) + '</span>' +
      '<a class="big" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="' + upi(d.total, note) + '">UPI ॲपने ' + rs(d.total) + ' भरा</a>' +
      '<span class="m" style="font-size:13px">पैसे भरल्यावर UPI ॲपमधला 12 अंकी व्यवहार क्रमांक (UTR / Ref No.) खाली टाका.</span>' +
      '<input id="shUtr" maxlength="12" inputmode="numeric" placeholder="12 अंकी UTR" style="text-align:center;font-size:18px;letter-spacing:2px">' +
      '<button class="big" ' + (S.busy ? 'disabled' : '') + ' onclick="DPLSShop.place()">' + (S.busy ? 'पाठवत आहे…' : 'ऑर्डर पाठवा') + '</button>' +
      '<span class="m" style="font-size:13px">परब एंटरप्रायझेस बँकेत पैसे तपासेल आणि मग ऑर्डर पक्की होईल.</span></div>' +
      '<button class="ghost" onclick="DPLSShop.v(\'item\')">← माहिती बदला</button>';
  }
  function place() {
    var d = S.draft; if (!d || S.busy) return;
    var utr = v('shUtr').replace(/\D/g, '');
    if (!/^\d{12}$/.test(utr)) return alertBox('UPI ॲपमधला 12 अंकी UTR क्रमांक टाका.');
    var o = {
      tid: d.tid, tour: d.tour, itemId: d.itemId, item: d.item, size: d.size, pname: d.pname, pnum: d.pnum,
      qty: d.qty, price: d.price, total: d.total, name: d.name.slice(0, 60), phone: d.phone, addr: d.addr.slice(0, 300), pin: d.pin,
      utr: utr, status: 'pending', created: now()
    };
    S.busy = true; render();
    fb().set('shopOrders', d.id, o).then(function () {
      addMyId(d.id); S.lastId = d.id; S.draft = null; S.busy = false; S.v = 'done'; render(); window.scrollTo(0, 0);
    }).catch(function (e) { S.busy = false; render(); err(e); });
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
      return '<div class="it" style="flex-direction:column;align-items:stretch;gap:2px"><div style="display:flex;justify-content:space-between;gap:8px"><b>' + esc(o.item) + (o.qty > 1 ? ' × ' + o.qty : '') + '</b><b>' + rs(o.total) + '</b></div>' +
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
  function orderCard(o, dup) {
    var st = stOf(o), id = o._id, b = [];
    if (o.status === 'pending') { b.push(btn('पैसे मिळाले', "DPLSShop.st('" + id + "','paid')", 'big')); b.push(btn('रद्द', "DPLSShop.st('" + id + "','cancelled')")); }
    if (o.status === 'paid') { b.push('<a class="big" style="flex:1;height:44px;font-size:15px;display:flex;align-items:center;justify-content:center;text-decoration:none" target="_blank" rel="noopener" href="' + supplierLink(o) + '">सप्लायरला पाठवा</a>'); b.push(btn('पाठवला', "DPLSShop.st('" + id + "','shipped')")); }
    if (o.status === 'shipped') b.push(btn('मिळाला', "DPLSShop.st('" + id + "','delivered')", 'big'));
    if (o.status === 'paid' || o.status === 'shipped') b.push(btn('रद्द', "DPLSShop.st('" + id + "','cancelled')"));
    if (o.status === 'cancelled' && o.paidAt) b.push(btn('पैसे परत केले', "DPLSShop.st('" + id + "','refunded')", 'big'));
    return '<div class="white" style="gap:4px"><div style="display:flex;justify-content:space-between"><b>' + esc(o.item) + (o.qty > 1 ? ' × ' + o.qty : '') + '</b><b>' + rs(o.total) + '</b></div>' +
      '<span class="m" style="font-size:14px">कोड ' + code(id) + ' · ' + new Date(o.created).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' + esc(o.tour) + '</span>' +
      ((o.size || o.pname || o.pnum) ? '<span style="font-size:14px">' + [o.size && 'साईज ' + esc(o.size), o.pname && 'नाव ' + esc(o.pname), o.pnum && 'नंबर ' + esc(o.pnum)].filter(Boolean).join(' · ') + '</span>' : '') +
      '<span style="font-size:14px"><b>UTR ' + esc(o.utr) + '</b>' + (dup ? ' <span style="color:var(--red);font-weight:700">⚠ हा UTR दुसऱ्या ऑर्डरमध्येही आहे</span>' : '') + '</span>' +
      '<span style="font-size:14px">' + esc(o.name) + ' · <a href="' + wa(o.phone) + '" target="_blank" rel="noopener" style="color:#1E6FD9">' + esc(o.phone) + ' (WhatsApp)</a></span>' +
      '<span style="font-size:14px;white-space:pre-wrap">' + esc(o.addr) + ' · ' + esc(o.pin) + '</span>' +
      '<span style="font-size:14px;font-weight:700">' + ST[st] + (o.status === 'cancelled' && o.paidAt ? ' · पैसे परत करायचे बाकी' : '') + '</span>' +
      (b.length ? '<div class="row" style="flex-wrap:wrap;margin-top:4px">' + b.join('') + '</div>' : '') + '</div>';
  }
  function supplierLink(o) {
    var t = 'नवीन ऑर्डर (Parab Enterprises) ' + code(o._id) + '\nमाल: ' + o.item + (o.size ? '\nसाईज: ' + o.size : '') + '\nनग: ' + o.qty +
      (o.pname ? '\nजर्सीवर नाव: ' + o.pname : '') + (o.pnum ? '\nजर्सी नंबर: ' + o.pnum : '') +
      '\nनाव: ' + o.name + '\nफोन: ' + o.phone + '\nपत्ता: ' + o.addr + ' ' + o.pin;
    var p = (S.aPriv || {}).supPhone;
    return p ? wa(p, t) : 'https://wa.me/?text=' + encodeURIComponent(t);
  }
  function setStatus(id, st, sure) {
    var o = S.aOrders.find(function (x) { return x._id === id; }); if (!o || S.busy) return;
    var again = function () { setStatus(id, st, true); };
    if (!sure && st === 'cancelled') return ask('ही ऑर्डर रद्द करायची?' + (o.paidAt ? ' पैसे ग्राहकाला UPI ने परत करावे लागतील.' : ''), 'हो, रद्द करा', again);
    if (!sure && st === 'paid') return ask('बँकेत UTR ' + o.utr + ' आणि ' + rs(o.total) + ' जुळले का?', 'हो, पैसे मिळाले', again);
    if (!sure && st === 'refunded') return ask(o.name + ' यांना ' + rs(o.total) + ' UPI ने परत केले का?', 'हो, परत केले', again);
    var up = { status: st, upd: now() };
    if (st === 'paid') up.paidAt = now();
    var it = (S.aItems || []).find(function (x) { return x._id === o.itemId; }) || {};
    var t = (tours || []).find(function (x) { return x.id === o.tid; }) || {};
    var min = (o.min != null ? o.min : it.min) || 0;
    if (st === 'paid') up.min = min;
    var profit = Math.max(0, (o.price - min) * o.qty), org = Math.floor(profit / 2);
    var sale = { tid: o.tid, tour: o.tour, orgs: orgsOf(t), item: o.item, qty: o.qty, total: o.total, min: min, profit: profit, orgShare: org, parabShare: profit - org, status: st, created: o.created, paidAt: o.paidAt || up.paidAt || null };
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
      '<label>मालाचे नाव<input id="shIN" maxlength="60" data-fresh="1" value="' + esc(e ? e.name : '') + '"></label>' +
      '<label>माहिती (कापड, रंग, इ.)<input id="shID" maxlength="200" data-fresh="1" value="' + esc(e ? e.desc || '' : '') + '"></label>' +
      '<label>साईज (स्वल्पविरामाने, उदा. S, M, L, XL)<input id="shIS" maxlength="100" data-fresh="1" value="' + esc(e ? (e.sizes || []).join(', ') : '') + '"></label>' +
      '<div class="row"><label style="flex:1">खरेदी किंमत ₹<input id="shIC" type="number" inputmode="numeric" data-fresh="1" value="' + (c.cost != null ? c.cost : '') + '"></label>' +
      '<label style="flex:1">पोचवण्याचा खर्च ₹<input id="shIH" type="number" inputmode="numeric" data-fresh="1" value="' + (c.ship != null ? c.ship : '') + '"></label></div>' +
      '<label style="flex-direction:row;align-items:center;gap:8px"><input id="shIP" type="checkbox" style="width:22px;height:22px" ' + (e && e.pers ? 'checked' : '') + '> जर्सीवर नाव/नंबर लिहिता येतो</label>' +
      '<label style="flex-direction:row;align-items:center;gap:8px"><input id="shIA" type="checkbox" style="width:22px;height:22px" ' + (!e || e.active !== false ? 'checked' : '') + '> आयोजकांना दाखवा</label>' +
      '<label>फोटो<input id="shIF" type="file" accept="image/*" onchange="DPLSShop.pic(this)" style="padding-top:8px"></label>' +
      ((S.img || (e && e.img)) ? '<img src="' + esc(S.img || e.img) + '" alt="" style="height:120px;object-fit:contain;background:#fff;border-radius:10px">' : '') +
      '<button class="big" onclick="DPLSShop.saveItem()">' + (S.busy ? 'साठवत आहे…' : 'साठवा') + '</button>' +
      (e ? '<button class="ghost" onclick="DPLSShop.editItem(null)">रद्द करा</button>' : '') + '</div>';
    var list = '<div class="card list"><h3>सगळा माल (' + S.aItems.length + ')</h3>' + (S.aItems.map(function (it) {
      var cc = S.aCost[it._id] || {};
      return '<div class="it"><span><b>' + esc(it.name) + '</b><div class="hint">खरेदी ' + rs(cc.cost) + ' + पोचवणे ' + rs(cc.ship) + ' = किमान ' + rs(it.min) + (it.active === false ? ' · लपवलेला' : '') + '</div></span>' +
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
    var id = e && e._id || gid('i');
    var it = {
      name: name, desc: v('shID'), sizes: v('shIS').split(',').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 12),
      min: cost + ship, pers: !!(document.getElementById('shIP') || {}).checked, active: !!(document.getElementById('shIA') || {}).checked,
      img: S.img || (e && e.img) || '', up: now()
    };
    S.busy = true; render();
    fb().set('shopCost', id, { cost: cost, ship: ship, up: now() }).then(function () { return fb().set('shopItems', id, it); }).then(function () {
      S.busy = false; S.edit = null; S.img = null; S.loadedAt = 0;
      document.querySelectorAll('#app [data-fresh]').forEach(function (x) { x.value = ''; });
      alertBox('माल साठवला.'); loadAdmin();
    }).catch(function (x) { S.busy = false; render(); err(x); });
  }

  function acctHtml() {
    var sold = S.aOrders.filter(function (o) { return SALE[o.status]; });
    var by = {}, mon = {};
    sold.forEach(function (o) {
      var min = o.min || 0, p = Math.max(0, (o.price - min) * o.qty), og = Math.floor(p / 2);
      var t = by[o.tid] = by[o.tid] || { name: o.tour, n: 0, total: 0, sup: 0, org: 0, parab: 0 };
      t.n++; t.total += o.total; t.sup += min * o.qty; t.org += og; t.parab += p - og;
      var m = new Date(o.paidAt || o.created).toISOString().slice(0, 7);
      var mm = mon[m] = mon[m] || { n: 0, total: 0, items: {} }; mm.n++; mm.total += o.total; mm.items[o.item] = (mm.items[o.item] || 0) + o.qty;
    });
    var refund = S.aOrders.filter(function (o) { return o.status === 'cancelled' && o.paidAt; });
    var rows = Object.keys(by).map(function (k) {
      var t = by[k];
      return '<div class="white" style="gap:2px"><b>' + esc(t.name) + ' · ' + t.n + ' ऑर्डर</b>' +
        line('एकूण विक्री', t.total) + line('सप्लायर + पोचवणे', t.sup) + line('आयोजकाचा 50%', t.org) + line('Parab Enterprises 50%', t.parab) + '</div>';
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
    tour: function (t) { S.tid = t || null; render(); },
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
