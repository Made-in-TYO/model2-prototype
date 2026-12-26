/*
  Карта кампуса, версия v6: сцена (холст с фоном и тремя зданиями), кнопки зданий, плашка задания, главная кнопка,
  ходьба персонажа, следы, круг цели, дверь, флажки.
  Персонаж ходит только к зданиям, по нажатию на здание, сам. Путь задан точками: площадь - дорожка вдоль клумб - дверь.
  Время ходьбы одно и то же для любого здания и любой расстановки, скорость подбирается под длину пути.
  Общее с университетом (путь, следы, круг цели, рисунок персонажа, затемнение) - в walk.js.
  Размеры сцены считает plan(): здания, подписи, путь персонажа и главная кнопка всегда целиком в окне.
*/
(function () {
  "use strict";

  var SPR = window.M2_SPRITES, SC = window.M2_SCENE, W = window.M2_WALK, UI = window.M2_UI, tag = UI.tag, px = UI.px;
  var WALK_MS = 1200; // раздел 10.1: 1,2-1,5 с вместе с затемнением
  var DOOR1_MS = 1050, DOOR2_MS = 1130; // дверь открывается, пока персонаж подходит (2 кадра)
  var FADE_MS = 150;
  var FLAG_MS = 260; // флажок «Пройдено» поднимается
  var FRAME_MS = 46; // смена кадра шага
  var TRACE_STEP = 9; // расстояние между следами, в пикселях персонажа
  var LABEL_OVER = 12; // на сколько подпись ниже лестницы
  var MIN_BW = 97; // уже этого подпись «University A» 16 px не помещается
  var DOOR_SCALE = 0.76; // у двери персонаж чуть меньше: он дальше от нас

  // ---------- План сцены ----------
  // w, h - размер сцены; safe - прямоугольник, где должно быть видно все важное (не под плашкой и не под кнопкой).
  function sizes(bw, room, dpr) {
    var k = bw / SC.SIZE.zdanie[0];
    var a = Math.max(1, Math.round(k * 3 * dpr)) / dpr; // пиксель персонажа = 3 пикселя картинки прототипа
    var gap = gapFor(room, bw), pitch = bw + gap, flag = Math.max(1, Math.round(a * 1.25 * dpr)) / dpr;
    var bedW = Math.min(pitch * 0.6, pitch - 30 * a - 12), bedH = bedW * SC.SIZE.klumba[1] / SC.SIZE.klumba[0];
    var bh = bw * SC.SIZE.zdanie[1] / SC.SIZE.zdanie[0];
    var walk = bedH * 0.92 + 13 * a; // от подписей до дорожки, где стоят ноги
    return { k: k, a: a, gap: gap, pitch: pitch, flag: flag, bw: bw, bh: bh, bedW: bedW, bedH: bedH, walk: walk,
      labelH: bw > 190 ? 56 : 48, need: 24 * flag + 2 + bh + LABEL_OVER + walk + 8 * a };
  }
  // Между зданиями 8 px на телефоне и больше воздуха на широкой сцене.
  function gapFor(room, bw) { return room < 440 ? 8 : Math.max(8, bw * 0.13); }
  function widest(room) { return room < 440 ? (room - 24) / 3 : Math.min((room - 24) / 3.26, 330); }

  function plan(w, h, safe, dpr) {
    var room = safe.right - safe.left, tall = safe.bottom - safe.top;
    var bw = Math.max(MIN_BW, widest(room)), s = sizes(bw, room, dpr);
    while (s.need > tall && bw > MIN_BW) { bw = Math.max(MIN_BW, bw - 2); s = sizes(bw, room, dpr); }
    var spare = Math.max(0, tall - s.need), mid = (safe.left + safe.right) / 2;
    s.w = w;
    // Если окно совсем низкое, сцена выше окна и страница прокручивается: здания и панель с кнопкой всегда можно достать.
    s.minH = Math.max(safe.top + s.need + (h - safe.bottom), (safe.panelEnd || 0) + 12);
    s.h = Math.max(h, s.minH);
    s.top = safe.top + 24 * s.flag + 2 + Math.min(spare * 0.34, s.bh * 1.4);
    s.base = s.top + s.bh;
    s.labelTop = s.base + LABEL_OVER - s.labelH;
    s.labelW = Math.min(s.bw, 200); // между подписями 8 px и больше
    s.bedBottom = s.base + LABEL_OVER + s.bedH * 0.92;
    s.cross = s.base + LABEL_OVER + s.walk;
    s.start = { x: mid, y: s.cross + Math.min(Math.max(0, s.h - (h - safe.bottom) - s.cross - 8 * s.a) * 0.42, s.bh * 0.5) };
    s.skyTop = w < 768 && safe.left === 0 ? Math.max(0, safe.top - 34) : 0;
    s.mid = [mid - s.pitch, mid, mid + s.pitch];
    s.doorY = s.top + SC.SPOT.feet[1] * s.k;
    s.dpr = dpr;
    return s;
  }
  // Тот же план в пикселях устройства. Здания стоят на целых пикселях с одинаковым шагом, поэтому совпадают точка в точку.
  function devicePlan(s) {
    var d = s.dpr, bw = Math.round(s.bw * d), pitch = Math.round(s.pitch * d), x1 = Math.round(s.mid[1] * d - bw / 2);
    var side = Math.max(s.mid[0], s.w - s.mid[2]) / s.pitch;
    return { w: Math.round(s.w * d), h: Math.round(s.h * d), bw: bw, bh: Math.round(s.bh * d), pitch: pitch, x: [x1 - pitch, x1, x1 + pitch],
      top: Math.round(s.top * d), base: Math.round(s.top * d) + Math.round(s.bh * d), horizon: Math.round((s.top + s.bh * 0.56) * d), skyTop: Math.round(s.skyTop * d),
      bedW: Math.round(s.bedW * d), bedH: Math.round(s.bedH * d), bedBottom: Math.round(s.bedBottom * d), cross: Math.round(s.cross * d),
      k: s.k * d, extra: side > 1.2 ? Math.ceil(side - 0.5) : 0 };
  }

  /*
    Кампус как фон для экранов с текстом: без подписей, букв и персонажа. c - холст, top - где верх зданий (не задано - как на карте),
    flags - над всеми зданиями флажки (финал).
  */
  function picture(c, w, h, dpr, top, flags) {
    var s = plan(w, h, { left: 0, right: w, top: 8, bottom: h }, dpr), dy = top === undefined ? 0 : top - s.top, ctx = c.getContext("2d"), dp;
    ["top", "base", "bedBottom", "cross"].forEach(function (k) { s[k] += dy; });
    s.h = h;
    dp = devicePlan(s);
    c.width = dp.w;
    c.height = dp.h;
    if (!ctx) return;
    SC.campus(ctx, dp);
    if (flags) dp.x.forEach(function (x) { flagAt(ctx, x + SC.SPOT.top[0] * dp.k, dp.top + SC.SPOT.top[1] * dp.k, Math.max(1, Math.round(s.flag * dpr)), 1); });
  }

  // ---------- Путь ----------
  function slot(o, u) { return o.layout.indexOf(u); }
  function doorPoint(m, u) { return { x: m.p.mid[slot(m.o, u)], y: m.p.doorY }; }
  // От площади или от двери пройденного здания к двери здания u.
  function route(m, from, u) {
    var to = doorPoint(m, u), pts = [], c = m.p.cross;
    if (from !== "F" && slot(m.o, from) >= 0) { var d = doorPoint(m, from); pts.push(d, { x: d.x, y: c }); }
    else pts.push({ x: m.p.start.x, y: m.p.start.y }, { x: m.p.start.x, y: c });
    pts.push({ x: to.x, y: c }, to);
    return W.clean(pts);
  }

  // ---------- Подвижный слой: следы, круг цели, двери, флажки, персонаж ----------
  function drawDoor(m, u, frame) {
    var pic = frame && SC.img["dver_" + frame], p = m.p, s = SC.SPOT.door;
    if (pic) m.ctx.drawImage(pic, m.bx[slot(m.o, u)] + s[0] * p.k, m.by + s[1] * p.k, SC.SIZE.dver[0] * p.k, SC.SIZE.dver[1] * p.k);
  }
  // Флажок на вершине крыши (x, y), s - размер его пикселя, k - насколько поднят (0-1).
  function flagAt(ctx, x, y, s, k) {
    var h = Math.max(1, Math.round(24 * k));
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(SPR.flagCanvas(), 0, 0, 17, h, Math.round(x - 2.5 * s), Math.round(y + 2 * s - h * s), 17 * s, h * s);
    ctx.imageSmoothingEnabled = true;
  }
  function drawFlag(m, u) {
    flagAt(m.ctx, m.bx[slot(m.o, u)] + SC.SPOT.top[0] * m.p.k, m.by + SC.SPOT.top[1] * m.p.k, m.p.flag, u === m.o.justDone ? m.flagK : 1);
  }
  // Персонаж: ноги в точке m.feet. Ближе к двери чуть меньше.
  function drawHero(m, now) {
    W.drawHero(m.ctx, { avatar: m.o.avatar, look: m.look, frame: m.walking ? 1 + frameNo(m, now) % SPR.STEPS : 0,
      x: m.feet.x, y: m.feet.y, s: m.p.a * (1 - (1 - DOOR_SCALE) * nearDoor(m)), dpr: m.p.dpr });
  }
  function draw(m, now) {
    var ctx = m.ctx;
    if (!ctx || !m.p) return;
    ctx.setTransform(m.p.dpr, 0, 0, m.p.dpr, 0, 0);
    ctx.clearRect(0, 0, m.p.w, m.p.h);
    if (m.walkingTo) drawDoor(m, m.walkingTo, m.doorFrame);
    m.o.layout.forEach(function (u) { if (m.o.visited.indexOf(u) >= 0 && u !== m.walkingTo) drawFlag(m, u); });
    if (m.walkingTo) { var to = doorPoint(m, m.walkingTo); W.drawRing(ctx, to.x, to.y, now, m.p.a); }
    m.traces = W.drawTraces(ctx, m.traces, now, m.p.a);
    drawHero(m, now);
  }

  // ---------- Ходьба ----------
  function frameNo(m, now) { return Math.floor((now - m.startedAt) / FRAME_MS); } // который по счету кадр шага
  // След остается через каждые TRACE_STEP пикселей пути, то слева, то справа. Звук - когда нога касается земли (два раза за круг кадров).
  function step(m, now, gone) {
    var a = m.p.a, flat = m.look === "left" || m.look === "right";
    if (gone >= m.nextTrace) {
      m.nextTrace = gone + TRACE_STEP * a;
      m.stepNo++;
      var side = m.stepNo % 2 ? 1 : -1, far = nearDoor(m);
      m.traces.push({ x: m.feet.x + (flat ? 0 : side * 3.4 * a), y: m.feet.y - a + (flat ? side * 1.7 * a : 0), dir: m.look, at: now, s: 1 - (1 - DOOR_SCALE) * far });
    }
    if (frameNo(m, now) >= m.nextSound) { m.nextSound += SPR.STEPS / 2; if (m.o.sound) m.o.sound("step"); }
  }
  // 0 - на дорожке у клумб, 1 - у двери.
  function nearDoor(m) { return Math.max(0, Math.min(1, (m.p.cross - m.feet.y) / Math.max(1, m.p.cross - m.p.doorY))); }
  // Нажатие на здание. После него другие нажатия не принимаются до смены экрана, в том числе пока персонаж уже дошел
  // и экран темнеет: иначе открылось бы второе здание, а первое считалось бы посещенным.
  function walkTo(m, u) {
    var o = m.o;
    if (m.target || m.gone || o.visited.indexOf(u) >= 0) return;
    m.target = u;
    m.walking = true;
    m.walkingTo = u;
    m.nextTrace = 0;
    m.nextSound = 0;
    m.stepNo = 0;
    m.buttons[u].classList.add("bld--target");
    if (o.onStart) o.onStart(u);
    if (o.reduced || !m.p) { o.onArrive(u); return; } // «уменьшить движение» или размер сцены еще не известен
    var pts = route(m, m.pos, u), total = W.pathLength(pts), t0 = m.startedAt = W.clock();
    (function tick() {
      if (!m.walking || m.gone) return;
      var now = W.clock(), t = now - t0, at = W.along(pts, t / WALK_MS);
      m.feet = { x: at.x, y: at.y };
      m.look = at.dir;
      m.doorFrame = t >= DOOR2_MS ? 2 : (t >= DOOR1_MS ? 1 : 0);
      if (t < WALK_MS) step(m, now, total * t / WALK_MS);
      draw(m, now);
      if (t < WALK_MS) W.raf(tick);
    })();
    setTimeout(function () { arrive(m, u); }, WALK_MS);
  }
  function arrive(m, u) {
    if (m.gone) return;
    m.feet = doorPoint(m, u);
    m.look = "up";
    m.walking = false;
    m.doorFrame = 2;
    draw(m, W.clock());
    if (m.o.sound) m.o.sound("enter");
    W.fadeIn();
    setTimeout(function () { m.o.onArrive(u); }, FADE_MS);
  }

  // Над только что пройденным зданием поднимается флажок (до 0,3 с), звучит «Пройдено».
  function raiseFlag(m) {
    if (!m.o.justDone) return;
    if (m.o.sound) m.o.sound("done");
    if (m.o.reduced) { m.flagK = 1; draw(m, W.clock()); return; }
    var t0 = W.clock();
    m.flagK = 0;
    (function tick() {
      if (m.gone) return;
      m.flagK = Math.min(1, (W.clock() - t0) / FLAG_MS);
      draw(m, W.clock());
      if (m.flagK < 1) W.raf(tick);
    })();
  }

  // ---------- Разметка ----------
  // Здание с подписью - одна кнопка. Буква на вывеске и подпись - обычный текст поверх рисунка.
  function buildingButton(m, u) {
    var o = m.o, isDone = o.visited.indexOf(u) >= 0, b = tag("button", "bld" + (isDone ? " bld--done" : ""));
    b.type = "button";
    b.setAttribute("data-uni", u);
    b.setAttribute("aria-label", o.labels.aria(u, isDone));
    b.disabled = isDone;
    b.appendChild(tag("span", "bld__sign", u));
    if (!isDone) b.appendChild(tag("span", "bld__mark", "!"));
    var plate = tag("span", "bld__plate");
    plate.appendChild(tag("span", "bld__name", o.labels.name(u)));
    if (isDone) {
      var s = tag("span", "bld__done"), tick = tag("span", "tick", "\u2713");
      tick.setAttribute("aria-hidden", "true");
      s.appendChild(tick);
      s.appendChild(document.createTextNode("\u00a0" + o.labels.visited));
      plate.appendChild(s);
    }
    b.appendChild(plate);
    b.addEventListener("click", function (e) { e.stopPropagation(); walkTo(m, u); });
    return b;
  }
  function placeButton(m, u, i) {
    var p = m.p, b = m.buttons[u], x = m.bx[i], w = p.dp.bw / p.dpr, s = SC.SPOT.sign;
    px(b, { left: x, top: m.by, width: w, height: p.labelTop + p.labelH - m.by });
    px(b.querySelector(".bld__plate"), { left: Math.round((w - p.labelW) / 2), top: p.labelTop - m.by, width: p.labelW, height: p.labelH });
    b.classList.toggle("bld--big", p.labelH > 48);
    b.classList.toggle("bld--slim", p.labelW < 106);
    var sign = b.querySelector(".bld__sign");
    px(sign, { left: s[0] * p.k, top: s[1] * p.k, width: s[2] * p.k, height: s[3] * p.k, lineHeight: s[3] * p.k, fontSize: Math.max(16, s[3] * p.k * 0.86) });
    var mark = b.querySelector(".bld__mark");
    if (mark) px(mark, { left: SC.SPOT.top[0] * p.k - 12, top: -26 });
  }

  // Считает план по настоящему размеру окна и перерисовывает сцену.
  function layout(m) {
    if (m.gone) return;
    var box = m.node.getBoundingClientRect(), dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    var w = Math.round(box.width), h = Math.round(m.o.height ? m.o.height() : box.height);
    if (!w || !h) return;
    var rel = m.p ? { x: m.feet.x, y: m.feet.y } : null;
    m.p = plan(w, h, m.o.safe(), dpr);
    m.p.dp = devicePlan(m.p);
    m.bx = m.p.dp.x.map(function (x) { return x / dpr; });
    m.by = m.p.dp.top / dpr;
    m.p.mid = m.bx.map(function (x) { return x + SC.SPOT.feet[0] * m.p.k; });
    if (!m.o.fixed) m.node.style.height = m.p.h + "px";
    [m.back, m.canvas].forEach(function (c) {
      c.width = m.p.dp.w;
      c.height = m.p.dp.h;
      px(c, { width: m.p.w, height: m.p.h });
    });
    m.o.layout.forEach(function (u, i) { placeButton(m, u, i); });
    if (!m.walking || !rel) m.feet = m.pos === "F" ? { x: m.p.start.x, y: m.p.start.y } : doorPoint(m, m.pos);
    paint(m);
  }
  function paint(m) {
    if (!SC.ready() || m.gone || !m.p) return;
    var ctx = m.back.getContext("2d");
    if (ctx) SC.campus(ctx, m.p.dp);
    m.node.classList.add("scene--ready");
    draw(m, W.clock());
  }

  /*
    Создает сцену карты. o:
      layout - буквы слева направо; visited - пройденные; pos - где персонаж ("F" - площадь, иначе буква здания);
      avatar - номер персонажа; justDone - над каким зданием сейчас поднять флажок (или null); reduced - «уменьшить движение»;
      labels - { name(u), visited, aria(u, done) }; sound(name) или null; safe() - видимая часть сцены;
      onStart(u) - нажали на здание, onArrive(u) - дошел, onMiss() - нажали мимо зданий.
  */
  function create(o) {
    var m = { o: o, node: tag("div", "scene"), back: tag("canvas", "scene__back"), canvas: tag("canvas", "scene__live"), buttons: {},
      pos: o.pos || "F", feet: { x: 0, y: 0 }, look: "down", target: null, walking: false, walkingTo: null, doorFrame: 0, flagK: o.justDone ? 0 : 1,
      traces: [], nextTrace: 0, nextSound: 0, stepNo: 0, gone: false, p: null };
    m.back.setAttribute("aria-hidden", "true");
    m.canvas.setAttribute("aria-hidden", "true");
    m.node.appendChild(m.back);
    m.node.appendChild(m.canvas);
    m.ctx = m.canvas.getContext ? m.canvas.getContext("2d") : null;
    SPR.prepareAvatar(o.avatar || 0);
    o.layout.forEach(function (u) { m.buttons[u] = buildingButton(m, u); m.node.appendChild(m.buttons[u]); });
    m.node.addEventListener("click", function () { if (!m.walking && o.onMiss) o.onMiss(); });
    SC.whenReady(function () { paint(m); });
    return {
      node: m.node, state: m,
      layout: function () { layout(m); },
      raiseFlag: function () { SC.whenReady(function () { raiseFlag(m); }); },
      destroy: function () { m.gone = true; UI.free(m.back); UI.free(m.canvas); }
    };
  }

  /*
    Экран карты целиком: сцена, плашка задания (на компьютере - панель сбоку со списком университетов) и главная кнопка.
    o - то же, что в create(), и еще: texts { title, counter, story, lead }, list [{ name, done }], dock - готовый блок с главной кнопкой.
  */
  function screen(o) {
    var view = tag("section", "view view--map"), side = tag("div", "side"), task = tag("div", "task"), list = tag("ul", "map-list");
    var h1 = tag("h1", "task__title", o.texts.title), lead = tag("p", "map-lead", o.texts.lead);
    h1.tabIndex = -1;
    lead.id = "mapLead";
    [h1, tag("p", "counter", o.texts.counter), tag("p", "map-story", o.texts.story), lead, list].forEach(function (n) { task.appendChild(n); });
    o.list.forEach(function (it) {
      var li = tag("li", "map-list__item" + (it.done ? " map-list__item--done" : ""));
      li.appendChild(tag("span", "map-list__name", it.name));
      if (it.done) li.appendChild(tag("span", "map-list__done", "\u2713 " + o.labels.visited));
      list.appendChild(li);
    });
    side.appendChild(task);
    side.appendChild(o.dock);
    function wide() { return window.getComputedStyle(side).display !== "contents"; }
    function flash() {
      task.classList.remove("flash");
      void task.offsetWidth; // перезапуск подсветки
      task.classList.add("flash");
    }
    // Видимая часть сцены: под плашкой и над кнопкой, на компьютере - справа от панели.
    o.safe = function () {
      var v = view.getBoundingClientRect(), t = task.getBoundingClientRect(), d = o.dock.getBoundingClientRect(), p = side.getBoundingClientRect();
      if (wide()) return { left: p.right - v.left + 10, top: 10, right: v.width - 10 - UI.notchRight(), bottom: screenHeight() - 12, panelEnd: p.bottom - v.top };
      return { left: 0, top: t.bottom - v.top + 6, right: v.width, bottom: screenHeight() - d.height - 6 };
    };
    o.height = screenHeight;
    function screenHeight() { return Math.max(200, UI.winHeight() - view.offsetTop); }
    o.onMiss = flash;
    var map = create(o);
    view.appendChild(map.node);
    view.appendChild(side);
    var again = function () { UI.fitSide(side); map.layout(); };
    window.addEventListener("resize", again);
    return { node: view, map: map, flash: flash, layout: again, raiseFlag: map.raiseFlag,
      destroy: function () { window.removeEventListener("resize", again); map.destroy(); } };
  }

  window.M2_MAP = {
    create: create, screen: screen, plan: plan, picture: picture, route: route, pathLength: W.pathLength, along: W.along, fadeIn: W.fadeIn, fadeOut: W.fadeOut,
    WALK_MS: WALK_MS, FADE_MS: FADE_MS, FLAG_MS: FLAG_MS
  };
})();
