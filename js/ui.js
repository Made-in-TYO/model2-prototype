/*
  Мелкие общие функции для экранов: создать узел, расставить размеры, перевести фокус, склеить короткие слова,
  прокрутка внутри панели, рамка фокуса для тех, кто пользуется клавиатурой.
*/
(function () {
  "use strict";

  var SEEN_PX = 6; // текст показан до конца, если ниже края осталось не больше этого (тогда исчезает и стрелка внизу)
  var SHADE_PX = 40; // столько внизу закрывает эта стрелка: абзац под ней показанным не считаем

  // Предлоги, союзы и числа не остаются в конце строки: после них неразрывный пробел. Слова и знаки не меняются.
  // Два прохода, потому что короткие слова бывают подряд («и в»). «ИИ» - не предлог, его не склеиваем.
  var SHORT = /(^|[\s\u00a0(«])([а-яА-Яa-zA-Z][а-яa-z]?|\d{1,3}) (?=\S)/g;
  // В других языках так не принято: неразрывный пробел только после чисел и артикля a.
  var OTHER = /(^|[\s\u00a0(“])([aAI]|\d{1,3}) (?=\S)/g;
  // «University A» тоже не разрывается, а после буквы университета перенос можно.
  function tie(text) {
    var rule = /[а-яА-Я]/.test(text) ? SHORT : OTHER;
    return text.replace(/(\d)-(\d)/g, "$1\u2060-\u2060$2") // «15-20» не рвется на дефисе
      .replace(rule, "$1$2\u00a0").replace(rule, "$1$2\u00a0").replace(/University[ \u00a0]([ABC])(?:\u00a0|(?![\wа-я]))/g, function (m, u) {
      return "University\u00a0" + u + (m.slice(-1) === u ? "" : " ");
    });
  }
  function tag(name, cls, text) {
    var n = document.createElement(name);
    if (cls) n.className = cls;
    if (text) n.textContent = tie(text);
    return n;
  }
  function px(n, props) { for (var k in props) n.style[k] = props[k] + "px"; }
  function focusOn(n) {
    if (!n) return;
    try { n.focus({ preventScroll: true }); } catch (e) { try { n.focus(); } catch (e2) { /* не фокусируется */ } }
  }

  function reduced() { // «уменьшить движение» в настройках телефона или компьютера
    try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; }
  }

  function scroll(box, dy) { // мягко, а при «уменьшить движение» сразу
    try { box.scrollBy({ top: dy, behavior: reduced() ? "auto" : "smooth" }); } catch (e) { box.scrollTop += dy; }
  }
  /*
    Прокрутка внутри панели. Стрелка внизу видна, пока содержание видно не до конца, нажатие на нее прокручивает дальше
    (и не попадает в ответ, который под ней). Стрелка лежит внутри прокрутки, поэтому вести пальцем можно и по ней.
  */
  function scroller(cls, kids) {
    var box = tag("div", cls), more = tag("span", "more");
    more.setAttribute("aria-hidden", "true");
    kids.forEach(function (k) { if (k) box.appendChild(k); });
    box.appendChild(more);
    function rest() { return box.scrollHeight - box.clientHeight - box.scrollTop; } // сколько еще не видно внизу
    function cue() { more.classList.toggle("more--on", rest() > SEEN_PX); }
    more.addEventListener("click", function (e) { e.stopPropagation(); scroll(box, box.clientHeight * 0.7); });
    box.addEventListener("scroll", cue);
    try { new ResizeObserver(cue).observe(box); } catch (e) { /* старый браузер: стрелка обновится при прокрутке */ }
    return { box: box, cue: cue, rest: rest };
  }

  /*
    Текст длиннее окна, а кнопка под ним видна всегда: чтобы ничего не пропустили, кнопка сначала показывает следующую часть
    и только потом делает свое дело. s - прокрутка (из scroller); parts - части текста по порядку; need - что в каждой части
    нужно показать обязательно (селектор, пусто - все абзацы подряд); onSeen - вызвать, когда текст показан до конца.
    Возвращает { all, next }: all() - показано все; next() - прокрутить к следующей части (false, если показано все).
  */
  function reader(s, parts, need, onSeen) {
    var box = s.box, seen = false;
    function all() { return seen || s.rest() <= SEEN_PX; }
    box.addEventListener("scroll", function () { if (!seen && all()) { seen = true; onSeen(); } });
    function next() {
      var r = box.getBoundingClientRect(), dy = 0;
      function topOf(n) { return n.getBoundingClientRect().top - r.top - 8; }
      if (all()) return false;
      parts.some(function (part, i) {
        return Array.prototype.some.call(need ? part.querySelectorAll(need) : part.children, function (n) {
          var below = n.getBoundingClientRect().bottom - r.bottom + SHADE_PX; // на столько этот абзац еще не видно
          if (below < 4) return false;
          if (need) dy = Math.max(topOf(part), below, 40); // часть с начала, а если она выше окна - до нужного абзаца
          else dy = i && topOf(part) >= 40 ? topOf(part) : topOf(n);
          return true;
        });
      });
      scroll(box, Math.min(s.rest(), dy < 40 ? box.clientHeight * 0.6 : dy)); // абзац выше окна прокручиваем по частям
      return true;
    }
    return { all: all, next: next };
  }

  // Рамку фокуса показываем только при работе с клавиатуры. Safari рисует ее и после нажатия пальцем, если фокус переводит сама игра.
  document.addEventListener("keydown", function () { document.documentElement.classList.add("keys"); }, true);
  document.addEventListener("pointerdown", function () { document.documentElement.classList.remove("keys"); }, true);

  // Ширина выреза экрана справа, когда телефон повернут боком (в остальных случаях 0).
  function notchRight() {
    try { return parseFloat(window.getComputedStyle(document.documentElement).getPropertyValue("--notch-r")) || 0; } catch (e) { return 0; }
  }

  // Высота окна. Если страницу увеличили двумя пальцами, iPhone отдает в innerHeight высоту увеличенного куска, а экрану нужна полная.
  function winHeight() {
    var v = window.visualViewport;
    return v && v.scale > 1.01 ? Math.round(v.height * v.scale) : window.innerHeight;
  }
  // Освободить память холста сразу. iPhone держит холсты закрытых экранов до уборки и, когда их накопится много, перестает рисовать новые.
  function free(c) { if (c) { c.width = 0; c.height = 0; } }

  // Панель задания на компьютере должна быть в окне целиком вместе с кнопкой. Если окно низкое (ноутбук),
  // из панели уходит история (она уже была на старте), потом список университетов. На телефоне панели нет.
  function fitSide(side) {
    var steps = ["side--short", "side--tiny"];
    steps.forEach(function (c) { side.classList.remove(c); });
    steps.forEach(function (c) { if (side.getBoundingClientRect().bottom > winHeight() - 8) side.classList.add(c); });
  }

  window.M2_UI = { tie: tie, notchRight: notchRight, winHeight: winHeight, free: free, fitSide: fitSide, tag: tag, px: px, focusOn: focusOn,
    reduced: reduced, scroll: scroll, scroller: scroller, reader: reader };
})();
