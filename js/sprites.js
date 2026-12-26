/*
  Рисунки кодом, версия v6: персонаж (6 вариантов, 4 направления, 8 кадров шага), флажок «Пройдено», значки стендов.
  Здания, деревья, клумбы, брусчатка и небо - картинки из папки img (см. scene.js), они вырезаны из прототипа.
  Персонаж собирается из деталей (голова, туловище, рюкзак, руки, ноги). Каждая деталь - маска на сетке 30x52,
  вокруг нее темный контур в один пиксель, внутри свет сверху и тень снизу, как у людей на прототипе.
  Один пиксель персонажа примерно равен одному пикселю рисунка фона, поэтому они смотрятся вместе.
*/
(function () {
  "use strict";

  var W = 30, H = 52;
  var TOP = 2; // запас сверху, чтобы прическа не обрезалась, когда персонаж покачивается
  var FEET_Y = 47 + TOP; // нижний край подошвы (ноги стоят на этой строке)
  var CENTER_X = 15;
  var STEPS = 8; // кадров в одном цикле шага (два шага)
  var DIRS = ["down", "up", "left", "right"];
  var LINE = "#2a1a22"; // контур

  // ---------- Маски ----------
  function mask(test) {
    var m = new Uint8Array(W * H);
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (test(x + 0.5, y + 0.5 - TOP)) m[y * W + x] = 1;
    return m;
  }
  function oval(cx, cy, rx, ry) {
    return function (x, y) { var a = (x - cx) / rx, b = (y - cy) / ry; return a * a + b * b <= 1; };
  }
  // Прямоугольник со скругленными углами радиуса r.
  function box(x0, y0, x1, y1, r) {
    return function (x, y) {
      if (x < x0 || x > x1 || y < y0 || y > y1) return false;
      var dx = Math.max(x0 + r - x, x - (x1 - r), 0), dy = Math.max(y0 + r - y, y - (y1 - r), 0);
      return dx * dx + dy * dy <= r * r + 0.3;
    };
  }
  // Толстая линия из точек [x, y] толщиной d: рукав или штанина.
  function limb(pts, d) {
    return function (x, y) {
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], vx = b[0] - a[0], vy = b[1] - a[1], q = vx * vx + vy * vy;
        var t = q ? Math.max(0, Math.min(1, ((x - a[0]) * vx + (y - a[1]) * vy) / q)) : 0;
        var dx = x - a[0] - vx * t, dy = y - a[1] - vy * t;
        if (dx * dx + dy * dy <= d * d / 4) return true;
      }
      return false;
    };
  }
  function any() {
    var fs = arguments;
    return function (x, y) { for (var i = 0; i < fs.length; i++) if (fs[i](x, y)) return true; return false; };
  }
  function both(f, g) { return function (x, y) { return f(x, y) && g(x, y); }; }
  function minus(f, g) { return function (x, y) { return f(x, y) && !g(x, y); }; }
  function above(yy) { return function (x, y) { return y < yy; }; }
  function moved(f, dx, dy) { return function (x, y) { return f(x - dx, y - dy); }; }

  // ---------- Сборка кадра ----------
  function Frame() { this.c = new Array(W * H).fill(null); }
  Frame.prototype.dot = function (x, y, color) { y += TOP; if (x >= 0 && x < W && y >= 0 && y < H) this.c[y * W + x] = color; };
  Frame.prototype.row = function (x, y, n, color) { for (var i = 0; i < n; i++) this.dot(x + i, y, color); };
  // Деталь: контур снаружи маски, внутри цвет col = [основной, тень, свет].
  Frame.prototype.part = function (test, col, noLine) {
    var m = mask(test), c = this.c;
    function on(x, y) { return x >= 0 && x < W && y >= 0 && y < H && m[y * W + x] === 1; }
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
      if (!noLine && !on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) c[y * W + x] = LINE;
    }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!on(x, y)) continue;
      var shade = !on(x, y + 1) || !on(x - 1, y) || (!on(x, y + 2) && !on(x - 2, y));
      var light = !on(x, y - 1) || (!on(x, y - 2) && !on(x + 2, y));
      c[y * W + x] = shade ? col[1] : (light ? col[2] : col[0]);
    }
  };

  // ---------- Шаг: где стопа и рука в кадре f (1-8), 0 - стоит ----------
  // Стопа половину цикла стоит на земле и уходит назад, вторую половину поднята и идет вперед.
  function foot(f, half) {
    if (!f) return { go: 0, up: 0 };
    var p = ((f - 1) / STEPS + (half ? 0.5 : 0)) % 1;
    if (p < 0.5) return { go: 1 - 4 * p, up: 0 };
    return { go: -1 + 4 * (p - 0.5), up: Math.sin((p - 0.5) * 2 * Math.PI) };
  }
  function bob(f) { return f ? [0, 1, 1, 0, 0, 1, 1, 0][f - 1] : 0; } // покачивание на 1 пиксель

  // ---------- Прически ----------
  // Каждая прическа: маска волос для вида сбоку, спереди и сзади (голова на своем месте, без покачивания).
  function tufts(list) { return any.apply(null, list.map(function (t) { return oval(t[0], t[1], t[2], t[3] || t[2]); })); }
  var HAIR = {
    short: {
      side: any(oval(15.5, 8.8, 8.9, 7), tufts([[8.5, 11, 2.6], [22.5, 6.2, 2.4], [12, 3.4, 2.4], [18, 3, 2.4], [9.5, 6, 2.6], [11, 14.4, 2.4]])),
      front: any(oval(15, 8.6, 9, 6.8), tufts([[7.6, 10, 2.2], [22.4, 10, 2.2], [11, 3.2, 2.4], [17, 2.8, 2.4], [20.8, 4.8, 2.4], [8.6, 5.6, 2.4]])),
      back: any(oval(15, 9.2, 9, 7.4), tufts([[7.6, 11, 2.2], [22.4, 11, 2.2], [11, 3.2, 2.4], [17, 2.8, 2.4], [20.8, 4.8, 2.4], [12, 15.4, 2.4], [18, 15.4, 2.4]]))
    },
    long: {
      side: any(oval(15.5, 8.6, 8.8, 7.2), box(6.6, 8, 14, 21.5, 3)),
      front: any(oval(15, 8.8, 9.2, 7.4), box(5.8, 8, 10, 21, 2), box(20, 8, 24.2, 21, 2)),
      back: any(oval(15, 9, 9.2, 7.6), box(5.8, 8, 24.2, 22.5, 3))
    },
    curly: {
      side: tufts([[8, 9, 3], [9, 5.6, 3], [12.4, 3.6, 3], [16.6, 3.2, 3], [20.4, 4.4, 2.8], [22.8, 7, 2.2], [8.6, 12.6, 3], [14, 8, 6], [11, 14.6, 2.4]]),
      front: tufts([[7.2, 10, 2.8], [8, 6, 3], [11.4, 3.6, 3], [15, 3, 3], [18.6, 3.6, 3], [22, 6, 3], [22.8, 10, 2.8], [15, 7, 7]]),
      back: tufts([[7.2, 11, 2.8], [8, 6, 3], [11.4, 3.6, 3], [15, 3, 3], [18.6, 3.6, 3], [22, 6, 3], [22.8, 11, 2.8], [15, 9, 7.4], [11, 15.4, 2.6], [15, 16, 2.6], [19, 15.4, 2.6]])
    },
    tail: {
      side: any(oval(15.5, 8.6, 8.7, 6.9), oval(5.8, 9.4, 3, 4.4), oval(5, 14, 2.2, 3.4)),
      front: any(oval(15, 8.6, 9, 6.9), oval(23.6, 6, 2.6, 3.4)),
      back: any(oval(15, 9, 9, 7.2), oval(15, 14, 3.2, 6.6))
    },
    bob: {
      side: any(oval(15.5, 8.8, 8.9, 7.2), box(6.8, 8, 16, 17.6, 3)),
      front: any(oval(15, 8.8, 9.3, 7.3), box(5.6, 8, 9.6, 17.4, 2), box(20.4, 8, 24.4, 17.4, 2)),
      back: any(oval(15, 9, 9.3, 7.6), box(5.6, 8, 24.4, 17.8, 3))
    },
    smooth: {
      side: any(oval(15.5, 8.6, 8.6, 6.8), box(7.2, 8, 12, 15, 2.4)),
      front: oval(15, 8.4, 8.8, 6.6),
      back: any(oval(15, 9, 8.8, 7.2), box(8, 10, 22, 16, 3))
    }
  };

  // ---------- Вид сбоку (лицом вправо; влево - зеркально) ----------
  function drawSide(a, f) {
    var g = new Frame(), up = bob(f), hair = HAIR[a.hair].side;
    function leg(half, dark) {
      var s = foot(f, half), fx = (f ? 16.2 : (half ? 14.2 : 18.4)) + s.go * 5.2, fy = 42.6 - s.up * 3.4;
      var kx = 16.4 + (fx - 16.4) * 0.5 + (0.6 + s.up * 1.8), ky = 37 - up * 0.5 - s.up * 1.2;
      g.part(limb([[16.2, 31.5 - up], [kx, ky], [fx, fy]], 5.4), dark ? [a.E[1], a.E[1], a.E[1]] : a.E);
      g.part(box(fx - 2.9, fy + 0.4, fx + 4.3, fy + 4.3, 1.6), a.J);
    }
    function arm(half, dark) {
      var s = foot(f, half), sw = f ? s.go * 4.4 : 0.8, hx = 16.8 + sw, hy = 30.4 - up - Math.abs(sw) * 0.25;
      g.part(oval(hx + 0.5, hy + 0.6, 1.9, 1.9), a.S);
      g.part(limb([[16.6, 21 - up], [16.6 + sw * 0.35 - 0.6, 25.4 - up], [hx, hy - 1]], 4.6), dark ? [a.C[1], a.C[1], a.C[1]] : a.C);
    }
    arm(false, true);
    leg(true, true);
    leg(false, false);
    g.part(box(11, 17.4 - up, 21.4, 32.6 - up, 3), a.C);
    g.part(box(5.6, 19.6 - up, 13.6, 31.4 - up, 2.6), a.B);
    g.row(6, 24 - up, 8, a.B[1]);
    g.row(9, 25 - up, 2, "#f0d9a0");
    g.part(limb([[12.8, 19 - up], [17.6, 19.4 - up], [18.8, 21.6 - up]], 1.8), [a.B[1], a.B[1], a.B[0]], true);
    // голова: волосы сзади, лицо, челка
    g.part(moved(any(hair, oval(18.2, 11.6, 5.6, 5.4)), 0, -up), a.H);
    var face = minus(oval(18.4, 11.7, 5.4, 5.2), any(above(7.6), function (x, y) { return x < 14.4 || (y < 10 && x < 17) || (y < 9 && x > 19.6 && x < 21.4); }));
    g.part(moved(face, 0, -up), a.S, true);
    g.part(oval(14.6, 12.6 - up, 1.5, 1.8), a.S, true);
    g.dot(20, 11 - up, a.I); g.dot(20, 12 - up, a.I); g.dot(20, 13 - up, a.I);
    g.dot(19, 14 - up, a.M);
    arm(true, false);
    return g.c;
  }

  // ---------- Вид спереди и сзади ----------
  function drawFront(a, f, back) {
    var g = new Frame(), up = bob(f), hair = HAIR[a.hair][back ? "back" : "front"];
    function leg(half) {
      var s = foot(f, half), x = half ? 18.2 : 11.8, lift = s.up * 3.6 + (f ? (back ? s.go : -s.go) * 0.9 : 0);
      var by = 46.8 - Math.max(-0.6, lift);
      g.part(box(x - 2.6, 30.5 - up, x + 2.6, by - 2.6, 1.4), a.E);
      g.part(box(x - 3, by - 3.4, x + 3, by, 1.6), a.J);
    }
    function arm(half) {
      var s = foot(f, !half), k = half ? 1 : -1, y = 30.2 - up - s.go * (f ? 1.8 : 0), x = 15 + k * 8;
      g.part(oval(x + k * 0.2, y + 0.4, 1.8, 1.9), a.S);
      g.part(limb([[15 + k * 5.6, 20.6 - up], [x, y - 1.6]], 4.4), a.C);
    }
    leg(false);
    leg(true);
    if (!back) { arm(false); arm(true); }
    g.part(box(9.4, 17.4 - up, 20.6, 32.4 - up, 2.8), a.C);
    if (back) {
      arm(false); arm(true);
      g.part(box(8.8, 19.4 - up, 21.2, 31.6 - up, 2.8), a.B);
      g.row(9, 24 - up, 12, a.B[1]);
      g.row(14, 25 - up, 2, "#f0d9a0");
      g.row(11, 28 - up, 8, a.B[1]);
    } else {
      for (var y = 18; y < 27; y++) { g.dot(11, y - up, a.B[1]); g.dot(18, y - up, a.B[1]); g.dot(12, y - up, a.B[0]); g.dot(17, y - up, a.B[0]); }
      g.part(oval(15, 17.8 - up, 3.4, 1.6), [a.C[1], a.C[1], a.C[1]], true);
      g.part(oval(15, 17.2 - up, 2.2, 1.2), a.S, true);
    }
    if (back) { g.part(moved(hair, 0, -up), a.H); return g.c; }
    g.part(moved(any(hair, oval(15, 11.6, 7.4, 5.4)), 0, -up), a.H);
    var fringe = function (x, y) { return y < 7.4 || (y < 9.4 && (x < 10.4 || x > 19.6)) || (y < 8.4 && x > 12.4 && x < 15.4); };
    g.part(moved(minus(oval(15, 11.7, 7, 5.2), fringe), 0, -up), a.S, true);
    [11, 18].forEach(function (x) { g.dot(x, 11 - up, a.I); g.dot(x, 12 - up, a.I); g.dot(x, 13 - up, a.I); });
    g.row(14, 15 - up, 2, a.M);
    return g.c;
  }

  // ---------- Шесть персонажей ----------
  // S кожа, H волосы, C одежда, B рюкзак, E брюки, J обувь: [основной, тень, свет]; I глаза, M рот.
  // Одежда не желтая и не зеленая, чтобы не путать с выбранным ответом и с «Пройдено».
  var AVATARS = [
    { hair: "short", S: ["#f6c9a0", "#e0a57c", "#ffdcb8"], H: ["#5b3424", "#41241a", "#7d4a32"], C: ["#2f66c4", "#234c98", "#4d86e2"],
      B: ["#9a5a2e", "#734020", "#b9743f"], E: ["#33435f", "#263349", "#42557a"], J: ["#6a3b26", "#4b281a", "#8a5236"] },
    { hair: "long", S: ["#f3c39a", "#dc9f78", "#ffd8b4"], H: ["#3a2622", "#271816", "#573a32"], C: ["#c0413c", "#94302f", "#db615a"],
      B: ["#46507a", "#333b5c", "#5f6a98"], E: ["#3c4a6b", "#2c3750", "#4d5e86"], J: ["#5a3a34", "#402723", "#7a5249"] },
    { hair: "curly", S: ["#a9693f", "#87502e", "#c27f52"], H: ["#2c1d1c", "#1d1212", "#46302c"], C: ["#7a55b8", "#5c3f8e", "#9873d2"],
      B: ["#8a4f34", "#673824", "#a86a48"], E: ["#36425e", "#283148", "#485779"], J: ["#e6e0dc", "#b9afae", "#ffffff"] },
    { hair: "tail", S: ["#d99a6c", "#b97c51", "#efb488"], H: ["#8c3f22", "#692c17", "#b05a35"], C: ["#e07b3c", "#b35c29", "#f49a5e"],
      B: ["#5b4a86", "#443667", "#7663a6"], E: ["#454154", "#33303f", "#59546c"], J: ["#5d3527", "#43241a", "#7f4d39"] },
    { hair: "bob", S: ["#fbd6b6", "#e6b190", "#ffe6cf"], H: ["#d29a4e", "#ad7834", "#ecbb72"], C: ["#cf5f8f", "#a6476f", "#e580ac"],
      B: ["#3f6493", "#2f4b6f", "#5a81b3"], E: ["#3b4766", "#2b354d", "#4c5b80"], J: ["#7a4a3a", "#583227", "#9a634f"] },
    { hair: "smooth", S: ["#7b4a30", "#5e3622", "#935d3f"], H: ["#211718", "#150e0f", "#3a292a"], C: ["#8a93a6", "#69718a", "#aab3c4"],
      B: ["#a34a3f", "#7c352d", "#c0655a"], E: ["#2f3a55", "#222a3f", "#3f4d6d"], J: ["#4a3030", "#331f1f", "#66463f"] }
  ];
  AVATARS.forEach(function (a) { a.I = "#231a24"; a.M = a.S[1]; });

  // ---------- Холсты ----------
  var cache = {};
  function cached(key, make) { if (!cache[key]) cache[key] = make(); return cache[key]; }
  function toCanvas(colors, w, h, mirror) {
    var c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    var ctx = c.getContext("2d");
    if (!ctx) return c;
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var col = colors[y * w + x];
      if (col) { ctx.fillStyle = col; ctx.fillRect(mirror ? w - 1 - x : x, y, 1, 1); }
    }
    return c;
  }
  // Персонаж i (0-5), направление dir, кадр f: 0 - стоит, 1-8 - шаг.
  function avatarCanvas(i, dir, f) {
    var a = AVATARS[i] || AVATARS[0];
    return cached("av" + i + dir + f, function () {
      if (dir === "left" || dir === "right") return toCanvas(drawSide(a, f), W, H, dir === "left");
      return toCanvas(drawFront(a, f, dir === "up"), W, H, false);
    });
  }

  // Рисунок, увеличенный в BIG раз ровными пикселями: из него персонажа и значки рисуют в любом размере без размытия.
  var BIG = 6;
  function enlarge(src, key) {
    return cached("big" + key, function () {
      var c = document.createElement("canvas");
      c.width = src.width * BIG;
      c.height = src.height * BIG;
      var ctx = c.getContext("2d");
      if (ctx) { ctx.imageSmoothingEnabled = false; ctx.drawImage(src, 0, 0, c.width, c.height); }
      return c;
    });
  }
  function avatarBig(i, dir, f) { return enlarge(avatarCanvas(i, dir, f), "av" + i + dir + f); }

  // ---------- Флажок «Пройдено», 17x24 ----------
  var FLAG = [
    ".KK..............", "KYYK.............", "KYYKKKKKKKKK.....", ".KKGGGGGGGGGKKKK.", ".KKGGGGGGGGGGGGGK", ".KKGGGGGGGGWGGGK.",
    ".KKGGGGGGGWWGGK..", ".KKGGWGGGWWGGK...", ".KKGGWWGWWGGGGK..", ".KKGGGWWWGGGGGGK.", ".KKGGGGWGGGGGGGGK", ".KKggggggggggKKK.",
    ".KKKKKKKKKKKK....", ".KbK.............", ".KbK.............", ".KbK.............", ".KbK.............", ".KbK.............",
    ".KbK.............", ".KbK.............", ".KbK.............", ".KbK.............", ".KbK.............", ".KKK............."];
  var FLAG_COLORS = { K: LINE, Y: "#f4c54a", G: "#3f9150", g: "#2c6e3d", W: "#fff6df", b: "#b0733f" };
  function flagCanvas() {
    return cached("flag", function () {
      return toCanvas(FLAG.join("").split("").map(function (ch) { return FLAG_COLORS[ch] || null; }), 17, 24, false);
    });
  }

  // ---------- Значки стендов и карточек, 24x22. Одинаковые у всех университетов ----------
  var ICON_W = 24, ICON_H = 22;
  var ICONS = {
    program: [ // книга
      "........................", "........................", "........................", "..KKKKKKK......KKKKKKK..", ".KWWWWWWWKK..KKWWWWWWWK.", ".KWWWWWWWWWKKWWWWWWWWWK.",
      ".KWllllllWWKKWWllllllWK.", ".KWWWWWWWWWKKWWWWWWWWWK.", ".KWllllllWWKKWWllllllWK.", ".KWWWWWWWWWKKWWWWWWWWWK.", ".KWllllllWWKKWWllllllWK.", ".KWWWWWWWWWKKWWWWWWWWWK.",
      ".KWllllllWWKKWWllllllWK.", ".KWWWWWWWWWKKWWWWWWWWWK.", ".KWllllWWWWKKWWllllWWWK.", ".KWWWWWWWWWKKWWWWWWWWWK.", ".KttttttWWWKKWWWttttttK.", ".KjjjjjjtttKKtttjjjjjjK.",
      ".KKKKKKjjjjKKjjjjKKKKKK.", ".......KKKKKKKKKK.......", "........................", "........................"],
    tr: [ // микросхема
      "......KK...KK...KK......", "......KK...KK...KK......", "...KKKKKKKKKKKKKKKKKK...", "...KvvvvvvvvvvvvvvvvK...", "KKKKvuuuuuuuuuuuuuuuKKKK", "KKKKvuKKKKKKKKKKKKuuKKKK",
      "...KvuKYYYYYYYYYYKuuK...", "...KvuKYyyyyyyyyyKuuK...", "...KvuKYyyyyyyyyyKuuK...", "...KvuKYyyyyyyyyyKuuK...", "KKKKvuKYyyyyyyyyyKuuKKKK", "KKKKvuKYyyyyyyyyyKuuKKKK",
      "...KvuKYyyyyyyyyyKuuK...", "...KvuKYyyyyyyyyyKuuK...", "...KvuKYyyyyyyyyyKuuK...", "...KvuKyyyyyyyyyyKuuK...", "KKKKvuKKKKKKKKKKKKuuKKKK", "KKKKvuuuuuuuuuuuuuuuKKKK",
      "...KuuuuuuuuuuuuuuuuK...", "...KKKKKKKKKKKKKKKKKK...", "......KK...KK...KK......", "......KK...KK...KK......"],
    pvr: [ // лупа с галочкой
      "........................", "......KKKKKKK...........", "....KKKKKKKKKKK.........", "...KKKWWWwwwwKKK........", "..KKKWWWwwwwwwKKK.......", "..KKWWWwwwwwwwwKK.......",
      ".KKWWWwwwwwwGGwwKK......", ".KKWWwwwwwwGGGwwKK......", ".KKWwwwwwwGGGwwwKK......", ".KKwwGGGwGGGwwwwKK......", ".KKwwwGGGGGGwwwwKK......", ".KKwwwGGGGGwwwwwKK......",
      ".KKwwwwGGGwwwwwwKK......", "..KKwwwwwwwwwwwKK.......", "..KKKwwwwwwwwwKKKK......", "...KKKwwwwwwwKKKooK.....", "....KKKKKKKKKKKooooK....", "......KKKKKKK.KKooooKK..",
      "...............KKooooKK.", "................KKooooK.", ".................KKoooK.", "...................KKKK."],
    ta: [ // лист с баллами
      "...KKKKKKKKKKKKKK.......", "...KWWWWWWWWWWWWKK......", "...KWWWWWWWWWWWWKtK.....", "...KWllllllllWWWKttK....", "...KWWWWWWWWWWWWKKKKK...", "...KWWWWWWWWWWWWWWWWK...",
      "...KWWWWWWWWWWWWWWWWK...", "...KWlllllWGGWGGWGGWK...", "...KWWWWWWWGGWGGWGGWK...", "...KWWWWWWWWWWWWWWWWK...", "...KWWWWWWWWWWWWWWWWK...", "...KWlllllWGGWGGWggWK...",
      "...KWWWWWWWGGWGGWggWK...", "...KWWWWWWWWWWWWWWWWK...", "...KWWWWWWWWWWWWWWWWK...", "...KWlllllWGGWggWggWK...", "...KWWWWWWWGGWggWggWK...", "...KWWWWWWWWWWWWWWWWK...",
      "...KWWWWWWWWWWWWWWWWK...", "...KttttttttttttttttK...", "...KKKKKKKKKKKKKKKKKK...", "........................"]
  };
  var ICON_COLORS = { K: "#3b2f25", W: "#fffaf0", l: "#a98a63", t: "#e0caa0", j: "#8e2f38", u: "#4c5470", v: "#7681a3", y: "#f0b13c", Y: "#ffe08a",
    w: "#a9d8ee", G: "#2c7a3f", g: "#d9c7a0", o: "#b0733f" };
  function iconCanvas(key) {
    return cached("icon" + key, function () {
      return toCanvas(ICONS[key].join("").split("").map(function (ch) { return ICON_COLORS[ch] || null; }), ICON_W, ICON_H, false);
    });
  }

  // ---------- Рисунки для страницы ----------
  // size - размер одного пикселя рисунка в пикселях страницы. Рисуется сразу в точках экрана, поэтому не размыт.
  // show(big) перерисовывает: так персонаж на экране выбора делает шаги.
  function pagePic(w, h, size, cls) {
    var d = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), c = document.createElement("canvas"), ctx;
    c.width = Math.round(w * size * d);
    c.height = Math.round(h * size * d);
    c.style.width = w * size + "px";
    c.style.height = h * size + "px";
    c.className = cls || "";
    c.setAttribute("aria-hidden", "true");
    ctx = c.getContext("2d");
    c.draw = function (big) {
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(big, 0, 0, c.width, c.height);
    };
    return c;
  }
  function iconPic(key, size, cls) {
    var c = pagePic(ICON_W, ICON_H, size, cls);
    c.draw(enlarge(iconCanvas(key), "icon" + key));
    return c;
  }
  function flagPic(size, cls) {
    var c = pagePic(17, 24, size, cls);
    c.draw(enlarge(flagCanvas(), "flag"));
    return c;
  }
  // Персонаж i лицом к нам; show(кадр): 0 - стоит, 1-8 - шаг на месте.
  function avatarPic(i, size, cls) {
    var c = pagePic(W, H, size, cls);
    c.show = function (f) { c.draw(avatarBig(i, "down", f)); };
    c.show(0);
    return c;
  }

  // Все кадры выбранного персонажа готовы до первого шага.
  function prepareAvatar(i) { DIRS.forEach(function (d) { for (var f = 0; f <= STEPS; f++) avatarBig(i, d, f); }); }

  window.M2_SPRITES = {
    W: W, H: H, FEET_Y: FEET_Y, CENTER_X: CENTER_X, STEPS: STEPS, DIRS: DIRS, AVATARS: AVATARS,
    avatarCanvas: avatarCanvas, avatarBig: avatarBig, prepareAvatar: prepareAvatar, flagCanvas: flagCanvas,
    ICONS: ICONS, ICON_W: ICON_W, ICON_H: ICON_H, iconCanvas: iconCanvas, iconPic: iconPic, flagPic: flagPic, avatarPic: avatarPic
  };
})();
