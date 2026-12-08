/* 1回限りの合宿代理店 v2 — 画面の動き。
   外へは何も送らない。頁の中だけで完結させる（関係者限定・守秘のため）。 */
(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- 頭の帯／手のひらの下の釦 ---- */
  var header = document.getElementById('header');
  var sticky = document.getElementById('sticky');
  var onScroll = function () {
    var y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (sticky) sticky.classList.toggle('is-in', y > window.innerHeight * 0.9);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---- 間奏：ハグのトレーニング ----
     節を通り抜けるあいだ（画面は止まったまま）の進み具合で、段階を切り替える。
     0：浮かぶ言葉 → 1：線を引く → 2：溶けて、言い直す → 3：補足 */
  var pv = document.getElementById('training');
  var ps = document.getElementById('pivotStage');
  if (pv && ps) {
    if (reduce || !('CSS' in window && CSS.supports('position', 'sticky'))) {
      pv.classList.add('is-static'); ps.setAttribute('data-step', 'static');
    } else {
      var pTick = false;
      var pUpdate = function () {
        pTick = false;
        var r = pv.getBoundingClientRect(), span = pv.offsetHeight - window.innerHeight;
        var prog = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 1;
        var step = prog < 0.14 ? 0 : prog < 0.36 ? 1 : prog < 0.62 ? 2 : 3;
        if (ps.getAttribute('data-step') !== String(step)) ps.setAttribute('data-step', String(step));
      };
      window.addEventListener('scroll', function () { if (!pTick) { pTick = true; requestAnimationFrame(pUpdate); } }, { passive: true });
      window.addEventListener('resize', pUpdate);
      pUpdate();
    }
  }

  /* ---- 1・3・5・7 の輪の点を置く ---- */
  var g = document.getElementById('ringsDots');
  if (g) {
    var NS = 'http://www.w3.org/2000/svg';
    var rings = [{ r: 62, n: 1 }, { r: 108, n: 3 }, { r: 154, n: 5 }, { r: 200, n: 7 }];
    var k = 0;
    rings.forEach(function (ring, ri) {
      for (var i = 0; i < ring.n; i++) {
        var a = -Math.PI / 2 + (i / ring.n) * Math.PI * 2 + ri * 0.35;
        var c = document.createElementNS(NS, 'circle');
        c.setAttribute('class', 'rings__dot');
        c.setAttribute('cx', (220 + ring.r * Math.cos(a)).toFixed(1));
        c.setAttribute('cy', (220 + ring.r * Math.sin(a)).toFixed(1));
        c.setAttribute('r', ri === 0 ? 9 : 7);
        c.style.setProperty('--t', (0.3 + ri * 0.45 + i * 0.06).toFixed(2) + 's');
        g.appendChild(c);
        k++;
      }
    });
  }

  /* ---- 500人の光 ----
     500 の灯りを、ひとつの点（あなた）から波のように灯す。見出しの数字も一緒に数える。
     ひとりのハグが次のひとりへ、という «1・3・5・7» の続きを、目で見えるようにするため。 */
  var cv = document.getElementById('lightCanvas');
  var num = document.getElementById('lightNum');
  var lightSec = document.getElementById('light');
  if (cv && cv.getContext && lightSec) {
    var ctx = cv.getContext('2d');
    var N = 500, pts = [], W = 0, H = 0, dpr = 1, t0 = 0, started = false, raf = 0;
    var seed = 7; var rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (var i = 0; i < N; i++) {
      // 街の灯りのように、下半分に厚く、上は疎らに
      var y = Math.pow(rnd(), 0.62);
      pts.push({ x: rnd(), y: 0.12 + y * 0.86, r: 0.7 + rnd() * 1.5, ph: rnd() * 6.28, sp: 0.6 + rnd() * 1.2, at: 0 });
    }
    // あなた＝下中央から近い順に灯す（少し揺らぎを入れて、波がまっすぐにならないように）
    var ox = 0.5, oy = 0.96;
    pts.forEach(function (p) { p.d = Math.hypot((p.x - ox) * 1.6, p.y - oy) + rnd() * 0.08; });
    pts.sort(function (a, b) { return a.d - b.d; });
    var DUR = 4200;
    pts.forEach(function (p, i) { p.at = Math.pow(i / N, 0.85) * DUR; });

    var sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
    var sg = sprite.getContext('2d'); var gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.18, 'rgba(244,214,140,.85)');
    gr.addColorStop(.45, 'rgba(219,183,99,.25)'); gr.addColorStop(1, 'rgba(219,183,99,0)');
    sg.fillStyle = gr; sg.fillRect(0, 0, 64, 64);

    var size = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = lightSec.clientWidth; H = lightSec.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    var draw = function (now) {
      var el = started ? now - t0 : 0;
      ctx.clearRect(0, 0, W, H);
      var lit = 0, scale = Math.max(1, W / 900);
      for (var i = 0; i < N; i++) {
        var p = pts[i], k = reduce ? 1 : Math.min(1, Math.max(0, (el - p.at) / 700));
        if (k <= 0) continue;
        lit++;
        var tw = reduce ? 1 : 0.72 + 0.28 * Math.sin(now / 1000 * p.sp + p.ph);
        var flare = 1 + (1 - k) * 1.6; // 灯った瞬間だけ少し大きく
        var s = p.r * 9 * scale * flare;
        ctx.globalAlpha = k * tw;
        ctx.drawImage(sprite, p.x * W - s / 2, p.y * H - s / 2, s, s);
      }
      ctx.globalAlpha = 1;
      if (num && started) num.textContent = String(lit);
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    if (num && !reduce) num.textContent = '0';
    size();
    window.addEventListener('resize', function () { size(); if (reduce) draw(0); });
    var start = function () {
      if (started) return; started = true;
      if (reduce) { draw(0); if (num) num.textContent = '500'; return; }
      if (num) num.textContent = '0';
      t0 = performance.now(); raf = requestAnimationFrame(draw);
    };
    if ('IntersectionObserver' in window) {
      var lio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > 0.35) { start(); } });
      }, { threshold: [0, 0.35, 0.6] });
      lio.observe(lightSec);
    } else { start(); }
    // 画面外では描かない
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) cancelAnimationFrame(raf); else if (started && !reduce) raf = requestAnimationFrame(draw);
    });
  }

  /* ---- 下から現れる（輪・光にも使う） ---- */
  var targets = document.querySelectorAll('.reveal');
  var show = function (t) { t.classList.add('is-in'); };
  if ('IntersectionObserver' in window && targets.length && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });
    targets.forEach(function (t) { io.observe(t); });
  } else {
    targets.forEach(show);
  }

  /* ---- ハグの輪 ----
     送信しない。この端末の localStorage にだけ置く。
     «誰を思い浮かべたか» は、その人のものであって、こちらが預かるものではない。 */
  var KEY = 'bc-alliance-v2.hugs';
  var form = document.getElementById('hugForm');
  var input = document.getElementById('hugName');
  var list = document.getElementById('hugList');
  var msg = document.getElementById('hugMsg');
  var clr = document.getElementById('hugClear');
  var names = [];
  try { names = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(names)) names = []; } catch (e) { names = []; }

  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(names)); } catch (e) {} };
  var message = function (n) {
    if (n === 0) return 'まずは、ひとり。';
    if (n === 1) return 'ひとり目のハグ。それで、もう十分です。';
    if (n < 3) return n + '人の「私」へ。あたたかさが、ひろがっていきます。';
    if (n < 5) return n + '人の「私」へ。あなたの輪が、灯りはじめています。';
    if (n < 7) return n + '人の「私」へ。その光が、3月の500の光になります。';
    return n + '人の「私」へ。たくさんの愛を、ありがとうございます。';
  };
  var render = function () {
    if (!list) return;
    list.textContent = '';
    names.forEach(function (nm, idx) {
      var li = document.createElement('li');
      li.className = 'hug__item';
      var span = document.createElement('span');
      span.textContent = nm + ' さん';
      var x = document.createElement('button');
      x.type = 'button'; x.className = 'hug__x'; x.textContent = '×';
      x.setAttribute('aria-label', nm + ' さんを消す');
      x.addEventListener('click', function () { names.splice(idx, 1); save(); render(); });
      li.appendChild(span); li.appendChild(x);
      list.appendChild(li);
    });
    if (msg) msg.textContent = message(names.length);
  };
  if (form && input) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = input.value.replace(/\s+/g, ' ').trim();
      if (!v) { input.focus(); return; }
      names.push(v.slice(0, 24));
      save(); render();
      input.value = ''; input.focus();
    });
  }
  if (clr) {
    clr.addEventListener('click', function () {
      names = [];
      try { localStorage.removeItem(KEY); } catch (e) {}
      render();
    });
  }
  render();

  /* ---- まだ差し替えていない申込み先 ----
     alert は埋め込み先で止められることがあるので、頁の中の注記を光らせて知らせる。 */
  var ab = document.getElementById('applyBtn');
  var an = document.getElementById('applyNote');
  if (ab && ab.getAttribute('data-ph') === '1') {
    ab.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (an) {
        an.classList.remove('is-flash'); void an.offsetWidth; an.classList.add('is-flash');
        an.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }
    });
  }
})();
