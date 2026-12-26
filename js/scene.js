/*
  Картинки и фон сцен, версия v6.
  Все картинки лежат в папке img и вырезаны из прототипа (как собраны - dev/sborka_kartinok).
  Фон собирается из частей на холсте под размер окна: небо с городом, деревья, брусчатка, клумбы, фонари.
  Здание университета одно (img/zdanie.webp) и ставится три раза одного размера, буква на вывеске - HTML поверх.
  Окружение у всех трех мест одинаковое: слева и справа от каждого здания одни и те же дерево, фонарь и клумба.
  Сцен две: campus - карта с тремя зданиями, yard - площадка у входа в университет с четырьмя стендами (одна и та же для A, B и C).
*/
(function () {
  "use strict";

  var NAMES = ["zdanie", "dver_1", "dver_2", "stend", "derevo", "fonar", "klumba", "klumba_mal", "klumba_derevce", "bruschatka", "nebo", "gorod"];
  // Размеры картинок в их собственных пикселях.
  var SIZE = {
    zdanie: [362, 404], dver: [64, 86], stend: [155, 186], derevo: [152, 215], fonar: [37, 170], klumba: [224, 119],
    klumba_mal: [166, 77], klumba_derevce: [191, 236], bruschatka: [512, 512], nebo: [1240, 330], gorod: [300, 104]
  };
  // Точки на здании: дверь, вывеска, порог (где стоят ноги у двери), вершина крыши.
  var SPOT = { door: [150, 199], sign: [72, 112, 227, 42], feet: [182, 292], top: [182, 2] };

  var img = {}, left = NAMES.length, waiting = [];
  var DIR = (function () {
    try { return document.currentScript.src.replace(/js\/scene\.js.*$/, "img/"); } catch (e) { return "img/"; }
  })();

  // ---------- Загрузка ----------
  function done() { if (--left === 0) waiting.splice(0).forEach(function (fn) { fn(); }); }
  // Картинка не пришла - одна повторная попытка, потом сцена рисуется без нее (игра не останавливается).
  function loadOne(name, again) {
    var i = new Image();
    i.onload = function () { img[name] = i; done(); };
    i.onerror = function () { if (again) { img[name] = null; done(); } else setTimeout(function () { loadOne(name, true); }, 1200); };
    i.src = DIR + name + ".webp";
  }
  NAMES.forEach(function (n) { loadOne(n, false); });
  function whenReady(fn) { if (left === 0) fn(); else waiting.push(fn); }

  // ---------- Рисование (координаты в пикселях экрана устройства) ----------
  function put(ctx, name, x, y, w, h, flip) {
    if (!img[name]) return;
    if (!flip) { ctx.drawImage(img[name], x, y, w, h); return; }
    ctx.save();
    ctx.translate(x + w, y);
    ctx.scale(-1, 1);
    ctx.drawImage(img[name], 0, 0, w, h);
    ctx.restore();
  }
  // Предмет стоит на земле: cx - середина, by - низ, h - высота.
  function stand(ctx, name, cx, by, h, flip) {
    var w = h * SIZE[name][0] / SIZE[name][1];
    put(ctx, name, Math.round(cx - w / 2), Math.round(by - h), Math.round(w), Math.round(h), flip);
  }
  function shadow(ctx, cx, y, rx, ry, a) {
    ctx.save();
    ctx.translate(cx, y);
    ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
    g.addColorStop(0, "rgba(74,38,92," + a + ")");
    g.addColorStop(1, "rgba(74,38,92,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
    ctx.restore();
  }
  // Дальние деревья: та же картинка, приглушенная сиреневым (воздух между нами и лесом).
  var farTree = null;
  function farTreeCanvas() {
    if (farTree || !img.derevo) return farTree;
    farTree = document.createElement("canvas");
    farTree.width = SIZE.derevo[0];
    farTree.height = SIZE.derevo[1];
    var c = farTree.getContext("2d");
    c.drawImage(img.derevo, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "rgba(112,74,132,0.42)";
    c.fillRect(0, 0, farTree.width, farTree.height);
    return farTree;
  }

  // Небо: y0 - откуда начинается картинка с облаками (на телефоне выше нее плашка задания).
  function sky(ctx, w, horizon, y0) {
    var top = y0 || 0, s = Math.max(w / SIZE.nebo[0], (horizon - top) / SIZE.nebo[1]);
    ctx.fillStyle = "#9688ec";
    ctx.fillRect(0, 0, w, top + 1);
    ctx.fillStyle = "#e9a2d6";
    ctx.fillRect(0, top, w, horizon - top);
    put(ctx, "nebo", Math.round((w - SIZE.nebo[0] * s) / 2), top, Math.round(SIZE.nebo[0] * s), Math.round(SIZE.nebo[1] * s));
  }
  function ground(ctx, w, h, y0, scale) {
    ctx.fillStyle = "#de9a9d";
    ctx.fillRect(0, y0, w, h - y0);
    if (!img.bruschatka) return;
    var t = Math.max(64, Math.round(SIZE.bruschatka[0] * scale));
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, y0, w, h - y0);
    ctx.clip();
    for (var y = y0; y < h; y += t) for (var x = Math.round(w / 2) - Math.ceil(w / 2 / t) * t; x < w; x += t) ctx.drawImage(img.bruschatka, x, y, t, t);
    ctx.restore();
  }
  // Теплый свет полосой на всю ширину площади (одинаково у всех трех зданий) и легкое затемнение снизу.
  function light(ctx, w, h, cy, r) {
    var g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
    g.addColorStop(0, "rgba(255,222,150,0)");
    g.addColorStop(0.5, "rgba(255,222,150,0.26)");
    g.addColorStop(1, "rgba(255,222,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, cy - r, w, r * 2);
    g = ctx.createLinearGradient(0, h * 0.72, 0, h);
    g.addColorStop(0, "rgba(70,30,90,0)");
    g.addColorStop(1, "rgba(70,30,90,0.30)");
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.72, w, h * 0.28);
  }

  // Здание уменьшаем под нужный размер один раз и ставим готовую копию: так все три совпадают точка в точку.
  // (Если уменьшать каждое отдельно, браузер чуть по-разному округляет столбцы.)
  var house = { w: 0, h: 0, pic: null };
  function building(ctx, x, y, w, h) {
    if (!house.pic || house.w !== w || house.h !== h) {
      window.M2_UI.free(house.pic);
      house = { w: w, h: h, pic: document.createElement("canvas") };
      house.pic.width = Math.round(w);
      house.pic.height = Math.round(h);
      var c = house.pic.getContext("2d");
      if (!c) return;
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = "high";
      drawHouse(c, 0, 0, house.pic.width, house.pic.height);
    }
    ctx.drawImage(house.pic, Math.round(x), Math.round(y));
  }
  function drawHouse(ctx, x, y, w, h) {
    if (img.zdanie) { ctx.drawImage(img.zdanie, x, y, w, h); return; }
    // Запасной простой рисунок, если картинка не загрузилась. Тоже один и тот же для всех трех.
    ctx.fillStyle = "#8d3b34";
    ctx.fillRect(x + w * 0.04, y + h * 0.26, w * 0.92, h * 0.6);
    ctx.beginPath();
    ctx.moveTo(x, y + h * 0.26);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h * 0.26);
    ctx.fillStyle = "#4a4378";
    ctx.fill();
    ctx.fillStyle = "#5a3020";
    ctx.fillRect(x + w * 0.41, y + h * 0.5, w * 0.18, h * 0.21);
    ctx.fillStyle = "#c9a5a3";
    ctx.fillRect(x, y + h * 0.71, w, h * 0.29);
  }

  /*
    Фон кампуса. p - план сцены из map.js (все размеры уже в пикселях устройства):
      w, h - холст; bw, bh - здание; pitch - шаг между зданиями; x[] - левый край зданий; top - верх крыши; base - низ лестницы;
      horizon - линия горизонта; skyTop - верх картинки неба; bedW, bedH, bedBottom - клумбы между дорожками; cross - где ходит персонаж; k - масштаб картинок.
  */
  function campus(ctx, p) {
    var i, cx, first = p.x[0] + p.bw / 2 - p.pitch / 2; // середина промежутка слева от первого здания
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    sky(ctx, p.w, p.horizon, p.skyTop);
    ground(ctx, p.w, p.h, p.horizon, p.k * 1.35);
    light(ctx, p.w, p.h, p.cross + p.bh * 0.2, p.bh * 1.1);
    city(ctx, p, first);
    treeRows(ctx, p, first);
    for (i = 0; i < 3; i++) shadow(ctx, p.x[i] + p.bw / 2, p.base, p.bw * 0.62, p.bh * 0.07, 0.55);
    for (i = 0; i < 3; i++) building(ctx, p.x[i], p.top, p.bw, p.bh);
    // Промежутки: фонарь и клумба, одинаково слева и справа от каждого здания.
    for (i = -p.extra; i <= 3 + p.extra; i++) {
      cx = first + i * p.pitch;
      shadow(ctx, cx, p.bedBottom - p.bedH * 0.12, p.bedW * 0.6, p.bedH * 0.24, 0.5);
      stand(ctx, "fonar", cx, p.bedBottom - p.bedH * 0.42, p.bh * 0.52);
      put(ctx, "klumba", Math.round(cx - p.bedW / 2), Math.round(p.bedBottom - p.bedH), p.bedW, p.bedH);
    }
    front(ctx, p);
  }
  // Город вдали: одна и та же группа башен над деревьями в каждом промежутке.
  function city(ctx, p, first) {
    var n = Math.ceil(p.w / p.pitch) + 1, h = p.bh * 0.3;
    for (var i = -n; i <= n; i++) stand(ctx, "gorod", first + i * p.pitch, p.top + p.bh * 0.17, h);
  }
  // Деревья за зданиями: дальний ряд бледнее, ближний - по дереву в каждом промежутке.
  function treeRows(ctx, p, first) {
    var far = farTreeCanvas(), i, n = Math.ceil(p.w / p.pitch) + 2, th = p.bh * 0.62, tw = th * SIZE.derevo[0] / SIZE.derevo[1];
    if (far) for (i = -2 * n; i <= 2 * n; i++) {
      ctx.drawImage(far, Math.round(first + (i + 0.5) * p.pitch / 2.5 - tw / 2), Math.round(p.horizon + p.bh * 0.16 - th), Math.round(tw), Math.round(th));
    }
    for (i = -n; i <= n; i++) {
      stand(ctx, "derevo", first + i * p.pitch, p.base - p.bh * 0.12, p.bh * 0.84);
      stand(ctx, "derevo", first + (i + 0.5) * p.pitch, p.base - p.bh * 0.12, p.bh * 0.6);
    }
  }
  // Передний план: по краям площади, симметрично. На дорожки и в середину площади ничего не заходит.
  function front(ctx, p) {
    var mid = p.x[1] + p.bw / 2, hh = p.bh * 0.3, y1 = p.cross + p.bh * 0.5, side = Math.min(p.pitch * 1.42, p.w / 2 - hh * 0.55);
    [-1, 1].forEach(function (s) {
      var x = mid + s * side, y = y1, i = 0, h;
      while (y - hh * (i % 2 ? 1 : 0.9) < p.h && i < 6) {
        h = i % 2 ? p.bh * 0.66 : hh; // через одну: низкая клумба и клумба с деревцем
        shadow(ctx, x + (i % 2 ? s * hh * 0.5 : 0), y - hh * 0.14, hh * 1.3, hh * 0.34, 0.5);
        stand(ctx, i % 2 ? "klumba_derevce" : "klumba_mal", x + (i % 2 ? s * hh * 0.5 : 0), y, h, s > 0);
        y += p.bh * (i % 2 ? 0.95 : 0.72);
        i++;
      }
    });
  }

  // Маленькое здание для карточек выбора: та же картинка, шириной w пикселей страницы.
  function housePic(w, cls) {
    var d = Math.min(3, Math.max(1, window.devicePixelRatio || 1)), c = document.createElement("canvas"), h = Math.round(w * SIZE.zdanie[1] / SIZE.zdanie[0]);
    c.width = Math.round(w * d);
    c.height = Math.round(h * d);
    c.style.width = w + "px";
    c.style.height = h + "px";
    c.className = cls || "";
    c.setAttribute("aria-hidden", "true");
    whenReady(function () {
      var ctx = c.getContext("2d");
      if (!ctx) return;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      drawHouse(ctx, 0, 0, c.width, c.height);
    });
    return c;
  }

  // ---------- Крупная сцена у входа в университет ----------
  // Крупно картинки увеличиваются. Чтобы не было мыла: сначала ровными пикселями в целое число раз, потом плавно до нужного размера.
  var enlarged = {};
  function source(name, scale) {
    var n = Math.ceil(scale - 0.15), pic = img[name];
    if (!pic || n < 2) return pic;
    if (!enlarged[name + n]) {
      var c = enlarged[name + n] = document.createElement("canvas"), x;
      c.width = SIZE[name][0] * n;
      c.height = SIZE[name][1] * n;
      x = c.getContext("2d");
      if (!x) return pic;
      x.imageSmoothingEnabled = false;
      x.drawImage(pic, 0, 0, c.width, c.height);
    }
    return enlarged[name + n];
  }
  // Предмет стоит на земле: cx - середина, by - низ, h - высота; flip - зеркально.
  function figure(ctx, name, cx, by, h, flip) {
    var w = Math.round(h * SIZE[name][0] / SIZE[name][1]), pic = source(name, h / SIZE[name][1]), x = Math.round(cx - w / 2), y = Math.round(by - h);
    if (!pic) return;
    ctx.save();
    if (flip) { ctx.translate(x + w, y); ctx.scale(-1, 1); } else ctx.translate(x, y);
    ctx.drawImage(pic, 0, 0, w, Math.round(h));
    ctx.restore();
  }
  // Доска стенда под табличкой: низ доски высотой board и ножки высотой legs. Верх доски закрывает табличка.
  function boardPic(w, board, legs) {
    var c = document.createElement("canvas"), q = w / SIZE.stend[0], pic = source("stend", q), n, x;
    c.width = w;
    c.height = board + legs;
    x = c.getContext("2d");
    if (!x) return c;
    if (!pic) { // картинка не загрузилась - простая доска
      x.fillStyle = "#7a4526";
      x.fillRect(w * 0.05, 0, w * 0.9, board);
      x.fillRect(w * 0.1, board, w * 0.08, legs);
      x.fillRect(w * 0.82, board, w * 0.08, legs);
      return c;
    }
    n = pic.width / SIZE.stend[0];
    x.imageSmoothingEnabled = true;
    x.imageSmoothingQuality = "high";
    x.drawImage(pic, 0, (BOARD_END - board / q) * n, pic.width, board / q * n, 0, 0, w, board);
    x.drawImage(pic, 0, (SIZE.stend[1] - legs / q) * n, pic.width, legs / q * n, 0, board, w, legs);
    return c;
  }
  var BOARD_END = 152; // строка картинки стенда, где кончается доска и начинаются ножки

  /*
    Площадка у входа. p - план из uni.js, все в пикселях устройства:
      w, h - холст; mid - середина; bw, bh, top, base - здание; horizon, skyTop - небо; k - масштаб здания;
      hedge - низ кустов по бокам здания; edge - расстояние от середины до ближнего края видимой части;
      stands - [{ x, y, w, board, legs }]: где у каждого стенда начинается доска; front - откуда начинается передний план;
      panel, panelEnd - правый и нижний край панели задания на компьютере (на телефоне 0).
  */
  function yard(ctx, p) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    sky(ctx, p.w, p.horizon, p.skyTop);
    ground(ctx, p.w, p.h, p.horizon, p.k * 1.15);
    light(ctx, p.w, p.h, p.base, p.bh * 0.62);
    yardTrees(ctx, p);
    shadow(ctx, p.mid, p.base, p.bw * 0.6, p.bh * 0.06, 0.55);
    if (img.zdanie) figure(ctx, "zdanie", p.mid, p.base, p.bh);
    else drawHouse(ctx, p.mid - p.bw / 2, p.base - p.bh, p.bw, p.bh);
    yardSides(ctx, p);
    yardFront(ctx, p);
    if (!p.stands.length) return;
    var s0 = p.stands[0], pic = boardPic(s0.w, s0.board, s0.legs);
    p.stands.forEach(function (s) {
      shadow(ctx, s.x + s.w / 2, s.y + s.board + s.legs - s.w * 0.02, s.w * 0.62, s.w * 0.11, 0.55);
      ctx.drawImage(pic, s.x, s.y);
    });
  }
  function bothSides(fn) { fn(-1); fn(1); }
  // Город и деревья по бокам здания, зеркально.
  function yardTrees(ctx, p) {
    var far = farTreeCanvas(), th = Math.round(p.bh * 0.4), tw = Math.round(th * SIZE.derevo[0] / SIZE.derevo[1]), reach = Math.max(p.mid, p.w - p.mid) + p.bw * 0.4;
    bothSides(function (s) {
      for (var x = p.bw * 0.72; x < reach; x += p.bw * 1.1) stand(ctx, "gorod", p.mid + s * x, p.hedge - p.bh * 0.36, p.bh * 0.24);
      if (far) for (var row = 0; row < 2; row++) { // второй ряд ниже: между стволами видна зелень, а не небо
        var y = Math.round(p.hedge - p.bh * (0.13 - row * 0.05) - th);
        for (x = p.bw * (0.3 + row * 0.12); x < reach; x += tw * 0.62) ctx.drawImage(far, Math.round(p.mid + s * x - tw / 2), y, tw, th);
      }
      var list = [], i = 0;
      for (x = p.bw * 0.5 + p.bh * 0.17; x < reach; x += p.bh * 0.36) list.push([x, i++ % 2 ? 0.6 : 0.78]);
      list.reverse().forEach(function (t) { figure(ctx, "derevo", p.mid + s * t[0], p.hedge - p.bh * 0.11, p.bh * t[1], s > 0); });
    });
  }
  // Кусты и фонари по бокам здания, зеркально.
  function yardSides(ctx, p) {
    var bh = p.bh * 0.24, bw = bh * SIZE.klumba[0] / SIZE.klumba[1], reach = Math.max(p.mid, p.w - p.mid) + bw * 0.5, first = p.bw * 0.5 + bw * 0.42;
    bothSides(function (s) {
      for (var x = first; x < reach; x += bw * 1.02) {
        shadow(ctx, p.mid + s * x, p.hedge - bh * 0.1, bw * 0.55, bh * 0.2, 0.45);
        figure(ctx, "klumba", p.mid + s * x, p.hedge, bh, s < 0);
      }
      figure(ctx, "fonar", p.mid + s * p.lamp, p.hedge + bh * 0.1, p.bh * 0.46);
    });
  }
  // Передний план: клумбы у краев ниже стендов, зеркально. На компьютере под панелью задания - клумба с деревцем.
  function yardFront(ctx, p) {
    var h = p.bh * 0.2, room = p.h - Math.max(p.hedge, p.panelEnd);
    if (p.panel) {
      h = Math.min(room * 0.8, p.bh * 0.42);
      if (h < p.bh * 0.2) return; // под панелью нет места
      shadow(ctx, p.panel * 0.5, p.h - room * 0.1 - h * 0.08, h * 0.6, h * 0.14, 0.5);
      figure(ctx, "klumba_derevce", p.panel * 0.5, p.h - room * 0.1, h);
      return;
    }
    bothSides(function (s) {
      for (var y = p.front, i = 0; y - h < p.h && i < 5; i++, y += h * 1.7) {
        shadow(ctx, p.mid + s * p.edge, y - h * 0.14, h * 1.4, h * 0.36, 0.5);
        figure(ctx, "klumba_mal", p.mid + s * p.edge, y, h, s > 0);
      }
    });
  }

  window.M2_SCENE = {
    img: img, SIZE: SIZE, SPOT: SPOT, whenReady: whenReady, put: put, stand: stand, shadow: shadow,
    sky: sky, ground: ground, light: light, building: building, housePic: housePic, campus: campus, yard: yard,
    ready: function () { return left === 0; }
  };
})();
