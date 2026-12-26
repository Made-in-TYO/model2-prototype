/*
  Ходьба персонажа, версия v6: общая часть для карты (map.js) и для университета (uni.js).
  Путь из точек, время, следы, круг цели, сам персонаж и затемнение при переходе между сценами.
  Персонаж ходит только к цели, по нажатию на нее. Путь состоит из прямых отрезков вдоль осей.
*/
(function () {
  "use strict";

  var SPR = window.M2_SPRITES;
  var TRACE_MS = 900; // след светится и тает

  // ---------- Путь ----------
  function pathLength(pts) {
    var L = 0;
    for (var i = 1; i < pts.length; i++) L += Math.abs(pts[i].x - pts[i - 1].x) + Math.abs(pts[i].y - pts[i - 1].y);
    return L;
  }
  // Убирает повторы: соседние одинаковые точки.
  function clean(pts) {
    return pts.filter(function (p, i) { return i === 0 || p.x !== pts[i - 1].x || p.y !== pts[i - 1].y; });
  }
  // Точка на пути через долю k (0-1) и направление на этом отрезке.
  function along(pts, k) {
    var need = pathLength(pts) * Math.max(0, Math.min(1, k));
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], seg = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
      if (need <= seg || i === pts.length - 1) {
        var t = seg ? Math.min(1, need / seg) : 1;
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dir: b.x > a.x ? "right" : (b.x < a.x ? "left" : (b.y < a.y ? "up" : "down")) };
      }
      need -= seg;
    }
    return { x: pts[0].x, y: pts[0].y, dir: "down" };
  }

  // ---------- Время ----------
  function clock() {
    try { if (window.performance && window.performance.now) return window.performance.now(); } catch (e) { /* нет */ }
    return Date.now();
  }
  function raf(fn) {
    try { if (window.requestAnimationFrame) return window.requestAnimationFrame(fn); } catch (e) { /* нет */ }
    return setTimeout(fn, 40);
  }

  // ---------- Затемнение между сценами ----------
  function fadeLayer() {
    var f = document.getElementById("fade");
    if (!f) {
      f = document.createElement("div");
      f.id = "fade";
      f.className = "fade";
      f.setAttribute("aria-hidden", "true");
      document.body.appendChild(f);
    }
    return f;
  }
  function fadeIn() { fadeLayer().classList.add("fade--on"); }
  function fadeOut() { var f = document.getElementById("fade"); if (f) f.classList.remove("fade--on"); }

  // ---------- Следы ----------
  function glow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(255,150,40,0.35)";
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.55, ry * 1.7, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,190,80,0.65)";
    ctx.beginPath(); ctx.ellipse(0, 0, rx * 1.2, ry * 1.28, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fffbd6";
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  // Рисует следы и возвращает список тех, что еще не растаяли. a - размер пикселя персонажа.
  function drawTraces(ctx, list, now, a) {
    list = list.filter(function (t) { return now - t.at < TRACE_MS; });
    list.forEach(function (t) {
      var flat = t.dir === "left" || t.dir === "right";
      glow(ctx, t.x, t.y, (flat ? 3.6 : 2.3) * a * t.s, (flat ? 1.8 : 2.9) * a * t.s, Math.min(1, 1.5 - 1.5 * (now - t.at) / TRACE_MS));
    });
    return list;
  }

  // ---------- Круг цели ----------
  function drawRing(ctx, x, y, now, a) {
    var r = (10.5 + Math.sin(now / 90) * 0.8) * a * 0.92;
    ctx.save();
    ctx.translate(x, y - 3.4 * a);
    ctx.scale(1, 0.42);
    [["rgba(255,140,30,0.35)", 6], ["#ffb347", 4], ["#fffbd6", 2]].forEach(function (s) {
      ctx.strokeStyle = s[0];
      ctx.lineWidth = s[1] * a;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke();
    });
    ctx.fillStyle = "rgba(255,246,190,0.75)";
    ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 7); ctx.fill();
    ctx.restore();
  }

  // ---------- Персонаж ----------
  // o: avatar - номер, look - куда смотрит, frame - кадр (0 стоит, 1-8 шаг), x, y - где стоят ноги, s - размер его пикселя, dpr.
  function drawHero(ctx, o) {
    var s = o.s, d = o.dpr;
    var x = Math.round((o.x - SPR.CENTER_X * s) * d) / d, y = Math.round((o.y - SPR.FEET_Y * s) * d) / d;
    ctx.save();
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = "#4a265c";
    ctx.beginPath(); ctx.ellipse(o.x, o.y - 0.6 * s, 8.4 * s, 2.7 * s, 0, 0, 7); ctx.fill();
    ctx.restore();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(SPR.avatarBig(o.avatar || 0, o.look, o.frame), x, y, SPR.W * s, SPR.H * s);
  }

  window.M2_WALK = {
    TRACE_MS: TRACE_MS, pathLength: pathLength, clean: clean, along: along, clock: clock, raf: raf, fadeIn: fadeIn, fadeOut: fadeOut,
    drawTraces: drawTraces, drawRing: drawRing, drawHero: drawHero
  };
})();
