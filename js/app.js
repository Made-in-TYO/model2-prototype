/*
  Игра модели 2, версия v6: игра-бродилка (правила эксперимента от 21.12, инструкция v6 от 24.12).
  Путь: старт -> выбор персонажа -> шесть понятий -> карта кампуса и три университета (персонаж сам идет к зданию
  по нажатию, внутри сам подходит к четырем стендам с карточками, после каждого университета проверка фактов
  и возврат на карту) -> выбор (один) -> анкета и намерение о выбранном университете -> финал.
  Группы 1-4 различаются только одной карточкой University B.
  Режимы: реальный (есть адрес сервера в config.js), прототип (адреса нет) и демо (только по ссылке ?demo=1&group=N).
  Номер группы участник не видит нигде; в демо он есть только в верхней полосе.
  Данные и порядок экранов - как в v5, что изменено 25.12 и 26.12, написано в README. Вид: карта - map.js, университет - uni.js,
  экраны с текстом - panes.js, картинки - scene.js и sprites.js, музыка и звуки - audio.js.
  Все вызовы, которые могут упасть в старом браузере (focus и scrollIntoView с параметрами, хранилище, crypto,
  matchMedia), стоят внутри try/catch.
*/
(function () {
  "use strict";

  // Какой-то файл игры не загрузился (обрыв связи): не начинаем. Без config.js, например, игра прошла бы до конца как прототип
  // и не отправила бы ответы. index.html откроет страницу заново, а если не поможет, попросит обновить ее.
  var FILES = ["M2_CONTENT", "M2_FIELDS", "M2_CONFIG", "M2_NET", "M2_UI", "M2_SPRITES", "M2_SCENE", "M2_WALK", "M2_CARDS", "M2_MAP", "M2_UNI", "M2_PANES"];
  if (window.M2_BROKEN || FILES.some(function (n) { return !window[n]; })) { if (window.M2_FAIL) window.M2_FAIL(); return; }

  var C = window.M2_CONTENT;
  var CFG = window.M2_CONFIG || {};
  var FIELDS = window.M2_FIELDS;
  var NET = window.M2_NET;
  var SPR = window.M2_SPRITES;
  var UI = window.M2_UI;
  var WALK = window.M2_WALK;
  var CARDS = window.M2_CARDS;
  var PANES = window.M2_PANES;
  var AUDIO = window.M2_AUDIO || { begin: function () {}, setEnabled: function () {}, sfx: function () {}, finish: function () {} };
  var STUDY_VERSION = "m2-v6-2026-12-28.2";
  var LANG = "ru"; // язык, на котором идет игра, записывается в поле lang
  var SAVE_V = 8; // 26.12 конец игры другой, 27.12 новое поле в записи: недоигранное в старой версии не продолжаем, игра начинается сначала
  var UNIS = ["A", "B", "C"];
  var CHECK_PARAMS = ["TR", "PVR", "TA"]; // порядок вопросов проверки
  var SURVEY = ["PVR", "TR", "TA", "PR", "PIC"]; // порядок экранов анкеты, как в PDF
  var HIGH_IN_B = { 1: null, 2: "PVR", 3: "TR", 4: "TA" }; // какой параметр высокий у University B в каждой группе
  var TAP_MS = 350; // после смены экрана нажатия не принимаются: второе нажатие подряд не должно попасть в новый экран
  var ANSWER_MS = 600; // столько после ответа не принимаются нажатия на другие ответы (см. answered)
  var HINT_MS = 2600; // подсказка над кнопкой на карте и в университете исчезает сама

  // ---------- Режим ----------
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = { get: function () { return null; } }; }
  var demoGroup = params.get("demo") === "1" && /^[1-4]$/.test(params.get("group") || "") ? Number(params.get("group")) : 0;
  var isDemo = demoGroup > 0;
  var apiUrl = typeof CFG.STUDY_API_URL === "string" ? CFG.STUDY_API_URL.replace(/^\s+|\s+$/g, "") : "";
  var mode = isDemo ? "demo" : (apiUrl ? "real" : "prototype");
  // Метка ссылки (?from=itmo): у каждой страны, вуза или группы студентов своя ссылка, и в таблице видно, откуда пришел участник.
  // Начинается с буквы, до 20 знаков: латинские буквы, цифры и «_». Без метки или с неправильной меткой - none.
  var SOURCE = String(params.get("from") || "").toLowerCase();
  if (!/^[a-z][a-z0-9_]{0,19}$/.test(SOURCE)) SOURCE = "none";
  // Выключатели: в демо их можно включить параметрами адреса, в обычном режиме из адреса читается только метка ссылки.
  var showPrice = CFG.SHOW_PRICE === true || (isDemo && params.get("price") === "1");
  var cNoInfo = CFG.C_NO_INFO === true || (isDemo && params.get("cnoinfo") === "1");
  var demoLayout = isDemo && /^(ABC|ACB|BAC|BCA|CAB|CBA)$/.test(params.get("layout") || "") ? params.get("layout").split("") : null;

  // ---------- Хранилище ----------
  // Реальный режим: localStorage (повторно пройти нельзя). Прототип и демо: sessionStorage этой вкладки.
  var store = pickStorage(mode === "real" ? "localStorage" : "sessionStorage");
  var KEY = mode === "real" ? "nirma-m2v6" : (mode === "prototype" ? "nirma-m2v6-proto" :
    "nirma-m2v6-demo-g" + demoGroup + "-" + (demoLayout ? demoLayout.join("") : "ABC") + (showPrice ? "-p" : "") + (cNoInfo ? "-c" : ""));

  function pickStorage(name) {
    try {
      var s = window[name];
      var probe = "__m2_probe__";
      s.setItem(probe, "1");
      s.removeItem(probe);
      return s;
    } catch (e) {
      var mem = {};
      return {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
        setItem: function (k, v) { mem[k] = String(v); },
        removeItem: function (k) { delete mem[k]; }
      };
    }
  }

  // Сохраняется запись (rec, ровно поля словаря) и служебное состояние (st), которое в таблицу не идет.
  // В st, а не в записи, лежат персонаж, звук, прочитанные карточки, место персонажа на карте и у стендов.
  var lastRaw = null; // что эта вкладка последним прочитала или записала
  var leaving = false; // страница перезагружается, сохранять больше ничего не нужно
  function loadSaved() {
    try {
      var raw = lastRaw = store.getItem(KEY);
      var o = raw ? JSON.parse(raw) : null;
      return o && o.v === SAVE_V && o.rec && o.st ? o : null;
    } catch (e) { return null; }
  }
  // Запись уже изменила другая вкладка с этой же игрой (хранилище у них общее).
  function foreign() {
    try { var raw = store.getItem(KEY); return raw !== null && raw !== lastRaw; } catch (e) { return false; }
  }
  function reload() {
    leaving = true;
    try { window.location.reload(); } catch (e) { /* перезагрузка недоступна */ }
  }
  function save() {
    if (leaving) return;
    if (foreign()) { reload(); return; } // продолжаем с того, что сделано в другой вкладке, а не затираем это
    try {
      var raw = JSON.stringify({ v: SAVE_V, rec: rec, st: st });
      store.setItem(KEY, raw);
      lastRaw = raw;
    } catch (e) { /* хранилище переполнено */ }
  }

  // ---------- Язык ----------
  // Русские тексты лежат в content.js, остальные в content_en.js и так далее, какие предлагать, написано в config.js (LANGS).
  // Тексты другого языка загружаются, только когда его выбрали: остальным участникам они не нужны. Дальше вся игра на этом языке:
  // тексты C заменяются текстами языка. Надписи демо всегда русские, их видят только исследователи. Пока игра не начата, выбранный
  // язык помнит эта вкладка, потом он лежит в записи (lang).
  var RU = {}, tab = pickStorage("sessionStorage"), LANG_KEY = "nirma-m2v6-lang", wantedLang = null;
  for (var part in C) RU[part] = C[part];
  var NAMES = RU.extra.langs, LANGS = (CFG.LANGS || ["ru"]).filter(function (k) { return NAMES[k]; });
  function texts(k) { return k === "ru" ? RU : (window.M2_LANGS || {})[k]; }
  function withTexts(k, done) {
    if (texts(k)) { done(); return; }
    var s = document.createElement("script");
    s.src = "js/content_" + k + ".js"; // если не загрузится, index.html сам откроет страницу заново
    s.onload = done;
    document.body.appendChild(s);
  }
  function setLang(k) {
    LANG = k;
    for (var p in RU) if (p !== "demo") C[p] = texts(k)[p];
    document.documentElement.lang = k;
    document.title = C.start.title.text;
  }
  // Язык, который уже выбран: в демо его можно задать адресом (?lang=en), в обычной игре только на экране выбора.
  function knownLang() {
    var k = isDemo && params.get("lang");
    try { k = k || tab.getItem(LANG_KEY); } catch (e) { /* нет хранилища */ }
    return LANGS.length < 2 ? LANGS[0] : (LANGS.indexOf(k) >= 0 ? k : null);
  }

  // ---------- Вспомогательное ----------
  function randomInt(n) { // 0..n-1, равные вероятности
    try {
      var a = new Uint32Array(1);
      window.crypto.getRandomValues(a);
      return a[0] % n;
    } catch (e) { return Math.floor(Math.random() * n); }
  }
  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = randomInt(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function uuid() {
    try { if (window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID(); } catch (e) { /* нет */ }
    var h = "";
    for (var i = 0; i < 32; i++) h += randomInt(16).toString(16);
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-4" + h.slice(13, 16) + "-" + "89ab"[randomInt(4)] + h.slice(17, 20) + "-" + h.slice(20);
  }
  function now() { return Date.now(); }
  // Часы телефона могут перевести посреди игры, даже назад. Поэтому защита от двойных нажатий смотрит на таймер браузера,
  // а время на экране считается и по нему, и по часам: по часам видно и то время, когда телефон спал.
  function mark() { return { day: now(), run: WALK.clock() }; }
  function since(m) { return Math.max(0, now() - m.day, WALK.clock() - m.run); }
  function nowIso() { return new Date(now()).toISOString(); }
  function sec(ms) { return Math.round(ms / 100) / 10; } // секунды с одной цифрой после запятой
  function fmt(t, vars) {
    return t.replace(/\{(\w+)\}/g, function (m, k) { return Object.prototype.hasOwnProperty.call(vars, k) ? vars[k] : m; });
  }
  function uniName(u) { return fmt(C.extra.uniName.text, { U: u }); }

  function el(name, attrs, children) {
    var n = document.createElement(name);
    for (var k in attrs || {}) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = UI.tie(v);
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(UI.tie(c)) : c);
    });
    return n;
  }
  function heading(level, text, attrs) {
    var a = { tabindex: "-1", text: text };
    for (var k in attrs || {}) a[k] = attrs[k];
    return el(level, a);
  }
  // Прокручивает содержание панели так, чтобы блок был виден: целиком, если помещается, и всегда с начала.
  // middle - поставить блок в середину панели, instant - сразу, без плавной прокрутки.
  function reveal(node, middle, instant) {
    var box = ui.pane && ui.pane.scroll, dy = 0;
    if (!node || !box) return;
    var r = node.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (middle) dy = Math.min((r.top + r.bottom - b.top - b.bottom) / 2, r.top - b.top - 8);
    else if (r.top < b.top + 8) dy = r.top - b.top - 8;
    else if (r.bottom > b.bottom - 48) dy = Math.min(r.bottom - b.bottom + 48, r.top - b.top - 8); // внизу 46 px занимает стрелка
    if (dy && instant) box.scrollTop = Math.max(0, box.scrollTop + dy);
    else if (dy) UI.scroll(box, dy);
  }

  // Текст панели показываем по частям, как в UI.reader. Второе нажатие подряд не должно сразу сделать следующий шаг.
  function reader(parts, need, onSeen) {
    var p = ui.pane, r = UI.reader({ box: p.scroll, rest: p.rest }, parts, need, onSeen);
    p.onLayout = onSeen;
    return { all: r.all, next: function () { var more = r.next(); if (more) renderedAt = WALK.clock(); return more; } };
  }

  /*
    Низ экрана: главная кнопка и все, что рядом с ней. o:
      cls - "dock" (поверх сцены) или "pane__foot" (внутри панели); text - подпись (строка или функция); go - что сделать;
      ready - функция «можно нажимать» (нет - кнопка всегда активна); hint - подсказка у неактивной кнопки (строка или функция);
      miss - что еще сделать при нажатии на неактивную; brief - подсказка исчезает сама; back - кнопка «Назад» { text, go }; note - текст под кнопкой.
  */
  function actions(o) {
    var hint = el("p", { class: "hint", role: "status", hidden: true }), b = el("button", { type: "button", class: "btn" }), timer = 0;
    var row = o.back ? el("div", { class: "row" }, [el("button", { type: "button", class: "btn btn--back", text: o.back.text, onclick: o.back.go }), b]) : b;
    var box = el("div", { class: o.cls }, [hint, row, o.note ? el("p", { class: "foot-note", text: o.note }) : null]);
    function ok() { return !o.ready || !!o.ready(); }
    box.say = function (text) {
      hint.textContent = UI.tie(text || "");
      hint.hidden = !text;
      clearTimeout(timer);
      if (text && o.brief) timer = setTimeout(function () { hint.hidden = true; }, HINT_MS);
    };
    box.refresh = function () {
      if (typeof o.text === "function" || !b.textContent) b.textContent = UI.tie(typeof o.text === "function" ? o.text() : o.text);
      b.classList.toggle("btn--off", !ok());
      b.setAttribute("aria-disabled", String(!ok()));
      if (ok()) box.say("");
      else if (!hint.hidden) box.say(typeof o.hint === "function" ? o.hint() : o.hint);
    };
    b.addEventListener("click", function () {
      if (ok()) { o.go(); return; }
      box.say(typeof o.hint === "function" ? o.hint() : o.hint);
      if (o.miss) o.miss();
    });
    box.button = b;
    box.refresh();
    return box;
  }

  // ---------- Состояние ----------
  var root = document.getElementById("screen");
  var saved = loadSaved();
  var rec = saved ? saved.rec : null;
  var st = saved ? saved.st : null;
  var pageLoadedAt = mark(); // страница открыта или снова видна
  var startMs = 0; // время на старте до того, как страницу прятали
  var away = document.visibilityState === "hidden"; // страницу сейчас не видно
  var shows = 0; // сколько раз страницу снова открывали после другого приложения или погасшего экрана
  var enteredAt = mark();
  var renderedAt = 0; // по таймеру браузера, как и answer.at
  var answer = { at: 0, box: null, area: null }; // последний ответ: когда, на чем он стоит и где нельзя нажать сразу после него
  var paused = false; // персонаж идет к стенду: это время никуда не записывается, кроме t_total
  var screen = null; // lang, start, under18, avatar, concepts, map, walk, uni, check, choice, survey, intent, final, already
  var ui = {}; // временное состояние экрана, не сохраняется

  function emptyRecord() {
    var r = {};
    FIELDS.forEach(function (f) { r[f.name] = null; });
    return r;
  }

  // Уровень параметра p (TR, PVR, TA) у университета u в группе участника: high, low или none.
  function levelOf(u, p) {
    if (u === "C" && rec.c_no_info === 1) return "none";
    if (u === "B" && HIGH_IN_B[rec.group] === p) return "high";
    return "low";
  }
  function levelsB() {
    return ["PVR", "TR", "TA"].map(function (p) { return p + ":" + levelOf("B", p); }).join(",");
  }
  function cardBody(u, key) { return CARDS.body(key, key === "program" ? "low" : levelOf(u, key.toUpperCase()), showPrice); }

  // Поле времени для экрана (или null, если время этого экрана не записывается: старт, персонаж, ходьба).
  function timeField(s) {
    if (s === "concepts") return "t_concepts";
    if (s === "map") return st.visited.length < 3 ? "t_map_" + (st.visited.length + 1) : null;
    if (s === "uni") return "t_" + st.cur + "_cards";
    if (s === "check") return "t_" + st.cur + "_check";
    if (s === "choice") return "t_choice";
    if (s === "survey") return "t_q_" + SURVEY[st.sq];
    if (s === "intent") return "t_int";
    return null;
  }
  function addTime() {
    if (!rec || !st || rec.status !== "started" || !screen) return;
    var f = paused || away ? null : timeField(screen);
    if (f) {
      st.ms[f] = (st.ms[f] || 0) + since(enteredAt);
      rec[f] = sec(st.ms[f]);
    }
    enteredAt = mark();
  }

  // Страницу перезагружают, закрывают или прячут: время на текущем экране не должно пропасть.
  // Если запись уже изменила другая вкладка, не трогаем ее.
  function pageHidden() {
    if (!away && !rec) startMs += since(pageLoadedAt);
    if (!leaving && rec && st && rec.status === "started" && !foreign()) { addTime(); save(); }
    away = true;
  }
  // Пока страницу не видно (другое приложение, погасший экран), время экрана не идет, идет только t_total.
  // sure - страницу точно видно: на ней что-то нажали (встроенный браузер другого приложения мог сообщить неверно).
  function pageShown(sure) {
    if (!away || (sure !== true && document.visibilityState === "hidden")) return; // pageshow бывает и у вкладки, открытой в фоне
    away = false;
    shows += 1;
    pageLoadedAt = mark();
    enteredAt = mark();
  }
  window.addEventListener("pagehide", pageHidden);
  window.addEventListener("pageshow", pageShown);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") pageHidden(); else pageShown(); });

  // Переход на экран next. change (если есть) меняет состояние уже после того, как записано время текущего экрана.
  function go(next, change) {
    addTime();
    paused = false;
    if (ui.cleanup) { try { ui.cleanup(); } catch (e) { /* нечего убирать */ } }
    if (change) change();
    screen = next;
    enteredAt = mark();
    ui = {};
    if (rec && st) { st.screen = next; save(); }
    render();
  }

  // Защита от двойного нажатия: настоящее нажатие сразу после смены экрана не срабатывает на новом экране.
  // И после ответа: экран прокручивается, под пальцем оказывается уже другой вопрос или ответ, и случайное второе касание
  // записало бы его. Поэтому 0,6 секунды нажатия на другие ответы не считаются. Кнопок внизу панели это не касается: они стоят
  // на месте. Клавиатуры тоже (у нажатия с клавиатуры detail равен 0).
  document.addEventListener("click", function (e) {
    if (e.isTrusted) pageShown(true);
    var t = WALK.clock(), aside = answer.box && answer.area.contains(e.target) && !answer.box.contains(e.target) && e.detail !== 0;
    if (e.isTrusted && (t - renderedAt < TAP_MS || (aside && t - answer.at < ANSWER_MS))) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  function answered(box, area) { answer = { at: WALK.clock(), box: box, area: area || ui.pane.scroll }; }

  // Кнопка «назад» браузера оставляет игрока на текущем экране (ответы не теряются).
  try {
    window.history.pushState({ m2: 1 }, "");
    window.addEventListener("popstate", function () {
      try { window.history.pushState({ m2: 1 }, ""); } catch (e) { /* нет истории */ }
    });
  } catch (e) { /* история недоступна */ }

  // ---------- Отрисовка ----------
  var RENDER = {};
  function render() {
    root.textContent = "";
    updateBar();
    var node = RENDER[screen]();
    node.classList.add("enter");
    root.appendChild(node);
    renderedAt = WALK.clock();
    try { window.scrollTo(0, 0); } catch (e) { /* нет прокрутки */ }
    UI.focusOn(node.querySelector("h1") || root);
    WALK.fadeOut();
    if (ui.afterRender) ui.afterRender();
  }
  // Экран с текстом. o - как в panes.js.
  function pane(o) {
    var p = PANES.screen(o);
    ui.pane = p;
    ui.afterRender = p.layout;
    ui.cleanup = p.destroy;
    return p.node;
  }

  // ---------- Верхняя полоса: название и кнопка ♫. На старте ее нет ----------
  function updateBar() {
    var bar = document.getElementById("topbar"), inGame = !!(rec && st) && screen !== "already";
    bar.hidden = !inGame && !isDemo;
    document.getElementById("barName").textContent = C.extra.appTitle.text;
    document.getElementById("soundBtn").hidden = !inGame;
    refreshSound();
  }
  function refreshSound() {
    var b = document.getElementById("soundBtn"), on = !st || st.sound !== false, name = on ? C.sound.on.text : C.sound.off.text;
    b.setAttribute("aria-pressed", String(on));
    b.setAttribute("aria-label", name);
    b.setAttribute("title", name);
    b.classList.toggle("sound-btn--off", !on);
  }
  function setupSound() {
    document.getElementById("soundBtn").addEventListener("click", function () {
      if (!st) return;
      st.sound = st.sound === false;
      save();
      AUDIO.setEnabled(st.sound);
      if (st.sound && rec && rec.status === "started") AUDIO.begin(); // нажатие кнопки разрешает звук
      refreshSound();
    });
    // После перезагрузки посреди игры звук можно включить только по нажатию: ждем первое нажатие игрока.
    function resume() {
      document.removeEventListener("pointerdown", resume, true);
      document.removeEventListener("keydown", resume, true);
      if (st && rec && rec.status === "started" && st.sound !== false) { AUDIO.setEnabled(true); AUDIO.begin(); }
    }
    if (st && rec && rec.status === "started") {
      AUDIO.setEnabled(st.sound !== false);
      document.addEventListener("pointerdown", resume, true);
      document.addEventListener("keydown", resume, true);
    }
  }
  function sfx(name) { if (st && st.sound !== false) AUDIO.sfx(name); }

  // ---------- Демо (участник этого не видит) ----------
  // Вместо названия в полосе «ДЕМО: группа N...», по нажатию - «Начать заново» и «Все версии». Сцену и кнопки ничего не закрывает.
  function setupDemo() {
    if (!isDemo) return;
    var menu = el("div", { class: "demo-menu", hidden: true }, [
      el("button", { type: "button", class: "btn", text: C.demo.reset, onclick: resetAndReload }),
      el("a", { class: "btn", href: "demo.html", text: C.demo.allVersions })
    ]);
    var b = el("button", { type: "button", class: "demo-tag", id: "demoBadge", "aria-expanded": "false", text: fmt(C.demo.badge, { n: String(demoGroup) }) });
    b.addEventListener("click", function () {
      menu.hidden = !menu.hidden;
      b.setAttribute("aria-expanded", String(!menu.hidden));
    });
    var name = document.getElementById("barName");
    name.parentNode.insertBefore(b, name);
    name.hidden = true;
    document.getElementById("topbar").appendChild(menu);
  }
  function resetAndReload() {
    try { store.removeItem(KEY); } catch (e) { /* нечего удалять */ }
    reload();
  }

  // =====================================================================
  // 1. Язык и старт
  // =====================================================================
  RENDER.lang = function () {
    var also = [], kids = [heading("h1", NAMES[LANGS[0]].title, { lang: LANGS[0] })];
    LANGS.slice(1).forEach(function (k, i) {
      if (i) also.push(document.createTextNode("\u00a0/ ")); // строка переносится после черты
      also.push(el("span", { lang: k, text: NAMES[k].title }));
    });
    kids.push(el("p", { class: "langs__also" }, also));
    kids.push(el("div", { class: "langs" }, LANGS.map(function (k) {
      return el("button", { type: "button", class: "btn", lang: k, "data-lang": k, onclick: function () { pickLang(k, this); } },
        [el("span", { class: "langs__in" }, [flag(k), el("span", { text: NAMES[k].name })])]);
    })));
    return pane({ cls: "view--lang", open: true, kids: kids });
  };
  function pickLang(k, button) {
    try { tab.setItem(LANG_KEY, k); } catch (e) { /* хранилище переполнено */ }
    wantedLang = k;
    button.classList.add("btn--wait"); // видно только на медленном интернете
    withTexts(k, function () {
      if (wantedLang !== k || screen !== "lang") return; // пока тексты загружались, нажали другой язык
      setLang(k);
      startMs = 0; // время на старте считается с этого момента
      pageLoadedAt = mark();
      before("start");
    });
  }
  // Флаг языка: картинка 16 на 12 точек, на экране в три раза больше. Название языка написано рядом, поэтому alt пустой.
  function flag(k) { return el("img", { class: "langs__flag", src: "flags/" + k + ".webp", alt: "", width: 48, height: 36 }); }
  // Экраны до начала игры: в запись ничего не идет.
  function before(next) {
    if (ui.cleanup) ui.cleanup();
    ui = {};
    screen = next;
    render();
  }
  RENDER.start = function () {
    var s = C.start, ages = el("div", { class: "opts", role: "radiogroup", "aria-labelledby": "ageLabel" });
    C.extra.ageOptions.options.forEach(function (o) {
      ages.appendChild(optionButton("age", o.value, o.label, ages, function (v) {
        ui.age = v;
        foot.refresh();
        if (v !== "under18" && !consent.checked) reveal(agree); // на низком окне согласие ниже, показываем его
      }));
    });
    var consent = el("input", { type: "checkbox", id: "consent", name: "consent", onchange: function () { foot.refresh(); } });
    var agree = el("label", { class: "check", for: "consent" }, [consent, el("span", { text: s.consentLabel.text })]);
    var years = el("div", null, [el("h2", { id: "ageLabel", text: s.ageLabel.text }), ages]);
    var foot = actions({
      cls: "pane__foot", text: s.button.text,
      ready: function () { return !!ui.age && (ui.age === "under18" || consent.checked); },
      hint: function () { return ui.age ? s.needConsent.text : C.extra.needAge.text; },
      miss: function () { reveal(ui.age ? agree : years); },
      go: function () {
        if (ui.age === "under18") { before("under18"); return; } // ничего не записываем
        begin(ui.age);
      }
    });
    return pane({
      cls: "view--start", open: true, foot: foot,
      kids: [
        el("div", { class: "startbar" }, [
          el("p", { class: "kicker", text: s.kicker.text }),
          LANGS.length > 1 ? el("button", { type: "button", class: "lang-change", onclick: function () { before("lang"); } }, [flag(LANG), el("span", { text: C.extra.langChange.text })]) : null
        ]),
        heading("h1", s.title.text), el("p", { text: s.story.text }), el("p", { text: s.terms.text }), el("p", { class: "muted", text: s.termsMore.text }), years, agree
      ]
    });
  };
  RENDER.under18 = function () {
    return pane({ open: true, kids: [heading("h1", C.start.under18Title.text), el("p", { text: C.start.under18Text.text })] });
  };

  // Кнопка одиночного выбора возраста (один ответ)
  function optionButton(name, value, label, box, onPick) {
    var b = el("button", {
      type: "button", class: "opt", role: "radio", "aria-checked": "false", "data-name": name, "data-value": value, text: label,
      onclick: function () {
        Array.prototype.forEach.call(box.querySelectorAll(".opt"), function (x) { x.setAttribute("aria-checked", "false"); });
        b.setAttribute("aria-checked", "true");
        answered(b, box);
        onPick(value);
      }
    });
    return b;
  }

  // «Начать»: AudioContext создается здесь, по нажатию. Сервер на старте не ждем: игра открывается сразу, а группу
  // в реальном режиме сервер присылает, пока участник читает понятия (askGroup).
  function begin(age) {
    if (foreign()) { reload(); return; } // игру уже начали или прошли в другой вкладке: продолжаем там же
    var pressedAt = now(), layout = demoLayout || (isDemo || CFG.RANDOM_MAP_LAYOUT === false ? UNIS.slice() : shuffle(UNIS));
    var known = { participant_id: uuid(), study_version: STUDY_VERSION, status: "started", mode: mode, price_shown: showPrice ? 1 : 0,
      c_no_info: cNoInfo ? 1 : 0, started_at: nowIso(), age_range: age, viewport_w: window.innerWidth, map_layout: layout.join(","),
      t_start: sec(startMs + since(pageLoadedAt)), concepts_back: 0, q_remind: 0, lang: LANG, source: SOURCE };
    AUDIO.setEnabled(CFG.SOUND_DEFAULT_ON !== false);
    AUDIO.begin();
    rec = emptyRecord();
    for (var k in known) rec[k] = known[k];
    st = { screen: "avatar", page: 0, layout: layout, visited: [], checked: [], opened: {}, cur: null, opt: {}, ans: {},
      sq: 0, ms: {}, startedMs: pressedAt, told: false, row: null, sent: false,
      avatar: 0, sound: CFG.SOUND_DEFAULT_ON !== false, pos: "F", justDone: null, at: null, card: null };
    if (mode !== "real") setGroup(isDemo ? demoGroup : randomInt(4) + 1, isDemo ? "demo_param" : "browser_random");
    screen = null; // время на старте уже записано в t_start
    go("avatar");
    askGroup();
  }

  // ---------- Группа ----------
  function setGroup(g, method) {
    rec.group = g;
    rec.assignment_method = method;
    rec.levels_B = levelsB();
  }

  // Реальный режим. Сервер выдает группы по одному, и если вся аудитория начала сразу, до последних очередь доходит через
  // несколько минут. Участник этого не ждет: игра просит группу в фоне и повторяет запрос, пока не получит ответ.
  // Группа нужна только у University B. Не пришла к этому времени - ее случайно выбирает браузер (startVisit), и сервер
  // узнает ее со следующим запросом. st.told - сервер знает участника и его группу.
  // Паузы между запросами растут до 30 секунд, а когда группа уже есть, спешить некуда, пауза 2 минуты: чем меньше лишних
  // запросов, тем быстрее сохраняются ответы тех, кто уже закончил.
  var asking = false, askPause = 1000;
  function askGroup() {
    if (mode !== "real" || asking || !rec || rec.status !== "started" || st.told) return;
    function later() {
      asking = false;
      askPause = rec.group === null ? Math.min(askPause * 1.6, 30000) : 120000;
      setTimeout(askGroup, askPause * (0.7 + Math.random() * 0.6));
    }
    asking = true;
    NET.enroll(apiUrl, rec.participant_id, rec).then(function (res) {
      var g = Number(res.group);
      if (rec.status === "started" && g >= 1 && g <= 4) {
        if (rec.group === null) setGroup(g, "server_block4");
        st.told = rec.group === g; // нет - ответ опоздал, у участника уже другая группа: сообщим ее серверу
        st.row = st.told ? res.row : null; // номер строки в таблице: с ним ответы в конце запишутся без очереди
        save();
      }
      later();
    }, later);
  }

  // =====================================================================
  // 2. Выбор персонажа (в данные не идет, хранится только в браузере)
  // =====================================================================
  RENDER.avatar = function () {
    var s = C.avatar, box = el("div", { class: "avatars", role: "radiogroup", "aria-labelledby": "avatarTitle" }), timer = 0;
    // Выбранный персонаж делает пару шагов на месте.
    function march(pic) {
      var f = 0;
      clearInterval(timer);
      if (UI.reduced()) return;
      timer = setInterval(function () {
        f += 1;
        pic.show(f > SPR.STEPS ? 0 : f);
        if (f > SPR.STEPS) clearInterval(timer);
      }, 90);
    }
    var pics = SPR.AVATARS.map(function (a, i) { return SPR.avatarPic(i, 1.75, "avatar__pic"); });
    pics.forEach(function (pic, i) {
      var b = el("button", {
        type: "button", class: "avatar", role: "radio", "aria-checked": String(st.avatar === i), "data-avatar": String(i),
        "aria-label": fmt(C.extra.avatarLabel.text, { n: String(i + 1) })
      }, [pic]);
      b.addEventListener("click", function () {
        st.avatar = i;
        save();
        Array.prototype.forEach.call(box.children, function (x) { x.setAttribute("aria-checked", String(x === b)); });
        pics.forEach(function (p) { p.show(0); });
        march(pic);
      });
      box.appendChild(b);
    });
    return pane({
      kids: [heading("h1", s.title.text, { id: "avatarTitle" }), el("p", { class: "lead", text: s.lead.text }), box],
      foot: actions({ cls: "pane__foot", text: s.next.text, go: function () { clearInterval(timer); go("concepts"); } })
    });
  };

  // =====================================================================
  // 3. Шесть понятий: 3 экрана по 2 карточки, без теста
  // =====================================================================
  RENDER.concepts = function () {
    var s = C.concepts, page = st.page, last = page === 2, cards = [];
    var kids = [heading("h1", s.title.text)];
    if (page === 0) kids.push(el("p", { class: "lead", text: s.lead.text }));
    s.items.slice(page * 2, page * 2 + 2).forEach(function (it) {
      cards.push(el("article", { class: "concept", "data-concept": it.code }, [
        el("h2", { text: it.name }),
        el("p", { text: it.def }),
        el("p", null, [el("strong", { text: s.exampleLabel.text + ": " }), it.example]),
        el("p", { class: "source", text: s.sourceLabel.text + ": " + it.source })
      ]));
    });
    // На телефоне второе понятие ниже края панели: пока его не показали, кнопка «Дальше» прокручивает к нему.
    var read = null, foot = actions({
      cls: "pane__foot", text: function () { return !last || (read && !read.all()) ? s.next.text : s.go.text; },
      go: function () { if (read.next()) return; if (last) toMap(); else go("concepts", function () { st.page += 1; }); },
      back: page > 0 ? { text: s.back.text, go: function () { go("concepts", function () { st.page -= 1; rec.concepts_back += 1; }); } } : null
    });
    var node = pane({ kids: kids.concat(cards), foot: foot });
    read = reader(cards, "", foot.refresh);
    return node;
  };

  // =====================================================================
  // 4. Карта кампуса: персонаж на площади или у двери пройденного здания
  // =====================================================================
  // На карту - через короткое затемнение, как при входе в здание.
  function toMap(change) {
    if (UI.reduced()) { go("map", change); return; }
    if (ui.leaving) return;
    ui.leaving = true;
    addTime(); // затемнение во время экрана не входит
    paused = true;
    WALK.fadeIn();
    setTimeout(function () { go("map", change); }, window.M2_MAP.FADE_MS);
  }
  RENDER.map = function () {
    var s = C.map, n = st.checked.length, all = n === 3, scr;
    // На карте каждое посещенное здание уже пройдено. Если вдруг нет, оно снова открыто: тупика быть не должно.
    if (st.visited.length !== n) { st.visited = st.checked.slice(); rec.visit_order = st.visited.join(","); }
    var dock = actions({ cls: "dock", text: s.toChoice.text, ready: function () { return all; }, go: function () { go("choice"); }, miss: function () { scr.flash(); } });
    scr = window.M2_MAP.screen({
      layout: st.layout, visited: st.visited, pos: st.pos, avatar: st.avatar, justDone: st.justDone, reduced: UI.reduced(), dock: dock,
      labels: { name: uniName, visited: s.visited.text, aria: function (u, done) { return uniName(u) + (done ? ", " + s.visited.text : ""); } },
      texts: { title: s.title.text, counter: fmt(C.extra.mapCounter.text, { n: String(n) }), story: C.start.story.text, lead: all ? s.allDone.text : s.lead.text },
      list: UNIS.map(function (u) { return { name: uniName(u), done: st.visited.indexOf(u) >= 0 && st.checked.indexOf(u) >= 0 }; }),
      sound: sfx, onStart: startVisit, onArrive: function () { go("uni"); }
    });
    ui.afterRender = function () {
      scr.layout();
      scr.raiseFlag();
      if (st.justDone) { st.justDone = null; save(); }
    };
    ui.cleanup = scr.destroy;
    return scr.node;
  };

  // Нажатие на здание: посещение начинается сразу (перезагрузка во время ходьбы откроет этот университет).
  function startVisit(u) {
    if (screen !== "map" || st.visited.indexOf(u) >= 0) return;
    addTime(); // время на карте до нажатия
    screen = "walk"; // время ходьбы ни в какое поле не идет (только в t_total)
    st.visited.push(u);
    st.cur = u;
    st.pos = u;
    st.at = null;
    st.card = null;
    st.justDone = null;
    st.screen = "uni";
    if (u === "B" && rec.group === null) setGroup(randomInt(4) + 1, "browser_random"); // сервер не успел (askGroup)
    rec.visit_order = st.visited.join(",");
    save();
  }

  // =====================================================================
  // 5. Университет: площадка с четырьмя стендами, карточки игрок открывает сам
  // =====================================================================
  RENDER.uni = function () {
    var u = st.cur, s = C.uni, opened = st.opened[u] || (st.opened[u] = []);
    var dock = actions({ cls: "dock", text: s.toCheck.text, ready: function () { return opened.length === 4; }, hint: s.needOpen.text, brief: true, go: function () { go("check"); } });
    var scr = window.M2_UNI.screen({
      uni: u, avatar: st.avatar, opened: opened, at: st.at, card: st.card, reduced: UI.reduced(), dock: dock, sound: sfx,
      body: function (key) { return cardBody(u, key); },
      texts: { title: fmt(s.kicker.text, { U: u }), lead: s.lead.text, counter: function (n) { return fmt(s.opened.text, { n: String(n) }); },
        ok: s.ok.text, more: C.concepts.next.text, seen: C.map.visited.text },
      // Ходьба к стенду в поле времени не идет. Перезагрузка во время ходьбы откроет ту же карточку.
      onStart: function (key) { addTime(); paused = true; st.at = key; st.card = key; save(); },
      onOpen: function () { paused = false; enteredAt = mark(); },
      onClose: function () { st.card = null; save(); dock.refresh(); }
    });
    ui.afterRender = scr.layout;
    ui.cleanup = scr.destroy;
    return scr.node;
  };

  // Те же 4 карточки сразу, только для чтения («Напомнить, что было в карточках»).
  function staticCards(u) {
    return CARDS.KEYS.map(function (key) {
      return el("article", { class: "card", "data-card": key }, [
        el("div", { class: "card__head" }, [SPR.iconPic(key, 1.25, "card__icon"), el("h2", { text: CARDS.title(key) })]),
        el("div", { class: "sheet__body" }, cardBody(u, key))
      ]);
    });
  }

  // =====================================================================
  // 6. Проверка фактов после университета (выйти до ответа нельзя)
  // =====================================================================
  // Варианты ответа перемешиваются один раз для каждого вопроса и игрока и сохраняются (перезагрузка их не меняет).
  // В разметке у вариантов нейтральные значения o1-o4 по порядку показа; что за ними стоит, знает только код.
  function prepareOptions(u) {
    if (st.opt[u]) return;
    st.opt[u] = {};
    CHECK_PARAMS.forEach(function (p) {
      var keys = ["high", "low", "wrong"];
      if (u === "C" && rec.c_no_info === 1) keys.push("none");
      st.opt[u][p] = shuffle(keys);
    });
    save();
  }

  // Записывает ответы проверки: первый ответ, верен ли он по уровню параметра в группе игрока, сумма верных.
  function scoreCheck(u, ans) {
    var score = 0;
    CHECK_PARAMS.forEach(function (p) {
      var key = st.opt[u][p][Number(ans[p].slice(1)) - 1];
      var ok = key === levelOf(u, p) ? 1 : 0;
      rec["fc_" + u + "_" + p] = key;
      rec["fc_" + u + "_" + p + "_ok"] = ok;
      score += ok;
    });
    rec["fc_" + u + "_score"] = score;
    st.checked.push(u);
    save();
  }

  // Один вопрос проверки: варианты - круглые переключатели, под ними место для «Верно» или «В карточке было».
  function question(q, u, ans, onPick) {
    var set = el("fieldset", { class: "question", "data-q": q.id }, [el("legend", { tabindex: "-1", text: fmt(q.q, { U: u }) })]);
    function paint() {
      Array.prototype.forEach.call(set.querySelectorAll(".answer"), function (x) { x.classList.toggle("answer--on", x.firstChild.checked); });
    }
    st.opt[u][q.id].forEach(function (key, i) {
      var val = "o" + (i + 1);
      var input = el("input", { type: "radio", name: "fc_" + q.id, value: val, "data-name": "fc_" + q.id, "data-value": val });
      if (ans[q.id] === val) input.checked = true;
      input.addEventListener("change", function () { ans[q.id] = val; set.classList.remove("question--missing"); answered(input.parentNode); save(); paint(); onPick(); });
      set.appendChild(el("label", { class: "answer" }, [input, el("span", { text: q.options[key] })]));
    });
    set.appendChild(el("p", { class: "fb", hidden: true }));
    paint();
    return set;
  }

  RENDER.check = function () {
    var u = st.cur, s = C.check, sets = {}, foot = el("div", { class: "foot-box" });
    prepareOptions(u);
    var ans = st.ans[u] || (st.ans[u] = {});
    function missing() { return CHECK_PARAMS.filter(function (p) { return !ans[p]; }); }
    s.questions.forEach(function (q, i) {
      sets[q.id] = question(q, u, ans, function () {
        var next = s.questions[i + 1];
        submit.refresh();
        if (next && !ans[next.id]) reveal(sets[next.id]); // следующий вопрос, если его не видно целиком
      });
    });
    var submit = actions({
      cls: "pane__foot", text: s.submit.text, hint: s.needAll.text,
      ready: function () { return !missing().length; },
      miss: function () { missing().forEach(function (p) { sets[p].classList.add("question--missing"); }); reveal(sets[missing()[0]]); }, // красная рамка, как в анкете
      go: function () { if (st.checked.indexOf(u) < 0) { scoreCheck(u, ans); showResult(); } }
    });
    // После ответа: варианты заблокированы, под каждым вопросом «Верно» или правильный текст из карточки.
    // Пока показаны не все три итога, кнопка «Дальше» прокручивает к следующему: в каждой группе важен свой вопрос.
    // Кнопка «На карту» после каждого университета, в том числе после третьего.
    function showResult() {
      var read = null;
      s.questions.forEach(function (q) {
        var right = levelOf(u, q.id), chosen = rec["fc_" + u + "_" + q.id], fb = sets[q.id].querySelector(".fb");
        Array.prototype.forEach.call(sets[q.id].querySelectorAll("input"), function (x) { x.disabled = true; });
        sets[q.id].classList.add("question--done");
        fb.textContent = UI.tie(chosen === right ? s.right.text : s.wrongPrefix.text + " " + q.options[right]);
        fb.className = "fb " + (chosen === right ? "fb--ok" : "fb--no");
        fb.hidden = false;
      });
      var leave = actions({
        cls: "pane__foot", text: function () { return read && !read.all() ? s.toChoiceLast.text : s.toMap.text; },
        go: function () { if (read && read.next()) return; toMap(function () { st.justDone = u; }); }
      });
      foot.textContent = "";
      foot.appendChild(leave);
      renderedAt = WALK.clock(); // «На карту» встает на место «Ответить»: второе нажатие подряд не должно ее нажать
      function watch() {
        read = reader(s.questions.map(function (q) { return sets[q.id]; }), ".fb", leave.refresh);
        leave.refresh();
      }
      if (!ui.pane) { ui.watch = watch; return; } // экран открыт после перезагрузки, панель еще не собрана
      ui.pane.scroll.scrollTop = 0; // итоги читают с начала
      ui.pane.cue();
      reveal(sets[s.questions[0].id], false, true);
      watch();
      UI.focusOn(sets[s.questions[0].id].querySelector("legend"));
    }
    foot.appendChild(submit);
    if (st.checked.indexOf(u) >= 0) showResult();
    var node = pane({
      scene: "yard", foot: foot,
      kids: [heading("h1", fmt(s.title.text, { U: u })), el("p", { class: "lead", text: s.lead.text })].concat(s.questions.map(function (q) { return sets[q.id]; }))
    });
    if (ui.watch) ui.watch();
    return node;
  };

  // =====================================================================
  // 7. Выбор, один раз: три одинаковые карточки в порядке A, B, C. Дальше анкета и намерение только про выбранный университет
  // =====================================================================
  RENDER.choice = function () {
    var s = C.choice, box = el("div", { class: "choice", role: "radiogroup", "aria-labelledby": "choiceTitle" });
    UNIS.forEach(function (u) {
      var b = el("button", { type: "button", class: "choice__card", role: "radio", "aria-checked": "false", "data-choice": u }, [
        window.M2_SCENE.housePic(62, "choice__pic"),
        el("span", { class: "choice__text" }, [el("span", { class: "choice__name", text: uniName(u) })])
      ]);
      b.addEventListener("click", function () {
        Array.prototype.forEach.call(box.children, function (x) { x.setAttribute("aria-checked", "false"); });
        b.setAttribute("aria-checked", "true");
        ui.pick = u;
        answered(b); // подсказка над кнопкой исчезает, и карточки сдвигаются
        foot.refresh();
      });
      box.appendChild(b);
    });
    var foot = actions({
      cls: "pane__foot", text: s.button.text, hint: s.needChoice.text, note: s.note.text,
      ready: function () { return !!ui.pick; }, miss: function () { reveal(box); }, go: function () { choose(ui.pick); }
    });
    return pane({
      cls: "view--choice", foot: foot,
      kids: [el("p", { class: "kicker", text: s.kicker.text }), heading("h1", s.title.text, { id: "choiceTitle" }), box]
    });
  };

  function choose(u) {
    go("survey", function () { rec.choice = u; rec.choice_B = u === "B" ? 1 : 0; st.sq = 0; });
  }
  // Ответы на последнем экране даны: запись полная.
  function finish() {
    addTime(); // время на экране намерения
    var screens = Object.keys(st.ms).reduce(function (sum, k) { return sum + st.ms[k]; }, 0);
    rec.t_total = sec(Math.max(now() - st.startedMs, screens)); // если часы перевели назад, то хотя бы время на экранах
    rec.completed_at = nowIso();
    rec.status = "completed";
    screen = null;
    go("final");
  }

  // =====================================================================
  // 8 и 9. Анкета (5 экранов) и намерение (шестой): шкала 1-7, все про выбранный университет
  // =====================================================================
  function itemsOf(code) { return C.items.filter(function (b) { return b.code === code; })[0].items; }
  // Тексты пунктов взяты из PDF с University A; в игре подставляется нужный университет.
  function forUni(text, u) { return text.split("University A").join(uniName(u)); }

  // 7 кнопок в ряд. labels - подписи всех 7 значений (согласие) или null (пары намерения).
  function scale(name, text, value, ends, labels, onPick) {
    var group = el("div", { class: "scale", role: "radiogroup", "aria-label": (text ? text + " " : "") + ends[0] + " - " + ends[1] });
    var picked = el("p", { class: "scale__picked", "aria-live": "polite", text: value && labels ? labels[value - 1] : "" });
    [1, 2, 3, 4, 5, 6, 7].forEach(function (v) {
      var b = el("button", {
        type: "button", class: "scale__btn", role: "radio", "aria-checked": String(value === v),
        "aria-label": labels ? v + " - " + labels[v - 1] : String(v), "data-name": name, "data-value": String(v), text: String(v),
        onclick: function () {
          Array.prototype.forEach.call(group.children, function (x) { x.setAttribute("aria-checked", "false"); });
          b.setAttribute("aria-checked", "true");
          if (labels) picked.textContent = UI.tie(labels[v - 1]);
          answered(group);
          onPick(v);
        }
      });
      group.appendChild(b);
    });
    return el("div", null, [group, el("div", { class: "scale__ends" }, [el("span", { text: ends[0] }), el("span", { text: ends[1] })]), labels ? picked : null]);
  }

  // Кнопка «Напомнить, что было в карточках»: 4 карточки университета в окне поверх экрана, только для чтения.
  function remind(u, texts, onOpen) {
    return el("button", { type: "button", class: "btn btn--quiet", "aria-haspopup": "dialog", text: texts.remind.text, onclick: function () {
      onOpen();
      sfx("open");
      PANES.modal({ host: ui.pane.node, label: "remindTitle", close: texts.remindClose.text,
        kids: [heading("h1", uniName(u), { id: "remindTitle", class: "remind__title" })].concat(staticCards(u)) });
    } });
  }

  // Общий экран с пунктами шкалы (анкета и намерение).
  function scaleScreen(o) {
    function missing() { return o.items.filter(function (it) { return !(rec[it.field] >= 1 && rec[it.field] <= 7); }); }
    var nodes = {}, list = o.items.map(function (it, i) {
      return (nodes[it.field] = el("div", { class: "item", id: "item-" + it.field }, [
        it.text ? el("p", { class: "item__text", text: it.text }) : null,
        scale(it.field, it.text, rec[it.field], it.ends, o.labels, function (v) {
          rec[it.field] = v;
          nodes[it.field].classList.remove("item--missing");
          save();
          foot.refresh();
          if (o.items[i + 1]) reveal(nodes[o.items[i + 1].field], true); // мягкая прокрутка к следующему пункту
        })
      ]));
    });
    var foot = actions({
      cls: "pane__foot", text: o.texts.next.text, hint: o.texts.needAll.text, go: o.onNext, back: o.onBack ? { text: o.texts.back.text, go: o.onBack } : null,
      ready: function () { return !missing().length; },
      miss: function () {
        missing().forEach(function (it) { nodes[it.field].classList.add("item--missing"); });
        reveal(nodes[missing()[0].field]);
      }
    });
    // О каком университете вопрос и сколько осталось: эта строка не прокручивается, ее видно при каждом ответе.
    var pin = el("p", { class: "pin" }, [el("span", { class: "pin__name", text: uniName(o.uni) }), el("span", { class: "pin__page", text: o.page })]);
    return pane({
      foot: foot, cls: "view--scale", top: pin,
      kids: [heading("h1", o.instruction, { class: "instr" }), remind(o.uni, o.texts, o.onRemind)].concat(list)
    });
  }

  RENDER.survey = function () {
    var s = C.survey, u = rec.choice, labels = s.scale.text;
    return scaleScreen({
      texts: s, uni: u, labels: labels, page: fmt(s.page.text, { n: String(st.sq + 1) }), instruction: fmt(s.instruction.text, { U: u }),
      items: itemsOf(SURVEY[st.sq]).map(function (it) { return { field: it.code, text: forUni(it.text, u), ends: [labels[0], labels[6]] }; }),
      onRemind: function () { rec.q_remind += 1; save(); },
      onNext: function () {
        if (st.sq < SURVEY.length - 1) { go("survey", function () { st.sq += 1; }); return; }
        go("intent");
      },
      onBack: st.sq > 0 ? function () { go("survey", function () { st.sq -= 1; }); } : null
    });
  };
  RENDER.intent = function () {
    var s = C.intent, u = rec.choice;
    return scaleScreen({
      texts: s, uni: u, labels: null, page: fmt(C.survey.page.text, { n: String(SURVEY.length + 1) }), instruction: fmt(s.instruction.text, { U: u }),
      items: itemsOf("INT").map(function (it) { return { field: it.code, text: null, ends: [it.left, it.right] }; }),
      onRemind: function () { rec.q_remind += 1; save(); },
      onNext: finish,
      onBack: function () { go("survey"); }
    });
  };

  // =====================================================================
  // 11. Финал: музыка затихает за 2 с
  // =====================================================================
  RENDER.final = function () {
    var f = C.final, foot, kicker = el("p", { class: "kicker", text: f.kicker.text }), title = heading("h1", f.title.text);
    AUDIO.finish();
    var marks = el("ul", { class: "marks" }, st.visited.map(function (u) {
      return el("li", { class: "mark" }, [SPR.flagPic(1.5, "mark__flag"), el("span", { class: "mark__name", text: uniName(u) }), el("span", { class: "mark__done", text: C.map.visited.text })]);
    }));
    var kids = [el("div", { role: "status", "aria-live": "polite" }, [kicker, title]), marks, el("h2", { text: f.aboutTitle.text }), el("p", { text: f.about.text })];
    if (mode === "real") {
      foot = el("div", { class: "pane__foot", role: "status", "aria-live": "polite" });
      sendRecord({ kicker: kicker, title: title, foot: foot });
    } else if (isDemo) { // в демо вместо сообщения - данные и «Скачать данные»
      kids.push(dataPanel());
      foot = actions({ cls: "pane__foot", text: C.demo.reset, go: resetAndReload });
    } else {
      foot = actions({ cls: "pane__foot", text: f.again.text, go: resetAndReload });
    }
    return pane({ open: true, flags: true, cls: "view--final", kids: kids, foot: foot });
  };

  /*
    Отправка записи в реальном режиме. Пока ответы не сохранены, в заголовке не «Спасибо за игру!», а просьба не закрывать страницу:
    иначе игрок закроет ее раньше времени. Если не получилось, запись остается в браузере и уходит по кнопке или сама,
    когда вернулась сеть, страницу открыли снова или перезагрузили. o: kicker, title - верх экрана, foot - низ панели.
  */
  function sendRecord(o) {
    var f = C.final, seen = 0;
    // text - что сейчас с ответами (пусто - сохранены), bottom - что внизу панели
    function show(text, bottom) {
      o.kicker.hidden = !!text;
      o.title.textContent = UI.tie(text || f.title.text);
      o.title.classList.toggle("note--no", text === f.saveError.text);
      o.foot.textContent = "";
      o.foot.hidden = !bottom;
      if (bottom) o.foot.appendChild(bottom);
      if (ui.pane) ui.pane.layout(); // высота панели изменилась
    }
    function done() { show("", el("p", { class: "note note--ok", text: f.saved.text })); }
    function send() {
      ui.resend = null;
      seen = shows;
      show(f.savePending.text, null);
      if (!NET) { fail(); return; }
      NET.record(apiUrl, rec.participant_id, rec, st.row).then(function () { st.sent = true; save(); done(); }, fail);
    }
    function fail() {
      // Пока отправляли, телефон гас: попытка сорвалась уже после возвращения, интернет есть. Пробуем еще раз сами.
      if (seen !== shows && !away) { send(); return; }
      show(f.saveError.text, el("button", { type: "button", class: "btn", text: f.retry.text, onclick: send }));
      ui.resend = send;
    }
    if (st.sent) done(); else send();
  }
  // Сеть вернулась или страницу снова открыли: отправляем сами, кнопку нажимать не нужно.
  function resend() { if (ui.resend && document.visibilityState !== "hidden") ui.resend(); }
  window.addEventListener("online", resend);
  document.addEventListener("visibilitychange", resend);

  // Только в демо: что записала бы игра, и «Скачать данные».
  function dataPanel() {
    var json = JSON.stringify(rec, null, 2);
    return el("div", { class: "data-box" }, [
      el("h2", { text: C.demo.dataTitle }),
      el("p", { class: "muted", text: C.demo.dataNote }),
      el("button", { type: "button", class: "btn btn--quiet", text: C.demo.download, onclick: function () {
        try {
          var url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
          var a = el("a", { href: url, download: "nirma_m2_v6_demo_" + rec.participant_id + ".json" });
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        } catch (e) { /* скачивание недоступно */ }
      } }),
      el("pre", { class: "data", id: "dataJson" }, [document.createTextNode(json)])
    ]);
  }

  RENDER.already = function () {
    return pane({ open: true, kids: [heading("h1", C.final.already.text)] });
  };

  // =====================================================================
  // Запуск: продолжить, показать «уже прошли» или начать
  // =====================================================================
  function boot() {
    setupDemo();
    if (rec && st && rec.status === "completed") {
      screen = mode === "real" && st.sent ? "already" : "final";
    } else if (rec && st && rec.status === "started" && st.screen && RENDER[st.screen]) {
      screen = st.screen; // перезагрузка продолжает с того же экрана с той же группой и расстановкой
    } else {
      rec = null;
      st = null;
      screen = knownLang() ? "start" : "lang";
    }
    var lang = rec ? rec.lang : knownLang();
    if (LANGS.indexOf(lang) < 0) lang = LANGS[0];
    withTexts(lang, function () { setLang(lang); show(); });
  }
  function show() {
    setupSound();
    enteredAt = mark();
    render();
    askGroup(); // страницу перезагрузили раньше, чем сервер выдал группу
    // Шрифт заголовков догрузился - размеры плашек могли измениться.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { try { window.dispatchEvent(new Event("resize")); } catch (e) { /* старый браузер */ } });
  }

  // Для автоматических тестов: только чтение.
  window.M2_DEBUG = {
    getRecord: function () { return rec ? JSON.parse(JSON.stringify(rec)) : null; },
    getState: function () { return st ? JSON.parse(JSON.stringify(st)) : null; },
    screen: function () { return screen; },
    mode: mode
  };
  boot();
})();
