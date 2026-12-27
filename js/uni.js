/*
  Университет, версия v6: площадка у входа. Здание крупно (та же картинка, что на карте), перед ним 4 стенда.
  Нажатие на стенд - персонаж сам подходит к нему и открывается карточка. «Понятно» закрывает ее, на стенде появляется галочка.
  Открытую карточку можно перечитать. Вернуться на карту до вопросов нельзя.
  Сцена для A, B и C одна и та же, отличается буква на вывеске. Время до любого стенда одинаковое.
  На телефоне стенды стоят в 2 ряда по 2 (между ними проход к двери), на широкой сцене - в один ряд. Порядок всегда один.
*/
(function () {
  "use strict";

  var SPR = window.M2_SPRITES, SC = window.M2_SCENE, W = window.M2_WALK, CARDS = window.M2_CARDS;
  var UI = window.M2_UI, tag = UI.tag, px = UI.px, focusOn = UI.focusOn;
  var KEYS = CARDS.KEYS;
  var HOUSE_W = SC.SIZE.zdanie[0], HOUSE_H = SC.SIZE.zdanie[1], STAND_W = SC.SIZE.stend[0];
  var WALK_MS = 620; // раздел 10.1: 0,5-0,8 с до любого стенда
  var FRAME_MS = 44; // кадр шага не короче этого, иначе ног не видно
  var STRIDE = 2.6; // сколько пикселей персонажа он проходит за один кадр шага
  var TRACE_STEP = 9; // расстояние между следами, в пикселях персонажа
  var QUIET_MS = 350; // защита от двойного нажатия: сразу после открытия и закрытия карточки нажатия не считаются
  var ROW_FROM = 640; // с такой ширины сцены четыре стенда помещаются в один ряд
  var CARD_W = 640; // ширина карточки, как в стилях
  var NAME_W = 146; // с такой ширины таблички русские названия стендов помещаются в две строки, на более узкой их три
  var SLIM_W = 140; // на более узкой табличке буквы стоят чуть плотнее
  var LANE = 12; // в одном ряду персонаж стоит перед стендом, на столько ниже ножек

  function between(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ---------- План сцены ----------
  // Размеры стенда. t от 0 до 1: 0 - низкая доска для маленького окна, 1 - доска во весь рост.
  function standWidth(s, room, sides) {
    return Math.floor(s.row ? Math.min(212, (room - sides - 2 * s.gap - s.aisle) / 4) : Math.min(214, (room - sides - s.aisle) / 2));
  }
  // Сколько строк займет самое длинное название. Меряем настоящий текст: ширина букв у каждого языка и у каждого телефона своя.
  var measured = {};
  function nameLines(width, big) {
    var names = KEYS.map(function (key) { return UI.tie(CARDS.title(key)); }), id = [width, big, names.join("|")].join("/"), most = 0, box;
    if (measured[id] !== undefined) return measured[id];
    box = tag("div", "stand" + (big ? " stand--big" : width < SLIM_W - 10 ? " stand--slim" : "")); // буквы те же, что на табличке
    box.style.visibility = "hidden";
    names.forEach(function (text) {
      var n = tag("span", "stand__name", text);
      n.style.display = "block";
      n.style.width = width + "px";
      box.appendChild(n);
    });
    document.body.appendChild(box);
    Array.prototype.forEach.call(box.children, function (n) { most = Math.max(most, Math.round(n.offsetHeight / (big ? 21 : 18))); });
    document.body.removeChild(box);
    measured[id] = most;
    return most;
  }
  function sizes(room, t) {
    var s = { row: room >= ROW_FROM };
    s.gap = s.row ? between(room * 0.02, 10, 22) : 0;
    s.aisle = Math.round(s.row ? between(room * 0.085, 56, 84) : between(room * 0.14, 46, 74));
    s.sw = standWidth(s, room, 16);
    if (s.sw < NAME_W || nameLines(s.sw - 10, s.sw >= 186) > 2) { // тесно: проход, промежутки и поля чуть меньше, чтобы названия поместились
      if (s.row) s.gap = 10;
      s.aisle = s.row ? 50 : 42;
      s.sw = Math.min(NAME_W, standWidth(s, room, 8));
      var most = Math.max(s.sw, standWidth(s, room, 16)); // шире нельзя: значок «!» на углу таблички уйдет за край окна
      while (s.sw < most && nameLines(s.sw - 10, s.sw >= 186) > 2) s.sw++;
    }
    var q = s.sw / STAND_W;
    s.big = s.sw >= 186;
    s.tab = s.big ? 32 : 25;
    s.air = s.sw >= 158 && nameLines(s.sw - 20, s.big) < 3 ? 20 : 10; // где есть место, между текстом и рамкой остается воздух
    var lines = Math.max(s.sw < NAME_W ? 3 : 2, nameLines(s.sw - s.air, s.big));
    s.plate = s.big ? 16 + 21 * lines : 12 + 18 * lines;
    var low = s.plate > 58 ? 18 : 30; // высокая табличка - доска под ней ниже
    s.board = Math.round(low + (72 * q - low) * t);
    s.legs = Math.round(12 + (26 * q - 12) * t);
    s.sh = s.tab + s.plate + s.board + s.legs;
    s.pitch = s.sh - s.legs + 8; // между нажимаемыми частями соседних рядов 8 px
    s.rows = s.row ? s.sh + LANE + 4 : s.pitch + s.sh + 6;
    return s;
  }
  // Масштаб здания: чем больше места над стендами, тем оно крупнее. Дверь и вывеска с буквой всегда видны.
  function fitHouse(s, room, tall) {
    var cap = Math.min(s.row ? 1.5 : 1.35, (room - (s.row ? 120 : 44)) / HOUSE_W);
    s.over = Math.max(20, tall - s.rows); // место над первым рядом стендов
    s.k = s.row ? Math.min(cap, s.over / 296) : Math.min(cap, (s.over + s.sh - 4) / HOUSE_H);
    s.fine = s.row ? s.k >= Math.min(cap, 1) : s.over >= 0.5 * HOUSE_H * s.k;
    return s;
  }
  function plan(w, h, safe, dpr) {
    var room = safe.right - safe.left, tall = safe.bottom - safe.top, t = 1, s = fitHouse(sizes(room, t), room, tall);
    while (!s.fine && t > 0) { t = Math.max(0, t - 0.05); s = fitHouse(sizes(room, t), room, tall); }
    // Совсем низкое окно: крыша уходит под плашку задания, вывеска с буквой остается на виду.
    if (!s.row) s.k = Math.max(s.k, Math.min(0.6, (s.over + s.sh - 10) / (HOUSE_H - SC.SPOT.sign[1])));
    var first = s.row ? 296 * s.k : Math.min(s.over, Math.max(296 * s.k, HOUSE_H * s.k + 4 - s.sh)), y0 = safe.top + Math.max(0, s.over - first) * 0.42;
    s.w = w;
    s.dpr = dpr;
    // Совсем низкое окно - страница прокручивается, стенды и панель с кнопкой всегда можно достать.
    s.minH = Math.max(safe.top + s.over + s.rows + (h - safe.bottom), (safe.panelEnd || 0) + 12);
    s.h = Math.max(h, s.minH);
    s.mid = Math.round((safe.left + safe.right) / 2);
    s.half = room / 2;
    s.panel = safe.left; // слева до этого места панель задания (на телефоне 0)
    s.panelEnd = safe.panelEnd || 0;
    s.bw = HOUSE_W * s.k;
    s.bh = HOUSE_H * s.k;
    s.first = Math.round(y0 + first); // верх первого ряда стендов
    s.top = y0 + (s.row ? 0 : Math.min(0, first + s.sh - 4 - s.bh));
    s.base = s.top + s.bh;
    s.skyTop = safe.left === 0 ? Math.max(0, safe.top - 34) : 0;
    placeStands(s);
    return s;
  }
  // Где стоят стенды, куда к ним подходит персонаж и какого он роста.
  function placeStands(s) {
    var half = s.aisle / 2, out = s.sw + s.gap;
    s.stands = {};
    s.spots = {};
    KEYS.forEach(function (key, i) {
      var left = s.row ? s.mid + (i < 2 ? -half - s.sw - (1 - i) * out : half + (i - 2) * out) : s.mid + (i % 2 ? half : -half - s.sw);
      var top = s.row ? s.first : s.first + (i > 1 ? s.pitch : 0);
      s.stands[key] = { x: Math.round(left), y: Math.round(top) };
      s.spots[key] = s.row ? { x: Math.round(left + s.sw / 2), y: top + s.sh + LANE, look: "up" } :
        { x: s.mid + (i % 2 ? 1 : -1) * s.aisle * 0.17, y: top + s.sh + 2, look: i % 2 ? "right" : "left" };
    });
    s.door = { x: s.mid + (SC.SPOT.feet[0] - HOUSE_W / 2) * s.k, y: s.top + SC.SPOT.feet[1] * s.k };
    s.near = s.spots[KEYS[0]].y; // отсюда и ниже персонаж в полный рост
    var a = s.row ? Math.min(s.aisle / 30, (s.board + s.legs + LANE - 4) / 49) : s.aisle / 35;
    s.a = Math.max(1, Math.round(a * s.dpr)) / s.dpr;
    s.doorScale = between(1.6 * s.k / s.a, 0.5, 1); // в двери он не выше двери
    s.bottom = s.row ? s.first + s.sh + LANE : s.first + s.pitch + s.sh;
  }
  // Тот же план в пикселях устройства - для рисунка фона.
  function devicePlan(s) {
    var d = s.dpr, r = function (v) { return Math.round(v * d); };
    var stands = KEYS.map(function (key) {
      var at = s.stands[key];
      return { x: r(at.x), y: r(at.y + s.tab + s.plate - 4), w: r(s.sw), board: r(s.board + 4), legs: r(s.legs) };
    });
    return {
      w: r(s.w), h: r(s.h), mid: s.mid * d, bw: r(s.bw), bh: r(s.bh), top: r(s.top), base: r(s.base), k: s.k * d, stands: stands,
      horizon: r(Math.min(s.top + s.bh * 0.56, s.first - s.tab)), skyTop: r(s.skyTop), hedge: r(s.first + s.tab * 0.7),
      edge: r(s.half - (s.row ? s.sw * 0.4 : 14)), lamp: r(s.row ? s.bw * 0.5 + s.bh * 0.11 : s.half - 14), front: r(s.bottom + s.bh * 0.24),
      panel: r(s.panel), panelEnd: r(s.panelEnd)
    };
  }

  // Площадка без стендов как фон для вопросов после университета. c - холст.
  function picture(c, w, h, dpr) {
    var s = devicePlan(plan(w, h, { left: 0, right: w, top: 8, bottom: h }, dpr)), ctx = c.getContext("2d");
    s.h = Math.round(h * dpr);
    s.stands = [];
    c.width = s.w;
    c.height = s.h;
    if (ctx) SC.yard(ctx, s);
  }

  // ---------- Ходьба ----------
  // От того места, где он стоит, к стенду: сначала вдоль прохода, потом в сторону.
  function route(m, key) {
    var a = { x: m.feet.x, y: m.feet.y }, b = m.p.spots[key];
    return W.clean([a, { x: a.x, y: b.y }, { x: b.x, y: b.y }]);
  }
  // 0 - у стендов, 1 - в дверях.
  function nearDoor(m) { return between((m.p.near - m.feet.y) / Math.max(1, m.p.near - m.p.door.y), 0, 1); }
  function heroScale(m) { return m.p.a * (1 - (1 - m.p.doorScale) * nearDoor(m)); }
  function draw(m, now) {
    var ctx = m.ctx, p = m.p, to = m.walkingTo && p && p.spots[m.walkingTo];
    if (!ctx || !p) return;
    ctx.setTransform(p.dpr, 0, 0, p.dpr, 0, 0);
    ctx.clearRect(0, 0, p.w, p.h);
    if (to) W.drawRing(ctx, to.x, to.y, now, p.a);
    m.traces = W.drawTraces(ctx, m.traces, now, p.a);
    W.drawHero(ctx, { avatar: m.o.avatar, look: m.look, frame: m.frame, x: m.feet.x, y: m.feet.y, s: heroScale(m), dpr: p.dpr });
  }
  // Который по счету кадр шага. Зависит от пройденного пути: на коротком пути персонаж идет спокойно, а не семенит на месте.
  function frameNo(m, t, gone) { return Math.floor(Math.min(gone / (STRIDE * m.p.a), t / FRAME_MS)); }
  function leaveTrace(m, now, gone) {
    var a = m.p.a, flat = m.look === "left" || m.look === "right";
    if (gone < m.nextTrace) return;
    m.nextTrace = gone + TRACE_STEP * a;
    m.stepNo++;
    var side = m.stepNo % 2 ? 1 : -1;
    m.traces.push({ x: m.feet.x + (flat ? 0 : side * 3.4 * a), y: m.feet.y - a + (flat ? side * 1.7 * a : 0), dir: m.look, at: now, s: heroScale(m) / a });
  }
  // Нажатие на стенд. Пока персонаж идет или открыта карточка, другие нажатия не принимаются.
  function walkTo(m, key) {
    var o = m.o;
    if (m.gone || m.walking || m.card) return;
    if (o.onStart) o.onStart(key);
    // «Уменьшить движение» или он уже стоит у этого стенда - карточка открывается сразу.
    if (o.reduced || !m.p || m.at === key) { stopAt(m, key); openCard(m, key); return; }
    var pts = route(m, key), total = W.pathLength(pts), t0 = W.clock();
    m.walking = true;
    m.walkingTo = key;
    m.nextTrace = 0;
    m.nextSound = 0;
    m.stepNo = 0;
    m.stands[key].classList.add("stand--target");
    (function tick() {
      if (m.gone) return;
      var now = W.clock(), t = now - t0;
      if (m.walking) {
        var at = W.along(pts, t / WALK_MS), gone = total * Math.min(1, t / WALK_MS), n = frameNo(m, t, gone);
        m.feet = { x: at.x, y: at.y };
        m.look = at.dir;
        m.frame = 1 + n % SPR.STEPS;
        if (t < WALK_MS) leaveTrace(m, now, gone);
        if (t < WALK_MS && n >= m.nextSound) { m.nextSound += SPR.STEPS / 2; if (o.sound) o.sound("step"); } // нога коснулась земли
      }
      draw(m, now);
      if (m.walking || m.traces.length) W.raf(tick); // после остановки следы дотаивают
    })();
    setTimeout(function () { if (!m.gone) { stopAt(m, key); openCard(m, key); } }, WALK_MS);
  }
  function stopAt(m, key) {
    var s = m.p && m.p.spots[key];
    m.walking = false;
    m.walkingTo = null;
    m.at = key;
    m.frame = 0;
    if (s) { m.feet = { x: s.x, y: s.y }; m.look = s.look; }
    KEYS.forEach(function (k) { m.stands[k].classList.remove("stand--target"); });
    draw(m, W.clock());
  }

  // ---------- Разметка ----------
  // Стенд - одна кнопка: значок на язычке, табличка с подписью, справа вверху «!» или галочка. Доска нарисована на холсте под ней.
  function standButton(m, key) {
    var o = m.o, b = tag("button", "stand"), plate = tag("span", "stand__plate"), mark = tag("span", "stand__mark"), name = tag("span", "stand__name");
    b.type = "button";
    b.setAttribute("data-card", key);
    mark.setAttribute("aria-hidden", "true");
    name.textContent = UI.tie(CARDS.title(key)); // «в программе» не разрывается
    plate.appendChild(name);
    b.appendChild(tag("span", "stand__tab"));
    b.appendChild(plate);
    b.appendChild(mark);
    b.addEventListener("click", function (e) { e.stopPropagation(); walkTo(m, key); });
    m.stands[key] = b;
    markStand(m, key, o.opened.indexOf(key) >= 0);
    return b;
  }
  function markStand(m, key, done) {
    var b = m.stands[key], mark = b.querySelector(".stand__mark");
    b.classList.toggle("stand--done", done);
    mark.textContent = done ? "\u2713" : "!";
    b.setAttribute("aria-label", CARDS.title(key) + (done ? ", " + m.o.texts.seen : ""));
  }
  function placeStand(m, key) {
    var p = m.p, b = m.stands[key], at = p.stands[key], tab = b.querySelector(".stand__tab"), size = p.big ? 1.25 : 1;
    b.classList.toggle("stand--big", p.big);
    b.classList.toggle("stand--slim", p.sw < SLIM_W);
    px(b, { left: at.x, top: at.y, width: p.sw, height: p.tab + p.plate + p.board });
    px(b.querySelector(".stand__plate"), { top: p.tab, height: p.plate });
    px(b.querySelector(".stand__name"), { maxWidth: p.sw - p.air });
    px(tab, { left: Math.round((p.sw - (SPR.ICON_W * size + 24)) / 2), width: SPR.ICON_W * size + 24, height: p.tab + 5 });
    px(b.querySelector(".stand__mark"), { top: p.tab - 23 }); // над правым углом таблички, чтобы не закрывать название
    if (tab.getAttribute("data-size") !== String(size)) {
      tab.textContent = "";
      tab.appendChild(SPR.iconPic(key, size, "stand__icon"));
      tab.setAttribute("data-size", String(size));
    }
  }

  // ---------- Карточка ----------
  // Пергаментная панель поверх приглушенной сцены, кнопка закреплена внизу. «Понятно» на ней только тогда, когда карточка показана
  // целиком, а до этого «Дальше», и она прокручивает текст. Карточку, которую уже читали, можно закрыть сразу.
  function openCard(m, key) {
    var o = m.o, box = tag("div", "sheet"), paper = tag("div", "sheet__paper sheet__paper--foot"), foot = tag("div", "pane__foot"), read;
    var head = tag("div", "sheet__head"), names = tag("div", "sheet__names"), h2 = tag("h2", "sheet__title", CARDS.title(key));
    var body = tag("div", "sheet__body"), ok = tag("button", "btn sheet__ok"), s;
    function known() { return o.opened.indexOf(key) >= 0 || read.all(); }
    function label() { ok.textContent = UI.tie(known() ? o.texts.ok : o.texts.more); }
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "sheetTitle");
    h2.id = "sheetTitle";
    h2.tabIndex = -1;
    ok.type = "button";
    names.appendChild(tag("p", "sheet__uni", o.texts.title));
    names.appendChild(h2);
    head.appendChild(SPR.iconPic(key, 1.75, "sheet__icon"));
    head.appendChild(names);
    o.body(key).forEach(function (n) { body.appendChild(n); });
    s = UI.scroller("sheet__scroll", [head, body]);
    read = UI.reader(s, [body], "", label);
    foot.appendChild(ok);
    paper.appendChild(s.box);
    paper.appendChild(foot);
    box.appendChild(paper);
    box.addEventListener("click", function (e) { e.stopPropagation(); });
    ok.addEventListener("click", function () {
      if (W.clock() - m.openedAt < QUIET_MS) return;
      if (known()) { closeCard(m); return; }
      read.next();
      m.openedAt = W.clock(); // второе нажатие подряд не должно сразу закрыть карточку
    });
    m.card = key;
    m.sheet = box;
    m.cue = function () { s.cue(); label(); };
    m.openedAt = W.clock();
    m.behind().forEach(function (n) { n.inert = true; n.setAttribute("aria-hidden", "true"); });
    m.host().classList.add("view--card");
    m.host().appendChild(box);
    centerCard(m);
    m.cue();
    focusOn(h2);
    if (o.sound) o.sound("open");
    if (o.onOpen) o.onOpen(key);
  }
  // На широком экране карточка стоит по центру сцены, а не всего окна, если там хватает места.
  function centerCard(m) {
    var free = m.p ? m.p.w - m.p.panel : 0;
    if (m.sheet) m.sheet.style.paddingLeft = m.p && m.p.panel && free >= CARD_W + 16 ? m.p.panel + "px" : "";
  }
  function closeCard(m) {
    var key = m.card, o = m.o, isNew = o.opened.indexOf(key) < 0;
    if (!key) return;
    m.card = null;
    m.closedAt = W.clock();
    m.behind().forEach(function (n) { n.inert = false; n.removeAttribute("aria-hidden"); });
    m.host().classList.remove("view--card");
    if (m.sheet.parentNode) m.sheet.parentNode.removeChild(m.sheet);
    m.sheet = null;
    m.cue = null;
    if (isNew) {
      o.opened.push(key);
      markStand(m, key, true);
      if (!o.reduced) m.stands[key].classList.add("stand--fresh");
    }
    if (o.onClose) o.onClose(key, isNew);
    focusOn(m.stands[key]);
  }

  // ---------- Сцена ----------
  function layout(m) {
    if (m.gone) return;
    var box = m.node.getBoundingClientRect(), dpr = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    var w = Math.round(box.width), h = Math.round(m.height());
    if (!w || !h) return;
    m.p = plan(w, h, m.safe(), dpr);
    m.p.dp = devicePlan(m.p);
    m.node.style.height = m.p.h + "px";
    [m.back, m.canvas].forEach(function (c) {
      c.width = m.p.dp.w;
      c.height = m.p.dp.h;
      px(c, { width: m.p.w, height: m.p.h });
    });
    KEYS.forEach(function (key) { placeStand(m, key); });
    var s = SC.SPOT.sign, k = m.p.k;
    px(m.sign, { left: m.p.mid - m.p.bw / 2 + s[0] * k, top: m.p.top + s[1] * k, width: s[2] * k, height: s[3] * k, lineHeight: s[3] * k, fontSize: Math.max(16, s[3] * k * 0.86) });
    if (!m.walking) {
      var at = m.at ? m.p.spots[m.at] : { x: m.p.door.x, y: m.p.door.y, look: "down" };
      m.feet = { x: at.x, y: at.y };
      m.look = at.look;
    }
    centerCard(m);
    if (m.cue) m.cue();
    paint(m);
  }
  function paint(m) {
    if (!SC.ready() || m.gone || !m.p) return;
    var ctx = m.back.getContext("2d");
    if (ctx) SC.yard(ctx, m.p.dp);
    m.node.classList.add("scene--ready");
    draw(m, W.clock());
  }

  /*
    Экран университета целиком. o:
      uni - буква; avatar - номер персонажа; opened - уже прочитанные карточки (список дополняется здесь);
      at - у какого стенда стоит персонаж (null - в дверях); card - какую карточку открыть сразу (после перезагрузки) или null;
      reduced - «уменьшить движение»; sound(name) или null; body(key) - содержание карточки (массив узлов);
      texts { title, lead, counter(n), ok, more, seen }; dock - готовый блок с главной кнопкой;
      onStart(key) - нажали на стенд, onOpen(key) - карточка открылась, onClose(key, isNew) - карточку закрыли.
  */
  function screen(o) {
    var view = tag("section", "view view--map view--uni"), side = tag("div", "side"), task = tag("div", "task task--uni"), node = tag("div", "scene");
    var h1 = tag("h1", "task__title", o.texts.title), counter = tag("p", "counter", o.texts.counter(o.opened.length));
    h1.tabIndex = -1;
    counter.setAttribute("role", "status");
    [h1, tag("p", "uni-lead", o.texts.lead), counter].forEach(function (n) { task.appendChild(n); });
    side.appendChild(task);
    side.appendChild(o.dock);
    view.appendChild(node);
    view.appendChild(side);
    var m = { o: o, node: node, back: tag("canvas", "scene__back"), canvas: tag("canvas", "scene__live"), sign: tag("span", "uni-sign", o.uni), stands: {},
      at: o.at || null, feet: { x: 0, y: 0 }, look: "down", frame: 0, walking: false, walkingTo: null, card: null, sheet: null, cue: null, openedAt: 0, closedAt: -QUIET_MS,
      traces: [], nextTrace: 0, nextSound: 0, stepNo: 0, gone: false, p: null,
      host: function () { return view; }, behind: function () { return [node, side]; } };
    [m.back, m.canvas, m.sign].forEach(function (n) { n.setAttribute("aria-hidden", "true"); node.appendChild(n); });
    m.ctx = m.canvas.getContext ? m.canvas.getContext("2d") : null;
    SPR.prepareAvatar(o.avatar || 0);
    KEYS.forEach(function (key) { node.appendChild(standButton(m, key)); });
    function wide() { return window.getComputedStyle(side).display !== "contents"; }
    function flash() {
      task.classList.remove("flash");
      void task.offsetWidth; // перезапуск подсветки
      task.classList.add("flash");
    }
    m.height = function () { return Math.max(200, UI.winHeight() - view.offsetTop); };
    // Видимая часть сцены: под плашкой и над кнопкой, на компьютере - справа от панели.
    m.safe = function () {
      var v = view.getBoundingClientRect(), t = task.getBoundingClientRect(), d = o.dock.getBoundingClientRect(), p = side.getBoundingClientRect();
      if (wide()) return { left: p.right - v.left + 10, top: 10, right: v.width - 10 - UI.notchRight(), bottom: m.height() - 12, panelEnd: p.bottom - v.top };
      return { left: 0, top: t.bottom - v.top + 6, right: v.width, bottom: m.height() - d.height - 4 };
    };
    node.addEventListener("click", function () { if (!m.walking && !m.card) flash(); });
    view.addEventListener("click", function (e) {
      if (W.clock() - m.closedAt < QUIET_MS) { e.stopPropagation(); e.preventDefault(); }
    }, true);
    var userClose = o.onClose;
    o.onClose = function (key, isNew) {
      counter.textContent = UI.tie(o.texts.counter(o.opened.length));
      if (userClose) userClose(key, isNew);
    };
    var again = function () { UI.fitSide(side); layout(m); };
    window.addEventListener("resize", again);
    SC.whenReady(function () { paint(m); });
    return {
      node: view, state: m, flash: flash,
      // Вызвать после того, как экран вставлен в страницу.
      layout: function () { again(); if (o.card && !m.card) { stopAt(m, o.card); openCard(m, o.card); o.card = null; } },
      destroy: function () { m.gone = true; window.removeEventListener("resize", again); UI.free(m.back); UI.free(m.canvas); }
    };
  }

  window.M2_UNI = { screen: screen, plan: plan, picture: picture, WALK_MS: WALK_MS, QUIET_MS: QUIET_MS };
})();
