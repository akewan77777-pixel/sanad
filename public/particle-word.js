/* سند particle word — plain script, no framework. */
(function () {
  'use strict';
  function boot() {
    var host = document.getElementById('kx-particle-word');
    if (!host || host.dataset.kxDone === '1') return;
    host.dataset.kxDone = '1';
    var canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '\u0633\u0646\u062F');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    host.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var parts = [], W = 0, H = 0, raf = 0, settled = 0;
    var ptr = { x: -9999, y: -9999, r: 30 };

    function isDark() {
      var el = document.documentElement;
      var t = (el.getAttribute('data-theme') || '').toLowerCase();
      if (t) return t === 'dark';
      return el.classList.contains('dark');
    }

    function palette() {
      return isDark()
        ? { a: [239, 235, 255], b: [169, 154, 245] }
        : { a: [42, 33, 64], b: [109, 91, 208] };
    }

    function build() {
      var rect = canvas.getBoundingClientRect();
      W = Math.max(1, Math.round(rect.width));
      H = Math.max(1, Math.round(rect.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var fam = getComputedStyle(document.body).getPropertyValue('--font-display').trim() ||
                "'Ko Khalaya', 'Thmanyah Display', system-ui, sans-serif";
      var WORD = '\u0633\u0646\u062F'; /* سند */
      var off = document.createElement('canvas');
      off.width = W; off.height = H;
      var o = off.getContext('2d');
      if (!o) return;
      var size = Math.round(H * 0.9), box = null, tries = 0;
      while (tries++ < 5) {
        o.clearRect(0, 0, W, H);
        o.fillStyle = '#fff';
        o.textAlign = 'center';
        o.textBaseline = 'middle';
        o.direction = 'rtl';
        o.font = '700 ' + size + 'px ' + fam;
        o.fillText(WORD, W / 2, H / 2);
        var data = o.getImageData(0, 0, W, H).data;
        var minX = W, maxX = -1, minY = H, maxY = -1;
        for (var yy = 0; yy < H; yy++) {
          for (var xx = 0; xx < W; xx++) {
            if (data[(yy * W + xx) * 4 + 3] > 40) {
              if (xx < minX) minX = xx;
              if (xx > maxX) maxX = xx;
              if (yy < minY) minY = yy;
              if (yy > maxY) maxY = yy;
            }
          }
        }
        if (maxX < 0) { size = Math.round(size * 0.7); continue; }
        box = { w: maxX - minX + 1, h: maxY - minY + 1, minX: minX, minY: minY };
        var fitW = (W * 0.94) / box.w, fitH = (H * 0.86) / box.h;
        var fit = Math.min(fitW, fitH);
        if (fit > 1.06 && size < H * 3) { size = Math.round(size * Math.min(fit, 1.6)); continue; }
        if (fit < 0.94) { size = Math.round(size * fit); continue; }
        break;
      }
      if (!box) return;
      var d = o.getImageData(0, 0, W, H).data;
      parts = [];
      var cx = box.minX + box.w / 2, cy = box.minY + box.h / 2;
      var ox = W / 2 - cx, oy = H / 2 - cy;
      var step = W > 300 ? 1.6 : 1.3;
      for (var y = 0; y < H; y += step) {
        for (var x = 0; x < W; x += step) {
          if (d[((y | 0) * W + (x | 0)) * 4 + 3] > 110) {
            parts.push({
              x: W / 2 + (Math.random() - 0.5) * W, y: H / 2 + (Math.random() - 0.5) * H,
              tx: x + ox, ty: y + oy, vx: 0, vy: 0,
              s: 1.15 + Math.random() * 0.5, a: 0.72 + Math.random() * 0.28,
              c: Math.random()
            });
          }
        }
      }
      settled = 0;
    }

    function step() {
      var moving = 0;
      for (var i = 0; i < parts.length; i++) {
        var p = parts[i];
        var dx0 = p.tx - p.x, dy0 = p.ty - p.y;
        if (dx0 * dx0 + dy0 * dy0 < 0.04 && Math.abs(p.vx) < 0.04 && Math.abs(p.vy) < 0.04) {
          p.x = p.tx; p.y = p.ty; p.vx = 0; p.vy = 0; continue;
        }
        moving++;
        p.vx = (p.vx + dx0 * 0.22) * 0.52;
        p.vy = (p.vy + dy0 * 0.22) * 0.52;
        var dx = p.x - ptr.x, dy = p.y - ptr.y, d2 = dx * dx + dy * dy, r2 = ptr.r * ptr.r;
        if (d2 < r2 && d2 > 0.01) {
          var dd = Math.sqrt(d2), f = (1 - dd / ptr.r) * 3.2;
          p.vx += (dx / dd) * f; p.vy += (dy / dd) * f;
        }
        p.x += p.vx; p.y += p.vy;
      }
      return moving;
    }

    function paint() {
      var pal = palette();
      ctx.clearRect(0, 0, W, H);
      for (var j = 0; j < parts.length; j++) {
        var q = parts[j];
        var r = Math.round(pal.a[0] + (pal.b[0] - pal.a[0]) * q.c);
        var g = Math.round(pal.a[1] + (pal.b[1] - pal.a[1]) * q.c);
        var b = Math.round(pal.a[2] + (pal.b[2] - pal.a[2]) * q.c);
        ctx.fillStyle = 'rgba(' + r + ',' + g + ',' + b + ',' + q.a + ')';
        ctx.fillRect(q.x, q.y, q.s, q.s);
      }
    }

    function frame() {
      var moving = step();
      paint();
      raf = requestAnimationFrame(frame);
    }

    function drawOnce() { build(); step(); paint(); }

    build();
    if (reduce) { drawOnce(); }
    else { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); }

    window.addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top;
    }, { passive: true });
    window.addEventListener('pointerleave', function () { ptr.x = -9999; ptr.y = -9999; }, { passive: true });
    var ro = new ResizeObserver(function () { build(); if (reduce) drawOnce(); });
    ro.observe(canvas);
    new MutationObserver(function () { if (reduce) drawOnce(); else paint(); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  }

  /* React owns the host element. Injecting the canvas before hydration finishes
     makes the client tree disagree with the server HTML (React #418), so wait for
     the app to say it is hydrated, then wait for the host to actually be mounted
     (it can arrive in a later client render). */
  var tries = 0, timer = 0;
  function tryBoot() {
    if (!window.__kxHydrated) return;
    var host = document.getElementById('kx-particle-word');
    if (host && host.dataset.kxDone !== '1') {
      window.__kxParticleState = 'booted';
      boot();
      return;
    }
    if (host) { window.__kxParticleState = 'done'; return; }
    if (++tries > 80) { window.__kxParticleState = 'no-host'; return; }
    timer = window.setTimeout(tryBoot, 150);
  }
  function start() {
    window.__kxParticleState = 'hydrated';
    tryBoot();
  }
  if (window.__kxHydrated) start();
  else window.addEventListener('kx:hydrated', start, { once: true });
  /* the host may mount after hydration: watch for it */
  try {
    new MutationObserver(function () { if (window.__kxHydrated) tryBoot(); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (_) {}
  /* last resort if the signal never comes: the app is not hydrating anyway */
  window.addEventListener('load', function () {
    setTimeout(function () { if (!window.__kxHydrated) boot(); }, 4000);
  });
})();
