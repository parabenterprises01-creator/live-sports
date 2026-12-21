/* DPLS सुपर ओव्हर — ऑफलाइन एक-ओव्हर फलंदाजी गेम (आवृत्ती 2)
   - इंटरनेट, Firebase, लॉगिन काहीही लागत नाही; कोणतीही माहिती गोळा होत नाही
   - सर्वोत्तम स्कोअर फक्त या फोनमध्ये (localStorage)
   - ॲनिमेशन canvas वर, आवाज फोनमध्येच तयार होतो (आवाजाच्या फाइल्स नाहीत)
   - Google जाहिरात: फक्त निकाल पानावर, कोणताही सामना लाइव्ह असेल तर आपोआप बंद; सध्या सेटिंग बंद
*/
(function () {
  'use strict';
  if (window.DPLSGame) return;

  var APP_LINK = 'https://parabenterprises01-creator.github.io/live-sports/';
  var KB = 'dpls_so_best', KD = 'dpls_so_day', KL = 'dpls_so_lvl', KM = 'dpls_so_mute';
  // Google जाहिरात सेटिंग: on=false असेपर्यंत काहीही लोड होत नाही.
  var GADS = Object.assign({ on: false, demo: false, client: '', slot: '' }, window.DPLS_GADS || {});

  // स्तर: वेग (ms), हिरवा भाग किती रुंद (zs), लक्ष्य [किमान, फरक]
  var LV = {
    easy: { n: 'सोपं', base: 1750, min: 1050, step: 100, zs: 1.4, tg: [10, 7] },
    med: { n: 'मध्यम', base: 1500, min: 840, step: 120, zs: 1, tg: [14, 11] },
    hard: { n: 'कठीण', base: 1250, min: 660, step: 115, zs: 0.72, tg: [22, 9] }
  };
  var LINES = {
    6: ['जोरदार षटकार! चेंडू थेट मैदानाबाहेर!', 'षटकार! प्रेक्षक उभे राहिले!', 'उंच फटका... षटकार!'],
    4: ['सुंदर चौकार!', 'चेंडू सीमारेषेपार, चौकार!', 'मस्त टायमिंग, चौकार!'],
    2: ['दोन धावा, छान धावले!', 'गॅपमध्ये फटका, दोन धावा.'],
    1: ['एक धाव घेतली.', 'हलका फटका, एक धाव.'],
    0: ['निर्धाव चेंडू.', 'फटका चुकला, धाव नाही.'],
    b: ['बोल्ड! दांडी उडाली!', 'चेंडू सरळ स्टंपवर, बोल्ड!'],
    c: ['उंच उडाला... झेलबाद!', 'घाईचा फटका, झेलबाद!']
  };
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function hashKey(k) { var h = 0; for (var i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0; return h; }
  // आजचं लक्ष्य: तारखेवरून ठरतं, सगळ्या फोनवर सारखं (मध्यम = 14 ते 24)
  function dailyTarget(key, lvl) { var t = LV[lvl || 'med'].tg; return t[0] + (hashKey(key) % t[1]); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function anyLive() {
    try { return typeof window.dplsAnyLive === 'function' ? !!window.dplsAnyLive() : true; } catch (e) { return true; }
  }
  function vib(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- आवाज (Web Audio, फाइल्स नाहीत) ---------- */
  var AC = null, noiseBuf = null, muted = !!load(KM, false);
  function audio() {
    if (muted) return null;
    try {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        AC = new C();
        noiseBuf = AC.createBuffer(1, Math.floor(AC.sampleRate * 1.6), AC.sampleRate);
        var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function noise(ac, t, dur, f, q, peak, attack) {
    var s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(bp); bp.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + dur + 0.05);
    return bp;
  }
  function tone(ac, t, f1, f2, dur, peak, type) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function safe(fn) { return function (x) { try { fn(x); } catch (e) {} }; }
  var SND = {
    bat: safe(function (hard) { var ac = audio(); if (!ac) return; var t = ac.currentTime; noise(ac, t, 0.06, 2200, 1.2, hard ? 0.9 : 0.5, 0.003); tone(ac, t, 950, 600, 0.08, hard ? 0.35 : 0.2); }),
    cheer: safe(function (big) { var ac = audio(); if (!ac) return; var t = ac.currentTime + 0.05, d = big ? 1.5 : 0.9; noise(ac, t, d, 1100, 0.6, big ? 0.32 : 0.16, 0.25); noise(ac, t + 0.1, d, 2600, 1.5, big ? 0.12 : 0.05, 0.3); if (big) tone(ac, t + 0.2, 1900, 2300, 0.35, 0.05, 'triangle'); }),
    out: safe(function () { var ac = audio(); if (!ac) return; var t = ac.currentTime; noise(ac, t, 0.12, 1500, 2, 0.6, 0.003); tone(ac, t, 160, 70, 0.3, 0.4); var f = noise(ac, t + 0.15, 1.1, 700, 0.8, 0.14, 0.2); f.frequency.exponentialRampToValueAtTime(300, t + 1.2); }),
    tick: safe(function () { var ac = audio(); if (!ac) return; tone(ac, ac.currentTime, 600, 500, 0.05, 0.08); })
  };

  /* ---------- डिझाइन ---------- */
  var CSS = '' +
    '.sog{position:fixed;inset:0;z-index:80;background:#0B1F4B;color:#F4F7F5;font-family:Mukta,system-ui,sans-serif;display:flex;flex-direction:column;overflow-y:auto;-webkit-tap-highlight-color:transparent;user-select:none}' +
    '.sog *{box-sizing:border-box}' +
    '.sog-top{display:flex;align-items:center;gap:8px;padding:12px 14px 6px;max-width:480px;width:100%;margin:0 auto}' +
    '.sog-top b{font-size:20px;flex:1}.sog-x,.sog-snd{width:44px;height:44px;border-radius:22px;border:0;background:#142E66;color:#F4F7F5;font-size:19px;cursor:pointer}' +
    '.sog-in{max-width:480px;width:100%;margin:0 auto;padding:0 14px 18px;display:flex;flex-direction:column;gap:10px;flex:1}' +
    '.sog-tgt{display:flex;justify-content:space-between;gap:8px;background:#142E66;border-radius:14px;padding:9px 12px;font-size:15px}.sog-tgt b{color:#F2A541;font-size:17px}' +
    '.sog-cv{width:100%;height:230px;border-radius:16px;display:block;background:#24703a}' +
    '.sog-type{text-align:center;font-weight:800;min-height:24px;color:#F2A541}' +
    '.sog-bar{position:relative;height:26px;border-radius:13px}' +
    '.sog-mk{position:absolute;top:-5px;width:8px;height:36px;margin-left:-4px;border-radius:4px;background:#fff;box-shadow:0 0 6px #000a;left:0}' +
    '.sog-key{display:flex;justify-content:space-between;font-size:12px;color:#C3CEE6;margin-top:-4px}' +
    '.sog-balls{display:flex;gap:6px;justify-content:center}.sog-balls span{width:34px;height:34px;border-radius:17px;background:#142E66;display:grid;place-items:center;font-weight:800}' +
    '.sog-balls .sog-w{background:#C8412F}.sog-balls .sog-s{background:#F2A541;color:#1A1A1A}' +
    '.sog-com{min-height:26px;text-align:center;color:#C3CEE6}' +
    '.sog-hit{height:64px;border:0;border-radius:32px;background:#F2A541;color:#1A1A1A;font:inherit;font-size:22px;font-weight:800;cursor:pointer;touch-action:manipulation}' +
    '.sog-hit:disabled{opacity:.55}' +
    '.sog-res{text-align:center;display:flex;flex-direction:column;gap:10px}' +
    '.sog-big{font-size:46px;font-weight:800;line-height:1}.sog-sub{color:#C3CEE6}' +
    '.sog-card{background:#142E66;border-radius:14px;padding:12px}' +
    '.sog-btn{min-height:50px;border:0;border-radius:25px;font:inherit;font-weight:800;font-size:17px;cursor:pointer;width:100%}' +
    '.sog-btn.sog-bg{background:#F2A541;color:#1A1A1A}.sog-btn.sog-bw{background:#25D366;color:#0B1F4B}.sog-btn.sog-bn{background:#23468C;color:#F4F7F5}' +
    '.sog-lv{display:flex;flex-direction:column;gap:10px;text-align:center}' +
    '.sog-lvb{display:flex;flex-direction:column;align-items:center;gap:2px;padding:14px;border-radius:16px;border:2px solid #23468C;background:#142E66;color:#F4F7F5;font:inherit;cursor:pointer}' +
    '.sog-lvb b{font-size:20px}.sog-lvb span{color:#C3CEE6;font-size:14px}.sog-lvb.on{border-color:#F2A541}' +
    '.sog-ad:not(:empty){margin-bottom:150px}' +
    '.sog-adx{background:#e8eef9;color:#3a4a6b;border:1px dashed #9fb0d0;border-radius:8px;padding:18px 10px;font-size:13px;text-align:center}';

  var root = null, st = null, raf = 0, timers = [], adTimer = 0, histPushed = false, closing = false;
  var cv = null, cx = null, W = 0, H = 0, scene = null;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function later(fn, ms) { var t = setTimeout(function () { timers = timers.filter(function (x) { return x !== t; }); fn(); }, ms); timers.push(t); return t; }
  function clearAll() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); raf = 0; clearInterval(adTimer); adTimer = 0; }
  function q(s) { return root && root.querySelector(s); }

  /* ---------- मैदान चित्र (canvas) ---------- */
  function fitCanvas() {
    if (!cv) return;
    var r = Math.min(2, window.devicePixelRatio || 1);
    W = cv.clientWidth || 320; H = cv.clientHeight || 230;
    cv.width = Math.round(W * r); cv.height = Math.round(H * r);
    cx.setTransform(r, 0, 0, r, 0, 0);
  }
  // खेळपट्टीवरचा बिंदू: v=0 गोलंदाजाकडे (वर), v=1 फलंदाजाकडे (खाली)
  function pitchPt(u, v) {
    var top = 26, bot = H - 30, y = top + (bot - top) * v, half = 16 + 22 * v;
    return { x: W / 2 + u * half, y: y, s: 0.55 + 0.45 * v };
  }
  function person(x, y, s, shirt, helmet) {
    cx.fillStyle = '#1d2a44'; cx.fillRect(x - 5 * s, y - 2 * s, 4 * s, 14 * s); cx.fillRect(x + 1 * s, y - 2 * s, 4 * s, 14 * s);
    cx.fillStyle = shirt; cx.fillRect(x - 7 * s, y - 20 * s, 14 * s, 19 * s);
    cx.fillStyle = '#c98b5a'; cx.beginPath(); cx.arc(x, y - 25 * s, 5.5 * s, 0, 7); cx.fill();
    if (helmet) { cx.fillStyle = helmet; cx.beginPath(); cx.arc(x, y - 26 * s, 6 * s, Math.PI, 0); cx.fill(); }
  }
  function stumps(x, y, s, fall) {
    for (var i = -1; i <= 1; i++) {
      cx.save(); cx.translate(x + i * 5 * s, y);
      if (fall) cx.rotate(i * 0.5 * fall + 0.15 * fall);
      cx.fillStyle = '#f4efe2'; cx.fillRect(-1.3 * s, -22 * s, 2.6 * s, 22 * s); cx.restore();
    }
    if (!fall) { cx.fillStyle = '#e0c27a'; cx.fillRect(x - 7 * s, y - 23.5 * s, 14 * s, 2 * s); }
  }
  function label(txt, size, color) {
    cx.textAlign = 'center'; cx.font = '800 ' + size + 'px Mukta,sans-serif';
    cx.lineWidth = 4; cx.strokeStyle = '#0B1F4B'; cx.strokeText(txt, W / 2, H * 0.42);
    cx.fillStyle = color; cx.fillText(txt, W / 2, H * 0.42);
  }
  function draw(now) {
    if (!cx || !st) return;
    var sc = scene || { k: 'idle' };
    var g = cx.createRadialGradient(W / 2, H * 0.62, 20, W / 2, H * 0.6, W * 0.75);
    g.addColorStop(0, '#47a85a'); g.addColorStop(1, '#22683a'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(W / 2, H * 0.55, W * 0.47, H * 0.5, 0, 0, 7); cx.stroke();
    var a = pitchPt(-1, 0), b = pitchPt(1, 0), c = pitchPt(1, 1), d = pitchPt(-1, 1);
    cx.fillStyle = '#d8b77a'; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.lineTo(c.x, c.y); cx.lineTo(d.x, d.y); cx.closePath(); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = 1.5; var cr = pitchPt(0, 0.9);
    cx.beginPath(); cx.moveTo(cr.x - 34, cr.y); cx.lineTo(cr.x + 34, cr.y); cx.stroke();
    var top = pitchPt(0, 0), bat = pitchPt(0, 1);
    stumps(top.x, top.y + 4, 0.55, 0);
    // गोलंदाज: रन-अप (वेगवान = लाल शर्ट, फिरकी = जांभळा)
    var bp = sc.k === 'ball' ? Math.min(1, sc.p / 0.22) : 1;
    person(top.x + 14, top.y + 6 - (1 - bp) * 14, 0.6, (sc.type || st.type) === 'spin' ? '#8E44C9' : '#C8412F', null);
    // फलंदाजाचे स्टंप
    var fall = sc.k === 'out' && sc.how === 'b' ? Math.min(1, (now - sc.t0) / 300) : 0;
    stumps(bat.x, bat.y + 2, 1, fall);
    if (fall) { var fy = Math.min(1, (now - sc.t0) / 600); cx.fillStyle = '#e0c27a'; cx.fillRect(bat.x - 14 - fy * 30, bat.y - 26 - fy * 40 + fy * fy * 40, 8, 2); cx.fillRect(bat.x + 6 + fy * 26, bat.y - 28 - fy * 34 + fy * fy * 40, 8, 2); }
    // फलंदाज: क्रीजवर, स्टंपच्या पुढे (स्टंप त्याच्या मागे दिसतात)
    var crz = pitchPt(0, 0.9), bx = bat.x - 9, by = crz.y - 10;
    person(bx, by, 1.08, '#F4F7F5', '#0B1F4B');
    var sw = -0.9;
    if (sc.hitAt) { var hp = Math.min(1, (now - sc.hitAt) / 160); sw = -0.9 + hp * 2.6; }
    cx.save(); cx.translate(bx + 6, by - 14); cx.rotate(sw);
    cx.fillStyle = '#7a4a22'; cx.fillRect(-1.5, -6, 3, 8); cx.fillStyle = '#f3d9a4'; cx.fillRect(-3, 2, 6, 26); cx.restore();
    // चेंडू
    if (sc.k === 'ball') {
      var v = sc.p, u = 0, lift;
      if (v < 0.62) lift = Math.sin(v / 0.62 * Math.PI) * 26; else lift = Math.sin((v - 0.62) / 0.38 * Math.PI) * 10;
      if (sc.type === 'spin' && v > 0.62) u = sc.turn * (v - 0.62) / 0.38; // टप्प्यानंतर वळण
      var P = pitchPt(u, Math.min(1, v)), r = 3 + 3.5 * P.s;
      cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.ellipse(P.x, P.y, r, r * 0.5, 0, 0, 7); cx.fill();
      cx.fillStyle = '#C8412F'; cx.beginPath(); cx.arc(P.x, P.y - lift, r, 0, 7); cx.fill();
    } else if (sc.k === 'shot') {
      var t = Math.min(1, (now - sc.t0) / sc.dur), sx = bat.x, sy = pitchPt(0, 0.9).y - 24, ex = sc.ex, ey = sc.ey;
      var pos = function (tt) { return [sx + (ex - sx) * tt, sy + (ey - sy) * tt - Math.sin(tt * Math.PI) * sc.h]; };
      var rr = 6 + Math.sin(t * Math.PI) * sc.grow;
      for (var i = 1; i <= 4; i++) { var tp = pos(Math.max(0, t - i * 0.04)); cx.fillStyle = 'rgba(255,255,255,' + (0.18 - i * 0.04) + ')'; cx.beginPath(); cx.arc(tp[0], tp[1], rr * 0.8, 0, 7); cx.fill(); }
      var bpnt = pos(t); cx.fillStyle = '#C8412F'; cx.beginPath(); cx.arc(bpnt[0], bpnt[1], rr, 0, 7); cx.fill();
      if (sc.run === 6 && t > 0.55) burst(now, sc, 'षटकार!');
      else if (sc.run === 4 && t > 0.8) burst(now, sc, 'चौकार!');
      else if (sc.run >= 0 && sc.run < 4 && now - sc.t0 > 250) label(sc.run === 0 ? 'निर्धाव' : sc.run + ' धाव' + (sc.run > 1 ? 'ा' : ''), 26, '#fff');
    } else if (sc.k === 'out') {
      label('बाद!', 32, '#ff6b57');
    }
  }
  function burst(now, sc, txt) {
    if (!sc.parts) { sc.parts = []; for (var i = 0; i < 18; i++) sc.parts.push({ a: Math.random() * 6.3, s: 40 + Math.random() * 70, c: ['#F2A541', '#fff', '#C8412F', '#2fb35a'][i % 4] }); sc.pt = now; }
    var t = Math.min(1, (now - sc.pt) / 900);
    for (var j = 0; j < sc.parts.length; j++) { var p = sc.parts[j]; cx.fillStyle = p.c; cx.fillRect(W / 2 + Math.cos(p.a) * p.s * t, H * 0.36 + Math.sin(p.a) * p.s * t + 30 * t * t, 4, 4); }
    label(txt, Math.round(30 + 22 * Math.min(1, t * 3)), '#F2A541');
  }
  // ॲनिमेशन फक्त हालचाल असतानाच चालतो (बॅटरी वाचवण्यासाठी)
  function animate(untilMs) {
    var end = performance.now() + untilMs;
    cancelAnimationFrame(raf);
    var loop = function (now) {
      if (!root || !st) return;
      if (st.phase === 'ball') tickBall(now);
      if (!root || !st) return;
      draw(now);
      if (st.phase === 'ball' || now < end) raf = requestAnimationFrame(loop); else raf = 0;
    };
    loop(performance.now());
  }

  /* ---------- खेळ ---------- */
  function newGame(lvl) {
    var key = todayKey();
    st = { lvl: lvl, key: key, target: dailyTarget(key, lvl), ball: 0, runs: 0, wk: 0, log: [], phase: 'wait', t0: 0, dur: 1500, pos: 0, type: 'fast' };
    save(KL, lvl);
  }
  function zones(zc, zs) { return { six: 5 * zs, four: 12 * zs, two: 20 * zs, one: 28 * zs, zc: zc }; }
  function barBg(z) {
    var c = z.zc, s = [['#C8412F', -99], ['#e7873a', -z.one], ['#F2A541', -z.two], ['#9ccf5a', -z.four], ['#2fb35a', -z.six], ['#9ccf5a', z.six], ['#F2A541', z.four], ['#e7873a', z.two], ['#C8412F', z.one]];
    var parts = [];
    for (var i = 0; i < s.length; i++) {
      var from = i === 0 ? 0 : Math.max(0, Math.min(100, c + s[i][1])), to = i === s.length - 1 ? 100 : Math.max(0, Math.min(100, c + s[i + 1][1]));
      parts.push(s[i][0] + ' ' + from.toFixed(1) + '% ' + to.toFixed(1) + '%');
    }
    return 'linear-gradient(90deg,' + parts.join(',') + ')';
  }

  function drawLevels() {
    var cur = load(KL, 'med'), best = load(KB + '_lv', {});
    var h = '<div class="sog-lv"><div class="sog-sub">स्तर निवडा</div>';
    ['easy', 'med', 'hard'].forEach(function (k) {
      h += '<button class="sog-lvb' + (k === cur ? ' on' : '') + '" type="button" data-lv="' + k + '"><b>' + LV[k].n + '</b><span>आजचं लक्ष्य ' + dailyTarget(todayKey(), k) + ' धावा' + (best[k] ? ' · सर्वोत्तम ' + best[k] : '') + '</span></button>';
    });
    h += '<div class="sog-sub" style="font-size:14px">6 चेंडू, 2 विकेट. पांढरी पट्टी हिरव्या भागात आली की "फटका!" दाबा. वेगवान आणि फिरकी चेंडू वेगळे येतात.</div></div>';
    q('.sog-in').innerHTML = h;
    Array.prototype.forEach.call(root.querySelectorAll('[data-lv]'), function (b) {
      b.onclick = function () { clearAll(); newGame(b.getAttribute('data-lv')); drawPlay(); };
    });
  }

  function drawPlay() {
    var best = load(KB + '_lv', {});
    q('.sog-in').innerHTML =
      '<div class="sog-tgt"><span>' + LV[st.lvl].n + ' · लक्ष्य <b>' + st.target + '</b></span><span>हवे <b class="sog-need"></b></span></div>' +
      '<canvas class="sog-cv" aria-label="क्रिकेट मैदान"></canvas>' +
      '<div class="sog-type"></div>' +
      '<div class="sog-bar"><div class="sog-mk"></div></div>' +
      '<div class="sog-key"><span>लवकर</span><span>हिरवा = षटकार</span><span>उशीर</span></div>' +
      '<div class="sog-balls"></div>' +
      '<div class="sog-com">पांढरी पट्टी हिरव्या भागात आली की फटका मारा!</div>' +
      '<button class="sog-hit" type="button" disabled>फटका!</button>' +
      '<div class="sog-sub" style="text-align:center;font-size:14px">या स्तराचा सर्वोत्तम: ' + (best[st.lvl] || 0) + '</div>';
    cv = q('.sog-cv'); cx = null;
    try { cx = cv.getContext && cv.getContext('2d'); } catch (e) { cx = null; }
    if (cx) { fitCanvas(); scene = { k: 'idle' }; draw(performance.now()); }
    q('.sog-bar').style.background = barBg(zones(50, LV[st.lvl].zs));
    var hit = q('.sog-hit');
    hit.addEventListener('pointerdown', function (e) { e.preventDefault(); swing(); });
    hit.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); swing(); } });
    updateHud();
    later(bowl, 900);
  }

  function updateHud() {
    var need = Math.max(0, st.target - st.runs), left = 6 - st.ball;
    var n = q('.sog-need'); if (n) n.textContent = need + ' धावा, ' + left + ' चेंडू';
    var b = q('.sog-balls'); if (!b) return;
    var h = '';
    for (var i = 0; i < 6; i++) {
      var r = st.log[i];
      h += '<span class="' + (r === 'W' ? 'sog-w' : (r === 6 || r === 4) ? 'sog-s' : '') + '">' + (r == null ? '' : r === 0 ? '•' : r) + '</span>';
    }
    b.innerHTML = h;
  }

  function bowl() {
    if (!root || !st || st.phase === 'done') return;
    var L = LV[st.lvl];
    var type = Math.random() < 0.55 ? 'fast' : 'spin';
    var base = Math.max(L.min, L.base - st.ball * L.step);
    st.type = type;
    st.dur = type === 'fast' ? base * 0.85 : base * 1.15;
    st.zc = type === 'fast' ? 50 + (Math.random() * 8 - 4) : 50 + (Math.random() * 16 - 8);
    st.z = zones(st.zc, L.zs);
    st.phase = 'ball'; st.t0 = performance.now(); st.pos = 0;
    q('.sog-bar').style.background = barBg(st.z);
    q('.sog-type').textContent = type === 'fast' ? '🔥 वेगवान चेंडू' : '🌀 फिरकी चेंडू (शेवटी वेग वाढतो)';
    q('.sog-hit').disabled = false;
    scene = { k: 'ball', p: 0, type: type, turn: Math.random() < 0.5 ? -0.9 : 0.9 };
    animate(0);
  }

  function tickBall(now) {
    var p = (now - st.t0) / st.dur;
    var m = st.type === 'spin' ? Math.pow(Math.min(1, p), 1.6) : Math.min(1, p); // फिरकी: आधी हळू, शेवटी झटकन
    st.pos = m; if (scene && scene.k === 'ball') scene.p = m;
    var mk = q('.sog-mk'); if (mk) mk.style.left = (m * 100) + '%';
    if (p >= 1) result('b'); // फटका नाही = बोल्ड
  }

  function swing() {
    if (!st || st.phase !== 'ball') return;
    var x = st.pos * 100, z = st.z, dz = Math.abs(x - z.zc), r;
    if (dz > 42) r = 'c';
    else if (dz <= z.six) r = 6;
    else if (dz <= z.four) r = 4;
    else if (dz <= z.two) r = 2;
    else if (dz <= z.one) r = 1;
    else r = 0;
    result(r);
  }

  function result(r) {
    var now = performance.now();
    st.phase = 'gap';
    q('.sog-hit').disabled = true;
    var com = q('.sog-com'), side = Math.random() < 0.5 ? -1 : 1, gap = 1100;
    if (r === 'b' || r === 'c') {
      st.wk++; st.log.push('W');
      if (r === 'c') {
        SND.bat(false);
        scene = { k: 'shot', run: -1, t0: now, dur: 700, ex: W / 2 + side * 40, ey: H * 0.3, h: 90, grow: 4, hitAt: now };
        later(function () { if (root && st) { scene = { k: 'out', how: 'c', t0: performance.now() }; animate(500); } }, 700);
        later(SND.out, 650);
      } else { scene = { k: 'out', how: 'b', t0: now }; SND.out(); }
      com.textContent = pick(LINES[r]); vib(120); gap = 1400;
    } else {
      st.runs += r; st.log.push(r);
      if (r > 0) SND.bat(r >= 4); else SND.tick();
      if (r === 6) { scene = { k: 'shot', run: 6, t0: now, dur: 900, ex: W / 2 + side * W * 0.42, ey: -40, h: 120, grow: 9, hitAt: now }; later(function () { SND.cheer(true); }, 300); vib(40); gap = 1500; }
      else if (r === 4) { scene = { k: 'shot', run: 4, t0: now, dur: 700, ex: side < 0 ? 4 : W - 4, ey: H * 0.55, h: 8, grow: 0, hitAt: now }; later(function () { SND.cheer(false); }, 450); gap = 1300; }
      else if (r > 0) scene = { k: 'shot', run: r, t0: now, dur: 650, ex: W / 2 + side * W * 0.3, ey: H * 0.35, h: 14, grow: 0, hitAt: now };
      else scene = { k: 'shot', run: 0, t0: now, dur: 300, ex: W / 2 + side * 20, ey: H - 40, h: 4, grow: 0, hitAt: now };
      com.textContent = pick(LINES[r]);
    }
    animate(reduce ? 60 : gap);
    st.ball++;
    updateHud();
    var over = st.ball >= 6 || st.wk >= 2 || st.runs >= st.target;
    later(over ? finish : bowl, over ? gap + 200 : gap);
  }

  function finish() {
    if (!root || !st) return;
    st.phase = 'done'; cancelAnimationFrame(raf); raf = 0; cv = cx = null; scene = null;
    var best = load(KB, 0), bl = load(KB + '_lv', {}), lvBest = bl[st.lvl] || 0;
    var newBest = st.runs > lvBest;
    if (newBest) { bl[st.lvl] = st.runs; save(KB + '_lv', bl); }
    if (st.runs > best) save(KB, st.runs);
    var day = load(KD, {});
    if (day.d !== st.key) day = { d: st.key, best: 0, plays: 0 };
    day.plays++; if (st.runs > day.best) day.best = st.runs;
    save(KD, day);
    var won = st.runs >= st.target;
    if (won) SND.cheer(true);
    q('.sog-in').innerHTML =
      '<div class="sog-ad"></div>' +
      '<div class="sog-res">' +
      '<div class="sog-card"><div class="sog-sub">' + LV[st.lvl].n + ' · ' + (won ? '🏆 आजचं लक्ष्य पूर्ण!' : 'लक्ष्य ' + st.target + ' धावा, थोडक्यात हुकलं') + '</div>' +
      '<div class="sog-big">' + st.runs + '/' + st.wk + '</div>' +
      '<div class="sog-sub">' + st.ball + ' चेंडू · ' + st.log.map(function (r) { return r === 0 ? '•' : r; }).join(' ') + '</div></div>' +
      '<div class="sog-card">' + (newBest ? '⭐ या स्तराचा नवीन सर्वोत्तम स्कोअर!' : 'या स्तराचा सर्वोत्तम: <b>' + Math.max(lvBest, st.runs) + '</b>') + ' · आजचा सर्वोत्तम: <b>' + day.best + '</b></div>' +
      '<button class="sog-btn sog-bg sog-again" type="button">पुन्हा खेळा</button>' +
      '<button class="sog-btn sog-bn sog-lvl" type="button">स्तर बदला</button>' +
      '<button class="sog-btn sog-bw sog-share" type="button">WhatsApp वर स्कोअर शेअर करा</button>' +
      '<button class="sog-btn sog-bn sog-close" type="button">होम पेजवर परत</button>' +
      '</div>';
    var lvl = st.lvl;
    q('.sog-again').onclick = function () { clearAll(); newGame(lvl); drawPlay(); };
    q('.sog-lvl').onclick = function () { clearAll(); drawLevels(); };
    q('.sog-share').onclick = share;
    q('.sog-close').onclick = function () { close(); };
    adCheck();
    adTimer = setInterval(adCheck, 3000); // सामना सुरू झाला तर लगेच जाहिरात काढणे
  }

  // Google जाहिरात: फक्त निकाल पानावर. लाइव्ह सामना असेल, इंटरनेट नसेल किंवा सेटिंग बंद असेल तर काहीच नाही.
  function adCheck() {
    if (!root) return;
    var box = q('.sog-ad'); if (!box) return;
    var allow = (GADS.on || GADS.demo) && !anyLive() && navigator.onLine !== false;
    if (!allow) { if (box.firstChild) box.innerHTML = ''; return; }
    if (box.firstChild) return;
    if (GADS.demo) { box.innerHTML = '<div class="sog-adx">Google जाहिरात इथे (नमुना)<br>कोणताही सामना लाइव्ह असेल तर ही जागा आपोआप गायब होते</div>'; return; }
    if (!GADS.client || !GADS.slot) return;
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle'; ins.style.display = 'block';
    ins.setAttribute('data-ad-client', GADS.client); ins.setAttribute('data-ad-slot', GADS.slot);
    ins.setAttribute('data-ad-format', 'auto'); ins.setAttribute('data-full-width-responsive', 'true');
    box.appendChild(ins);
    if (!document.querySelector('script[data-dpls-ads]')) {
      var s = document.createElement('script'); s.async = true; s.setAttribute('data-dpls-ads', '1');
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(GADS.client);
      s.crossOrigin = 'anonymous'; document.head.appendChild(s);
    }
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
  }

  function share() {
    if (!st) return;
    var t = 'मी DPLS सुपर ओव्हरमध्ये (' + LV[st.lvl].n + ' स्तर) ' + st.runs + ' धावा केल्या! आजचं लक्ष्य ' + st.target + ' धावा. तुम्ही खेळून बघा: ' + APP_LINK;
    if (navigator.share) { navigator.share({ text: t }).catch(function (e) { if (!e || e.name !== 'AbortError') wa(t); }); return; }
    wa(t);
  }
  function wa(t) {
    var a = document.createElement('a');
    a.href = 'https://wa.me/?text=' + encodeURIComponent(t); a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
  }

  function setMute(m) {
    muted = m; save(KM, m);
    var b = q('.sog-snd'); if (b) { b.textContent = m ? '🔇' : '🔊'; b.setAttribute('aria-label', m ? 'आवाज चालू करा' : 'आवाज बंद करा'); }
    try { if (AC) { if (m) AC.suspend(); else AC.resume(); } } catch (e) {}
  }

  function onVis() {
    if (!root) return;
    if (document.hidden) {
      try { if (AC) AC.suspend(); } catch (e) {}
      if (st && st.phase === 'ball') { // फोन बाजूला: चेंडू थांबवा, परत आल्यावर नवीन चेंडू
        cancelAnimationFrame(raf); raf = 0; st.phase = 'gap';
        var h = q('.sog-hit'); if (h) h.disabled = true;
        scene = { k: 'idle' };
      }
    } else {
      try { if (AC && !muted) AC.resume(); } catch (e) {}
      if (st && st.phase === 'gap' && !timers.length) later(bowl, 700);
    }
  }
  function onResize() { if (cv && cx && st) { fitCanvas(); draw(performance.now()); } }

  function onPop(e) {
    if (!root) return;
    e.stopImmediatePropagation(); // गेम उघडा असताना फोनचं Back बटण = फक्त गेम बंद
    histPushed = false;
    close(true);
  }

  function open() {
    if (root) return;
    if (!document.getElementById('sog-css')) { var s = el('style'); s.id = 'sog-css'; s.textContent = CSS; document.head.appendChild(s); }
    root = el('div', 'sog');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'सुपर ओव्हर गेम');
    root.innerHTML = '<div class="sog-top"><b>🏏 सुपर ओव्हर</b><button class="sog-snd" type="button"></button><button class="sog-x" type="button" aria-label="बंद करा">✕</button></div><div class="sog-in"></div>';
    document.body.appendChild(root);
    document.body.style.overflow = 'hidden';
    q('.sog-x').onclick = function () { close(); };
    q('.sog-snd').onclick = function () { setMute(!muted); if (!muted) SND.tick(); };
    setMute(muted);
    audio(); // बटण दाबल्यानंतरच फोन आवाज सुरू करू देतो
    window.dplsGameOpen = true;
    try { if (typeof window.p4Hide === 'function') window.p4Hide(); } catch (e) {}
    try { history.pushState({ dplsGame: 1 }, ''); histPushed = true; } catch (e) {}
    window.addEventListener('popstate', onPop, true);
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('resize', onResize);
    st = null; drawLevels();
  }

  function close(fromPop) {
    if (!root || closing) return;
    closing = true;
    clearAll();
    document.removeEventListener('visibilitychange', onVis);
    window.removeEventListener('resize', onResize);
    root.remove(); root = null; st = null; cv = cx = null; scene = null;
    try { if (AC) AC.suspend(); } catch (e) {}
    document.body.style.overflow = '';
    window.dplsGameOpen = false;
    if (!fromPop && histPushed) {
      histPushed = false;
      var swallow = function (e) { e.stopImmediatePropagation(); window.removeEventListener('popstate', swallow, true); };
      window.removeEventListener('popstate', onPop, true);
      window.addEventListener('popstate', swallow, true);
      try { history.back(); } catch (e) { window.removeEventListener('popstate', swallow, true); }
    } else {
      window.removeEventListener('popstate', onPop, true);
    }
    closing = false;
    try { if (typeof window.render === 'function') window.render(); } catch (e) {}
  }

  function info() {
    var key = todayKey(), day = load(KD, {});
    return { target: dailyTarget(key, 'med'), best: load(KB, 0), today: day.d === key ? day.best : null };
  }

  window.DPLSGame = { open: open, close: close, info: info, _anyLive: anyLive, _target: dailyTarget };
})();
